"""
insertar_data.py
Lee convocatorias.json e inserta/actualiza en Supabase (tabla convocatorias_servir).

Uso:
    python insertar_data.py
    python insertar_data.py --archivo otra_ruta.json
"""

import json
import sys
import os
import re
from pathlib import Path
from datetime import datetime

import psycopg2
import psycopg2.extras
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / ".env")

DATABASE_URL = os.getenv("DATABASE_URL", "")
JSON_FILE    = Path("convocatorias.json")


# ──────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────

def _parse_fecha(texto: str):
    """Convierte 'DD/MM/YYYY' a objeto date o None."""
    if not texto:
        return None
    try:
        return datetime.strptime(texto.strip(), "%d/%m/%Y").date()
    except ValueError:
        return None


def _parse_vacantes(texto: str):
    """Extrae el número de vacantes o retorna None."""
    if not texto:
        return None
    m = re.search(r"\d+", texto)
    return int(m.group()) if m else None


def _aplanar(job: dict) -> dict:
    """Convierte el job del JSON al formato de la tabla."""
    det = job.get("detalle") or {}
    return {
        "servir_id":         job.get("id", ""),
        "puesto":            job.get("puesto", ""),
        "entidad":           job.get("entidad", ""),
        "departamento":      job.get("departamento", ""),
        "num_convocatoria":  job.get("num_convocatoria", ""),
        "vacantes":          _parse_vacantes(job.get("vacantes", "")),
        "remuneracion":      job.get("remuneracion", ""),
        "fecha_inicio":      _parse_fecha(job.get("fecha_inicio", "")),
        "fecha_fin":         _parse_fecha(job.get("fecha_fin", "")),
        "experiencia":       det.get("experiencia", ""),
        "formacion":         det.get("formacion", ""),
        "especializacion":   det.get("especializacion", ""),
        "conocimiento":      det.get("conocimiento", ""),
        "competencias":      det.get("competencias", ""),
        "link_convocatoria": det.get("link_convocatoria", ""),
    }


# ──────────────────────────────────────────────
# Inserción en bloque
# ──────────────────────────────────────────────

INSERT_SQL = """
INSERT INTO public.convocatorias_servir (
    servir_id, puesto, entidad, departamento, num_convocatoria,
    vacantes, remuneracion, fecha_inicio, fecha_fin,
    experiencia, formacion, especializacion, conocimiento, competencias,
    link_convocatoria
) VALUES (
    %(servir_id)s, %(puesto)s, %(entidad)s, %(departamento)s, %(num_convocatoria)s,
    %(vacantes)s, %(remuneracion)s, %(fecha_inicio)s, %(fecha_fin)s,
    %(experiencia)s, %(formacion)s, %(especializacion)s, %(conocimiento)s, %(competencias)s,
    %(link_convocatoria)s
)
ON CONFLICT (servir_id) DO UPDATE SET
    puesto            = EXCLUDED.puesto,
    entidad           = EXCLUDED.entidad,
    departamento      = EXCLUDED.departamento,
    num_convocatoria  = EXCLUDED.num_convocatoria,
    vacantes          = EXCLUDED.vacantes,
    remuneracion      = EXCLUDED.remuneracion,
    fecha_inicio      = EXCLUDED.fecha_inicio,
    fecha_fin         = EXCLUDED.fecha_fin,
    experiencia       = EXCLUDED.experiencia,
    formacion         = EXCLUDED.formacion,
    especializacion   = EXCLUDED.especializacion,
    conocimiento      = EXCLUDED.conocimiento,
    competencias      = EXCLUDED.competencias,
    link_convocatoria = EXCLUDED.link_convocatoria,
    updated_at        = NOW();
"""


def insertar(jobs: list[dict]) -> tuple[int, int]:
    """Inserta/actualiza en bloque. Retorna (insertados, errores)."""
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL no configurada en .env")

    registros = []
    saltados  = 0

    for job in jobs:
        row = _aplanar(job)
        if not row["servir_id"] or not row["puesto"]:
            saltados += 1
            continue
        registros.append(row)

    if not registros:
        print("[!] Sin registros válidos para insertar.")
        return 0, saltados

    conn = psycopg2.connect(DATABASE_URL)
    conn.autocommit = False

    try:
        with conn.cursor() as cur:
            psycopg2.extras.execute_batch(cur, INSERT_SQL, registros, page_size=100)
        conn.commit()
        print(f"[✓] {len(registros)} registros insertados/actualizados.")
        if saltados:
            print(f"[!] {saltados} registros saltados (sin servir_id o puesto).")
        return len(registros), saltados
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()


# ──────────────────────────────────────────────
# Entry point
# ──────────────────────────────────────────────

if __name__ == "__main__":
    archivo = Path(sys.argv[1]) if len(sys.argv) > 1 else JSON_FILE

    if not archivo.exists():
        print(f"[!] Archivo no encontrado: {archivo}")
        sys.exit(1)

    jobs = json.loads(archivo.read_text(encoding="utf-8"))
    print(f"[*] {len(jobs)} registros leídos de {archivo}")

    # Solo insertar los primeros 10 como prueba si se pasa --test
    if "--test" in sys.argv:
        jobs = jobs[:10]
        print(f"[*] Modo test: insertando solo {len(jobs)} registros")

    insertar(jobs)
