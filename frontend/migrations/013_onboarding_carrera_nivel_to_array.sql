-- ============================================================
-- MIGRATION 013: carrera y nivel_estudios → TEXT[] en user_onboarding
--
-- Permite que el usuario seleccione múltiples carreras e intereses
-- y múltiples niveles de estudios.
-- Los valores son los ids como texto (ej: "12", "5") igual que ubicacion.
-- ============================================================

ALTER TABLE public.user_onboarding
  ALTER COLUMN carrera        TYPE TEXT[]
    USING CASE WHEN carrera IS NULL        THEN NULL ELSE ARRAY[carrera]        END,
  ALTER COLUMN nivel_estudios TYPE TEXT[]
    USING CASE WHEN nivel_estudios IS NULL THEN NULL ELSE ARRAY[nivel_estudios] END;

-- Índices GIN para filtrar rápido por carrera y nivel
CREATE INDEX IF NOT EXISTS idx_user_onboarding_carrera
  ON public.user_onboarding USING GIN (carrera);

CREATE INDEX IF NOT EXISTS idx_user_onboarding_nivel_estudios
  ON public.user_onboarding USING GIN (nivel_estudios);
