from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings


class Base(DeclarativeBase):
    """声明式模型基类。"""


connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    """为每个请求创建数据库会话并在结束后关闭。"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """初始化数据库表，MVP 阶段使用自动建表便于本地运行。"""
    from app import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    # ensure_user_schema_columns()  # PostgreSQL compatibility


def ensure_user_schema_columns():
    """补齐本地旧数据库缺失的用户字段，避免旧 SQLite 表结构启动后接口报错。"""
    required_columns = {
        "archive_quota": "INTEGER NOT NULL DEFAULT 1",
        "used_generation": "INTEGER NOT NULL DEFAULT 0",
        "used_chat": "INTEGER NOT NULL DEFAULT 0",
        "used_archive": "INTEGER NOT NULL DEFAULT 0",
        "style_preferences_json": "TEXT NOT NULL DEFAULT '[]'",
    }
    with engine.begin() as connection:
        existing_columns = {
            row[1]
            for row in connection.exec_driver_sql("PRAGMA table_info(users)").fetchall()
        }
        for column_name, column_definition in required_columns.items():
            if column_name not in existing_columns:
                connection.exec_driver_sql(f"ALTER TABLE users ADD COLUMN {column_name} {column_definition}")


def check_database_connection() -> dict[str, str]:
    """检查数据库连接是否可用。"""
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok", "message": "数据库连接正常"}
