"""
scraper_servir.py
Navegación con Playwright: extrae trabajos de SERVIR y guarda en convocatorias.json

Uso:
    python scraper_servir.py
"""

import json
import time
import random
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

from parser_servir import parse_jobs_on_page, parse_docx
from insertar_data import insertar
from clasificar_formacion import clasificar

BASE_URL  = "https://app.servir.gob.pe/DifusionOfertasExterno/faces/consultas/ofertas_laborales.xhtml"
TEMP_DIR  = Path("servir_temp")
OUT_FILE  = Path("convocatorias.json")
MAX_PAGES = 223
  # None para las 223 páginas completas

TEMP_DIR.mkdir(exist_ok=True)


# ──────────────────────────────────────────────
# Helpers de navegación
# ──────────────────────────────────────────────

def esperar_libre(p, timeout=30000):
    """Espera que el modal de carga PrimeFaces desaparezca."""
    try:
        p.wait_for_selector("#j_idt86_modal", state="hidden", timeout=timeout)
    except Exception:
        pass


def _paginar(p, timeout=30000):
    """Hace click en Sig. y espera que los cards se rendericen. Retorna False si no hay más páginas."""
    btn = p.query_selector("button.btn-paginator.position-icon-right:not([disabled])")
    if not btn:
        return False
    esperar_libre(p)
    with p.expect_response(
        lambda r: "ofertas_laborales.xhtml" in r.url and r.request.method == "POST",
        timeout=timeout
    ):
        btn.click()
    p.wait_for_selector("div.cuadro-vacantes", timeout=timeout)
    esperar_libre(p)
    return True


# ──────────────────────────────────────────────
# Descarga del Word
# ──────────────────────────────────────────────

def descargar_word(detail_page, job_id: str) -> Path | None:
    try:
        btn = detail_page.query_selector("button[id='frmDetaOferLabo:j_idt50']")
        if not btn:
            btn = detail_page.query_selector("button[title='Convocatoria en Word']")
        if not btn:
            return None

        esperar_libre(detail_page)
        dest = TEMP_DIR / f"{job_id}.docx"

        with detail_page.expect_download(timeout=30000) as dl_info:
            btn.click()

        time.sleep(random.uniform(0.8, 1.5))
        dl_info.value.save_as(str(dest))
        time.sleep(random.uniform(0.3, 0.7))
        return dest

    except Exception as e:
        print(f"    [!] Error descargando Word: {e}")
        return None


# ──────────────────────────────────────────────
# Scraping principal
# ──────────────────────────────────────────────

def scrape_servir() -> list[dict]:
    all_jobs = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--disable-blink-features=AutomationControlled"],
        )
        context = browser.new_context(
            locale="es-PE",
            timezone_id="America/Lima",
            viewport={"width": 1366, "height": 768},
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/124.0.6367.155 Safari/537.36"
            ),
            extra_http_headers={
                "Accept-Language": "es-PE,es;q=0.9,en;q=0.8",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
                "Sec-Fetch-Site": "same-origin",
                "Sec-Fetch-Mode": "navigate",
                "Sec-Fetch-Dest": "document",
                "Upgrade-Insecure-Requests": "1",
            },
        )
        # Ocultar navigator.webdriver
        context.add_init_script(
            "Object.defineProperty(navigator, 'webdriver', { get: () => undefined })"
        )
        page = context.new_page()

        print(f"[*] Cargando {BASE_URL}")
        page.goto(BASE_URL, wait_until="networkidle", timeout=60000)
        page.wait_for_selector("div.cuadro-vacantes", timeout=30000)

        page_num = 1

        while True:
            print(f"\n[Página {page_num}] Parseando listado...")
            jobs = parse_jobs_on_page(page)

            # Reintento si la página llegó vacía (render incompleto del portal)
            if not jobs:
                print(f"  [!] Página vacía — esperando y reintentando...")
                time.sleep(random.uniform(2.5, 4.0))
                esperar_libre(page)
                jobs = parse_jobs_on_page(page)

            print(f"  → {len(jobs)} trabajos encontrados")

            for job in jobs:
                idx = job["index"]
                print(f"  [+] {job['puesto']} - {job['entidad']}")

                try:
                    detail_page = context.new_page()
                    detail_page.goto(BASE_URL, wait_until="networkidle", timeout=60000)
                    detail_page.wait_for_selector("div.cuadro-vacantes", timeout=30000)
                    esperar_libre(detail_page)

                    # Navegar hasta la página correcta en la tab de detalle
                    for _ in range(page_num - 1):
                        if not _paginar(detail_page):
                            break

                    # Click Ver más
                    ver_mas = detail_page.query_selector(
                        f"button[id*='idPnlRepeatPuestos:{idx}:j_idt71']"
                    )
                    if not ver_mas:
                        all_btns = detail_page.query_selector_all("button[title='¡Ver más!']")
                        if idx < len(all_btns):
                            ver_mas = all_btns[idx]

                    if ver_mas:
                        esperar_libre(detail_page)
                        ver_mas.click()
                        detail_page.wait_for_load_state("networkidle", timeout=30000)
                        esperar_libre(detail_page)

                        docx_path = descargar_word(detail_page, job["id"])
                        if docx_path and docx_path.exists():
                            job["detalle"] = parse_docx(docx_path)
                            docx_path.unlink()
                            if job["detalle"].get("servir_id"):
                                job["id"] = job["detalle"]["servir_id"]
                        else:
                            print(f"    [!] No se pudo descargar Word")
                    else:
                        print(f"    [!] Botón Ver más no encontrado (idx={idx})")

                    detail_page.close()
                    time.sleep(random.uniform(0.4, 1.0))

                except PWTimeout:
                    print(f"    [!] Timeout: {job['puesto']}")
                    try:
                        detail_page.close()
                    except Exception:
                        pass
                except Exception as e:
                    print(f"    [!] Error: {e}")
                    try:
                        detail_page.close()
                    except Exception:
                        pass

            # Insertar página en Supabase inmediatamente
            jobs_limpios = [{k: v for k, v in j.items() if k != "index"} for j in jobs]
            insertar(jobs_limpios)

            # Clasificar con IA los registros recién insertados
            ids_pagina = [j["id"] for j in jobs_limpios if j.get("id")]
            clasificar(servir_ids=ids_pagina)

            all_jobs.extend(jobs)

            if MAX_PAGES and page_num >= MAX_PAGES:
                print(f"\n[*] Límite de {MAX_PAGES} páginas alcanzado.")
                break

            if not _paginar(page):
                print("[*] No hay más páginas.")
                break

            page_num += 1
            print(f"  → Página principal: {page_num}")

        browser.close()

    print(f"\n[✓] Total scrapeados: {len(all_jobs)}")
    return all_jobs


# ──────────────────────────────────────────────
# Entry point
# ──────────────────────────────────────────────

if __name__ == "__main__":
    jobs = scrape_servir()

    # Limpiar campo interno 'index' antes de guardar
    for j in jobs:
        j.pop("index", None)

    # Guardar JSON intermedio (útil para debug)
    OUT_FILE.write_text(json.dumps(jobs, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[✓] JSON guardado en: {OUT_FILE.resolve()}")
