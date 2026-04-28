import logging
from datetime import datetime
from app.services.user_service import validar_token, construir_perfil
from app.scraper.listing import fetch_all_jobs_for_location
from app.scraper.detail import fetch_job_detail
from app.ai.evaluator import evaluar_postulacion
from app.db import database as db

logger = logging.getLogger(__name__)


def procesar_empleo_personalizado(authorization: str) -> dict:
    started_at = datetime.utcnow()

    # 1. Validar usuario
    user = validar_token(authorization)
    if not user:
        return {"status": False, "code": 401, "message": "Usuario no autorizado"}

    user_id = user["id"]

    # 2. Construir perfil
    try:
        perfil = construir_perfil(user_id, authorization)
    except ValueError as e:
        return {"status": False, "code": 400, "message": str(e)}
    except Exception as e:
        logger.exception("Error construyendo perfil")
        return {"status": False, "code": 500, "message": f"Error: {e}"}

    # 3. Scrapear listados por ubicación e insertar nuevos
    existing_urls = db.get_existing_urls(user_id)
    total_new = 0

    for code in perfil["ubicacion_codes"]:
        try:
            jobs = fetch_all_jobs_for_location(perfil["query_carrera"], code)
            new_jobs = [j for j in jobs if j["url"] not in existing_urls]
            if new_jobs:
                inserted = db.insert_jobs_batch(new_jobs, user_id)
                existing_urls.update(j["url"] for j in new_jobs)
                total_new += inserted
        except Exception as e:
            logger.error(f"Error en ubicación {code}: {e}")

    # 4. Evaluar con IA los trabajos pendientes
    pending = db.get_pending_ai_review(user_id)
    total_califica = 0
    total_no_califica = 0

    for trabajo in pending:
        try:
            requisito = trabajo.get("requisito", "")
            if not requisito:
                db.update_ai_review(str(trabajo["id"]), False)
                total_no_califica += 1
                continue

            evaluacion = evaluar_postulacion(requisito, perfil)
            califica = evaluacion["califica"]

            db.update_ai_review(str(trabajo["id"]), califica)

            if califica:
                total_califica += 1
            else:
                total_no_califica += 1

            logger.info(f"{'✅' if califica else '❌'} {trabajo['titulo']}: {evaluacion['motivo']}")

        except Exception as e:
            logger.error(f"Error evaluando {trabajo['titulo']}: {e}")

    # 5. Scrapear detalles de los que califican
    pending_details = db.get_pending_job_details(user_id)
    total_details = 0

    for trabajo in pending_details:
        try:
            detalle = fetch_job_detail(trabajo["url"])
            db.insert_job_detail(
                trabajo_id=str(trabajo["id"]),
                requisitos=detalle["detalles"],
                remuneracion=detalle["sueldo"],
                fecha_limite=None,
                plazos=detalle["plazos"],
                logo=detalle["logo_entidad"],
            )
            total_details += 1
            logger.info(f"📄 Detalle guardado: {trabajo['titulo']}")
        except Exception as e:
            logger.error(f"Error detalle {trabajo['url']}: {e}")

    elapsed = (datetime.utcnow() - started_at).total_seconds()

    return {
        "status": True,
        "code": 200,
        "message": "Proceso completado",
        "user_id": user_id,
        "stats": {
            "ubicaciones": len(perfil["ubicacion_codes"]),
            "trabajos_nuevos": total_new,
            "evaluados_ia": total_califica + total_no_califica,
            "califica": total_califica,
            "no_califica": total_no_califica,
            "detalles_procesados": total_details,
            "duracion_segundos": round(elapsed, 2),
        },
    }