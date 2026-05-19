from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "DataLy"
    ENVIRONMENT: str = "development"

    DATABASE_URL: str

    # JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    # ACCESS_TOKEN_EXPIRE_MINUTES: int

    class Config:
        env_file = ".env"


settings = Settings()