import React from "react";
import {
  ArrowDown,
  ArrowRight,
  Bike,
  Calculator,
  Landmark,
  Leaf,
  QrCode,
  Recycle,
  ShoppingBag,
  Store,
  TrendingUp,
} from "lucide-react";

export function EcoBancoFlowDiagram() {
  return (
    <section
      aria-label="¿Cómo funciona EcoBanco?"
      className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8"
    >
      <div className="mb-6 max-w-3xl space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-700 dark:bg-stone-800 dark:text-stone-300">
          ¿Cómo funciona EcoBanco?
        </span>
        <h2 className="font-brand text-xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100 sm:text-2xl">
          Cómo conectamos a los 3 actores del barrio con el Banco
        </h2>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Cada participante cumple un rol simple en sus 3 etapas, transformando
          las ventas diarias y el reciclaje en respaldo financiero real.
        </p>
      </div>

      {/* Flujo horizontal en escritorio (3 columnas + flechas) y vertical en móvil */}
      <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-4">
        {/* COLUMNA 1: LOS 3 ACTORES DEL BARRIO */}
        <div className="flex-1 space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-800 dark:bg-stone-950/60">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            1. Los 3 Actores del Barrio
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-white p-3 dark:border-emerald-900/40 dark:bg-stone-900">
            <Store className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div className="text-xs">
              <p className="font-extrabold text-stone-900 dark:text-stone-100">
                Caserita / Emprendedora
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                Publica productos, cobra directo por QR sin comisiones y ordena
                sus ingresos.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-white p-3 dark:border-amber-900/40 dark:bg-stone-900">
            <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="text-xs">
              <p className="font-extrabold text-stone-900 dark:text-stone-100">
                Vecino Comprador
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                Compra en su barrio, retira gratis en el puesto, recicla y gana
                puntos MOTES.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/80 bg-white p-3 dark:border-sky-900/40 dark:bg-stone-900">
            <Bike className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div className="text-xs">
              <p className="font-extrabold text-stone-900 dark:text-stone-100">
                Repartidor Ecológico (Opcional)
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                Trabaja independiente en bici o moto eléctrica y cobra el 100%
                del envío.
              </p>
            </div>
          </div>
        </div>

        {/* Conector 1 -> 2 */}
        <div className="flex items-center justify-center py-1 text-emerald-600 dark:text-emerald-400">
          <ArrowRight className="hidden h-6 w-6 lg:block" aria-hidden="true" />
          <ArrowDown className="h-5 w-5 lg:hidden" aria-hidden="true" />
        </div>

        {/* COLUMNA 2: ECOBANCO EN 3 CAPAS ORDENADAS */}
        <div className="flex-1 space-y-2.5 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            2. Las 3 Capas de EcoBanco
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300/70 bg-white p-3 dark:border-emerald-800/50 dark:bg-stone-900">
            <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div className="text-xs">
              <p className="font-extrabold text-emerald-900 dark:text-emerald-200">
                Capa 1 · Venta directa y evaluación crediticia
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                0% comisión, retiro gratis en puesto y cálculo del valor real
                del negocio.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-white p-3 dark:border-amber-800/50 dark:bg-stone-900">
            <Recycle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="text-xs">
              <p className="font-extrabold text-amber-900 dark:text-amber-200">
                Capa 2 · Economía circular y cashback con MOTES
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                3% de devolución en compras y canje por reciclaje que vuelve a
                los puestos.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-sky-300/70 bg-white p-3 dark:border-sky-800/50 dark:bg-stone-900">
            <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div className="text-xs">
              <p className="font-extrabold text-sky-900 dark:text-sky-200">
                Capa 3 · Economía verde y entregas limpias
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                Envíos cero emisiones opcionales por distancia (10 / 13 / 18
                Bs).
              </p>
            </div>
          </div>
        </div>

        {/* Conector 2 -> 3 */}
        <div className="flex items-center justify-center py-1 text-emerald-600 dark:text-emerald-400">
          <ArrowRight className="hidden h-6 w-6 lg:block" aria-hidden="true" />
          <ArrowDown className="h-5 w-5 lg:hidden" aria-hidden="true" />
        </div>

        {/* COLUMNA 3: VÍNCULO CON EL BANCO */}
        <div className="flex-1 space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-800 dark:bg-stone-950/60">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            3. Vínculo con el Banco
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
            <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div className="text-xs">
              <p className="font-extrabold text-stone-900 dark:text-stone-100">
                Pagos digitales bancarizados
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                Cobros por QR Simple directo a cuenta bancaria, con historial
                verificable.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
            <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="text-xs">
              <p className="font-extrabold text-stone-900 dark:text-stone-100">
                Respaldo para microcrédito
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                Resumen ordenado de inventario, equipos y flujo mensual listo
                para evaluar crédito.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
            <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div className="text-xs">
              <p className="font-extrabold text-stone-900 dark:text-stone-100">
                Crédito verde e impacto ambiental
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                Capacidad de pago para motos eléctricas y kilos reciclados
                medibles.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
