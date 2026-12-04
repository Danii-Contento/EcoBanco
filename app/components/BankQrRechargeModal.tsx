"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CheckCircle2, Download, QrCode, ShieldCheck, X } from "lucide-react";
import {
  COMMUNITY_COPY,
  formatBs,
  sanitizeUserError,
  translateBackendMessage,
} from "@/app/lib/friendlyCopy";
import { User } from "@/app/types/ecobanco";

export type QrPurpose =
  | "fiat_topup"
  | "merchant_impulso"
  | "merchant_aliado_pro";

export interface QrCreditedEvent {
  qrReference: string;
  creditedBs: number;
  message: string;
  buyer?: User;
  merchant?: User | null;
}

interface BankQrRechargeModalProps {
  open: boolean;
  role: "buyer" | "merchant";
  purpose: QrPurpose;
  amountBs?: number;
  subtitle?: string;
  onClose: () => void;
  onQrCredited?: (event: QrCreditedEvent) => void;
  onQrError?: (message: string) => void;
}

function createQrOrderRef(): string {
  return `ECO${Date.now().toString(36).toUpperCase()}${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

export function BankQrRechargeModal({
  open,
  role,
  purpose,
  amountBs = 1,
  subtitle = "Escanea este QR desde la app de tu banco. El dinero va directo a la cuenta de la caserita; EcoBanco no retiene ni custodia fondos.",
  onClose,
  onQrCredited,
  onQrError,
}: BankQrRechargeModalProps) {
  const [selectedAmountBs, setSelectedAmountBs] = useState<number>(
    Math.max(1, Math.round(amountBs))
  );
  const [orderRef, setOrderRef] = useState<string>(() => createQrOrderRef());
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setQrDataUrl("");
      setIsSubmitting(false);
      setSubmitError(null);
      return;
    }
    setSelectedAmountBs(Math.max(1, Math.round(amountBs)));
    setOrderRef(createQrOrderRef());
    setSubmitError(null);
  }, [open, amountBs]);

  useEffect(() => {
    if (!open) return;
    const validBs =
      Number.isFinite(selectedAmountBs) && selectedAmountBs >= 1
        ? Math.min(1500, Math.round(selectedAmountBs))
        : 1;
    let cancelled = false;

    const payload = `ECOBANCO-BO|QR-DIRECTO|REF:${orderRef}|MONTO:${validBs}BS|COMISION:0BS`;
    void QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: "#132A1E", light: "#FFFFFF" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [open, orderRef, selectedAmountBs]);

  if (!open) return null;

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `ecobanco-qr-${Math.max(1, Math.round(selectedAmountBs))}bs.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmQrPayment = async () => {
    const roundedBs = Math.round(Number(selectedAmountBs));
    if (!Number.isFinite(roundedBs) || roundedBs < 1 || roundedBs > 1500) {
      setSubmitError("Ingresa un monto válido entre 1 Bs y 1500 Bs.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "web2_qr_topup",
          role,
          purpose,
          amountBs: roundedBs,
          orderRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const cleanErr = sanitizeUserError(data.error);
        setSubmitError(cleanErr);
        onQrError?.(cleanErr);
        return;
      }

      onQrCredited?.({
        qrReference: String(data.qrReference || orderRef),
        creditedBs: Number(data.creditedBs ?? roundedBs),
        message:
          translateBackendMessage(data.message) ||
          `¡Transferencia directa de ${roundedBs} Bs confirmada!`,
        buyer: data.buyer,
        merchant: data.merchant,
      });
    } catch (err) {
      const cleanErr = sanitizeUserError(err);
      setSubmitError(cleanErr);
      onQrError?.(cleanErr);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pago Directo con QR Simple al Puesto"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="max-w-md w-full rounded-3xl eco-card-gold p-5 sm:p-6 space-y-4 shadow-gold-glow max-h-[92vh] overflow-y-auto relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar QR Simple"
          className="absolute top-4 right-4 w-10 h-10 rounded-full eco-btn-ghost flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1.5 pr-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full eco-alert-success text-xs font-extrabold">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>QR Simple Directo · {COMMUNITY_COPY.zeroCommission} · Sin Retención</span>
          </div>
          <h3 className="font-brand text-2xl eco-text">
            Pagar {formatBs(selectedAmountBs)} directo al puesto
          </h3>
          <p className="text-xs sm:text-sm eco-text-muted leading-relaxed">
            {subtitle}
          </p>
        </div>

        {/* Código QR Simple generado localmente */}
        <div className="rounded-2xl bg-white p-4 text-center space-y-2 border-2 border-oro/40">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Código QR Simple por ${selectedAmountBs} Bs`}
              className="w-48 h-48 mx-auto rounded-xl"
            />
          ) : (
            <div className="w-48 h-48 mx-auto rounded-xl bg-surface-soft flex items-center justify-center">
              <QrCode className="w-12 h-12 text-ink-muted animate-pulse" />
            </div>
          )}
          <div className="text-xs font-mono font-bold text-[#14201C]">
            Glosa: {orderRef} · Monto: {formatBs(selectedAmountBs)}
          </div>
        </div>

        {submitError && (
          <div
            role="alert"
            className="p-3 rounded-xl eco-alert-error text-xs sm:text-sm font-bold text-center"
          >
            ⚠️ {submitError}
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleConfirmQrPayment()}
            className="w-full min-h-[54px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-oro via-brillo to-oro text-bosque font-brand text-lg shadow-gold-glow active:scale-[0.98] transition disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {isSubmitting
                ? "Verificando transferencia QR..."
                : `Confirmar pago directo (${formatBs(selectedAmountBs)})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadQr}
            disabled={!qrDataUrl}
            className="w-full min-h-[46px] py-2.5 px-4 rounded-2xl eco-btn-ghost text-sm font-extrabold inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Descargar QR para mi Banco</span>
          </button>
        </div>

        <p className="text-[11px] text-center eco-text-muted leading-snug">
          Transferencia directa de banco a banco vía QR Simple Bolivia. EcoBanco
          nunca retiene ni custodia dinero.
        </p>
      </div>
    </div>
  );
}
