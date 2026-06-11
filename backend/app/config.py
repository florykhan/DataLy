"""
Application settings — DB, data lake, Kafka, Spark, Airflow, auth, AI.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "DataLy"
    ENVIRONMENT: str = "development"

    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/dataly"

    # Local data lake (MVP). Future: s3:// or abfs://
    DATA_LAKE_ROOT: str = "../data_lake"

    # Kafka (local). Future cloud equivalent: Amazon Kinesis — not used in MVP.
    KAFKA_ENABLED: bool = True
    KAFKA_BOOTSTRAP_SERVERS: str = "localhost:9092"
    KAFKA_TOPIC_DATASET_UPLOADED: str = "dataset.uploaded"

    # Spark batch profiling
    SPARK_ENABLED: bool = True
    SPARK_MASTER: str = "local[*]"
    SPARK_APP_NAME: str = "dataly-profile"

    # Phase 2: Airflow orchestration (optional locally)
    AIRFLOW_ENABLED: bool = False

    # Process uploads inline when Kafka/worker not running (dev convenience)
    INLINE_PROCESSING: bool = True

    FRONTEND_URL: str = "http://localhost:3000"

    GOOGLE_CLIENT_ID: str | None = None
    GOOGLE_CLIENT_SECRET: str | None = None
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/auth/oauth/google/callback"

    GITHUB_CLIENT_ID: str | None = None
    GITHUB_CLIENT_SECRET: str | None = None
    GITHUB_REDIRECT_URI: str = "http://localhost:8000/auth/oauth/github/callback"

    OAUTH_COOKIE_SECURE: bool = False

    JWT_SECRET_KEY: str = "change-me"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # AI summary (metadata only — never send full CSV to LLM)
    # REDIS_URL: str | None = None
    # OPENAI_API_KEY: str | None = None

    # AI chatbot (Gemini) — answers questions from dataset profile only.
    GEMINI_API_KEY: str | None = None
    GEMINI_MODEL: str = "gemini-2.5-flash"
    # Used automatically if the primary model is overloaded (503) after retries.
    GEMINI_FALLBACK_MODEL: str = "gemini-2.5-flash-lite"


settings = Settings()
