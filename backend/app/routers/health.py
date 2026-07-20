from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.deps import get_db
from app.schemas.health import DependencyCheck, ErrorResponse, HealthResponse
from app.services.ai.client import OpenAIClient, OpenAIClientError, get_openai_client

router = APIRouter(prefix="/health", tags=["health"])


@router.get("", response_model=HealthResponse)
def health_check() -> HealthResponse:
    return HealthResponse(status="ok", service="teamforge-api")


@router.get("/db", response_model=DependencyCheck)
def health_db(db: Session = Depends(get_db)) -> DependencyCheck | JSONResponse:
    try:
        result = db.execute(text("SELECT 1")).scalar_one()
        table_count = db.execute(
            text(
                """
                SELECT COUNT(*)
                FROM information_schema.tables
                WHERE table_schema = 'public'
                  AND table_name IN ('users', 'profiles', 'skills', 'user_skills')
                """
            )
        ).scalar_one()

        return DependencyCheck(
            ok=True,
            message="Database connection successful",
            details={
                "ping": str(result),
                "phase0_tables_found": str(table_count),
            },
        )
    except Exception as exc:
        return JSONResponse(
            status_code=503,
            content=ErrorResponse(
                error=f"Database check failed: {exc}",
                retryable=True,
            ).model_dump(),
        )


@router.get("/openai", response_model=DependencyCheck)
def health_openai(
    client: OpenAIClient = Depends(get_openai_client),
) -> DependencyCheck | JSONResponse:
    try:
        result = client.ping()
        return DependencyCheck(
            ok=True,
            message="OpenAI API connection successful",
            details=result,
        )
    except OpenAIClientError as exc:
        return JSONResponse(
            status_code=503,
            content=ErrorResponse(
                error=exc.message,
                retryable=exc.retryable,
            ).model_dump(),
        )
    except Exception as exc:
        return JSONResponse(
            status_code=503,
            content=ErrorResponse(
                error=f"OpenAI check failed: {exc}",
                retryable=True,
            ).model_dump(),
        )
