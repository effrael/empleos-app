"""
parser_servir.py
Extracción de datos del listado (HTML) y del detalle (Word).
"""

import re
import hashlib
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET


def generar_id(puesto: str, entidad: str, num_convocatoria: str) -> str:
    """ID único determinístico — fallback si no viene servir_id del Word."""
    clave = f"{puesto.strip().upper()}|{entidad.strip().upper()}|{num_convocatoria.strip().upper()}"
    return hashlib.md5(clave.encode("utf-8")).hexdigest()


# ──────────────────────────────────────────────
# Parseo del listado (página HTML)
# ──────────────────────────────────────────────

def _get_text(element, selector: str) -> str:
    try:
        node = element.query_selector(selector)
        return node.inner_text().strip() if node else ""
    except Exception:
        return ""


def parse_jobs_on_page(page) -> list[dict]:
    cards = page.query_selector_all("div.cuadro-vacantes")
    jobs = []

    for i, card in enumerate(cards):
        puesto = _get_text(card, "div.titulo-vacante label")

        entidad_node = card.query_selector("div.nombre-entidad span.detalle-sp")
        entidad = entidad_node.inner_text().strip() if entidad_node else ""

        def get_field(label: str) -> str:
            spans = card.query_selector_all("span.sub-titulo")
            for span in spans:
                if label.lower() in span.inner_text().strip().lower():
                    parent = span.evaluate_handle("el => el.parentElement")
                    detalle = parent.query_selector("span.detalle-sp")
                    return detalle.inner_text().strip() if detalle else ""
            return ""

        ubicacion_raw = get_field("Ubicación")
        departamento = ubicacion_raw.split("-")[0].strip() if "-" in ubicacion_raw else ubicacion_raw

        num_convocatoria = get_field("Número de Convocatoria")
        vacantes         = get_field("Cantidad de Vacantes")
        remuneracion     = get_field("Remuneración")
        fecha_inicio     = get_field("Fecha Inicio")
        fecha_fin        = get_field("Fecha Fin")

        jobs.append({
            "id":               generar_id(puesto, entidad, num_convocatoria),
            "index":            i,
            "puesto":           puesto,
            "entidad":          entidad,
            "departamento":     departamento,
            "num_convocatoria": num_convocatoria,
            "vacantes":         vacantes,
            "remuneracion":     remuneracion,
            "fecha_inicio":     fecha_inicio,
            "fecha_fin":        fecha_fin,
            "detalle":          None,
        })

    return jobs


# ──────────────────────────────────────────────
# Parseo del detalle (Word)
# ──────────────────────────────────────────────

def _leer_filas_docx(path: Path) -> list[str]:
    NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

    with zipfile.ZipFile(path) as z:
        raw = z.read("word/document.xml").decode("utf-8", errors="replace")

    raw = re.sub(r"&(?!(?:amp|lt|gt|apos|quot|#\d+|#x[\da-fA-F]+);)", "&amp;", raw)

    root = ET.fromstring(raw)
    filas = []

    for tbl in root.iter(f"{NS}tbl"):
        for row in tbl.iter(f"{NS}tr"):
            for cell in row.iter(f"{NS}tc"):
                texto = "".join(t.text or "" for t in cell.iter(f"{NS}t"))
                texto = texto.strip().replace("\xa0", " ")
                if texto:
                    filas.append(texto)

    return filas


def parse_docx(path: Path) -> dict:
    detalle = {
        "servir_id":        "",
        "experiencia":      "",
        "formacion":        "",
        "especializacion":  "",
        "conocimiento":     "",
        "competencias":     "",
        "link_convocatoria": "",
    }

    filas = _leer_filas_docx(path)
    if not filas:
        return detalle

    campo_actual = None
    for fila in filas:
        fila_up = fila.upper()

        if fila_up.startswith("EXPERIENCIA:"):
            detalle["experiencia"] = fila[len("EXPERIENCIA:"):].strip()
            campo_actual = "experiencia"
        elif "FORMACIÓN ACADÉMICA" in fila_up or "FORMACION ACADEMICA" in fila_up:
            detalle["formacion"] = fila.split(":", 1)[-1].strip()
            campo_actual = "formacion"
        elif fila_up.startswith("ESPECIALIZACIÓN:") or fila_up.startswith("ESPECIALIZACION:"):
            detalle["especializacion"] = fila.split(":", 1)[-1].strip()
            campo_actual = "especializacion"
        elif fila_up.startswith("CONOCIMIENTO:"):
            detalle["conocimiento"] = fila[len("CONOCIMIENTO:"):].strip()
            campo_actual = "conocimiento"
        elif fila_up.startswith("COMPETENCIAS:"):
            detalle["competencias"] = fila[len("COMPETENCIAS:"):].strip()
            campo_actual = "competencias"
        elif fila_up.startswith("DETALLE:"):
            campo_actual = "link_convocatoria"
        elif fila_up.startswith("CÓDIGO:") or fila_up.startswith("CODIGO:"):
            detalle["servir_id"] = fila.split(":", 1)[-1].strip()
            campo_actual = None
        elif campo_actual == "link_convocatoria" and fila.startswith("http"):
            detalle["link_convocatoria"] = fila
            campo_actual = None
        elif campo_actual and fila and not any(
            fila_up.startswith(k) for k in (
                "CANTIDAD", "NÚMERO", "NUMERO", "REMUNER",
                "FECHA", "RESUMEN", "PUESTO:", "INSTITUC"
            )
        ):
            detalle[campo_actual] = (detalle[campo_actual] + " " + fila).strip()

    return detalle
