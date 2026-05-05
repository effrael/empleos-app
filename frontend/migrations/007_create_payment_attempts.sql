-- ============================================================
-- MIGRATION 007: Tabla payment_attempts
-- Registra intentos de pago fallidos o rechazados
-- ============================================================

CREATE TABLE IF NOT EXISTS public.payment_attempts (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id       UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  metodo        TEXT        NOT NULL,             -- 'tarjeta' | 'yape'
  plan          TEXT        NOT NULL,             -- 'mensual' | 'trimestral'
  monto         NUMERIC(10, 2),
  moneda        TEXT        DEFAULT 'PEN',

  status        TEXT        NOT NULL,             -- 'error' | 'rejected'
  error_detail  TEXT,                             -- status_detail de MP o mensaje de excepción

  created_at    TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_payment_attempts_user_id
  ON public.payment_attempts (user_id);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_created_at
  ON public.payment_attempts (created_at DESC);

-- ── Row Level Security ──────────────────────────────────────
ALTER TABLE public.payment_attempts ENABLE ROW LEVEL SECURITY;

-- Usuario solo puede ver sus propios intentos
CREATE POLICY "payment_attempts: select own"
  ON public.payment_attempts
  FOR SELECT
  USING (auth.uid() = user_id);

-- Solo el backend (service_role) puede insertar
CREATE POLICY "payment_attempts: insert service_role only"
  ON public.payment_attempts
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');
