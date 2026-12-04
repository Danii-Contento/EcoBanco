"use client";

import React, { useMemo, useState } from "react";
import {
  formatBs,
  formatOrderCode,
  getDeliveryStatusCopy,
  getPaymentProtectionCopy,
  normalizeDeliveryStatusKey,
} from "@/app/lib/friendlyCopy";
import { ProtectedPurchaseBar } from "@/app/components/ProtectedPurchaseBar";
import { Delivery, Order } from "@/app/types/ecobanco";

interface CaseritaOrdersTabProps {
  deliveries: Delivery[];
  orderById: Map<string, Order>;
  isLoading: boolean;
  pickupBusyId?: string | null;
  onRefresh: () => void;
  onConfirmPickup?: (deliveryId: string, pin: string) => void;
}

/**
 * Pestaña "Mis Pedidos" para caseritas: muestra pedidos ordenados por prioridad
 * e incluye validación directa de PIN cuando el vecino elige Pick-up Bs 0 en puesto.
 */
export function CaseritaOrdersTab({
  deliveries,
  orderById,
  isLoading,
  pickupBusyId = null,
  onRefresh,
  onConfirmPickup,
}: CaseritaOrdersTabProps) {
  const [pickupPins, setPickupPins] = useState<Record<string, string>>({});

  const sortedDeliveries = useMemo(() => {
    const rank = (status?: string) => {
      const key = normalizeDeliveryStatusKey(status);
      if (key === "pending") return 0;
      if (key === "in_transit") return 1;
      return 2;
    };

    return [...deliveries].sort((a, b) => {
      const diff = rank(a.delivery_status) - rank(b.delivery_status);
      if (diff !== 0) return diff;
      return Date.parse(b.created_at || "") - Date.parse(a.created_at || "");
    });
  }, [deliveries]);

  return (
    <section
      id="mis-movimientos"
      aria-label="Mis pedidos"
      className="rounded-2xl eco-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-brand text-xl sm:text-2xl eco-text">
          📦 Mis Pedidos ({sortedDeliveries.length})
        </h2>
        <button
          type="button"
          disabled={isLoading}
          onClick={onRefresh}
          className="px-4 min-h-[48px] rounded-2xl eco-btn-ghost text-sm font-extrabold disabled:opacity-60 active:scale-95 transition"
        >
          {isLoading ? "Actualizando..." : "🔄 Actualizar"}
        </button>
      </div>

      {isLoading && sortedDeliveries.length === 0 ? (
        <div className="h-36 rounded-2xl eco-inset animate-pulse" />
      ) : sortedDeliveries.length === 0 ? (
        <div className="rounded-2xl eco-inset p-7 text-center space-y-2">
          <div className="text-4xl">🧺</div>
          <p className="text-base font-bold eco-text">
            Todavía no tienes pedidos nuevos
          </p>
          <p className="text-sm eco-text-muted leading-relaxed">
            Cuando un vecino compre de tu puesto, aparecerá aquí con su código
            de retiro en el puesto o para entregar al repartidor.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedDeliveries.map((del) => {
            const order = orderById.get(del.order_id);
            const fulfillmentMode =
              del.fulfillment_mode || order?.fulfillment_mode || "pickup";
            const isPickup = fulfillmentMode === "pickup";
            const delStatus = getDeliveryStatusCopy(del.delivery_status);
            const protection = getPaymentProtectionCopy(
              order?.status,
              del.delivery_status,
              fulfillmentMode
            );
            const orderAmount = Math.round(
              Number(del.amount_motes ?? order?.amount_motes ?? 0)
            );
            const isDelivered = delStatus.key === "delivered";
            const pinValue = pickupPins[del.id] ?? "";
            const isBusy = pickupBusyId === del.id;

            return (
              <article
                key={del.id}
                className="rounded-2xl eco-inset p-4 space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold eco-text-gold">
                        {formatOrderCode(
                          del.order_id || del.contract_id || order?.contract_id
                        )}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full eco-alert-success text-xs font-extrabold uppercase">
                        {isPickup && !isDelivered
                          ? "🏬 Retiro en puesto (Bs 0)"
                          : delStatus.label}
                      </span>
                    </div>
                    <h3 className="font-brand text-lg sm:text-xl eco-text leading-snug">
                      {(del.quantity ?? 1) > 1 ? `${del.quantity}x ` : ""}
                      {del.product_name}
                    </h3>
                    <p className="text-xs sm:text-sm eco-text-muted">
                      Vecino: <strong>{del.buyer_name || "Vecino"}</strong>
                      {del.rider_name
                        ? ` · Repartidor: ${del.rider_name}`
                        : ""}
                    </p>
                    {del.special_notes && (
                      <p className="text-xs font-semibold eco-card-gold rounded-xl px-3 py-2">
                        📝 <strong>Nota del cliente:</strong>{" "}
                        {del.special_notes}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-brand text-2xl eco-text-gold block">
                      +{formatBs(orderAmount)}
                    </span>
                    <span
                      className={`text-xs font-extrabold ${
                        protection.isReleased
                          ? "eco-text-green"
                          : "eco-text-gold"
                      }`}
                    >
                      {protection.sellerLabel}
                    </span>
                  </div>
                </div>

                <ProtectedPurchaseBar
                  deliveryStatus={del.delivery_status}
                  orderStatus={order?.status}
                  amountBs={orderAmount}
                  fulfillmentMode={fulfillmentMode}
                  compact
                />

                {!isDelivered && isPickup && (
                  <div className="rounded-2xl border-2 border-primary/40 dark:border-brote/50 bg-surface dark:bg-[#10201A] p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider eco-text-green">
                        🏬 Retiro en el puesto (0 Bs) · Valida el código del vecino
                      </span>
                      {del.pickup_pin && (
                        <span className="text-[11px] font-mono text-ink-muted dark:text-arena/65">
                          Ref PIN: {del.pickup_pin}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={pinValue}
                        onChange={(e) =>
                          setPickupPins((prev) => ({
                            ...prev,
                            [del.id]: e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 4),
                          }))
                        }
                        placeholder="PIN 4 dígitos"
                        className="flex-1 min-h-[48px] px-4 rounded-xl border-2 border-earth-border dark:border-oro/40 bg-surface-soft dark:bg-bosque font-mono text-lg font-bold tracking-widest text-center text-ink dark:text-arena focus:outline-none focus:border-primary"
                      />
                      {onConfirmPickup && (
                        <button
                          type="button"
                          disabled={isBusy || pinValue.length < 4}
                          onClick={() => onConfirmPickup(del.id, pinValue)}
                          className="min-h-[48px] px-5 rounded-xl bg-primary hover:bg-primary-hover text-white dark:bg-brote dark:text-bosque font-extrabold text-sm disabled:opacity-50 active:scale-95 transition"
                        >
                          {isBusy
                            ? "Confirmando..."
                            : "Confirmar Entrega en Puesto"}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {!isDelivered && !isPickup && del.pickup_pin && (
                  <div className="rounded-2xl eco-pin-box border-2 border-oro p-4 text-center space-y-1">
                    <span className="text-xs font-extrabold uppercase tracking-wider block">
                      🔑 Código de recojo para el repartidor:
                    </span>
                    <span className="block font-mono text-4xl font-bold tracking-[0.2em] eco-pin-digits">
                      {del.pickup_pin}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
