from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """读取应用配置，默认使用本地可运行配置。"""

    # 允许模型相关配置使用 model_ 前缀，避免 Pydantic 与业务字段命名冲突。
    model_config = SettingsConfigDict(env_file=".env", protected_namespaces=("settings_",))

    app_name: str = "PastLife AI"
    database_url: str = "sqlite:///./pastlife.db"
    redis_url: str = "redis://127.0.0.1:6379/0"
    frontend_url: str = "http://127.0.0.1:3000"
    jwt_secret: str = "dev-secret"
    ai_provider: str = "mock"
    openai_api_key: str = ""
    openai_model: str = "gpt-5-mini"
    openai_base_url: str = "https://api.openai.com/v1"
    dashscope_api_key: str = ""
    dashscope_model: str = "deepseek-v3.2"
    dashscope_base_url: str = "https://dashscope.aliyuncs.com/compatible-mode/v1"
    dashscope_image_base_url: str = "https://dashscope-intl.aliyuncs.com/api/v1"
    dashscope_video_base_url: str = "https://dashscope-intl.aliyuncs.com/api/v1"
    dashscope_video_model: str = "wan2.6-i2v-flash"
    dashscope_video_duration: int = 15
    dashscope_video_resolution: str = "720P"
    model_timeout_seconds: int = 45
    oss_access_key_id: str = ""
    oss_access_key_secret: str = ""
    oss_endpoint: str = ""
    oss_bucket: str = "ai-product-bucket"
    oss_public_base_url: str = ""
    upload_max_bytes: int = 10 * 1024 * 1024
    paypal_client_id: str = ""
    paypal_client_secret: str = ""
    paypal_base_url: str = "https://api-m.sandbox.paypal.com"
    paypal_currency: str = "USD"
    admin_api_key: str = ""
    admin_super_username: str = "admin"
    admin_super_password: str = "Admin123456"
    admin_session_hours: int = 12


# 暴露全局配置对象，避免重复读取环境变量。
settings = Settings()
