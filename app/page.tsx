import Link from "next/link";
import {
  ArrowRight,
  Bike,
  Calculator,
  Compass,
  HeartHandshake,
  Leaf,
  QrCode,
  Recycle,
  ShoppingBag,
  Store,
  User,
} from "lucide-react";
import { SessionResetOnHome } from "./components/SessionResetOnHome";
import { EcoBancoLogo } from "./components/EcoBancoLogo";
import { EcoBancoFlowDiagram } from "./components/EcoBancoFlowDiagram";
import { HomeLayerDemoCard } from "./components/HomeLayerDemoCard";

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-50/70 via-stone-50 to-amber-50/35 px-4 py-5 text-stone-900 dark:from-emerald-950/20 dark:via-stone-950 dark:to-stone-950 dark:text-stone-100 sm:px-6 sm:py-9">
      <SessionResetOnHome />

      <div className="mx-auto max-w-5xl space-y-6 sm:space-y-8">
        {/* Encabezado sutil: Logo oficial protagonista + Acceso Demo en 1 clic */}
        <header className="flex items-center justify-between gap-3">
          <EcoBancoLogo />

          <Link
            href="/demo"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-emerald-700 px-3.5 py-2.5 text-xs sm:px-4 sm:text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-800 active:scale-95"
          >
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Demo (1 Clic)</span>
            <span className="hidden sm:inline">Probar Demo (1 Clic)</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </header>

        {/* Primer recuadro: Resumen de EcoBanco + frase "Recuperando nuestro valor en comunidad" */}
        <section className="rounded-3xl border border-stone-200 bg-white/95 p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900/95 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] sm:text-xs font-bold text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                <Leaf className="h-3.5 w-3.5 shrink-0" />
                EcoBanco Bolivia · Comercio de Barrio y Economía Circular
              </div>
              <h1 className="font-brand text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100 sm:text-4xl">
                Comercio vecinal con{" "}
                <span className="text-emerald-700 dark:text-emerald-400">
                  0% de comisión
                </span>{" "}
                y respaldo para crecer.
              </h1>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400 sm:text-base">
                Conectamos puestos de mercado, emprendedoras y vecinos en
                Bolivia con cobros directos en Bolivianos por QR Simple, retiro
                gratis en el puesto, puntos de ahorro para el barrio (
                <strong>MOTES</strong>) y un resumen claro del valor de cada
                negocio para presentar al banco.
              </p>
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:gap-3 lg:w-72">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 sm:p-3.5 dark:border-emerald-900/40 dark:bg-emerald-950/30">
                <p className="text-[10px] sm:text-[11px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                  Comisión por venta
                </p>
                <p className="mt-1 text-xl sm:text-2xl font-black text-emerald-900 dark:text-emerald-100">
                  0%
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  100% para el puesto
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3 sm:p-3.5 dark:border-stone-800 dark:bg-stone-950">
                <p className="text-[10px] sm:text-[11px] font-bold uppercase text-stone-500">
                  Retiro en el puesto
                </p>
                <p className="mt-1 text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100">
                  0 Bs
                </p>
                <p className="text-[11px] text-stone-500">
                  Gratis y sin demoras
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3 sm:p-3.5 dark:border-stone-800 dark:bg-stone-950">
                <p className="text-[10px] sm:text-[11px] font-bold uppercase text-stone-500">
                  Ahorro de vuelta
                </p>
                <p className="mt-1 text-xl sm:text-2xl font-black text-amber-700 dark:text-amber-300">
                  3%
                </p>
                <p className="text-[11px] text-stone-500">
                  En puntos MOTES
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3 sm:p-3.5 dark:border-stone-800 dark:bg-stone-950">
                <p className="text-[10px] sm:text-[11px] font-bold uppercase text-stone-500">
                  Cobro directo
                </p>
                <p className="mt-1 flex items-center gap-1 text-base sm:text-lg font-black text-stone-900 dark:text-stone-100">
                  <QrCode className="h-4 w-4 text-emerald-600 shrink-0" />
                  QR / Bs
                </p>
                <p className="text-[11px] text-stone-500">
                  Directo en Bolivianos
                </p>
              </div>
            </div>
          </div>

          {/* Frase identitaria al pie del primer recuadro */}
          <div className="mt-6 flex items-center justify-center gap-2 border-t border-emerald-200/70 pt-4 text-center dark:border-emerald-900/40 sm:justify-start">
            <HeartHandshake
              className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <p className="text-sm sm:text-base font-extrabold tracking-tight text-emerald-900 dark:text-amber-300">
              &ldquo;Recuperando nuestro valor en comunidad&rdquo;
            </p>
          </div>
        </section>

        {/* Presentación visual / Diagrama de flujo */}
        <EcoBancoFlowDiagram />

        {/* CAPA 1: Plataforma digital de venta directa sin comisiones y evaluación crediticia */}
        <section
          aria-label="Capa 1: Venta directa sin comisiones y evaluación crediticia"
          className="rounded-3xl border-2 border-emerald-200 bg-emerald-50/45 p-4 sm:p-7 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/15"
        >
          <div className="mb-5 space-y-1.5">
            <span className="inline-block rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
              Capa 1 · Venta directa y evaluación crediticia
            </span>
            <h2 className="font-brand text-xl font-extrabold text-stone-900 dark:text-stone-100 sm:text-2xl">
              Plataforma digital sin comisiones para puestos y vecinos
            </h2>
            <p className="max-w-3xl text-sm text-stone-600 dark:text-stone-400">
              Las caseritas venden directo con 0% de comisión, los vecinos
              retiran gratis en el puesto (0 Bs) y cada puesto calcula en
              minutos el valor real de su negocio para presentar al banco. Pulsa
              cualquier tarjeta para ver un ejemplo funcional en vivo.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-3">
            <HomeLayerDemoCard
              href="/marketplace"
              demoRole="buyer"
              accent="emerald"
              icon={<ShoppingBag className="h-5 w-5" />}
              title="Mercado del Barrio"
              description="Explora puestos cercanos con precios reales, retiro gratis en el puesto (0 Bs) y pago por QR Simple."
              ctaLabel="Ver ejemplo funcional"
            />

            <HomeLayerDemoCard
              href="/panel-caserita"
              demoRole="merchant"
              accent="emerald"
              icon={<Store className="h-5 w-5" />}
              title="Mi Puesto (Caserita)"
              description="Mira cómo una emprendedora administra productos, confirma pedidos con PIN y revisa sus ventas sin comisiones."
              ctaLabel="Ver ejemplo funcional"
            />

            <HomeLayerDemoCard
              href="/valoracion"
              accent="emerald"
              icon={<Calculator className="h-5 w-5" />}
              title="¿Cuánto vale mi negocio hoy?"
              description="Prueba la calculadora que convierte mercadería, equipos y flujo mensual en un Resumen de Negocio para crédito."
              ctaLabel="Abrir calculadora en vivo"
            />
          </div>
        </section>

        {/* CAPA 2: Economía circular y cashback con MOTES */}
        <section
          aria-label="Capa 2: Economía circular y cashback con MOTES"
          className="rounded-3xl border-2 border-amber-200 bg-amber-50/45 p-4 sm:p-7 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/15"
        >
          <div className="mb-5 space-y-1.5">
            <span className="inline-block rounded-full bg-amber-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
              Capa 2 · Economía circular y cashback con MOTES
            </span>
            <h2 className="font-brand text-xl font-extrabold text-stone-900 dark:text-stone-100 sm:text-2xl">
              Puntos vecinales por compras y reciclaje (MOTES)
            </h2>
            <p className="max-w-3xl text-sm text-stone-600 dark:text-stone-400">
              Cada compra devuelve <strong>3% en MOTES</strong> y el reciclaje
              de botellas, cartón y papel suma aún más puntos. Los MOTES{" "}
              <strong>no se cambian por efectivo</strong>: circulan dentro del
              barrio para comprar en puestos aliados o rebajar envíos.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2">
            <HomeLayerDemoCard
              href="/impacto"
              accent="amber"
              icon={<Recycle className="h-5 w-5" />}
              title="Reciclaje (Eco-Canje) e Impacto"
              description="Registra entregas de plástico, cartón y papel en ferias de barrio, suma MOTES y revisa los kilos reciclados en vivo."
              ctaLabel="Ver simulador de reciclaje"
            />

            <HomeLayerDemoCard
              href="/perfil-usuario"
              demoRole="buyer"
              accent="amber"
              icon={<User className="h-5 w-5" />}
              title="Mi Libreta y Puntos MOTES"
              description="Revisa un ejemplo real de cuenta vecinal con saldo en Bolivianos, puntos MOTES de ahorro y códigos de retiro."
              ctaLabel="Ver ejemplo funcional"
            />
          </div>
        </section>

        {/* CAPA 3: Economía verde y entregas sin contaminación (Opcional) */}
        <section
          aria-label="Capa 3: Economía verde y entregas sin contaminación"
          className="rounded-3xl border-2 border-sky-200 bg-sky-50/45 p-4 sm:p-7 shadow-sm dark:border-sky-900/50 dark:bg-sky-950/15"
        >
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-1.5">
              <span className="inline-block rounded-full bg-sky-700 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                Capa 3 · Economía verde y entregas sin contaminación (Opcional)
              </span>
              <h2 className="font-brand text-xl font-extrabold text-stone-900 dark:text-stone-100 sm:text-2xl">
                Red de repartidores ecológicos independientes
              </h2>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                Cuando el vecino prefiere recibir su pedido a domicilio en lugar
                de retirar gratis en el puesto, repartidores independientes en
                bicicleta o moto eléctrica cubren la ruta sin relación laboral.
                Cobran el <strong>100% del envío</strong> según distancia (10, 13
                o 18 Bs) y generan historial de ingresos para optar a crédito
                verde.
              </p>
            </div>

            <HomeLayerDemoCard
              href="/panel-rider"
              demoRole="rider"
              accent="sky"
              variant="button"
              icon={<Bike className="h-4 w-4 shrink-0" />}
              title="Portal de Repartidores"
              ctaLabel="Ver ejemplo de Repartidor"
            />
          </div>
        </section>

        {/* Pie institucional limpio */}
        <footer className="rounded-2xl border border-stone-200 bg-white/80 px-5 py-4 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-900/70 dark:text-stone-400">
          <strong>EcoBanco Bolivia</strong> · Iniciativa independiente
          desarrollada por <strong>Daniel René Cabrera Rivero</strong>. Los
          puntos <strong>MOTES</strong> son un programa de ahorro y fidelidad
          barrial y <strong>no son convertibles a dinero en efectivo</strong>.
        </footer>
      </div>
    </div>
  );
}
