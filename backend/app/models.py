from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    """用户表，记录登录身份和当前套餐。"""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    nickname: Mapped[str] = mapped_column(String(80), default="前世旅人")
    locale: Mapped[str] = mapped_column(String(20), default="zh-CN")
    plan_type: Mapped[str] = mapped_column(String(30), default="none")  # 默认无套餐
    generation_credit: Mapped[int] = mapped_column(Integer, default=1)  # 生成总额度：1次
    chat_credit: Mapped[int] = mapped_column(Integer, default=10)      # 对话总额度：10次
    archive_quota: Mapped[int] = mapped_column(Integer, default=1)    # 档案总额度：1个
    used_generation: Mapped[int] = mapped_column(Integer, default=0)  # 已用生成次数
    used_chat: Mapped[int] = mapped_column(Integer, default=0)        # 已用对话次数
    used_archive: Mapped[int] = mapped_column(Integer, default=0)    # 已用档案数
    style_preferences_json: Mapped[str] = mapped_column(Text, default="[]")  # 用户选择的会员专属风格
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class AuthCredential(Base):
    """账号凭证表，单独保存演示账号密码摘要。"""

    __tablename__ = "auth_credentials"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(128))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class AdminUser(Base):
    """管理员账号表，保存管理端登录身份和角色。"""

    __tablename__ = "admin_users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    username: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(128))
    role: Mapped[str] = mapped_column(String(30), default="super_admin")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class AdminSession(Base):
    """管理员会话表，保存登录令牌摘要和过期时间。"""

    __tablename__ = "admin_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    admin_user_id: Mapped[int] = mapped_column(ForeignKey("admin_users.id"), index=True)
    token_hash: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Upload(Base):
    """上传文件表，记录照片地址和检测结果。"""

    __tablename__ = "uploads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    file_url: Mapped[str] = mapped_column(Text)
    file_type: Mapped[str] = mapped_column(String(30), default="image/webp")
    file_size: Mapped[int] = mapped_column(Integer, default=0)
    face_check_status: Mapped[str] = mapped_column(String(30), default="passed")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class GenerationTask(Base):
    """生成任务表，保存问答、进度、结果和解锁状态。"""

    __tablename__ = "generation_tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    upload_id: Mapped[int] = mapped_column(ForeignKey("uploads.id"))
    status: Mapped[str] = mapped_column(String(30), default="pending")
    progress: Mapped[int] = mapped_column(Integer, default=0)
    current_step: Mapped[str] = mapped_column(String(120), default="等待生成")
    answers_json: Mapped[str] = mapped_column(Text, default="[]")
    result_json: Mapped[str] = mapped_column(Text, default="{}")
    is_unlocked: Mapped[bool] = mapped_column(Boolean, default=False)
    error_message: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class VideoTask(Base):
    """动态电影短片任务表，保存肖像转视频的生成配置和结果。"""

    __tablename__ = "video_tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    generation_task_id: Mapped[int] = mapped_column(ForeignKey("generation_tasks.id"))
    portrait_index: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(30), default="pending")
    progress: Mapped[int] = mapped_column(Integer, default=0)
    duration_seconds: Mapped[int] = mapped_column(Integer, default=24)
    scene_style: Mapped[str] = mapped_column(String(120), default="复古欧洲城堡长廊")
    camera_motion: Mapped[str] = mapped_column(String(120), default="缓慢推进 + 轻微环绕")
    bgm_mood: Mapped[str] = mapped_column(String(120), default="低沉弦乐与古典鼓点")
    preview_url: Mapped[str] = mapped_column(Text, default="")
    video_url: Mapped[str] = mapped_column(Text, default="")
    metadata_json: Mapped[str] = mapped_column(Text, default="{}")
    error_message: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Archive(Base):
    """前世档案表，保存用户已生成并收藏的内容资产。"""

    __tablename__ = "archives"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    task_id: Mapped[int] = mapped_column(ForeignKey("generation_tasks.id"))
    identity_name: Mapped[str] = mapped_column(String(80))
    era: Mapped[str] = mapped_column(String(80))
    summary: Mapped[str] = mapped_column(Text)
    cover_url: Mapped[str] = mapped_column(Text)
    result_json: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class ChatSession(Base):
    """聊天会话表，记录角色身份和记忆摘要。"""

    __tablename__ = "chat_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    archive_id: Mapped[int | None] = mapped_column(ForeignKey("archives.id"), nullable=True)
    role_name: Mapped[str] = mapped_column(String(80), default="沉默骑士")
    memory_summary: Mapped[str] = mapped_column(Text, default="角色记忆已开启")
    messages: Mapped[list["ChatMessage"]] = relationship(back_populates="session")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class ChatMessage(Base):
    """聊天消息表，保存用户和 AI 的对话内容。"""

    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("chat_sessions.id"))
    role: Mapped[str] = mapped_column(String(20))
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    session: Mapped[ChatSession] = relationship(back_populates="messages")
