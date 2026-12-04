"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, Calculator, Leaf, RefreshCw } from "lucide-react";
import {
  COMMUNITY_COPY,
  formatBs,
  formatMotes,
} from "@/app/lib/friendlyCopy";
import { QrCreditedEvent, QrPurpose } from "@/app/components/BankQrRechargeModal";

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
  movementsHref = "#mis-movimientos",
  movementsCount,
  compact = false,
  onViewMovements,
}: CommunityLedgerCardProps) {
  const showCirculationAlert =
    role !== "rider" && Number(balanceMotes) > 0 && Number(moteCyclesIdle) >= 2;

  return (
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
          0% comisión · Sin retención
        </span>
      </div>

      {/* Registro directo en Bs (sin custodia) y Puntos MOTES del barrio */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl eco-inset p-3.5 space-y-1">
          <span className="block text-[11px] font-extrabold uppercase tracking-wider eco-text-muted">
            {role === "merchant"
              ? "Ventas Cobradas Directo (Bs)"
              : "Pagos Directos Registrados (Bs)"}
          </span>
          <span className="block font-brand text-2xl sm:text-3xl eco-text-gold">
            {formatBs(balanceBs)}
          </span>
          <span className="block text-[11px] font-semibold eco-text-muted">
            {role === "merchant"
              ? "Va directo a tu cuenta bancaria vía QR Simple · EcoBanco no retiene dinero"
              : "Pagado directo al puesto vía QR bancario · EcoBanco no guarda tu dinero"}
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
            Solo en puestos del barrio · No convertible a efectivo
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
              Recuerda usar tus puntos en el barrio
            </strong>
            <span className="eco-text">
              Tienes {formatMotes(balanceMotes)} disponibles para canjear en
              productos de los puestos participantes.
            </span>
          </div>
        </div>
      )}

      <p className="text-xs font-semibold eco-text-muted text-center">
        {COMMUNITY_COPY.moteClosedLoopRule}
      </p>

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

        {role === "merchant" ? (
          <Link
            href="/valoracion"
            className="w-full min-h-[46px] py-2.5 px-4 rounded-xl eco-alert-success text-sm font-extrabold transition flex items-center justify-center gap-1.5"
          >
            <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Valorar mi negocio</span>
          </Link>
        ) : (
          <Link
            href="/impacto"
            className="w-full min-h-[46px] py-2.5 px-4 rounded-xl eco-alert-success text-sm font-extrabold transition flex items-center justify-center gap-1.5"
          >
            <Leaf className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Ganar MOTES reciclando</span>
          </Link>
        )}
      </div>
    </section>
  );
}
