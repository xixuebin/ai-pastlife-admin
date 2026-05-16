from datetime import datetime

from fastapi import BackgroundTasks, Depends, FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.admin import init_super_admin, router as admin_router
from app.ai.provider import ModelProviderError, check_model_provider_live, get_model_provider_status
from app.config import settings
from app.database import check_database_connection, get_db, init_db
from app.models import ChatMessage, ChatSession, GenerationTask, VideoTask
from app.payments import PaymentConfigurationError, PaymentProviderError, capture_paypal_order, create_paypal_order, get_paypal_client_id, resolve_plan_title
from app.schemas import CapturePayPalOrderRequest, ChatMessageRequest, CreateGenerationRequest, CreatePayPalOrderRequest, CreateVideoRequest, LoginRequest, PaymentRequest, RegisterRequest, SavePortraitRequest, UnlockRequest, UpdateMembershipStylesRequest
from app.services import (
    apply_mock_checkout,
    authenticate_user,
    build_membership_overview,
    buy_extra_generation_credits,
    check_saved_portraits,
    create_photo_upload,
    create_generation_task,
    create_generation_task_record,
    create_registered_user,
    create_video_task,
    get_or_create_demo_user,
    list_or_create_chat_sessions,
    refresh_video_task,
    resolve_archive_cover_url,
    run_generation_task,
    save_portrait_as_archive,
    seed_archives,
    send_guest_chat_message,
    send_chat_message,
    serialize_task,
    serialize_video_task,
    unlock_task,
    update_membership_styles,
)
from app.storage.oss import ObjectStorageNotConfigured, ObjectStorageUploadError

# 测试环境使用更宽松的CORS配置
ALLOWED_ORIGINS = [
    settings.frontend_url,
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://127.0.0.1:3001",
    "http://localhost:3001",
    "http://8.219.165.167:3000",  # 测试环境固定地址
    "http://47.79.248.152:3000",  # 生产环境固定地址
]

app = FastAPI(title=settings.app_name)
app.include_router(admin_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS if settings.frontend_url else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    """应用启动时初始化数据库。"""
    init_db()
    from app.database import SessionLocal

    db = SessionLocal()
    try:
        init_super_admin(db)
    finally:
        db.close()


@app.get("/api/health")
def health_check():
    """返回健康检查结果。"""
    return {"status": "ok", "message": "服务运行正常"}


@app.get("/api/health/database")
def database_health_check():
    """返回数据库连通性检查结果。"""
    return check_database_connection()


@app.get("/api/health/model")
def model_health_check():
    """返回模型提供方配置状态。"""
    return get_model_provider_status()


@app.get("/api/health/model/live")
def model_live_health_check():
    """实时检查模型接口是否可调用。"""
    return check_model_provider_live()


def get_demo_user(x_demo_email: str | None = Header(default=None), db: Session = Depends(get_db)):
    """根据请求头获取当前演示用户，未登录时使用默认演示账号。"""
    return get_or_create_demo_user(db, x_demo_email or "demo@pastlife.ai")


def serialize_user(user):
    """序列化用户基础信息。"""
    return {
        "id": user.id,
        "email": user.email,
        "nickname": user.nickname,
        "plan_type": user.plan_type,
        "generation_credit": user.generation_credit,
        "chat_credit": user.chat_credit,
    }


@app.post("/api/auth/login/email")
def login_by_email(payload: LoginRequest, db: Session = Depends(get_db)):
    """使用邮箱和密码登录演示用户。"""
    try:
        user = authenticate_user(db, payload.email, payload.password)
    except ValueError as error:
        raise HTTPException(status_code=401, detail=str(error)) from error
    return {
        "token": f"demo-token-{user.id}",
        "user": serialize_user(user),
    }


@app.post("/api/auth/register/email")
def register_by_email(payload: RegisterRequest, db: Session = Depends(get_db)):
    """使用邮箱注册演示用户。"""
    try:
        user = create_registered_user(db, payload.email, payload.password, payload.nickname)
    except ValueError as error:
        status_code = 409 if "已注册" in str(error) else 400
        raise HTTPException(status_code=status_code, detail=str(error)) from error
    return {
        "token": f"demo-token-{user.id}",
        "user": serialize_user(user),
    }


@app.post("/api/auth/logout")
def logout():
    """退出登录，演示版由前端清理本地登录态。"""
    return {"status": "ok", "message": "已退出登录"}


@app.get("/api/users/me")
def get_current_user(user=Depends(get_demo_user)):
    """返回当前演示用户信息。"""
    return serialize_user(user)


@app.post("/api/uploads/photo")
async def upload_photo(file: UploadFile | None = File(default=None), db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """上传照片到对象存储并返回检测通过状态，允许无文件创建示例照片。"""
    try:
        upload = await create_photo_upload(db, user, file)
    except ObjectStorageNotConfigured as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except ObjectStorageUploadError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    return {"upload_id": upload.id, "file_url": upload.file_url, "face_check_status": upload.face_check_status}


@app.get("/api/generation/questions")
def get_questions():
    """返回问答配置，前端可按语言渲染。"""
    return {
        "questions": [
            {"key": "world_attraction", "title": "哪一个世界最先吸引你？", "options": ["古老城堡", "星光神殿", "荒漠道路", "月夜城市"]},
            {"key": "distant_voice", "title": "你听见远方传来的声音，它更像什么？", "options": ["战场号角", "神殿钟声", "商旅驼铃", "雨夜低语"]},
            {"key": "visual_style", "title": "选择你的视觉风格。", "options": ["暗黑史诗", "星辰神秘", "东方幻想", "赛博未来"]},
            {"key": "protect", "title": "你愿意跨越多世守护什么？", "options": ["爱", "真相", "家园", "权力"]},
            {"key": "ending", "title": "你更被哪种结局吸引？", "options": ["英雄史诗", "浪漫传奇", "悲剧美学", "治愈重生"]},
            {"key": "symbol", "title": "选择一个象征。", "options": ["剑", "月亮", "地图", "王冠"]},
            {"key": "reveal", "title": "你最想揭开什么？", "options": ["身份", "故事", "命运", "秘密"]},
        ]
    }


def run_generation_task_in_background(task_id: int):
    """后台执行人物肖像生成任务。"""
    from app.database import SessionLocal

    db = SessionLocal()
    try:
        run_generation_task(db, task_id)
    finally:
        db.close()


@app.post("/api/generation/tasks")
def create_task(payload: CreateGenerationRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """创建生成任务并快速返回，人物肖像在后台继续生成。"""
    try:
        task = create_generation_task_record(db, user, payload.upload_id, [item.model_dump() for item in payload.answers], payload.locale)
    except ValueError as error:
        raise HTTPException(status_code=402, detail=str(error)) from error
    background_tasks.add_task(run_generation_task_in_background, task.id)
    return serialize_task(task)


@app.get("/api/generation/tasks/{task_id}")
def get_task(task_id: int, db: Session = Depends(get_db)):
    """查询生成任务详情。"""
    task = db.get(GenerationTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="生成任务不存在")
    return serialize_task(task)


@app.post("/api/generation/tasks/{task_id}/unlock")
def unlock_generation_task(task_id: int, payload: UnlockRequest, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """解锁完整生成结果。"""
    task = db.get(GenerationTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="生成任务不存在")
    if payload.unlock_type not in {"credit", "mock_payment"}:
        raise HTTPException(status_code=400, detail="不支持的解锁方式")
    try:
        return serialize_task(unlock_task(db, user, task, consume_credit=payload.unlock_type == "credit"))
    except ValueError as error:
        raise HTTPException(status_code=402, detail=str(error)) from error


@app.post("/api/video/tasks")
def create_cinema_task(payload: CreateVideoRequest, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """创建 15-30 秒动态电影短片任务。"""
    task = db.get(GenerationTask, payload.task_id)
    if not task:
        raise HTTPException(status_code=404, detail="生成任务不存在")
    if task.user_id != user.id:
        raise HTTPException(status_code=403, detail="无权访问该生成任务")
    video_task = create_video_task(db, user, task, payload.portrait_index, payload.locale, payload.storyboard_prompt, payload.storyboard_scenes)
    return serialize_video_task(video_task)


@app.get("/api/video/tasks/{video_task_id}")
def get_cinema_task(video_task_id: int, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """查询动态电影短片任务详情。"""
    video_task = db.get(VideoTask, video_task_id)
    if not video_task:
        raise HTTPException(status_code=404, detail="视频任务不存在")
    if video_task.user_id != user.id:
        raise HTTPException(status_code=403, detail="无权访问该视频任务")
    return serialize_video_task(refresh_video_task(db, video_task))


@app.get("/api/video/tasks/by-generation/{task_id}")
def list_cinema_tasks_by_generation(task_id: int, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """按生成任务返回当前用户已创建的动态电影短片任务。"""
    generation_task = db.get(GenerationTask, task_id)
    if not generation_task:
        raise HTTPException(status_code=404, detail="生成任务不存在")
    if generation_task.user_id != user.id:
        raise HTTPException(status_code=403, detail="无权访问该生成任务")
    video_tasks = (
        db.query(VideoTask)
        .filter(VideoTask.user_id == user.id, VideoTask.generation_task_id == task_id)
        .order_by(VideoTask.id.desc())
        .all()
    )
    latest_by_portrait = {}
    for video_task in video_tasks:
        if video_task.portrait_index in latest_by_portrait:
            continue
        latest_by_portrait[video_task.portrait_index] = refresh_video_task(db, video_task)
    return {"items": [serialize_video_task(item) for item in latest_by_portrait.values()]}


@app.get("/api/archive")
def list_archive(db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """返回用户前世档案列表。"""
    archives = seed_archives(db, user)
    return {
        "items": [
            {
                "id": item.id,
                "task_id": item.task_id,
                "identity_name": item.identity_name,
                "era": item.era,
                "summary": item.summary,
                "cover_url": resolve_archive_cover_url(item.identity_name, item.era, item.summary, item.cover_url),
                "is_unlocked": bool(db.get(GenerationTask, item.task_id).is_unlocked) if item.task_id and db.get(GenerationTask, item.task_id) else False,
                "created_at": item.created_at.isoformat(),
            }
            for item in archives
        ]
    }


@app.get("/api/chat/sessions")
def list_chat_sessions(db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """返回聊天会话列表。"""
    sessions = list_or_create_chat_sessions(db, user)
    return {
        "items": [
            {"id": session.id, "archive_id": session.archive_id, "role_name": session.role_name, "memory_summary": session.memory_summary}
            for session in sessions
        ]
    }


@app.get("/api/chat/sessions/{session_id}/messages")
def list_chat_messages(session_id: int, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """返回指定会话的消息列表。"""
    session = db.get(ChatSession, session_id)
    if not session or session.user_id != user.id:
        raise HTTPException(status_code=404, detail="聊天会话不存在")
    messages = db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(ChatMessage.id).all()
    return {"items": [{"id": msg.id, "role": msg.role, "content": msg.content, "timestamp": msg.created_at.isoformat()} for msg in messages]}


@app.post("/api/chat/sessions/{session_id}/messages")
def create_chat_message(session_id: int, payload: ChatMessageRequest, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """发送聊天消息并返回最新消息列表。"""
    session = db.get(ChatSession, session_id)
    if not session or session.user_id != user.id:
        raise HTTPException(status_code=404, detail="聊天会话不存在")
    if session.role_name != payload.role_name:
        raise HTTPException(status_code=400, detail="当前聊天窗口与人物不匹配")
    try:
        messages = send_chat_message(db, user, session, payload.content, payload.locale)
    except ValueError as error:
        raise HTTPException(status_code=402, detail=str(error)) from error
    except ModelProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    return {"items": [{"id": msg.id, "role": msg.role, "content": msg.content, "timestamp": msg.created_at.isoformat()} for msg in messages]}


@app.post("/api/chat/guest/messages")
def create_guest_chat_message(payload: ChatMessageRequest):
    """为未登录游客提供临时角色对话，不读取或创建默认登录账号。"""
    try:
        messages = send_guest_chat_message(payload.content, payload.role_name, payload.locale)
    except ModelProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    # 为游客消息添加当前时间戳
    now = datetime.utcnow().isoformat()
    return {"items": [{"id": msg["id"], "role": msg["role"], "content": msg["content"], "timestamp": now if msg["role"] == "ai" else now} for msg in messages]}


@app.get("/api/membership/overview")
def membership_overview(db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """返回会员中心概览数据。"""
    return build_membership_overview(db, user)


@app.post("/api/membership/styles")
def save_membership_styles(payload: UpdateMembershipStylesRequest, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """保存用户编辑后的会员专属风格。"""
    try:
        user = update_membership_styles(db, user, payload.styles)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    return build_membership_overview(db, user)


@app.post("/api/payment/mock-checkout")
def mock_checkout(payload: PaymentRequest, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """完成演示支付并更新用户套餐额度。"""
    user = apply_mock_checkout(db, user, payload.plan_title)
    return build_membership_overview(db, user)


@app.get("/api/payment/paypal/config")
def paypal_config():
    """返回前端加载 PayPal SDK 所需的公开配置。"""
    try:
        client_id = get_paypal_client_id()
    except PaymentConfigurationError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    return {"client_id": client_id, "currency": settings.paypal_currency}


@app.post("/api/payment/paypal/orders")
def paypal_create_order(payload: CreatePayPalOrderRequest, user=Depends(get_demo_user)):
    """创建 PayPal 支付订单。"""
    try:
        return create_paypal_order(payload.plan_title)
    except PaymentConfigurationError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except PaymentProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@app.post("/api/payment/paypal/orders/capture")
def paypal_capture_order(payload: CapturePayPalOrderRequest, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """捕获 PayPal 订单，成功后同步用户套餐额度。"""
    try:
        payment = capture_paypal_order(payload.order_id)
    except PaymentConfigurationError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except PaymentProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    plan_title = resolve_plan_title(payment.get("plan_key", ""), payload.plan_title)
    user = apply_mock_checkout(db, user, plan_title)
    return build_membership_overview(db, user)


@app.post("/api/membership/buy-credits")
def buy_credits(db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """购买额外生成额度。"""
    user = buy_extra_generation_credits(db, user)
    return build_membership_overview(db, user)

@app.post("/api/archives/save-portrait")
def save_portrait_archive(payload: SavePortraitRequest, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """保存单个肖像为一份独立档案。"""
    try:
        archive = save_portrait_as_archive(db, user, payload.task_id, payload.portrait_index)
        return {
            "archive_id": archive.id,
            "identity_name": archive.identity_name,
            "era": archive.era,
            "cover_url": archive.cover_url,
            "summary": archive.summary,
            "membership": build_membership_overview(db, user),
            "message": "档案保存成功"
        }
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

@app.get("/api/archives/check-saved")
def check_portraits_saved(task_id: int, db: Session = Depends(get_db), user=Depends(get_demo_user)):
    """检查生成任务中已保存的肖像列表。"""
    return check_saved_portraits(db, user, task_id)
