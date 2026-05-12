-- ============================================================
-- MIGRATION 011: RPC get_convocatorias_servir (v2 — arrays)
--
-- Filtra convocatorias_servir usando los arrays del perfil del usuario:
--
--   user_onboarding.carrera[]        ↔  convocatorias_servir.carreras[]
--   user_onboarding.nivel_estudios[] ↔  convocatorias_servir.nivel_estudios_id[]
--   user_onboarding.ubicacion[]      ↔  convocatorias_servir.departamento (ILIKE)
--
-- Operador && = overlap (al menos un elemento en común).
-- Convocatorias con carreras=[0] ("No aplica") son visibles para todos.
-- Convocatorias aún sin clasificar (NULL) también se muestran.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_convocatorias_servir()
RETURNS TABLE (
  id                UUID,
  servir_id         TEXT,
  puesto            TEXT,
  entidad           TEXT,
  departamento      TEXT,
  num_convocatoria  TEXT,
  vacantes          INTEGER,
  remuneracion      TEXT,
  fecha_inicio      DATE,
  fecha_fin         DATE,
  experiencia       TEXT,
  formacion         TEXT,
  especializacion   TEXT,
  conocimiento      TEXT,
  competencias      TEXT,
  link_convocatoria TEXT,
  activo            BOOLEAN,
  scraped_at        TIMESTAMPTZ,
  updated_at        TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_carrera_ids  SMALLINT[];
  v_nivel_ids    SMALLINT[];
  v_ubicacion    TEXT[];
BEGIN
  -- ── Leer perfil del usuario ──────────────────────────────
  SELECT
    ARRAY(SELECT unnest(o.carrera)::SMALLINT),
    ARRAY(SELECT unnest(o.nivel_estudios)::SMALLINT),
    o.ubicacion
  INTO
    v_carrera_ids,
    v_nivel_ids,
    v_ubicacion
  FROM public.user_onboarding o
  WHERE o.user_id = auth.uid();

  -- ── Retornar convocatorias filtradas ─────────────────────
  RETURN QUERY
  SELECT
    cs.id,
    cs.servir_id,
    cs.puesto,
    cs.entidad,
    cs.departamento,
    cs.num_convocatoria,
    cs.vacantes,
    cs.remuneracion,
    cs.fecha_inicio,
    cs.fecha_fin,
    cs.experiencia,
    cs.formacion,
    cs.especializacion,
    cs.conocimiento,
    cs.competencias,
    cs.link_convocatoria,
    cs.activo,
    cs.scraped_at,
    cs.updated_at
  FROM public.convocatorias_servir cs
  WHERE
    cs.activo = TRUE

    -- ── Filtro de ubicación ──────────────────────────────
    AND (
      v_ubicacion IS NULL
      OR array_length(v_ubicacion, 1) = 0
      OR EXISTS (
        SELECT 1
        FROM public.departamentos d
        WHERE d.codigo = ANY(
          SELECT LPAD(u, 2, '0') FROM unnest(v_ubicacion) AS u
        )
        AND LOWER(cs.departamento) ILIKE '%' || LOWER(d.label) || '%'
      )
    )

    -- ── Filtro de carrera ────────────────────────────────
    -- Pasa si: sin clasificar (NULL), "No aplica" (0 en array),
    --          o al menos una carrera coincide con el perfil
    AND (
      cs.carreras IS NULL
      OR 0 = ANY(cs.carreras)
      OR v_carrera_ids IS NULL
      OR array_length(v_carrera_ids, 1) = 0
      OR cs.carreras && v_carrera_ids
    )

    -- ── Filtro de nivel de estudios ──────────────────────
    -- Pasa si: sin clasificar (NULL), o al menos un nivel coincide
    AND (
      cs.nivel_estudios_id IS NULL
      OR v_nivel_ids IS NULL
      OR array_length(v_nivel_ids, 1) = 0
      OR cs.nivel_estudios_id && v_nivel_ids
    )

  ORDER BY cs.fecha_fin ASC NULLS LAST;
END;
$$;

-- ── Permisos ─────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.get_convocatorias_servir() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.get_convocatorias_servir() FROM anon;


acá no sería de la siguiente manera? 
primero traemos traer id,user_id,carrera,nivel_estudios,exp_publica,exp_privada,created_at,updated_at,resumen,ubicacion,posgrado
3ec89637-76d9-4d58-834e-8da310abefd8,d7263775-e44e-4519-894c-39b8771b73e3,"[""1""]","[""9""]","{""anios"": ""0"", ""puesto"": """", ""descripcion"": ""Sin Experiencia""}","{""anios"": ""0"", ""puesto"": """", ""descripcion"": ""Sin Experiencia""}",2026-05-08 04:37:08.888519+00,2026-05-12 07:29:19.094805+00,,"[""15"",""5""]",

carrera = array 
nivel_estudios =array
ubicacion= array 
enlazarlo con:
create table public.convocatorias_servir (
  servir_id text not null,
  puesto text not null,
  entidad text not null,
  departamento text null,
  num_convocatoria text null,
  vacantes integer null,
  remuneracion text null,
  fecha_inicio date null,
  fecha_fin date null,
  experiencia text null,
  formacion text null,
  especializacion text null,
  conocimiento text null,
  competencias text null,
  link_convocatoria text null,
  activo boolean null default true,
  scraped_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  id uuid not null default gen_random_uuid (),
  carreras smallint[] null,
  nivel_estudios_id smallint[] null,
  constraint convocatorias_servir_pkey primary key (servir_id),
  constraint convocatorias_servir_id_key unique (id)
) TABLESPACE pg_default;

create index IF not exists idx_conv_servir_departamento on public.convocatorias_servir using btree (departamento) TABLESPACE pg_default;

create index IF not exists idx_conv_servir_fecha_fin on public.convocatorias_servir using btree (fecha_fin) TABLESPACE pg_default;

create index IF not exists idx_conv_servir_activo on public.convocatorias_servir using btree (activo) TABLESPACE pg_default
where
  (activo = true);

create index IF not exists idx_convocatorias_carreras on public.convocatorias_servir using gin (carreras) TABLESPACE pg_default;

create index IF not exists idx_convocatorias_nivel_estudios on public.convocatorias_servir using gin (nivel_estudios_id) TABLESPACE pg_default;

create trigger trg_convocatorias_servir_updated_at BEFORE
update on convocatorias_servir for EACH row
execute FUNCTION set_updated_at ();

por carreras y nivel de estudios? y el departemto pues es un label entonces hacer el cruce con departamentos create table public.departamentos (
  codigo character varying(10) not null,
  label text not null,
  constraint departamentos_pkey primary key (codigo)
) TABLESPACE pg_default; 