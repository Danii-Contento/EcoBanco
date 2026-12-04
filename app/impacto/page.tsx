"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Leaf,
  Recycle,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  EcoCanjeMaterial,
  ImpactDashboardSummary,
} from "@/app/types/ecobanco";

interface RateSpec {
  label: string;
  bsPerKg: number;
  motesPerKg: number;
  co2PerKg: number;
}

const DEFAULT_RATES: Record<EcoCanjeMaterial, RateSpec> = {
  pet_cristal: {
    label: "Botellas PET cristal",
    bsPerKg: 3.5,
    motesPerKg: 3.5,
    co2PerKg: 1.5,
  },
  hdpe: {
    label: "Plástico duro HDPE",
    bsPerKg: 3.0,
    motesPerKg: 3.0,
    co2PerKg: 1.4,
  },
  carton: {
    label: "Cartón limpio",
    bsPerKg: 1.5,
    motesPerKg: 1.5,
    co2PerKg: 0.9,
  },
  papel: {
    label: "Papel blanco / archivo",
    bsPerKg: 1.5,
    motesPerKg: 1.5,
    co2PerKg: 1.1,
  },
};

export default function ImpactoPage() {
  const [summary, setSummary] = useState<ImpactDashboardSummary | null>(null);
  const [rates, setRates] =
    useState<Record<EcoCanjeMaterial, RateSpec>>(DEFAULT_RATES);
  const [loading, setLoading] = useState<boolean>(true);

  const [neighborName, setNeighborName] = useState<string>("Lucía Condori");
  const [zone, setZone] = useState<string>("Villa Exaltación, El Alto");
  const [materialType, setMaterialType] =
    useState<EcoCanjeMaterial>("pet_cristal");
  const [weightKg, setWeightKg] = useState<number>(3.0);
  const [fairName, setFairName] = useState<string>(
    "Feria Circular Villa Exaltación"
  );

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadImpact = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/impact", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.summary) {
        setSummary(data.summary);
      }
      if (res.ok && data.rates) {
        setRates(data.rates);
      }
    } catch {
      setErrorMsg("No se pudieron cargar los indicadores de impacto.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadImpact();
  }, [loadImpact]);

  const currentRate = rates[materialType] || DEFAULT_RATES.pet_cristal;
  const previewMotes = Number((weightKg * currentRate.motesPerKg).toFixed(2));
  const previewCo2 = Number((weightKg * currentRate.co2PerKg).toFixed(2));

  const handleSubmitEcoCanje = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/impact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          neighborName,
          zone,
          materialType,
          weightKg,
          fairName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo registrar el Eco-Canje.");
        return;
      }
      if (data.summary) {
        setSummary(data.summary);
      }
      setFeedback(
        data.message || "¡Eco-Canje registrado y sumado al tablero de impacto!"
      );
    } catch {
      setErrorMsg("Error de conexión al registrar el Eco-Canje.");
    } finally {
      setSubmitting(false);
    }
  };

  const totals = summary?.totals;
  const targets = summary?.pilotTargets90d;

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
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {summary?.storageMode === "supabase"
                ? "🟢 Datos en vivo (Base de datos)"
                : "🟡 Modo Demostración (Datos de ejemplo + sesión actual)"}
            </span>
            <Link
              href="/demo"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
            >
              <Compass className="h-4 w-4" />
              Recorrido Demo
            </Link>
          </div>
        </div>

        {/* Encabezado */}
        <header className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            <Leaf className="h-3.5 w-3.5" />
            Capa 2 · Economía Circular y Cashback con MOTES
          </span>
          <h1 className="font-brand mt-2 text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100 sm:text-3xl">
            Eco-Canje Vecinal e Impacto Ambiental
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
            Cada kilo reciclado en ferias del barrio otorga{" "}
            <strong>puntos MOTES</strong> (no convertibles a efectivo) con
            respaldo comunitario verificado:{" "}
            <code>(Egresos + Gastos) &le; (Ingresos + Donaciones)</code>.
          </p>
        </header>

        {/* KPIs ASG + Solvencia */}
        {loading || !totals || !targets ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 rounded-3xl bg-white/70 dark:bg-stone-900 animate-pulse border border-stone-200 dark:border-stone-800"
              />
            ))}
          </div>
        ) : (
          <section className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Comercios activos
                </p>
                <p className="mt-1 text-2xl font-black text-stone-900 dark:text-stone-100">
                  {totals.activeMerchants}
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                  Meta 90d: {targets.targetMerchants}
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Liderazgo femenino
                </p>
                <p className="mt-1 text-2xl font-black text-emerald-700 dark:text-emerald-400">
                  {totals.womenLedPct}%
                </p>
                <p className="text-[11px] text-stone-500">
                  Meta 90d: &ge;{targets.targetWomenPct}%
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Retiro en puesto (0 Bs)
                </p>
                <p className="mt-1 text-2xl font-black text-stone-900 dark:text-stone-100">
                  {totals.pickupSharePct}%
                </p>
                <p className="text-[11px] text-stone-500">
                  {totals.totalOrdersCount} pedidos totales
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Kg reciclados
                </p>
                <p className="mt-1 text-2xl font-black text-teal-700 dark:text-teal-300">
                  {totals.recycledKgTotal} kg
                </p>
                <p className="text-[11px] text-stone-500">
                  {totals.co2AvoidedKgTotal} kg CO₂ evitados
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Resúmenes de Negocio
                </p>
                <p className="mt-1 text-2xl font-black text-stone-900 dark:text-stone-100">
                  {totals.valuationsCount}
                </p>
                <p className="text-[11px] text-stone-500">
                  Meta 90d: {targets.targetValuations}
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase text-stone-500">
                  Recirculación MOTES
                </p>
                <p className="mt-1 text-2xl font-black text-amber-700 dark:text-amber-300">
                  {totals.motesRecirculationPct}%
                </p>
                <p className="text-[11px] text-stone-500">
                  Meta: &ge;{targets.targetRecirculationPct}%
                </p>
              </div>
            </div>

            {/* Semáforo de Solvencia */}
            <div
              className={`rounded-3xl border p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${
                totals.solvencyOk
                  ? "border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-100"
                  : "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/35 dark:text-rose-100"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <p className="font-extrabold">
                    {totals.solvencyOk
                      ? "Respaldo de Puntos Verificado: Emisión respaldada al 100%"
                      : "Alerta de Respaldo: Limitar emisión temporalmente"}
                  </p>
                  <p className="opacity-85">
                    Respaldo e ingresos registrados:{" "}
                    <strong>{totals.communityInflowsBs} Bs</strong> · Puntos
                    MOTES emitidos en circulación:{" "}
                    <strong>{totals.communityOutflowsMotes} MOTES</strong> (no
                    convertibles a efectivo).
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-stone-900 dark:text-emerald-300">
                {(totals.solvencyOk ? "OK · " : "ALERTA · ") +
                  `${totals.motesIssuedTotal} MOTES emitidos`}
              </span>
            </div>
          </section>
        )}

        {/* Formulario Eco-Canje + Historial */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmitEcoCanje}
            className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-5 space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
              <Recycle className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100">
                Registrar Eco-Canje en Feria
              </h2>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Vecino / Participante *
              </label>
              <input
                type="text"
                required
                value={neighborName}
                onChange={(e) => setNeighborName(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Zona / Barrio
                </label>
                <input
                  type="text"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Peso entregado (kg) *
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={500}
                  step={0.5}
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value) || 0.5)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-bold text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Material reciclable (valorizado a precio de acopio)
              </label>
              <select
                value={materialType}
                onChange={(e) =>
                  setMaterialType(e.target.value as EcoCanjeMaterial)
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-semibold text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              >
                {(Object.keys(rates) as EcoCanjeMaterial[]).map((key) => (
                  <option key={key} value={key}>
                    {rates[key].label} ({rates[key].motesPerKg} MOTES/kg)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Feria / Punto Verde
              </label>
              <input
                type="text"
                value={fairName}
                onChange={(e) => setFairName(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/25">
              <p className="font-bold text-emerald-800 dark:text-emerald-300">
                Emisión estimada (circuito cerrado):
              </p>
              <p className="mt-1 text-base font-black text-emerald-900 dark:text-emerald-100">
                +{previewMotes} MOTES · {previewCo2} kg CO₂ evitados
              </p>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}
            {feedback && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {feedback}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting
                ? "Registrando Eco-Canje..."
                : "Registrar Eco-Canje y Emitir MOTES"}
            </button>
          </form>

          {/* Historial de Eco-Canjes recientes */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-teal-600" />
                <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100">
                  Bitácora de Reciclaje Vecinal
                </h2>
              </div>
              <span className="text-xs font-bold text-stone-500">
                {summary?.recentEcoCanje?.length ?? 0} registros
              </span>
            </div>

            <div className="space-y-2.5">
              {(summary?.recentEcoCanje || []).map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 dark:border-stone-800 dark:bg-stone-950/60"
                >
                  <div>
                    <p className="text-xs font-extrabold text-stone-900 dark:text-stone-100">
                      {ev.neighborName} · {rates[ev.materialType]?.label || ev.materialType}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {ev.weightKg} kg · {ev.fairName} ({ev.zone})
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="block text-sm font-black text-emerald-700 dark:text-emerald-400">
                      +{ev.motesIssued} MOTES
                    </span>
                    <span className="text-[11px] text-stone-500">
                      -{ev.co2AvoidedKg} kg CO₂
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
