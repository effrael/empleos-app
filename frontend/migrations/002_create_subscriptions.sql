  -- ============================================================
  -- MIGRATION 002: Tabla subscriptions
  -- Almacena el estado de pago de cada usuario
  -- ============================================================

  -- Tipo enumerado para los estados posibles
  CREATE TYPE public.subscription_estado AS ENUM (
    'pendiente',   -- registrado pero aún no pagado
    'activo',      -- pago confirmado
    'expirado',    -- venció (para planes con fecha_expiracion)
    'cancelado'    -- cancelado manualmente o por fallo de pago
  );

  -- Tipo enumerado para planes
  CREATE TYPE public.subscription_tipo AS ENUM (
    'pago_unico'   -- acceso de por vida (sin fecha_expiracion)
    -- Agrega más planes aquí en el futuro: '30_dias', '90_dias', etc.
  );

  CREATE TABLE IF NOT EXISTS public.subscriptions (
    id                  UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id             UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    tipo                public.subscription_tipo    NOT NULL DEFAULT 'pago_unico',
    estado              public.subscription_estado  NOT NULL DEFAULT 'pendiente',

    fecha_inicio        TIMESTAMPTZ,
    fecha_expiracion    TIMESTAMPTZ,           -- NULL = acceso de por vida

    monto               NUMERIC(10, 2),
    moneda              TEXT        DEFAULT 'PEN',

    -- Campos Mercado Pago (se rellenan al integrar Checkout Pro)
    mp_payment_id       TEXT,                  -- ID del pago en MP
    mp_preference_id    TEXT,                  -- ID de la preference creada

    created_at          TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at          TIMESTAMPTZ DEFAULT NOW() NOT NULL
  );

  -- Índices
  CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id
    ON public.subscriptions (user_id);

  CREATE INDEX IF NOT EXISTS idx_subscriptions_estado
    ON public.subscriptions (estado);

  -- ── Row Level Security ──────────────────────────────────────
  ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

  -- Usuario solo puede ver sus propias suscripciones
  CREATE POLICY "subscriptions: select own"
    ON public.subscriptions
    FOR SELECT
    USING (auth.uid() = user_id);

  -- INSERT y UPDATE solo permitidos desde service_role (backend/webhook)
  -- El usuario NO puede auto-activarse una suscripción desde el cliente
  CREATE POLICY "subscriptions: insert service_role only"
    ON public.subscriptions
    FOR INSERT
    WITH CHECK (auth.role() = 'service_role');

  CREATE POLICY "subscriptions: update service_role only"
    ON public.subscriptions
    FOR UPDATE
    USING (auth.role() = 'service_role');

  -- ── Trigger updated_at ──────────────────────────────────────
  -- Reutiliza la función creada en 001 (set_updated_at)
  CREATE TRIGGER trg_subscriptions_updated_at
    BEFORE UPDATE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
