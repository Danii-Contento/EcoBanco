-- ============================================================================
-- EcoBanco Bolivia - Esquema Supabase Consolidado 100% Web2 (100% Idempotente)
-- Sin Web3 / Sin cripto · Sesiones HMAC HttpOnly · Circuito Cerrado MOTES
-- Sin credenciales ni teléfonos de personas reales en el código público
-- ============================================================================

-- 1. TABLA: users
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('buyer', 'merchant', 'rider')),
  name TEXT NOT NULL,
  store_name TEXT,
  store_description TEXT DEFAULT '',
  address TEXT DEFAULT '',
  delivery_address TEXT DEFAULT '',
  schedule TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  profile_completed BOOLEAN DEFAULT FALSE,
  phone TEXT UNIQUE,
  password TEXT,
  bank_qr_url TEXT DEFAULT '',
  email TEXT,
  is_open BOOLEAN DEFAULT TRUE,
  is_prosumer BOOLEAN DEFAULT FALSE,
  is_premium BOOLEAN DEFAULT FALSE,
  merchant_plan TEXT DEFAULT 'base',
  fiat_wallet_enabled BOOLEAN DEFAULT TRUE,
  motes_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  qr_enabled BOOLEAN DEFAULT FALSE,
  motes_balance NUMERIC NOT NULL DEFAULT 0,
  fiat_balance_bs NUMERIC NOT NULL DEFAULT 0,
  free_deliveries_remaining INTEGER NOT NULL DEFAULT 0,
  sales_count INTEGER NOT NULL DEFAULT 0,
  mote_cycles_idle INTEGER NOT NULL DEFAULT 0,
  referral_code TEXT,
  invited_count INTEGER NOT NULL DEFAULT 0,
  motes_earned NUMERIC NOT NULL DEFAULT 0,
  free_deliveries_earned INTEGER NOT NULL DEFAULT 0,
  ci_number TEXT DEFAULT '',
  selfie_url TEXT DEFAULT '',
  ci_photo_url TEXT DEFAULT '',
  rider_verified BOOLEAN NOT NULL DEFAULT FALSE,
  rider_invite_code TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Migración idempotente en bases existentes
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS delivery_address TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_open BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS merchant_plan TEXT DEFAULT 'base',
  ADD COLUMN IF NOT EXISTS motes_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS mote_cycles_idle INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ci_number TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS selfie_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS ci_photo_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS rider_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS rider_invite_code TEXT UNIQUE,
  DROP COLUMN IF EXISTS is_logged_in,
  DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE public.users
  ADD CONSTRAINT users_role_check CHECK (role IN ('buyer', 'merchant', 'rider'));

-- 2. TABLA: products
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  seller_id TEXT REFERENCES public.users(id) ON DELETE CASCADE,
  seller_name TEXT NOT NULL,
  seller_phone TEXT,
  seller_avatar_url TEXT DEFAULT '',
  seller_address TEXT DEFAULT '',
  seller_schedule TEXT DEFAULT '',
  name TEXT NOT NULL,
  category TEXT,
  price_motes NUMERIC NOT NULL CHECK (price_motes > 0),
  image_url TEXT NOT NULL,
  description TEXT NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABLA: orders
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  contract_id TEXT UNIQUE NOT NULL,
  payment_reference TEXT,
  product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  special_notes TEXT,
  seller_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  seller_name TEXT NOT NULL,
  buyer_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  buyer_type TEXT NOT NULL CHECK (buyer_type IN ('buyer', 'merchant')),
  amount_motes NUMERIC NOT NULL,
  fulfillment_mode TEXT NOT NULL DEFAULT 'pickup',
  delivery_zone_tier TEXT NOT NULL DEFAULT 'pickup',
  delivery_fee_bs NUMERIC NOT NULL DEFAULT 0,
  motes_used NUMERIC NOT NULL DEFAULT 0,
  motes_cashback_awarded NUMERIC NOT NULL DEFAULT 0,
  total_paid_bs NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'LOCKED_IN_ESCROW',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_reference TEXT,
  ADD COLUMN IF NOT EXISTS quantity INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS special_notes TEXT,
  ADD COLUMN IF NOT EXISTS fulfillment_mode TEXT NOT NULL DEFAULT 'pickup',
  ADD COLUMN IF NOT EXISTS delivery_zone_tier TEXT NOT NULL DEFAULT 'pickup',
  ADD COLUMN IF NOT EXISTS delivery_fee_bs NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS motes_used NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS motes_cashback_awarded NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_paid_bs NUMERIC NOT NULL DEFAULT 0;

-- 4. TABLA: deliveries
CREATE TABLE IF NOT EXISTS public.deliveries (
  id TEXT PRIMARY KEY,
  order_id TEXT REFERENCES public.orders(id) ON DELETE CASCADE,
  contract_id TEXT,
  buyer_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  seller_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  pickup_address TEXT DEFAULT '',
  delivery_status TEXT NOT NULL DEFAULT 'pending',
  fulfillment_mode TEXT NOT NULL DEFAULT 'pickup',
  delivery_zone_tier TEXT NOT NULL DEFAULT 'pickup',
  used_free_delivery BOOLEAN NOT NULL DEFAULT FALSE,
  subsidized_by_reserve BOOLEAN NOT NULL DEFAULT FALSE,
  vehicle_type TEXT NOT NULL DEFAULT 'Retiro en puesto (Pick-up)',
  pickup_pin TEXT,
  delivery_pin TEXT,
  delivery_fee_motes NUMERIC NOT NULL DEFAULT 0,
  rider_id TEXT,
  rider_name TEXT,
  rider_phone TEXT,
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.deliveries
  ADD COLUMN IF NOT EXISTS contract_id TEXT,
  ADD COLUMN IF NOT EXISTS fulfillment_mode TEXT NOT NULL DEFAULT 'pickup',
  ADD COLUMN IF NOT EXISTS delivery_zone_tier TEXT NOT NULL DEFAULT 'pickup',
  ADD COLUMN IF NOT EXISTS pickup_pin TEXT,
  ADD COLUMN IF NOT EXISTS delivery_pin TEXT,
  ADD COLUMN IF NOT EXISTS subsidized_by_reserve BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS delivery_fee_motes NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rider_id TEXT,
  ADD COLUMN IF NOT EXISTS rider_name TEXT,
  ADD COLUMN IF NOT EXISTS rider_phone TEXT,
  ADD COLUMN IF NOT EXISTS picked_up_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

-- 5. TABLA: ledger_entries (Trazabilidad Web2 en Bs y MOTES)
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT UNIQUE NOT NULL,
  tx_type TEXT NOT NULL,
  user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  reference_id TEXT,
  currency TEXT NOT NULL CHECK (currency IN ('BOB', 'MOTE')),
  amount NUMERIC(12, 2) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABLA: merchant_valuations (Módulo "¿Cuánto vale mi negocio hoy?" + Ficha Pre-Ocular)
CREATE TABLE IF NOT EXISTS public.merchant_valuations (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  store_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  zone TEXT NOT NULL,
  business_type TEXT NOT NULL,
  rubro TEXT NOT NULL,
  years_operating NUMERIC(4, 1) DEFAULT 1,
  merchandise_value_bs NUMERIC(12, 2) NOT NULL DEFAULT 0,
  conservative_merchandise_bs NUMERIC(12, 2) NOT NULL DEFAULT 0,
  equipment_value_bs NUMERIC(12, 2) NOT NULL DEFAULT 0,
  monthly_sales_bs NUMERIC(12, 2) NOT NULL DEFAULT 0,
  monthly_costs_bs NUMERIC(12, 2) NOT NULL DEFAULT 0,
  monthly_net_flow_bs NUMERIC(12, 2) NOT NULL DEFAULT 0,
  digital_qr_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  active_days_per_month INTEGER NOT NULL DEFAULT 24,
  community_participation_count INTEGER NOT NULL DEFAULT 1,
  community_score_ics INTEGER NOT NULL DEFAULT 50,
  total_business_value_bs NUMERIC(12, 2) NOT NULL DEFAULT 0,
  productive_score INTEGER NOT NULL DEFAULT 50,
  risk_tier TEXT NOT NULL DEFAULT 'B_EN_CRECIMIENTO',
  consent_share_financial BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. TABLA: ecocanje_events (Reciclaje trazable e impacto ASG)
CREATE TABLE IF NOT EXISTS public.ecocanje_events (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  neighbor_name TEXT NOT NULL,
  zone TEXT NOT NULL,
  material_type TEXT NOT NULL CHECK (material_type IN ('pet_cristal', 'hdpe', 'carton', 'papel')),
  weight_kg NUMERIC(10, 2) NOT NULL CHECK (weight_kg > 0),
  material_value_bs NUMERIC(10, 2) NOT NULL DEFAULT 0,
  co2_avoided_kg NUMERIC(10, 2) NOT NULL DEFAULT 0,
  motes_issued NUMERIC(10, 2) NOT NULL DEFAULT 0,
  fair_name TEXT NOT NULL DEFAULT 'Feria Comunitaria El Alto',
  is_demo_simulation BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. ÍNDICES
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_phone ON public.users(phone);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON public.users(referral_code);
CREATE INDEX IF NOT EXISTS idx_products_seller_id ON public.products(seller_id);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON public.orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_order_id ON public.deliveries(order_id);
CREATE INDEX IF NOT EXISTS idx_ledger_user_id ON public.ledger_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_valuations_user_id ON public.merchant_valuations(user_id);
CREATE INDEX IF NOT EXISTS idx_ecocanje_created_at ON public.ecocanje_events(created_at DESC);

-- 9. SEED DE CUENTAS DEMO FICTICIAS (SIN DATOS PERSONALES REALES)
INSERT INTO public.users (
  id, role, name, store_name, store_description, address, delivery_address, schedule,
  profile_completed, phone, password, is_open, fiat_wallet_enabled, motes_enabled,
  merchant_plan, fiat_balance_bs, motes_balance, free_deliveries_remaining, mote_cycles_idle,
  referral_code, rider_verified, rider_invite_code, ci_number
)
VALUES
  (
    'usr-demo-vecino-01', 'buyer', 'Mateo Quispe (Demo)', NULL, '',
    'Zona Villa Exaltación, Calle 4 #120, El Alto',
    'Zona Villa Exaltación, Calle 4 #120, El Alto', '',
    TRUE, '+59160000001', '1234', TRUE, TRUE, TRUE,
    'base', 180, 25, 0, 2,
    'ECO-DEMO-V01', FALSE, NULL, ''
  ),
  (
    'mer-demo-puesto-01', 'merchant', 'Rosa Mamani (Demo)', 'Puesto Demo Sabores del Barrio',
    'Comida casera y desayunos tradicionales en El Alto con 0% comisión.',
    'Villa Exaltación - Puesto Demo 10, El Alto', '', 'Lun-Dom 07:30-19:30',
    TRUE, '+59170000002', '2468', TRUE, TRUE, TRUE,
    'base', 0, 20, 0, 0,
    'ECO-DEMO-C02', FALSE, NULL, ''
  ),
  (
    'rid-demo-eco-01', 'rider', 'Lucas Condori (Demo)', 'moto_electrica',
    'Repartidor independiente con movilidad eléctrica',
    'Av. Cívica #45, El Alto', 'Av. Cívica #45, El Alto', '',
    TRUE, '+59170000003', '4321', TRUE, TRUE, FALSE,
    'base', 42, 0, 0, 0,
    'ECO-R-DEMO', TRUE, 'ECO-R-DEMO', 'DEMO-CI-0001'
  )
ON CONFLICT (id) DO NOTHING;

-- 10. SUPABASE STORAGE BUCKETS Y POLÍTICAS
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('avatars', 'avatars', TRUE),
  ('product-images', 'product-images', TRUE),
  ('qr-bancarios', 'qr-bancarios', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

INSERT INTO storage.buckets (id, name, public)
VALUES ('rider-verifications', 'rider-verifications', FALSE)
ON CONFLICT (id) DO UPDATE SET public = FALSE;

DROP POLICY IF EXISTS "EcoBanco Public Read Storage" ON storage.objects;
CREATE POLICY "EcoBanco Public Read Storage"
ON storage.objects FOR SELECT
USING (bucket_id IN ('avatars', 'product-images', 'qr-bancarios'));

DROP POLICY IF EXISTS "EcoBanco Upload Storage" ON storage.objects;
CREATE POLICY "EcoBanco Upload Storage"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id IN ('avatars', 'product-images', 'qr-bancarios'));

DROP POLICY IF EXISTS "EcoBanco Update Storage" ON storage.objects;
CREATE POLICY "EcoBanco Update Storage"
ON storage.objects FOR UPDATE
USING (bucket_id IN ('avatars', 'product-images', 'qr-bancarios'));

DROP POLICY IF EXISTS "EcoBanco Delete Storage" ON storage.objects;
CREATE POLICY "EcoBanco Delete Storage"
ON storage.objects FOR DELETE
USING (bucket_id IN ('avatars', 'product-images', 'qr-bancarios'));

NOTIFY pgrst, 'reload schema';
