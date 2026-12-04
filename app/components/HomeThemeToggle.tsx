"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/app/providers/ThemeProvider";

export function HomeThemeToggle() {
  const { theme, mounted, toggleTheme } = useTheme();
  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={isDark ? "Cambiar a Modo Día" : "Cambiar a Modo Noche"}
      className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/90 px-3.5 py-2 text-xs font-bold text-stone-700 shadow-xs transition hover:border-emerald-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
    >
      {isDark ? (
        <>
          <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          <span>Día</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
          <span>Noche</span>
        </>
      )}
    </button>
  );
}
