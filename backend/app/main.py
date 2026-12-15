
from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from app.api.routes import router
from fastapi import Depends
from app.api.auth_routes import auth_router, require_user
from pathlib import Path
from fastapi.staticfiles import StaticFiles

from app.database import engine

app = FastAPI(
    title="HealthRiskIQ API",
    description="Health Insurance Actuarial Analytics Platform",
    version="1.0.0"
)

@app.get("/health/app")
def home():

    return {
        "project": "HealthRiskIQ",
        "message": "HealthRiskIQ API is running",
        "status": "active"
    }

@app.get("/health/db")
def database_health():

    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "database": "PostgreSQL",
            "status": "connected"
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed"
        )

app.include_router(auth_router)

app.include_router(
    router,
    dependencies=[Depends(require_user)]
)

FRONTEND_DIST = (
    Path(__file__).resolve().parents[2]
    / "frontend"
    / "dist"
)

if FRONTEND_DIST.exists():

    app.mount(
        "/",
        StaticFiles(
            directory=FRONTEND_DIST,
            html=True
        ),
        name="frontend"
    )
