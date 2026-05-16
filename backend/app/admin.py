import json
import secrets
from datetime import datetime, timedelta
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import AdminSession, AdminUser, Archive, ChatMessage, ChatSession, GenerationTask, Upload, User, VideoTask
from app.services import hash_password

router = APIRouter(prefix="/api/admin", tags=["admin"])


class AdminLoginRequest(BaseModel):
    """管理员登录请求。"""

    username: str
    password: str


def create_token_hash(token: str) -> str:
    """生成管理员会话令牌摘要，数据库不保存明文令牌。"""
    return hash_password(token)


def serialize_admin_user(admin_user: AdminUser) -> dict[str, Any]:
    """序列化管理员基础信息。"""
    return {
        "id": admin_user.id,
        "username": admin_user.username,
        "role": admin_user.role,
    }


def init_super_admin(db: Session) -> AdminUser:
    """初始化超级管理员账号，已存在时仅确保密码与配置同步。"""
    username = settings.admin_super_username.strip() or "admin"
    password = settings.admin_super_password
    admin_user = db.query(AdminUser).filter(AdminUser.username == username).first()
    password_hash = hash_password(password)
    if admin_user:
        if admin_user.password_hash != password_hash:
            admin_user.password_hash = password_hash
            admin_user.updated_at = datetime.utcnow()
            db.commit()
            db.refresh(admin_user)
        return admin_user
    admin_user = AdminUser(username=username, password_hash=password_hash, role="super_admin", is_active=True)
    db.add(admin_user)
    db.commit()
    db.refresh(admin_user)
    return admin_user


def require_admin_access(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> AdminUser:
    """校验管理员登录令牌，所有管理端数据接口都必须通过认证。"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="请先登录管理端")
    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(status_code=401, detail="请先登录管理端")
    session = db.query(AdminSession).filter(AdminSession.token_hash == create_token_hash(token)).first()
    if not session or session.expires_at <= datetime.utcnow():
        raise HTTPException(status_code=401, detail="管理端登录已过期，请重新登录")
    admin_user = db.get(AdminUser, session.admin_user_id)
    if not admin_user or not admin_user.is_active:
        raise HTTPException(status_code=401, detail="管理员账号不可用")
    return admin_user


def parse_json_value(raw_value: str, fallback: Any) -> Any:
    """安全解析数据库 JSON 字符串，异常时返回默认值。"""
    try:
        return json.loads(raw_value or "")
    except (TypeError, json.JSONDecodeError):
        return fallback


def format_datetime(value: datetime | None) -> str:
    """将时间字段转换为前端可直接展示的 ISO 字符串。"""
    return value.isoformat() if value else ""


def mask_database_url(database_url: str) -> str:
    """隐藏数据库连接中的密码，仅保留管理端用于核对的数据源信息。"""
    if "@" not in database_url or "://" not in database_url:
        return database_url
    scheme, rest = database_url.split("://", 1)
    credentials, host_part = rest.rsplit("@", 1)
    username = credentials.split(":", 1)[0]
    return f"{scheme}://{username}:***@{host_part}"


def serialize_user_admin(user: User) -> dict[str, Any]:
    """序列化管理端用户列表字段。"""
    return {
        "id": user.id,
        "email": user.email,
        "nickname": user.nickname,
        "locale": user.locale,
        "plan_type": user.plan_type,
        "generation_credit": user.generation_credit,
        "chat_credit": user.chat_credit,
        "archive_quota": user.archive_quota,
        "used_generation": user.used_generation,
        "used_chat": user.used_chat,
        "used_archive": user.used_archive,
        "created_at": format_datetime(user.created_at),
    }


def serialize_generation_task_admin(task: GenerationTask, user: User | None, upload: Upload | None) -> dict[str, Any]:
    """序列化管理端生成任务字段。"""
    result = parse_json_value(task.result_json, {})
    answers = parse_json_value(task.answers_json, [])
    identity = result.get("identity", {}) if isinstance(result, dict) else {}
    return {
        "id": task.id,
        "user_id": task.user_id,
        "user_email": user.email if user else "未知用户",
        "upload_url": upload.file_url if upload else "",
        "status": task.status,
        "progress": task.progress,
        "current_step": task.current_step,
        "is_unlocked": task.is_unlocked,
        "identity_name": identity.get("name", ""),
        "identity_era": identity.get("era", ""),
        "answer_count": len(answers) if isinstance(answers, list) else 0,
        "error_message": task.error_message,
        "created_at": format_datetime(task.created_at),
        "updated_at": format_datetime(task.updated_at),
    }


def serialize_video_task_admin(task: VideoTask, user: User | None) -> dict[str, Any]:
    """序列化管理端视频任务字段。"""
    return {
        "id": task.id,
        "user_id": task.user_id,
        "user_email": user.email if user else "未知用户",
        "generation_task_id": task.generation_task_id,
        "portrait_index": task.portrait_index,
        "status": task.status,
        "progress": task.progress,
        "duration_seconds": task.duration_seconds,
        "scene_style": task.scene_style,
        "preview_url": task.preview_url,
        "video_url": task.video_url,
        "error_message": task.error_message,
        "created_at": format_datetime(task.created_at),
        "updated_at": format_datetime(task.updated_at),
    }


def serialize_archive_admin(archive: Archive, user: User | None) -> dict[str, Any]:
    """序列化管理端档案字段。"""
    return {
        "id": archive.id,
        "user_id": archive.user_id,
        "user_email": user.email if user else "未知用户",
        "task_id": archive.task_id,
        "identity_name": archive.identity_name,
        "era": archive.era,
        "summary": archive.summary,
        "cover_url": archive.cover_url,
        "created_at": format_datetime(archive.created_at),
    }


def serialize_chat_session_admin(session: ChatSession, user: User | None, message_count: int) -> dict[str, Any]:
    """序列化管理端聊天会话字段。"""
    return {
        "id": session.id,
        "user_id": session.user_id,
        "user_email": user.email if user else "未知用户",
        "archive_id": session.archive_id,
        "role_name": session.role_name,
        "memory_summary": session.memory_summary,
        "message_count": message_count,
        "created_at": format_datetime(session.created_at),
    }


@router.post("/auth/login")
def login_admin(payload: AdminLoginRequest, db: Session = Depends(get_db)):
    """管理员登录，成功后返回管理端访问令牌。"""
    admin_user = db.query(AdminUser).filter(AdminUser.username == payload.username.strip()).first()
    if not admin_user or not admin_user.is_active or admin_user.password_hash != hash_password(payload.password):
        raise HTTPException(status_code=401, detail="管理员账号或密码错误")
    token = secrets.token_urlsafe(32)
    session = AdminSession(
        admin_user_id=admin_user.id,
        token_hash=create_token_hash(token),
        expires_at=datetime.utcnow() + timedelta(hours=settings.admin_session_hours),
    )
    db.add(session)
    db.commit()
    return {
        "token": token,
        "admin": serialize_admin_user(admin_user),
        "expires_at": format_datetime(session.expires_at),
    }


@router.get("/auth/me")
def get_admin_me(admin_user: AdminUser = Depends(require_admin_access)):
    """返回当前登录管理员信息。"""
    return {"admin": serialize_admin_user(admin_user)}


@router.get("/overview")
def get_admin_overview(_: AdminUser = Depends(require_admin_access), db: Session = Depends(get_db)):
    """返回管理端首页统计数据。"""
    return {
        "database": {
            "url": mask_database_url(settings.database_url),
        },
        "metrics": {
            "users": db.query(User).count(),
            "generation_tasks": db.query(GenerationTask).count(),
            "completed_tasks": db.query(GenerationTask).filter(GenerationTask.status == "completed").count(),
            "failed_tasks": db.query(GenerationTask).filter(GenerationTask.status == "failed").count(),
            "video_tasks": db.query(VideoTask).count(),
            "archives": db.query(Archive).count(),
            "chat_sessions": db.query(ChatSession).count(),
            "chat_messages": db.query(ChatMessage).count(),
        }
    }


@router.get("/users")
def list_admin_users(
    _: AdminUser = Depends(require_admin_access),
    db: Session = Depends(get_db),
    keyword: str = Query(default=""),
    limit: int = Query(default=50, ge=1, le=200),
):
    """返回管理端用户列表，支持邮箱和昵称搜索。"""
    query = db.query(User)
    if keyword:
        like_keyword = f"%{keyword.strip()}%"
        query = query.filter((User.email.ilike(like_keyword)) | (User.nickname.ilike(like_keyword)))
    users = query.order_by(User.id.desc()).limit(limit).all()
    return {"items": [serialize_user_admin(user) for user in users]}


@router.get("/generation-tasks")
def list_admin_generation_tasks(
    _: AdminUser = Depends(require_admin_access),
    db: Session = Depends(get_db),
    status: str = Query(default=""),
    limit: int = Query(default=50, ge=1, le=200),
):
    """返回管理端生成任务列表，支持按状态筛选。"""
    query = db.query(GenerationTask)
    if status:
        query = query.filter(GenerationTask.status == status)
    tasks = query.order_by(GenerationTask.id.desc()).limit(limit).all()
    user_map = {user.id: user for user in db.query(User).filter(User.id.in_({task.user_id for task in tasks})).all()} if tasks else {}
    upload_map = {upload.id: upload for upload in db.query(Upload).filter(Upload.id.in_({task.upload_id for task in tasks})).all()} if tasks else {}
    return {"items": [serialize_generation_task_admin(task, user_map.get(task.user_id), upload_map.get(task.upload_id)) for task in tasks]}


@router.get("/video-tasks")
def list_admin_video_tasks(
    _: AdminUser = Depends(require_admin_access),
    db: Session = Depends(get_db),
    status: str = Query(default=""),
    limit: int = Query(default=50, ge=1, le=200),
):
    """返回管理端视频任务列表，支持按状态筛选。"""
    query = db.query(VideoTask)
    if status:
        query = query.filter(VideoTask.status == status)
    tasks = query.order_by(VideoTask.id.desc()).limit(limit).all()
    user_map = {user.id: user for user in db.query(User).filter(User.id.in_({task.user_id for task in tasks})).all()} if tasks else {}
    return {"items": [serialize_video_task_admin(task, user_map.get(task.user_id)) for task in tasks]}


@router.get("/archives")
def list_admin_archives(
    _: AdminUser = Depends(require_admin_access),
    db: Session = Depends(get_db),
    limit: int = Query(default=50, ge=1, le=200),
):
    """返回管理端档案列表。"""
    archives = db.query(Archive).order_by(Archive.id.desc()).limit(limit).all()
    user_map = {user.id: user for user in db.query(User).filter(User.id.in_({item.user_id for item in archives})).all()} if archives else {}
    return {"items": [serialize_archive_admin(item, user_map.get(item.user_id)) for item in archives]}


@router.get("/chat-sessions")
def list_admin_chat_sessions(
    _: AdminUser = Depends(require_admin_access),
    db: Session = Depends(get_db),
    limit: int = Query(default=50, ge=1, le=200),
):
    """返回管理端聊天会话列表。"""
    sessions = db.query(ChatSession).order_by(ChatSession.id.desc()).limit(limit).all()
    user_map = {user.id: user for user in db.query(User).filter(User.id.in_({session.user_id for session in sessions})).all()} if sessions else {}
    counts = {
        session_id: count
        for session_id, count in db.query(ChatMessage.session_id, func.count(ChatMessage.id))
        .filter(ChatMessage.session_id.in_({session.id for session in sessions}))
        .group_by(ChatMessage.session_id)
        .all()
    } if sessions else {}
    return {"items": [serialize_chat_session_admin(session, user_map.get(session.user_id), counts.get(session.id, 0)) for session in sessions]}
