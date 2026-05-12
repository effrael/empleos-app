-- ============================================================
-- MIGRATION 014: Agregar "No aplica" en carreras y
--                "Secundaria incompleta" en niveles_estudios
-- ============================================================

-- id=0 reservado para "No aplica" (puestos sin carrera específica)
INSERT INTO public.carreras (id, label)
  VALUES (0, 'No aplica')
  ON CONFLICT (id) DO NOTHING;

-- Nivel de estudios: secundaria incompleta
INSERT INTO public.niveles_estudios (id, label)
  VALUES (0, 'Secundaria incompleta')
  ON CONFLICT (id) DO NOTHING;
