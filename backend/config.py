from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    ISP_CHECK_INTERVAL_MINUTES: int = 60
    ISP_PING_INTERVAL_MINUTES: int = 5
    WEBSITE_CHECK_INTERVAL_MINUTES: int = 5
    LOG_LEVEL: str = "INFO"
    
    class Config:
        env_file = ".env"

settings = Settings()
