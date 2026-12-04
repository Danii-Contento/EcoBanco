import React from "react";

export function EcoBancoLogo() {
  return (
    <div className="inline-flex items-center gap-3 sm:gap-3.5 min-w-0">
      <div className="relative flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-emerald-950 p-1 shadow-md ring-2 ring-amber-400/50 dark:ring-amber-400/40">
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
          aria-hidden="true"
        >
          {/* Arco dorado comunitario */}
          <path
            d="M9 28C9 19.7157 15.7157 13 24 13C32.2843 13 39 19.7157 39 28"
            stroke="#FBBF24"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Tallo y hojas verdes */}
          <path
            d="M24 37V21"
            stroke="#A7F3D0"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M24 27C18.5 27 15.5 23 15.5 18.5C20.2 18.5 24 21.5 24 27Z"
            fill="#34D399"
          />
          <path
            d="M24 23C29.5 23 32.5 19 32.5 14.5C27.8 14.5 24 17.5 24 23Z"
            fill="#6EE7B7"
          />
          {/* Base circular de valor */}
          <path
            d="M14 37H34"
            stroke="#FBBF24"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="leading-none min-w-0">
        <span className="font-brand text-2xl sm:text-3xl font-black tracking-tight block truncate">
          <span className="text-emerald-800 dark:text-emerald-400">Eco</span>
          <span className="text-stone-900 dark:text-stone-100">Banco</span>
        </span>
        <span className="mt-1 inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.28em] text-amber-700 dark:text-amber-300">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
          Bolivia
        </span>
      </div>
    </div>
  );
}
