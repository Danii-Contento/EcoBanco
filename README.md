# EcoBanco Bolivia · Plataforma Web2 de Comercio Vecinal y Economía Circular

**EcoBanco** es un MVP Web2 independiente desarrollado por **Daniel René Cabrera Rivero** para digitalizar puestos de mercado, conectar comercios barriales con vecinos sin comisiones abusivas, habilitar puntos de fidelidad circular no convertibles a efectivo (**MOTES**) y generar valoraciones productivas listas para análisis financiero (**Ficha Pre-Ocular Digital**).

---

## Arquitectura en 3 Capas Separadas

1. **Capa 1 · Venta directa sin comisiones y evaluación crediticia**
   - Catálogo por zonas y categorías con **0% de comisión** y **retiro gratis en el puesto (0 Bs)**.
   - Cobro en Bolivianos directo cuenta a cuenta mediante **QR Simple**, sin retención ni custodia de fondos ni suscripciones.
   - Calculadora **¿Cuánto vale mi negocio hoy? (`/valoracion`)**: valoriza mercadería al 65%, equipos al 80%, flujo neto mensual y confianza vecinal para emitir un Resumen de Negocio imprimible listo para evaluar crédito.

2. **Capa 2 · Economía circular y cashback con MOTES**
   - **MOTES:** puntos internos de fidelidad obtenidos por **Cashback Solidario (3%, mín. 1 MOTE)** y reciclaje en ferias **Eco-Canje** (`/impacto`: PET cristal, HDPE, cartón, papel). Estrictamente **no convertibles a efectivo (`Bs/USD`)**, utilizables únicamente en productos de los puestos del barrio.

3. **Capa 3 · Economía verde y entregas sin contaminación (Opcional y Desligada)**
   - Prestación autónoma voluntaria en bicicleta o moto eléctrica **sin relación laboral y sin vínculo con MOTES**.
   - Tarifa por distancia pagada directo al repartidor (`10 Bs`, `13 Bs`, `18 Bs`) + simulador de ahorro eléctrico (`Bs 1,80/día` frente a gasolina).

---

## Resiliencia Offline / Demo + Base de Datos PostgreSQL

La capa de persistencia (`app/lib/supabase.ts` + `app/lib/demoFallbackState.ts`) incluye un circuito resiliente (`3.5s` timeout + fallback en memoria) para mantener operativa toda la demo interactiva aún si la instancia de Supabase se encuentra pausada o sin red, sin devolver errores HTTP 500 al usuario.

Al conectar PostgreSQL en Supabase, ejecutar el esquema ubicado en [`supabase/schema.sql`](supabase/schema.sql).

---

## Recorrido Demo y Credenciales

Accede directamente a **`/demo`** para iniciar sesión en 1 clic en cualquier rol o utiliza estas credenciales semilla:

| Rol | WhatsApp / Identificador | PIN | Ruta |
| :--- | :--- | :--- | :--- |
| **Vecino Comprador** | `70000001` | `1234` | `/marketplace` · `/perfil-usuario` |
| **Caserita Emprendedora** | `70000002` | `1234` | `/panel-caserita` · `/valoracion` |
| **Repartidor Independiente** | `70000003` | `1234` | `/panel-rider` |

---

## Instalación y Verificación Local

```bash
cp .env.example .env.local
npm install
npm run build
node scripts/audit-accounts.mjs
node scripts/check-web2-ready.mjs
npm run start
```
