-- ============================================================
-- MIGRATION 015: carrera y nivel_estudios → TEXT[] en user_onboarding
-- ============================================================

-- Paso 1: convertir TEXT → TEXT[] (envuelve el valor actual)
ALTER TABLE public.user_onboarding
  ALTER COLUMN carrera        TYPE TEXT[] USING CASE WHEN carrera IS NULL        THEN NULL ELSE ARRAY[carrera]        END,
  ALTER COLUMN nivel_estudios TYPE TEXT[] USING CASE WHEN nivel_estudios IS NULL THEN NULL ELSE ARRAY[nivel_estudios] END;

-- Paso 2: desenvolver elementos que son JSON strings (ej: '["1","0"]')
-- Se repite en loop hasta que no queden elementos anidados
DO $$
DECLARE changed INT;
BEGIN
  LOOP
    UPDATE public.user_onboarding
    SET carrera = ARRAY(SELECT jsonb_array_elements_text(carrera[1]::jsonb))
    WHERE array_length(carrera, 1) = 1 AND carrera[1] ~ '^\s*\[';
    GET DIAGNOSTICS changed = ROW_COUNT;
    EXIT WHEN changed = 0;
  END LOOP;

  LOOP
    UPDATE public.user_onboarding
    SET nivel_estudios = ARRAY(SELECT jsonb_array_elements_text(nivel_estudios[1]::jsonb))
    WHERE array_length(nivel_estudios, 1) = 1 AND nivel_estudios[1] ~ '^\s*\[';
    GET DIAGNOSTICS changed = ROW_COUNT;
    EXIT WHEN changed = 0;
  END LOOP;
END;
$$;

-- Índices GIN
CREATE INDEX IF NOT EXISTS idx_user_onboarding_carrera
  ON public.user_onboarding USING GIN (carrera);

CREATE INDEX IF NOT EXISTS idx_user_onboarding_nivel_estudios
  ON public.user_onboarding USING GIN (nivel_estudios);
