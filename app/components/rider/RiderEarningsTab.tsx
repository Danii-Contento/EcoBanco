"use client";

import React, { useState } from "react";
import {
  COMMUNITY_COPY,
  formatBs,
  formatOrderCode,
} from "@/app/lib/friendlyCopy";
import { Delivery, Order, Rider } from "@/app/types/ecobanco";

interface RiderEarningsTabProps {
  rider: Rider | null;
  completedDeliveries: Delivery[];
  orderById: Map<string, Order>;
  totalEarnedBs: number;
  subsidizedCount: number;
}

/**
 * Pestaña de ganancias e historial de entregas del repartidor independiente,
 * más calculadora interactiva de ahorro por electromovilidad.
 */
export function RiderEarningsTab({
  rider,
  completedDeliveries,
  orderById,
  totalEarnedBs,
  subsidizedCount,
}: RiderEarningsTabProps) {
  const [deliveriesPerDay, setDeliveriesPerDay] = useState<number>(4);
  const [avgTariffBs, setAvgTariffBs] = useState<number>(11.5);

  const dailyGrossBs = Math.round(deliveriesPerDay * avgTariffBs);
  const monthlyGrossBs = dailyGrossBs * 26;
  const monthlyElectricCostBs = 54; // ~Bs 1,80/día carga eléctrica
  const monthlyGasolineCostBs = 540; // Referencial moto gasolina ~Bs 6,96/L
  const monthlyFuelSavingsBs = monthlyGasolineCostBs - monthlyElectricCostBs;
  const greenCreditInstallmentBs = 651;
  const monthlyNetAfterInstallmentBs = Math.max(
    0,
    monthlyGrossBs - monthlyElectricCostBs - greenCreditInstallmentBs
  );
  const breakEvenDeliveriesPerDay = Number(
    (greenCreditInstallmentBs / (26 * avgTariffBs)).toFixed(1)
  );

  return (
    <section aria-label="Mis Ganancias" className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl eco-card-gold p-5">
          <span className="text-xs font-extrabold uppercase tracking-wider eco-text-muted block">
            Ingresos Netos (100% Tarifa)
          </span>
          <div className="my-2 flex items-baseline gap-1.5">
            <span className="font-brand text-4xl eco-text-gold">
              {totalEarnedBs}
            </span>
            <span className="text-lg font-extrabold eco-text-gold">Bs</span>
          </div>
          <p className="text-xs eco-text-green font-bold">
            🛡️ {COMMUNITY_COPY.zeroCommission} · Cobras el 100% del tramo
          </p>
          <p className="text-xs eco-text-muted mt-1">
            Tramos vigentes: 10 Bs (&le;2 km) · 13 Bs (2.1–4.5 km) · 18 Bs (&le;8 km)
          </p>
        </div>

        <div className="rounded-2xl eco-card-green p-5">
          <span className="text-xs font-extrabold uppercase tracking-wider eco-text-green block">
            Actividad Independiente
          </span>
          <div className="my-2 flex items-baseline gap-1.5">
            <span className="font-brand text-4xl eco-text-green">
              {rider?.completedDeliveries ?? completedDeliveries.length}
            </span>
            <span className="text-sm font-extrabold eco-text-green uppercase">
              entregas
            </span>
          </div>
          <p className="text-xs font-bold eco-text">
            💸 100% de la tarifa directo del cliente al repartidor (sin retención)
          </p>
          <p className="text-xs eco-text-muted mt-1">
            Prestación autónoma externa · Sin exclusividad, sin vínculo laboral y
            sin vínculo con MOTES
          </p>
        </div>
      </div>

      {/* Calculadora de Electromovilidad y Crédito Verde */}
      <div className="rounded-2xl eco-card p-5 space-y-4 border border-emerald-300/40 dark:border-brote/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider eco-text-green block">
              ⚡ Electromovilidad y Capacidad de Pago (Crédito Verde)
            </span>
            <h2 className="font-brand text-xl eco-text">
              Simulador de ahorro moto eléctrica vs. gasolina
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full eco-alert-success text-xs font-extrabold">
            Punto equilibrio: ~{breakEvenDeliveriesPerDay} entregas/día
          </span>
        </div>

        <div className="rounded-xl eco-inset p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold eco-text">
            <span>Entregas independientes por día ({deliveriesPerDay}/día)</span>
            <span className="eco-text-gold font-extrabold">
              {monthlyGrossBs.toLocaleString("es-BO")} Bs/mes bruto (26 días)
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={12}
            value={deliveriesPerDay}
            onChange={(e) => setDeliveriesPerDay(Number(e.target.value))}
            className="w-full accent-emerald-600"
          />

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAvgTariffBs(10)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                avgTariffBs === 10
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "eco-btn-ghost"
              }`}
            >
              Tramo 1 (10 Bs)
            </button>
            <button
              type="button"
              onClick={() => setAvgTariffBs(11.5)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                avgTariffBs === 11.5
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "eco-btn-ghost"
              }`}
            >
              Mixto 10–13 Bs (11,5 Bs)
            </button>
            <button
              type="button"
              onClick={() => setAvgTariffBs(13)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                avgTariffBs === 13
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "eco-btn-ghost"
              }`}
            >
              Tramo 2 (13 Bs)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl eco-inset p-3">
            <span className="eco-text-muted block">Carga eléctrica/día</span>
            <strong className="text-base eco-text-green">Bs 1,80/día</strong>
            <span className="block text-[11px] eco-text-muted">
              vs. gasolina Bs 6,96/L (~Bs 18/día)
            </span>
          </div>
          <div className="rounded-xl eco-inset p-3">
            <span className="eco-text-muted block">Ahorro mensual energía</span>
            <strong className="text-base eco-text-gold">
              +{monthlyFuelSavingsBs} Bs/mes
            </strong>
            <span className="block text-[11px] eco-text-muted">
              Cubre cuota referencial Bs {greenCreditInstallmentBs}/mes
            </span>
          </div>
          <div className="rounded-xl eco-inset p-3">
            <span className="eco-text-muted block">Sobrante neto tras cuota</span>
            <strong className="text-base eco-text">
              {monthlyNetAfterInstallmentBs.toLocaleString("es-BO")} Bs/mes
            </strong>
            <span className="block text-[11px] eco-text-muted">
              Con ~2,1 entregas/día pagas tu vehículo
            </span>
          </div>
        </div>
      </div>

      {/* Historial de entregas */}
      <div className="rounded-2xl eco-card p-5 space-y-3.5">
        <h2 className="font-brand text-xl eco-text">
          Historial de Entregas ({completedDeliveries.length})
        </h2>

        {completedDeliveries.length === 0 ? (
          <p className="text-sm eco-text-muted">
            Completa tu primera entrega confirmando el código con el vecino para
            ver aquí tus ingresos en Bolivianos (Bs).
          </p>
        ) : (
          <div className="space-y-2.5">
            {completedDeliveries.map((del) => {
              const order = orderById.get(del.order_id);
              const feeBs = Math.round(Number(del.delivery_fee_motes ?? 10));
              return (
                <div
                  key={del.id}
                  className="p-4 rounded-xl eco-inset space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <span className="font-mono text-xs font-bold eco-text-gold block">
                        {formatOrderCode(
                          del.order_id || del.contract_id || order?.contract_id
                        )}{" "}
                        · ✅ Entregado
                      </span>
                      <h3 className="font-bold text-sm eco-text">
                        {(del.quantity ?? 1) > 1 ? `${del.quantity}x ` : ""}
                        {del.product_name}
                      </h3>
                      <p className="text-xs eco-text-muted">
                        {del.seller_name} → {del.buyer_name}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-brand text-xl eco-text-gold block">
                        +{formatBs(feeBs)}
                      </span>
                      <span className="text-[11px] font-bold eco-text-green">
                        100% tarifa
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
