export type StorageBucket =
  | "avatars"
  | "product-images"
  | "qr-bancarios"
  | "rider-verifications";

export type RiderVehicleType = "bicicleta" | "moto_electrica";

export type FulfillmentMode = "pickup" | "external_delivery";

export type DeliveryZoneTier = "pickup" | "tramo_1" | "tramo_2" | "tramo_3";

export type MerchantPlanTier = "base" | "impulso" | "aliado_pro";

export type BusinessProfileType =
  | "retail_stock"
  | "food_fast_turnover"
  | "services_craft";

export type RiskTier =
  | "A_LISTO_EVALUACION"
  | "B_EN_CRECIMIENTO"
  | "C_INICIAL";

export type EcoCanjeMaterial = "pet_cristal" | "hdpe" | "carton" | "papel";

export interface Rider {
  id: string;
  name: string;
  phone: string;
  vehicleType: RiderVehicleType;
  address: string;
  ciNumber: string;
  selfieUrl: string;
  ciPhotoUrl: string;
  riderVerified: boolean;
  riderInviteCode: string;
  isLoggedIn: boolean;
  motesEnabled: boolean;
  fiatWalletEnabled: boolean;
  motesEarned: number;
  fiatBs: number;
  completedDeliveries: number;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  sellerId?: string;
  sellerName: string;
  sellerPhone?: string;
  sellerAvatarUrl?: string;
  sellerAddress?: string;
  sellerSchedule?: string;
  sellerDescription?: string;
  sellerFreeDeliveries?: number;
  sellerIsOpen?: boolean;
  category?: "Gastronomía" | "Panadería" | "Servicios" | "Agroecología";
  priceMotes: number;
  imageUrl: string;
  emoji?: string;
  description: string;
  active: boolean;
  createdAt: string;
}

export interface ReferralStats {
  code: string;
  invitedCount: number;
  motesEarned: number;
  freeDeliveriesEarned: number;
}

export interface EscrowTransaction {
  contractId: string;
  orderId?: string;
  paymentReference?: string | null;
  productId: string;
  productName: string;
  quantity?: number;
  specialNotes?: string;
  sellerId?: string | null;
  sellerName: string;
  buyerId?: string | null;
  buyerName?: string;
  buyerType: "buyer" | "merchant";
  amountMotes: number;
  deliveryFeeBs?: number;
  motesUsed?: number;
  motesCashbackAwarded?: number;
  totalPaidBs?: number;
  fulfillmentMode?: FulfillmentMode;
  deliveryZoneTier?: DeliveryZoneTier;
  status: "LOCKED_IN_ESCROW" | "RELEASED";
  createdAt: string;
  deliveryId?: string;
  deliveryStatus?: string;
  pickupPin?: string;
  deliveryPin?: string;
  usedFreeDelivery?: boolean;
  subsidizedByReserve?: boolean;
  riderName?: string | null;
  vehicleType?: string;
}

export interface Order {
  id: string;
  contract_id: string;
  payment_reference?: string | null;
  product_id: string | null;
  product_name: string;
  quantity?: number;
  special_notes?: string | null;
  seller_id: string | null;
  seller_name: string;
  buyer_id: string | null;
  buyer_type: "buyer" | "merchant";
  amount_motes: number;
  fulfillment_mode?: FulfillmentMode;
  delivery_zone_tier?: DeliveryZoneTier;
  delivery_fee_bs?: number;
  motes_used?: number;
  motes_cashback_awarded?: number;
  total_paid_bs?: number;
  status: "LOCKED_IN_ESCROW" | "RELEASED" | string;
  created_at: string;
}

export interface Delivery {
  id: string;
  order_id: string;
  buyer_id: string | null;
  seller_id: string | null;
  pickup_address: string;
  delivery_status:
    | "pending"
    | "in_transit"
    | "delivered"
    | "PENDING_DISPATCH"
    | "IN_TRANSIT"
    | "DELIVERED"
    | string;
  fulfillment_mode?: FulfillmentMode;
  delivery_zone_tier?: DeliveryZoneTier;
  used_free_delivery: boolean;
  vehicle_type: string;
  created_at: string;
  contract_id?: string | null;
  product_name?: string;
  quantity?: number;
  special_notes?: string | null;
  amount_motes?: number;
  buyer_name?: string;
  delivery_address?: string;
  seller_name?: string;
  seller_phone?: string | null;
  pickup_pin: string;
  delivery_pin: string;
  subsidized_by_reserve?: boolean;
  delivery_fee_motes: number;
  rider_id?: string | null;
  rider_name?: string | null;
  rider_phone?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
}

export interface User {
  id: string;
  role: "buyer" | "merchant" | "rider";
  name: string;
  storeName?: string;
  storeDescription?: string;
  address?: string;
  deliveryAddress?: string;
  schedule?: string;
  avatarUrl?: string;
  profileCompleted?: boolean;
  phone?: string;
  hasFourDigitPin?: boolean;
  bankQrUrl?: string;
  email?: string;
  isLoggedIn: boolean;
  isOpen?: boolean;
  isProsumer: boolean;
  isPremium?: boolean;
  merchantPlan?: MerchantPlanTier;
  fiatWalletEnabled?: boolean;
  motesEnabled?: boolean;
  qrEnabled?: boolean;
  motes: number;
  fiatBs: number;
  freeDeliveries: number;
  free_deliveries_remaining?: number;
  salesCount?: number;
  moteCyclesIdle?: number;
  ciNumber?: string;
  selfieUrl?: string;
  ciPhotoUrl?: string;
  riderVerified?: boolean;
  riderInviteCode?: string;
  referrals: ReferralStats;
  transactions: EscrowTransaction[];
}

export interface ValuationTip {
  id: string;
  category: "liquidez" | "digitalizacion" | "rentabilidad";
  title: string;
  actionText: string;
  capsuleTitle: string;
  capsuleSummary: string;
}

export interface BusinessValuation {
  id: string;
  userId?: string | null;
  storeName: string;
  ownerName: string;
  zone: string;
  businessType: BusinessProfileType;
  rubro: string;
  yearsOperating: number;
  merchandiseValueBs: number;
  conservativeMerchandiseBs: number;
  equipmentValueBs: number;
  monthlySalesBs: number;
  monthlyCostsBs: number;
  monthlyNetFlowBs: number;
  digitalQrPct: number;
  activeDaysPerMonth: number;
  communityParticipationCount: number;
  communityScoreIcs: number;
  totalBusinessValueBs: number;
  productiveScore: number;
  riskTier: RiskTier;
  estimatedFieldHoursSaved: number;
  tips: ValuationTip[];
  consentShareFinancial: boolean;
  updatedAt: string;
}

export interface EcoCanjeEvent {
  id: string;
  userId?: string | null;
  neighborName: string;
  zone: string;
  materialType: EcoCanjeMaterial;
  weightKg: number;
  materialValueBs: number;
  co2AvoidedKg: number;
  motesIssued: number;
  fairName: string;
  isDemoSimulation?: boolean;
  createdAt: string;
}

export interface ImpactDashboardSummary {
  storageMode: "supabase" | "resilient_memory";
  totals: {
    activeMerchants: number;
    womenLedPct: number;
    totalOrdersCount: number;
    pickupSharePct: number;
    motesIssuedTotal: number;
    motesRecirculatedTotal: number;
    motesRecirculationPct: number;
    recycledKgTotal: number;
    co2AvoidedKgTotal: number;
    valuationsCount: number;
    solvencyOk: boolean;
    communityInflowsBs: number;
    communityOutflowsMotes: number;
  };
  pilotTargets90d: {
    targetMerchants: number;
    targetWomenPct: number;
    targetValuations: number;
    targetFairs: number;
    targetRecirculationPct: number;
  };
  recentEcoCanje: EcoCanjeEvent[];
  recentValuations: BusinessValuation[];
}
