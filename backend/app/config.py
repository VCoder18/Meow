from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_JWT_SECRET = "dev-only-secret-change-me-before-deploying-32"


class Settings(BaseSettings):
    """Every value comes from the environment; nothing secret lives in the code."""

    database_url: str = ""
    jwt_secret: str = DEV_JWT_SECRET
    jwt_minutes: int = 120
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    auto_create: bool = True
    github_token: str = ""
    admin_token: str = ""
    environment: str = "development"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def sqlalchemy_url(self) -> str:
        return self.database_url or "sqlite:///./stagetrack.db"

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if settings.environment == "production" and settings.jwt_secret == DEV_JWT_SECRET:
        raise RuntimeError("JWT_SECRET must be set to a real secret in production")
    return settings


settings = get_settings()
