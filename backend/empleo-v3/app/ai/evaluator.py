import json
import re
import logging
from openai import OpenAI

from app.config import settings

logger = logging.getLogger(__name__)

_client = None


def _get_client() -> OpenAI:
    global _client
    if _client is None:
        _client = OpenAI(api_key=settings.gpt_api_key)
    return _client


SYSTEM_PROMPT = """Eres un evaluador de postulaciones laborales.
Recibirás el requisito académico de una convocatoria y el perfil del candidato.
Evalúa si el candidato cumple los requisitos mínimos.

Responde ÚNICAMENTE con JSON válido, sin markdown, sin backticks:
{
  "califica": true | false,
  "motivo": "breve explicación de por qué califica o no"
}
"""


def evaluar_postulacion(requisito: str, perfil_usuario: dict) -> dict:
    user_prompt = f"""REQUISITO DE LA CONVOCATORIA:
{requisito}

PERFIL DEL CANDIDATO:
- Estudios: {perfil_usuario.get('usuario_estudio', 'Sin información')}
- Carrera: {perfil_usuario.get('usuario_carrera', 'Sin información')}
- Experiencia pública: {perfil_usuario.get('exp_pub', 'Sin experiencia')}
- Experiencia privada: {perfil_usuario.get('exp_priv', 'Sin experiencia')}
"""

    client = _get_client()
    try:
        response = client.chat.completions.create(
            model=settings.ai_model,
            max_tokens=200,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
        )
        raw = response.choices[0].message.content
    except Exception as e:
        logger.error(f"Error GPT: {e}")
        return {"califica": False, "motivo": f"Error IA: {e}"}

    cleaned = re.sub(r"```(?:json)?", "", raw).strip()
    try:
        data = json.loads(cleaned)
        return {
            "califica": bool(data.get("califica", False)),
            "motivo": data.get("motivo", ""),
        }
    except json.JSONDecodeError:
        logger.error(f"Respuesta GPT no es JSON: {raw!r}")
        return {"califica": False, "motivo": "Respuesta IA inválida"}
