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
        text = article.get_text("\n", strip=True)
        lines = [ln.strip() for ln in text.split("\n") if ln.strip()]
        titulo = lines[0] if lines else ""

        link = article.select_one("a")
        url = link.get("href", "") if link else ""
        if url and not url.startswith("http"):
            url = f"{settings.scraper_base_url}{url if url.startswith('/') else '/' + url}"

        if not url or not titulo:
            continue

        # Entidad: texto en bold dentro de puesto-det
        ent_node = article.select_one(".puesto-det p")
        entidad = ent_node.get_text(strip=True) if ent_node else ""

        # Requisito: texto del <p> que contiene icon-grado
        requisito = ""
        icon_grado = article.select_one("span.icon-grado")
        if icon_grado and icon_grado.parent:
            requisito = icon_grado.parent.get_text(strip=True)

        sueldo_match = re.search(r"(\d+\s*soles)", text, re.IGNORECASE)
        sueldo = sueldo_match.group(1) if sueldo_match else ""

        fecha_match = re.search(r"Finaliza el\s*([\d/]+)", text, re.IGNORECASE)
        fecha_cierre = fecha_match.group(1) if fecha_match else ""

        results.append({
            "titulo": titulo,
            "entidad": entidad,
            "sueldo": sueldo,
            "fecha_cierre": fecha_cierre,
            "url": url,
            "requisito": requisito,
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
