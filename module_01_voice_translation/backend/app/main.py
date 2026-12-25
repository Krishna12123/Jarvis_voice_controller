from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.voice_routes import router as voice_router
from app.config import get_settings
from app.database.connection import init_db
from app.utils.logger import get_logger

settings = get_settings()
logger = get_logger(__name__, level=settings.log_level)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    logger.info("SQLite database initialized.")
    yield


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Backend API for JARVIS Module 01: Voice Translation.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(voice_router)


@app.get("/", tags=["Root"])
def root() -> dict[str, str]:
    return {
        "service": settings.app_name,
        "status": "running",
        "docs": "/docs",
    }
