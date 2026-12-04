import Link from "next/link";
import {
  ArrowRight,
  Bike,
  Calculator,
  Compass,
  Leaf,
  QrCode,
  Recycle,
  ShoppingBag,
  Store,
  User,
} from "lucide-react";
import { SessionResetOnHome } from "./components/SessionResetOnHome";
import { HomeThemeToggle } from "./components/HomeThemeToggle";
import { EcoBancoFlowDiagram } from "./components/EcoBancoFlowDiagram";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-50/70 via-stone-50 to-amber-50/35 px-4 py-6 text-stone-900 dark:from-emerald-950/20 dark:via-stone-950 dark:to-stone-950 dark:text-stone-100 sm:px-6 sm:py-10">
      <SessionResetOnHome />

      <div className="mx-auto max-w-5xl space-y-8">
        {/* Identidad sutil superior sin barra pesada */}
        <header className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-700 text-xl shadow-xs">
              <span aria-hidden="true">🌱</span>
            </div>
            <div className="leading-tight">
              <span className="font-brand text-xl tracking-tight text-emerald-900 dark:text-amber-300 sm:text-2xl">
                EcoBanco
              </span>
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.26em] text-stone-500 dark:text-stone-400">
                Bolivia
              </span>
            </div>
          </div>

          <HomeThemeToggle />
        </header>

        {/* Resumen principal (sin botones abajo) */}
        <section className="rounded-3xl border border-stone-200 bg-white/95 p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/95 sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                <Leaf className="h-3.5 w-3.5" />
                EcoBanco Bolivia · Comercio de Barrio y Economía Circular
              </div>
              <h1 className="text-3xl font-black tracking-tight text-stone-900 dark:text-stone-100 sm:text-4xl">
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

            <div className="grid shrink-0 grid-cols-2 gap-3 lg:w-72">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/40 dark:bg-emerald-950/30">
                <p className="text-[11px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                  Comisión por venta
                </p>
                <p className="mt-1 text-2xl font-black text-emerald-900 dark:text-emerald-100">
                  0%
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  100% para el puesto
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Retiro en el puesto
                </p>
                <p className="mt-1 text-2xl font-black text-stone-900 dark:text-stone-100">
                  0 Bs
                </p>
                <p className="text-[11px] text-stone-500">
                  Gratis y sin demoras
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Ahorro de vuelta
                </p>
                <p className="mt-1 text-2xl font-black text-amber-700 dark:text-amber-300">
                  3%
                </p>
                <p className="text-[11px] text-stone-500">
                  En puntos MOTES
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Cobro directo
                </p>
                <p className="mt-1 flex items-center gap-1 text-lg font-black text-stone-900 dark:text-stone-100">
                  <QrCode className="h-4 w-4 text-emerald-600" />
                  QR / Bs
                </p>
                <p className="text-[11px] text-stone-500">
                  Directo en Bolivianos
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Presentación visual / Diagrama de flujo */}
        <EcoBancoFlowDiagram />

        {/* CAPA 1: Plataforma digital de venta directa sin comisiones y evaluación crediticia */}
        <section
          aria-label="Capa 1: Venta directa sin comisiones y evaluación crediticia"
          className="rounded-3xl border-2 border-emerald-200 bg-emerald-50/45 p-6 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/15 sm:p-7"
        >
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <span className="inline-block rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                Capa 1 · Venta directa y evaluación crediticia
              </span>
              <h2 className="text-xl font-black text-stone-900 dark:text-stone-100 sm:text-2xl">
                Plataforma digital sin comisiones para puestos y vecinos
              </h2>
              <p className="max-w-3xl text-sm text-stone-600 dark:text-stone-400">
                Las caseritas venden directo con 0% de comisión, los vecinos
                retiran gratis en el puesto (0 Bs) y cada puesto calcula en
                minutos el valor real de su negocio para presentar al banco.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Link
              href="/marketplace"
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-stone-900 dark:text-stone-100">
                  Mercado del Barrio
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                  Explora puestos cercanos, elige retiro gratis en el puesto (0
                  Bs) o envío opcional y paga por QR Simple.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 group-hover:underline dark:text-emerald-400">
                Entrar al mercado <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              href="/panel-caserita?login=1"
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Store className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-stone-900 dark:text-stone-100">
                  Mi Puesto (Caserita)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                  Publica productos en 3 pasos, confirma entregas con código PIN
                  y cobra directo a tu QR sin perder porcentaje.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 group-hover:underline dark:text-emerald-400">
                Abrir panel de venta <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              href="/valoracion"
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Calculator className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-stone-900 dark:text-stone-100">
                  ¿Cuánto vale mi negocio hoy?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                  Calcula tu mercadería, equipos y flujo mensual para generar un
                  Resumen de Negocio imprimible listo para evaluar microcrédito.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 group-hover:underline dark:text-emerald-400">
                Calcular valoración <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </section>

        {/* CAPA 2: Economía circular y cashback con MOTES */}
        <section
          aria-label="Capa 2: Economía circular y cashback con MOTES"
          className="rounded-3xl border-2 border-amber-200 bg-amber-50/45 p-6 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/15 sm:p-7"
        >
          <div className="mb-5 space-y-1">
            <span className="inline-block rounded-full bg-amber-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
              Capa 2 · Economía circular y cashback con MOTES
            </span>
            <h2 className="text-xl font-black text-stone-900 dark:text-stone-100 sm:text-2xl">
              Puntos vecinales por compras y reciclaje (MOTES)
            </h2>
            <p className="max-w-3xl text-sm text-stone-600 dark:text-stone-400">
              Cada compra devuelve <strong>3% en MOTES</strong> y el reciclaje
              de botellas, cartón y papel suma aún más puntos. Los MOTES{" "}
              <strong>no se cambian por efectivo</strong>: circulan dentro del
              barrio para comprar en puestos aliados o rebajar envíos.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Link
              href="/impacto"
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  <Recycle className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-stone-900 dark:text-stone-100">
                  Reciclaje (Eco-Canje) e Impacto
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                  Registra entregas de plástico, cartón y papel en ferias de
                  barrio, suma MOTES y revisa los kilos reciclados del barrio.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 group-hover:underline dark:text-amber-400">
                Registrar reciclaje y ver impacto{" "}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              href="/perfil-usuario"
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  <User className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-stone-900 dark:text-stone-100">
                  Mi Libreta y Puntos MOTES
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                  Consulta tu saldo en Bolivianos y tus puntos MOTES de ahorro,
                  revisa tus pedidos y muestra tu código de retiro en puesto.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 group-hover:underline dark:text-amber-400">
                Abrir mi libreta vecinal{" "}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </section>

        {/* CAPA 3: Economía verde y entregas sin contaminación (Opcional) */}
        <section
          aria-label="Capa 3: Economía verde y entregas sin contaminación"
          className="rounded-3xl border-2 border-sky-200 bg-sky-50/45 p-6 shadow-sm dark:border-sky-900/50 dark:bg-sky-950/15 sm:p-7"
        >
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-1.5">
              <span className="inline-block rounded-full bg-sky-700 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                Capa 3 · Economía verde y entregas sin contaminación (Opcional)
              </span>
              <h2 className="text-xl font-black text-stone-900 dark:text-stone-100 sm:text-2xl">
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

            <Link
              href="/panel-rider?login=1"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-sky-700 px-5 py-3.5 text-sm font-extrabold text-white shadow-xs transition hover:bg-sky-800"
            >
              <Bike className="h-4 w-4" />
              Portal de Repartidores
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* Acceso discreto a demostración guiada */}
        <section className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 px-5 py-4 shadow-xs dark:border-stone-800 dark:bg-stone-900/90 sm:flex-row sm:items-center">
          <div className="text-xs sm:text-sm text-stone-600 dark:text-stone-400">
            <strong className="text-stone-900 dark:text-stone-100">
              ¿Quieres recorrer toda la plataforma paso a paso?
            </strong>{" "}
            Entra con un clic como Vecino, Caserita o Repartidor con datos de
            ejemplo.
          </div>
          <Link
            href="/demo"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <Compass className="h-4 w-4" />
            Probar demostración en 1 clic
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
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
