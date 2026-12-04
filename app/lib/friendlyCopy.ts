/**
 * Fuente única de verdad para textos comunitarios y sanitización de errores en EcoBanco Bolivia (100% Web2).
 * Garantiza vocabulario cálido, transparente y alineado al marco normativo boliviano:
 * - 0% comisión al comercio
 * - Retiro en puesto (Pick-up 0 Bs) como modalidad principal + envío independiente opcional desde 10 Bs
 * - MOTES en circuito cerrado estrictamente no convertibles a efectivo (Bs/USD)
 */

export const COMMUNITY_COPY = {
  walletTitle: "Mi Registro y Puntos",
  walletShort: "Mi Registro",
  balanceHeading: "Historial Directo y Puntos de Barrio",
  balanceBsLabel: "Pagos Directos Registrados (Bs)",
  balanceMotesLabel: "Puntos de Barrio (MOTES)",
  moteParity: "1 MOTE = 1 Bs en puestos del barrio",
  moteParityDetail: "1 MOTE = 1 Bs en bienes locales · No convertible a efectivo",
  moteClosedLoopRule:
    "Se ganan por compras en puestos (3%) o reciclaje en ferias Eco-Canje y solo se usan en productos de los puestos del barrio.",
  rechargeCta: "Pagar Directo por QR Simple",
  movementsCta: "Mis movimientos",
  protectedBadge: "Pago Directo QR · Sin Retención",
  protectedSeal:
    "EcoBanco no retiene ni custodia dinero. El pago en Bolivianos va directo de tu banco a la cuenta bancaria de la caserita vía QR Simple; el código PIN solo confirma la entrega física.",
  zeroCommission: "0% comisión por venta",
  pickupFree: "Retiro gratis en el puesto (0 Bs)",
  externalDeliveryNote:
    "Envío opcional en bici o moto eléctrica por repartidores independientes desde 10 Bs (sin vínculo laboral).",
  receiptLabel: "Comprobante",
  receiptSaved: "Comprobante registrado en tu historial",
  defaultError: "Hubo un corte de señal, intenta nuevamente en un momento.",
  protectedPaymentError:
    "Hubo un corte de señal al registrar tu pedido. Intenta nuevamente en un momento.",
  rechargeAuthRequired:
    "Inicia sesión con tu WhatsApp y PIN de 4 números para generar el QR del puesto.",
  rechargeDuplicate: "Este comprobante QR ya fue registrado anteriormente.",
  rechargeFailed:
    "No se pudo verificar la transferencia QR Simple. Intenta nuevamente.",
  rechargePendingNotice:
    "Tu pago directo por QR Simple está siendo verificado.",
} as const;

export type NormalizedDeliveryStatus = "pending" | "in_transit" | "delivered";

export interface DeliveryStatusCopy {
  key: NormalizedDeliveryStatus;
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export function normalizeDeliveryStatusKey(
  status?: string | null
): NormalizedDeliveryStatus {
  const normalized = (status || "").trim().toLowerCase();
  if (normalized === "delivered") return "delivered";
  if (normalized === "in_transit") return "in_transit";
  return "pending";
}

export function getDeliveryStatusCopy(
  status?: string | null,
  fulfillmentMode?: "pickup" | "external_delivery" | string | null
): DeliveryStatusCopy {
  const key = normalizeDeliveryStatusKey(status);
  const isPickup = fulfillmentMode === "pickup";

  if (key === "delivered") {
    return {
      key,
      label: isPickup ? "✅ Retirado en puesto" : "✅ Entregado",
      shortLabel: isPickup ? "✅ Retirado" : "✅ Entregado",
      badgeClass: "bg-brote/25 border-brote text-arena",
    };
  }
  if (key === "in_transit") {
    return {
      key,
      label: "🚲 En camino (Repartidor externo)",
      shortLabel: "🚲 En camino",
      badgeClass: "bg-oro/25 border-oro text-brillo",
    };
  }
  return {
    key,
    label: isPickup ? "🏪 Listo para retirar en puesto" : "🍳 Preparando pedido",
    shortLabel: isPickup ? "🏪 Retiro en puesto" : "🍳 Preparando",
    badgeClass: "bg-arena/15 border-arena/35 text-arena",
  };
}

export function getPaymentProtectionCopy(
  orderStatus?: string | null,
  deliveryStatus?: string | null,
  fulfillmentMode?: "pickup" | "external_delivery" | string | null
): { isReleased: boolean; badgeLabel: string; sellerLabel: string } {
  const isReleased =
    (orderStatus || "").toUpperCase() === "RELEASED" ||
    normalizeDeliveryStatusKey(deliveryStatus) === "delivered";
  const isPickup = fulfillmentMode === "pickup";

  return {
    isReleased,
    badgeLabel: isReleased
      ? "✅ Entrega confirmada"
      : isPickup
        ? "🏪 Listo para retirar en puesto"
        : "📋 Pedido registrado (Pago directo)",
    sellerLabel: isReleased
      ? "✅ Entrega verificada"
      : "🏦 Pago directo a tu cuenta bancaria",
  };
}

export interface ProtectedPurchaseStep {
  num: 1 | 2 | 3;
  done: boolean;
  active: boolean;
  label: string;
}

export function getProtectedPurchaseSteps(params: {
  deliveryStatus?: string | null;
  orderStatus?: string | null;
  amountBs?: number;
  fulfillmentMode?: "pickup" | "external_delivery" | string | null;
}): {
  currentStep: 1 | 2 | 3;
  fillPercent: number;
  isDelivered: boolean;
  isInTransit: boolean;
  steps: ProtectedPurchaseStep[];
} {
  const statusKey = normalizeDeliveryStatusKey(params.deliveryStatus);
  const isDelivered =
    statusKey === "delivered" ||
    (params.orderStatus || "").toUpperCase() === "RELEASED";
  const isInTransit = statusKey === "in_transit";
  const isPickup = params.fulfillmentMode === "pickup";
  const currentStep: 1 | 2 | 3 = isDelivered ? 3 : 2;
  const fillPercent = isDelivered ? 100 : isInTransit ? 72 : 46;
  const roundedBs =
    params.amountBs && Number(params.amountBs) > 0
      ? Math.round(Number(params.amountBs))
      : 0;

  const steps: ProtectedPurchaseStep[] = isPickup
    ? [
        {
          num: 1,
          done: true,
          active: false,
          label:
            roundedBs > 0
              ? `Pedido registrado (${roundedBs} Bs · Pago directo QR al puesto, sin retención).`
              : "Pedido registrado (Pago directo QR al puesto, sin retención).",
        },
        {
          num: 2,
          done: isDelivered,
          active: !isDelivered,
          label: "La caserita alista tu pedido en su puesto del barrio.",
        },
        {
          num: 3,
          done: isDelivered,
          active: false,
          label:
            "Retiras en el puesto con tu PIN → Entrega verificada + ahorro en MOTES.",
        },
      ]
    : [
        {
          num: 1,
          done: true,
          active: false,
          label:
            roundedBs > 0
              ? `Pedido registrado (${roundedBs} Bs · Pago directo QR, envío opcional independiente).`
              : "Pedido registrado (Pago directo en EcoBanco).",
        },
        {
          num: 2,
          done: isInTransit || isDelivered,
          active: !isInTransit && !isDelivered,
          label: isInTransit
            ? "Pedido recogido por repartidor independiente en camino."
            : "La caserita prepara tu pedido (PIN de recojo listo).",
        },
        {
          num: 3,
          done: isDelivered,
          active: isInTransit && !isDelivered,
          label:
            "Entrega física confirmada con PIN → Cobro directo al repartidor + ahorro en MOTES.",
        },
      ];

  return {
    currentStep,
    fillPercent,
    isDelivered,
    isInTransit,
    steps,
  };
}

export function getRechargeStatusLabel(state?: string | null): string {
  const normalized = (state || "").trim().toLowerCase();
  switch (normalized) {
    case "created":
      return "QR Simple listo para pagar desde tu banco";
    case "awaiting_payment":
      return "Esperando tu transferencia QR Simple";
    case "processing":
      return "Verificando transferencia QR";
    case "completed":
      return "Pago QR verificado";
    case "failed":
    case "expired":
    case "cancelled":
      return "El pago QR no se completó";
    default:
      return "Pago Directo con QR Simple";
  }
}

export function getRechargeStatusMessage(state?: string | null): string {
  const normalized = (state || "").trim().toLowerCase();
  if (normalized === "completed") {
    return "¡Listo! Tu pago directo vía QR Simple fue verificado.";
  }
  if (normalized === "failed") {
    return COMMUNITY_COPY.rechargeFailed;
  }
  return `${getRechargeStatusLabel(
    state
  )}. Una vez confirmado en tu banco, el pedido queda listo.`;
}

export function formatBs(amount?: number | string | null): string {
  const numeric = Math.round(Number(amount ?? 0));
  return `${Number.isFinite(numeric) ? numeric : 0} Bs`;
}

export function formatMotes(amount?: number | string | null): string {
  const numeric = Math.round(Number(amount ?? 0));
  return `${Number.isFinite(numeric) ? numeric : 0} MOTES`;
}

function deterministicFourDigits(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) % 9000;
  }
  return String(1000 + Math.abs(hash));
}

export function formatOrderCode(rawId?: string | null): string {
  if (!rawId) return "#ECO-0000";
  const clean = String(rawId).trim();
  const digits = clean.match(/(\d{3,})$/)?.[1];
  if (digits) {
    return `#ECO-${digits.slice(-4).padStart(4, "0")}`;
  }
  return `#ECO-${deterministicFourDigits(clean)}`;
}

const TECHNICAL_LEAK_REGEX =
  /\b(supabase|postgres|pgrst|postgrest|service_?role|api[_-]?key|contract_?id|engagement_?id)\b|\b[a-f0-9]{28,}\b/i;

const NETWORK_ERROR_REGEX =
  /failed to fetch|fetch failed|load failed|networkerror|network request failed|err_network|econnrefused|econnreset|etimedout|enotfound|abort(ed|error)?|timeout|timed out|offline|cors|502|503|504|bad gateway|service unavailable|gateway timeout/i;

const TECH_INFRA_ERROR_REGEX =
  /variables de entorno|supabase|postgres|pgrst|storage|bucket|unexpected token|json\.parse|syntaxerror|typeerror|referenceerror|internal server error|status\s*5\d\d/i;

export function translateBackendMessage(raw?: string | null): string {
  if (!raw) return "";
  let text = String(raw);

  const replacements: Array<[RegExp, string]> = [
    [/\bBOB\b/g, "Bs"],
    [/\(?pickup_pin\)?/gi, ""],
    [/\(?delivery_pin\)?/gi, ""],
    [/\(?rider_verified\)?/gi, ""],
    [/\bPIN\s+de\s+recojo\b/gi, "código de recojo"],
    [/\bPIN\s+de\s+entrega\b/gi, "código de entrega"],
    [/\bin_transit\b/gi, "en camino"],
    [/Supabase\s+Storage/gi, "tu libreta"],
    [/desde\s+Supabase/gi, "en este momento"],
    [/en\s+Supabase/gi, "en tu libreta"],
    [/\bSupabase\b/gi, "EcoBanco"],
    [/al\s+bucket\s+rider-verifications/gi, "a tu ficha de confianza"],
    [/bucket\s+rider-verifications/gi, "tu ficha de confianza"],
    [/en\s+Storage/gi, "correctamente"],
    [/a\s+Storage/gi, "correctamente"],
    [/\b[a-fA-F0-9]{28,}\b/g, ""],
    [/\(\s*\)/g, ""],
    [/\s+([.,!?;:])/g, "$1"],
    [/\s{2,}/g, " "],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  return text.trim();
}

function extractRawErrorText(rawError: unknown): string {
  if (!rawError) return "";
  if (typeof rawError === "string") return rawError.trim();
  if (rawError instanceof Error) return (rawError.message || "").trim();
  if (typeof rawError === "object") {
    const record = rawError as Record<string, unknown>;
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error.trim();
    }
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message.trim();
    }
    if (record.error && typeof record.error === "object") {
      return extractRawErrorText(record.error);
    }
  }
  return "";
}

/**
 * Intercepta cualquier error técnico y devuelve siempre un mensaje humano y cálido en español boliviano.
 */
export function sanitizeUserError(rawError: unknown): string {
  const raw = extractRawErrorText(rawError);
  if (!raw) {
    return COMMUNITY_COPY.defaultError;
  }

  const lower = raw.toLowerCase();

  if (NETWORK_ERROR_REGEX.test(raw)) {
    return COMMUNITY_COPY.defaultError;
  }

  if (lower.includes("ya fue acreditada") || lower.includes("duplicate")) {
    return COMMUNITY_COPY.rechargeDuplicate;
  }

  if (lower.includes("saldo insuficiente")) {
    const cleaned = translateBackendMessage(raw);
    if (cleaned && !TECHNICAL_LEAK_REGEX.test(cleaned)) {
      return cleaned;
    }
    return "No te alcanza el saldo en tu libreta. Carga con QR Simple o paga el monto exacto.";
  }

  if (lower.includes("rider_verified")) {
    return "Completa tu Ficha de Confianza antes de tomar o entregar pedidos.";
  }

  if (lower.includes("pickup_pin") || lower.includes("pin de recojo")) {
    return "El código de recojo de 4 números no coincide. Pídeselo nuevamente a la caserita.";
  }

  if (lower.includes("delivery_pin") || lower.includes("pin de entrega")) {
    return "El código de entrega de 4 números no coincide. Pídeselo nuevamente al vecino.";
  }

  if (
    lower.includes("contraseña incorrecta") ||
    lower.includes("clave incorrecta") ||
    lower.includes("pin incorrecto")
  ) {
    return "La clave PIN de 4 números no coincide. Verifica e intenta otra vez.";
  }

  if (
    lower.includes("whatsapp ya está registrado") ||
    lower.includes("ya existe una cuenta registrada") ||
    lower.includes("ya existe un repartidor") ||
    lower.includes("pin o ci incorrecto") ||
    lower.includes("aún no está verificada") ||
    lower.includes("obligatorio") ||
    lower.includes("debes completar") ||
    lower.includes("producto seleccionado no existe") ||
    lower.includes("producto no encontrado") ||
    lower.includes("no encontramos una cuenta") ||
    lower.includes("ya fue entregado") ||
    lower.includes("ya fue retirado") ||
    lower.includes("ya no está disponible") ||
    lower.includes("ya está en tránsito") ||
    lower.includes("primero debes validar") ||
    lower.includes("monto válido") ||
    lower.includes("escribe tu nombre") ||
    lower.includes("escribe el nombre") ||
    lower.includes("ingresa un precio") ||
    lower.includes("ingresa el código") ||
    lower.includes("ingresa tu número") ||
    lower.includes("crea tu clave") ||
    lower.includes("escribe exactamente 4") ||
    lower.includes("sube una foto") ||
    lower.includes("solo puedes editar") ||
    lower.includes("solo puedes eliminar") ||
    lower.includes("debes iniciar sesión") ||
    lower.includes("puesto se encuentra cerrado") ||
    lower.includes("puesto está cerrado") ||
    lower.includes("no encontramos pedidos") ||
    lower.includes("genera el qr") ||
    lower.includes("pertenece a una cuenta") ||
    lower.includes("completa tus datos") ||
    lower.includes("motes no son convertibles") ||
    lower.includes("regla comunitaria")
  ) {
    const cleaned = translateBackendMessage(raw);
    if (cleaned && !TECHNICAL_LEAK_REGEX.test(cleaned)) {
      return cleaned;
    }
  }

  if (TECH_INFRA_ERROR_REGEX.test(raw) || TECHNICAL_LEAK_REGEX.test(raw)) {
    return COMMUNITY_COPY.defaultError;
  }

  const translated = translateBackendMessage(raw);
  if (
    !translated ||
    translated.length > 240 ||
    TECHNICAL_LEAK_REGEX.test(translated)
  ) {
    return COMMUNITY_COPY.defaultError;
  }

  return translated;
}
