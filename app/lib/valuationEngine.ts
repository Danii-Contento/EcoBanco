import {
  BusinessProfileType,
  BusinessValuation,
  RiskTier,
  ValuationTip,
} from "../types/ecobanco";

export interface ValuationInput {
  userId?: string | null;
  storeName: string;
  ownerName: string;
  zone: string;
  businessType: BusinessProfileType;
  rubro: string;
  yearsOperating: number;
  merchandiseValueBs: number;
  equipmentValueBs: number;
  monthlySalesBs: number;
  monthlyCostsBs: number;
  digitalQrPct: number;
  activeDaysPerMonth: number;
  communityParticipationCount: number;
  consentShareFinancial?: boolean;
}

export interface ValuationPreset {
  key: BusinessProfileType;
  badge: string;
  label: string;
  description: string;
  sample: ValuationInput;
}

export const VALUATION_PRESETS: ReadonlyArray<ValuationPreset> = [
  {
    key: "retail_stock",
    badge: "Perfil 1 · Stock Físico",
    label: "Tienda / Abarrotes / Ropa",
    description: "Negocios con inventario en estantes, fardos o depósito.",
    sample: {
      storeName: "Abarrotes y Avena El Progreso (Demo)",
      ownerName: "Carmen Choque",
      zone: "Villa Exaltación, El Alto",
      businessType: "retail_stock",
      rubro: "Abarrotes y consumo diario",
      yearsOperating: 4.5,
      merchandiseValueBs: 16500,
      equipmentValueBs: 4200,
      monthlySalesBs: 14800,
      monthlyCostsBs: 10900,
      digitalQrPct: 38,
      activeDaysPerMonth: 26,
      communityParticipationCount: 4,
      consentShareFinancial: true,
    },
  },
  {
    key: "food_fast_turnover",
    badge: "Perfil 2 · Alta Rotación",
    label: "Gastronomía / Caserita de Mercado",
    description: "Comida preparada, panadería y alimentos con flujo diario.",
    sample: {
      storeName: "Puesto Demo Sabores del Barrio",
      ownerName: "Rosa Mamani (Demo)",
      zone: "Mercado Villa Exaltación, El Alto",
      businessType: "food_fast_turnover",
      rubro: "Comida casera y desayunos",
      yearsOperating: 3.0,
      merchandiseValueBs: 2400,
      equipmentValueBs: 5800,
      monthlySalesBs: 9600,
      monthlyCostsBs: 5400,
      digitalQrPct: 45,
      activeDaysPerMonth: 25,
      communityParticipationCount: 5,
      consentShareFinancial: true,
    },
  },
  {
    key: "services_craft",
    badge: "Perfil 3 · Oficios y Servicios",
    label: "Costura / Taller / Movilidad Eléctrica",
    description: "Oficios independientes basados en maquinaria y trabajos recurrentes.",
    sample: {
      storeName: "Taller de Costura Satélite (Demo)",
      ownerName: "Marta Quispe",
      zone: "Ciudad Satélite, El Alto",
      businessType: "services_craft",
      rubro: "Confección y arreglos",
      yearsOperating: 5.0,
      merchandiseValueBs: 3100,
      equipmentValueBs: 11500,
      monthlySalesBs: 8200,
      monthlyCostsBs: 3400,
      digitalQrPct: 52,
      activeDaysPerMonth: 24,
      communityParticipationCount: 3,
      consentShareFinancial: true,
    },
  },
];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function buildPersonalizedTips(params: {
  businessType: BusinessProfileType;
  digitalQrPct: number;
  merchandiseValueBs: number;
  monthlyNetFlowBs: number;
  monthlySalesBs: number;
}): ValuationTip[] {
  const {
    businessType,
    digitalQrPct,
    merchandiseValueBs,
    monthlyNetFlowBs,
    monthlySalesBs,
  } = params;

  const marginPct =
    monthlySalesBs > 0
      ? Math.round((monthlyNetFlowBs / monthlySalesBs) * 100)
      : 0;

  const liquidityTip: ValuationTip =
    businessType === "services_craft"
      ? {
          id: "tip-liq",
          category: "liquidez",
          title: "Convierte capacidad libre en combos barriales",
          actionText:
            "Publica servicios estandarizados (ej. arreglos rápidos o paquetes de confección) con retiro en taller Bs 0 para llenar días de baja demanda.",
          capsuleTitle: "Micro-cápsula: Costeo de tiempo y mano de obra",
          capsuleSummary:
            "Separa el costo de tus materiales de tu hora de trabajo y reserva 10% del cobro para mantenimiento de maquinaria.",
        }
      : {
          id: "tip-liq",
          category: "liquidez",
          title: "Activa mercadería de rotación lenta con MOTES",
          actionText: `Valorizamos ${Math.round(
            merchandiseValueBs * 0.15
          ).toLocaleString("es-BO")} Bs estimados en rotación lenta. Publica combos familiares o súmalos a la Feria de Eco-Canje para convertir stock en caja.`,
          capsuleTitle: "Micro-cápsula: Rotación rápida de inventario",
          capsuleSummary:
            "Todo producto inmóvil más de 30 días inmoviliza capital de trabajo; empaquetarlo en combos semanales acelera tu liquidez sin bajar tu margen.",
        };

  const digitalTip: ValuationTip =
    digitalQrPct < 50
      ? {
          id: "tip-dig",
          category: "digitalizacion",
          title: `Sube tus cobros por QR Simple del ${Math.round(
            digitalQrPct
          )}% al 55%+`,
          actionText:
            "Cada venta cobrada por QR Simple genera respaldo bancario verificable y mejora automáticamente tu Semáforo Pre-Ocular para microcrédito productivo.",
          capsuleTitle: "Micro-cápsula: Tu historial QR como garantía viva",
          capsuleSummary:
            "Mostrar al menos la mitad de tus ventas respaldadas por QR y pedidos con doble PIN reduce días de evaluación crediticia.",
        }
      : {
          id: "tip-dig",
          category: "digitalizacion",
          title: "Excelente digitalización QR: prepara tu Ficha Pre-Ocular",
          actionText: `Ya respaldas el ${Math.round(
            digitalQrPct
          )}% de tus ventas con cobro digital. Mantén tus registros semanales para optar a mejores condiciones de capital de trabajo.`,
          capsuleTitle: "Micro-cápsula: Orden financiero para crecer",
          capsuleSummary:
            "Con un historial QR continuo puedes proyectar compras mayoristas anticipadas y ahorrar hasta 8% en insumos.",
        };

  const profitabilityTip: ValuationTip = {
    id: "tip-rent",
    category: "rentabilidad",
    title:
      marginPct < 25
        ? "Protege tu margen neto separando caja del hogar"
        : `Margen sólido (${marginPct}%): prioriza tus productos más vendidos`,
    actionText:
      marginPct < 25
        ? "Registra retiros familiares aparte de tus compras de insumos y aprovecha el 0% comisión de EcoBanco frente a apps que cobran 20%–30%."
        : "Identifica los 3 productos que rotan más rápido cada semana y destina tu excedente a reponerlos primero sin inmovilizar capital.",
    capsuleTitle: "Micro-cápsula: Regla de oro caja del puesto vs. hogar",
    capsuleSummary:
      "Asignarte un monto fijo diario para gastos del hogar protege el capital de reposición de tu puesto y evita descapitalizarte.",
  };

  return [liquidityTip, digitalTip, profitabilityTip];
}

export function calculateBusinessValuation(
  input: ValuationInput
): BusinessValuation {
  const merchandiseValueBs = Math.max(
    0,
    Math.round(Number(input.merchandiseValueBs || 0))
  );
  const conservativeMerchandiseBs = Math.round(merchandiseValueBs * 0.7);
  const equipmentValueBs = Math.max(
    0,
    Math.round(Number(input.equipmentValueBs || 0))
  );
  const monthlySalesBs = Math.max(
    0,
    Math.round(Number(input.monthlySalesBs || 0))
  );
  const monthlyCostsBs = Math.max(
    0,
    Math.round(Number(input.monthlyCostsBs || 0))
  );
  const monthlyNetFlowBs = Math.max(0, monthlySalesBs - monthlyCostsBs);
  const digitalQrPct = clamp(Math.round(Number(input.digitalQrPct || 0)), 0, 100);
  const activeDaysPerMonth = clamp(
    Math.round(Number(input.activeDaysPerMonth || 24)),
    1,
    31
  );
  const yearsOperating = clamp(Number(input.yearsOperating || 1), 0.1, 50);
  const communityParticipationCount = clamp(
    Math.round(Number(input.communityParticipationCount || 0)),
    0,
    50
  );

  // Índice de Capital Social (ICS 0-100): antigüedad + constancia + participación en red/Eco-Canje
  const tenurePoints = Math.min(25, yearsOperating * 6);
  const constancyPoints = Math.min(35, (activeDaysPerMonth / 26) * 35);
  const communityPoints = Math.min(40, communityParticipationCount * 8 + 8);
  const communityScoreIcs = clamp(
    Math.round(tenurePoints + constancyPoints + communityPoints),
    15,
    100
  );

  // Valor integral del negocio en Bs:
  // Stock conservador (70%) + Herramientas/Equipos + 3 meses de flujo neto + prima de Capital Social
  const socialGoodwillBs = Math.round(
    (communityScoreIcs / 100) * Math.max(800, monthlyNetFlowBs * 0.45)
  );
  const totalBusinessValueBs = Math.round(
    conservativeMerchandiseBs +
      equipmentValueBs +
      monthlyNetFlowBs * 3 +
      socialGoodwillBs
  );

  // Score Productivo (0-100)
  const assetDepthScore = Math.min(
    25,
    ((conservativeMerchandiseBs + equipmentValueBs) / 15000) * 25
  );
  const cashflowScore = Math.min(30, (monthlyNetFlowBs / 4500) * 30);
  const qrVerificationScore = (digitalQrPct / 100) * 20;
  const icsWeight = (communityScoreIcs / 100) * 25;

  const productiveScore = clamp(
    Math.round(assetDepthScore + cashflowScore + qrVerificationScore + icsWeight),
    10,
    99
  );

  const riskTier: RiskTier =
    productiveScore >= 75
      ? "A_LISTO_EVALUACION"
      : productiveScore >= 52
      ? "B_EN_CRECIMIENTO"
      : "C_INICIAL";

  const estimatedFieldHoursSaved =
    riskTier === "A_LISTO_EVALUACION"
      ? 2.8
      : riskTier === "B_EN_CRECIMIENTO"
      ? 2.2
      : 1.5;

  return {
    id: `val-${Date.now()}`,
    userId: input.userId || null,
    storeName: input.storeName.trim() || "Mi Puesto Comunitario",
    ownerName: input.ownerName.trim() || "Comerciante EcoBanco",
    zone: input.zone.trim() || "El Alto, Bolivia",
    businessType: input.businessType,
    rubro: input.rubro.trim() || "Comercio popular",
    yearsOperating,
    merchandiseValueBs,
    conservativeMerchandiseBs,
    equipmentValueBs,
    monthlySalesBs,
    monthlyCostsBs,
    monthlyNetFlowBs,
    digitalQrPct,
    activeDaysPerMonth,
    communityParticipationCount,
    communityScoreIcs,
    totalBusinessValueBs,
    productiveScore,
    riskTier,
    estimatedFieldHoursSaved,
    tips: buildPersonalizedTips({
      businessType: input.businessType,
      digitalQrPct,
      merchandiseValueBs,
      monthlyNetFlowBs,
      monthlySalesBs,
    }),
    consentShareFinancial: Boolean(input.consentShareFinancial),
    updatedAt: new Date().toISOString(),
  };
}
