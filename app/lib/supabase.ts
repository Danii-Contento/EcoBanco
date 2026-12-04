import {
  BusinessValuation,
  Delivery,
  EcoCanjeEvent,
  Order,
  StorageBucket,
} from "../types/ecobanco";
import {
  FallbackLedgerEntryRow,
  FallbackProductRow,
  FallbackUserRow,
  getResilientStoreState,
} from "./demoFallbackState";
import { calculateBusinessValuation } from "./valuationEngine";

export const SUPABASE_BUCKETS = {
  AVATARS: "avatars",
  PRODUCT_IMAGES: "product-images",
  QR_BANCARIOS: "qr-bancarios",
  RIDER_VERIFICATIONS: "rider-verifications",
} as const satisfies Record<string, StorageBucket>;

export const VALID_BUCKETS: ReadonlyArray<StorageBucket> = [
  SUPABASE_BUCKETS.AVATARS,
  SUPABASE_BUCKETS.PRODUCT_IMAGES,
  SUPABASE_BUCKETS.QR_BANCARIOS,
  SUPABASE_BUCKETS.RIDER_VERIFICATIONS,
];

export type SupabaseUserRow = FallbackUserRow;
export type SupabaseProductRow = FallbackProductRow;
export type SupabaseLedgerEntryRow = FallbackLedgerEntryRow;

export interface SupabaseDeliveryRow {
  id: string;
  order_id: string;
  contract_id?: string | null;
  buyer_id: string | null;
  seller_id: string | null;
  pickup_address: string;
  delivery_status: string;
  fulfillment_mode?: "pickup" | "external_delivery";
  delivery_zone_tier?: "pickup" | "tramo_1" | "tramo_2" | "tramo_3";
  used_free_delivery: boolean;
  subsidized_by_reserve?: boolean;
  vehicle_type: string;
  pickup_pin?: string | null;
  delivery_pin?: string | null;
  delivery_fee_motes?: number;
  rider_id?: string | null;
  rider_name?: string | null;
  rider_phone?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  quantity?: number;
  special_notes?: string | null;
  created_at: string;
}

export function isRiderUserRow(row: SupabaseUserRow): boolean {
  return (
    row.role === "rider" ||
    row.id.startsWith("rid-") ||
    Boolean(row.rider_invite_code)
  );
}

const SUPABASE_TIMEOUT_MS = 3500;
const CIRCUIT_OPEN_MS = 60_000;

const globalCircuit = globalThis as unknown as {
  ecoBancoSupabaseDownUntil?: number;
  ecoBancoSeeded?: boolean;
};

function isCircuitOpen(): boolean {
  return Boolean(
    globalCircuit.ecoBancoSupabaseDownUntil &&
      Date.now() < globalCircuit.ecoBancoSupabaseDownUntil
  );
}

function tripCircuit(): void {
  globalCircuit.ecoBancoSupabaseDownUntil = Date.now() + CIRCUIT_OPEN_MS;
}

function clearCircuit(): void {
  globalCircuit.ecoBancoSupabaseDownUntil = 0;
}

export function getActiveStorageMode(): "supabase" | "resilient_memory" {
  if (!isSupabaseConfigured() || isCircuitOpen()) {
    return "resilient_memory";
  }
  return "supabase";
}

function getSupabaseCredentials(): { url: string; key: string } {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (
    !url ||
    !key ||
    url.includes("tu-proyecto.supabase.co") ||
    key === "tu-anon-key" ||
    key === "tu-service-role-key" ||
    key.startsWith("tu_")
  ) {
    throw new Error(
      "Supabase no está configurado. Activando modo resiliente en memoria."
    );
  }

  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  try {
    getSupabaseCredentials();
    return true;
  } catch {
    return false;
  }
}

type SupabaseTable =
  | "users"
  | "products"
  | "orders"
  | "deliveries"
  | "ledger_entries"
  | "merchant_valuations"
  | "ecocanje_events";

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = SUPABASE_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function restRequest<T>(
  table: SupabaseTable,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    query?: string;
    body?: unknown;
    prefer?: string;
  } = {}
): Promise<T> {
  if (isCircuitOpen()) {
    throw new Error("SUPABASE_CIRCUIT_OPEN");
  }
  const creds = getSupabaseCredentials();
  const queryPart = options.query ? `?${options.query}` : "";
  const headers: Record<string, string> = {
    apikey: creds.key,
    Authorization: `Bearer ${creds.key}`,
    "Content-Type": "application/json",
  };

  if (options.prefer) {
    headers["Prefer"] = options.prefer;
  }

  let res: Response;
  try {
    res = await fetchWithTimeout(`${creds.url}/rest/v1/${table}${queryPart}`, {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });
  } catch (err) {
    tripCircuit();
    throw err;
  }

  if (res.status >= 500) {
    tripCircuit();
  } else {
    clearCircuit();
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase ${table} error (${res.status}): ${errText}`);
  }

  if (res.status === 204) {
    return [] as unknown as T;
  }

  return (await res.json()) as T;
}

async function restWriteWithSchemaFallback<T>(
  table: SupabaseTable,
  method: "POST" | "PATCH",
  payload: Record<string, unknown>,
  query?: string,
  prefer = "return=representation"
): Promise<T> {
  const mutable: Record<string, unknown> = { ...payload };
  for (let attempt = 0; attempt < 15; attempt++) {
    try {
      return await restRequest<T>(table, {
        method,
        query,
        body: mutable,
        prefer,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      const missingColMatch =
        msg.match(/Could not find the '([^']+)' column/) ||
        msg.match(/column "([^"]+)" of relation/);
      if (missingColMatch && missingColMatch[1] in mutable) {
        delete mutable[missingColMatch[1]];
        if (Object.keys(mutable).length === 0 && method === "PATCH") {
          return [] as unknown as T;
        }
        continue;
      }
      throw err;
    }
  }
  return restRequest<T>(table, {
    method,
    query,
    body: mutable,
    prefer,
  });
}

function isSchemaMissingError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("404") ||
    msg.includes("PGRST205") ||
    msg.includes("42P01") ||
    msg.includes("SUPABASE_CIRCUIT_OPEN")
  );
}

async function withResilientFallback<T>(
  remoteFn: () => Promise<T>,
  memoryFn: () => T | Promise<T>
): Promise<T> {
  if (!isSupabaseConfigured() || isCircuitOpen()) {
    return memoryFn();
  }
  try {
    return await remoteFn();
  } catch (err) {
    if (!isSchemaMissingError(err)) {
      tripCircuit();
    }
    return memoryFn();
  }
}

function deriveDeterministicPin(seed: string, salt: number): string {
  let hash = 2166136261 ^ salt;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = (Math.abs(hash) % 9000) + 1000;
  return String(num);
}

function normalizeDeliveryRow(raw: SupabaseDeliveryRow): Delivery {
  const pickupPin =
    raw.pickup_pin || deriveDeterministicPin(raw.id || "del", 17);
  let deliveryPin =
    raw.delivery_pin || deriveDeterministicPin(raw.id || "del", 83);
  if (deliveryPin === pickupPin) {
    const shifted = ((Number(deliveryPin) - 1000 + 1) % 9000) + 1000;
    deliveryPin = String(shifted);
  }

  const fee = Number(raw.delivery_fee_motes ?? 0);
  const mode =
    raw.fulfillment_mode === "external_delivery" || fee > 0
      ? "external_delivery"
      : "pickup";

  return {
    id: raw.id,
    order_id: raw.order_id,
    contract_id: raw.contract_id ?? null,
    buyer_id: raw.buyer_id ?? null,
    seller_id: raw.seller_id ?? null,
    pickup_address: raw.pickup_address ?? "",
    delivery_status: raw.delivery_status || "pending",
    fulfillment_mode: mode,
    delivery_zone_tier:
      raw.delivery_zone_tier || (mode === "pickup" ? "pickup" : "tramo_1"),
    used_free_delivery: Boolean(raw.used_free_delivery),
    subsidized_by_reserve:
      raw.subsidized_by_reserve !== undefined
        ? Boolean(raw.subsidized_by_reserve)
        : Boolean(raw.used_free_delivery),
    vehicle_type:
      raw.vehicle_type ||
      (mode === "pickup"
        ? "Retiro en puesto (Pick-up)"
        : "Envío independiente opcional"),
    pickup_pin: pickupPin,
    delivery_pin: deliveryPin,
    delivery_fee_motes: fee,
    rider_id: raw.rider_id ?? null,
    rider_name: raw.rider_name ?? null,
    rider_phone: raw.rider_phone ?? null,
    picked_up_at: raw.picked_up_at ?? null,
    delivered_at: raw.delivered_at ?? null,
    quantity: raw.quantity !== undefined ? Number(raw.quantity) : undefined,
    special_notes: raw.special_notes ?? null,
    created_at: raw.created_at || new Date().toISOString(),
  };
}

function toDeliveryDbRow(d: Delivery): SupabaseDeliveryRow {
  return {
    id: d.id,
    order_id: d.order_id,
    contract_id: d.contract_id ?? null,
    buyer_id: d.buyer_id ?? null,
    seller_id: d.seller_id ?? null,
    pickup_address: d.pickup_address ?? "",
    delivery_status: d.delivery_status || "pending",
    fulfillment_mode: d.fulfillment_mode || "pickup",
    delivery_zone_tier: d.delivery_zone_tier || "pickup",
    used_free_delivery: Boolean(d.used_free_delivery),
    subsidized_by_reserve:
      d.subsidized_by_reserve !== undefined
        ? Boolean(d.subsidized_by_reserve)
        : Boolean(d.used_free_delivery),
    vehicle_type: d.vehicle_type || "Retiro en puesto (Pick-up)",
    pickup_pin: d.pickup_pin,
    delivery_pin: d.delivery_pin,
    delivery_fee_motes: Number(d.delivery_fee_motes ?? 0),
    rider_id: d.rider_id ?? null,
    rider_name: d.rider_name ?? null,
    rider_phone: d.rider_phone ?? null,
    picked_up_at: d.picked_up_at ?? null,
    delivered_at: d.delivered_at ?? null,
    quantity: d.quantity,
    special_notes: d.special_notes ?? null,
    created_at: d.created_at || new Date().toISOString(),
  };
}

function toDeliveryDbPatch(
  patch: Partial<Delivery>
): Partial<SupabaseDeliveryRow> {
  const out: Partial<SupabaseDeliveryRow> = {};
  if (patch.order_id !== undefined) out.order_id = patch.order_id;
  if (patch.contract_id !== undefined) out.contract_id = patch.contract_id;
  if (patch.buyer_id !== undefined) out.buyer_id = patch.buyer_id;
  if (patch.seller_id !== undefined) out.seller_id = patch.seller_id;
  if (patch.pickup_address !== undefined)
    out.pickup_address = patch.pickup_address;
  if (patch.delivery_status !== undefined)
    out.delivery_status = patch.delivery_status;
  if (patch.fulfillment_mode !== undefined)
    out.fulfillment_mode = patch.fulfillment_mode;
  if (patch.delivery_zone_tier !== undefined)
    out.delivery_zone_tier = patch.delivery_zone_tier;
  if (patch.used_free_delivery !== undefined)
    out.used_free_delivery = patch.used_free_delivery;
  if (patch.subsidized_by_reserve !== undefined)
    out.subsidized_by_reserve = patch.subsidized_by_reserve;
  if (patch.vehicle_type !== undefined) out.vehicle_type = patch.vehicle_type;
  if (patch.pickup_pin !== undefined) out.pickup_pin = patch.pickup_pin;
  if (patch.delivery_pin !== undefined) out.delivery_pin = patch.delivery_pin;
  if (patch.delivery_fee_motes !== undefined)
    out.delivery_fee_motes = patch.delivery_fee_motes;
  if (patch.rider_id !== undefined) out.rider_id = patch.rider_id;
  if (patch.rider_name !== undefined) out.rider_name = patch.rider_name;
  if (patch.rider_phone !== undefined) out.rider_phone = patch.rider_phone;
  if (patch.picked_up_at !== undefined) out.picked_up_at = patch.picked_up_at;
  if (patch.delivered_at !== undefined) out.delivered_at = patch.delivered_at;
  return out;
}

interface RemoteValuationRow {
  id: string;
  user_id: string | null;
  store_name: string;
  owner_name: string;
  zone: string;
  business_type: "retail_stock" | "food_fast_turnover" | "services_craft";
  rubro: string;
  years_operating: number;
  merchandise_value_bs: number;
  conservative_merchandise_bs: number;
  equipment_value_bs: number;
  monthly_sales_bs: number;
  monthly_costs_bs: number;
  monthly_net_flow_bs: number;
  digital_qr_pct: number;
  active_days_per_month: number;
  community_participation_count: number;
  community_score_ics: number;
  total_business_value_bs: number;
  productive_score: number;
  risk_tier: "A_LISTO_EVALUACION" | "B_EN_CRECIMIENTO" | "C_INICIAL";
  consent_share_financial: boolean;
  updated_at: string;
}

interface RemoteEcoCanjeRow {
  id: string;
  user_id: string | null;
  neighbor_name: string;
  zone: string;
  material_type: "pet_cristal" | "hdpe" | "carton" | "papel";
  weight_kg: number;
  material_value_bs: number;
  co2_avoided_kg: number;
  motes_issued: number;
  fair_name: string;
  is_demo_simulation: boolean;
  created_at: string;
}

function mapRemoteValuationRow(r: RemoteValuationRow): BusinessValuation {
  const computed = calculateBusinessValuation({
    userId: r.user_id,
    storeName: r.store_name,
    ownerName: r.owner_name,
    zone: r.zone,
    businessType: r.business_type,
    rubro: r.rubro,
    yearsOperating: Number(r.years_operating),
    merchandiseValueBs: Number(r.merchandise_value_bs),
    equipmentValueBs: Number(r.equipment_value_bs),
    monthlySalesBs: Number(r.monthly_sales_bs),
    monthlyCostsBs: Number(r.monthly_costs_bs),
    digitalQrPct: Number(r.digital_qr_pct),
    activeDaysPerMonth: Number(r.active_days_per_month),
    communityParticipationCount: Number(r.community_participation_count),
    consentShareFinancial: Boolean(r.consent_share_financial),
  });
  return {
    ...computed,
    id: r.id,
    updatedAt: r.updated_at || computed.updatedAt,
  };
}

function mapRemoteEcoCanjeRow(r: RemoteEcoCanjeRow): EcoCanjeEvent {
  return {
    id: r.id,
    userId: r.user_id,
    neighborName: r.neighbor_name,
    zone: r.zone,
    materialType: r.material_type,
    weightKg: Number(r.weight_kg),
    materialValueBs: Number(r.material_value_bs),
    co2AvoidedKg: Number(r.co2_avoided_kg),
    motesIssued: Number(r.motes_issued),
    fairName: r.fair_name,
    isDemoSimulation: Boolean(r.is_demo_simulation),
    createdAt: r.created_at,
  };
}

export const supabaseTables = {
  async ensureDemoSeeds(): Promise<void> {
    if (globalCircuit.ecoBancoSeeded || !isSupabaseConfigured() || isCircuitOpen()) {
      return;
    }
    const mem = getResilientStoreState();
    try {
      const existing = await restRequest<SupabaseUserRow[]>("users", {
        query: `id=eq.${encodeURIComponent(mem.users[1].id)}&limit=1`,
      });
      if (existing.length === 0) {
        for (const u of mem.users.slice(0, 3)) {
          await restWriteWithSchemaFallback<SupabaseUserRow[]>(
            "users",
            "POST",
            u as unknown as Record<string, unknown>,
            undefined,
            "resolution=ignore-duplicates,return=representation"
          );
        }
      }
      globalCircuit.ecoBancoSeeded = true;
    } catch {
      // Fallback automático si Supabase está pausado
    }
  },

  async listUsers(): Promise<SupabaseUserRow[]> {
    return withResilientFallback(
      async () => {
        await this.ensureDemoSeeds();
        return restRequest<SupabaseUserRow[]>("users", {
          query: "order=created_at.asc",
        });
      },
      () => [...getResilientStoreState().users]
    );
  },

  async getUserById(id: string): Promise<SupabaseUserRow | null> {
    if (!id) return null;
    return withResilientFallback(
      async () => {
        const rows = await restRequest<SupabaseUserRow[]>("users", {
          query: `id=eq.${encodeURIComponent(id)}&limit=1`,
        });
        return rows[0] ?? null;
      },
      () => getResilientStoreState().users.find((u) => u.id === id) ?? null
    );
  },

  async insertUser(row: SupabaseUserRow): Promise<SupabaseUserRow> {
    return withResilientFallback(
      async () => {
        try {
          const created = await restWriteWithSchemaFallback<SupabaseUserRow[]>(
            "users",
            "POST",
            row as unknown as Record<string, unknown>
          );
          return created[0] ? { ...row, ...created[0] } : row;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "";
          if (row.role === "rider" && msg.includes("users_role_check")) {
            const created = await restWriteWithSchemaFallback<SupabaseUserRow[]>(
              "users",
              "POST",
              { ...row, role: "buyer" } as unknown as Record<string, unknown>
            );
            return created[0] ? { ...row, ...created[0], role: "rider" } : row;
          }
          throw err;
        }
      },
      () => {
        const mem = getResilientStoreState();
        mem.users.push({ ...row });
        return { ...row };
      }
    );
  },

  async updateUser(
    id: string,
    patch: Partial<SupabaseUserRow>
  ): Promise<SupabaseUserRow | null> {
    return withResilientFallback(
      async () => {
        const rows = await restWriteWithSchemaFallback<SupabaseUserRow[]>(
          "users",
          "PATCH",
          patch as unknown as Record<string, unknown>,
          `id=eq.${encodeURIComponent(id)}`
        );
        if (rows[0]) {
          return { ...rows[0], ...patch };
        }
        const existing = await this.getUserById(id);
        return existing ? { ...existing, ...patch } : null;
      },
      () => {
        const mem = getResilientStoreState();
        const idx = mem.users.findIndex((u) => u.id === id);
        if (idx < 0) return null;
        mem.users[idx] = { ...mem.users[idx], ...patch };
        return { ...mem.users[idx] };
      }
    );
  },

  async listProducts(): Promise<SupabaseProductRow[]> {
    return withResilientFallback(
      () =>
        restRequest<SupabaseProductRow[]>("products", {
          query: "order=created_at.desc",
        }),
      () => [...getResilientStoreState().products]
    );
  },

  async insertProduct(row: SupabaseProductRow): Promise<SupabaseProductRow> {
    return withResilientFallback(
      async () => {
        const rows = await restRequest<SupabaseProductRow[]>("products", {
          method: "POST",
          body: row,
          prefer: "return=representation",
        });
        return rows[0] ?? row;
      },
      () => {
        const mem = getResilientStoreState();
        mem.products.unshift({ ...row });
        return { ...row };
      }
    );
  },

  async updateProduct(
    id: string,
    patch: Partial<SupabaseProductRow>
  ): Promise<SupabaseProductRow | null> {
    return withResilientFallback(
      async () => {
        const rows = await restRequest<SupabaseProductRow[]>("products", {
          method: "PATCH",
          query: `id=eq.${encodeURIComponent(id)}`,
          body: patch,
          prefer: "return=representation",
        });
        return rows[0] ?? null;
      },
      () => {
        const mem = getResilientStoreState();
        const idx = mem.products.findIndex((p) => p.id === id);
        if (idx < 0) return null;
        mem.products[idx] = { ...mem.products[idx], ...patch };
        return { ...mem.products[idx] };
      }
    );
  },

  async updateProductsBySeller(
    sellerId: string,
    patch: Partial<SupabaseProductRow>
  ): Promise<void> {
    await withResilientFallback(
      () =>
        restRequest<SupabaseProductRow[]>("products", {
          method: "PATCH",
          query: `seller_id=eq.${encodeURIComponent(sellerId)}`,
          body: patch,
        }),
      () => {
        const mem = getResilientStoreState();
        mem.products = mem.products.map((p) =>
          p.seller_id === sellerId ? { ...p, ...patch } : p
        );
        return mem.products.filter((p) => p.seller_id === sellerId);
      }
    );
  },

  async deleteProduct(id: string): Promise<boolean> {
    return withResilientFallback(
      async () => {
        const deleted = await restRequest<SupabaseProductRow[]>("products", {
          method: "DELETE",
          query: `id=eq.${encodeURIComponent(id)}`,
          prefer: "return=representation",
        });
        return deleted.length > 0;
      },
      () => {
        const mem = getResilientStoreState();
        const before = mem.products.length;
        mem.products = mem.products.filter((p) => p.id !== id);
        return mem.products.length < before;
      }
    );
  },

  async listOrders(): Promise<Order[]> {
    return withResilientFallback(
      () =>
        restRequest<Order[]>("orders", {
          query: "order=created_at.desc",
        }),
      () => [...getResilientStoreState().orders]
    );
  },

  async insertOrder(order: Order): Promise<Order> {
    return withResilientFallback(
      async () => {
        const rows = await restWriteWithSchemaFallback<Order[]>(
          "orders",
          "POST",
          order as unknown as Record<string, unknown>
        );
        return rows[0] ? { ...order, ...rows[0] } : order;
      },
      () => {
        const mem = getResilientStoreState();
        mem.orders.unshift({ ...order });
        return { ...order };
      }
    );
  },

  async updateOrder(
    id: string,
    patch: Partial<Order>
  ): Promise<Order | null> {
    return withResilientFallback(
      async () => {
        const rows = await restWriteWithSchemaFallback<Order[]>(
          "orders",
          "PATCH",
          patch as unknown as Record<string, unknown>,
          `id=eq.${encodeURIComponent(id)}`
        );
        return rows[0] ? { ...rows[0], ...patch } : null;
      },
      () => {
        const mem = getResilientStoreState();
        const idx = mem.orders.findIndex((o) => o.id === id);
        if (idx < 0) return null;
        mem.orders[idx] = { ...mem.orders[idx], ...patch };
        return { ...mem.orders[idx] };
      }
    );
  },

  async listDeliveries(): Promise<Delivery[]> {
    return withResilientFallback(
      async () => {
        const remoteRows = await restRequest<SupabaseDeliveryRow[]>(
          "deliveries",
          { query: "order=created_at.desc" }
        );
        return remoteRows.map((row) => normalizeDeliveryRow(row));
      },
      () =>
        getResilientStoreState().deliveries.map((d) =>
          normalizeDeliveryRow(d as unknown as SupabaseDeliveryRow)
        )
    );
  },

  async insertDelivery(delivery: Delivery): Promise<Delivery> {
    return withResilientFallback(
      async () => {
        const dbRow = toDeliveryDbRow(delivery);
        const rows = await restWriteWithSchemaFallback<SupabaseDeliveryRow[]>(
          "deliveries",
          "POST",
          dbRow as unknown as Record<string, unknown>
        );
        const inserted = rows[0] ?? dbRow;
        return normalizeDeliveryRow({ ...dbRow, ...inserted });
      },
      () => {
        const mem = getResilientStoreState();
        mem.deliveries.unshift({ ...delivery });
        return normalizeDeliveryRow(delivery as unknown as SupabaseDeliveryRow);
      }
    );
  },

  async updateDelivery(
    id: string,
    patch: Partial<Delivery>
  ): Promise<Delivery | null> {
    return withResilientFallback(
      async () => {
        const dbPatch = toDeliveryDbPatch(patch);
        const rows = await restWriteWithSchemaFallback<SupabaseDeliveryRow[]>(
          "deliveries",
          "PATCH",
          dbPatch as unknown as Record<string, unknown>,
          `id=eq.${encodeURIComponent(id)}`
        );
        if (rows[0]) {
          return normalizeDeliveryRow({ ...rows[0], ...dbPatch });
        }
        const existing = await restRequest<SupabaseDeliveryRow[]>("deliveries", {
          query: `id=eq.${encodeURIComponent(id)}&limit=1`,
        });
        return existing[0]
          ? normalizeDeliveryRow({ ...existing[0], ...dbPatch })
          : null;
      },
      () => {
        const mem = getResilientStoreState();
        const idx = mem.deliveries.findIndex((d) => d.id === id);
        if (idx < 0) return null;
        mem.deliveries[idx] = { ...mem.deliveries[idx], ...patch };
        return normalizeDeliveryRow(
          mem.deliveries[idx] as unknown as SupabaseDeliveryRow
        );
      }
    );
  },

  async claimDeliveryAtomically(
    id: string,
    patch: Partial<Delivery>
  ): Promise<Delivery | null> {
    return withResilientFallback(
      async () => {
        const dbPatch = toDeliveryDbPatch(patch);
        const rows = await restWriteWithSchemaFallback<SupabaseDeliveryRow[]>(
          "deliveries",
          "PATCH",
          dbPatch as unknown as Record<string, unknown>,
          `id=eq.${encodeURIComponent(
            id
          )}&delivery_status=eq.pending&rider_id=is.null`
        );
        if (!rows || rows.length === 0) {
          return null;
        }
        return normalizeDeliveryRow({ ...rows[0], ...dbPatch });
      },
      () => {
        const mem = getResilientStoreState();
        const idx = mem.deliveries.findIndex(
          (d) =>
            d.id === id &&
            (d.delivery_status || "").toLowerCase() === "pending" &&
            !d.rider_id
        );
        if (idx < 0) return null;
        mem.deliveries[idx] = { ...mem.deliveries[idx], ...patch };
        return normalizeDeliveryRow(
          mem.deliveries[idx] as unknown as SupabaseDeliveryRow
        );
      }
    );
  },

  async updateDeliveryIfAssignedToRider(
    id: string,
    riderId: string,
    patch: Partial<Delivery>
  ): Promise<Delivery | null> {
    return withResilientFallback(
      async () => {
        const dbPatch = toDeliveryDbPatch(patch);
        const rows = await restWriteWithSchemaFallback<SupabaseDeliveryRow[]>(
          "deliveries",
          "PATCH",
          dbPatch as unknown as Record<string, unknown>,
          `id=eq.${encodeURIComponent(id)}&rider_id=eq.${encodeURIComponent(
            riderId
          )}`
        );
        if (!rows || rows.length === 0) {
          return null;
        }
        return normalizeDeliveryRow({ ...rows[0], ...dbPatch });
      },
      () => {
        const mem = getResilientStoreState();
        const idx = mem.deliveries.findIndex(
          (d) => d.id === id && d.rider_id === riderId
        );
        if (idx < 0) return null;
        mem.deliveries[idx] = { ...mem.deliveries[idx], ...patch };
        return normalizeDeliveryRow(
          mem.deliveries[idx] as unknown as SupabaseDeliveryRow
        );
      }
    );
  },

  async insertLedgerEntry(entry: SupabaseLedgerEntryRow): Promise<void> {
    await withResilientFallback(
      async () => {
        try {
          await restWriteWithSchemaFallback<SupabaseLedgerEntryRow[]>(
            "ledger_entries",
            "POST",
            entry as unknown as Record<string, unknown>,
            undefined,
            "resolution=ignore-duplicates,return=minimal"
          );
        } catch (err) {
          if (!isSchemaMissingError(err)) throw err;
        }
      },
      () => {
        const mem = getResilientStoreState();
        if (!mem.ledgerEntries.some((e) => e.idempotency_key === entry.idempotency_key)) {
          mem.ledgerEntries.unshift({ ...entry });
        }
      }
    );
  },

  async listValuations(): Promise<BusinessValuation[]> {
    return withResilientFallback(
      async () => {
        try {
          const rows = await restRequest<RemoteValuationRow[]>(
            "merchant_valuations",
            { query: "order=updated_at.desc" }
          );
          return rows.map(mapRemoteValuationRow);
        } catch (err) {
          if (isSchemaMissingError(err)) {
            return [...getResilientStoreState().valuations];
          }
          throw err;
        }
      },
      () => [...getResilientStoreState().valuations]
    );
  },

  async upsertValuation(val: BusinessValuation): Promise<BusinessValuation> {
    return withResilientFallback(
      async () => {
        try {
          const payload: RemoteValuationRow = {
            id: val.id,
            user_id: val.userId || null,
            store_name: val.storeName,
            owner_name: val.ownerName,
            zone: val.zone,
            business_type: val.businessType,
            rubro: val.rubro,
            years_operating: val.yearsOperating,
            merchandise_value_bs: val.merchandiseValueBs,
            conservative_merchandise_bs: val.conservativeMerchandiseBs,
            equipment_value_bs: val.equipmentValueBs,
            monthly_sales_bs: val.monthlySalesBs,
            monthly_costs_bs: val.monthlyCostsBs,
            monthly_net_flow_bs: val.monthlyNetFlowBs,
            digital_qr_pct: val.digitalQrPct,
            active_days_per_month: val.activeDaysPerMonth,
            community_participation_count: val.communityParticipationCount,
            community_score_ics: val.communityScoreIcs,
            total_business_value_bs: val.totalBusinessValueBs,
            productive_score: val.productiveScore,
            risk_tier: val.riskTier,
            consent_share_financial: val.consentShareFinancial,
            updated_at: val.updatedAt,
          };
          await restWriteWithSchemaFallback<RemoteValuationRow[]>(
            "merchant_valuations",
            "POST",
            payload as unknown as Record<string, unknown>,
            undefined,
            "resolution=merge-duplicates,return=representation"
          );
          return val;
        } catch (err) {
          if (isSchemaMissingError(err)) {
            const mem = getResilientStoreState();
            mem.valuations.unshift(val);
            return val;
          }
          throw err;
        }
      },
      () => {
        const mem = getResilientStoreState();
        mem.valuations = [
          val,
          ...mem.valuations.filter((v) => v.id !== val.id),
        ].slice(0, 30);
        return val;
      }
    );
  },

  async listEcoCanjeEvents(): Promise<EcoCanjeEvent[]> {
    return withResilientFallback(
      async () => {
        try {
          const rows = await restRequest<RemoteEcoCanjeRow[]>(
            "ecocanje_events",
            { query: "order=created_at.desc" }
          );
          return rows.map(mapRemoteEcoCanjeRow);
        } catch (err) {
          if (isSchemaMissingError(err)) {
            return [...getResilientStoreState().ecoCanjeEvents];
          }
          throw err;
        }
      },
      () => [...getResilientStoreState().ecoCanjeEvents]
    );
  },

  async insertEcoCanjeEvent(evt: EcoCanjeEvent): Promise<EcoCanjeEvent> {
    return withResilientFallback(
      async () => {
        try {
          const payload: RemoteEcoCanjeRow = {
            id: evt.id,
            user_id: evt.userId || null,
            neighbor_name: evt.neighborName,
            zone: evt.zone,
            material_type: evt.materialType,
            weight_kg: evt.weightKg,
            material_value_bs: evt.materialValueBs,
            co2_avoided_kg: evt.co2AvoidedKg,
            motes_issued: evt.motesIssued,
            fair_name: evt.fairName,
            is_demo_simulation: Boolean(evt.isDemoSimulation),
            created_at: evt.createdAt,
          };
          await restWriteWithSchemaFallback<RemoteEcoCanjeRow[]>(
            "ecocanje_events",
            "POST",
            payload as unknown as Record<string, unknown>
          );
          return evt;
        } catch (err) {
          if (isSchemaMissingError(err)) {
            const mem = getResilientStoreState();
            mem.ecoCanjeEvents.unshift(evt);
            return evt;
          }
          throw err;
        }
      },
      () => {
        const mem = getResilientStoreState();
        mem.ecoCanjeEvents.unshift(evt);
        return evt;
      }
    );
  },
};

// ============================================================================
// Supabase Storage + Respaldo Resiliente en Memoria
// ============================================================================

const DATA_URL_REGEX =
  /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/;

export const SIGNED_URL_TTL_SECONDS = 300;

function mimeToExtension(mime: string): string {
  switch (mime.toLowerCase()) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    case "image/svg+xml":
      return "svg";
    default:
      return "jpg";
  }
}

export function isValidBucket(value: string): value is StorageBucket {
  return (VALID_BUCKETS as ReadonlyArray<string>).includes(value);
}

export function isPrivateBucket(bucket: StorageBucket): boolean {
  return bucket === SUPABASE_BUCKETS.RIDER_VERIFICATIONS;
}

export function toPrivateStorageRef(
  bucket: StorageBucket,
  objectPath: string
): string {
  const cleanPath = objectPath.replace(/^\/+/, "");
  return `private:${bucket}:${cleanPath}`;
}

export function extractPrivateObjectPath(
  bucket: StorageBucket,
  value?: string | null
): string | null {
  const raw = (value || "").trim();
  if (!raw || raw.startsWith("data:")) return null;

  const refPrefix = `private:${bucket}:`;
  if (raw.startsWith(refPrefix)) {
    const p = raw.slice(refPrefix.length).replace(/^\/+/, "");
    return p && !p.includes("..") ? p : null;
  }

  const publicMarker = `/storage/v1/object/public/${bucket}/`;
  const signMarker = `/storage/v1/object/sign/${bucket}/`;
  const authMarker = `/storage/v1/object/authenticated/${bucket}/`;

  for (const marker of [publicMarker, signMarker, authMarker]) {
    const idx = raw.indexOf(marker);
    if (idx >= 0) {
      const after = raw.slice(idx + marker.length).split("?")[0];
      const decoded = decodeURIComponent(after).replace(/^\/+/, "");
      return decoded && !decoded.includes("..") ? decoded : null;
    }
  }

  if (raw.startsWith("/api/storage")) {
    try {
      const parsed = new URL(raw, "http://localhost");
      if (parsed.searchParams.get("bucket") === bucket) {
        const p = (parsed.searchParams.get("path") || "").replace(/^\/+/, "");
        return p && !p.includes("..") ? p : null;
      }
    } catch {
      return null;
    }
  }

  if (!raw.startsWith("http://") && !raw.startsWith("https://")) {
    const clean = raw.replace(/^\/+/, "");
    return clean && !clean.includes("..") ? clean : null;
  }

  return null;
}

function encodeStoragePath(objectPath: string): string {
  return objectPath
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export async function createSignedStorageUrl(
  bucket: StorageBucket,
  objectPath: string,
  expiresInSeconds = SIGNED_URL_TTL_SECONDS
): Promise<string | null> {
  const cleanPath = (objectPath || "").trim().replace(/^\/+/, "");
  if (!cleanPath || cleanPath.includes("..")) {
    return null;
  }

  const mem = getResilientStoreState();
  if (mem.privateFiles.has(`${bucket}:${cleanPath}`)) {
    return `/api/storage?bucket=${encodeURIComponent(bucket)}&path=${encodeURIComponent(cleanPath)}`;
  }

  if (!isSupabaseConfigured() || isCircuitOpen()) {
    return null;
  }

  try {
    const creds = getSupabaseCredentials();
    const encodedPath = encodeStoragePath(cleanPath);
    const res = await fetchWithTimeout(
      `${creds.url}/storage/v1/object/sign/${bucket}/${encodedPath}`,
      {
        method: "POST",
        headers: {
          apikey: creds.key,
          Authorization: `Bearer ${creds.key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ expiresIn: expiresInSeconds }),
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as {
      signedURL?: string;
      signedUrl?: string;
    };
    const relative = (data.signedURL || data.signedUrl || "").trim();
    if (!relative) return null;

    if (relative.startsWith("http://") || relative.startsWith("https://")) {
      return relative;
    }
    const normalizedRelative = relative.startsWith("/") ? relative : `/${relative}`;
    if (normalizedRelative.startsWith("/storage/v1/")) {
      return `${creds.url}${normalizedRelative}`;
    }
    return `${creds.url}/storage/v1${normalizedRelative}`;
  } catch {
    return null;
  }
}

export async function uploadImageToStorage(
  bucket: StorageBucket,
  dataUrlOrUrl: string,
  ownerId: string
): Promise<{
  publicUrl: string;
  path: string;
  storageRef?: string;
  signedUrl?: string | null;
}> {
  const trimmed = (dataUrlOrUrl || "").trim();
  if (!trimmed) {
    return { publicUrl: "", path: "" };
  }

  if (isPrivateBucket(bucket)) {
    const existingPrivatePath = extractPrivateObjectPath(bucket, trimmed);
    if (existingPrivatePath) {
      const signedUrl = await createSignedStorageUrl(
        bucket,
        existingPrivatePath,
        SIGNED_URL_TTL_SECONDS
      );
      return {
        path: existingPrivatePath,
        storageRef: toPrivateStorageRef(bucket, existingPrivatePath),
        signedUrl,
        publicUrl: signedUrl || "",
      };
    }
  }

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/api/storage")
  ) {
    return { publicUrl: trimmed, path: trimmed };
  }

  const match = trimmed.match(DATA_URL_REGEX);
  if (!match) {
    throw new Error(
      "El archivo debe ser una imagen válida en formato Data URL."
    );
  }

  const contentType = match[1];
  const cleanBase64 = match[2].replace(/\s+/g, "");
  const ext = mimeToExtension(contentType);
  const safeOwner =
    (ownerId || "ecobanco").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) ||
    "ecobanco";
  const objectPath = `${safeOwner}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  if (isSupabaseConfigured() && !isCircuitOpen()) {
    try {
      const creds = getSupabaseCredentials();
      const buffer = Buffer.from(cleanBase64, "base64");
      const uploadRes = await fetchWithTimeout(
        `${creds.url}/storage/v1/object/${bucket}/${objectPath}`,
        {
          method: "POST",
          headers: {
            apikey: creds.key,
            Authorization: `Bearer ${creds.key}`,
            "Content-Type": contentType,
            "x-upsert": "true",
          },
          body: new Uint8Array(buffer),
        }
      );

      if (uploadRes.ok) {
        if (isPrivateBucket(bucket)) {
          const signedUrl = await createSignedStorageUrl(
            bucket,
            objectPath,
            SIGNED_URL_TTL_SECONDS
          );
          return {
            path: objectPath,
            storageRef: toPrivateStorageRef(bucket, objectPath),
            signedUrl,
            publicUrl: signedUrl || "",
          };
        }

        return {
          path: objectPath,
          publicUrl: `${creds.url}/storage/v1/object/public/${bucket}/${objectPath}`,
        };
      }
    } catch {
      tripCircuit();
    }
  }

  // Fallback resiliente (si Supabase Storage está pausado)
  if (isPrivateBucket(bucket)) {
    const mem = getResilientStoreState();
    mem.privateFiles.set(`${bucket}:${objectPath}`, {
      dataUrl: trimmed,
      contentType,
    });
    const localSigned = `/api/storage?bucket=${encodeURIComponent(
      bucket
    )}&path=${encodeURIComponent(objectPath)}`;
    return {
      path: objectPath,
      storageRef: toPrivateStorageRef(bucket, objectPath),
      signedUrl: localSigned,
      publicUrl: localSigned,
    };
  }

  return {
    path: objectPath,
    publicUrl: trimmed,
  };
}

export async function getStoredObject(
  bucket: StorageBucket,
  objectPath: string
): Promise<{ contentType: string; buffer: Buffer } | null> {
  if (!objectPath || objectPath.includes("..")) {
    return null;
  }

  const mem = getResilientStoreState();
  const memItem = mem.privateFiles.get(`${bucket}:${objectPath}`);
  if (memItem) {
    const match = memItem.dataUrl.match(DATA_URL_REGEX);
    if (match) {
      return {
        contentType: memItem.contentType,
        buffer: Buffer.from(match[2].replace(/\s+/g, ""), "base64"),
      };
    }
  }

  if (!isSupabaseConfigured() || isCircuitOpen()) {
    return null;
  }

  try {
    const creds = getSupabaseCredentials();
    const encodedPath = encodeStoragePath(objectPath);
    const endpoint = isPrivateBucket(bucket)
      ? `${creds.url}/storage/v1/object/authenticated/${bucket}/${encodedPath}`
      : `${creds.url}/storage/v1/object/public/${bucket}/${encodedPath}`;
    const res = await fetchWithTimeout(endpoint, {
      headers: isPrivateBucket(bucket)
        ? {
            apikey: creds.key,
            Authorization: `Bearer ${creds.key}`,
          }
        : undefined,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    return {
      contentType: res.headers.get("content-type") || "image/jpeg",
      buffer: Buffer.from(arrayBuffer),
    };
  } catch {
    return null;
  }
}
