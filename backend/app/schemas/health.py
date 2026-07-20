from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str


class DependencyCheck(BaseModel):
    ok: bool
    message: str
    details: dict[str, str] | None = None


class ErrorResponse(BaseModel):
    error: str
    retryable: bool
