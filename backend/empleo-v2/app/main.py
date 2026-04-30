import logging
import threading
from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import pytz

from app.config import settings
from app.db.database import close_conn
from app.scraper.http_client import close_client
from app.services.orchestrator import procesar_empleo_personalizado, ejecutar_cron_diario

logging.basicConfig(
    level=settings.log_level,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

lima_tz = pytz.timezone("America/Lima")
scheduler = BackgroundScheduler(timezone=lima_tz)
scheduler.add_job(
    ejecutar_cron_diario,
    trigger=CronTrigger(hour=21, minute=52, timezone=lima_tz),
    id="cron_diario_empleos",
    replace_existing=True,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler.start()
    logging.getLogger(__name__).info("Scheduler iniciado — cron diario a las 08:00 Lima")
    yield
    scheduler.shutdown(wait=False)
    close_conn()
    close_client()


app = FastAPI(title="Empleo Personalizado", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["POST", "GET"],
    allow_headers=["Authorization", "Content-Type", "apikey"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/cron/ejecutar")
def trigger_cron_manual():
    import threading
    threading.Thread(target=ejecutar_cron_diario, daemon=True).start()
    return {"status": "Cron iniciado en background"}

@app.get("/cron/debug")
def debug_cron():
    from app.db.database import get_paid_users
    usuarios = get_paid_users()
    return {"usuarios_activos": [{"email": u["email"], "user_id": str(u["user_id"])} for u in usuarios]}



@app.post("/procesar")
def procesar(authorization: str = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Falta header Authorization")

    # Validar token antes de lanzar el thread para devolver 401 inmediato si no está autenticado
    from app.services.user_service import validar_token
    from app.db.database import check_subscription
    user = validar_token(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Usuario no autorizado")

    if not check_subscription(user["id"]):
        raise HTTPException(status_code=403, detail="Suscripción inactiva o vencida")

    threading.Thread(
        target=procesar_empleo_personalizado,
        args=(authorization,),
        daemon=True,
    ).start()

    return JSONResponse(status_code=202, content={"status": True, "message": "Procesando en segundo plano"})
