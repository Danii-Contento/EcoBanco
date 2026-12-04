"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Calculator,
  CheckCircle2,
  Leaf,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";

type DemoRole = "buyer" | "merchant" | "rider";

const MATURITY_COLUMNS = [
  {
    badge: "Operativo Hoy",
    badgeClass:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
    items: [
      "Capa 1: Venta directa en puestos con 0% de comisión y cobro QR Simple.",
      "Retiro gratis en el puesto (0 Bs) + cálculo automático del Resumen de Negocio para microcrédito.",
      "Capa 2: Ahorro vecinal (3% de cashback) y reciclaje Eco-Canje con puntos MOTES.",
      "Capa 3: Envíos ecológicos opcionales en bicicleta o moto eléctrica (10 / 13 / 18 Bs).",
    ],
  },
  {
    badge: "Módulos Piloto 90 días",
    badgeClass:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
    items: [
      "Cohorte piloto de puestos liderados por mujeres en Villa Exaltación y Ciudad Satélite.",
      "Ferias mensuales de Eco-Canje con acopio medible de PET, HDPE y cartón.",
      "Validación en campo del ahorro de tiempo en evaluación crediticia con Resúmenes de Negocio.",
      "Uso 100% gratuito, 0% de comisión y sin suscripciones para puestos del barrio.",
    ],
  },
  {
    badge: "Visión de Expansión",
    badgeClass:
      "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300",
    items: [
      "Escalamiento inter-mercados en El Alto, La Paz y eje troncal.",
      "Alianzas con recicladoras certificadas e incentivos de electromovilidad verde.",
      "Integración de conciliación QR automatizada vía API con entidades adheridas.",
    ],
  },
] as const;

export default function DemoHubPage() {
  const router = useRouter();
  const [busyRole, setBusyRole] = useState<DemoRole | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [monthlySalesBs, setMonthlySalesBs] = useState<number>(10000);

  const traditionalAppCommissionBs = Math.round(monthlySalesBs * 0.28);
  const ecobancoKeptMonthlyBs = monthlySalesBs;
  const annualSavingsBs = traditionalAppCommissionBs * 12;

  const handleLaunchRole = async (role: DemoRole, destination: string) => {
    try {
      setBusyRole(role);
      setDemoError(null);
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setDemoError(data.error || "No se pudo iniciar la sesión demo.");
        return;
      }
      router.push(destination);
    } catch {
      setDemoError("No se pudo conectar con /api/demo.");
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden eco-page font-sans px-4 py-6 sm:px-6 sm:py-8">
      <main className="mx-auto max-w-5xl space-y-6">
        {/* Barra superior */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-extrabold text-stone-800 shadow-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          >
            <ArrowLeft className="h-4 w-4" />
            Inicio
          </Link>
          <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            EcoBanco Bolivia · Recorrido Guiado en 1 Clic
          </span>
        </div>

        {/* Intro */}
        <header className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            MVP Independiente · Daniel René Cabrera Rivero
          </span>
          <h1 className="font-brand mt-2 text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100 sm:text-3xl">
            Prueba EcoBanco en 1 clic por cada actor del ecosistema
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm text-stone-600 dark:text-stone-400">
            Inicia sesión instantánea como Vecino, Caserita o Repartidor
            Ecológico, o prueba el Resumen de mi Negocio y el Tablero de
            Reciclaje directamente en línea.
          </p>
          {demoError && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {demoError}
            </div>
          )}
        </header>

        {/* Tarjetas 1-clic por rol */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                1. Vecino Comprador
              </h2>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                Compra en el Mercado del Barrio con retiro gratis en puesto (0
                Bs) o envío opcional en bici o moto, y acumula 3% de ahorro en
                puntos MOTES.
              </p>
              <p className="mt-2 font-mono text-[11px] font-bold text-stone-500">
                Credenciales demo: 70000001 · PIN 1234
              </p>
            </div>
            <button
              type="button"
              disabled={busyRole !== null}
              onClick={() => void handleLaunchRole("buyer", "/marketplace?demo=1")}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              {busyRole === "buyer"
                ? "Cargando sesión demo..."
                : "Entrar al Mercado como Vecino"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                <Store className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                2. Caserita / Puesto
              </h2>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                Administra productos con 0% comisión, valida retiros en el
                puesto con código PIN y calcula tu Resumen de Negocio para
                crédito.
              </p>
              <p className="mt-2 font-mono text-[11px] font-bold text-stone-500">
                Credenciales demo: 70000002 · PIN 1234
              </p>
            </div>
            <button
              type="button"
              disabled={busyRole !== null}
              onClick={() =>
                void handleLaunchRole("merchant", "/panel-caserita?demo=1")
              }
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-amber-700 disabled:opacity-50"
            >
              {busyRole === "merchant"
                ? "Cargando puesto demo..."
                : "Entrar como Caserita Demo"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                <Bike className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                3. Repartidor Ecológico
              </h2>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                Capa 3 (opcional y sin vínculo laboral): acepta entregas en bici
                o moto eléctrica cobrando el 100% del envío directo al cliente
                (10/13/18 Bs).
              </p>
              <p className="mt-2 font-mono text-[11px] font-bold text-stone-500">
                Credenciales demo: 70000003 · PIN 1234
              </p>
            </div>
            <button
              type="button"
              disabled={busyRole !== null}
              onClick={() => void handleLaunchRole("rider", "/panel-rider?demo=1")}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50"
            >
              {busyRole === "rider"
                ? "Cargando portal..."
                : "Entrar como Repartidor Demo"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Accesos directos a Valoración e Impacto */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/valoracion"
            className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-emerald-400 dark:border-stone-800 dark:bg-stone-900"
          >
            <div className="flex items-center gap-3">
              <Calculator className="h-6 w-6 text-emerald-600" />
              <div>
                <p className="text-sm font-extrabold text-stone-900 dark:text-stone-100">
                  Módulo: ¿Cuánto vale mi negocio hoy?
                </p>
                <p className="text-xs text-stone-500">
                  3 perfiles de El Alto + Resumen de Negocio imprimible
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-emerald-600" />
          </Link>

          <Link
            href="/impacto"
            className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-teal-400 dark:border-stone-800 dark:bg-stone-900"
          >
            <div className="flex items-center gap-3">
              <Leaf className="h-6 w-6 text-teal-600" />
              <div>
                <p className="text-sm font-extrabold text-stone-900 dark:text-stone-100">
                  Módulo: Eco-Canje y Tablero de Impacto
                </p>
                <p className="text-xs text-stone-500">
                  Reciclaje de botellas y cartón + control de puntos MOTES
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-teal-600" />
          </Link>
        </section>

        {/* Simulador interactivo de ahorro */}
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Simulador Económico para Emprendedoras
              </p>
              <h2 className="text-lg font-extrabold text-stone-900 dark:text-stone-100">
                Ahorro frente a apps tradicionales con 25%–30% de comisión
              </h2>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              Ventas mensuales: {monthlySalesBs.toLocaleString("es-BO")} Bs
            </span>
          </div>

          <input
            type="range"
            min={1000}
            max={30000}
            step={500}
            value={monthlySalesBs}
            onChange={(e) => setMonthlySalesBs(Number(e.target.value))}
            className="w-full accent-emerald-600"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/25">
              <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                EcoBanco (0% comisión · Retiro gratis 0 Bs / Envío opcional)
              </p>
              <p className="mt-1 text-2xl font-black text-emerald-900 dark:text-emerald-100">
                {ecobancoKeptMonthlyBs.toLocaleString("es-BO")} Bs/mes
              </p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/50 dark:bg-rose-950/25">
              <p className="text-xs font-bold text-rose-800 dark:text-rose-300">
                Comisión promedio en apps de delivery (28%)
              </p>
              <p className="mt-1 text-2xl font-black text-rose-800 dark:text-rose-200">
                -{traditionalAppCommissionBs.toLocaleString("es-BO")} Bs/mes
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/25">
              <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                Ahorro anual que queda en tu negocio
              </p>
              <p className="mt-1 text-2xl font-black text-amber-900 dark:text-amber-100">
                +{annualSavingsBs.toLocaleString("es-BO")} Bs/año
              </p>
            </div>
          </div>
        </section>

        {/* Matriz de Madurez */}
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-stone-900 dark:text-stone-100">
            Matriz de Madurez del Producto
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {MATURITY_COLUMNS.map((col) => (
              <div
                key={col.badge}
                className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 space-y-3"
              >
                <span
                  className={`inline-block rounded-full px-3 py-1 text-xs font-extrabold ${col.badgeClass}`}
                >
                  {col.badge}
                </span>
                <ul className="space-y-2 text-xs text-stone-600 dark:text-stone-400">
                  {col.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
