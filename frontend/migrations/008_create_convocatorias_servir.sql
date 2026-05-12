-- ============================================================
-- MIGRATION 008: Tabla convocatorias_servir
--
-- Almacena las convocatorias laborales del portal SERVIR.
-- Es una tabla GLOBAL (no por usuario). El scraper la llena
-- y los usuarios consultan directamente desde aquí.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.convocatorias_servir (
  -- Identificador oficial de SERVIR (N° del aviso)
  servir_id         TEXT        PRIMARY KEY,

  -- Datos del listado
  puesto            TEXT        NOT NULL,
  entidad           TEXT        NOT NULL,
  departamento      TEXT,
  num_convocatoria  TEXT,
  vacantes          INTEGER,
  remuneracion      TEXT,
  fecha_inicio      DATE,
  fecha_fin         DATE,

  -- Datos del detalle (extraídos del Word)
  experiencia       TEXT,
  formacion         TEXT,
  especializacion   TEXT,
  conocimiento      TEXT,
  competencias      TEXT,
  link_convocatoria TEXT,

  -- Metadata
  activo            BOOLEAN     DEFAULT TRUE,
  scraped_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ── Índices ──────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_conv_servir_departamento
  ON public.convocatorias_servir (departamento);

CREATE INDEX IF NOT EXISTS idx_conv_servir_fecha_fin
  ON public.convocatorias_servir (fecha_fin);

CREATE INDEX IF NOT EXISTS idx_conv_servir_activo
  ON public.convocatorias_servir (activo) WHERE activo = TRUE;

-- ── Trigger: actualiza updated_at automáticamente ───────────
CREATE TRIGGER trg_convocatorias_servir_updated_at
  BEFORE UPDATE ON public.convocatorias_servir
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── RLS: solo lectura para usuarios autenticados ────────────
ALTER TABLE public.convocatorias_servir ENABLE ROW LEVEL SECURITY;

CREATE POLICY "convocatorias_servir: select authenticated"
  ON public.convocatorias_servir
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- El scraper escribe desde el backend con service_role (bypass RLS)
