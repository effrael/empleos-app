import re
import logging
import unicodedata
from bs4 import BeautifulSoup

from app.scraper.http_client import get_client

logger = logging.getLogger(__name__)


def _strip_accents(text: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFD", text)
        if unicodedata.category(c) != "Mn"
    )


def _clean_text(text: str) -> str:
    if not text:
        return ""
    text = re.sub(r"<[^>]+>", " ", text)
    text = text.replace("&nbsp;", " ").replace("&amp;", "&")
    return re.sub(r"\s+", " ", text).strip()


def _parse_sections(html_content: str) -> list:
    if not html_content:
        return []

    html_clean = re.sub(
        r"<(script|style|ins|iframe)[^>]*>[\s\S]*?</\1>",
        "", html_content, flags=re.IGNORECASE
    )
    html_clean = re.sub(r"<!--[\s\S]*?-->", "", html_clean)

    parts = re.split(r"<h2[^>]*>", html_clean, flags=re.IGNORECASE)
    secciones = []

    for part in parts[1:]:
        match = re.match(r"([\s\S]*?)</h2>([\s\S]*)", part, re.IGNORECASE)
        if not match:
            continue

        titulo = _clean_text(match.group(1))
        cuerpo = match.group(2)
        contenido = []

        for block in re.finditer(r"<(p|ul)[^>]*>([\s\S]*?)</\1>", cuerpo, re.IGNORECASE):
            tag = block.group(1).lower()
            inner = block.group(2)

            if tag == "p":
                txt = _clean_text(inner)
                if not txt:
                    continue
                kv = re.match(r"([^:]+):\s*(.+)", txt)
                if kv and len(kv.group(1)) < 80:
                    contenido.append({"tipo": "clave_valor", "clave": kv.group(1).strip(), "valor": kv.group(2).strip()})
                else:
                    contenido.append({"tipo": "texto", "valor": txt})
            elif tag == "ul":
                items = [_clean_text(i) for i in re.findall(r"<li[^>]*>([\s\S]*?)</li>", inner, re.IGNORECASE)]
                items = [i for i in items if i]
                if items:
                    contenido.append({"tipo": "lista", "items": items})

        secciones.append({"seccion": titulo, "contenido": contenido})

    return secciones


def fetch_job_detail(url: str) -> dict:
    client = get_client()
    resp = client.get(url)
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "lxml")

    entidad_node = soup.select_one(".contenido h1 span")
    entidad = entidad_node.get_text(strip=True) if entidad_node else ""
    entidad = re.sub(r"^Convocatoria\s*", "", entidad, flags=re.IGNORECASE).strip()

    name_node = soup.select_one(".contenido h1")
    name_proceso = name_node.get_text(strip=True) if name_node else ""

    logo_node = soup.select_one(".oferta__group .oferta__content__image picture img")
    logo_entidad = logo_node.get("src", "") if logo_node else ""

    detalles_node = soup.select_one("div.contenido")
    detalles_html = str(detalles_node) if detalles_node else ""

    plazos_node = soup.select_one("div.como-postular p")
    plazos = plazos_node.get_text(strip=True) if plazos_node else ""

    secciones = _parse_sections(detalles_html)

    # Extraer requisitos como texto plano para la IA
    requisitos_texto = ""
    req_section = next((s for s in secciones if s["seccion"].lower() == "requisitos"), None)
    if req_section:
        for item in req_section["contenido"]:
            if item["tipo"] == "clave_valor":
                requisitos_texto += f"{item['clave']} {item['valor']}\n"
            elif item["tipo"] == "texto":
                requisitos_texto += f"{item['valor']}\n"
            elif item["tipo"] == "lista":
                for it in item["items"]:
                    requisitos_texto += f"- {it}\n"

    # Extraer sueldo
    sueldo = ""
    cond_section = next(
        (s for s in secciones if _strip_accents(s["seccion"].lower()) == "condiciones del contrato"), None
    )
    if cond_section:
        for item in cond_section["contenido"]:
            if item["tipo"] == "clave_valor" and "remuneracion" in _strip_accents(item["clave"].lower()):
                sueldo = item["valor"]
                break

    return {
        "entidad": entidad,
        "name_proceso": name_proceso,
        "logo_entidad": logo_entidad,
        "plazos": plazos,
        "detalles": secciones,
        "requisitos_texto": requisitos_texto.strip(),
        "sueldo": sueldo,
    }
