import logging

from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app import __version__
from app.config import BASE_DIR, settings
from app.routers.chat import router as chat_router
from app.routers.profile import router as profile_router
from app.routers.sources import router as sources_router


logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


def create_app() -> FastAPI:
    application = FastAPI(
        title="DooDuang API",
        description="Deterministic-first Thai, Chinese BaZi, and Western astrology conversation API",
        version=__version__,
    )
    application.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")
    templates = Jinja2Templates(directory=BASE_DIR / "templates")
    application.include_router(chat_router)
    application.include_router(profile_router)
    application.include_router(sources_router)

    @application.get("/", include_in_schema=False)
    async def index(request: Request):
        return templates.TemplateResponse(request, "index.html")

    @application.get("/health", tags=["system"])
    async def health():
        return {
            "status": "ok",
            "app": "DooDuang",
            "version": __version__,
            "llm_configured": bool(settings.LLM_API_KEY.strip()),
        }

    return application


app = create_app()
