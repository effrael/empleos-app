import logging
from typing import Optional

from app.scraper.http_client import get_client
from app.config import settings

logger = logging.getLogger(__name__)


def validar_token(authorization: str) -> Optional[dict]:
    client = get_client()
    try:
        resp = client.get(
            f"{settings.supabase_url}/auth/v1/user",
            headers={
                "Authorization": authorization,
                "apikey": settings.supabase_anon_key,
            },
        )
    except Exception as e:
        logger.error(f"Error validando token: {e}")
        return None

    if resp.status_code != 200:
        return None

    data = resp.json()
    return data if data.get("id") else None


def _supabase_get(table: str, params: dict, authorization: str) -> list:
    client = get_client()
    resp = client.get(
        f"{settings.supabase_url}/rest/v1/{table}",
        params=params,
        headers={
            "Authorization": authorization,
            "apikey": settings.supabase_anon_key,
        },
    )
    resp.raise_for_status()
    return resp.json()


def construir_perfil_admin(user_id: str) -> dict:
    """Construye el perfil del usuario sin JWT, leyendo directo desde la DB."""
    from app.db.database import get_perfil_raw
    raw = get_perfil_raw(user_id)
    if not raw:
        raise ValueError(f"No se encontró onboarding para user_id={user_id}")

    exp_pub_raw = raw["exp_publica"]
    exp_priv_raw = raw["exp_privada"]

    exp_pub = (
        f"{exp_pub_raw.get('puesto')} - {exp_pub_raw.get('anios', '?')} años: {exp_pub_raw.get('descripcion', '')}"
        if exp_pub_raw.get("puesto") else "Sin experiencia en sector público"
    )
    exp_priv = (
        f"{exp_priv_raw.get('puesto')} - {exp_priv_raw.get('anios', '?')} años: {exp_priv_raw.get('descripcion', '')}"
        if exp_priv_raw.get("puesto") else "Sin experiencia en sector privado"
    )

    return {
        "user_id": user_id,
        "usuario_estudio": raw["nivel_label"] or "Sin información",
        "usuario_carrera": raw["carrera_label"] or "Sin información",
        "lugares_de_trabajo": ", ".join(raw["lugares"]) or "Sin información",
        "exp_pub": exp_pub,
        "exp_priv": exp_priv,
        "ubicacion_codes": raw["ubicacion_codes"],
        "query_carrera": raw["carrera_label"] or "",
    }


def construir_perfil(user_id: str, authorization: str) -> dict:
    onboarding_list = _supabase_get(
        "user_onboarding", {"user_id": f"eq.{user_id}"}, authorization
    )
    if not onboarding_list:
        raise ValueError(f"No se encontró onboarding para user_id={user_id}")
    onboarding = onboarding_list[0]

    ubicacion_codes = onboarding.get("ubicacion") or []
    if isinstance(ubicacion_codes, str):
        ubicacion_codes = [ubicacion_codes]

    ubicaciones = []
    if ubicacion_codes:
        codes_str = ",".join(str(c) for c in ubicacion_codes)
        ubicaciones = _supabase_get(
            "departamentos", {"codigo": f"in.({codes_str})"}, authorization
        )

    carreras = []
    carrera_id = onboarding.get("carrera")
    if carrera_id:
        carreras = _supabase_get("carreras", {"id": f"in.({carrera_id})"}, authorization)

    estudios = []
    nivel_id = onboarding.get("nivel_estudios")
    if nivel_id:
        estudios = _supabase_get("niveles_estudios", {"id": f"in.({nivel_id})"}, authorization)

    exp_pub_raw = onboarding.get("exp_publica") or {}
    exp_priv_raw = onboarding.get("exp_privada") or {}

    exp_pub = (
        f"{exp_pub_raw.get('puesto')} - {exp_pub_raw.get('anios', '?')} años: {exp_pub_raw.get('descripcion', '')}"
        if exp_pub_raw.get("puesto") else "Sin experiencia en sector público"
    )
    exp_priv = (
        f"{exp_priv_raw.get('puesto')} - {exp_priv_raw.get('anios', '?')} años: {exp_priv_raw.get('descripcion', '')}"
        if exp_priv_raw.get("puesto") else "Sin experiencia en sector privado"
    )

    return {
        "user_id": user_id,
        "usuario_estudio": estudios[0]["label"] if estudios else "Sin información",
        "usuario_carrera": carreras[0]["label"] if carreras else "Sin información",
        "lugares_de_trabajo": ", ".join(u.get("label", "") for u in ubicaciones) or "Sin información",
        "exp_pub": exp_pub,
        "exp_priv": exp_priv,
        "ubicacion_codes": ubicacion_codes,
        "query_carrera": carreras[0]["label"] if carreras else "",
    }
