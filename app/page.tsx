import Link from "next/link";
import {
  ArrowRight,
  Bike,
  Calculator,
  Compass,
  Leaf,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  User,
} from "lucide-react";
import { SessionResetOnHome } from "./components/SessionResetOnHome";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-50/70 via-stone-50 to-amber-50/35 px-4 py-8 text-stone-900 dark:from-emerald-950/20 dark:via-stone-950 dark:to-stone-950 dark:text-stone-100 sm:px-6 sm:py-12">
      <SessionResetOnHome />

      <div className="mx-auto max-w-5xl space-y-8">
        {/* Hero */}
        <section className="rounded-3xl border border-stone-200 bg-white/95 p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/95 sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                <Leaf className="h-3.5 w-3.5" />
                EcoBanco Bolivia · Plataforma Web2 de Economía Circular
              </div>
              <h1 className="text-3xl font-black tracking-tight text-stone-900 dark:text-stone-100 sm:text-4xl">
                Comercio vecinal con{" "}
                <span className="text-emerald-700 dark:text-emerald-400">
                  0% de comisión
                </span>{" "}
                y respaldo productivo real.
              </h1>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400 sm:text-base">
                Conectamos puestos de mercado, emprendedoras de barrio y vecinos en
                Bolivia mediante cobros en Bolivianos por QR Simple, retiro en
                puesto sin costo (<strong>Pick-up Bs 0</strong>), puntos
                circulares cerrados (<strong>MOTES</strong>) y una{" "}
                <strong>Ficha Pre-Ocular Digital</strong> para valorar cada
                negocio.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <Compass className="h-4 w-4" />
                  Abrir Recorrido Demo (1 Clic)
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/valoracion"
                  className="inline-flex items-center gap-2 rounded-2xl border border-stone-300 bg-white px-4 py-3 text-sm font-bold text-stone-800 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700"
                >
                  <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ¿Cuánto vale mi negocio hoy?
                </Link>
              </div>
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
                  Retiro en puesto
                </p>
                <p className="mt-1 text-2xl font-black text-stone-900 dark:text-stone-100">
                  0 Bs
                </p>
                <p className="text-[11px] text-stone-500">
                  Pick-up predeterminado
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Cashback vecinal
                </p>
                <p className="mt-1 text-2xl font-black text-amber-700 dark:text-amber-300">
                  3%
                </p>
                <p className="text-[11px] text-stone-500">
                  En MOTES circulares
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Soporte de pago
                </p>
                <p className="mt-1 flex items-center gap-1 text-lg font-black text-stone-900 dark:text-stone-100">
                  <QrCode className="h-4 w-4 text-emerald-600" />
                  QR / Bs
                </p>
                <p className="text-[11px] text-stone-500">
                  Sin efectivo ni tokens
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3 Módulos principales */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Link
            href="/marketplace"
            className="group flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
          >
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                Mercado Vecinal
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                Explora productos de caseritas de barrio, elige retiro en puesto (
                <strong>Pick-up Bs 0</strong>) o envío por tramos, paga con QR
                Simple y acumula MOTES no convertibles a efectivo.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 group-hover:underline dark:text-emerald-400">
              Entrar al mercado <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/panel-caserita?login=1"
            className="group flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
          >
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                <Store className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                Mi Puesto y Valoración
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                Sube productos en 3 pasos, confirma códigos PIN de entrega en tu
                puesto, administra tu QR y genera tu{" "}
                <strong>Ficha Pre-Ocular Digital</strong>.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 group-hover:underline dark:text-amber-400">
              Abrir panel de caserita <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/impacto"
            className="group flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
          >
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                Eco-Canje e Impacto ASG
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                Registra botellas PET, HDPE, cartón y papel reciclados para emitir
                MOTES circulares bajo solvencia verificada y consulta los KPIs del
                piloto.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-700 group-hover:underline dark:text-teal-400">
              Ver tablero ASG y Eco-Canje <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </section>

        {/* Accesos directos de usuario y capas de arquitectura */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Capa 2 · Red de Repartidores Independientes (Opcional)
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                  Portal de Última Milla Independiente
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                  Operación autónoma y voluntaria sin vínculo ni dependencia
                  laboral. Cuando un vecino solicita envío opcional fuera del
                  puesto, el repartidor cobra el <strong>100% de la tarifa</strong>{" "}
                  por distancia (10 Bs, 13 Bs o 18 Bs) y puede comparar su ahorro
                  con electromovilidad.
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                <Bike className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/panel-rider?login=1"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-sky-700"
              >
                Ingresar como Repartidor Independiente
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/perfil-usuario"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-4 py-2 text-xs font-bold text-stone-800 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              >
                <User className="h-3.5 w-3.5" />
                Mi Cuenta Vecinal
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Arquitectura en 3 Capas Separadas
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-stone-900 dark:text-stone-100">
              Seguridad operativa y trazabilidad contable
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-stone-600 dark:text-stone-400">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Capa 1 · Comercio Vecinal:</strong> 0% comisión en
                  ventas, cobro directo en Bs y custodia con doble PIN.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                <span>
                  <strong>Capa 2 · Logística Opcional:</strong> Pick-up Bs 0 por
                  defecto; envío independiente por tramos cuando el cliente lo
                  elige.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Capa 3 · Economía Circular y Valoración:</strong> MOTES
                  100% cerrados (sin canje a efectivo) + Ficha Pre-Ocular Digital.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* Pie institucional */}
        <footer className="rounded-2xl border border-stone-200 bg-white/80 px-5 py-4 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-900/70 dark:text-stone-400">
          <strong>EcoBanco Bolivia</strong> · MVP Web2 independiente
          desarrollado por <strong>Daniel René Cabrera Rivero</strong>. Los puntos{" "}
          <strong>MOTES</strong> son unidades internas de fidelidad circular y{" "}
          <strong>no constituyen dinero electrónico ni son convertibles a efectivo</strong>.
        </footer>
      </div>
    </div>
  );
}
