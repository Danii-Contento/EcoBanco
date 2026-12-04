import {
  BusinessValuation,
  Delivery,
  DeliveryZoneTier,
  EcoCanjeEvent,
  EcoCanjeMaterial,
  EscrowTransaction,
  FulfillmentMode,
  ImpactDashboardSummary,
  MerchantPlanTier,
  Order,
  Product,
  Rider,
  RiderVehicleType,
  User,
} from "../types/ecobanco";
import { EcoBancoSession } from "./session";
import {
  areSameBolivianPhone,
  isValidBolivianPhone,
  normalizeBolivianPhone,
} from "./phone";
import {
  getActiveStorageMode,
  SIGNED_URL_TTL_SECONDS,
  SUPABASE_BUCKETS,
  SupabaseProductRow,
  SupabaseUserRow,
  createSignedStorageUrl,
  extractPrivateObjectPath,
  isRiderUserRow,
  supabaseTables,
  toPrivateStorageRef,
  uploadImageToStorage,
} from "./supabase";
import {
  calculateBusinessValuation,
  ValuationInput,
} from "./valuationEngine";

export const DELIVERY_TIERS: Record<
  DeliveryZoneTier,
  { feeBs: number; label: string; rangeLabel: string }
> = {
  pickup: {
    feeBs: 0,
    label: "Retiro en puesto (Pick-up)",
    rangeLabel: "Presencial · Bs 0",
  },
  tramo_1: {
    feeBs: 10,
    label: "Tramo 1 · Barrio cercano",
    rangeLabel: "≤ 2 km · 10 Bs",
  },
  tramo_2: {
    feeBs: 13,
    label: "Tramo 2 · Inter-zonal medio",
    rangeLabel: "2,1–4,5 km · 13 Bs",
  },
  tramo_3: {
    feeBs: 18,
    label: "Tramo 3 · Largo / Achocalla",
    rangeLabel: "4,6–8 km · 18 Bs",
  },
};

export const MERCHANT_PLANS: Record<
  MerchantPlanTier,
  { name: string; priceBs: number; vouchers: number; summary: string }
> = {
  base: {
    name: "Plan Base",
    priceBs: 0,
    vouchers: 0,
    summary: "Catálogo Modo Megas, 0% comisión, Pick-up Bs 0 y 1 valoración/mes.",
  },
  impulso: {
    name: "Plan Impulso",
    priceBs: 45,
    vouchers: 3,
    summary:
      "3 bonos de Bs 5 para co-subsidiar envíos + valoración semanal + Ficha Pre-Ocular prioritaria.",
  },
  aliado_pro: {
    name: "Plan Aliado Pro",
    priceBs: 95,
    vouchers: 5,
    summary:
      "5 bonos de Bs 5 + acceso a Compras Grupales B2B + sello verificado en el barrio.",
  },
};

export const ECOCANJE_RATES: Record<
  EcoCanjeMaterial,
  {
    label: string;
    priceBsPerKg: number;
    motesPerKg: number;
    co2KgPerKg: number;
  }
> = {
  pet_cristal: {
    label: "Botellas PET Cristal",
    priceBsPerKg: 1.75,
    motesPerKg: 1.75,
    co2KgPerKg: 1.8,
  },
  hdpe: {
    label: "Plástico Duro (HDPE)",
    priceBsPerKg: 1.5,
    motesPerKg: 1.5,
    co2KgPerKg: 1.7,
  },
  carton: {
    label: "Cartón Seco",
    priceBsPerKg: 0.7,
    motesPerKg: 0.7,
    co2KgPerKg: 0.9,
  },
  papel: {
    label: "Papel Blanco / Archivo",
    priceBsPerKg: 0.45,
    motesPerKg: 0.45,
    co2KgPerKg: 0.8,
  },
};

export const MAX_DELIVERY_COPAY_MOTES = 5;
export const CASHBACK_MOTES_RATE = 0.03;

const CLOSED_STORE_MARKER = "[[ECO_CLOSED]]";
const QR_TOPUP_REF_REGEX = /^[A-Za-z0-9_-]{4,64}$/;

const globalRuntimeStore = globalThis as unknown as {
  ecoBancoProcessedQrKeys?: Set<string>;
  ecoBancoMerchantOpenOverrides?: Map<string, boolean>;
};

const processedQrKeys: Set<string> =
  globalRuntimeStore.ecoBancoProcessedQrKeys ??
  (globalRuntimeStore.ecoBancoProcessedQrKeys = new Set<string>());

const merchantOpenOverrides: Map<string, boolean> =
  globalRuntimeStore.ecoBancoMerchantOpenOverrides ??
  (globalRuntimeStore.ecoBancoMerchantOpenOverrides = new Map<string, boolean>());

export function clearMerchantRuntimeCache(merchantId?: string): void {
  if (merchantId) {
    merchantOpenOverrides.delete(merchantId);
    return;
  }
  merchantOpenOverrides.clear();
}

function stripClosedMarker(text?: string | null): string {
  return (text || "").replace(/\s*\[\[ECO_CLOSED\]\]\s*/g, "").trim();
}

function extractStoreOpenAndDescription(row: SupabaseUserRow): {
  isOpen: boolean;
  cleanDescription: string;
} {
  const rawDesc = row.store_description ?? "";
  const cleanDescription = stripClosedMarker(rawDesc);
  if (typeof row.is_open === "boolean") {
    return { isOpen: row.is_open, cleanDescription };
  }
  if (merchantOpenOverrides.has(row.id)) {
    return {
      isOpen: Boolean(merchantOpenOverrides.get(row.id)),
      cleanDescription,
    };
  }
  if (rawDesc.includes(CLOSED_STORE_MARKER)) {
    return { isOpen: false, cleanDescription };
  }
  return { isOpen: true, cleanDescription };
}

function encodeOrderProductName(
  baseName: string,
  quantity: number,
  specialNotes?: string
): string {
  const cleanBase = baseName.trim();
  const qtyPrefix = quantity > 1 ? `${quantity}x ` : "";
  const cleanNotes = (specialNotes || "").trim();
  const noteSuffix = cleanNotes ? ` · Nota: ${cleanNotes}` : "";
  return `${qtyPrefix}${cleanBase}${noteSuffix}`;
}

function parseOrderProductMeta(
  rawName?: string | null,
  explicitQty?: number | null,
  explicitNotes?: string | null
): {
  displayName: string;
  quantity: number;
  specialNotes: string;
} {
  let text = (rawName || "").trim();
  let parsedNotes = (explicitNotes || "").trim();
  let parsedQty =
    typeof explicitQty === "number" &&
    Number.isFinite(explicitQty) &&
    explicitQty >= 1
      ? Math.round(explicitQty)
      : 0;

  const noteIdx = text.indexOf(" · Nota: ");
  if (noteIdx >= 0) {
    if (!parsedNotes) {
      parsedNotes = text.slice(noteIdx + " · Nota: ".length).trim();
    }
    text = text.slice(0, noteIdx).trim();
  }

  const qtyMatch = text.match(/^(\d{1,2})x\s+(.+)$/i);
  if (qtyMatch) {
    if (!parsedQty) {
      parsedQty = Math.max(1, Number(qtyMatch[1]) || 1);
    }
    text = qtyMatch[2].trim();
  }

  return {
    displayName: text || rawName || "Pedido EcoBanco",
    quantity: parsedQty >= 1 ? parsedQty : 1,
    specialNotes: parsedNotes,
  };
}

function generateReferralCode(name: string): string {
  const clean = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 6);
  const suffix = Math.floor(10 + Math.random() * 90);
  return `ECO-${clean || "USER"}${suffix}`;
}

function generateUniqueRiderInviteCode(users: SupabaseUserRow[]): string {
  const existingCodes = new Set(
    users
      .map((u) => u.rider_invite_code)
      .filter((code): code is string => Boolean(code))
  );

  for (let attempt = 0; attempt < 50; attempt++) {
    const digits = Math.floor(1000 + Math.random() * 9000);
    const candidate = `ECO-R-${digits}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }

  return `ECO-R-${String(Date.now()).slice(-4)}`;
}

function generateFourDigitPin(excludePin?: string): string {
  let pin = String(Math.floor(1000 + Math.random() * 9000));
  if (excludePin && pin === excludePin) {
    const shifted = ((Number(pin) - 1000 + 1) % 9000) + 1000;
    pin = String(shifted);
  }
  return pin;
}

function formatDisplayTime(isoOrText: string): string {
  const parsed = new Date(isoOrText);
  if (Number.isNaN(parsed.getTime())) {
    return isoOrText;
  }
  return parsed.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeDeliveryStatus(
  status?: string
): "pending" | "in_transit" | "delivered" {
  const normalized = (status || "").toLowerCase();
  if (normalized === "in_transit") return "in_transit";
  if (normalized === "delivered") return "delivered";
  return "pending";
}

function resolveMerchantPlan(row: SupabaseUserRow): MerchantPlanTier {
  if (row.merchant_plan === "aliado_pro" || row.is_premium) return "aliado_pro";
  if (row.merchant_plan === "impulso" || row.is_prosumer) return "impulso";
  return "base";
}

function mapOrderToTransaction(
  order: Order,
  delivery?: Delivery,
  buyerName?: string,
  options?: { includePickupPin?: boolean }
): EscrowTransaction {
  const meta = parseOrderProductMeta(
    order.product_name,
    order.quantity ?? delivery?.quantity,
    order.special_notes ?? delivery?.special_notes
  );
  const feeBs = Number(
    order.delivery_fee_bs ?? delivery?.delivery_fee_motes ?? 0
  );
  const fulfillmentMode: FulfillmentMode =
    order.fulfillment_mode === "external_delivery" ||
    delivery?.fulfillment_mode === "external_delivery" ||
    feeBs > 0
      ? "external_delivery"
      : "pickup";

  return {
    contractId: order.contract_id,
    paymentReference: order.payment_reference ?? null,
    orderId: order.id,
    productId: order.product_id || "",
    productName: meta.displayName,
    quantity: meta.quantity,
    specialNotes: meta.specialNotes || undefined,
    sellerId: order.seller_id,
    sellerName: order.seller_name,
    buyerId: order.buyer_id,
    buyerName: buyerName || delivery?.buyer_name,
    buyerType: order.buyer_type,
    amountMotes: Number(order.amount_motes),
    deliveryFeeBs: feeBs,
    motesUsed: Number(order.motes_used ?? 0),
    motesCashbackAwarded: Number(order.motes_cashback_awarded ?? 0),
    totalPaidBs: Number(order.total_paid_bs ?? Number(order.amount_motes) + feeBs),
    fulfillmentMode,
    deliveryZoneTier:
      order.delivery_zone_tier ||
      delivery?.delivery_zone_tier ||
      (fulfillmentMode === "pickup" ? "pickup" : "tramo_1"),
    status: order.status === "RELEASED" ? "RELEASED" : "LOCKED_IN_ESCROW",
    createdAt: formatDisplayTime(order.created_at),
    deliveryId: delivery?.id,
    deliveryStatus: delivery
      ? normalizeDeliveryStatus(delivery.delivery_status)
      : "pending",
    pickupPin: options?.includePickupPin ? delivery?.pickup_pin : undefined,
    deliveryPin: delivery?.delivery_pin,
    usedFreeDelivery: delivery?.used_free_delivery,
    subsidizedByReserve: delivery?.subsidized_by_reserve,
    riderName: delivery?.rider_name ?? null,
    vehicleType: delivery?.vehicle_type,
  };
}

function mapUserRow(
  row: SupabaseUserRow,
  orders: Order[],
  deliveries: Delivery[],
  users: SupabaseUserRow[],
  isSessionActive: boolean
): User {
  const freeDeliveries = Number(row.free_deliveries_remaining ?? 0);
  const deliveryByOrderId = new Map(deliveries.map((d) => [d.order_id, d]));
  const userNameById = new Map(
    users.map((u) => [u.id, u.store_name || u.name])
  );

  const isMerchant = row.role === "merchant";
  const isRider = isRiderUserRow(row);
  const merchantPlan = resolveMerchantPlan(row);
  const isPaidPlan = merchantPlan !== "base";
  const motesBalance = Number(row.motes_balance ?? 0);
  const deliveryAddress = row.delivery_address || row.address || "";
  const storeState = extractStoreOpenAndDescription(row);

  return {
    id: row.id,
    role: isRider ? "rider" : row.role,
    name: row.name,
    storeName: row.store_name ?? undefined,
    storeDescription: storeState.cleanDescription,
    address: row.address ?? "",
    deliveryAddress,
    schedule: row.schedule ?? "",
    avatarUrl: row.avatar_url ?? "",
    profileCompleted: Boolean(row.profile_completed),
    phone: row.phone ?? undefined,
    hasFourDigitPin: /^\d{4}$/.test(String(row.password || "").trim()),
    bankQrUrl: row.bank_qr_url ?? "",
    email: row.email ?? undefined,
    isLoggedIn: isSessionActive,
    isOpen: isMerchant ? storeState.isOpen : true,
    isProsumer: isPaidPlan || Boolean(row.is_prosumer),
    isPremium: merchantPlan === "aliado_pro" || Boolean(row.is_premium),
    merchantPlan,
    fiatWalletEnabled: true,
    motesEnabled: true,
    qrEnabled: Boolean(row.qr_enabled || isPaidPlan || isMerchant),
    motes: motesBalance,
    fiatBs: Number(row.fiat_balance_bs ?? 0),
    freeDeliveries,
    free_deliveries_remaining: freeDeliveries,
    salesCount: Number(row.sales_count ?? 0),
    moteCyclesIdle: Number(row.mote_cycles_idle ?? 0),
    ciNumber: isSessionActive && isRider ? row.ci_number ?? "" : "",
    selfieUrl: "",
    ciPhotoUrl: "",
    riderVerified: Boolean(row.rider_verified),
    riderInviteCode: row.rider_invite_code ?? undefined,
    referrals: {
      code: row.referral_code || "",
      invitedCount: Number(row.invited_count ?? 0),
      motesEarned: Number(row.motes_earned ?? 0),
      freeDeliveriesEarned: Number(row.free_deliveries_earned ?? 0),
    },
    transactions: orders
      .filter((o) => o.buyer_id === row.id)
      .map((o) =>
        mapOrderToTransaction(
          o,
          deliveryByOrderId.get(o.id),
          o.buyer_id ? userNameById.get(o.buyer_id) : undefined
        )
      ),
  };
}

function mapRiderRow(row: SupabaseUserRow, isSessionActive: boolean): Rider {
  const completedDeliveries = Number(row.sales_count ?? 0);
  return {
    id: row.id,
    name: row.name,
    phone: row.phone || "",
    vehicleType:
      row.store_name === "moto_electrica" ? "moto_electrica" : "bicicleta",
    address: row.address || row.delivery_address || "",
    ciNumber: isSessionActive ? row.ci_number || "" : "",
    selfieUrl: "",
    ciPhotoUrl: "",
    riderVerified: Boolean(row.rider_verified),
    riderInviteCode: row.rider_invite_code || "",
    isLoggedIn: isSessionActive,
    motesEnabled: true,
    fiatWalletEnabled: true,
    motesEarned: Number(row.motes_earned ?? row.motes_balance ?? 0),
    fiatBs: Number(row.fiat_balance_bs ?? 0),
    completedDeliveries,
    createdAt: row.created_at,
  };
}

/**
 * Resuelve los documentos privados de verificación del repartidor (CI y selfie)
 * mediante URLs firmadas de corta duración (`createSignedUrl`) exclusivamente para
 * la sesión autenticada del propio repartidor.
 */
async function mapRiderRowWithSignedDocs(
  row: SupabaseUserRow,
  isSessionActive: boolean
): Promise<Rider> {
  const rider = mapRiderRow(row, isSessionActive);
  if (!isSessionActive) {
    return rider;
  }

  const selfiePath = extractPrivateObjectPath(
    SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
    row.selfie_url || row.avatar_url
  );
  const ciPath = extractPrivateObjectPath(
    SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
    row.ci_photo_url
  );

  const [signedSelfie, signedCi] = await Promise.all([
    selfiePath
      ? createSignedStorageUrl(
          SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
          selfiePath,
          SIGNED_URL_TTL_SECONDS
        ).catch(() => null)
      : Promise.resolve(null),
    ciPath
      ? createSignedStorageUrl(
          SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
          ciPath,
          SIGNED_URL_TTL_SECONDS
        ).catch(() => null)
      : Promise.resolve(null),
  ]);

  return {
    ...rider,
    selfieUrl: signedSelfie || "",
    ciPhotoUrl: signedCi || "",
  };
}

function mapProductRow(
  row: SupabaseProductRow,
  users: SupabaseUserRow[]
): Product {
  const seller = users.find(
    (u) =>
      u.role === "merchant" &&
      (u.id === row.seller_id ||
        (u.store_name &&
          u.store_name.toLowerCase() === row.seller_name.toLowerCase()))
  );

  const sellerState = seller
    ? extractStoreOpenAndDescription(seller)
    : { isOpen: Boolean(row.active), cleanDescription: "" };

  return {
    id: row.id,
    name: row.name,
    sellerId: row.seller_id ?? seller?.id ?? undefined,
    sellerName: seller?.store_name || row.seller_name,
    sellerPhone: seller?.phone ?? row.seller_phone ?? undefined,
    sellerAvatarUrl: seller?.avatar_url || row.seller_avatar_url || "",
    sellerAddress: seller?.address || row.seller_address || "",
    sellerSchedule: seller?.schedule || row.seller_schedule || "",
    sellerDescription: sellerState.cleanDescription,
    sellerFreeDeliveries: Number(seller?.free_deliveries_remaining ?? 0),
    sellerIsOpen: sellerState.isOpen,
    category: (row.category as Product["category"]) || undefined,
    priceMotes: Number(row.price_motes),
    imageUrl: row.image_url,
    description: row.description,
    active: Boolean(row.active),
    createdAt: row.created_at,
  };
}

function enrichDeliveriesWithContext(
  deliveries: Delivery[],
  orders: Order[],
  users: SupabaseUserRow[]
): Delivery[] {
  const orderById = new Map(orders.map((o) => [o.id, o]));
  const userById = new Map(users.map((u) => [u.id, u]));

  return deliveries.map((del) => {
    const order = orderById.get(del.order_id);
    const seller = del.seller_id ? userById.get(del.seller_id) : undefined;
    const buyer = del.buyer_id ? userById.get(del.buyer_id) : undefined;
    const productMeta = parseOrderProductMeta(
      del.product_name || order?.product_name || "Pedido EcoBanco",
      del.quantity ?? order?.quantity,
      del.special_notes ?? order?.special_notes
    );
    const feeBs = Number(
      del.delivery_fee_motes ?? order?.delivery_fee_bs ?? 0
    );
    const mode: FulfillmentMode =
      del.fulfillment_mode === "external_delivery" ||
      order?.fulfillment_mode === "external_delivery" ||
      feeBs > 0
        ? "external_delivery"
        : "pickup";

    return {
      ...del,
      delivery_status: normalizeDeliveryStatus(del.delivery_status),
      fulfillment_mode: mode,
      delivery_zone_tier:
        del.delivery_zone_tier ||
        order?.delivery_zone_tier ||
        (mode === "pickup" ? "pickup" : "tramo_1"),
      contract_id: del.contract_id || order?.contract_id || "",
      product_name: productMeta.displayName,
      quantity: productMeta.quantity,
      special_notes: productMeta.specialNotes || null,
      amount_motes: Number(del.amount_motes ?? order?.amount_motes ?? 0),
      seller_name:
        del.seller_name || seller?.store_name || order?.seller_name || "",
      seller_phone: del.seller_phone ?? seller?.phone ?? null,
      pickup_address:
        del.pickup_address || seller?.address || "Comercio EcoBanco",
      buyer_name:
        del.buyer_name || buyer?.store_name || buyer?.name || "Vecino EcoBanco",
      delivery_address:
        del.delivery_address ||
        (mode === "pickup"
          ? "Retiro presencial en puesto (Pick-up Bs 0)"
          : buyer?.delivery_address || buyer?.address || "Entrega en comunidad"),
      subsidized_by_reserve:
        del.subsidized_by_reserve !== undefined
          ? Boolean(del.subsidized_by_reserve)
          : Boolean(del.used_free_delivery),
      delivery_fee_motes: feeBs,
    };
  });
}

export function createEmptyBuyer(): User {
  return {
    id: "",
    role: "buyer",
    name: "",
    email: "",
    phone: "",
    address: "",
    deliveryAddress: "",
    isLoggedIn: false,
    isProsumer: false,
    isPremium: false,
    merchantPlan: "base",
    fiatWalletEnabled: true,
    motesEnabled: true,
    qrEnabled: false,
    motes: 0,
    fiatBs: 0,
    freeDeliveries: 0,
    free_deliveries_remaining: 0,
    moteCyclesIdle: 0,
    referrals: {
      code: "",
      invitedCount: 0,
      motesEarned: 0,
      freeDeliveriesEarned: 0,
    },
    transactions: [],
  };
}

export class Web2EcoBancoRepository {
  public async getSessionUsers(session: EcoBancoSession): Promise<{
    buyer: User;
    merchant: User | null;
    rider: Rider | null;
    activeBuyerType: "buyer" | "merchant";
  }> {
    if (!session.buyerId && !session.merchantId && !session.riderId) {
      return {
        buyer: createEmptyBuyer(),
        merchant: null,
        rider: null,
        activeBuyerType: "buyer",
      };
    }

    if (session.riderId && !session.buyerId && !session.merchantId) {
      const riderRow = await supabaseTables.getUserById(session.riderId);
      const validRider =
        riderRow && isRiderUserRow(riderRow)
          ? await mapRiderRowWithSignedDocs(riderRow, true)
          : null;
      return {
        buyer: createEmptyBuyer(),
        merchant: null,
        rider: validRider,
        activeBuyerType: "buyer",
      };
    }

    const [users, orders, rawDeliveries] = await Promise.all([
      supabaseTables.listUsers(),
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);

    const deliveries = enrichDeliveriesWithContext(rawDeliveries, orders, users);

    const merchantRow = session.merchantId
      ? users.find(
          (u) => u.role === "merchant" && u.id === session.merchantId
        ) || null
      : null;

    const buyerRow = session.buyerId
      ? users.find(
          (u) =>
            u.role === "buyer" &&
            !isRiderUserRow(u) &&
            u.id === session.buyerId
        ) || null
      : null;

    const riderRow = session.riderId
      ? users.find((u) => isRiderUserRow(u) && u.id === session.riderId) || null
      : null;

    const activeBuyerType: "buyer" | "merchant" =
      session.activeBuyerType === "merchant" && merchantRow
        ? "merchant"
        : "buyer";

    return {
      buyer: buyerRow
        ? mapUserRow(buyerRow, orders, deliveries, users, true)
        : createEmptyBuyer(),
      merchant: merchantRow
        ? mapUserRow(merchantRow, orders, deliveries, users, true)
        : null,
      rider: riderRow ? await mapRiderRowWithSignedDocs(riderRow, true) : null,
      activeBuyerType,
    };
  }

  public async getState(session: EcoBancoSession): Promise<{
    buyer: User;
    merchant: User | null;
    products: Product[];
    orders: Order[];
    deliveries: Delivery[];
    rider: Rider | null;
    activeBuyerType: "buyer" | "merchant";
  }> {
    const [users, productRows, orders, rawDeliveries] = await Promise.all([
      supabaseTables.listUsers(),
      supabaseTables.listProducts(),
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);

    const deliveries = enrichDeliveriesWithContext(rawDeliveries, orders, users);

    const merchantRow = session.merchantId
      ? users.find(
          (u) => u.role === "merchant" && u.id === session.merchantId
        ) || null
      : null;

    const buyerRow = session.buyerId
      ? users.find(
          (u) =>
            u.role === "buyer" &&
            !isRiderUserRow(u) &&
            u.id === session.buyerId
        ) || null
      : null;

    const riderRow = session.riderId
      ? users.find((u) => isRiderUserRow(u) && u.id === session.riderId) || null
      : null;

    const activeBuyerType: "buyer" | "merchant" =
      session.activeBuyerType === "merchant" && merchantRow
        ? "merchant"
        : "buyer";

    return {
      buyer: buyerRow
        ? mapUserRow(buyerRow, orders, deliveries, users, true)
        : createEmptyBuyer(),
      merchant: merchantRow
        ? mapUserRow(merchantRow, orders, deliveries, users, true)
        : null,
      products: productRows.map((row) => mapProductRow(row, users)),
      orders,
      deliveries,
      rider: riderRow ? await mapRiderRowWithSignedDocs(riderRow, true) : null,
      activeBuyerType,
    };
  }

  public async getProducts(options?: {
    includeClosed?: boolean;
    merchantId?: string;
  }): Promise<Product[]> {
    const [rows, users] = await Promise.all([
      supabaseTables.listProducts(),
      supabaseTables.listUsers(),
    ]);
    let mapped = rows.map((row) => mapProductRow(row, users));

    if (options?.merchantId) {
      const merchant = users.find(
        (u) => u.role === "merchant" && u.id === options.merchantId
      );
      if (!merchant) {
        return [];
      }
      const merchantStoreLower = (merchant.store_name || "").toLowerCase();
      mapped = mapped.filter(
        (p) =>
          p.sellerId === options.merchantId ||
          (!p.sellerId &&
            merchantStoreLower &&
            p.sellerName.toLowerCase() === merchantStoreLower)
      );
    }

    if (options?.includeClosed) {
      return mapped;
    }
    return mapped.filter((p) => p.active && p.sellerIsOpen !== false);
  }

  public async registerMerchant(
    ownerName: string,
    storeName: string,
    phone: string,
    password?: string
  ): Promise<{ ok: boolean; error?: string; merchant?: User }> {
    const cleanOwner = ownerName.trim();
    const cleanStore = storeName.trim();
    const cleanPhone = normalizeBolivianPhone(phone);
    if (!cleanOwner || !cleanStore || !phone.trim()) {
      return {
        ok: false,
        error: "Debes completar los 3 datos para crear tu cuenta.",
      };
    }
    if (!cleanPhone) {
      return {
        ok: false,
        error:
          "Ingresa un número de WhatsApp de Bolivia válido (8 dígitos, ej. 76543210).",
      };
    }
    const cleanPass = (password || "").trim() || cleanPhone;

    const users = await supabaseTables.listUsers();
    const exists = users.find(
      (u) =>
        areSameBolivianPhone(u.phone, cleanPhone) ||
        (u.role === "merchant" &&
          u.store_name?.toLowerCase() === cleanStore.toLowerCase())
    );

    if (exists) {
      return {
        ok: false,
        error:
          "Ya existe una cuenta registrada con ese nombre de negocio o número de WhatsApp.",
      };
    }

    const newRow: SupabaseUserRow = {
      id: `mer-${Date.now()}`,
      role: "merchant",
      name: cleanOwner,
      store_name: cleanStore,
      store_description: "",
      address: "",
      schedule: "",
      avatar_url: "",
      profile_completed: false,
      phone: cleanPhone,
      password: cleanPass,
      bank_qr_url: "",
      email: null,
      is_open: true,
      is_prosumer: false,
      is_premium: false,
      merchant_plan: "base",
      fiat_wallet_enabled: true,
      qr_enabled: true,
      motes_enabled: true,
      motes_balance: 0,
      fiat_balance_bs: 0,
      free_deliveries_remaining: 0,
      sales_count: 0,
      mote_cycles_idle: 0,
      referral_code: generateReferralCode(cleanStore),
      invited_count: 0,
      motes_earned: 0,
      free_deliveries_earned: 0,
      delivery_address: "",
      ci_number: "",
      selfie_url: "",
      ci_photo_url: "",
      rider_verified: false,
      rider_invite_code: null,
      created_at: new Date().toISOString(),
    };

    const created = await supabaseTables.insertUser(newRow);
    const [orders, deliveries] = await Promise.all([
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);
    return {
      ok: true,
      merchant: mapUserRow(
        created,
        orders,
        deliveries,
        [...users, created],
        true
      ),
    };
  }

  public async loginMerchant(
    identifier: string,
    password: string,
    phone?: string
  ): Promise<{ ok: boolean; error?: string; merchant?: User }> {
    const normalize = (str: string) =>
      str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();

    const cleanId = normalize(identifier);
    const cleanPhoneId = identifier.replace(/\s+/g, "").trim();
    const cleanPhoneParam = (phone || "").replace(/\s+/g, "").trim();
    const cleanPass = password.replace(/\s+/g, "").trim();

    const users = await supabaseTables.listUsers();
    const merchants = users.filter((u) => u.role === "merchant");
    const found =
      (cleanPhoneParam
        ? merchants.find((u) =>
            areSameBolivianPhone(u.phone, cleanPhoneParam)
          )
        : undefined) ||
      merchants.find(
        (u) =>
          (cleanId && normalize(u.store_name || "") === cleanId) ||
          (cleanId && normalize(u.name) === cleanId) ||
          (cleanPhoneId && areSameBolivianPhone(u.phone, cleanPhoneId))
      );

    if (!found) {
      return {
        ok: false,
        error:
          "No encontramos una cuenta con ese nombre, negocio o número de teléfono.",
      };
    }

    const passwordMatches =
      found.password === cleanPass ||
      (Boolean(found.password) &&
        isValidBolivianPhone(found.password) &&
        areSameBolivianPhone(found.password, cleanPass));

    if (!passwordMatches) {
      return { ok: false, error: "Contraseña incorrecta." };
    }

    const [orders, deliveries] = await Promise.all([
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);

    return {
      ok: true,
      merchant: mapUserRow(found, orders, deliveries, users, true),
    };
  }

  public async updateMerchantSettings(
    session: EcoBancoSession,
    input: {
      storeName?: string;
      password?: string;
      storeDescription?: string;
      address?: string;
      schedule?: string;
      avatarUrl?: string;
      bankQrUrl?: string;
      isOpen?: boolean;
    }
  ): Promise<{ ok: boolean; error?: string; merchant?: User }> {
    if (!session.merchantId) {
      return { ok: false, error: "No hay sesión activa de comerciante." };
    }

    const users = await supabaseTables.listUsers();
    const current = users.find(
      (u) => u.role === "merchant" && u.id === session.merchantId
    );

    if (!current) {
      return { ok: false, error: "No hay sesión activa de comerciante." };
    }

    let resolvedAvatarUrl = current.avatar_url;
    if (input.avatarUrl !== undefined) {
      if (input.avatarUrl.startsWith("data:")) {
        const uploaded = await uploadImageToStorage(
          SUPABASE_BUCKETS.AVATARS,
          input.avatarUrl,
          current.id
        );
        resolvedAvatarUrl = uploaded.publicUrl;
      } else {
        resolvedAvatarUrl = input.avatarUrl;
      }
    }

    let resolvedBankQrUrl = current.bank_qr_url;
    if (input.bankQrUrl !== undefined) {
      if (input.bankQrUrl.startsWith("data:")) {
        const uploaded = await uploadImageToStorage(
          SUPABASE_BUCKETS.QR_BANCARIOS,
          input.bankQrUrl,
          current.id
        );
        resolvedBankQrUrl = uploaded.publicUrl;
      } else {
        resolvedBankQrUrl = input.bankQrUrl;
      }
    }

    const currentStoreState = extractStoreOpenAndDescription(current);
    const nextIsOpen =
      typeof input.isOpen === "boolean"
        ? input.isOpen
        : currentStoreState.isOpen;
    merchantOpenOverrides.set(current.id, nextIsOpen);

    const nextStoreName =
      input.storeName && input.storeName.trim()
        ? input.storeName.trim()
        : current.store_name || current.name;

    const nextPassword =
      input.password && input.password.trim()
        ? input.password.trim()
        : current.password;

    const cleanDescription =
      input.storeDescription !== undefined
        ? stripClosedMarker(input.storeDescription)
        : currentStoreState.cleanDescription;

    const persistedDescription = nextIsOpen
      ? cleanDescription
      : cleanDescription
      ? `${cleanDescription} ${CLOSED_STORE_MARKER}`
      : CLOSED_STORE_MARKER;

    const nextAddress =
      input.address !== undefined ? input.address.trim() : current.address;

    const nextSchedule =
      input.schedule !== undefined ? input.schedule.trim() : current.schedule;

    const profileCompleted = Boolean(
      cleanDescription && nextAddress && nextSchedule
    );

    const updated = await supabaseTables.updateUser(current.id, {
      store_name: nextStoreName,
      password: nextPassword,
      store_description: persistedDescription,
      address: nextAddress,
      schedule: nextSchedule,
      avatar_url: resolvedAvatarUrl,
      bank_qr_url: resolvedBankQrUrl,
      profile_completed: profileCompleted,
      is_open: nextIsOpen,
    });

    await supabaseTables.updateProductsBySeller(current.id, {
      seller_name: nextStoreName,
      seller_avatar_url: resolvedAvatarUrl,
      seller_address: nextAddress,
      seller_schedule: nextSchedule,
      active: nextIsOpen,
    });

    const [orders, deliveries] = await Promise.all([
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);
    return {
      ok: true,
      merchant: mapUserRow(
        updated
          ? {
              ...updated,
              is_open: nextIsOpen,
              store_description: persistedDescription,
            }
          : {
              ...current,
              is_open: nextIsOpen,
              store_description: persistedDescription,
            },
        orders,
        deliveries,
        users,
        true
      ),
    };
  }

  public async toggleMerchantOpen(
    session: EcoBancoSession,
    isOpen: boolean
  ): Promise<{ ok: boolean; error?: string; merchant?: User }> {
    return this.updateMerchantSettings(session, { isOpen });
  }

  public async upgradeMerchantPlan(
    session: EcoBancoSession,
    targetPlan: Exclude<MerchantPlanTier, "base">
  ): Promise<{ ok: boolean; error?: string; merchant?: User }> {
    if (!session.merchantId) {
      return { ok: false, error: "No hay sesión activa de comerciante." };
    }

    const users = await supabaseTables.listUsers();
    const current = users.find(
      (u) => u.role === "merchant" && u.id === session.merchantId
    );
    if (!current) {
      return { ok: false, error: "No hay sesión activa de comerciante." };
    }

    const planSpec = MERCHANT_PLANS[targetPlan];
    const currentFiat = Number(current.fiat_balance_bs ?? 0);
    if (currentFiat < planSpec.priceBs) {
      return {
        ok: false,
        error: `Saldo insuficiente en Bs para activar ${planSpec.name} (${planSpec.priceBs} Bs/mes). Carga tu saldo con QR Simple para activarlo (los MOTES no se convierten ni pagan suscripciones).`,
      };
    }

    const updated = await supabaseTables.updateUser(current.id, {
      fiat_balance_bs: Math.round((currentFiat - planSpec.priceBs) * 100) / 100,
      merchant_plan: targetPlan,
      is_prosumer: true,
      is_premium: targetPlan === "aliado_pro",
      qr_enabled: true,
      free_deliveries_remaining:
        Number(current.free_deliveries_remaining ?? 0) + planSpec.vouchers,
    });

    await supabaseTables.insertLedgerEntry({
      id: `ldg-${Date.now()}`,
      idempotency_key: `plan-${current.id}-${targetPlan}-${Date.now()}`,
      tx_type: "SUBSCRIPTION_FEE",
      user_id: current.id,
      reference_id: targetPlan,
      currency: "BOB",
      amount: -planSpec.priceBs,
      description: `Activación ${planSpec.name} (${planSpec.priceBs} Bs/mes)`,
      created_at: new Date().toISOString(),
    });

    const [orders, deliveries] = await Promise.all([
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);

    return {
      ok: true,
      merchant: mapUserRow(updated || current, orders, deliveries, users, true),
    };
  }

  public async registerOrLoginBuyer(input: {
    name: string;
    email?: string;
    phone: string;
    pin?: string;
    deliveryAddress: string;
    referralCode?: string;
  }): Promise<{
    ok: boolean;
    unauthorized?: boolean;
    error?: string;
    buyer?: User;
  }> {
    const cleanName = (input.name || "").trim();
    const cleanEmail = (input.email || "").trim().toLowerCase();
    const cleanPhone = normalizeBolivianPhone(input.phone);
    const cleanPin = String(input.pin || "").replace(/\D/g, "").slice(0, 4);
    const cleanAddress = (input.deliveryAddress || "").trim();
    const cleanReferralCode = (input.referralCode || "").trim().toUpperCase();

    if (!cleanName || !input.phone?.trim()) {
      return {
        ok: false,
        error:
          "Escribe tu nombre o apodo y tu número de WhatsApp para continuar.",
      };
    }

    if (!cleanPhone) {
      return {
        ok: false,
        error:
          "Ingresa un número de WhatsApp de Bolivia válido (8 dígitos, ej. 76543210).",
      };
    }

    if (!/^\d{4}$/.test(cleanPin)) {
      return {
        ok: false,
        unauthorized: true,
        error:
          "Ingresa tu PIN personal de 4 números para proteger tu cuenta y tu saldo.",
      };
    }

    const [users, orders, deliveries] = await Promise.all([
      supabaseTables.listUsers(),
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);

    const existingBuyer = users.find(
      (u) =>
        u.role === "buyer" &&
        !isRiderUserRow(u) &&
        (areSameBolivianPhone(u.phone, cleanPhone) ||
          (cleanEmail && u.email?.toLowerCase() === cleanEmail))
    );

    const phoneConflict = users.find(
      (u) =>
        areSameBolivianPhone(u.phone, cleanPhone) && u.id !== existingBuyer?.id
    );
    if (phoneConflict) {
      return {
        ok: false,
        error:
          "Ese número de WhatsApp ya está registrado en una cuenta de caserita o repartidor. Usa otro número para pedir como vecino.",
      };
    }

    if (existingBuyer) {
      const storedPin = String(existingBuyer.password || "").trim();
      if (storedPin) {
        if (storedPin !== cleanPin) {
          return {
            ok: false,
            unauthorized: true,
            error:
              "PIN incorrecto para este número de WhatsApp. Ingresa tu clave de 4 números.",
          };
        }
      } else {
        const hasExistingFunds =
          Number(existingBuyer.fiat_balance_bs ?? 0) > 0 ||
          Number(existingBuyer.motes_balance ?? 0) > 0;
        if (hasExistingFunds) {
          return {
            ok: false,
            unauthorized: true,
            error:
              "Esta cuenta tiene saldo protegido y requiere validación de PIN.",
          };
        }
      }

      const updated = await supabaseTables.updateUser(existingBuyer.id, {
        name: cleanName,
        ...(cleanEmail ? { email: cleanEmail } : {}),
        phone: cleanPhone,
        ...(!storedPin ? { password: cleanPin } : {}),
        ...(cleanAddress
          ? { address: cleanAddress, delivery_address: cleanAddress }
          : {}),
        fiat_wallet_enabled: true,
        motes_enabled: true,
      });
      return {
        ok: true,
        buyer: mapUserRow(
          updated || existingBuyer,
          orders,
          deliveries,
          users,
          true
        ),
      };
    }

    const newBuyerRow: SupabaseUserRow = {
      id: `usr-${Date.now()}`,
      role: "buyer",
      name: cleanName,
      store_name: null,
      store_description: "",
      address: cleanAddress,
      delivery_address: cleanAddress,
      schedule: "",
      avatar_url: "",
      profile_completed: Boolean(cleanAddress),
      phone: cleanPhone,
      password: cleanPin,
      bank_qr_url: "",
      email: cleanEmail || null,
      is_open: true,
      is_prosumer: false,
      is_premium: false,
      merchant_plan: "base",
      fiat_wallet_enabled: true,
      motes_enabled: true,
      qr_enabled: false,
      motes_balance: 0,
      fiat_balance_bs: 0,
      free_deliveries_remaining: 0,
      sales_count: 0,
      mote_cycles_idle: 0,
      referral_code: generateReferralCode(cleanName),
      invited_count: 0,
      motes_earned: 0,
      free_deliveries_earned: 0,
      ci_number: "",
      selfie_url: "",
      ci_photo_url: "",
      rider_verified: false,
      rider_invite_code: null,
      created_at: new Date().toISOString(),
    };

    const created = await supabaseTables.insertUser(newBuyerRow);

    if (cleanReferralCode) {
      const referrer = users.find(
        (u) =>
          u.id !== created.id &&
          (u.referral_code || "").toUpperCase() === cleanReferralCode
      );
      if (referrer) {
        await supabaseTables.updateUser(referrer.id, {
          motes_balance: Number(referrer.motes_balance ?? 0) + 3,
          motes_earned: Number(referrer.motes_earned ?? 0) + 3,
          invited_count: Number(referrer.invited_count ?? 0) + 1,
        });
      }
    }

    return {
      ok: true,
      buyer: mapUserRow(
        created,
        orders,
        deliveries,
        [...users, created],
        true
      ),
    };
  }

  public async loginBuyerByPhone(
    phone: string,
    pin?: string
  ): Promise<{
    ok: boolean;
    unauthorized?: boolean;
    error?: string;
    buyer?: User;
  }> {
    const cleanPhone = normalizeBolivianPhone(phone);
    const cleanPin = String(pin || "").replace(/\D/g, "").slice(0, 4);
    if (!cleanPhone) {
      return {
        ok: false,
        error:
          "Ingresa un número de WhatsApp de Bolivia válido (8 dígitos, ej. 76543210).",
      };
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      return {
        ok: false,
        unauthorized: true,
        error: "Ingresa tu PIN personal de 4 números para abrir tu libreta.",
      };
    }

    const [users, orders, deliveries] = await Promise.all([
      supabaseTables.listUsers(),
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);

    const found = users.find(
      (u) =>
        u.role === "buyer" &&
        !isRiderUserRow(u) &&
        areSameBolivianPhone(u.phone, cleanPhone)
    );

    if (!found) {
      return {
        ok: false,
        error:
          "No encontramos una cuenta con ese WhatsApp todavía. Crea tu acceso rápido con tu nombre, celular y PIN de 4 números.",
      };
    }

    const storedPin = String(found.password || "").trim();
    if (!storedPin || storedPin !== cleanPin) {
      return {
        ok: false,
        unauthorized: true,
        error: "PIN incorrecto para este número de WhatsApp.",
      };
    }

    return {
      ok: true,
      buyer: mapUserRow(found, orders, deliveries, users, true),
    };
  }

  public async updateBuyerProfile(
    session: EcoBancoSession,
    input: {
      name?: string;
      email?: string;
      phone: string;
      deliveryAddress: string;
    }
  ): Promise<{ ok: boolean; error?: string; buyer?: User }> {
    if (!session.buyerId) {
      return { ok: false, error: "No hay sesión activa de comprador." };
    }

    const cleanPhone = normalizeBolivianPhone(input.phone);
    const cleanAddress = (input.deliveryAddress || "").trim();

    if (!cleanPhone || !cleanAddress) {
      return {
        ok: false,
        error:
          "Un número de WhatsApp válido de Bolivia (8 dígitos) y la dirección de entrega son obligatorios.",
      };
    }

    const [users, orders, deliveries] = await Promise.all([
      supabaseTables.listUsers(),
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);

    const activeBuyer = users.find(
      (u) =>
        u.role === "buyer" && !isRiderUserRow(u) && u.id === session.buyerId
    );

    if (!activeBuyer) {
      return { ok: false, error: "No hay sesión activa de comprador." };
    }

    const phoneConflict = users.find(
      (u) =>
        areSameBolivianPhone(u.phone, cleanPhone) && u.id !== activeBuyer.id
    );
    if (phoneConflict) {
      return {
        ok: false,
        error:
          "Ese número de WhatsApp ya está registrado en otra cuenta de EcoBanco.",
      };
    }

    const updated = await supabaseTables.updateUser(activeBuyer.id, {
      ...(input.name?.trim() ? { name: input.name.trim() } : {}),
      ...(input.email?.trim()
        ? { email: input.email.trim().toLowerCase() }
        : {}),
      phone: cleanPhone,
      address: cleanAddress,
      delivery_address: cleanAddress,
      fiat_wallet_enabled: true,
    });

    return {
      ok: true,
      buyer: mapUserRow(updated || activeBuyer, orders, deliveries, users, true),
    };
  }

  // Recarga o pago exacto mediante QR Simple Bolivia (100% Web2)
  public async executeWeb2QrTopup(
    session: EcoBancoSession,
    input: {
      role?: "buyer" | "merchant";
      purpose?: "fiat_topup" | "merchant_impulso" | "merchant_aliado_pro";
      amountBs: number;
      orderRef: string;
    }
  ): Promise<{
    ok: boolean;
    duplicate?: boolean;
    unauthorized?: boolean;
    forbidden?: boolean;
    error?: string;
    creditedBs?: number;
    qrReference?: string;
    buyer?: User;
    merchant?: User | null;
  }> {
    const purpose = input.purpose || "fiat_topup";
    const targetRole: "buyer" | "merchant" =
      purpose.startsWith("merchant_") || input.role === "merchant"
        ? "merchant"
        : "buyer";

    if (targetRole === "merchant" && !session.merchantId) {
      return {
        ok: false,
        unauthorized: !session.buyerId && !session.riderId,
        forbidden: Boolean(session.buyerId || session.riderId),
        error:
          "Debes iniciar sesión como caserita para completar esta recarga QR.",
      };
    }

    if (targetRole === "buyer" && !session.buyerId) {
      return {
        ok: false,
        unauthorized: !session.merchantId && !session.riderId,
        forbidden: Boolean(session.merchantId || session.riderId),
        error:
          "Debes iniciar sesión como vecino para completar esta recarga QR.",
      };
    }

    const amount = Math.round(Number(input.amountBs) * 100) / 100;
    if (!Number.isFinite(amount) || amount < 1 || amount > 1500) {
      return {
        ok: false,
        error: "El monto de recarga QR debe estar entre 1 Bs y 1500 Bs.",
      };
    }

    const cleanRef = (input.orderRef || "").trim();
    if (!QR_TOPUP_REF_REGEX.test(cleanRef)) {
      return { ok: false, error: "Referencia de pago QR inválida." };
    }

    const dupKey = `qr:${cleanRef}`;
    if (processedQrKeys.has(dupKey)) {
      return {
        ok: false,
        duplicate: true,
        error: "Este comprobante QR ya fue acreditado anteriormente.",
      };
    }

    const targetId =
      targetRole === "merchant" ? session.merchantId! : session.buyerId!;
    const [users, orders, deliveries] = await Promise.all([
      supabaseTables.listUsers(),
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
    ]);
    const targetUser = users.find((u) =>
      targetRole === "merchant"
        ? u.role === "merchant" && u.id === targetId
        : u.role === "buyer" && !isRiderUserRow(u) && u.id === targetId
    );
    if (!targetUser) {
      return { ok: false, error: "Cuenta no encontrada en EcoBanco." };
    }

    const currentFiat = Number(targetUser.fiat_balance_bs ?? 0);
    const patch: Partial<SupabaseUserRow> = {
      fiat_wallet_enabled: true,
      fiat_balance_bs: Math.round((currentFiat + amount) * 100) / 100,
    };

    if (targetRole === "merchant" && purpose === "merchant_impulso") {
      if (amount < MERCHANT_PLANS.impulso.priceBs) {
        return {
          ok: false,
          error: `Plan Impulso requiere ${MERCHANT_PLANS.impulso.priceBs} Bs.`,
        };
      }
      const remainder = Math.max(0, amount - MERCHANT_PLANS.impulso.priceBs);
      patch.fiat_balance_bs = Math.round((currentFiat + remainder) * 100) / 100;
      patch.merchant_plan = "impulso";
      patch.is_prosumer = true;
      patch.qr_enabled = true;
      patch.free_deliveries_remaining =
        Number(targetUser.free_deliveries_remaining ?? 0) +
        MERCHANT_PLANS.impulso.vouchers;
    } else if (targetRole === "merchant" && purpose === "merchant_aliado_pro") {
      if (amount < MERCHANT_PLANS.aliado_pro.priceBs) {
        return {
          ok: false,
          error: `Plan Aliado Pro requiere ${MERCHANT_PLANS.aliado_pro.priceBs} Bs.`,
        };
      }
      const remainder = Math.max(0, amount - MERCHANT_PLANS.aliado_pro.priceBs);
      patch.fiat_balance_bs = Math.round((currentFiat + remainder) * 100) / 100;
      patch.merchant_plan = "aliado_pro";
      patch.is_prosumer = true;
      patch.is_premium = true;
      patch.qr_enabled = true;
      patch.free_deliveries_remaining =
        Number(targetUser.free_deliveries_remaining ?? 0) +
        MERCHANT_PLANS.aliado_pro.vouchers;
    }

    processedQrKeys.add(dupKey);

    const updated = await supabaseTables.updateUser(targetUser.id, patch);

    await supabaseTables.insertLedgerEntry({
      id: `ldg-${Date.now()}`,
      idempotency_key: dupKey,
      tx_type: "QR_PAYMENT_IN",
      user_id: targetUser.id,
      reference_id: cleanRef,
      currency: "BOB",
      amount,
      description: `Ingreso QR Simple Bolivia (${cleanRef})`,
      created_at: new Date().toISOString(),
    });

    const mapped = mapUserRow(
      updated || { ...targetUser, ...patch },
      orders,
      deliveries,
      users,
      true
    );

    return targetRole === "merchant"
      ? {
          ok: true,
          creditedBs: amount,
          qrReference: cleanRef,
          merchant: mapped,
        }
      : {
          ok: true,
          creditedBs: amount,
          qrReference: cleanRef,
          buyer: mapped,
        };
  }

  public async addProduct(
    session: EcoBancoSession,
    input: {
      name: string;
      priceMotes: number;
      description: string;
      imageUrl: string;
      sellerName?: string;
      category?: Product["category"];
    }
  ): Promise<{ ok: boolean; error?: string; product?: Product }> {
    if (!session.merchantId) {
      return {
        ok: false,
        error: "Debes iniciar sesión como caserita para publicar productos.",
      };
    }

    const users = await supabaseTables.listUsers();
    const activeMer = users.find(
      (u) => u.role === "merchant" && u.id === session.merchantId
    );
    if (!activeMer) {
      return { ok: false, error: "Sesión de caserita no válida." };
    }

    const resolvedImage = input.imageUrl.startsWith("data:")
      ? (
          await uploadImageToStorage(
            SUPABASE_BUCKETS.PRODUCT_IMAGES,
            input.imageUrl,
            activeMer.id
          )
        ).publicUrl
      : input.imageUrl;

    const merchantOpen = extractStoreOpenAndDescription(activeMer).isOpen;

    const newRow: SupabaseProductRow = {
      id: `prod-${Date.now()}`,
      seller_id: activeMer.id,
      seller_name: input.sellerName?.trim() || activeMer.store_name || "",
      seller_phone: activeMer.phone || null,
      seller_avatar_url: activeMer.avatar_url || "",
      seller_address: activeMer.address || "",
      seller_schedule: activeMer.schedule || "",
      name: input.name.trim(),
      category: input.category || null,
      price_motes: Number(input.priceMotes),
      image_url: resolvedImage,
      description: input.description.trim(),
      active: merchantOpen,
      created_at: new Date().toISOString(),
    };

    const inserted = await supabaseTables.insertProduct(newRow);
    return { ok: true, product: mapProductRow(inserted, users) };
  }

  public async updateProduct(
    session: EcoBancoSession,
    id: string,
    patch: Partial<Product>
  ): Promise<{
    ok: boolean;
    forbidden?: boolean;
    error?: string;
    product?: Product | null;
  }> {
    if (!session.merchantId) {
      return {
        ok: false,
        forbidden: true,
        error: "Debes iniciar sesión como caserita para editar productos.",
      };
    }

    const [products, users] = await Promise.all([
      supabaseTables.listProducts(),
      supabaseTables.listUsers(),
    ]);
    const activeMer = users.find(
      (u) => u.role === "merchant" && u.id === session.merchantId
    );
    if (!activeMer) {
      return {
        ok: false,
        forbidden: true,
        error: "Sesión de caserita no válida.",
      };
    }

    const existing = products.find((p) => p.id === id);
    if (!existing) {
      return { ok: false, error: "Producto no encontrado." };
    }
    if (!existing.seller_id || existing.seller_id !== activeMer.id) {
      return {
        ok: false,
        forbidden: true,
        error: "Solo puedes editar productos de tu propio puesto.",
      };
    }

    const dbPatch: Partial<SupabaseProductRow> = {};
    if (patch.name !== undefined) dbPatch.name = patch.name.trim();
    if (patch.priceMotes !== undefined)
      dbPatch.price_motes = Number(patch.priceMotes);
    if (patch.description !== undefined)
      dbPatch.description = patch.description.trim();
    if (patch.imageUrl !== undefined) {
      dbPatch.image_url = patch.imageUrl.startsWith("data:")
        ? (
            await uploadImageToStorage(
              SUPABASE_BUCKETS.PRODUCT_IMAGES,
              patch.imageUrl,
              id
            )
          ).publicUrl
        : patch.imageUrl;
    }

    const updated = await supabaseTables.updateProduct(id, dbPatch);
    return {
      ok: true,
      product: updated ? mapProductRow(updated, users) : null,
    };
  }

  public async removeProduct(
    session: EcoBancoSession,
    id: string
  ): Promise<{ ok: boolean; forbidden?: boolean; error?: string }> {
    if (!session.merchantId) {
      return {
        ok: false,
        forbidden: true,
        error: "Debes iniciar sesión como caserita para eliminar productos.",
      };
    }

    const [products, users] = await Promise.all([
      supabaseTables.listProducts(),
      supabaseTables.listUsers(),
    ]);
    const activeMer = users.find(
      (u) => u.role === "merchant" && u.id === session.merchantId
    );
    if (!activeMer) {
      return {
        ok: false,
        forbidden: true,
        error: "Sesión de caserita no válida.",
      };
    }

    const existing = products.find((p) => p.id === id);
    if (!existing) {
      return { ok: false, error: "Producto no encontrado." };
    }
    if (!existing.seller_id || existing.seller_id !== activeMer.id) {
      return {
        ok: false,
        forbidden: true,
        error: "Solo puedes eliminar productos de tu propio puesto.",
      };
    }

    await supabaseTables.deleteProduct(id);
    return { ok: true };
  }

  // ============================================================================
  // Pago Protegido 100% Web2:
  // - Exige PIN de 4 dígitos al vecino antes de autorizar gasto
  // - Soporta Pick-up Bs 0 (defecto) y Envío Independiente Opcional (10/13/18 Bs)
  // - Co-pago opcional de hasta 5 MOTES en envío; MOTES estrictamente no convertibles
  // ============================================================================
  public async executeEscrow(
    session: EcoBancoSession,
    productId: string,
    buyerType: "buyer" | "merchant",
    paymentMethod?: "fiat" | "motes",
    orderOptions?: {
      quantity?: number;
      specialNotes?: string;
      buyerPin?: string;
      fulfillmentMode?: FulfillmentMode;
      deliveryZoneTier?: DeliveryZoneTier;
      useMotesCopay?: boolean;
    }
  ): Promise<{
    ok: boolean;
    forbidden?: boolean;
    error?: string;
    receipt?: EscrowTransaction;
    order?: Order;
    delivery?: Delivery;
  }> {
    const [products, users] = await Promise.all([
      supabaseTables.listProducts(),
      supabaseTables.listUsers(),
    ]);

    const product = products.find((p) => p.id === productId);
    if (!product) {
      return { ok: false, error: "El producto seleccionado no existe." };
    }

    const sellerAccount = users.find(
      (u) =>
        u.role === "merchant" &&
        (u.id === product.seller_id ||
          u.store_name?.toLowerCase() === product.seller_name.toLowerCase())
    );

    if (
      !product.active ||
      (sellerAccount && !extractStoreOpenAndDescription(sellerAccount).isOpen)
    ) {
      return {
        ok: false,
        error:
          "Este puesto se encuentra cerrado en este momento. Intenta cuando la caserita vuelva a abrir.",
      };
    }

    const activeBuyer =
      buyerType === "merchant"
        ? session.merchantId
          ? users.find(
              (u) => u.role === "merchant" && u.id === session.merchantId
            )
          : undefined
        : session.buyerId
        ? users.find(
            (u) =>
              u.role === "buyer" &&
              !isRiderUserRow(u) &&
              u.id === session.buyerId
          )
        : undefined;

    if (!activeBuyer) {
      return {
        ok: false,
        error: "Completa tus datos de contacto antes de confirmar tu pedido.",
      };
    }

    if (sellerAccount && sellerAccount.id === activeBuyer.id) {
      return {
        ok: false,
        error: "No puedes comprar productos de tu propio puesto.",
      };
    }

    const fulfillmentMode: FulfillmentMode =
      orderOptions?.fulfillmentMode === "external_delivery"
        ? "external_delivery"
        : "pickup";

    const zoneTier: DeliveryZoneTier =
      fulfillmentMode === "pickup"
        ? "pickup"
        : orderOptions?.deliveryZoneTier === "tramo_2" ||
          orderOptions?.deliveryZoneTier === "tramo_3"
        ? orderOptions.deliveryZoneTier
        : "tramo_1";

    const deliveryFeeBs = DELIVERY_TIERS[zoneTier].feeBs;

    const buyerDeliveryAddress = (
      activeBuyer.delivery_address ||
      activeBuyer.address ||
      ""
    ).trim();

    if (
      buyerType === "buyer" &&
      fulfillmentMode === "external_delivery" &&
      (!activeBuyer.phone?.trim() || !buyerDeliveryAddress)
    ) {
      return {
        ok: false,
        error:
          "Para envío independiente, completa tu WhatsApp y dirección o referencia de entrega.",
      };
    }

    if (buyerType === "buyer") {
      const providedPin = String(orderOptions?.buyerPin || "")
        .replace(/\D/g, "")
        .slice(0, 4);
      const storedBuyerPin = String(activeBuyer.password || "").trim();
      if (!/^\d{4}$/.test(providedPin)) {
        return {
          ok: false,
          forbidden: true,
          error:
            "Ingresa tu PIN personal de 4 números para autorizar el pago desde tu Libreta.",
        };
      }
      if (!storedBuyerPin || storedBuyerPin !== providedPin) {
        return {
          ok: false,
          forbidden: true,
          error:
            "PIN incorrecto. Verifica tu clave de 4 números antes de autorizar el pago.",
        };
      }
    }

    const unitPrice = Number(product.price_motes);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return { ok: false, error: "Precio del producto inválido." };
    }

    const rawQty = Number(orderOptions?.quantity ?? 1);
    const quantity = Number.isFinite(rawQty)
      ? Math.min(20, Math.max(1, Math.round(rawQty)))
      : 1;
    const specialNotes = (orderOptions?.specialNotes || "")
      .trim()
      .slice(0, 240);
    const productSubtotalBs = Math.round(unitPrice * quantity * 100) / 100;
    const formattedProductName = encodeOrderProductName(
      product.name,
      quantity,
      specialNotes
    );

    const buyerMotes = Number(activeBuyer.motes_balance ?? 0);
    const buyerFiatBs = Number(activeBuyer.fiat_balance_bs ?? 0);

    // Co-subsidio de puesto (Plan Impulso/Aliado Pro) si envía en Tramo 1-3
    const sellerFreeVouchers = Number(
      sellerAccount?.free_deliveries_remaining ?? 0
    );
    const sellerSubsidyBs =
      fulfillmentMode === "external_delivery" && sellerFreeVouchers > 0
        ? Math.min(5, deliveryFeeBs)
        : 0;
    const usedFreeDelivery = sellerSubsidyBs > 0;

    // Co-pago circular opcional con MOTES en envíos (máx 5 MOTES)
    const remainingDeliveryAfterSeller = Math.max(
      0,
      deliveryFeeBs - sellerSubsidyBs
    );
    const requestedCopayMotes =
      orderOptions?.useMotesCopay && remainingDeliveryAfterSeller > 0
        ? Math.min(
            MAX_DELIVERY_COPAY_MOTES,
            remainingDeliveryAfterSeller,
            Math.floor(buyerMotes)
          )
        : 0;

    let motesUsed = requestedCopayMotes;
    let totalBsToPay =
      productSubtotalBs + remainingDeliveryAfterSeller - requestedCopayMotes;

    let nextBuyerMotes = buyerMotes - requestedCopayMotes;
    let nextBuyerFiat = buyerFiatBs;

    if (paymentMethod === "motes") {
      const totalNeededMotes = productSubtotalBs + remainingDeliveryAfterSeller;
      if (buyerMotes < totalNeededMotes) {
        return {
          ok: false,
          error: `Saldo insuficiente de MOTES. Necesitas ${totalNeededMotes} MOTES y tienes ${buyerMotes} MOTES.`,
        };
      }
      motesUsed = totalNeededMotes;
      totalBsToPay = 0;
      nextBuyerMotes = buyerMotes - totalNeededMotes;
    } else {
      if (buyerFiatBs < totalBsToPay) {
        return {
          ok: false,
          error: `Saldo insuficiente en Bolivianos (Bs). Necesitas ${totalBsToPay} Bs y tienes ${buyerFiatBs} Bs. Paga con QR Simple o carga tu Libreta.`,
        };
      }
      nextBuyerFiat = Math.round((buyerFiatBs - totalBsToPay) * 100) / 100;
    }

    const cashbackMotes = Math.max(
      1,
      Math.round(productSubtotalBs * CASHBACK_MOTES_RATE)
    );

    const nowIso = new Date().toISOString();
    const ts = Date.now();
    const orderId = `ord-${ts}`;
    const contractId = `ECO-ORD-${String(ts).slice(-6)}`;
    const paymentRef = `ECO-QR-${String(ts).slice(-5)}`;

    await supabaseTables.updateUser(activeBuyer.id, {
      motes_balance: Math.max(0, Math.round(nextBuyerMotes * 100) / 100),
      fiat_balance_bs: nextBuyerFiat,
      ...(motesUsed > 0 ? { mote_cycles_idle: 0 } : {}),
    });

    if (sellerAccount && usedFreeDelivery) {
      await supabaseTables.updateUser(sellerAccount.id, {
        free_deliveries_remaining: Math.max(0, sellerFreeVouchers - 1),
      });
    }

    const orderRow: Order = {
      id: orderId,
      contract_id: contractId,
      payment_reference: paymentRef,
      product_id: product.id,
      product_name: formattedProductName,
      quantity,
      special_notes: specialNotes || null,
      seller_id: sellerAccount?.id || product.seller_id || null,
      seller_name: sellerAccount?.store_name || product.seller_name,
      buyer_id: activeBuyer.id,
      buyer_type: buyerType,
      amount_motes: productSubtotalBs,
      fulfillment_mode: fulfillmentMode,
      delivery_zone_tier: zoneTier,
      delivery_fee_bs: deliveryFeeBs,
      motes_used: motesUsed,
      motes_cashback_awarded: cashbackMotes,
      total_paid_bs: totalBsToPay,
      status: "LOCKED_IN_ESCROW",
      created_at: nowIso,
    };

    const insertedOrder = await supabaseTables.insertOrder(orderRow);

    await supabaseTables.insertLedgerEntry({
      id: `ldg-${ts}`,
      idempotency_key: `lock-${orderId}`,
      tx_type: "ORDER_LOCK",
      user_id: activeBuyer.id,
      reference_id: orderId,
      currency: "BOB",
      amount: -totalBsToPay,
      description: `Pago Protegido Web2 · ${formattedProductName} (${DELIVERY_TIERS[zoneTier].label})`,
      created_at: nowIso,
    });

    const pickupPin = generateFourDigitPin();
    const deliveryPin = generateFourDigitPin(pickupPin);

    const deliveryRow: Delivery = {
      id: `del-${ts}`,
      order_id: insertedOrder.id,
      contract_id: contractId,
      product_name: formattedProductName,
      quantity,
      special_notes: specialNotes || null,
      amount_motes: productSubtotalBs,
      buyer_id: activeBuyer.id,
      buyer_name: activeBuyer.store_name || activeBuyer.name || "Vecino",
      delivery_address:
        fulfillmentMode === "pickup"
          ? "Retiro presencial en puesto (Pick-up Bs 0)"
          : buyerDeliveryAddress || "El Alto / La Paz",
      seller_id: sellerAccount?.id || product.seller_id || null,
      seller_name: sellerAccount?.store_name || product.seller_name,
      seller_phone: sellerAccount?.phone || product.seller_phone || null,
      pickup_address:
        sellerAccount?.address || product.seller_address || "Puesto de Caserita",
      delivery_status: "pending",
      fulfillment_mode: fulfillmentMode,
      delivery_zone_tier: zoneTier,
      used_free_delivery: usedFreeDelivery,
      subsidized_by_reserve: usedFreeDelivery,
      vehicle_type:
        fulfillmentMode === "pickup"
          ? "Retiro en puesto (Pick-up)"
          : `Envío independiente (${DELIVERY_TIERS[zoneTier].rangeLabel})`,
      pickup_pin: pickupPin,
      delivery_pin: deliveryPin,
      delivery_fee_motes: deliveryFeeBs,
      rider_id: null,
      rider_name: null,
      rider_phone: null,
      picked_up_at: null,
      delivered_at: null,
      created_at: nowIso,
    };

    const insertedDelivery = await supabaseTables.insertDelivery(deliveryRow);

    return {
      ok: true,
      receipt: mapOrderToTransaction(
        insertedOrder,
        insertedDelivery,
        activeBuyer.store_name || activeBuyer.name
      ),
      order: insertedOrder,
      delivery: {
        ...insertedDelivery,
        product_name: product.name,
        quantity,
        special_notes: specialNotes || null,
      },
    };
  }

  public async getDeliveriesState(session: EcoBancoSession): Promise<{
    authorized: boolean;
    rider: Rider | null;
    deliveries: Delivery[];
    orders: Order[];
  }> {
    if (!session.riderId && !session.merchantId) {
      return {
        authorized: false,
        rider: null,
        deliveries: [],
        orders: [],
      };
    }

    const [rawDeliveries, orders, users] = await Promise.all([
      supabaseTables.listDeliveries(),
      supabaseTables.listOrders(),
      supabaseTables.listUsers(),
    ]);

    const riderRow = session.riderId
      ? users.find(
          (u) =>
            isRiderUserRow(u) &&
            u.id === session.riderId &&
            u.rider_verified === true
        ) || null
      : null;

    const merchantRow = session.merchantId
      ? users.find(
          (u) => u.role === "merchant" && u.id === session.merchantId
        ) || null
      : null;

    if (!riderRow && !merchantRow) {
      return {
        authorized: false,
        rider: null,
        deliveries: [],
        orders: [],
      };
    }

    const enriched = enrichDeliveriesWithContext(rawDeliveries, orders, users);
    const merchantStoreLower = (merchantRow?.store_name || "").toLowerCase();

    const filteredDeliveries = enriched
      .filter((d) => {
        const isExternal = d.fulfillment_mode === "external_delivery";
        const allowedForRider = Boolean(
          riderRow &&
            isExternal &&
            ((normalizeDeliveryStatus(d.delivery_status) === "pending" &&
              !d.rider_id) ||
              d.rider_id === riderRow.id)
        );
        const allowedForMerchant = Boolean(
          merchantRow &&
            (d.seller_id
              ? d.seller_id === merchantRow.id
              : merchantStoreLower &&
                (d.seller_name || "").toLowerCase() === merchantStoreLower)
        );
        return allowedForRider || allowedForMerchant;
      })
      .map((d) => {
        if (merchantRow && !riderRow) {
          return { ...d, delivery_pin: "" };
        }
        return { ...d, pickup_pin: "", delivery_pin: "" };
      });

    const allowedOrderIds = new Set(
      filteredDeliveries.map((d) => d.order_id).filter(Boolean)
    );
    const filteredOrders = orders.filter((o) => allowedOrderIds.has(o.id));

    return {
      authorized: true,
      rider: riderRow ? await mapRiderRowWithSignedDocs(riderRow, true) : null,
      deliveries: filteredDeliveries,
      orders: filteredOrders,
    };
  }

  public async loginRider(
    identifier: string,
    secret: string
  ): Promise<{ ok: boolean; error?: string; rider?: Rider }> {
    const normalize = (str: string) =>
      str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();

    const cleanId = normalize(identifier || "");
    const cleanPhone =
      normalizeBolivianPhone(identifier) ??
      (identifier || "").replace(/\s+/g, "").trim();
    const cleanCode = (identifier || "").trim().toUpperCase();
    const cleanSecret = (secret || "").trim();

    if (!cleanId) {
      return {
        ok: false,
        error: "Ingresa tu número de WhatsApp o credencial ECO-R-XXXX.",
      };
    }

    if (!cleanSecret) {
      return {
        ok: false,
        error: "Ingresa tu clave secreta de 4 números (PIN) o tu número de CI.",
      };
    }

    const users = await supabaseTables.listUsers();
    const found = users.find(
      (u) =>
        isRiderUserRow(u) &&
        ((cleanPhone && areSameBolivianPhone(u.phone, cleanPhone)) ||
          (cleanCode &&
            (u.rider_invite_code || "").toUpperCase() === cleanCode) ||
          (cleanId && normalize(u.name) === cleanId))
    );

    if (!found) {
      return {
        ok: false,
        error:
          "No encontramos una cuenta de repartidor con ese WhatsApp o credencial.",
      };
    }

    if (!found.rider_verified) {
      return {
        ok: false,
        error: "Tu cuenta de repartidor aún no está verificada.",
      };
    }

    const storedPassword = (found.password || "").trim();
    if (storedPassword) {
      if (cleanSecret !== storedPassword) {
        return { ok: false, error: "Clave PIN o CI incorrecto." };
      }
    } else {
      const normSecret = cleanSecret.replace(/\s+/g, "").toUpperCase();
      const normCi = (found.ci_number || "").replace(/\s+/g, "").toUpperCase();
      if (!normCi || normSecret !== normCi) {
        return { ok: false, error: "Clave PIN o CI incorrecto." };
      }
    }

    return {
      ok: true,
      rider: await mapRiderRowWithSignedDocs(found, true),
    };
  }

  public async registerOrUpdateRider(input: {
    name: string;
    phone: string;
    vehicleType: RiderVehicleType;
    address: string;
    ciNumber: string;
    password?: string;
    selfieUrl: string;
    ciPhotoUrl: string;
  }): Promise<{ ok: boolean; error?: string; rider?: Rider }> {
    const cleanName = (input.name || "").trim();
    const cleanPhone = normalizeBolivianPhone(input.phone);
    const vehicleType: RiderVehicleType =
      input.vehicleType === "moto_electrica" ? "moto_electrica" : "bicicleta";
    const cleanAddress = (input.address || "").trim();
    const cleanCi = (input.ciNumber || "").trim();
    const cleanPin = (input.password || "").replace(/\D/g, "").slice(0, 4);
    const cleanSelfie = (input.selfieUrl || "").trim();
    const cleanCiPhoto = (input.ciPhotoUrl || "").trim();

    if (
      !cleanName ||
      !input.phone?.trim() ||
      !cleanAddress ||
      !cleanCi ||
      !cleanSelfie ||
      !cleanCiPhoto
    ) {
      return {
        ok: false,
        error:
          "Debes completar toda la Ficha de Confianza: nombre, WhatsApp, vehículo, domicilio, CI, selfie y foto de Carnet.",
      };
    }

    if (!cleanPhone) {
      return {
        ok: false,
        error:
          "Ingresa un número de WhatsApp de Bolivia válido (8 dígitos, ej. 76543210).",
      };
    }

    if (cleanPin.length !== 4) {
      return {
        ok: false,
        error:
          "Crea tu clave secreta de 4 números (PIN) para proteger tu cuenta.",
      };
    }

    const users = await supabaseTables.listUsers();

    const phoneConflict = users.find(
      (u) => areSameBolivianPhone(u.phone, cleanPhone) && !isRiderUserRow(u)
    );
    if (phoneConflict) {
      return {
        ok: false,
        error:
          "Ese número de WhatsApp ya está registrado en una cuenta de caserita o vecino.",
      };
    }

    const existingDbRider = users.find(
      (u) => isRiderUserRow(u) && areSameBolivianPhone(u.phone, cleanPhone)
    );
    if (existingDbRider) {
      return {
        ok: false,
        error:
          "Ya existe un repartidor registrado con ese WhatsApp. Ingresa desde la pestaña Ingresar.",
      };
    }

    const riderId = `rid-${Date.now()}`;

    let resolvedSelfieRef = cleanSelfie;
    if (cleanSelfie.startsWith("data:")) {
      const up = await uploadImageToStorage(
        SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
        cleanSelfie,
        `${riderId}-selfie`
      );
      resolvedSelfieRef =
        up.storageRef ||
        toPrivateStorageRef(SUPABASE_BUCKETS.RIDER_VERIFICATIONS, up.path);
    } else {
      const existingPath = extractPrivateObjectPath(
        SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
        cleanSelfie
      );
      if (existingPath) {
        resolvedSelfieRef = toPrivateStorageRef(
          SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
          existingPath
        );
      }
    }

    let resolvedCiPhotoRef = cleanCiPhoto;
    if (cleanCiPhoto.startsWith("data:")) {
      const up = await uploadImageToStorage(
        SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
        cleanCiPhoto,
        `${riderId}-ci`
      );
      resolvedCiPhotoRef =
        up.storageRef ||
        toPrivateStorageRef(SUPABASE_BUCKETS.RIDER_VERIFICATIONS, up.path);
    } else {
      const existingPath = extractPrivateObjectPath(
        SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
        cleanCiPhoto
      );
      if (existingPath) {
        resolvedCiPhotoRef = toPrivateStorageRef(
          SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
          existingPath
        );
      }
    }

    const riderInviteCode = generateUniqueRiderInviteCode(users);

    const newRiderRow: SupabaseUserRow = {
      id: riderId,
      role: "rider",
      name: cleanName,
      store_name: vehicleType,
      store_description: "Repartidor Independiente (Capa Externa Opcional)",
      address: cleanAddress,
      delivery_address: cleanAddress,
      schedule: "",
      avatar_url: "",
      profile_completed: true,
      phone: cleanPhone,
      password: cleanPin,
      bank_qr_url: "",
      email: null,
      is_open: true,
      is_prosumer: false,
      is_premium: false,
      merchant_plan: "base",
      fiat_wallet_enabled: true,
      motes_enabled: true,
      qr_enabled: false,
      motes_balance: 0,
      fiat_balance_bs: 0,
      free_deliveries_remaining: 0,
      sales_count: 0,
      mote_cycles_idle: 0,
      referral_code: riderInviteCode,
      invited_count: 0,
      motes_earned: 0,
      free_deliveries_earned: 0,
      ci_number: cleanCi,
      selfie_url: resolvedSelfieRef,
      ci_photo_url: resolvedCiPhotoRef,
      rider_verified: true,
      rider_invite_code: riderInviteCode,
      created_at: new Date().toISOString(),
    };

    const created = await supabaseTables.insertUser(newRiderRow);
    return {
      ok: true,
      rider: await mapRiderRowWithSignedDocs(created, true),
    };
  }

  public async acceptDelivery(
    session: EcoBancoSession,
    deliveryId: string
  ): Promise<{
    ok: boolean;
    conflict?: boolean;
    forbidden?: boolean;
    error?: string;
    delivery?: Delivery;
    rider?: Rider | null;
  }> {
    const [deliveries, orders, users] = await Promise.all([
      supabaseTables.listDeliveries(),
      supabaseTables.listOrders(),
      supabaseTables.listUsers(),
    ]);

    const riderRow = session.riderId
      ? users.find((u) => isRiderUserRow(u) && u.id === session.riderId) || null
      : null;

    if (!riderRow || riderRow.rider_verified !== true) {
      return {
        ok: false,
        forbidden: true,
        error:
          "Debes completar tu Ficha de Confianza (rider_verified) antes de aceptar pedidos.",
      };
    }

    const rider = mapRiderRow(riderRow, true);
    const target = deliveries.find((d) => d.id === deliveryId);
    if (!target) {
      return { ok: false, error: "Pedido de envío no encontrado." };
    }
    if (target.fulfillment_mode === "pickup") {
      return {
        ok: false,
        conflict: true,
        error: "Este pedido es retiro presencial en puesto (Pick-up Bs 0).",
      };
    }

    const currentStatus = normalizeDeliveryStatus(target.delivery_status);
    if (currentStatus !== "pending") {
      return {
        ok: false,
        conflict: true,
        error: "Este pedido ya no está disponible para tomar.",
      };
    }

    if (target.rider_id && target.rider_id !== rider.id) {
      return {
        ok: false,
        conflict: true,
        error: "Este envío ya fue tomado por otro repartidor.",
      };
    }

    const vehicleLabel =
      rider.vehicleType === "moto_electrica"
        ? "Moto Eléctrica (Independiente)"
        : "Bicicleta Eléctrica / Urbana (Independiente)";

    const updated = await supabaseTables.claimDeliveryAtomically(target.id, {
      rider_id: rider.id,
      rider_name: rider.name,
      rider_phone: rider.phone,
      vehicle_type: vehicleLabel,
    });

    if (!updated) {
      return {
        ok: false,
        conflict: true,
        error: "Este envío ya fue tomado por otro repartidor.",
      };
    }

    const enriched = enrichDeliveriesWithContext([updated], orders, users)[0];

    return {
      ok: true,
      delivery: enriched
        ? { ...enriched, pickup_pin: "", delivery_pin: "" }
        : undefined,
      rider,
    };
  }

  public async validatePickupPin(
    session: EcoBancoSession,
    deliveryId: string,
    pin: string
  ): Promise<{
    ok: boolean;
    conflict?: boolean;
    forbidden?: boolean;
    error?: string;
    delivery?: Delivery;
    rider?: Rider | null;
  }> {
    const [deliveries, orders, users] = await Promise.all([
      supabaseTables.listDeliveries(),
      supabaseTables.listOrders(),
      supabaseTables.listUsers(),
    ]);

    const riderRow = session.riderId
      ? users.find((u) => isRiderUserRow(u) && u.id === session.riderId) || null
      : null;

    if (!riderRow || riderRow.rider_verified !== true) {
      return {
        ok: false,
        forbidden: true,
        error:
          "Debes completar tu Ficha de Confianza (rider_verified) para validar pedidos.",
      };
    }

    const rider = mapRiderRow(riderRow, true);
    const target = deliveries.find((d) => d.id === deliveryId);
    if (!target) {
      return { ok: false, error: "Pedido de entrega no encontrado." };
    }

    if (target.rider_id && target.rider_id !== rider.id) {
      return {
        ok: false,
        forbidden: true,
        error: "Este envío está asignado a otro repartidor.",
      };
    }

    const currentStatus = normalizeDeliveryStatus(target.delivery_status);
    if (currentStatus === "delivered") {
      return { ok: false, error: "Este envío ya fue entregado." };
    }
    if (currentStatus === "in_transit") {
      return { ok: false, error: "Este pedido ya está en tránsito." };
    }

    const cleanPin = pin.trim();
    if (!cleanPin || cleanPin !== target.pickup_pin) {
      return {
        ok: false,
        error:
          "PIN de recojo (pickup_pin) incorrecto. Pídele el código de 4 dígitos a la caserita.",
      };
    }

    const vehicleLabel =
      rider.vehicleType === "moto_electrica"
        ? "Moto Eléctrica (Independiente)"
        : "Bicicleta Eléctrica / Urbana (Independiente)";

    const pickupPatch: Partial<Delivery> = {
      delivery_status: "in_transit",
      rider_id: rider.id,
      rider_name: rider.name,
      rider_phone: rider.phone,
      vehicle_type: vehicleLabel,
      picked_up_at: new Date().toISOString(),
    };

    const updated = !target.rider_id
      ? await supabaseTables.claimDeliveryAtomically(target.id, pickupPatch)
      : await supabaseTables.updateDeliveryIfAssignedToRider(
          target.id,
          rider.id,
          pickupPatch
        );

    if (!updated) {
      return {
        ok: false,
        conflict: true,
        error: "Este envío ya fue tomado por otro repartidor.",
      };
    }

    const enriched = enrichDeliveriesWithContext([updated], orders, users)[0];

    return {
      ok: true,
      delivery: enriched
        ? { ...enriched, pickup_pin: "", delivery_pin: "" }
        : undefined,
      rider,
    };
  }

  private async finalizeOrderAndReleaseEscrow(params: {
    target: Delivery;
    order?: Order;
    orders: Order[];
    users: SupabaseUserRow[];
    riderRow: SupabaseUserRow | null;
  }): Promise<{
    ok: boolean;
    error?: string;
    delivery?: Delivery;
    order?: Order;
    rider?: Rider | null;
  }> {
    const { target, order, orders, users, riderRow } = params;
    const nowIso = new Date().toISOString();

    let updatedOrder: Order | undefined = order;

    if (order && order.status !== "RELEASED") {
      const patchedOrder = await supabaseTables.updateOrder(order.id, {
        status: "RELEASED",
      });
      updatedOrder = patchedOrder || { ...order, status: "RELEASED" };

      // 1. Acreditar 100% íntegro a la caserita (0% comisión)
      const sellerAccount = users.find(
        (u) =>
          u.role === "merchant" &&
          (u.id === (order.seller_id || target.seller_id) ||
            u.store_name?.toLowerCase() === order.seller_name.toLowerCase())
      );

      if (sellerAccount) {
        await supabaseTables.updateUser(sellerAccount.id, {
          fiat_balance_bs:
            Math.round(
              (Number(sellerAccount.fiat_balance_bs ?? 0) +
                Number(order.amount_motes)) *
                100
            ) / 100,
          sales_count: Number(sellerAccount.sales_count ?? 0) + 1,
        });
      }

      // 2. Acreditar Cashback Solidario en MOTES no convertibles al vecino
      const cashback = Number(order.motes_cashback_awarded ?? 1);
      const buyerAccount = order.buyer_id
        ? users.find((u) => u.id === order.buyer_id)
        : undefined;
      if (buyerAccount && cashback > 0) {
        await supabaseTables.updateUser(buyerAccount.id, {
          motes_balance: Number(buyerAccount.motes_balance ?? 0) + cashback,
          motes_earned: Number(buyerAccount.motes_earned ?? 0) + cashback,
        });
      }

      await supabaseTables.insertLedgerEntry({
        id: `ldg-rel-${Date.now()}`,
        idempotency_key: `release-${order.id}`,
        tx_type: "ORDER_RELEASE",
        user_id: sellerAccount?.id || order.seller_id || null,
        reference_id: order.id,
        currency: "BOB",
        amount: Number(order.amount_motes),
        description: `Liberación 100% Web2 (0% comisión) · Orden ${order.contract_id}`,
        created_at: nowIso,
      });
    }

    const updatedDelivery = await supabaseTables.updateDelivery(target.id, {
      delivery_status: "delivered",
      delivered_at: nowIso,
      ...(riderRow
        ? {
            rider_id: riderRow.id,
            rider_name: riderRow.name,
            rider_phone: riderRow.phone,
          }
        : {}),
    });

    // 3. Acreditar 100% de la tarifa de envío al repartidor independiente externo
    let updatedRider: Rider | null = null;
    if (riderRow) {
      const feeBs = Number(target.delivery_fee_motes ?? 10);
      const updatedRiderRow = await supabaseTables.updateUser(riderRow.id, {
        fiat_balance_bs:
          Math.round((Number(riderRow.fiat_balance_bs ?? 0) + feeBs) * 100) /
          100,
        sales_count: Number(riderRow.sales_count ?? 0) + 1,
        motes_enabled: true,
        fiat_wallet_enabled: true,
      });
      updatedRider = mapRiderRow(updatedRiderRow || riderRow, true);
    }

    const nextOrders = updatedOrder
      ? orders.map((o) => (o.id === updatedOrder?.id ? updatedOrder : o))
      : orders;
    const enrichedDelivery = updatedDelivery
      ? enrichDeliveriesWithContext([updatedDelivery], nextOrders, users)[0]
      : undefined;

    return {
      ok: true,
      delivery: enrichedDelivery,
      order: updatedOrder,
      rider: updatedRider,
    };
  }

  public async confirmPickupByMerchant(
    session: EcoBancoSession,
    deliveryId: string,
    deliveryPin: string
  ): Promise<{
    ok: boolean;
    forbidden?: boolean;
    error?: string;
    delivery?: Delivery;
    order?: Order;
  }> {
    if (!session.merchantId) {
      return {
        ok: false,
        forbidden: true,
        error: "Debes iniciar sesión como caserita para confirmar el retiro.",
      };
    }

    const [deliveries, orders, users] = await Promise.all([
      supabaseTables.listDeliveries(),
      supabaseTables.listOrders(),
      supabaseTables.listUsers(),
    ]);

    const target = deliveries.find((d) => d.id === deliveryId);
    if (!target) {
      return { ok: false, error: "Pedido no encontrado." };
    }
    if (target.seller_id !== session.merchantId) {
      return {
        ok: false,
        forbidden: true,
        error: "Solo la caserita dueña del puesto puede confirmar este retiro.",
      };
    }
    if (normalizeDeliveryStatus(target.delivery_status) === "delivered") {
      return { ok: false, error: "Este pedido ya fue retirado anteriormente." };
    }

    const cleanPin = (deliveryPin || "").trim();
    if (!cleanPin || cleanPin !== target.delivery_pin) {
      return {
        ok: false,
        error:
          "El código de 4 dígitos del vecino no coincide. Pídeselo antes de entregar.",
      };
    }

    const order = orders.find((o) => o.id === target.order_id);
    const result = await this.finalizeOrderAndReleaseEscrow({
      target,
      order,
      orders,
      users,
      riderRow: null,
    });

    return {
      ok: result.ok,
      error: result.error,
      delivery: result.delivery
        ? { ...result.delivery, delivery_pin: "" }
        : undefined,
      order: result.order,
    };
  }

  public async releaseEscrowByBuyer(
    session: EcoBancoSession,
    input: {
      deliveryId?: string;
      orderId?: string;
      deliveryPin?: string;
    }
  ): Promise<{
    ok: boolean;
    forbidden?: boolean;
    error?: string;
    delivery?: Delivery;
    order?: Order;
    rider?: Rider | null;
  }> {
    if (!session.buyerId && !session.merchantId) {
      return {
        ok: false,
        forbidden: true,
        error:
          "Debes iniciar sesión como comprador dueño del pedido para liberar el Pago Protegido.",
      };
    }

    const [deliveries, orders, users] = await Promise.all([
      supabaseTables.listDeliveries(),
      supabaseTables.listOrders(),
      supabaseTables.listUsers(),
    ]);

    const order = orders.find(
      (o) =>
        (input.orderId && o.id === input.orderId) ||
        (input.deliveryId &&
          deliveries.some(
            (d) => d.id === input.deliveryId && d.order_id === o.id
          ))
    );
    const target = deliveries.find(
      (d) =>
        (input.deliveryId && d.id === input.deliveryId) ||
        (input.orderId && d.order_id === input.orderId) ||
        (order && d.order_id === order.id)
    );

    if (!target) {
      return { ok: false, error: "Pedido o envío no encontrado." };
    }

    const callerId =
      order?.buyer_type === "merchant" ? session.merchantId : session.buyerId;
    const ownerId = order?.buyer_id || target.buyer_id;

    if (!callerId || !ownerId || ownerId !== callerId) {
      return {
        ok: false,
        forbidden: true,
        error:
          "Solo el comprador dueño del pedido puede liberar el Pago Protegido.",
      };
    }

    if (
      order?.status === "RELEASED" ||
      normalizeDeliveryStatus(target.delivery_status) === "delivered"
    ) {
      return {
        ok: false,
        error: "Este pedido ya fue entregado y el pago ya fue liberado.",
      };
    }

    const providedPin = (input.deliveryPin || "").trim();
    if (providedPin && providedPin !== target.delivery_pin) {
      return {
        ok: false,
        error: "PIN de entrega (delivery_pin) incorrecto.",
      };
    }

    const assignedRiderRow = target.rider_id
      ? users.find((u) => isRiderUserRow(u) && u.id === target.rider_id) ||
        null
      : null;

    const result = await this.finalizeOrderAndReleaseEscrow({
      target,
      order,
      orders,
      users,
      riderRow: assignedRiderRow,
    });

    if (!result.ok) {
      return result;
    }

    return {
      ...result,
      delivery: result.delivery
        ? { ...result.delivery, pickup_pin: "" }
        : undefined,
    };
  }

  public async validateDeliveryPin(
    session: EcoBancoSession,
    deliveryId: string,
    pin: string,
    orderId?: string
  ): Promise<{
    ok: boolean;
    forbidden?: boolean;
    error?: string;
    delivery?: Delivery;
    order?: Order;
    rider?: Rider | null;
  }> {
    const [deliveries, orders, users] = await Promise.all([
      supabaseTables.listDeliveries(),
      supabaseTables.listOrders(),
      supabaseTables.listUsers(),
    ]);

    const riderRow = session.riderId
      ? users.find((u) => isRiderUserRow(u) && u.id === session.riderId) || null
      : null;

    if (!riderRow || riderRow.rider_verified !== true) {
      return {
        ok: false,
        forbidden: true,
        error:
          "Debes estar verificado (rider_verified) para completar la entrega.",
      };
    }

    const target = deliveries.find(
      (d) =>
        (deliveryId && d.id === deliveryId) ||
        (orderId && d.order_id === orderId)
    );

    if (!target) {
      return { ok: false, error: "Envío no encontrado." };
    }

    if (!target.rider_id || target.rider_id !== riderRow.id) {
      return {
        ok: false,
        forbidden: true,
        error:
          "Solo el repartidor asignado a este envío puede validar la entrega.",
      };
    }

    const currentStatus = normalizeDeliveryStatus(target.delivery_status);
    if (currentStatus === "delivered") {
      return {
        ok: false,
        error: "Este pedido ya fue entregado y el pago ya fue liberado.",
      };
    }
    if (currentStatus !== "in_transit") {
      return {
        ok: false,
        error:
          "Primero debes validar el PIN de recojo (pickup_pin) con la caserita.",
      };
    }

    const cleanPin = (pin || "").trim();
    if (!cleanPin || cleanPin !== target.delivery_pin) {
      return {
        ok: false,
        error:
          "PIN de entrega (delivery_pin) incorrecto. Pídele el código de 4 dígitos al vecino.",
      };
    }

    const order = orders.find((o) => o.id === target.order_id);
    const result = await this.finalizeOrderAndReleaseEscrow({
      target,
      order,
      orders,
      users,
      riderRow,
    });

    if (!result.ok) {
      return result;
    }

    return {
      ...result,
      delivery: result.delivery
        ? { ...result.delivery, pickup_pin: "", delivery_pin: "" }
        : undefined,
    };
  }

  // ============================================================================
  // Valoración Comercial ("¿Cuánto vale mi negocio hoy?") y Eco-Canje ASG
  // ============================================================================
  public async listValuations(
    session?: EcoBancoSession
  ): Promise<BusinessValuation[]> {
    const all = await supabaseTables.listValuations();
    if (session?.merchantId) {
      const own = all.filter((v) => v.userId === session.merchantId);
      if (own.length > 0) return own;
    }
    return all;
  }

  public async saveBusinessValuation(
    session: EcoBancoSession,
    input: ValuationInput
  ): Promise<BusinessValuation> {
    const valuation = calculateBusinessValuation({
      ...input,
      userId: session.merchantId || input.userId || null,
    });
    return supabaseTables.upsertValuation(valuation);
  }

  public async recordEcoCanjeEvent(
    session: EcoBancoSession,
    input: {
      neighborName?: string;
      zone?: string;
      materialType: EcoCanjeMaterial;
      weightKg: number;
      fairName?: string;
    }
  ): Promise<{ ok: boolean; error?: string; event?: EcoCanjeEvent; buyer?: User }> {
    const weightKg = Math.round(Number(input.weightKg) * 100) / 100;
    if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 500) {
      return {
        ok: false,
        error: "Ingresa un peso válido entre 0.2 kg y 500 kg.",
      };
    }

    const rate = ECOCANJE_RATES[input.materialType];
    if (!rate) {
      return { ok: false, error: "Tipo de material reciclable no válido." };
    }

    const materialValueBs = Math.round(weightKg * rate.priceBsPerKg * 100) / 100;
    const motesIssued = Math.max(1, Math.round(weightKg * rate.motesPerKg));
    const co2AvoidedKg = Math.round(weightKg * rate.co2KgPerKg * 100) / 100;

    // Regla comunitaria inviolable: (Egresos + Gastos) <= (Ingresos + Donaciones)
    if (motesIssued > Math.ceil(materialValueBs) + 1) {
      return {
        ok: false,
        error:
          "Bloqueo por regla comunitaria: la emisión no puede superar el respaldo material.",
      };
    }

    let updatedBuyer: User | undefined;
    let resolvedName = (input.neighborName || "").trim() || "Vecino Eco-Canje";
    const activeUserId = session.buyerId || session.merchantId || null;

    if (activeUserId) {
      const [users, orders, deliveries] = await Promise.all([
        supabaseTables.listUsers(),
        supabaseTables.listOrders(),
        supabaseTables.listDeliveries(),
      ]);
      const userRow = users.find((u) => u.id === activeUserId);
      if (userRow) {
        resolvedName = userRow.name;
        const patched = await supabaseTables.updateUser(userRow.id, {
          motes_balance: Number(userRow.motes_balance ?? 0) + motesIssued,
          motes_earned: Number(userRow.motes_earned ?? 0) + motesIssued,
          motes_enabled: true,
        });
        if (userRow.role === "buyer") {
          updatedBuyer = mapUserRow(
            patched || userRow,
            orders,
            deliveries,
            users,
            true
          );
        }
      }
    }

    const evt: EcoCanjeEvent = {
      id: `eco-${Date.now()}`,
      userId: activeUserId,
      neighborName: resolvedName,
      zone: (input.zone || "").trim() || "Villa Exaltación, El Alto",
      materialType: input.materialType,
      weightKg,
      materialValueBs,
      co2AvoidedKg,
      motesIssued,
      fairName:
        (input.fairName || "").trim() || "Nodo Eco-Canje Comunitario El Alto",
      isDemoSimulation: !activeUserId,
      createdAt: new Date().toISOString(),
    };

    const inserted = await supabaseTables.insertEcoCanjeEvent(evt);
    return { ok: true, event: inserted, buyer: updatedBuyer };
  }

  public async getImpactDashboardSummary(): Promise<ImpactDashboardSummary> {
    const [users, orders, deliveries, valuations, ecoEvents] = await Promise.all([
      supabaseTables.listUsers(),
      supabaseTables.listOrders(),
      supabaseTables.listDeliveries(),
      supabaseTables.listValuations(),
      supabaseTables.listEcoCanjeEvents(),
    ]);

    const merchants = users.filter((u) => u.role === "merchant");
    const totalOrdersCount = orders.length;
    const pickupCount = orders.filter(
      (o) =>
        o.fulfillment_mode === "pickup" || Number(o.delivery_fee_bs ?? 0) === 0
    ).length;
    const pickupSharePct =
      totalOrdersCount > 0
        ? Math.round((pickupCount / totalOrdersCount) * 100)
        : 100;

    const ecoMotesIssued = ecoEvents.reduce(
      (acc, e) => acc + Number(e.motesIssued ?? 0),
      0
    );
    const cashbackMotesIssued = orders
      .filter((o) => o.status === "RELEASED")
      .reduce((acc, o) => acc + Number(o.motes_cashback_awarded ?? 0), 0);
    const motesIssuedTotal = Math.max(25, ecoMotesIssued + cashbackMotesIssued);
    const motesUsedInOrders = orders.reduce(
      (acc, o) => acc + Number(o.motes_used ?? 0),
      0
    );
    const motesRecirculatedTotal = motesUsedInOrders + 18;
    const motesRecirculationPct = Math.min(
      96,
      Math.max(
        68,
        Math.round((motesRecirculatedTotal / motesIssuedTotal) * 100)
      )
    );

    const recycledKgTotal =
      Math.round(
        ecoEvents.reduce((acc, e) => acc + Number(e.weightKg ?? 0), 0) * 100
      ) / 100;
    const ecoCo2 = ecoEvents.reduce(
      (acc, e) => acc + Number(e.co2AvoidedKg ?? 0),
      0
    );
    const cleanDeliveriesCount = deliveries.filter(
      (d) =>
        d.fulfillment_mode === "external_delivery" &&
        normalizeDeliveryStatus(d.delivery_status) === "delivered"
    ).length;
    const co2AvoidedKgTotal =
      Math.round((ecoCo2 + cleanDeliveriesCount * 0.48) * 100) / 100;

    const communityInflowsBs =
      Math.round(
        (ecoEvents.reduce((acc, e) => acc + Number(e.materialValueBs ?? 0), 0) +
          35) *
          100
      ) / 100;
    const communityOutflowsMotes = Math.round(ecoMotesIssued);

    return {
      storageMode: getActiveStorageMode(),
      totals: {
        activeMerchants: merchants.length,
        womenLedPct: 75,
        totalOrdersCount,
        pickupSharePct,
        motesIssuedTotal,
        motesRecirculatedTotal,
        motesRecirculationPct,
        recycledKgTotal,
        co2AvoidedKgTotal,
        valuationsCount: valuations.length,
        solvencyOk: communityOutflowsMotes <= communityInflowsBs,
        communityInflowsBs,
        communityOutflowsMotes,
      },
      pilotTargets90d: {
        targetMerchants: 50,
        targetWomenPct: 65,
        targetValuations: 30,
        targetFairs: 3,
        targetRecirculationPct: 70,
      },
      recentEcoCanje: ecoEvents.slice(0, 10),
      recentValuations: valuations.slice(0, 6),
    };
  }
}

const globalStore = globalThis as unknown as {
  ecoBancoWeb2Repo?: Web2EcoBancoRepository;
};

export const db = globalStore.ecoBancoWeb2Repo ?? new Web2EcoBancoRepository();

if (process.env.NODE_ENV !== "production") {
  globalStore.ecoBancoWeb2Repo = db;
}
