-- ============================================================
-- MIGRATION 009: Agregar UUID a convocatorias_servir
-- ============================================================

ALTER TABLE public.convocatorias_servir
  ADD COLUMN IF NOT EXISTS id UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL;

