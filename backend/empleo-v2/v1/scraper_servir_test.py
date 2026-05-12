"""
Script de prueba: Scraper SERVIR con Playwright
Guarda resultados en HTML básico para revisión.

Uso:
    pip install playwright beautifulsoup4
    playwright install chromium
    python scraper_servir_test.py
"""

import re
import time
import hashlib
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

TEMP_DIR = Path("servir_temp")
TEMP_DIR.mkdir(exist_ok=True)


def esperar_libre(p, timeout=30000):
    """Espera que el modal de carga de PrimeFaces desaparezca antes de interactuar."""
    try:
        p.wait_for_selector("#j_idt86_modal", state="hidden", timeout=timeout)
    except Exception:
        pass  # Si el modal no existe o ya desapareció, continuar


def generar_id(puesto: str, entidad: str, num_convocatoria: str) -> str:
    """ID único determinístico basado en los campos clave de la convocatoria."""
    clave = f"{puesto.strip().upper()}|{entidad.strip().upper()}|{num_convocatoria.strip().upper()}"
    return hashlib.md5(clave.encode("utf-8")).hexdigest()

BASE_URL = "https://app.servir.gob.pe/DifusionOfertasExterno/faces/consultas/ofertas_laborales.xhtml"
OUTPUT_DIR = Path("servir_output")
OUTPUT_DIR.mkdir(exist_ok=True)

MAX_PAGES = 3  # Cambiar a None para todas las páginas (223)


# ──────────────────────────────────────────────
# Parseo del listado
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

        # Extraer campos desde sub-titulo + detalle-sp
        def get_field(label: str) -> str:
            spans = card.query_selector_all("span.sub-titulo")
            for span in spans:
                if label.lower() in span.inner_text().strip().lower():
                    # El valor está en el siguiente span.detalle-sp del mismo div
                    parent = span.evaluate_handle("el => el.parentElement")
                    detalle = parent.query_selector("span.detalle-sp")
                    return detalle.inner_text().strip() if detalle else ""
            return ""

        ubicacion_raw = get_field("Ubicación")
        departamento = ubicacion_raw.split("-")[0].strip() if "-" in ubicacion_raw else ubicacion_raw

        num_convocatoria = get_field("Número de Convocatoria")
        vacantes = get_field("Cantidad de Vacantes")
        remuneracion = get_field("Remuneración")
        fecha_inicio = get_field("Fecha Inicio")
        fecha_fin = get_field("Fecha Fin")

        jobs.append({
            "id": generar_id(puesto, entidad, num_convocatoria),
            "index": i,
            "puesto": puesto,
            "entidad": entidad,
            "departamento": departamento,
            "num_convocatoria": num_convocatoria,
            "vacantes": vacantes,
            "remuneracion": remuneracion,
            "fecha_inicio": fecha_inicio,
            "fecha_fin": fecha_fin,
            "detalle": None,
        })

    return jobs


# ──────────────────────────────────────────────
# Parseo del detalle desde Word
# ──────────────────────────────────────────────

def _leer_filas_docx(path: Path) -> list[str]:
    """Lee el .docx directamente del ZIP, sanea el XML y extrae texto por celda."""
    NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

    with zipfile.ZipFile(path) as z:
        raw = z.read("word/document.xml").decode("utf-8", errors="replace")

    # Escapar & que no forman parte de una entidad XML válida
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
    """Extrae los campos del .docx descargado de SERVIR."""
    detalle = {
        "servir_id": "", "experiencia": "", "formacion": "",
        "especializacion": "", "conocimiento": "", "competencias": "",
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
            val = fila.split(":", 1)[-1].strip()
            detalle["formacion"] = val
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
            fila_up.startswith(k) for k in ("CANTIDAD", "NÚMERO", "NUMERO", "REMUNER", "FECHA", "RESUMEN", "PUESTO:", "INSTITUC")
        ):
            # Continuación de campo multilínea
            detalle[campo_actual] = (detalle[campo_actual] + " " + fila).strip()

    return detalle


def descargar_word(detail_page, job_id: str) -> Path | None:
    """Hace click en 'Convocatoria en Word' en la página de detalle y retorna la ruta del archivo."""
    try:
        word_btn = detail_page.query_selector("button[id='frmDetaOferLabo:j_idt50']")
        if not word_btn:
            word_btn = detail_page.query_selector("button[title='Convocatoria en Word']")
        if not word_btn:
            return None

        esperar_libre(detail_page)
        dest = TEMP_DIR / f"{job_id}.docx"

        with detail_page.expect_download(timeout=30000) as dl_info:
            word_btn.click()

        time.sleep(1)  # Esperar que el archivo se genere en servidor
        download = dl_info.value
        download.save_as(str(dest))
        time.sleep(0.5)  # Esperar escritura a disco
        return dest

    except Exception as e:
        print(f"    [!] Error descargando Word: {e}")
        return None


# ──────────────────────────────────────────────
# Scraping principal
# ──────────────────────────────────────────────

def scrape_servir():
    all_jobs = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            locale="es-PE",
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"
        )
        page = context.new_page()

        print(f"[*] Cargando {BASE_URL}")
        page.goto(BASE_URL, wait_until="networkidle", timeout=60000)

        page_num = 1

        while True:
            print(f"\n[Página {page_num}] Parseando listado...")
            jobs = parse_jobs_on_page(page)
            print(f"  → {len(jobs)} trabajos encontrados")

            # Ir al detalle de cada trabajo en una pestaña separada
            for job in jobs:
                idx = job["index"]
                print(f"  [+] {job['puesto']} - {job['entidad']}")

                try:
                    # Abrir página de detalle en una tab nueva para no perder el listado
                    detail_page = context.new_page()
                    detail_page.goto(BASE_URL, wait_until="networkidle", timeout=60000)
                    detail_page.wait_for_selector("div.cuadro-vacantes", timeout=30000)
                    esperar_libre(detail_page)

                    # Si no estamos en la página 1, navegar hasta la página correcta
                    for _ in range(page_num - 1):
                        sig = detail_page.query_selector(
                            "button.btn-paginator.position-icon-right:not([disabled])"
                        )
                        if not sig:
                            break
                        esperar_libre(detail_page)
                        with detail_page.expect_response(
                            lambda r: "ofertas_laborales.xhtml" in r.url and r.request.method == "POST",
                            timeout=30000
                        ):
                            sig.click()
                        detail_page.wait_for_selector("div.cuadro-vacantes", timeout=30000)
                        esperar_libre(detail_page)

                    # Buscar el botón "Ver más" del índice correspondiente
                    ver_mas_btn = detail_page.query_selector(
                        f"button[id*='idPnlRepeatPuestos:{idx}:j_idt71']"
                    )
                    if not ver_mas_btn:
                        all_btns = detail_page.query_selector_all("button[title='¡Ver más!']")
                        if idx < len(all_btns):
                            ver_mas_btn = all_btns[idx]

                    if ver_mas_btn:
                        esperar_libre(detail_page)
                        ver_mas_btn.click()
                        detail_page.wait_for_load_state("networkidle", timeout=30000)
                        esperar_libre(detail_page)

                        # Descargar Word y parsear
                        docx_path = descargar_word(detail_page, job["id"])
                        if docx_path and docx_path.exists():
                            job["detalle"] = parse_docx(docx_path)
                            docx_path.unlink()  # Borrar archivo temporal
                            if job["detalle"].get("servir_id"):
                                job["id"] = job["detalle"]["servir_id"]
                        else:
                            print(f"    [!] No se pudo descargar Word")
                    else:
                        print(f"    [!] No se encontró botón Ver más para índice {idx}")

                    detail_page.close()
                    time.sleep(0.5)

                except PWTimeout:
                    print(f"    [!] Timeout en detalle de {job['puesto']}")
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

            all_jobs.extend(jobs)

            # Verificar si hay más páginas
            if MAX_PAGES and page_num >= MAX_PAGES:
                print(f"\n[*] Límite de {MAX_PAGES} páginas alcanzado.")
                break

            # Hacer click en "Sig." — esperar la respuesta AJAX de red
            try:
                sig_btn = page.query_selector(
                    "button.btn-paginator.position-icon-right:not([disabled])"
                )
                if not sig_btn:
                    print("[*] No hay más páginas.")
                    break

                esperar_libre(page)
                with page.expect_response(
                    lambda r: "ofertas_laborales.xhtml" in r.url and r.request.method == "POST",
                    timeout=30000
                ):
                    sig_btn.click()

                page.wait_for_selector("div.cuadro-vacantes", timeout=30000)
                esperar_libre(page)
                page_num += 1
                print(f"  → Navegando a página {page_num}")
            except Exception as e:
                print(f"[!] Error navegando a siguiente página: {e}")
                break

        browser.close()

    print(f"\n[✓] Total trabajos scrapeados: {len(all_jobs)}")
    return all_jobs


# ──────────────────────────────────────────────
# Generar HTML de salida
# ──────────────────────────────────────────────
 
def generar_html(jobs: list[dict]):
    filas = []
    for j in jobs:
        det = j.get("detalle") or {}

        def esc(v):
            return str(v).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;") if v else ""

        fila = f"""
        <tr>
            <td><code>{esc(j['id'])}</code></td>
            <td>{esc(j['puesto'])}</td>
            <td>{esc(j['entidad'])}</td>
            <td>{esc(j['departamento'])}</td>
            <td>{esc(j['num_convocatoria'])}</td>
            <td>{esc(j['vacantes'])}</td>
            <td>{esc(j['remuneracion'])}</td>
            <td>{esc(j['fecha_inicio'])}</td>
            <td>{esc(j['fecha_fin'])}</td>
            <td>{esc(det.get('experiencia', ''))}</td>
            <td>{esc(det.get('formacion', ''))}</td>
            <td>{esc(det.get('especializacion', ''))}</td>
            <td>{esc(det.get('conocimiento', ''))}</td>
            <td>{esc(det.get('competencias', ''))}</td>
            <td><a href="{esc(det.get('link_convocatoria', ''))}" target="_blank">{esc(det.get('link_convocatoria', ''))}</a></td>
        </tr>"""
        filas.append(fila)

    html = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>SERVIR - Convocatorias ({len(jobs)} resultados)</title>
</head>
<body>
<h1>SERVIR - Convocatorias Laborales</h1>
<p>Total: {len(jobs)} convocatorias</p>
<table border="1" cellpadding="4" cellspacing="0">
<thead>
<tr>
    <th>N° SERVIR</th>
    <th>Puesto</th>
    <th>Entidad</th>
    <th>Departamento</th>
    <th>N° Convocatoria</th>
    <th>Vacantes</th>
    <th>Remuneración</th>
    <th>Fecha Inicio</th>
    <th>Fecha Fin</th>
    <th>Experiencia</th>
    <th>Formación</th>
    <th>Especialización</th>
    <th>Conocimiento</th>
    <th>Competencias</th>
    <th>Link Convocatoria</th>
</tr>
</thead>
<tbody>
{''.join(filas)}
</tbody>
</table>
</body>
</html>"""

    out_file = OUTPUT_DIR / "convocatorias_servir.html"
    out_file.write_text(html, encoding="utf-8")
    print(f"[✓] HTML guardado en: {out_file.resolve()}")


# ──────────────────────────────────────────────
# Entry point
# ──────────────────────────────────────────────

if __name__ == "__main__":
    jobs = scrape_servir()
    generar_html(jobs)
