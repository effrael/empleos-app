import json
import logging
from typing import Optional
import psycopg2
import psycopg2.extras
from app.config import settings

logger = logging.getLogger(__name__)
_conn = None


def get_conn():
    global _conn
    if _conn is None or _conn.closed:
        _conn = psycopg2.connect(settings.database_url)
        _conn.autocommit = True
    return _conn


def close_conn():
    global _conn
    if _conn and not _conn.closed:
        _conn.close()
        _conn = None


def check_subscription(user_id: str) -> bool:
    """Retorna True si el usuario tiene suscripción activa y no vencida."""
    conn = get_conn()
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT 1 FROM public.subscriptions
            WHERE user_id = %s
              AND (
                (estado = 'activo' AND (fecha_expiracion IS NULL OR fecha_expiracion > NOW()))
                OR
                (estado = 'cancelado' AND fecha_expiracion > NOW())
              )
            LIMIT 1;
            """,
            (user_id,)
        )
        return cur.fetchone() is not None


def get_existing_urls(user_id: str) -> set:
    conn = get_conn()
    with conn.cursor() as cur:
        cur.execute("SELECT url FROM trabajos_efrael WHERE user_id = %s;", (user_id,))
        return {row[0] for row in cur.fetchall()}


def insert_jobs_batch(jobs: list, user_id: str, dep: str = "") -> int:
    valid = [
        j for j in jobs
        if j.get("url") and j.get("titulo")
        and j["url"] != "undefined" and j["titulo"] != "undefined"
    ]
    if not valid:
        return 0

    conn = get_conn()
    with conn.cursor() as cur:
        for j in valid:
            fecha_db = None
            if j.get("fecha_cierre"):
                try:
                    parts = j["fecha_cierre"].split("/")
                    if len(parts) == 3:
                        fecha_db = f"{parts[2]}-{parts[1]}-{parts[0]}"
                except Exception:
                    fecha_db = None

            cur.execute(
                """
                INSERT INTO trabajos_efrael
                  (titulo, url, entidad, requisito, ubicacion, sueldo, num_plazas, fecha_limite, revisado_ai, estado, user_id, dep)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, false, false, %s, %s)
                ON CONFLICT (url, user_id) DO NOTHING;
                """,
                (
                    j["titulo"],
                    j["url"],
                    j.get("entidad", ""),
                    j.get("requisito", ""),
                    j.get("ubicacion", ""),
                    j.get("sueldo", ""),
                    j.get("num_plazas"),
                    fecha_db,
                    user_id,
                    dep,
                )
            )
    return len(valid)


def get_pending_ai_review(user_id: str) -> list:
    conn = get_conn()
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(
            """
            SELECT id, url, titulo, entidad, requisito
            FROM trabajos_efrael
            WHERE revisado_ai = false AND user_id = %s;
            """,
            (user_id,)
        )
        return cur.fetchall()


def update_ai_review(trabajo_id: str, califica: bool) -> None:
    conn = get_conn()
    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE trabajos_efrael
            SET revisado_ai = true,
                estado = %s
            WHERE id = %s;
            """,
            (califica, trabajo_id)
        )


def get_pending_job_details(user_id: str) -> list:
    conn = get_conn()
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(
            """
            SELECT t.id, t.url, t.titulo
            FROM trabajos_efrael t
            WHERE t.estado = true
              AND t.revisado_ai = true
              AND t.user_id = %s
              AND NOT EXISTS (
                SELECT 1 FROM detalles_trabajos d WHERE d.trabajo_id = t.id
              );
            """,
            (user_id,)
        )
        return cur.fetchall()


def get_paid_users() -> list:
    """Retorna usuarios con suscripción activa: user_id, email, nombre."""
    conn = get_conn()
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(
            """
            SELECT s.user_id, u.email,
                   u.raw_user_meta_data->>'full_name' AS nombre
            FROM public.subscriptions s
            JOIN auth.users u ON u.id = s.user_id
            WHERE s.estado = 'activo'
              AND (s.fecha_expiracion IS NULL OR s.fecha_expiracion > NOW());
            """
        )
        return cur.fetchall()


def get_perfil_raw(user_id: str) -> Optional[dict]:
    """Lee onboarding + carrera + nivel_estudios + departamentos directo desde DB."""
    conn = get_conn()
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(
            "SELECT * FROM public.user_onboarding WHERE user_id = %s LIMIT 1;",
            (user_id,)
        )
        onboarding = cur.fetchone()
        if not onboarding:
            return None

        carrera_label = ""
        if onboarding.get("carrera"):
            cur.execute(
                "SELECT label FROM public.carreras WHERE id = %s LIMIT 1;",
                (onboarding["carrera"],)
            )
            row = cur.fetchone()
            carrera_label = row["label"] if row else ""

        nivel_label = ""
        if onboarding.get("nivel_estudios"):
            cur.execute(
                "SELECT label FROM public.niveles_estudios WHERE id = %s LIMIT 1;",
                (onboarding["nivel_estudios"],)
            )
            row = cur.fetchone()
            nivel_label = row["label"] if row else ""

        ubicacion_codes = onboarding.get("ubicacion") or []
        if isinstance(ubicacion_codes, str):
            ubicacion_codes = [ubicacion_codes]

        lugares = []
        if ubicacion_codes:
            cur.execute(
                "SELECT label FROM public.departamentos WHERE codigo = ANY(%s);",
                (ubicacion_codes,)
            )
            lugares = [r["label"] for r in cur.fetchall()]

        return {
            "carrera_label": carrera_label,
            "nivel_label": nivel_label,
            "ubicacion_codes": ubicacion_codes,
            "lugares": lugares,
            "exp_publica": onboarding.get("exp_publica") or {},
            "exp_privada": onboarding.get("exp_privada") or {},
        }


def count_qualifying_jobs(user_id: str) -> int:
    """Retorna el total de empleos que califican para el usuario."""
    conn = get_conn()
    with conn.cursor() as cur:
        cur.execute(
            "SELECT COUNT(*) FROM public.trabajos_efrael WHERE user_id = %s AND estado = true AND revisado_ai = true;",
            (user_id,)
        )
        return cur.fetchone()[0]


def get_all_qualifying_jobs(user_id: str, limit: int = 5) -> list:
    """Retorna los empleos que califican para el usuario, ordenados por fecha límite más próxima."""
    conn = get_conn()
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(
            """
            SELECT titulo, entidad, ubicacion, sueldo, fecha_limite
            FROM public.trabajos_efrael
            WHERE user_id = %s AND estado = true AND revisado_ai = true
            ORDER BY fecha_limite ASC NULLS LAST
            LIMIT %s;
            """,
            (user_id, limit)
        )
        return cur.fetchall()


def insert_job_detail(
    trabajo_id: str,
    requisitos: dict,
    remuneracion: str,
    fecha_limite: Optional[str],
    plazos: str,
    logo: str,
) -> None:
    conn = get_conn()
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO detalles_trabajos
              (requisitos, remuneracion, fecha_limite, trabajo_id, plazos, logo)
            VALUES (%s::jsonb, %s, %s, %s::uuid, %s, %s)
            ON CONFLICT (trabajo_id) DO UPDATE SET
              requisitos   = EXCLUDED.requisitos,
              remuneracion = EXCLUDED.remuneracion,
              fecha_limite = EXCLUDED.fecha_limite,
              plazos       = EXCLUDED.plazos,
              logo         = EXCLUDED.logo;
            """,
            (
                json.dumps(requisitos),
                remuneracion or "",
                fecha_limite,
                trabajo_id,
                plazos or "",
                logo or "",
            )
        )