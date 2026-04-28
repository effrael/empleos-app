-- ============================================================
-- MIGRATION 001: Tabla user_onboarding
-- Almacena los datos del formulario de perfil (/form)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.user_onboarding (
  id                UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id           UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  carrera           TEXT,
  nivel_estudios    TEXT,
  exp_publica       JSONB,      -- { descripcion, puesto, anios }
  exp_privada       JSONB,      -- { descripcion, puesto, anios }
  created_at        TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at        TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  CONSTRAINT user_onboarding_user_id_unique UNIQUE (user_id)
);

-- Índice para búsquedas por user_id
CREATE INDEX IF NOT EXISTS idx_user_onboarding_user_id
  ON public.user_onboarding (user_id);

-- ── Row Level Security ──────────────────────────────────────
ALTER TABLE public.user_onboarding ENABLE ROW LEVEL SECURITY;

-- Usuario solo puede ver su propio registro
CREATE POLICY "user_onboarding: select own"
  ON public.user_onboarding
  FOR SELECT
  USING (auth.uid() = user_id);

-- Usuario solo puede insertar su propio registro
CREATE POLICY "user_onboarding: insert own"
  ON public.user_onboarding
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Usuario solo puede actualizar su propio registro
CREATE POLICY "user_onboarding: update own"
  ON public.user_onboarding
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ── Trigger: actualiza updated_at automáticamente ───────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_user_onboarding_updated_at
  BEFORE UPDATE ON public.user_onboarding
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
