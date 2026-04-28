import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db.database import close_conn
from app.scraper.http_client import close_client
from app.services.orchestrator import procesar_empleo_personalizado

logging.basicConfig(
    level=settings.log_level,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    close_conn()
    close_client()


app = FastAPI(title="Empleo Personalizado", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/procesar")
def procesar(authorization: str = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Falta header Authorization")

    result = procesar_empleo_personalizado(authorization)
    return JSONResponse(
        status_code=result.get("code", 200),
        content={k: v for k, v in result.items() if k != "code"},
    )
