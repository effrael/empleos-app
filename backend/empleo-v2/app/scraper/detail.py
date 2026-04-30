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
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def _extract_links(tag) -> list:
    links = []
    for a in tag.find_all("a", href=True):
        href = a.get("href", "").strip()
        texto = a.get_text(strip=True)
        if href and texto and not href.startswith("/cdn-cgi/l/email-protection"):
            links.append({"texto": texto, "url": href})
    return links


def _extract_content(node, contenido):
    if node.name == "p":
        txt = _clean_text(node.get_text())
        links = _extract_links(node)
        if not txt:
            return
        kv = re.match(r"([^:]+):\s*(.+)", txt)
        if kv and len(kv.group(1)) < 80:
            item = {
                "tipo": "clave_valor",
                "clave": kv.group(1).strip(),
                "valor": kv.group(2).strip(),
            }
        else:
            item = {"tipo": "texto", "valor": txt}
        if links:
            item["links"] = links
        contenido.append(item)

    elif node.name == "ul":
        items = []
        for li in node.find_all("li", recursive=False):
            txt = _clean_text(li.get_text())
            links = _extract_links(li)
            if txt:
                li_item = {"texto": txt}
                if links:
                    li_item["links"] = links
                items.append(li_item)
        if items:
            contenido.append({"tipo": "lista", "items": items})

    elif node.name == "div":
        for child in node.children:
            if hasattr(child, "name") and child.name in ("p", "ul", "div"):
                _extract_content(child, contenido)


def _parse_sections(html_content: str) -> list:
    if not html_content:
        return []

    soup = BeautifulSoup(html_content, "lxml")

    for tag in soup.find_all(["script", "style", "ins", "iframe"]):
        tag.decompose()

    secciones = []

    SECCIONES_EXCLUIDAS = {"te sugerimos:", "te sugerimos"}

    for h2 in soup.find_all("h2"):
        titulo = h2.get_text(strip=True)
        if titulo.lower().strip() in SECCIONES_EXCLUIDAS:
            continue
        contenido = []

        for sibling in h2.find_next_siblings():
            if sibling.name == "h2":
                break
            if hasattr(sibling, "name") and sibling.name in ("p", "ul", "div"):
                _extract_content(sibling, contenido)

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
                    requisitos_texto += f"- {it['texto']}\n"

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
