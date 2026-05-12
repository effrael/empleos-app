"""
clasificar_formacion.py
Procesa la columna `formacion` de convocatorias_servir con IA (OpenAI)
y actualiza las columnas carreras[] y nivel_estudios_id[].

Uso:
    python clasificar_formacion.py              # procesa los sin clasificar
    python clasificar_formacion.py --limit 20   # procesa solo N registros
    python clasificar_formacion.py --rerun      # reprocesa todos
"""

import json
import os
import time
import unicodedata
import argparse
from pathlib import Path

import psycopg2
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / ".env")

DATABASE_URL = os.getenv("DATABASE_URL", "")
GPT_API_KEY  = os.getenv("GPT_API_KEY", "")
AI_MODEL     = os.getenv("AI_MODEL", "gpt-4.1-nano")
BATCH_SIZE   = 10


# ──────────────────────────────────────────────
# Normalización
# ──────────────────────────────────────────────

def normalizar(texto: str) -> str:
    """Elimina tildes y convierte a minúsculas."""
    nfkd      = unicodedata.normalize("NFD", str(texto))
    sin_tilde = "".join(c for c in nfkd if unicodedata.category(c) != "Mn")
    return sin_tilde.lower().strip()


# ──────────────────────────────────────────────
# Catálogo en memoria: { label_normalizado: id }
# ──────────────────────────────────────────────

def cargar_catalogo(cur, tabla: str) -> dict[str, int]:
    """Devuelve {label_normalizado: id}."""
    cur.execute(f"SELECT id, label FROM public.{tabla}")
    # row[0] = id (int), row[1] = label (str)
    return {normalizar(row[1]): int(row[0]) for row in cur.fetchall()}


# ──────────────────────────────────────────────
# Buscar o insertar
# ──────────────────────────────────────────────

def buscar_o_insertar(cur, tabla: str, label_ia: str, catalogo: dict[str, int]) -> int | None:
    """
    Busca label_ia (normalizado) dentro de los labels del catálogo.
    Si no lo encuentra → inserta el nuevo label y retorna el nuevo id.
    """
    if not label_ia or not label_ia.strip():
        return None

    label_norm = normalizar(label_ia)
    print(f"      [DB] Buscando en {tabla}: '{label_ia}' → normalizado: '{label_norm}'")

    # Buscar coincidencia en catálogo en memoria
    for label_db_norm, id_db in catalogo.items():
        if label_norm in label_db_norm or label_db_norm in label_norm:
            print(f"      [DB] Encontrado: '{label_db_norm}' → id={id_db}")
            return id_db

    print(f"      [DB] No encontrado en {tabla} — insertando nuevo registro")

    # No encontrado → insertar en la tabla
    cur.execute(f"SELECT COALESCE(MAX(id), 0) + 1 FROM public.{tabla}")
    nuevo_id = int(cur.fetchone()[0])

    cur.execute(
        f"INSERT INTO public.{tabla} (id, label) VALUES (%s, %s) ON CONFLICT DO NOTHING",
        (nuevo_id, label_ia.strip())
    )
    catalogo[label_norm] = nuevo_id
    print(f"      [DB] Insertado: id={nuevo_id}  '{label_ia.strip()}'")
    return nuevo_id


# ──────────────────────────────────────────────
# Llamada a OpenAI
# ──────────────────────────────────────────────

SYSTEM_PROMPT = """\
Eres un clasificador de convocatorias laborales peruanas del sector público (SERVIR).
Recibirás el texto de formación académica de una o varias convocatorias y debes extraer:
1. CARRERAS: lista de carreras o profesiones requeridas (puede ser una o varias).
2. NIVEL_ESTUDIOS: lista de grados académicos requeridos (puede ser uno o varios).

Responde SIEMPRE con un JSON con esta estructura, sin texto adicional:
{
  "resultados": [
    {
      "servir_id": "...",
      "carreras": ["nombre carrera 1", "nombre carrera 2"],
      "nivel_estudios": ["grado 1", "grado 2"]
    }
  ]
}

Reglas para CARRERAS:
- Extrae solo el nombre de la carrera o profesión (ej: "Psicología", "Trabajo Social", "Ingeniería de Sistemas").
- Si dice "o afines" incluye solo las carreras mencionadas explícitamente.
- Si el puesto NO requiere ninguna carrera específica (ej: limpieza, cocina, mantenimiento, chofer) devuelve carreras=["No aplica"].
- Si no se menciona carrera en el texto devuelve carreras=["No aplica"].

Reglas para NIVEL_ESTUDIOS:
- Extrae SOLO el grado académico, SIN incluir la carrera ni especialidad.
- Niveles válidos: "Secundaria incompleta", "Primaria completa", "Secundaria completa",
  "Estudiante técnico", "Egresado técnico", "Titulado técnico",
  "Estudiante universitario", "Egresado universitario", "Bachiller", "Titulado universitario".
- Ejemplos correctos: "Bachiller", "Egresado universitario", "Titulado técnico".
- Ejemplos INCORRECTOS: "Bachiller en Psicología", "Egresado en Sistemas" — NO incluyas la carrera.
- Incluye TODOS los niveles que el texto acepte (ej: "Bachiller o Titulado" → ambos).
- Si el puesto no exige estudios formales (ej: solo experiencia) devuelve nivel_estudios=["Secundaria incompleta"].
- Si no se menciona nivel de estudios devuelve nivel_estudios=["Secundaria incompleta"].
"""


def llamar_ia(client: OpenAI, batch: list[dict]) -> list[dict]:
    bloques = []
    for r in batch:
        bloques.append(
            f"servir_id: {r['servir_id']}\n"
            f"Puesto: {r['puesto']}\n"
            f"Formación: {r['formacion'] or 'No especificada'}"
        )

    contenido = "\n\n---\n\n".join(bloques)
    print(f"  [IA] Enviando {len(batch)} registros al modelo {AI_MODEL}...")

    response = client.chat.completions.create(
        model=AI_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user",   "content": contenido},
        ],
        temperature=0,
        response_format={"type": "json_object"},
    )

    texto = response.choices[0].message.content.strip()
    print(f"  [IA] Respuesta recibida ({len(texto)} chars):")
    print(f"  [IA] {texto[:300]}{'...' if len(texto) > 300 else ''}")

    parsed = json.loads(texto)

    # La respuesta viene como {"resultados": [...]}
    if "resultados" in parsed:
        return parsed["resultados"]
    # Fallback: buscar el primer array en el objeto
    for v in parsed.values():
        if isinstance(v, list):
            return v
    return []


# ──────────────────────────────────────────────
# Clasificación principal
# ──────────────────────────────────────────────

def clasificar(limit: int | None = None, rerun: bool = False, servir_ids: list[str] | None = None):
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL no configurada en .env")
    if not GPT_API_KEY:
        raise RuntimeError("GPT_API_KEY no configurada en .env")

    client = OpenAI(api_key=GPT_API_KEY)
    conn   = psycopg2.connect(DATABASE_URL)
    conn.autocommit = False

    try:
        with conn.cursor() as cur:
            # Cargar catálogos: {label_normalizado: id}
            catalogo_carreras = cargar_catalogo(cur, "carreras")
            catalogo_niveles  = cargar_catalogo(cur, "niveles_estudios")

            print(f"[*] Catálogo carreras: {len(catalogo_carreras)} entradas")
            print(f"[*] Catálogo niveles:  {len(catalogo_niveles)} entradas")

            # Registros a procesar
            where_null = "" if rerun else "AND carreras IS NULL"
            limit_sql  = f"LIMIT {limit}" if limit else ""

            if servir_ids:
                ids_placeholder = ",".join(["%s"] * len(servir_ids))
                cur.execute(f"""
                    SELECT servir_id, puesto, formacion
                    FROM public.convocatorias_servir
                    WHERE servir_id IN ({ids_placeholder}) {where_null}
                """, servir_ids)
            else:
                cur.execute(f"""
                    SELECT servir_id, puesto, formacion
                    FROM public.convocatorias_servir
                    WHERE activo = TRUE {where_null}
                    ORDER BY scraped_at DESC
                    {limit_sql}
                """)

            registros = [
                {"servir_id": r[0], "puesto": r[1], "formacion": r[2]}
                for r in cur.fetchall()
            ]

        if not registros:
            print("[*] No hay registros pendientes de clasificar.")
            return

        print(f"[*] {len(registros)} registros — modelo: {AI_MODEL} — batches de {BATCH_SIZE}")

        procesados = 0
        errores    = 0

        for i in range(0, len(registros), BATCH_SIZE):
            batch = registros[i : i + BATCH_SIZE]
            print(f"\n[Batch {i // BATCH_SIZE + 1}] {len(batch)} registros...")

            try:
                resultados = llamar_ia(client, batch)
            except Exception as e:
                print(f"  [!] Error IA: {e}")
                errores += len(batch)
                continue

            with conn.cursor() as cur:
                for res in resultados:
                    sid = res.get("servir_id")

                    # Resolver ids de carreras
                    carrera_ids = []
                    for label in (res.get("carreras") or []):
                        id_ = buscar_o_insertar(cur, "carreras", label, catalogo_carreras)
                        if id_ is not None:
                            carrera_ids.append(id_)

                    # Resolver ids de nivel_estudios
                    nivel_ids = []
                    for label in (res.get("nivel_estudios") or []):
                        id_ = buscar_o_insertar(cur, "niveles_estudios", label, catalogo_niveles)
                        if id_ is not None:
                            nivel_ids.append(id_)

                    cur.execute("""
                        UPDATE public.convocatorias_servir
                        SET carreras          = %s,
                            nivel_estudios_id = %s,
                            updated_at        = NOW()
                        WHERE servir_id = %s
                    """, (
                        carrera_ids if carrera_ids else None,
                        nivel_ids   if nivel_ids   else None,
                        sid,
                    ))

                    print(f"  [✓] {sid}")
                    print(f"      carreras={carrera_ids}  niveles={nivel_ids}")

            conn.commit()
            procesados += len(batch)
            time.sleep(1)  # evita rate limit de OpenAI

        print(f"\n[✓] Procesados: {procesados} | Errores: {errores}")

    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()


# ──────────────────────────────────────────────
# Entry point
# ──────────────────────────────────────────────

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=None)
    parser.add_argument("--rerun", action="store_true")
    args = parser.parse_args()

    clasificar(limit=args.limit, rerun=args.rerun)
