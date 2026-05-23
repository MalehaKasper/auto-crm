from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    FIRST_ADMIN_LOGIN: str = ""
    FIRST_ADMIN_PASSWORD: str = ""
    SYSADMIN_KEY: str = ""
    SITE_API_BASE_URL: str = "http://localhost:4000"
    INTERNAL_API_KEY: str = ""

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
