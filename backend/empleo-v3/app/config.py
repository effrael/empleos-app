import os
from dotenv import load_dotenv
from dataclasses import dataclass

load_dotenv()


@dataclass
class Settings:
    database_url: str = os.getenv("DATABASE_URL", "")
    supabase_url: str = os.getenv("SUPABASE_URL", "")
    supabase_anon_key: str = os.getenv("SUPABASE_ANON_KEY", "")
    gpt_api_key: str = os.getenv("GPT_API_KEY", "")
    ai_model: str = os.getenv("AI_MODEL", "gpt-4o-mini")
    scraper_base_url: str = "https://www.convocatoriasdetrabajo.com"
    scraper_concurrency: int = int(os.getenv("SCRAPER_CONCURRENCY", "5"))
    scraper_timeout: int = int(os.getenv("SCRAPER_TIMEOUT", "30"))
    scraper_user_agent: str = "Mozilla/5.0 (compatible; EmpleoBot/1.0)"
    log_level: str = os.getenv("LOG_LEVEL", "INFO")


settings = Settings()
