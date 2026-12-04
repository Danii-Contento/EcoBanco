# EcoBanco Bolivia · Plataforma Web2 de Comercio Vecinal y Economía Circular

**EcoBanco** es un MVP Web2 independiente desarrollado por **Daniel René Cabrera Rivero** para digitalizar puestos de mercado, conectar comercios barriales con vecinos sin comisiones abusivas, habilitar puntos de fidelidad circular no convertibles a efectivo (**MOTES**) y generar valoraciones productivas listas para análisis financiero (**Ficha Pre-Ocular Digital**).

---

## Arquitectura en 3 Capas Separadas

1. **Capa 1 · Comercio Vecinal (`0% comisión`)**
   - Catálogo por zonas y categorías sin cargos por transacción ni intermediación.
   - Modalidad principal predeterminada: **Retiro en puesto (`Pick-up Bs 0`)**, validado mediante PIN de 4 dígitos.
   - Cobro en Bolivianos (Bs) mediante **QR Simple** y custodia operativa Web2.
   - Planes opcionales de visibilidad y bonos de co-subsidio en Bs: **Plan Base (0 Bs)**, **Plan Impulso (45 Bs/mes · 3 bonos envío Bs 5)** y **Plan Aliado Pro (95 Bs/mes · 5 bonos envío Bs 5)**.

2. **Capa 2 · Red de Repartidores Independientes (Externa y Opcional)**
   - Prestación autónoma voluntaria **sin relación laboral ni dependencia económica**.
   - Cuando el vecino solicita envío opcional fuera del puesto, el repartidor cobra el **100% de la tarifa** por distancia:
     - `Tramo 1 (<= 2 km)`: **10 Bs**
     - `Tramo 2 (2.1 – 4.5 km)`: **13 Bs**
     - `Tramo 3 (4.6 – 8 km)`: **18 Bs**
   - Incluye simulador interactivo de **Electromovilidad y Capacidad de Pago** comparando carga eléctrica (`Bs 1,80/día`) frente a gasolina (`Bs 6,96/L`).

3. **Capa 3 · Economía Circular, Eco-Canje y Valoración Productiva**
   - **MOTES (circuito cerrado):** puntos internos de fidelidad obtenidos por **Cashback Solidario (3%, mín. 1 MOTE)** y reciclaje en ferias **Eco-Canje** (PET cristal, HDPE, cartón, papel). Estrictamente **no convertibles a efectivo (`Bs/USD`)**, regidos por la regla de solvencia `(Egresos + Gastos) <= (Ingresos + Donaciones)` y alerta anti-atesoramiento (`> 3 ciclos`).
   - **¿Cuánto vale mi negocio hoy? (`/valoracion`):** motor determinístico que valoriza mercadería al 65%, equipos al 80%, flujo neto mensual y Confianza Comunitaria (ICS) para emitir una **Ficha Pre-Ocular Digital** imprimible (con consentimiento voluntario opt-in).
   - **Tablero ASG (`/impacto`):** monitoreo en tiempo real de comercios activos, liderazgo femenino, porcentaje Pick-up Bs 0, kg reciclados, CO₂ evitado y solvencia circular.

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
