import React from "react";

export function EcoBancoLogo() {
  return (
    <div className="mx-auto flex h-44 w-44 sm:h-52 sm:w-52 items-center justify-center rounded-full bg-gradient-to-br from-[#1A6B4E] via-[#155C43] to-[#114533] p-6 sm:p-7 shadow-lg ring-4 ring-amber-400/35 dark:ring-amber-400/30">
      <img
        src="/ecobanco-logo.png"
        alt="EcoBanco Bolivia"
        width={512}
        height={634}
        className="h-full w-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.35)]"
      />
    </div>
  );
}
