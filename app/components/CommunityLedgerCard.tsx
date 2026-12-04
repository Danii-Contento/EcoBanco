"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, Leaf, QrCode, RefreshCw } from "lucide-react";
import {
  COMMUNITY_COPY,
  formatBs,
  formatMotes,
  sanitizeUserError,
  translateBackendMessage,
} from "@/app/lib/friendlyCopy";
import {
  BankQrRechargeModal,
  QrCreditedEvent,
  QrPurpose,
} from "@/app/components/BankQrRechargeModal";

interface CommunityLedgerCardProps {
  role: "buyer" | "merchant" | "rider";
  balanceBs?: number;
  balanceMotes?: number;
  moteCyclesIdle?: number;
  rechargeAmountBs?: number;
  rechargePurpose?: QrPurpose;
  rechargeSubtitle?: string;
  movementsHref?: string;
  movementsCount?: number;
  compact?: boolean;
  onOpenRecharge?: () => void;
  onViewMovements?: () => void;
  onQrCredited?: (event: QrCreditedEvent) => void;
}

export function CommunityLedgerCard({
  role,
  balanceBs = 0,
  balanceMotes = 0,
  moteCyclesIdle = 0,
  rechargeAmountBs = 50,
  rechargePurpose = "fiat_topup",
  rechargeSubtitle,
  movementsHref = "#mis-movimientos",
  movementsCount,
  compact = false,
  onOpenRecharge,
  onViewMovements,
  onQrCredited,
}: CommunityLedgerCardProps) {
  const [isRechargeModalOpen, setIsRechargeModalOpen] =
    useState<boolean>(false);
  const [localFeedback, setLocalFeedback] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleRechargeClick = () => {
    setLocalFeedback(null);
    setLocalError(null);
    if (onOpenRecharge) {
      onOpenRecharge();
      return;
    }
    setIsRechargeModalOpen(true);
  };

  const modalRole: "buyer" | "merchant" =
    role === "merchant" ? "merchant" : "buyer";
  const showCirculationAlert =
    Number(balanceMotes) > 0 && Number(moteCyclesIdle) >= 2;

  return (
    <>
      <section
        aria-label={COMMUNITY_COPY.walletTitle}
        className={`rounded-2xl eco-card-gold ${
          compact ? "p-4 space-y-3.5" : "p-5 space-y-4"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xl" aria-hidden="true">
              📒
            </span>
            <h2 className="font-brand text-xl sm:text-2xl eco-text leading-none">
              {COMMUNITY_COPY.walletTitle}
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full eco-alert-success text-xs font-extrabold">
            {COMMUNITY_COPY.zeroCommission}
          </span>
        </div>

        {/* Saldo Operativo en Bs y Puntos de Impacto MOTES claramente diferenciados */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl eco-inset p-3.5 space-y-1">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider eco-text-muted">
              {COMMUNITY_COPY.balanceBsLabel}
            </span>
            <span className="block font-brand text-2xl sm:text-3xl eco-text-gold">
              {formatBs(balanceBs)}
            </span>
            <span className="block text-[11px] font-semibold eco-text-muted">
              Dinero operativo 100% en Bolivianos (QR Simple)
            </span>
          </div>

          <div className="rounded-xl eco-inset p-3.5 space-y-1">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider eco-text-muted">
              {COMMUNITY_COPY.balanceMotesLabel}
            </span>
            <span className="block font-brand text-2xl sm:text-3xl eco-text-green">
              {formatMotes(balanceMotes)}
            </span>
            <span className="block text-[11px] font-bold eco-text-green">
              Circuito cerrado · No convertible a efectivo
            </span>
          </div>
        </div>

        {showCirculationAlert && (
          <div className="rounded-xl bg-sol/20 dark:bg-oro/15 border border-sol/50 dark:border-oro/40 p-3 flex items-start gap-2.5 text-xs">
            <AlertCircle
              className="w-4 h-4 text-[#8A5100] dark:text-brillo shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <strong className="block eco-text-gold">
                Alerta Anti-Acaparamiento (Regla comunitaria &gt;3 ciclos)
              </strong>
              <span className="eco-text">
                Tienes {formatMotes(balanceMotes)} listos para circular. Úsalos
                en puestos del barrio o para co-pagar hasta 5 Bs en envíos
                independientes.
              </span>
            </div>
          </div>
        )}

        <p className="text-xs font-semibold eco-text-muted text-center">
          {COMMUNITY_COPY.moteClosedLoopRule}
        </p>

        <div className="space-y-2.5">
          {role !== "rider" && (
            <button
              type="button"
              onClick={handleRechargeClick}
              className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-oro via-brillo to-oro text-bosque font-brand text-lg sm:text-xl shadow-gold-glow border-2 border-[#fff3cc]/70 active:scale-[0.98] transition inline-flex items-center justify-center gap-2"
            >
              <QrCode className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{COMMUNITY_COPY.rechargeCta}</span>
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {onViewMovements ? (
              <button
                type="button"
                onClick={onViewMovements}
                className="w-full min-h-[46px] py-2.5 px-4 rounded-xl eco-btn-ghost text-sm font-extrabold transition flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{COMMUNITY_COPY.movementsCta}</span>
                {typeof movementsCount === "number" && (
                  <span className="px-2 py-0.5 rounded-full bg-oro/20 eco-text-gold text-xs font-extrabold">
                    {movementsCount}
                  </span>
                )}
              </button>
            ) : (
              <Link
                href={movementsHref}
                className="w-full min-h-[46px] py-2.5 px-4 rounded-xl eco-btn-ghost text-sm font-extrabold transition flex items-center justify-center gap-2"
              >
                <span>📋 {COMMUNITY_COPY.movementsCta}</span>
                {typeof movementsCount === "number" && (
                  <span className="px-2 py-0.5 rounded-full bg-oro/20 eco-text-gold text-xs font-extrabold">
                    {movementsCount}
                  </span>
                )}
              </Link>
            )}

            <Link
              href="/impacto"
              className="w-full min-h-[46px] py-2.5 px-4 rounded-xl eco-alert-success text-sm font-extrabold transition flex items-center justify-center gap-1.5"
            >
              <Leaf className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ganar MOTES en Eco-Canje</span>
            </Link>
          </div>
        </div>

        {localFeedback && (
          <p className="text-xs font-bold eco-text-green text-center">
            ✨ {localFeedback}
          </p>
        )}
        {localError && (
          <p className="text-xs font-bold text-red-600 dark:text-red-200 text-center">
            ⚠️ {localError}
          </p>
        )}
      </section>

      {!onOpenRecharge && role !== "rider" && (
        <BankQrRechargeModal
          open={isRechargeModalOpen}
          role={modalRole}
          purpose={rechargePurpose}
          amountBs={rechargeAmountBs}
          subtitle={
            rechargeSubtitle ||
            "Escanea o descarga este QR Simple en Bolivianos (Bs). 0% comisión y acreditación directa en tu libreta de EcoBanco."
          }
          onQrCredited={(event) => {
            setIsRechargeModalOpen(false);
            setLocalError(null);
            if (onQrCredited) {
              onQrCredited(event);
            } else {
              setLocalFeedback(
                translateBackendMessage(event.message) ||
                  `¡Listo! Sumamos ${formatBs(
                    event.creditedBs
                  )} a tu libreta comunitaria.`
              );
            }
          }}
          onQrError={(errMsg) => {
            setLocalError(sanitizeUserError(errMsg));
          }}
          onClose={() => setIsRechargeModalOpen(false)}
        />
      )}
    </>
  );
}
