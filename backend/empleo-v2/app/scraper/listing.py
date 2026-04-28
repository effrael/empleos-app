import re
import logging
from bs4 import BeautifulSoup
from urllib.parse import urlencode

from app.scraper.http_client import get_client
from app.config import settings

logger = logging.getLogger(__name__)


def _build_url(query: str, departamento: str, page: int = 1) -> str:
    params = {"q": query, "dep": departamento, "sort": "1-id"}
    if page > 1:
        params["page"] = page
    return f"{settings.scraper_base_url}/buscar-empleo.php?{urlencode(params)}"


def _parse_total_pages(soup: BeautifulSoup) -> int:
    pagination = soup.select_one(".pagination ul")
    if not pagination:
        pagination = soup.select_one("section.pagination")
    if not pagination:
        return 1
    pages = {int(m) for m in re.findall(r"page=(\d+)", str(pagination))}
    return max(pages) if pages else 1


def _parse_jobs(soup: BeautifulSoup) -> list:
    articles = soup.select("article.puesto")
    results = []

    for article in articles:
        # Título
        link = article.select_one("h3 a")
        if not link:
            continue
        titulo = link.get_text(strip=True)
        url = link.get("href", "")
        if url and not url.startswith("http"):
            url = f"{settings.scraper_base_url}{url if url.startswith('/') else '/' + url}"
        if not url or not titulo:
            continue

        # Entidad: primer <p> con font-weight:bold
        ent_node = article.select_one(".puesto-det p[style]")
        entidad = ent_node.get_text(strip=True) if ent_node else ""

        # Requisito: <p> que contiene icon-grado
        requisito = ""
        icon_grado = article.select_one("span.icon-grado")
        if icon_grado and icon_grado.parent:
            requisito = icon_grado.parent.get_text(strip=True)

        # Ubicación: texto después de icon-mapa1, antes del |
        ubicacion = ""
        icon_mapa = article.select_one("span.icon-mapa1")
        if icon_mapa and icon_mapa.parent:
            texto_ubicacion = icon_mapa.parent.get_text(strip=True)
            if "|" in texto_ubicacion:
                ubicacion = texto_ubicacion.split("|")[0].strip()
            else:
                ubicacion = texto_ubicacion.strip()

        # Sueldo: texto después de icon-moneda, antes del |
        sueldo = ""
        icon_moneda = article.select_one("span.icon-moneda")
        if icon_moneda and icon_moneda.parent:
            texto_moneda = icon_moneda.parent.get_text(strip=True)
            sueldo_match = re.search(r"(\d+)\s*soles", texto_moneda, re.IGNORECASE)
            if sueldo_match:
                sueldo = sueldo_match.group(1)

        # N° plazas: buscar "N° plazas: X"
        num_plazas = None
        text_full = article.get_text()
        plazas_match = re.search(r"N°\s*plazas:\s*(\d+)", text_full)
        if plazas_match:
            num_plazas = int(plazas_match.group(1))

        # Fecha: texto después de icon-calendario
        fecha_cierre = ""
        icon_cal = article.select_one("span.icon-calendario")
        if icon_cal and icon_cal.parent:
            texto_fecha = icon_cal.parent.get_text(strip=True)
            fecha_match = re.search(r"(\d{2}/\d{2}/\d{4})", texto_fecha)
            if fecha_match:
                fecha_cierre = fecha_match.group(1)

        results.append({
            "titulo": titulo,
            "entidad": entidad,
            "requisito": requisito,
            "ubicacion": ubicacion,
            "sueldo": sueldo,
            "num_plazas": num_plazas,
            "fecha_cierre": fecha_cierre,
            "url": url,
        })

    return results


def fetch_all_jobs_for_location(query: str, departamento: str) -> list:
    client = get_client()
    all_jobs = []

    url = _build_url(query, departamento, 1)
    logger.info(f"Fetching: {url}")
    resp = client.get(url)
    resp.raise_for_status()

    soup = BeautifulSoup(resp.text, "lxml")
    all_jobs.extend(_parse_jobs(soup))
    total_pages = _parse_total_pages(soup)

    for page in range(2, total_pages + 1):
        url = _build_url(query, departamento, page)
        logger.info(f"Fetching: {url}")
        resp = client.get(url)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "lxml")
        all_jobs.extend(_parse_jobs(soup))

    logger.info(f"Departamento {departamento}: {len(all_jobs)} trabajos en {total_pages} página(s)")
    return all_jobs
