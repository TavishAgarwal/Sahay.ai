import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.routes.compliance import router as compliance_router
from src.routes.health import router as health_router
from src.routes.practice import router as practice_router
from src.routes.voice import router as voice_router
from src.security.rate_limit import rate_limit_middleware

load_dotenv()

app = FastAPI(
    title="Sahay.ai API",
    version="0.3.0",
    description="Voice conversation and FSRS practice engine for Sahay.ai.",
)

app.middleware("http")(rate_limit_middleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.environ.get(
            "WEB_ORIGINS",
            os.environ.get(
                "WEB_ORIGIN",
                "http://localhost:3000,http://localhost:3001,http://localhost:3002,http://localhost:3011",
            ),
        ).split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(compliance_router)
app.include_router(voice_router)
app.include_router(practice_router)
