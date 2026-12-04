"use client";

import { useEffect, useRef } from "react";
import { purgeClientSessionStorage } from "@/app/lib/useDisconnectOnReload";

/**
 * Al volver explícitamente a la pantalla de Inicio (/), desconecta perfiles
 * sensibles de operación previa para cuidar la privacidad en equipos compartidos.
 */
export function SessionResetOnHome() {
  const hasResetRef = useRef<boolean>(false);

  useEffect(() => {
    if (hasResetRef.current) return;
    hasResetRef.current = true;

    void fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout_all" }),
      keepalive: true,
    }).catch(() => undefined);

    purgeClientSessionStorage();
  }, []);

  return null;
}
