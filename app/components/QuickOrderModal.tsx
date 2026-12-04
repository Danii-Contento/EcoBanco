"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  User as UserIcon,
  Wallet,
  X,
} from "lucide-react";
import {
  COMMUNITY_COPY,
  formatBs,
  formatMotes,
  sanitizeUserError,
} from "@/app/lib/friendlyCopy";
import {
  formatBolivianPhoneDisplay,
  isValidBolivianPhone,
  normalizeBolivianPhone,
  sanitizeLocalPhoneInput,
} from "@/app/lib/phone";
import { BolivianPhoneField } from "@/app/components/QuickNeighborAuthForm";
import {
  DeliveryZoneTier,
  FulfillmentMode,
  Product,
  User,
} from "@/app/types/ecobanco";

const ZONE_TIERS: Array<{
  tier: Exclude<DeliveryZoneTier, "pickup">;
  label: string;
  range: string;
  feeBs: number;
}> = [
  { tier: "tramo_1", label: "Tramo 1 · Barrio cercano", range: "≤ 2 km", feeBs: 10 },
  { tier: "tramo_2", label: "Tramo 2 · Inter-zonal", range: "2,1–4,5 km", feeBs: 13 },
  { tier: "tramo_3", label: "Tramo 3 · Largo / Achocalla", range: "4,6–8 km", feeBs: 18 },
];

export interface OrderConfirmOptions {
  fulfillmentMode: FulfillmentMode;
  deliveryZoneTier: DeliveryZoneTier;
  useMotesCopay: boolean;
}

interface QuickOrderModalProps {
  product: Product | null;
  buyer: User | null;
  quantity: number;
  specialNotes: string;
  isProcessing: boolean;
  processingLabel: string;
  externalError: string | null;
  hiddenForQr: boolean;
  onQuantityChange: (nextQty: number) => void;
  onSpecialNotesChange: (notes: string) => void;
  onBuyerUpdated: (buyer: User) => void;
  onPayWithBalance: (
    method: "fiat" | "motes",
    buyerPin: string,
    options: OrderConfirmOptions
  ) => void;
  onPayWithBankQr: (
    buyerPin: string,
    totalExactBs: number,
    options: OrderConfirmOptions
  ) => void;
  onClose: () => void;
}

export function QuickOrderModal({
  product,
  buyer,
  quantity,
  specialNotes,
  isProcessing,
  processingLabel,
  externalError,
  hiddenForQr,
  onQuantityChange,
  onSpecialNotesChange,
  onBuyerUpdated,
  onPayWithBalance,
  onPayWithBankQr,
  onClose,
}: QuickOrderModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [editingIdentity, setEditingIdentity] = useState<boolean>(false);
  const [nameInput, setNameInput] = useState<string>("");
  const [phoneDigits, setPhoneDigits] = useState<string>("");
  const [pinInput, setPinInput] = useState<string>("");
  const [spendPinInput, setSpendPinInput] = useState<string>("");
  const [addressInput, setAddressInput] = useState<string>("");
  const [fulfillmentMode, setFulfillmentMode] =
    useState<FulfillmentMode>("pickup");
  const [zoneTier, setZoneTier] =
    useState<Exclude<DeliveryZoneTier, "pickup">>("tramo_1");
  const [useMotesCopay, setUseMotesCopay] = useState<boolean>(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [isSavingStep, setIsSavingStep] = useState<boolean>(false);
  const [paymentChoice, setPaymentChoice] = useState<"wallet" | "qr">("qr");
  const [walletCurrency, setWalletCurrency] = useState<"fiat" | "motes">(
    "fiat"
  );

  const hasValidIdentity = Boolean(
    buyer?.isLoggedIn &&
      buyer.name?.trim() &&
      isValidBolivianPhone(buyer.phone)
  );

  useEffect(() => {
    if (!product) return;
    setStep(1);
    setStepError(null);
    setFulfillmentMode("pickup");
    setZoneTier("tramo_1");
    setUseMotesCopay(false);
    setNameInput(buyer?.name || "");
    setPhoneDigits(sanitizeLocalPhoneInput(buyer?.phone || ""));
    setPinInput("");
    setSpendPinInput("");
    setAddressInput(buyer?.deliveryAddress || buyer?.address || "");
    setEditingIdentity(!hasValidIdentity);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    if (buyer?.isLoggedIn) {
      if (!nameInput.trim() && buyer.name) setNameInput(buyer.name);
      if (!phoneDigits && buyer.phone) {
        setPhoneDigits(sanitizeLocalPhoneInput(buyer.phone));
      }
      if (!addressInput.trim() && (buyer.deliveryAddress || buyer.address)) {
        setAddressInput(buyer.deliveryAddress || buyer.address || "");
      }
    }
  }, [buyer, product, nameInput, phoneDigits, addressInput]);

  const productSubtotalBs = product
    ? Math.max(1, Math.round(Number(product.priceMotes) * quantity))
    : 0;

  const selectedTierObj =
    ZONE_TIERS.find((z) => z.tier === zoneTier) ?? ZONE_TIERS[0];
  const baseDeliveryFeeBs =
    fulfillmentMode === "pickup" ? 0 : selectedTierObj.feeBs;
  const sellerVoucherDiscountBs =
    fulfillmentMode === "external_delivery" &&
    Number(product?.sellerFreeDeliveries ?? 0) > 0
      ? Math.min(5, baseDeliveryFeeBs)
      : 0;

  const buyerFiatBs = Number(buyer?.fiatBs ?? 0);
  const buyerMotes = Number(buyer?.motes ?? 0);

  const maxCopayMotes =
    fulfillmentMode === "external_delivery"
      ? Math.min(
          5,
          Math.max(0, baseDeliveryFeeBs - sellerVoucherDiscountBs),
          Math.floor(buyerMotes)
        )
      : 0;
  const appliedCopayMotes = useMotesCopay ? maxCopayMotes : 0;

  const totalBsToPay = Math.max(
    0,
    productSubtotalBs +
      Math.max(0, baseDeliveryFeeBs - sellerVoucherDiscountBs) -
      appliedCopayMotes
  );
  const cashbackPreviewMotes = Math.max(1, Math.round(productSubtotalBs * 0.03));

  const canPayWithFiat = Boolean(
    buyer?.isLoggedIn && buyerFiatBs >= totalBsToPay
  );
  const canPayWithMotes = Boolean(
    buyer?.isLoggedIn &&
      buyerMotes >= productSubtotalBs + Math.max(0, baseDeliveryFeeBs - sellerVoucherDiscountBs)
  );
  const canPayWithWallet = canPayWithFiat || canPayWithMotes;

  useEffect(() => {
    if (!product) return;
    if (canPayWithWallet) {
      setPaymentChoice("wallet");
      setWalletCurrency(canPayWithFiat ? "fiat" : "motes");
    } else {
      setPaymentChoice("qr");
    }
  }, [product?.id, step, canPayWithWallet, canPayWithFiat]);

  if (!product || hiddenForQr) {
    return null;
  }

  const handleStepOneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepError(null);

    const cleanAddress = addressInput.trim();
    if (fulfillmentMode === "external_delivery" && !cleanAddress) {
      setStepError(
        "Para envío independiente, escribe tu dirección o referencia (ej. frente a la plaza, puerta café)."
      );
      return;
    }

    const effectiveAddress =
      cleanAddress || "Retiro presencial en puesto (El Alto)";

    const needsIdentitySave = !hasValidIdentity || editingIdentity;

    try {
      setIsSavingStep(true);

      if (needsIdentitySave) {
        const cleanName = nameInput.trim();
        const normalizedPhone = normalizeBolivianPhone(phoneDigits);
        const cleanPin = pinInput.replace(/\D/g, "").slice(0, 4);
        if (!cleanName) {
          setStepError("Escribe tu nombre o apodo para continuar.");
          return;
        }
        if (!normalizedPhone) {
          setStepError(
            "Ingresa los 8 dígitos de tu WhatsApp de Bolivia (ej. 76543210)."
          );
          return;
        }
        if (cleanPin.length !== 4) {
          setStepError(
            "Ingresa tu PIN personal de 4 números para proteger tu cuenta y tu saldo."
          );
          return;
        }

        const res = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "quick_neighbor_login",
            name: cleanName,
            phone: normalizedPhone,
            pin: cleanPin,
            deliveryAddress: effectiveAddress,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.buyer) {
          setStepError(sanitizeUserError(data.error));
          return;
        }

        onBuyerUpdated(data.buyer as User);
        setSpendPinInput(cleanPin);
        setEditingIdentity(false);
        setStep(2);
        return;
      }

      const savedAddress = (
        buyer?.deliveryAddress ||
        buyer?.address ||
        ""
      ).trim();

      if (buyer && effectiveAddress !== savedAddress) {
        const normalizedBuyerPhone = normalizeBolivianPhone(buyer.phone);
        if (!normalizedBuyerPhone) {
          setEditingIdentity(true);
          setStepError(
            "Confirma los 8 dígitos de tu WhatsApp para guardar tu entrega."
          );
          return;
        }

        const res = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "buyer_update_profile",
            name: buyer.name,
            phone: normalizedBuyerPhone,
            deliveryAddress: effectiveAddress,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.buyer) {
          setStepError(sanitizeUserError(data.error));
          return;
        }
        onBuyerUpdated(data.buyer as User);
      }

      setStep(2);
    } catch (err) {
      setStepError(sanitizeUserError(err));
    } finally {
      setIsSavingStep(false);
    }
  };

  const handleConfirmPayment = () => {
    setStepError(null);
    const cleanSpendPin = spendPinInput.replace(/\D/g, "").slice(0, 4);
    if (cleanSpendPin.length !== 4) {
      setStepError(
        "Ingresa tu PIN personal de 4 números para autorizar el pago protegido."
      );
      return;
    }
    const orderOpts: OrderConfirmOptions = {
      fulfillmentMode,
      deliveryZoneTier: fulfillmentMode === "pickup" ? "pickup" : zoneTier,
      useMotesCopay: useMotesCopay && maxCopayMotes > 0,
    };

    if (paymentChoice === "wallet" && canPayWithWallet) {
      onPayWithBalance(walletCurrency, cleanSpendPin, orderOpts);
      return;
    }
    onPayWithBankQr(cleanSpendPin, totalBsToPay, orderOpts);
  };

  const displayError = stepError || externalError;
  const missingBs = Math.max(0, Math.ceil(totalBsToPay - buyerFiatBs));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pedir ${product.name}`}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-surface dark:bg-[#182822] border-2 border-earth-border dark:border-oro/45 shadow-warm-lg dark:shadow-gold-glow max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-sol dark:border-oro shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-surface-soft dark:bg-[#14221D] border border-earth-border dark:border-oro/30 flex items-center justify-center text-primary dark:text-brillo shrink-0">
                <Store className="w-7 h-7" aria-hidden="true" />
              </div>
            )}

            <div className="min-w-0 space-y-0.5">
              <span className="block text-xs font-extrabold uppercase tracking-wide text-primary dark:text-[#69D86E] truncate">
                🏪 {product.sellerName}
              </span>
              <h3 className="font-brand text-xl text-ink dark:text-arena leading-tight truncate">
                {product.name}
              </h3>
              <p className="text-xs font-bold text-ink-muted dark:text-arena/80">
                {formatBs(product.priceMotes)} c/u · 0% comisión
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pedido"
            className="w-10 h-10 rounded-full bg-surface-soft dark:bg-bosque text-ink dark:text-arena flex items-center justify-center hover:bg-earth-border/60 shrink-0 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div
            className={`px-3 py-2 rounded-2xl border text-xs font-extrabold flex items-center gap-2 ${
              step === 1
                ? "bg-primary/10 dark:bg-oro/20 border-primary dark:border-oro text-primary dark:text-brillo"
                : "bg-surface-soft dark:bg-[#14221D] border-primary/40 dark:border-brote/50 text-primary dark:text-[#69D86E]"
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-primary dark:bg-brote text-white dark:text-bosque inline-flex items-center justify-center text-[11px] font-extrabold shrink-0">
              {step === 2 ? "✓" : "1"}
            </span>
            <span>Paso 1 · Entrega</span>
          </div>

          <div
            className={`px-3 py-2 rounded-2xl border text-xs font-extrabold flex items-center gap-2 ${
              step === 2
                ? "bg-primary/10 dark:bg-oro/20 border-primary dark:border-oro text-primary dark:text-brillo"
                : "bg-surface-soft dark:bg-[#14221D] border-earth-border dark:border-oro/25 text-ink-muted dark:text-arena/65"
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                step === 2
                  ? "bg-primary dark:bg-oro text-white dark:text-bosque"
                  : "bg-earth-border dark:bg-bosque text-ink-muted dark:text-arena/70"
              }`}
            >
              2
            </span>
            <span>Paso 2 · Pago 1-QR</span>
          </div>
        </div>

        {displayError && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl eco-alert-error text-sm font-bold"
          >
            ⚠️ {displayError}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleStepOneSubmit} className="space-y-4">
            {/* Cantidad + Subtotal */}
            <div className="rounded-2xl bg-surface-soft dark:bg-[#14221D] border border-earth-border dark:border-oro/25 p-3.5 flex items-center justify-between gap-3">
              <div>
                <span className="block text-xs font-extrabold uppercase text-ink-muted dark:text-arena/75">
                  Producto ({quantity} u.)
                </span>
                <div className="flex items-baseline gap-2">
                  <strong className="font-brand text-2xl text-ink dark:text-brillo">
                    {formatBs(productSubtotalBs)}
                  </strong>
                  <span className="text-xs font-extrabold text-primary dark:text-[#69D86E]">
                    +{cashbackPreviewMotes} MOTES cashback
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Restar cantidad"
                  onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
                  className="w-11 h-11 rounded-2xl bg-surface dark:bg-bosque border-2 border-earth-border dark:border-oro/40 text-ink dark:text-arena font-extrabold text-xl flex items-center justify-center active:scale-95"
                >
                  −
                </button>
                <span className="w-7 text-center font-brand text-2xl text-ink dark:text-arena">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Sumar cantidad"
                  onClick={() => onQuantityChange(Math.min(20, quantity + 1))}
                  className="w-11 h-11 rounded-2xl bg-sol dark:bg-gradient-to-r dark:from-oro dark:to-brillo text-ink dark:text-bosque font-extrabold text-xl flex items-center justify-center active:scale-95"
                >
                  +
                </button>
              </div>
            </div>

            {/* Selector modalidad: Pick-up Bs 0 (por defecto) vs Envío Independiente Opcional */}
            <div className="space-y-2">
              <span className="block text-xs font-extrabold uppercase tracking-wide text-ink dark:text-arena">
                ¿Cómo quieres recibir tu pedido?
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setFulfillmentMode("pickup");
                    setUseMotesCopay(false);
                  }}
                  className={`p-3 rounded-2xl border-2 text-left transition ${
                    fulfillmentMode === "pickup"
                      ? "bg-primary/10 dark:bg-brote/15 border-primary dark:border-brote"
                      : "bg-surface dark:bg-[#14221D] border-earth-border dark:border-oro/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-extrabold text-ink dark:text-arena inline-flex items-center gap-1.5">
                      <Store className="w-4 h-4 text-primary dark:text-[#69D86E]" />
                      Retiro en puesto
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-brote text-bosque text-[11px] font-extrabold">
                      Bs 0
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-muted dark:text-arena/75 mt-1">
                    Recomendado para tickets &lt;20 Bs. Recoge sin fila con tu PIN.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setFulfillmentMode("external_delivery")}
                  className={`p-3 rounded-2xl border-2 text-left transition ${
                    fulfillmentMode === "external_delivery"
                      ? "bg-sol/15 dark:bg-oro/20 border-sol dark:border-brillo"
                      : "bg-surface dark:bg-[#14221D] border-earth-border dark:border-oro/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-extrabold text-ink dark:text-arena inline-flex items-center gap-1.5">
                      <Bike className="w-4 h-4 text-[#9A5B00] dark:text-brillo" />
                      Envío independiente
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-oro/25 text-[#7A4700] dark:text-brillo text-[11px] font-extrabold">
                      Desde 10 Bs
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-muted dark:text-arena/75 mt-1">
                    Servicio externo opcional de repartidores independientes.
                  </p>
                </button>
              </div>

              {fulfillmentMode === "external_delivery" && (
                <div className="rounded-2xl eco-inset p-3 space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {ZONE_TIERS.map((z) => (
                      <button
                        key={z.tier}
                        type="button"
                        onClick={() => setZoneTier(z.tier)}
                        className={`p-2 rounded-xl border text-center transition ${
                          zoneTier === z.tier
                            ? "bg-oro text-bosque border-brillo font-extrabold"
                            : "bg-surface dark:bg-bosque border-earth-border dark:border-oro/25 text-ink dark:text-arena font-bold"
                        }`}
                      >
                        <span className="block text-xs">{z.range}</span>
                        <span className="block font-brand text-base">
                          {z.feeBs} Bs
                        </span>
                      </button>
                    ))}
                  </div>

                  {sellerVoucherDiscountBs > 0 && (
                    <p className="text-[11px] font-extrabold eco-text-green">
                      🎉 Este puesto co-subsidia Bs {sellerVoucherDiscountBs} de tu
                      envío con su Plan Aliado.
                    </p>
                  )}

                  {maxCopayMotes > 0 && (
                    <label className="flex items-center gap-2 text-xs font-bold eco-text cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useMotesCopay}
                        onChange={(e) => setUseMotesCopay(e.target.checked)}
                        className="w-4 h-4 accent-primary"
                      />
                      <span>
                        Usar {maxCopayMotes} MOTES de reciclaje/cashback para
                        ahorrar {maxCopayMotes} Bs en este envío
                      </span>
                    </label>
                  )}
                </div>
              )}
            </div>

            {!hasValidIdentity || editingIdentity ? (
              <div className="rounded-2xl bg-surface-soft dark:bg-[#14221D] border border-earth-border dark:border-oro/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-primary dark:text-[#69D86E]">
                    👤 Tus datos protegidos (WhatsApp + PIN)
                  </span>
                  {hasValidIdentity && (
                    <button
                      type="button"
                      onClick={() => setEditingIdentity(false)}
                      className="text-xs font-extrabold text-ink-muted underline"
                    >
                      Listo
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="order-buyer-name"
                    className="block text-xs font-extrabold uppercase tracking-wide text-ink dark:text-arena"
                  >
                    Tu Nombre o apodo *
                  </label>
                  <div className="flex items-center rounded-2xl border-2 border-earth-border dark:border-oro/45 bg-surface dark:bg-[#0D1714] px-3.5">
                    <UserIcon
                      className="w-5 h-5 text-ink-muted dark:text-brillo shrink-0 mr-2"
                      aria-hidden="true"
                    />
                    <input
                      id="order-buyer-name"
                      type="text"
                      required
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Ej. Mateo Quispe"
                      className="flex-1 min-w-0 min-h-[48px] bg-transparent text-base font-semibold text-ink dark:text-arena focus:outline-none"
                    />
                  </div>
                </div>

                <BolivianPhoneField
                  id="order-buyer-phone"
                  value={phoneDigits}
                  onChange={setPhoneDigits}
                />

                <div className="space-y-1.5">
                  <label
                    htmlFor="order-buyer-pin"
                    className="block text-xs font-extrabold uppercase tracking-wide text-ink dark:text-arena"
                  >
                    🔒 Tu PIN secreto de 4 números *
                  </label>
                  <div className="flex items-center rounded-2xl border-2 border-earth-border dark:border-oro/45 bg-surface dark:bg-[#0D1714] px-3.5">
                    <Lock
                      className="w-5 h-5 text-ink-muted dark:text-brillo shrink-0 mr-2"
                      aria-hidden="true"
                    />
                    <input
                      id="order-buyer-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={pinInput}
                      onChange={(e) =>
                        setPinInput(
                          e.target.value.replace(/\D/g, "").slice(0, 4)
                        )
                      }
                      placeholder="Ej. 1234"
                      className="flex-1 min-w-0 min-h-[48px] bg-transparent text-base font-extrabold tracking-[0.3em] text-ink dark:text-arena focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-surface-soft dark:bg-[#14221D] border border-earth-border dark:border-oro/30 px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-xs font-extrabold uppercase text-primary dark:text-[#69D86E]">
                    👤 Pedido a nombre de
                  </span>
                  <p className="text-sm font-extrabold text-ink dark:text-arena truncate">
                    {buyer?.name} · {formatBolivianPhoneDisplay(buyer?.phone)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingIdentity(true)}
                  className="px-3 min-h-[38px] rounded-xl bg-surface dark:bg-bosque border border-earth-border dark:border-oro/35 text-xs font-extrabold text-ink dark:text-brillo shrink-0"
                >
                  Cambiar
                </button>
              </div>
            )}

            {fulfillmentMode === "external_delivery" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="order-delivery-address"
                  className="block text-xs font-extrabold uppercase tracking-wide text-ink dark:text-arena"
                >
                  📍 Dirección o referencia de entrega *
                </label>
                <div className="flex items-center rounded-2xl border-2 border-earth-border dark:border-oro/45 bg-surface dark:bg-[#0D1714] px-3.5">
                  <MapPin
                    className="w-5 h-5 text-aji dark:text-brillo shrink-0 mr-2"
                    aria-hidden="true"
                  />
                  <input
                    id="order-delivery-address"
                    type="text"
                    required
                    value={addressInput}
                    onChange={(e) => setAddressInput(e.target.value)}
                    placeholder="Ej. Frente a la plaza, puerta café"
                    className="flex-1 min-w-0 min-h-[48px] bg-transparent text-base font-semibold text-ink dark:text-arena focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="order-special-notes"
                className="block text-xs font-extrabold uppercase tracking-wide text-ink-muted dark:text-arena/80"
              >
                📝 Nota para la caserita (opcional)
              </label>
              <input
                id="order-special-notes"
                type="text"
                maxLength={240}
                value={specialNotes}
                onChange={(e) => onSpecialNotesChange(e.target.value)}
                placeholder="Ej. Sin cebolla, llajua aparte, bien calientito"
                className="w-full min-h-[46px] px-3.5 rounded-2xl border border-earth-border dark:border-oro/35 bg-surface dark:bg-[#0D1714] text-sm text-ink dark:text-arena focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingStep || isProcessing}
              className="w-full min-h-[54px] px-5 py-3.5 rounded-2xl bg-aji hover:bg-aji-hover text-white dark:bg-gradient-to-r dark:from-oro dark:via-brillo dark:to-oro dark:text-bosque font-brand text-lg shadow-warm-card dark:shadow-gold-glow active:scale-[0.98] transition-all disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <span>
                {isSavingStep
                  ? "Guardando..."
                  : `Continuar al pago · ${formatBs(totalBsToPay)}`}
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-surface-soft dark:bg-[#14221D] border border-earth-border dark:border-oro/25 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <span className="block text-xs font-extrabold text-ink dark:text-arena truncate">
                  {quantity}x {product.name} ·{" "}
                  <strong className="text-primary dark:text-brillo">
                    {formatBs(totalBsToPay)}
                  </strong>
                  {appliedCopayMotes > 0 && ` (+${appliedCopayMotes} MOTES)`}
                </span>
                <span className="block text-xs font-semibold text-ink-muted dark:text-arena/75 truncate">
                  {fulfillmentMode === "pickup"
                    ? "🏪 Retiro gratis en el puesto (0 Bs)"
                    : `🚲 Envío independiente (${selectedTierObj.range}: ${baseDeliveryFeeBs} Bs)`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-xl bg-surface dark:bg-bosque border border-earth-border dark:border-oro/35 text-xs font-extrabold text-ink dark:text-arena shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editar</span>
              </button>
            </div>

            <div className="space-y-2.5" role="radiogroup" aria-label="Método de pago">
              <button
                type="button"
                disabled={!canPayWithWallet || isProcessing}
                onClick={() => setPaymentChoice("wallet")}
                className={`w-full text-left rounded-2xl p-4 border-2 transition-all flex items-start gap-3 ${
                  !canPayWithWallet
                    ? "bg-surface-soft/70 dark:bg-[#14221D]/70 border-earth-border dark:border-oro/20 opacity-75 cursor-not-allowed"
                    : paymentChoice === "wallet"
                    ? "bg-primary/10 dark:bg-brote/15 border-primary dark:border-brote shadow-sm"
                    : "bg-surface dark:bg-[#14221D] border-earth-border dark:border-oro/30"
                }`}
              >
                <div className="w-10 h-10 rounded-2xl bg-primary/15 dark:bg-brote/25 text-primary dark:text-[#69D86E] flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" aria-hidden="true" />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-brand text-lg text-ink dark:text-arena">
                      Saldo en Mi Libreta
                    </span>
                    {canPayWithWallet ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-primary/15 dark:bg-brote/25 text-primary dark:text-[#69D86E] text-xs font-extrabold">
                        ✓ Te alcanza
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-surface dark:bg-bosque border border-earth-border text-ink-muted text-xs font-bold">
                        Faltan {formatBs(missingBs)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-semibold text-ink-muted dark:text-arena/80">
                    Disponible: <strong>{formatBs(buyerFiatBs)}</strong> ·{" "}
                    <strong>{formatMotes(buyerMotes)}</strong>
                  </p>

                  {canPayWithFiat && canPayWithMotes && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setPaymentChoice("wallet");
                          setWalletCurrency("fiat");
                        }}
                        className={`px-3 py-1 rounded-xl text-xs font-extrabold cursor-pointer ${
                          walletCurrency === "fiat"
                            ? "bg-primary text-white dark:bg-brote dark:text-bosque"
                            : "bg-surface dark:bg-bosque text-ink dark:text-arena border border-earth-border"
                        }`}
                      >
                        Usar Bs ({formatBs(buyerFiatBs)})
                      </span>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setPaymentChoice("wallet");
                          setWalletCurrency("motes");
                        }}
                        className={`px-3 py-1 rounded-xl text-xs font-extrabold cursor-pointer ${
                          walletCurrency === "motes"
                            ? "bg-sol text-ink dark:bg-oro dark:text-bosque"
                            : "bg-surface dark:bg-bosque text-ink dark:text-arena border border-earth-border"
                        }`}
                      >
                        Usar MOTES ({formatMotes(buyerMotes)})
                      </span>
                    </div>
                  )}
                </div>

                {paymentChoice === "wallet" && canPayWithWallet && (
                  <CheckCircle2
                    className="w-5 h-5 text-primary dark:text-[#69D86E] shrink-0 mt-1"
                    aria-hidden="true"
                  />
                )}
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setPaymentChoice("qr")}
                className={`w-full text-left rounded-2xl p-4 border-2 transition-all flex items-start gap-3 ${
                  paymentChoice === "qr"
                    ? "bg-sol/15 dark:bg-oro/20 border-sol dark:border-brillo shadow-sm"
                    : "bg-surface dark:bg-[#14221D] border-earth-border dark:border-oro/30"
                }`}
              >
                <div className="w-10 h-10 rounded-2xl bg-sol/25 dark:bg-oro/25 text-[#8A5100] dark:text-brillo flex items-center justify-center shrink-0">
                  <QrCode className="w-5 h-5" aria-hidden="true" />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-brand text-lg text-ink dark:text-arena">
                      1 Solo QR Simple ({formatBs(totalBsToPay)})
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-sol/25 dark:bg-oro/25 text-[#8A5100] dark:text-brillo text-xs font-extrabold">
                      Monto exacto
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-ink-muted dark:text-arena/80">
                    Un único escaneo desde la app de tu banco en Bolivia · 0%
                    comisión.
                  </p>
                </div>

                {paymentChoice === "qr" && (
                  <CheckCircle2
                    className="w-5 h-5 text-[#8A5100] dark:text-brillo shrink-0 mt-1"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            <div className="rounded-2xl bg-surface-soft dark:bg-[#14221D] border-2 border-earth-border dark:border-oro/35 p-3.5 space-y-2">
              <label
                htmlFor="order-spend-pin"
                className="block text-xs font-extrabold uppercase tracking-wide text-ink dark:text-arena"
              >
                🔒 Confirma tu PIN de 4 números para autorizar el pago *
              </label>
              <div className="flex items-center rounded-2xl border-2 border-earth-border dark:border-oro/45 bg-surface dark:bg-[#0D1714] px-3.5">
                <Lock
                  className="w-5 h-5 text-primary dark:text-brillo shrink-0 mr-2"
                  aria-hidden="true"
                />
                <input
                  id="order-spend-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={spendPinInput}
                  onChange={(e) =>
                    setSpendPinInput(
                      e.target.value.replace(/\D/g, "").slice(0, 4)
                    )
                  }
                  placeholder="Ingresa tu PIN de 4 números"
                  className="flex-1 min-w-0 min-h-[48px] bg-transparent text-base font-extrabold tracking-[0.3em] text-ink dark:text-arena focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-2xl eco-alert-success px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Al completar recibirás{" "}
                <strong>+{formatMotes(cashbackPreviewMotes)}</strong> de
                Cashback Solidario (circuito cerrado).
              </span>
            </div>

            <div className="rounded-2xl bg-primary/8 dark:bg-[#173023] border border-primary/30 dark:border-brote/50 p-3 flex items-start gap-2.5">
              <ShieldCheck
                className="w-5 h-5 text-primary dark:text-[#69D86E] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs font-semibold text-ink dark:text-arena leading-relaxed">
                {COMMUNITY_COPY.protectedSeal}
              </p>
            </div>

            <button
              type="button"
              disabled={isProcessing}
              onClick={handleConfirmPayment}
              className="w-full min-h-[54px] px-5 py-3.5 rounded-2xl bg-primary hover:bg-primary-hover text-white dark:bg-gradient-to-r dark:from-oro dark:via-brillo dark:to-oro dark:text-bosque font-brand text-lg shadow-warm-card dark:shadow-gold-glow active:scale-[0.98] transition-all disabled:opacity-65"
            >
              {isProcessing
                ? processingLabel
                : paymentChoice === "wallet" && canPayWithWallet
                ? `Confirmar pedido · ${formatBs(totalBsToPay)}`
                : `📲 Pagar ${formatBs(totalBsToPay)} con 1 Solo QR`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
