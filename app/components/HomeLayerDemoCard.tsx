"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

type DemoRole = "buyer" | "merchant" | "rider";

interface HomeLayerDemoCardProps {
  href: string;
  demoRole?: DemoRole;
  icon: React.ReactNode;
  title: string;
  description?: string;
  ctaLabel: string;
  accent: "emerald" | "amber" | "sky";
  variant?: "card" | "button";
}

const ACCENT_STYLES = {
  emerald: {
    borderHover: "hover:border-emerald-400",
    iconBg:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    ctaText: "text-emerald-700 dark:text-emerald-400",
    buttonBg: "bg-emerald-700 hover:bg-emerald-800 text-white",
  },
  amber: {
    borderHover: "hover:border-amber-400",
    iconBg:
      "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    ctaText: "text-amber-700 dark:text-amber-400",
    buttonBg: "bg-amber-600 hover:bg-amber-700 text-white",
  },
  sky: {
    borderHover: "hover:border-sky-400",
    iconBg: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
    ctaText: "text-sky-700 dark:text-sky-400",
    buttonBg: "bg-sky-700 hover:bg-sky-800 text-white",
  },
} as const;

export function HomeLayerDemoCard({
  href,
  demoRole,
  icon,
  title,
  description,
  ctaLabel,
  accent,
  variant = "card",
}: HomeLayerDemoCardProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const styles = ACCENT_STYLES[accent];

  const handleOpenExample = async () => {
    if (!demoRole) {
      router.push(href);
      return;
    }
    try {
      setBusy(true);
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: demoRole }),
      });
      if (res.ok) {
        router.push(href);
        return;
      }
      router.push(href);
    } catch {
      router.push(href);
    } finally {
      setBusy(false);
    }
  };

  if (variant === "button") {
    if (!demoRole) {
      return (
        <Link
          href={href}
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold shadow-xs transition ${styles.buttonBg}`}
        >
          {icon}
          <span>{ctaLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      );
    }
    return (
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleOpenExample()}
        className={`inline-flex w-full md:w-auto shrink-0 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold shadow-xs transition disabled:opacity-60 ${styles.buttonBg}`}
      >
        {icon}
        <span>{busy ? "Abriendo ejemplo..." : ctaLabel}</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    );
  }

  if (!demoRole) {
    return (
      <Link
        href={href}
        className={`group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-stone-800 dark:bg-stone-900 ${styles.borderHover}`}
      >
        <div>
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles.iconBg}`}
          >
            {icon}
          </div>
          <h3 className="mt-3 text-base font-extrabold text-stone-900 dark:text-stone-100">
            {title}
          </h3>
          {description && (
            <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              {description}
            </p>
          )}
        </div>
        <span
          className={`mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold group-hover:underline ${styles.ctaText}`}
        >
          {ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void handleOpenExample()}
      className={`group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-70 dark:border-stone-800 dark:bg-stone-900 ${styles.borderHover}`}
    >
      <div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles.iconBg}`}
        >
          {icon}
        </div>
        <h3 className="mt-3 text-base font-extrabold text-stone-900 dark:text-stone-100">
          {title}
        </h3>
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
            {description}
          </p>
        )}
      </div>
      <span
        className={`mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold group-hover:underline ${styles.ctaText}`}
      >
        {busy ? "Abriendo ejemplo funcional..." : ctaLabel}{" "}
        <ArrowRight className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}
