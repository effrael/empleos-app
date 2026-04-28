import httpx
from app.config import settings

_client = None


def get_client() -> httpx.Client:
    global _client
    if _client is None:
        _client = httpx.Client(
            timeout=settings.scraper_timeout,
            headers={"User-Agent": settings.scraper_user_agent},
            follow_redirects=True,
        )
    return _client


def close_client():
    global _client
    if _client is not None:
        _client.close()
        _client = None
