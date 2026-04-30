import logging
from app.scraper.http_client import get_client
from app.config import settings

logger = logging.getLogger(__name__)


def notificar_usuario(email: str, nombre: str, empleos: list, total_real: int = 0) -> bool:
    """
    Llama al webhook de n8n con el email del usuario y sus nuevos empleos del día.
    Retorna True si el webhook respondió OK.
    """
    if not empleos:
        logger.info(f"Sin empleos nuevos para {email}, no se notifica.")
        return False

    payload = {
        "email": email,
        "nombre": nombre or "Usuario",
        "total": total_real or len(empleos),
        "mostrando": len(empleos),
        "empleos": [
            {
                "titulo": e.get("titulo", ""),
                "entidad": e.get("entidad", ""),
                "ubicacion": e.get("ubicacion", ""),
                "sueldo": e.get("sueldo", ""),
                "fecha_limite": str(e.get("fecha_limite", "")) if e.get("fecha_limite") else "",
            }
            for e in empleos
        ],
    }

    client = get_client()
    try:
        resp = client.post(settings.n8n_webhook_url, json=payload, timeout=15)
        if resp.status_code < 300:
            logger.info(f"Notificación enviada a {email} ({len(empleos)} empleos)")
            return True
        else:
            logger.error(f"Webhook n8n respondió {resp.status_code} para {email}: {resp.text}")
            return False
    except Exception as e:
        logger.error(f"Error llamando webhook n8n para {email}: {e}")
        return False
