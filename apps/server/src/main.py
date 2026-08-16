import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.routes.compliance import router as compliance_router
from src.routes.health import router as health_router
from src.routes.practice import router as practice_router
from src.routes.voice import router as voice_router

app = FastAPI(
    title="Sahay.ai API",
    version="0.3.0",
    description="Voice conversation and FSRS practice engine for Sahay.ai.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("WEB_ORIGIN", "http://localhost:3000")],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(compliance_router)
app.include_router(voice_router)
app.include_router(practice_router)
