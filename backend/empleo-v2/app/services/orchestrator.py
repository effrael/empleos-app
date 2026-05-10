import logging
from datetime import datetime
from app.services.user_service import validar_token, construir_perfil, construir_perfil_admin
from app.scraper.listing import fetch_all_jobs_for_location
from app.scraper.detail import fetch_job_detail
from app.ai.evaluator import evaluar_postulacion
from app.db import database as db
from app.services.notificador import notificar_usuario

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
            code = str(code).strip()
            jobs = fetch_all_jobs_for_location(perfil["query_carrera"], code, label=code)
            new_jobs = [j for j in jobs if j["url"] not in existing_urls]
            logger.info(f"[dep={code}] nuevos: {len(new_jobs)} / {len(jobs)} scrapeados")
            if new_jobs:
                inserted = db.insert_jobs_batch(new_jobs, user_id, dep=code)
                existing_urls.update(j["url"] for j in new_jobs)
                total_new += inserted
        except Exception as e:
            logger.error(f"Error en ubicación {code}: {e}")

    # 4. Evaluar con IA y scrapear detalle inmediatamente si califica
    pending = db.get_pending_ai_review(user_id)
    total_califica = 0
    total_no_califica = 0
    total_details = 0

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
                logger.info(f"✅ {trabajo['titulo']}: {evaluacion['motivo']}")
                # Scrapear detalle inmediatamente — Realtime notifica al frontend al instante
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
            else:
                total_no_califica += 1
                logger.info(f"❌ {trabajo['titulo']}: {evaluacion['motivo']}")

        except Exception as e:
            logger.error(f"Error evaluando {trabajo['titulo']}: {e}")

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


def procesar_usuario_cron(user_id: str, email: str, nombre: str) -> None:
    """
    Procesa un usuario desde el cron diario: scraping + IA + notificación.
    No requiere JWT — usa conexión directa a la DB.
    """
    logger.info(f"[CRON] Iniciando procesamiento para {email}")

    # 1. Construir perfil directo desde DB
    try:
        perfil = construir_perfil_admin(user_id)
    except ValueError as e:
        logger.warning(f"[CRON] Sin onboarding para {email}: {e}")
        return
    except Exception as e:
        logger.error(f"[CRON] Error construyendo perfil de {email}: {e}")
        return

    # 2. Scrapear y guardar nuevos empleos
    existing_urls = db.get_existing_urls(user_id)

    for code in perfil["ubicacion_codes"]:
        try:
            code = str(code).strip()
            jobs = fetch_all_jobs_for_location(perfil["query_carrera"], code, label=code)
            new_jobs = [j for j in jobs if j["url"] not in existing_urls]
            logger.info(f"[CRON][dep={code}] nuevos: {len(new_jobs)} / {len(jobs)} scrapeados")
            if new_jobs:
                db.insert_jobs_batch(new_jobs, user_id, dep=code)
                existing_urls.update(j["url"] for j in new_jobs)
        except Exception as e:
            logger.error(f"[CRON] Error scraping ubicación {code} para {email}: {e}")

    # 3. Evaluar con IA los pendientes
    pending = db.get_pending_ai_review(user_id)
    for trabajo in pending:
        try:
            requisito = trabajo.get("requisito", "")
            if not requisito:
                db.update_ai_review(str(trabajo["id"]), False)
                continue

            evaluacion = evaluar_postulacion(requisito, perfil)
            califica = evaluacion["califica"]
            db.update_ai_review(str(trabajo["id"]), califica)

            if califica:
                logger.info(f"[CRON] ✅ {trabajo['titulo']}")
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
                except Exception as e:
                    logger.error(f"[CRON] Error detalle {trabajo['url']}: {e}")
            else:
                logger.info(f"[CRON] ❌ {trabajo['titulo']}")
        except Exception as e:
            logger.error(f"[CRON] Error evaluando {trabajo.get('titulo')}: {e}")

    # 5. Notificar con los 5 empleos más próximos a vencer
    total_califican = db.count_qualifying_jobs(user_id)
    empleos_para_notificar = db.get_all_qualifying_jobs(user_id, limit=5)
    notificar_usuario(email, nombre, empleos_para_notificar, total_real=total_califican)
    logger.info(f"[CRON] Finalizado para {email} — mostrando 5 de {total_califican} empleos")


def ejecutar_cron_diario() -> None:
    """Job principal del cron: procesa todos los usuarios con suscripción activa."""
    logger.info("[CRON] Iniciando proceso diario de empleos")
    try:
        usuarios = db.get_paid_users()
    except Exception as e:
        logger.error(f"[CRON] Error obteniendo usuarios pagados: {e}")
        return

    logger.info(f"[CRON] {len(usuarios)} usuarios activos a procesar")
    for usuario in usuarios:
        try:
            procesar_usuario_cron(
                user_id=str(usuario["user_id"]),
                email=usuario["email"],
                nombre=usuario.get("nombre") or "",
            )
        except Exception as e:
            logger.error(f"[CRON] Error inesperado con usuario {usuario.get('email')}: {e}")

    logger.info("[CRON] Proceso diario finalizado")