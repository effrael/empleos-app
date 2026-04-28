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


def get_existing_urls() -> set:
    conn = get_conn()
    with conn.cursor() as cur:
        cur.execute("SELECT url FROM trabajos_efrael;")
        return {row[0] for row in cur.fetchall()}


def insert_jobs_batch(jobs: list) -> int:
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
                INSERT INTO trabajos_efrael (titulo, url, entidad, requisito, fecha_limite, revisado_ai, estado)
                VALUES (%s, %s, %s, %s, %s, false, false)
                ON CONFLICT (url) DO NOTHING;
                """,
                (j["titulo"], j["url"], j.get("entidad", ""), j.get("requisito", ""), fecha_db)
            )
    return len(valid)


def get_pending_ai_review() -> list:
    conn = get_conn()
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(
            """
            SELECT id, url, titulo, entidad, requisito
            FROM trabajos_efrael
            WHERE revisado_ai = false;
            """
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


def get_pending_job_details() -> list:
    conn = get_conn()
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(
            """
            SELECT t.id, t.url, t.titulo
            FROM trabajos_efrael t
            WHERE t.estado = true
              AND t.revisado_ai = true
              AND NOT EXISTS (
                SELECT 1 FROM detalles_trabajos d WHERE d.trabajo_id = t.id
              );
            """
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