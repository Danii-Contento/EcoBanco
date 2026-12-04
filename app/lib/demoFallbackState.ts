import {
  BusinessValuation,
  Delivery,
  EcoCanjeEvent,
  Order,
} from "../types/ecobanco";
import {
  calculateBusinessValuation,
  VALUATION_PRESETS,
} from "./valuationEngine";

export interface FallbackUserRow {
  id: string;
  role: "buyer" | "merchant" | "rider";
  name: string;
  store_name: string | null;
  store_description: string;
  address: string;
  schedule: string;
  avatar_url: string;
  profile_completed: boolean;
  phone: string | null;
  password: string | null;
  bank_qr_url: string;
  email: string | null;
  is_open?: boolean;
  is_prosumer: boolean;
  is_premium?: boolean;
  merchant_plan?: "base" | "impulso" | "aliado_pro";
  fiat_wallet_enabled: boolean;
  qr_enabled: boolean;
  motes_enabled?: boolean;
  motes_balance: number;
  fiat_balance_bs: number;
  free_deliveries_remaining: number;
  sales_count: number;
  mote_cycles_idle?: number;
  referral_code: string | null;
  invited_count: number;
  motes_earned: number;
  free_deliveries_earned: number;
  delivery_address?: string;
  ci_number?: string;
  selfie_url?: string;
  ci_photo_url?: string;
  rider_verified?: boolean;
  rider_invite_code?: string | null;
  created_at: string;
}

export interface FallbackProductRow {
  id: string;
  seller_id: string | null;
  seller_name: string;
  seller_phone: string | null;
  seller_avatar_url: string;
  seller_address: string;
  seller_schedule: string;
  name: string;
  category: string | null;
  price_motes: number;
  image_url: string;
  description: string;
  active: boolean;
  created_at: string;
}

export interface FallbackLedgerEntryRow {
  id: string;
  idempotency_key: string;
  tx_type: string;
  user_id: string | null;
  reference_id: string | null;
  currency: "BOB" | "MOTE";
  amount: number;
  description: string;
  created_at: string;
}

function makeProductCardSvg(
  emoji: string,
  title: string,
  subtitle: string,
  bgFrom: string,
  bgTo: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgFrom}"/>
      <stop offset="100%" stop-color="${bgTo}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" fill="url(#g)"/>
  <circle cx="520" cy="80" r="95" fill="rgba(255,255,255,0.12)"/>
  <circle cx="110" cy="330" r="110" fill="rgba(255,255,255,0.08)"/>
  <text x="320" y="175" font-size="96" text-anchor="middle">${emoji}</text>
  <text x="320" y="255" font-family="Georgia,serif" font-size="30" font-weight="bold" fill="#FFFFFF" text-anchor="middle">${title}</text>
  <text x="320" y="295" font-family="sans-serif" font-size="18" font-weight="bold" fill="#FEF3C7" text-anchor="middle">${subtitle}</text>
  <rect x="200" y="325" width="240" height="32" rx="16" fill="rgba(20,32,28,0.55)"/>
  <text x="320" y="346" font-family="sans-serif" font-size="13" font-weight="bold" fill="#FDE68A" text-anchor="middle">0% COMISION · ECOBANCO BOLIVIA</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEMO_BUYER_SEED_ROW: FallbackUserRow = {
  id: "usr-demo-vecino-01",
  role: "buyer",
  name: "Mateo Quispe (Demo)",
  store_name: null,
  store_description: "",
  address: "Zona Villa Exaltación, Calle 4 #120, El Alto",
  delivery_address: "Zona Villa Exaltación, Calle 4 #120, El Alto",
  schedule: "",
  avatar_url: "",
  profile_completed: true,
  phone: "+59160000001",
  password: "1234",
  bank_qr_url: "",
  email: null,
  is_open: true,
  is_prosumer: false,
  is_premium: false,
  merchant_plan: "base",
  fiat_wallet_enabled: true,
  qr_enabled: false,
  motes_enabled: true,
  motes_balance: 25,
  fiat_balance_bs: 180,
  free_deliveries_remaining: 0,
  sales_count: 0,
  mote_cycles_idle: 2,
  referral_code: "ECO-DEMO-V01",
  invited_count: 2,
  motes_earned: 25,
  free_deliveries_earned: 0,
  ci_number: "",
  selfie_url: "",
  ci_photo_url: "",
  rider_verified: false,
  rider_invite_code: null,
  created_at: "2026-01-01T00:00:00.000Z",
};

export const DEMO_MERCHANT_SEED_ROW: FallbackUserRow = {
  id: "mer-demo-puesto-01",
  role: "merchant",
  name: "Rosa Mamani (Demo)",
  store_name: "Puesto Demo Sabores del Barrio",
  store_description:
    "Comida casera alteña y desayunos calientitos · 0% comisión.",
  address: "Mercado Villa Exaltación - Puesto Demo 10, El Alto",
  delivery_address: "",
  schedule: "Lun-Dom 07:30-19:30",
  avatar_url: "",
  profile_completed: true,
  phone: "+59170000002",
  password: "2468",
  bank_qr_url: "",
  email: null,
  is_open: true,
  is_prosumer: false,
  is_premium: false,
  merchant_plan: "base",
  fiat_wallet_enabled: true,
  qr_enabled: true,
  motes_enabled: true,
  motes_balance: 20,
  fiat_balance_bs: 64,
  free_deliveries_remaining: 0,
  sales_count: 14,
  mote_cycles_idle: 0,
  referral_code: "ECO-DEMO-C02",
  invited_count: 1,
  motes_earned: 20,
  free_deliveries_earned: 0,
  ci_number: "",
  selfie_url: "",
  ci_photo_url: "",
  rider_verified: false,
  rider_invite_code: null,
  created_at: "2026-01-01T00:01:00.000Z",
};

export const DEMO_MERCHANT_ACHOCALLA_ROW: FallbackUserRow = {
  id: "mer-demo-achocalla-01",
  role: "merchant",
  name: "Juana Condori (Demo)",
  store_name: "Huerta Comunitaria Achocalla",
  store_description: "Verduras frescas agroecológicas directo del productor.",
  address: "Achocalla - Feria Comunitaria Central",
  delivery_address: "",
  schedule: "Mar-Dom 07:00-15:00",
  avatar_url: "",
  profile_completed: true,
  phone: "+59170000004",
  password: "3579",
  bank_qr_url: "",
  email: null,
  is_open: true,
  is_prosumer: true,
  is_premium: false,
  merchant_plan: "impulso",
  fiat_wallet_enabled: true,
  qr_enabled: true,
  motes_enabled: true,
  motes_balance: 35,
  fiat_balance_bs: 114,
  free_deliveries_remaining: 3,
  sales_count: 9,
  mote_cycles_idle: 0,
  referral_code: "ECO-DEMO-A04",
  invited_count: 0,
  motes_earned: 35,
  free_deliveries_earned: 0,
  ci_number: "",
  selfie_url: "",
  ci_photo_url: "",
  rider_verified: false,
  rider_invite_code: null,
  created_at: "2026-01-01T00:02:00.000Z",
};

export const DEMO_MERCHANT_TALLER_ROW: FallbackUserRow = {
  id: "mer-demo-taller-01",
  role: "merchant",
  name: "Marta Quispe (Demo)",
  store_name: "Taller de Costura Satélite",
  store_description: "Arreglos de prendas, bastas y confección a medida.",
  address: "Ciudad Satélite - Plan 561, El Alto",
  delivery_address: "",
  schedule: "Lun-Sáb 09:00-19:00",
  avatar_url: "",
  profile_completed: true,
  phone: "+59170000005",
  password: "5678",
  bank_qr_url: "",
  email: null,
  is_open: true,
  is_prosumer: true,
  is_premium: true,
  merchant_plan: "aliado_pro",
  fiat_wallet_enabled: true,
  qr_enabled: true,
  motes_enabled: true,
  motes_balance: 42,
  fiat_balance_bs: 140,
  free_deliveries_remaining: 5,
  sales_count: 11,
  mote_cycles_idle: 0,
  referral_code: "ECO-DEMO-T05",
  invited_count: 0,
  motes_earned: 42,
  free_deliveries_earned: 0,
  ci_number: "",
  selfie_url: "",
  ci_photo_url: "",
  rider_verified: false,
  rider_invite_code: null,
  created_at: "2026-01-01T00:03:00.000Z",
};

export const DEMO_RIDER_SEED_ROW: FallbackUserRow = {
  id: "rid-demo-eco-01",
  role: "rider",
  name: "Lucas Condori (Demo)",
  store_name: "moto_electrica",
  store_description: "Repartidor independiente con movilidad eléctrica",
  address: "Av. Cívica #45, El Alto",
  delivery_address: "Av. Cívica #45, El Alto",
  schedule: "",
  avatar_url: "",
  profile_completed: true,
  phone: "+59170000003",
  password: "4321",
  bank_qr_url: "",
  email: null,
  is_open: true,
  is_prosumer: false,
  is_premium: false,
  merchant_plan: "base",
  fiat_wallet_enabled: true,
  qr_enabled: false,
  motes_enabled: true,
  motes_balance: 12,
  fiat_balance_bs: 42,
  free_deliveries_remaining: 0,
  sales_count: 4,
  mote_cycles_idle: 0,
  referral_code: "ECO-R-DEMO",
  invited_count: 0,
  motes_earned: 12,
  free_deliveries_earned: 0,
  ci_number: "DEMO-CI-0001",
  selfie_url: "",
  ci_photo_url: "",
  rider_verified: true,
  rider_invite_code: "ECO-R-DEMO",
  created_at: "2026-01-01T00:04:00.000Z",
};

const INITIAL_PRODUCTS: FallbackProductRow[] = [
  {
    id: "prod-demo-sopita-01",
    seller_id: "mer-demo-puesto-01",
    seller_name: "Puesto Demo Sabores del Barrio",
    seller_phone: "+59170000002",
    seller_avatar_url: "",
    seller_address: "Villa Exaltación - Puesto Demo 10, El Alto",
    seller_schedule: "Lun-Dom 07:30-19:30",
    name: "Sopita de Fideo Casera",
    category: "Gastronomía",
    price_motes: 8,
    image_url: makeProductCardSvg(
      "🍲",
      "Sopita de Fideo Casera",
      "Ideal para Pick-up Bs 0 · Villa Exaltación",
      "#1A6B4E",
      "#0F3D2E"
    ),
    description:
      "Plato calientito recién preparado con verdura fresca y papa. Recomendado para retiro directo en puesto (Bs 0 envío).",
    active: true,
    created_at: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "prod-demo-combo-02",
    seller_id: "mer-demo-puesto-01",
    seller_name: "Puesto Demo Sabores del Barrio",
    seller_phone: "+59170000002",
    seller_avatar_url: "",
    seller_address: "Villa Exaltación - Puesto Demo 10, El Alto",
    seller_schedule: "Lun-Dom 07:30-19:30",
    name: "Combo Familiar: 4 Sopitas + Llajwa",
    category: "Gastronomía",
    price_motes: 32,
    image_url: makeProductCardSvg(
      "🥘",
      "Combo Familiar (4 Platos)",
      "Ahorro real vs. apps tradicionales",
      "#D9532F",
      "#8C2F16"
    ),
    description:
      "Pack familiar de 4 porciones con llajwa artesanal. Incluso pagando envío independiente de 10 Bs es más barato que las apps con 25% de comisión.",
    active: true,
    created_at: "2026-12-01T10:05:00.000Z",
  },
  {
    id: "prod-demo-almuerzo-03",
    seller_id: "mer-demo-puesto-01",
    seller_name: "Puesto Demo Sabores del Barrio",
    seller_phone: "+59170000002",
    seller_avatar_url: "",
    seller_address: "Villa Exaltación - Puesto Demo 10, El Alto",
    seller_schedule: "Lun-Dom 07:30-19:30",
    name: "Almuerzo Completo Alteño",
    category: "Gastronomía",
    price_motes: 25,
    image_url: makeProductCardSvg(
      "🍽️",
      "Almuerzo Completo Alteño",
      "Sopa + Segundo + Refresco casero",
      "#B45309",
      "#78350F"
    ),
    description:
      "Almuerzo casero del día con sopa de quinua, segundo a elección y refresco de cebada.",
    active: true,
    created_at: "2026-12-01T10:10:00.000Z",
  },
  {
    id: "prod-demo-api-04",
    seller_id: "mer-demo-puesto-01",
    seller_name: "Puesto Demo Sabores del Barrio",
    seller_phone: "+59170000002",
    seller_avatar_url: "",
    seller_address: "Villa Exaltación - Puesto Demo 10, El Alto",
    seller_schedule: "Lun-Dom 07:30-19:30",
    name: "Api Morado con 2 Pasteles",
    category: "Panadería",
    price_motes: 16,
    image_url: makeProductCardSvg(
      "🥟",
      "Api Morado + 2 Pasteles",
      "Desayuno o merienda tradicional",
      "#7E22CE",
      "#4C1D95"
    ),
    description:
      "Api morado caliente con canela y clavo acompañado de dos pasteles crocantes de queso.",
    active: true,
    created_at: "2026-12-01T10:15:00.000Z",
  },
  {
    id: "prod-demo-canasta-05",
    seller_id: "mer-demo-achocalla-01",
    seller_name: "Huerta Comunitaria Achocalla",
    seller_phone: "+59170000004",
    seller_avatar_url: "",
    seller_address: "Achocalla - Feria Comunitaria Central",
    seller_schedule: "Mar-Dom 07:00-15:00",
    name: "Canasta Fresca de Achocalla",
    category: "Agroecología",
    price_motes: 38,
    image_url: makeProductCardSvg(
      "🥬",
      "Canasta Fresca Achocalla",
      "Directo de huerta agroecológica",
      "#15803D",
      "#14532D"
    ),
    description:
      "Lechuga orgánica, acelga, zanahoria, papa imilla y hierbas aromáticas cosechadas en Achocalla.",
    active: true,
    created_at: "2026-12-01T10:20:00.000Z",
  },
  {
    id: "prod-demo-costura-06",
    seller_id: "mer-demo-taller-01",
    seller_name: "Taller de Costura Satélite",
    seller_phone: "+59170000005",
    seller_avatar_url: "",
    seller_address: "Ciudad Satélite - Plan 561, El Alto",
    seller_schedule: "Lun-Sáb 09:00-19:00",
    name: "Servicio de Basta y Ajuste Rápido",
    category: "Servicios",
    price_motes: 20,
    image_url: makeProductCardSvg(
      "🧵",
      "Servicio de Costura Rápida",
      "Oficio verificado · Ciudad Satélite",
      "#0F766E",
      "#134E4A"
    ),
    description:
      "Ajuste de basta o entalle de pantalón/pollera en el día con retiro en taller o envío opcional.",
    active: true,
    created_at: "2026-12-01T10:25:00.000Z",
  },
];

const INITIAL_ORDERS: Order[] = [
  {
    id: "ord-demo-1001",
    contract_id: "ECO-ORD-1001",
    payment_reference: "ECO-QR-1001",
    product_id: "prod-demo-combo-02",
    product_name: "Combo Familiar: 4 Sopitas + Llajwa",
    quantity: 1,
    special_notes: "Llajwa aparte por favor",
    seller_id: "mer-demo-puesto-01",
    seller_name: "Puesto Demo Sabores del Barrio",
    buyer_id: "usr-demo-vecino-01",
    buyer_type: "buyer",
    amount_motes: 32,
    fulfillment_mode: "pickup",
    delivery_zone_tier: "pickup",
    delivery_fee_bs: 0,
    motes_used: 0,
    motes_cashback_awarded: 1,
    total_paid_bs: 32,
    status: "RELEASED",
    created_at: "2026-12-03T12:15:00.000Z",
  },
  {
    id: "ord-demo-1002",
    contract_id: "ECO-ORD-1002",
    payment_reference: "ECO-QR-1002",
    product_id: "prod-demo-almuerzo-03",
    product_name: "Almuerzo Completo Alteño",
    quantity: 1,
    special_notes: null,
    seller_id: "mer-demo-puesto-01",
    seller_name: "Puesto Demo Sabores del Barrio",
    buyer_id: "usr-demo-vecino-01",
    buyer_type: "buyer",
    amount_motes: 25,
    fulfillment_mode: "external_delivery",
    delivery_zone_tier: "tramo_1",
    delivery_fee_bs: 10,
    motes_used: 0,
    motes_cashback_awarded: 1,
    total_paid_bs: 35,
    status: "LOCKED_IN_ESCROW",
    created_at: "2026-12-04T11:30:00.000Z",
  },
];

const INITIAL_DELIVERIES: Delivery[] = [
  {
    id: "del-demo-1001",
    order_id: "ord-demo-1001",
    contract_id: "ECO-ORD-1001",
    buyer_id: "usr-demo-vecino-01",
    seller_id: "mer-demo-puesto-01",
    pickup_address: "Villa Exaltación - Puesto Demo 10, El Alto",
    delivery_address: "Retiro presencial en puesto (Pick-up Bs 0)",
    delivery_status: "delivered",
    fulfillment_mode: "pickup",
    delivery_zone_tier: "pickup",
    used_free_delivery: false,
    subsidized_by_reserve: false,
    vehicle_type: "Retiro en puesto (Pick-up)",
    pickup_pin: "1942",
    delivery_pin: "3814",
    delivery_fee_motes: 0,
    rider_id: null,
    rider_name: null,
    rider_phone: null,
    picked_up_at: "2026-12-03T12:40:00.000Z",
    delivered_at: "2026-12-03T12:40:00.000Z",
    product_name: "Combo Familiar: 4 Sopitas + Llajwa",
    quantity: 1,
    special_notes: "Llajwa aparte por favor",
    amount_motes: 32,
    buyer_name: "Mateo Quispe (Demo)",
    seller_name: "Puesto Demo Sabores del Barrio",
    seller_phone: "+59170000002",
    created_at: "2026-12-03T12:15:00.000Z",
  },
  {
    id: "del-demo-1002",
    order_id: "ord-demo-1002",
    contract_id: "ECO-ORD-1002",
    buyer_id: "usr-demo-vecino-01",
    seller_id: "mer-demo-puesto-01",
    pickup_address: "Villa Exaltación - Puesto Demo 10, El Alto",
    delivery_address: "Zona Villa Exaltación, Calle 4 #120, El Alto",
    delivery_status: "pending",
    fulfillment_mode: "external_delivery",
    delivery_zone_tier: "tramo_1",
    used_free_delivery: false,
    subsidized_by_reserve: false,
    vehicle_type: "Envío independiente opcional",
    pickup_pin: "4829",
    delivery_pin: "7315",
    delivery_fee_motes: 10,
    rider_id: null,
    rider_name: null,
    rider_phone: null,
    picked_up_at: null,
    delivered_at: null,
    product_name: "Almuerzo Completo Alteño",
    quantity: 1,
    special_notes: null,
    amount_motes: 25,
    buyer_name: "Mateo Quispe (Demo)",
    seller_name: "Puesto Demo Sabores del Barrio",
    seller_phone: "+59170000002",
    created_at: "2026-12-04T11:30:00.000Z",
  },
];

const INITIAL_ECOCANJE: EcoCanjeEvent[] = [
  {
    id: "eco-evt-01",
    userId: "usr-demo-vecino-01",
    neighborName: "Mateo Quispe (Demo)",
    zone: "Villa Exaltación, El Alto",
    materialType: "pet_cristal",
    weightKg: 4.0,
    materialValueBs: 7.0,
    co2AvoidedKg: 7.2,
    motesIssued: 7,
    fairName: "Feria Eco-Canje Villa Exaltación",
    isDemoSimulation: true,
    createdAt: "2026-12-01T14:00:00.000Z",
  },
  {
    id: "eco-evt-02",
    userId: null,
    neighborName: "Lucía Ticona (Demo)",
    zone: "Ciudad Satélite, El Alto",
    materialType: "carton",
    weightKg: 8.5,
    materialValueBs: 5.95,
    co2AvoidedKg: 7.65,
    motesIssued: 6,
    fairName: "Feria Eco-Canje Ciudad Satélite",
    isDemoSimulation: true,
    createdAt: "2026-12-02T15:30:00.000Z",
  },
  {
    id: "eco-evt-03",
    userId: null,
    neighborName: "Elena Apaza (Demo)",
    zone: "Achocalla",
    materialType: "hdpe",
    weightKg: 5.0,
    materialValueBs: 7.5,
    co2AvoidedKg: 8.5,
    motesIssued: 8,
    fairName: "Feria Solidaria Achocalla",
    isDemoSimulation: true,
    createdAt: "2026-12-03T11:10:00.000Z",
  },
];

const INITIAL_VALUATIONS: BusinessValuation[] = [
  {
    ...calculateBusinessValuation({
      ...VALUATION_PRESETS[1].sample,
      userId: "mer-demo-puesto-01",
    }),
    id: "val-demo-01",
    updatedAt: "2026-12-03T16:00:00.000Z",
  },
  {
    ...calculateBusinessValuation({
      ...VALUATION_PRESETS[0].sample,
      userId: "mer-demo-achocalla-01",
    }),
    id: "val-demo-02",
    updatedAt: "2026-12-03T17:00:00.000Z",
  },
];

export interface ResilientStoreState {
  users: FallbackUserRow[];
  products: FallbackProductRow[];
  orders: Order[];
  deliveries: Delivery[];
  ledgerEntries: FallbackLedgerEntryRow[];
  valuations: BusinessValuation[];
  ecoCanjeEvents: EcoCanjeEvent[];
  privateFiles: Map<string, { dataUrl: string; contentType: string }>;
}

const globalFallback = globalThis as unknown as {
  ecoBancoResilientState?: ResilientStoreState;
};

export function getResilientStoreState(): ResilientStoreState {
  if (!globalFallback.ecoBancoResilientState) {
    globalFallback.ecoBancoResilientState = {
      users: [
        { ...DEMO_BUYER_SEED_ROW },
        { ...DEMO_MERCHANT_SEED_ROW },
        { ...DEMO_MERCHANT_ACHOCALLA_ROW },
        { ...DEMO_MERCHANT_TALLER_ROW },
        { ...DEMO_RIDER_SEED_ROW },
      ],
      products: INITIAL_PRODUCTS.map((p) => ({ ...p })),
      orders: INITIAL_ORDERS.map((o) => ({ ...o })),
      deliveries: INITIAL_DELIVERIES.map((d) => ({ ...d })),
      ledgerEntries: [],
      valuations: INITIAL_VALUATIONS.map((v) => ({ ...v })),
      ecoCanjeEvents: INITIAL_ECOCANJE.map((e) => ({ ...e })),
      privateFiles: new Map(),
    };
  }
  return globalFallback.ecoBancoResilientState;
}
