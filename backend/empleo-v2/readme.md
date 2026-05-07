# Empleo Personalizado — Backend Python

# Inicio del proyecto

py -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

## Qué es esto

Backend que scrapea convocatorias de trabajo del sitio [convocatoriasdetrabajo.com](https://www.convocatoriasdetrabajo.com), evalúa con IA (GPT-4o-mini) si el usuario califica según su perfil, y guarda los resultados en Supabase (Postgres). Reemplaza un workflow de n8n de 44 nodos que era inestable.

## Stack

- **Python 3.14** (Windows)
- **FastAPI** + **uvicorn** (servidor HTTP)
- **httpx** (cliente HTTP síncrono para scraping)
- **BeautifulSoup4** + **lxml** (parsing HTML)
- **psycopg2-binary** (Postgres)
- **OpenAI SDK** (GPT-4o-mini para evaluar postulaciones)
- **python-dotenv** (variables de entorno)
- **Supabase** (auth + Postgres + Realtime)

## Estructura de archivos

```
empleo-v3/
├── app/
│   ├── __init__.py
│   ├── main.py                    # FastAPI entry point, endpoint POST /procesar
│   ├── config.py                  # Lee variables de .env
│   ├── db/
│   │   ├── __init__.py
│   │   └── database.py            # Todas las queries a Postgres (psycopg2)
│   ├── scraper/
│   │   ├── __init__.py
│   │   ├── http_client.py         # Cliente httpx compartido
│   │   ├── listing.py             # Scrapea listados de convocatorias
│   │   └── detail.py              # Scrapea detalle de cada trabajo
│   ├── ai/
│   │   ├── __init__.py
│   │   └── evaluator.py           # Llama a GPT para evaluar si califica
│   └── services/
│       ├── __init__.py
│       ├── user_service.py        # Valida token Supabase + construye perfil
│       └── orchestrator.py        # Orquesta todo el flujo (archivo principal)
├── requirements.txt
└── .env
```

## Flujo completo (orchestrator.py)

```
POST /procesar (Header: Authorization: Bearer <jwt-supabase>)
│
├─ PASO 1: Validar token
│   → GET supabase.co/auth/v1/user
│   → Si no tiene $json.id → 401
│
├─ PASO 2: Construir perfil del usuario
│   → GET user_onboarding (carrera, estudios, experiencia, ubicaciones)
│   → GET departamentos (códigos de ubicación)
│   → GET carreras (nombre de carrera para query de búsqueda)
│   → GET niveles_estudios
│   → Arma dict con: usuario_estudio, usuario_carrera, exp_pub, exp_priv,
│     ubicacion_codes, query_carrera
│
├─ PASO 3: Scrapear listados por ubicación
│   → Por cada ubicación (departamento):
│     → GET convocatoriasdetrabajo.com/buscar-empleo.php?q={carrera}&dep={code}&sort=1-id
│     → Detecta total de páginas (paginación con ?page=N)
│     → Extrae de cada <article class="puesto">:
│       - titulo: texto del <h3 a>
│       - url: href del <a>
│       - entidad: primer <p> con font-weight:bold
│       - requisito: texto del <p> que contiene <span class="icon-grado">
│       - ubicacion: texto después de <span class="icon-mapa1">, antes del |
│       - sueldo: número antes de "soles" después de <span class="icon-moneda">
│       - num_plazas: número después de "N° plazas:"
│       - fecha_cierre: fecha dd/mm/yyyy después de <span class="icon-calendario">
│     → Filtra los que ya existen en DB (por url + user_id)
│     → INSERT en trabajos_efrael con estado=false, revisado_ai=false
│     → fecha_cierre se formatea de dd/mm/yyyy → yyyy-mm-dd para columna DATE
│
├─ PASO 4: Evaluar con IA (GPT-4o-mini)
│   → SELECT trabajos con revisado_ai=false AND user_id=X
│   → Por cada trabajo:
│     → Manda el requisito + perfil del usuario a GPT
│     → GPT responde JSON: {"califica": true/false, "motivo": "..."}
│     → UPDATE revisado_ai=true, estado=true(califica)/false(no califica)
│   → Si no tiene requisito → estado=false, revisado_ai=true
│
├─ PASO 5: Scrapear detalles (solo los que califican)
│   → SELECT trabajos con estado=true, revisado_ai=true, sin detalle
│   → Por cada trabajo:
│     → GET la URL del trabajo
│     → Parsea secciones por <h2> (requisitos, condiciones, etc)
│     → Extrae: detalles (jsonb), sueldo, plazos, logo_entidad
│     → INSERT en detalles_trabajos
│
└─ Responde JSON con stats
```

## Base de datos (Supabase Postgres)

### trabajos_efrael

```sql
create table public.trabajos_efrael (
  id uuid not null default gen_random_uuid(),
  titulo character varying(255) not null,
  url text not null,
  entidad character varying(100) not null,
  requisito text default '',
  ubicacion text default '',
  sueldo text default '',
  num_plazas integer default null,
  fecha_limite date default null,
  revisado_ai boolean default false,
  estado boolean default false,
  user_id uuid not null,
  created_at timestamp default CURRENT_TIMESTAMP,
  constraint trabajos_efrael_pkey primary key (id),
  constraint trabajos_efrael_url_user_unique unique (url, user_id)
);
```

Campos clave:

- `estado`: true = califica para el usuario, false = no califica o pendiente
- `revisado_ai`: true = ya fue evaluado por GPT, false = pendiente
- `user_id`: cada usuario tiene sus propios resultados
- `requisito`: texto extraído de icon-grado, se usa como input para GPT
- `fecha_limite`: DATE, NULL cuando no hay fecha (frontend muestra "No especifica")

### detalles_trabajos

```sql
create table public.detalles_trabajos (
  id uuid not null default gen_random_uuid(),
  requisitos jsonb,
  remuneracion character varying(100),
  fecha_limite date,
  trabajo_id uuid not null,
  plazos character varying,
  logo text,
  created_at timestamp default CURRENT_TIMESTAMP,
  constraint detalles_trabajos_pkey primary key (id),
  constraint detalles_trabajos_trabajo_id_unique unique (trabajo_id)
);
```

Solo se crea detalle para trabajos donde `estado=true` (los que califican).

## Variables de entorno (.env)

```env
DATABASE_URL=postgresql://postgres.xxx:PASSWORD@aws-0-region.pooler.supabase.com:6543/postgres
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJhbG...
GPT_API_KEY=sk-...
AI_MODEL=gpt-4o-mini
SCRAPER_CONCURRENCY=5
SCRAPER_TIMEOUT=30
LOG_LEVEL=INFO
```

IMPORTANTE:

- DATABASE_URL debe usar el **Transaction pooler** de Supabase (puerto 6543), NO la conexión directa (puerto 5432)
- SUPABASE_URL debe incluir `https://`

## Cómo correr

```bash
pip install -r requirements.txt
py -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Endpoint

```
POST http://localhost:8000/procesar
Header: Authorization: Bearer <jwt-supabase>
```

Actualmente es sincrónico (espera a que termine todo). Pendiente: cambiar a background con threading para respuesta inmediata.

## Frontend (Supabase Realtime)

El frontend escucha inserciones en `detalles_trabajos` para mostrar resultados en tiempo real:

```javascript
supabase
  .channel("detalles")
  .on(
    "postgres_changes",
    { event: "INSERT", schema: "public", table: "detalles_trabajos" },
    async (payload) => {
      const { data } = await supabase
        .from("trabajos_efrael")
        .select("*, detalles_trabajos(*)")
        .eq("id", payload.new.trabajo_id)
        .single();
      if (data && data.estado === true) {
        setTrabajos((prev) => [...prev, data]);
      }
    },
  )
  .subscribe();
```

## Lógica de negocio importante

1. **No se hace fetch duplicado**: antes de insertar, se consultan las URLs existentes del usuario. ON CONFLICT (url, user_id) DO NOTHING.

2. **La IA solo evalúa una vez**: revisado_ai=true impide que se vuelva a evaluar. Si quieres re-evaluar, pon revisado_ai=false en la DB.

3. **Detalles solo para los que califican**: el paso 5 solo scrapea detalle de trabajos con estado=true. Si de 66 trabajos califican 10, solo hace 10 requests extra.

4. **Cada usuario tiene sus propios resultados**: el mismo trabajo puede existir para usuario A (califica) y usuario B (no califica) gracias al constraint UNIQUE(url, user_id).

5. **Fechas**: se formatean de dd/mm/yyyy → yyyy-mm-dd al insertar. Si no hay fecha, se guarda NULL. El frontend muestra "No especifica".

## Sitio web que se scrapea

- URL base: `https://www.convocatoriasdetrabajo.com`
- Listado: `/buscar-empleo.php?q={carrera}&dep={departamento}&sort=1-id`
- Paginación: `&page=N`
- Cada puesto es un `<article class="puesto">`
- Los datos se extraen por iconos CSS: `icon-grado` (requisito), `icon-mapa1` (ubicación), `icon-moneda` (sueldo), `icon-calendario` (fecha)

## Notas para modificaciones futuras

- Si el sitio cambia su HTML, editar `app/scraper/listing.py` (\_parse_jobs) y `app/scraper/detail.py` (fetch_job_detail)
- Si quieres cambiar el modelo de IA, editar AI_MODEL en .env y el prompt en `app/ai/evaluator.py`
- Si quieres agregar más campos al scraping, editar listing.py, database.py (INSERT) y la tabla en Supabase
- Si quieres hacer el proceso background, cambiar `app/main.py` para usar `threading.Thread`
- Todas las queries SQL son parametrizadas (%s), NO hay riesgo de SQL injection
  - SCRAPER_CONCURRENCY está configurado pero no implementado — el scraping es secuencial
  - El endpoint /cron/debug expone emails de todos los usuarios activos sin autenticación

##

1. En tu PC — tag y push: docker build -t efdve/empleo-backend:latest .
   docker login  
   docker push efdve/empleo-backend:latest

2. En Portainer (VPS) — pull y deploy:

- Containers → Add container
- Image: efdve/empleo-backend:latest
- Portainer lo descarga directo de Docker Hub

---

Si la imagen es privada, en Portainer debes agregar las credenciales de Docker  
 Hub en Registries primero. Si la dejas pública no necesitas nada extra.

## Deploy

1. Build y push (en tu PC):
   - docker build -t efdve/empleo-backend:latest .
   - docker push efdve/empleo-backend:latest

2. Subir empleo-backend.yaml al VPS (con FileZilla/WinSCP a /root/)
3. Desplegar en el VPS:
   - docker service update --image efdve/empleo-backend:latest --force empleo-backend_empleo-backend

4. Crear el DNS apit.yaagendo.com → 31.97.135.236 en tu proveedor de dominio.

## Logs en vps:

docker service logs empleo-backend_empleo-backend --tail 50
O para seguirlos en tiempo real:  
docker service logs empleo-backend_empleo-backend --follow
