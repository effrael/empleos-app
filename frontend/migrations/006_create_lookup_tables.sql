-- ============================================================
-- MIGRATION 006: Tablas de referencia (carreras y departamentos)
--
-- Estas tablas almacenan los catálogos usados en el formulario
-- de onboarding y sirven como fuente de verdad para el matching con IA.
--
-- Son tablas públicas de solo lectura para usuarios autenticados.
-- ============================================================

-- ── Tabla: carreras ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.carreras (
  id      SMALLINT    PRIMARY KEY,   -- mismo valor numérico de lib/static.ts
  label   TEXT        NOT NULL
);

COMMENT ON TABLE  public.carreras       IS 'Catálogo de carreras profesionales y técnicas.';
COMMENT ON COLUMN public.carreras.id    IS 'Código numérico equivalente al value de CARRERAS en lib/static.ts.';
COMMENT ON COLUMN public.carreras.label IS 'Nombre legible de la carrera.';

-- ── Tabla: departamentos ────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.departamentos (
  codigo  CHAR(2)     PRIMARY KEY,   -- "00"–"25", codigos INEI
  label   TEXT        NOT NULL
);

COMMENT ON TABLE  public.departamentos        IS 'Catálogo de departamentos del Perú. "00" representa todo el país.';
COMMENT ON COLUMN public.departamentos.codigo IS 'Código INEI de 2 dígitos. "00" = Todo el país.';
COMMENT ON COLUMN public.departamentos.label  IS 'Nombre del departamento.';

-- ── RLS: lectura pública (cualquier usuario autenticado) ────
ALTER TABLE public.carreras     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "carreras: select authenticated"
  ON public.carreras FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "departamentos: select authenticated"
  ON public.departamentos FOR SELECT
  USING (auth.role() = 'authenticated');

-- ── Tabla: niveles_estudios ────────────────────────────────
CREATE TABLE IF NOT EXISTS public.niveles_estudios (
  id      SMALLINT    PRIMARY KEY,   -- mismo valor numérico de lib/static.ts
  label   TEXT        NOT NULL
);

COMMENT ON TABLE  public.niveles_estudios       IS 'Catálogo de niveles de estudios alcanzados.';
COMMENT ON COLUMN public.niveles_estudios.id    IS 'Código numérico equivalente al value de NIVELES_ESTUDIOS en lib/static.ts.';
COMMENT ON COLUMN public.niveles_estudios.label IS 'Descripción del nivel de estudios.';

ALTER TABLE public.niveles_estudios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "niveles_estudios: select authenticated"
  ON public.niveles_estudios FOR SELECT
  USING (auth.role() = 'authenticated');

-- ── Insertar niveles_estudios ───────────────────────────────
INSERT INTO public.niveles_estudios (id, label) VALUES
  (1,  'Personas con Primaria Completa'),
  (2,  'Personas con Secundaria Completa'),
  (3,  'Estudiantes Técnicos'),
  (4,  'Egresados Técnicos'),
  (5,  'Titulados Técnicos'),
  (6,  'Estudiantes Universitarios'),
  (7,  'Egresados Universitarios'),
  (8,  'Bachilleres'),
  (9,  'Titulado Universitarios'),
  (10, 'Estudios Pedagógicos'),
  (11, 'Miembros de las FF.AA. y PNP')
ON CONFLICT (id) DO NOTHING;

-- ── Insertar carreras ───────────────────────────────────────
INSERT INTO public.carreras (id, label) VALUES
  (1,   'ADMINISTRACION'),
  (56,  'ANTROPOLOGÍA'),
  (86,  'ARCHIVO'),
  (52,  'ARQUEOLOGÍA'),
  (34,  'ARQUITECTURA'),
  (88,  'BIBLIOTECOLOGÍA'),
  (55,  'BIOLOGÍA'),
  (123, 'CHOFER - CONDUCTOR'),
  (135, 'CIENCIAS MILITARES'),
  (90,  'CIENCIAS POLITICAS'),
  (12,  'COMPUTACION'),
  (21,  'COMUNICACIONES'),
  (2,   'CONTABILIDAD'),
  (3,   'DERECHO'),
  (51,  'DISEÑO GRÁFICO | AUDIOVISUAL'),
  (5,   'ECONOMIA | ING. ECONÓMICA'),
  (4,   'EDUCACION'),
  (8,   'ENFERMERIA'),
  (48,  'ESTADÍSTICA'),
  (43,  'FARMACIA | QUÍMICO FARMACEUTICO'),
  (140, 'FILOSOFÍA'),
  (96,  'FISIOTERAPIA Y REHABILITACION'),
  (127, 'GESTIÓN PÚBLICA'),
  (117, 'GINECOLOGIA'),
  (71,  'HISTORIA'),
  (121, 'INDUSTRIAS ALIMENTARIAS | ING. ALIMENTARIA'),
  (73,  'ING. AGROINDUSTRIAL'),
  (37,  'ING. AGRONÓMICA | AGRONOMIA'),
  (113, 'ING. AGRÍCOLA'),
  (47,  'ING. AMBIENTAL'),
  (19,  'ING. CIVIL'),
  (110, 'ING. DE MINAS'),
  (18,  'ING. DE SISTEMAS'),
  (115, 'ING. DE SOFTWARE'),
  (87,  'ING. DE TELECOMUNICACIONES | REDES'),
  (39,  'ING. DE TRANSPORTES'),
  (111, 'ING. ELECTRICA'),
  (29,  'ING. ELECTRÓNICA'),
  (125, 'ING. EMPRESARIAL'),
  (68,  'ING. FORESTAL'),
  (27,  'ING. FÍSICA'),
  (119, 'ING. GEOGRÁFICA | GEOGRAFÍA'),
  (120, 'ING. GEOLÓGICA | GEOLOGÍA'),
  (15,  'ING. INDUSTRIAL'),
  (11,  'ING. INFORMÁTICA'),
  (41,  'ING. MECATRÓNICA'),
  (40,  'ING. MECÁNICA'),
  (78,  'ING. METALÚRGICA'),
  (59,  'ING. PESQUERA'),
  (109, 'ING. PETROLERA'),
  (49,  'ING. QUÍMICA'),
  (112, 'ING. SANITARIA'),
  (128, 'INGENIERÍA COMERCIAL'),
  (138, 'INGENIERÍA DE HIGIENE Y SEGURIDAD INDUSTRIAL'),
  (134, 'INGENIERÍA DE MATERIALES'),
  (136, 'INGENIERÍA DE RECURSOS NATURALES RENOVABLES'),
  (139, 'INGENIERÍA DE SEGURIDAD INDUSTRIAL Y MINERA'),
  (137, 'INGENIERÍA DE SEGURIDAD Y SALUD EN EL TRABAJO'),
  (132, 'INGENIERÍA EN AGRONEGOCIOS'),
  (105, 'INGENIERÍA EN ENERGÍA'),
  (133, 'INGENIERÍA TEXTIL Y CONFECCIONES'),
  (104, 'LABORATORIO'),
  (58,  'LIMPIEZA'),
  (129, 'LITERATURA Y LINGUÍSTICA'),
  (14,  'MARKETING | PUBLICIDAD'),
  (9,   'MEDICINA'),
  (67,  'MEDICINA VETERINARIA'),
  (17,  'NEGOCIOS INTERNACIONALES'),
  (45,  'NUTRICIÓN'),
  (61,  'OBSTETRICIA'),
  (10,  'ODONTOLOGIA | DENTISTA'),
  (20,  'PERIODISMO'),
  (31,  'PSICOLOGÍA'),
  (131, 'RECURSOS HUMANOS'),
  (114, 'RELACIONES INDUSTRIALES'),
  (126, 'RELACIONES INTERNACIONALES'),
  (124, 'RELACIONES PÚBLICAS'),
  (22,  'SECRETARIA'),
  (53,  'SEGURIDAD | SERENAZGO'),
  (63,  'SOCIOLOGÍA'),
  (60,  'TOPOGRAFÍA'),
  (81,  'TRABAJO SOCIAL'),
  (130, 'TRADUCCIÓN E INTERPRETACIÓN'),
  (7,   'TURISMO | HOTELERIA'),
  (65,  'ZOOTECNIA | ING. ZOOTECNISTA')
ON CONFLICT (id) DO NOTHING;

-- ── Insertar departamentos ──────────────────────────────────
INSERT INTO public.departamentos (codigo, label) VALUES
  ('00', 'Todo el país'),
  ('01', 'Amazonas'),
  ('02', 'Áncash'),
  ('03', 'Apurímac'),
  ('04', 'Arequipa'),
  ('05', 'Ayacucho'),
  ('06', 'Cajamarca'),
  ('07', 'Callao'),
  ('08', 'Cusco'),
  ('09', 'Huancavelica'),
  ('10', 'Huánuco'),
  ('11', 'Ica'),
  ('12', 'Junín'),
  ('13', 'La Libertad'),
  ('14', 'Lambayeque'),
  ('15', 'Lima'),
  ('16', 'Loreto'),
  ('17', 'Madre de Dios'),
  ('18', 'Moquegua'),
  ('19', 'Pasco'),
  ('20', 'Piura'),
  ('21', 'Puno'),
  ('22', 'San Martín'),
  ('23', 'Tacna'),
  ('24', 'Tumbes'),
  ('25', 'Ucayali')
ON CONFLICT (codigo) DO NOTHING;
