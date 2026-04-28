-- ============================================================
-- MIGRATION 005: Agrega resumen profesional y ubicaciones
--   a la tabla user_onboarding
--
-- Nuevos campos:
--   resumen   TEXT        — texto libre (perfil profesional)
--   ubicacion TEXT[]      — array de códigos de departamento
--                           "00" = Todo el país
--                           "01"–"25" = departamentos del Perú
-- ============================================================

ALTER TABLE public.user_onboarding
  ADD COLUMN IF NOT EXISTS resumen   TEXT,
  ADD COLUMN IF NOT EXISTS ubicacion TEXT[] DEFAULT '{}';

-- Índice GIN para búsquedas eficientes dentro del array
CREATE INDEX IF NOT EXISTS idx_user_onboarding_ubicacion
  ON public.user_onboarding USING GIN (ubicacion);

COMMENT ON COLUMN public.user_onboarding.resumen IS
  'Resumen profesional libre del usuario. Usado para embeddings semánticos en matching con IA.';

COMMENT ON COLUMN public.user_onboarding.ubicacion IS
  'Array de códigos de departamento donde el usuario está disponible para trabajar. "00" = Todo el país.';
