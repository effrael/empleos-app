-- ============================================================
-- MIGRATION 010: Agregar carreras y nivel_estudios a convocatorias_servir
--
-- carreras:          SMALLINT[] — ids de public.carreras (puede ser múltiple)
-- nivel_estudios_id: SMALLINT[] — ids de public.niveles_estudios (puede ser múltiple)
--
-- Ambas columnas son NULL hasta que el modelo de IA las clasifique.
-- Arrays no admiten FK — la integridad se gestiona desde el script de IA.
-- ============================================================

ALTER TABLE public.convocatorias_servir
  ADD COLUMN IF NOT EXISTS carreras          SMALLINT[],
  ADD COLUMN IF NOT EXISTS nivel_estudios_id SMALLINT[];

-- Índice GIN para filtrar: WHERE 5 = ANY(carreras)
CREATE INDEX IF NOT EXISTS idx_convocatorias_carreras
  ON public.convocatorias_servir USING GIN (carreras);

-- Índice GIN para filtrar: WHERE 8 = ANY(nivel_estudios_id)
CREATE INDEX IF NOT EXISTS idx_convocatorias_nivel_estudios
  ON public.convocatorias_servir USING GIN (nivel_estudios_id);

COMMENT ON COLUMN public.convocatorias_servir.carreras
  IS 'Array de ids de public.carreras inferidos por IA desde puesto/formacion.';

COMMENT ON COLUMN public.convocatorias_servir.nivel_estudios_id
  IS 'Array de ids de public.niveles_estudios inferidos por IA desde formacion.';
