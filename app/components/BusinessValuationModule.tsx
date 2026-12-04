"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  Briefcase,
  Calculator,
  CheckCircle2,
  Clock,
  FileCheck2,
  Printer,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import {
  BusinessProfileType,
  BusinessValuation,
  RiskTier,
  ValuationTip,
} from "../types/ecobanco";
import {
  calculateBusinessValuation,
  VALUATION_PRESETS,
  ValuationInput,
} from "../lib/valuationEngine";

interface BusinessValuationModuleProps {
  merchantId?: string | null;
  defaultStoreName?: string;
  defaultOwnerName?: string;
  defaultZone?: string;
  compact?: boolean;
}

const RISK_META: Record<
  RiskTier,
  { label: string; badgeClass: string; desc: string }
> = {
  A_LISTO_EVALUACION: {
    label: "Semáforo Verde · Listo para Evaluación",
    badgeClass:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700/50 dark:bg-emerald-950/35 dark:text-emerald-200",
    desc: "Flujo neto sólido, cobros digitales verificables e historial comunitario consistente.",
  },
  B_EN_CRECIMIENTO: {
    label: "Semáforo Ámbar · En Crecimiento",
    badgeClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/50 dark:bg-amber-950/35 dark:text-amber-200",
    desc: "Negocio activo con base productiva real; subir respaldo QR y orden de stock acelera tu evaluación.",
  },
  C_INICIAL: {
    label: "Semáforo Inicial · Consolidando Base",
    badgeClass:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-700/50 dark:bg-rose-950/35 dark:text-rose-200",
    desc: "Etapa temprana de formalización; aplica las 3 recomendaciones del Coach y registra ventas por QR.",
  },
};

export function BusinessValuationModule({
  merchantId = null,
  defaultStoreName,
  defaultOwnerName,
  defaultZone,
  compact = false,
}: BusinessValuationModuleProps) {
  const initialPreset = VALUATION_PRESETS[1]; // Gastronomía / Caserita de Mercado default
  const [form, setForm] = useState<ValuationInput>(() => ({
    ...initialPreset.sample,
    userId: merchantId,
    storeName: defaultStoreName?.trim() || initialPreset.sample.storeName,
    ownerName: defaultOwnerName?.trim() || initialPreset.sample.ownerName,
    zone: defaultZone?.trim() || initialPreset.sample.zone,
    consentShareFinancial: true,
  }));

  const [savedList, setSavedList] = useState<BusinessValuation[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeCapsule, setActiveCapsule] = useState<ValuationTip | null>(null);

  useEffect(() => {
    if (defaultStoreName || defaultOwnerName || defaultZone || merchantId) {
      setForm((prev) => ({
        ...prev,
        userId: merchantId ?? prev.userId,
        storeName: defaultStoreName?.trim() || prev.storeName,
        ownerName: defaultOwnerName?.trim() || prev.ownerName,
        zone: defaultZone?.trim() || prev.zone,
      }));
    }
  }, [defaultStoreName, defaultOwnerName, defaultZone, merchantId]);

  useEffect(() => {
    let active = true;
    async function loadRecent() {
      try {
        const res = await fetch("/api/valuation", { cache: "no-store" });
        const data = await res.json();
        if (active && res.ok && Array.isArray(data.valuations)) {
          setSavedList(data.valuations);
        }
      } catch {
        // Ignorar error de red en lectura inicial
      }
    }
    loadRecent();
    return () => {
      active = false;
    };
  }, []);

  const valuation = useMemo(() => calculateBusinessValuation(form), [form]);
  const riskMeta = RISK_META[valuation.riskTier];

  const handleApplyPreset = (key: BusinessProfileType) => {
    const preset = VALUATION_PRESETS.find((p) => p.key === key);
    if (!preset) return;
    setForm((prev) => ({
      ...preset.sample,
      userId: merchantId ?? prev.userId,
      storeName:
        defaultStoreName && defaultStoreName.trim()
          ? defaultStoreName.trim()
          : preset.sample.storeName,
      ownerName:
        defaultOwnerName && defaultOwnerName.trim()
          ? defaultOwnerName.trim()
          : preset.sample.ownerName,
      zone:
        defaultZone && defaultZone.trim()
          ? defaultZone.trim()
          : preset.sample.zone,
      consentShareFinancial: prev.consentShareFinancial,
    }));
    setSaveMessage(null);
    setSaveError(null);
  };

  const handleSaveValuation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);

    try {
      const res = await fetch("/api/valuation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          userId: merchantId ?? form.userId ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "No se pudo guardar la valoración.");
      } else {
        setSaveMessage(
          data.message ||
            "Valoración guardada y Ficha Pre-Ocular actualizada."
        );
        if (data.valuation) {
          setSavedList((prev) => [data.valuation, ...prev.slice(0, 7)]);
        }
      }
    } catch {
      setSaveError("No se pudo conectar con el servidor de valoración.");
    } finally {
      setSaving(false);
    }
  };

  const handlePrintSheet = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const netMarginPct =
    valuation.monthlySalesBs > 0
      ? Math.round((valuation.monthlyNetFlowBs / valuation.monthlySalesBs) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Encabezado del módulo */}
      <div className="no-print rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              <Calculator className="h-3.5 w-3.5" />
              Motor de Valoración Productiva · 100% Web2
            </span>
            <h2 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100 sm:text-2xl">
              ¿Cuánto vale mi negocio hoy?
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Convierte tu mercadería real, equipos, flujo mensual y reputación de
              barrio en una Ficha Pre-Ocular Digital lista para presentar ante
              cualquier entidad financiera.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrintSheet}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm font-bold text-stone-800 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700"
          >
            <Printer className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Imprimir / PDF Ficha Pre-Ocular
          </button>
        </div>

        {/* Presets rápidos de El Alto */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Cargar perfil de prueba en 1 clic (El Alto / La Paz)
          </p>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
            {VALUATION_PRESETS.map((preset) => {
              const selected = form.businessType === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => handleApplyPreset(preset.key)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    selected
                      ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/30"
                      : "border-stone-200 bg-stone-50/60 hover:border-emerald-300 dark:border-stone-800 dark:bg-stone-950/50"
                  }`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {preset.badge}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-stone-900 dark:text-stone-100">
                    {preset.label}
                  </p>
                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Formulario interactivo + Resultados en vivo */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Columna izquierda: Datos del puesto */}
        <form
          onSubmit={handleSaveValuation}
          className="no-print space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-6 sm:p-6"
        >
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
            <Briefcase className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-stone-800 dark:text-stone-200">
              1. Inventario, flujo y respaldo del puesto
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Nombre del puesto / taller
              </label>
              <input
                type="text"
                required
                value={form.storeName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, storeName: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-500 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Titular / Emprendedora
              </label>
              <input
                type="text"
                required
                value={form.ownerName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, ownerName: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-500 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Zona / Mercado
              </label>
              <input
                type="text"
                value={form.zone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, zone: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-500 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Antigüedad (años)
              </label>
              <input
                type="number"
                min={0}
                max={40}
                step={0.5}
                value={form.yearsOperating}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    yearsOperating: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-500 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Mercadería visible actual (Bs)
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={form.merchandiseValueBs}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    merchandiseValueBs: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-900 outline-none focus:border-emerald-500 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
              <p className="mt-0.5 text-[11px] text-stone-500">
                Se toma el 65% conservador como respaldo líquido.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Maquinaria / vitrinas / equipo (Bs)
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={form.equipmentValueBs}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    equipmentValueBs: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-900 outline-none focus:border-emerald-500 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Ventas mensuales promedio (Bs)
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={form.monthlySalesBs}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    monthlySalesBs: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-900 outline-none focus:border-emerald-500 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                Costos e insumos del mes (Bs)
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={form.monthlyCostsBs}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    monthlyCostsBs: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-900 outline-none focus:border-emerald-500 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>
          </div>

          {/* Sliders de digitalización y participación */}
          <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-stone-700 dark:text-stone-300">
                <span>% de cobros digitales por QR Simple</span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  {form.digitalQrPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={form.digitalQrPct}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    digitalQrPct: Number(e.target.value),
                  }))
                }
                className="mt-1.5 w-full accent-emerald-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Días activos / mes
                </label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={form.activeDaysPerMonth}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      activeDaysPerMonth: Number(e.target.value) || 1,
                    }))
                  }
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Ferias / Eco-Canjes
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={form.communityParticipationCount}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      communityParticipationCount: Number(e.target.value) || 0,
                    }))
                  }
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>
            </div>
          </div>

          {/* Consentimiento expreso voluntario */}
          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/25 dark:text-sky-100">
            <input
              type="checkbox"
              checked={Boolean(form.consentShareFinancial)}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  consentShareFinancial: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
            />
            <span>
              <strong>Autorización voluntaria (Opt-in):</strong> confirmo que
              deseo guardar esta estimación para generar mi{" "}
              <em>Ficha Pre-Ocular Digital</em>. EcoBanco nunca comparte mis
              datos sin mi consentimiento expreso.
            </span>
          </label>

          {saveError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200">
              {saveError}
            </div>
          )}
          {saveMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {saveMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <FileCheck2 className="h-4 w-4" />
            {saving
              ? "Guardando Ficha Pre-Ocular..."
              : "Guardar Valoración y Actualizar Ficha"}
          </button>
        </form>

        {/* Columna derecha: Ficha Pre-Ocular Digital (Imprimible) */}
        <div className="print-sheet space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-6 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4 dark:border-stone-800">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Ficha Pre-Ocular Digital · EcoBanco Bolivia
              </p>
              <h3 className="mt-0.5 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                {valuation.storeName}
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Titular: <strong>{valuation.ownerName}</strong> ·{" "}
                {valuation.zone} · {valuation.yearsOperating} años
              </p>
            </div>
            <div className="rounded-2xl bg-stone-900 px-3.5 py-2 text-right text-white dark:bg-stone-800">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Score Productivo
              </p>
              <p className="text-xl font-black leading-tight">
                {valuation.productiveScore}/100
              </p>
            </div>
          </div>

          {/* Semáforo Pre-Ocular */}
          <div className={`rounded-2xl border p-3.5 ${riskMeta.badgeClass}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                <Award className="h-4 w-4" />
                {riskMeta.label}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                <Clock className="h-3.5 w-3.5" />~
                {valuation.estimatedFieldHoursSaved}h ahorro en visita previa
              </span>
            </div>
            <p className="mt-1 text-xs opacity-90">{riskMeta.desc}</p>
          </div>

          {/* Valor Total Estimado */}
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/70 p-4 dark:border-emerald-800/40 dark:from-emerald-950/35 dark:to-teal-950/20">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              Valor Productivo Estimado del Negocio (Hoy)
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-3xl font-black text-emerald-900 dark:text-emerald-100">
                {valuation.totalBusinessValueBs.toLocaleString("es-BO")} Bs
              </p>
              <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-stone-900 dark:text-emerald-300">
                Margen neto: {netMarginPct}% ({valuation.monthlyNetFlowBs.toLocaleString("es-BO")} Bs/mes)
              </span>
            </div>
          </div>

          {/* 4 bloques de valoración */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-3 dark:border-stone-800 dark:bg-stone-950/60">
              <p className="text-[11px] font-bold text-stone-500">
                1. Mercadería (65% conservador)
              </p>
              <p className="mt-1 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                {valuation.conservativeMerchandiseBs.toLocaleString("es-BO")} Bs
              </p>
              <p className="text-[10px] text-stone-500">
                Declarado: {valuation.merchandiseValueBs.toLocaleString("es-BO")} Bs
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-3 dark:border-stone-800 dark:bg-stone-950/60">
              <p className="text-[11px] font-bold text-stone-500">
                2. Equipos / Maquinaria (80%)
              </p>
              <p className="mt-1 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                {Math.round(valuation.equipmentValueBs * 0.8).toLocaleString(
                  "es-BO"
                )}{" "}
                Bs
              </p>
              <p className="text-[10px] text-stone-500">
                Valor físico: {valuation.equipmentValueBs.toLocaleString("es-BO")} Bs
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-3 dark:border-stone-800 dark:bg-stone-950/60">
              <p className="text-[11px] font-bold text-stone-500">
                3. Flujo Neto Anualizado (×3m)
              </p>
              <p className="mt-1 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                {Math.max(
                  0,
                  Math.round(valuation.monthlyNetFlowBs * 3)
                ).toLocaleString("es-BO")}{" "}
                Bs
              </p>
              <p className="text-[10px] text-stone-500">
                Ventas {valuation.monthlySalesBs.toLocaleString("es-BO")} Bs/mes
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-3 dark:border-stone-800 dark:bg-stone-950/60">
              <p className="text-[11px] font-bold text-stone-500">
                4. Confianza Comunitaria (ICS)
              </p>
              <p className="mt-1 text-lg font-extrabold text-stone-900 dark:text-stone-100">
                {valuation.communityScoreIcs}/100
              </p>
              <p className="text-[10px] text-stone-500">
                {valuation.digitalQrPct}% QR · {valuation.activeDaysPerMonth} d/mes
              </p>
            </div>
          </div>

          {/* 3 Acciones del Coach Financiero */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-stone-700 dark:text-stone-300">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Coach Financiero Inteligente (3 acciones de mejora)
            </div>
            {valuation.tips.map((tip) => (
              <div
                key={tip.id}
                className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3 dark:border-stone-800 dark:bg-stone-950/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-stone-900 dark:text-stone-100">
                      {tip.title}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-400">
                      {tip.actionText}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveCapsule(tip)}
                    className="no-print inline-flex shrink-0 items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Cápsula
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 border-t border-stone-100 pt-3 text-[11px] text-stone-500 dark:border-stone-800 dark:text-stone-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Estado de autorización:{" "}
              <strong>
                {form.consentShareFinancial
                  ? "Consentimiento voluntario activo (Opt-in)"
                  : "Solo uso privado en pantalla"}
              </strong>
              . Esta ficha es pre-evaluativa y complementa el análisis de
              campo.
            </span>
          </div>
        </div>
      </div>

      {/* Historial reciente de fichas (si no es compacto o hay registros) */}
      {!compact && savedList.length > 0 && (
        <div className="no-print rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-extrabold text-stone-900 dark:text-stone-100">
              Fichas Pre-Oculares recientes en esta sesión
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {savedList.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60"
              >
                <p className="text-xs font-extrabold text-stone-900 dark:text-stone-100">
                  {item.storeName}
                </p>
                <p className="text-[11px] text-stone-500">
                  {item.ownerName} · {item.zone}
                </p>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="font-black text-emerald-700 dark:text-emerald-400">
                    {item.totalBusinessValueBs.toLocaleString("es-BO")} Bs
                  </span>
                  <span className="rounded-lg bg-stone-200/70 px-2 py-0.5 text-[10px] font-bold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                    Score {item.productiveScore}/100
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal de Micro-cápsula educativa */}
      {activeCapsule && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <BookOpen className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Educación Productiva Express
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveCapsule(null)}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h4 className="mt-3 text-base font-extrabold text-stone-900 dark:text-stone-100">
              {activeCapsule.capsuleTitle}
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              {activeCapsule.capsuleSummary}
            </p>
            <button
              type="button"
              onClick={() => setActiveCapsule(null)}
              className="mt-5 w-full rounded-2xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              Entendido, aplicar en mi puesto
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
