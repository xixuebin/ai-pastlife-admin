import hashlib
import json
import mimetypes
import random
import re
from datetime import datetime
from pathlib import Path
from typing import Any

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.ai.provider import generate_chat_reply, generate_past_life_result
from app.ai.video import VideoGenerationError, VideoGenerationNotConfigured, create_image_to_video_task, download_video_bytes, query_image_to_video_task
from app.models import Archive, AuthCredential, ChatMessage, ChatSession, GenerationTask, Upload, User, VideoTask
from app.role_catalog import ROLE_CATALOG, normalize_role_image_url
from app.storage.oss import upload_public_bytes, upload_public_object

SAMPLE_COVER = "/assets/silent-knight.svg"
PASSWORD_RULE_MESSAGE = "密码至少 8 位，并且必须同时包含字母和数字"
DEFAULT_MEMBERSHIP_STYLES = ["宫廷", "赛博", "暗黑幻想", "东方古风", "星际", "复古电影", "蒸汽朋克", "水墨国风", "废土末日", "巴洛克", "未来机甲", "北欧神话"]
ARCHIVE_ROLE_COVERS = {
    "roman_knight": "/assets/role-portraits/roman-knight.png",
    "qin_general": "/assets/role-portraits/qin-general.png",
    "song_scholar": "/assets/role-portraits/song-scholar.png",
    "japanese_geisha": "/assets/role-portraits/japanese-geisha.png",
    "tang_beauty": "/assets/role-portraits/tang-beauty.png",
    "republic_student": "/assets/role-portraits/republic-student.png",
}
ARCHIVE_ROLE_KEYWORDS = {
    "japanese_geisha": ["日本", "京都", "艺伎", "藝伎", "geisha", "kyoto", "japanese"],
    "republic_student": ["民国", "學生", "学生", "校园", "新青年", "republic", "student", "campus"],
    "song_scholar": ["宋", "书生", "書生", "学者", "學者", "画院", "畫院", "文人", "诗", "詞", "词", "scholar", "song", "poet"],
    "tang_beauty": ["唐", "长安", "長安", "佳丽", "佳麗", "宫廷", "宮廷", "歌女", "美人", "仕女", "beauty", "tang", "palace", "courtesan"],
    "qin_general": ["秦国", "秦軍", "秦军", "秦地", "秦将", "秦將", "将军", "將軍", "战国", "戰國", "甲胄", "军营", "軍營", "general", "qin"],
    "roman_knight": ["罗马", "羅馬", "百夫长", "百夫長", "军团", "軍團", "骑士", "騎士", "中世纪", "中世紀", "城堡", "守护者", "守護者", "roman", "centurion", "legion", "knight", "medieval", "castle", "guardian"],
}
KNOWN_DEFAULT_COVERS = set(ARCHIVE_ROLE_COVERS.values()) | {
    SAMPLE_COVER,
    "/assets/role-portraits/roman-knight.svg",
    "/assets/role-portraits/qin-general.svg",
    "/assets/role-portraits/song-scholar.svg",
    "/assets/role-portraits/japanese-geisha.svg",
    "/assets/role-portraits/tang-beauty.svg",
    "/assets/role-portraits/republic-student.svg",
    "/assets/default-portraits/roman-knight-hd.webp",
    "/assets/default-portraits/roman-knight.webp",
    "/assets/default-portraits/qin-general.webp",
    "/assets/default-portraits/song-scholar.webp",
    "/assets/default-portraits/japanese-geisha.webp",
    "/assets/default-portraits/tang-beauty.webp",
    "/assets/default-portraits/republic-student.webp",
}


def pick_default_membership_styles(count: int = 3) -> list[str]:
    """随机抽取默认会员专属风格，供新用户首次进入会员中心使用。"""
    style_count = min(max(count, 1), len(DEFAULT_MEMBERSHIP_STYLES))
    return random.sample(DEFAULT_MEMBERSHIP_STYLES, style_count)


def normalize_task_portrait_images(result: dict[str, Any]) -> dict[str, Any]:
    """将历史任务中的旧角色图片地址转换为当前 AI 写实 PNG 地址。"""
    normalized_result = dict(result)
    portraits: list[dict[str, Any]] = []
    for portrait in normalized_result.get("portraits", []) or []:
        if not isinstance(portrait, dict):
            continue
        normalized_portrait = dict(portrait)
        normalized_portrait["preview_url"] = normalize_role_image_url(normalized_portrait.get("preview_url"))
        normalized_portrait["hd_url"] = normalize_role_image_url(normalized_portrait.get("hd_url"))
        portraits.append(normalized_portrait)
    if portraits:
        normalized_result["portraits"] = portraits
    return normalized_result


def validate_password_rule(password: str) -> None:
    """校验演示账号密码规则。"""
    if len(password or "") < 8 or not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise ValueError(PASSWORD_RULE_MESSAGE)


def hash_password(password: str) -> str:
    """生成演示用密码摘要，正式环境应替换为 bcrypt 或 argon2。"""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def get_or_create_demo_user(db: Session, email: str = "demo@pastlife.ai") -> User:
    """获取或创建演示用户，便于本地直接体验完整流程。"""
    user = db.query(User).filter(User.email == email).first()
    if user:
        return user
    user = User(
        email=email,
        nickname="前世旅人",
        style_preferences_json=json.dumps(pick_default_membership_styles(), ensure_ascii=False),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        existing_user = db.query(User).filter(User.email == email).first()
        if existing_user:
            return existing_user
        raise
    db.refresh(user)
    return user


def create_registered_user(db: Session, email: str, password: str, nickname: str = "前世旅人") -> User:
    """创建演示注册用户，邮箱重复时返回明确错误。"""
    validate_password_rule(password)
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise ValueError("该邮箱已注册")
    user = User(
        email=email,
        nickname=nickname or "前世旅人",
        style_preferences_json=json.dumps(pick_default_membership_styles(), ensure_ascii=False),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    credential = AuthCredential(user_id=user.id, password_hash=hash_password(password))
    db.add(credential)
    db.commit()
    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    """校验邮箱密码并返回已认证用户。"""
    validate_password_rule(password)
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise ValueError("账号或密码错误")
    credential = db.query(AuthCredential).filter(AuthCredential.user_id == user.id).first()
    if not credential or credential.password_hash != hash_password(password):
        raise ValueError("账号或密码错误")
    return user


def create_demo_upload(db: Session, user: User) -> Upload:
    """创建演示上传记录，模拟照片上传成功。"""
    return create_upload_record(db, user, SAMPLE_COVER, 512000, "image/svg+xml")


def create_upload_record(db: Session, user: User, file_url: str, file_size: int, file_type: str = "image/jpeg") -> Upload:
    """创建真实上传记录，保存可公开访问的图片地址。"""
    upload = Upload(user_id=user.id, file_url=file_url, file_size=file_size, file_type=file_type)
    db.add(upload)
    db.commit()
    db.refresh(upload)
    return upload


async def create_photo_upload(db: Session, user: User, file: Any | None) -> Upload:
    """读取用户上传图片，保存到对象存储并创建上传记录。"""
    if file is None:
        return create_demo_upload(db, user)
    content = await file.read()
    uploaded = upload_public_object(user.id, file.filename, file.content_type or "application/octet-stream", content)
    return create_upload_record(db, user, uploaded["file_url"], uploaded["file_size"], uploaded["file_type"])


def build_generation_result(locale: str = "zh-CN", answers: list[dict[str, str]] | None = None) -> dict[str, Any]:
    """通过统一模型入口构建生成结果，保留旧服务方法便于内部复用。"""
    return generate_past_life_result(answers or [], locale)


def create_generation_task_record(db: Session, user: User, upload_id: int, answers: list[dict[str, str]], locale: str = "zh-CN") -> GenerationTask:
    """创建生成任务记录，图片生成在后台继续执行。"""
    # 检查剩余额度
    remaining_generation = user.generation_credit - user.used_generation
    if remaining_generation <= 0:
        raise ValueError("生成额度不足，请先购买额度")
    upload = db.get(Upload, upload_id)
    if not upload or upload.user_id != user.id:
        raise ValueError("上传照片不存在，请重新上传")

    user.locale = locale
    task = GenerationTask(
        user_id=user.id,
        upload_id=upload_id,
        status="pending",
        progress=5,
        current_step="任务已创建，等待生成",
        answers_json=json.dumps(answers, ensure_ascii=False),
        result_json="{}",
    )
    db.add(task)
    user.used_generation += 1
    db.commit()
    db.refresh(task)
    return task


def create_generation_task(db: Session, user: User, upload_id: int, answers: list[dict[str, str]], locale: str = "zh-CN") -> GenerationTask:
    """兼容旧调用：同步创建并执行生成任务。"""
    task = create_generation_task_record(db, user, upload_id, answers, locale)
    return run_generation_task(db, task.id)


def run_generation_task(db: Session, task_id: int) -> GenerationTask:
    """执行生成任务并持续写入进度，供后台任务调用。"""
    task = db.get(GenerationTask, task_id)
    if not task:
        raise ValueError("生成任务不存在")
    user = db.get(User, task.user_id)
    upload = db.get(Upload, task.upload_id)
    if not user or not upload:
        raise ValueError("生成任务数据不完整")

    try:
        answers = json.loads(task.answers_json or "[]")
        locale = user.locale or "zh-CN"
        is_zh = locale.startswith("zh")
        task.status = "processing"
        task.progress = 15
        task.current_step = "正在分析问答偏好" if is_zh else "Analyzing your answers"
        db.commit()

        visual_style = _extract_visual_style(answers)
        member_styles = ensure_membership_styles(db, user)
        task.progress = 28
        task.current_step = "正在生成前世故事" if is_zh else "Generating your past-life story"
        db.commit()

        result = build_generation_result_with_images(
            user_photo_url=upload.file_url,
            answers=answers,
            locale=locale,
            visual_style=visual_style,
            member_styles=member_styles,
            progress_callback=lambda progress, step: _update_generation_progress(db, task.id, progress, step),
        )

        task = db.get(GenerationTask, task_id)
        task.result_json = json.dumps(result, ensure_ascii=False)
        task.status = "completed"
        task.progress = 100
        task.current_step = "生成完成"
        db.commit()
        db.refresh(task)
        ensure_archive_for_task(db, user, task)
        return task
    except Exception as error:
        task = db.get(GenerationTask, task_id)
        if task:
            task.status = "failed"
            task.progress = min(task.progress or 0, 99)
            task.current_step = "生成失败"
            task.error_message = str(error)
            db.commit()
            db.refresh(task)
            return task
        raise


def _update_generation_progress(db: Session, task_id: int, progress: int, current_step: str) -> None:
    """更新生成任务进度，避免长任务期间前端只能等待。"""
    task = db.get(GenerationTask, task_id)
    if not task:
        return
    task.progress = max(task.progress or 0, min(progress, 98))
    task.current_step = current_step
    task.status = "processing"
    db.commit()


def _extract_visual_style(answers: list[dict[str, str]]) -> str:
    """从用户答案中提取视觉风格。"""
    for answer in answers:
        if answer.get("key") == "visual_style":
            return answer.get("value", "暗黑史诗")
    return "暗黑史诗"


def build_generation_result_with_images(
    user_photo_url: str,
    answers: list[dict[str, str]],
    locale: str = "zh-CN",
    visual_style: str = "暗黑史诗",
    member_styles: list[str] | None = None,
    progress_callback=None,
) -> dict[str, Any]:
    """构建完整生成结果，包含图片和故事。"""
    styles = [style for style in (member_styles or []) if style in DEFAULT_MEMBERSHIP_STYLES]
    style_reference = "、".join(styles)
    enriched_answers = _append_member_style_context(answers, styles, locale)
    # 先生成文字描述
    text_result = generate_past_life_result(enriched_answers, locale)
    if progress_callback:
        progress_callback(
            38,
            "前世故事已生成，正在准备人物肖像"
            if locale.startswith("zh")
            else "Past-life story ready, preparing portraits",
        )
    
    identity_name = text_result.get("identity_name", "神秘旅者")
    era = text_result.get("era", "远古时代")
    summary = text_result.get("summary", "")
    
    # 限制故事长度为30-50字
    stories = text_result.get("stories", [])
    normalized_stories = []
    for story in stories:
        content = story.get("content", "")
        # 确保故事内容在30-50字之间
        if len(content) > 50:
            content = content[:50]
        elif len(content) < 30:
            content = content + "..." * (30 - len(content))
        normalized_stories.append({
            "title": story.get("title", "命运的开始"),
            "content": content[:50],  # 严格限制50字
        })
    
    # 确保至少3个故事
    while len(normalized_stories) < 3:
        fallback_story = _generate_fallback_story(locale, len(normalized_stories))
        normalized_stories.append(fallback_story)
    
    # 尝试生成历史人物图片（使用用户照片作为参考）
    from app.ai.image import generate_historical_portraits, ImageGenerationError, ImageGenerationNotConfigured
    
    portraits = []
    try:
        print(f"[DEBUG] 开始生成图片：用户照片={user_photo_url}")
        # NEW: 生成5个不同历史人物的肖像（自动选择多样化人物）
        portraits = generate_historical_portraits(
            user_photo_url=user_photo_url,
            locale=locale,
            count=5,
            similarity=0.3,  # 30%相似度
            style_reference=style_reference,
            progress_callback=progress_callback,
        )
        print(f"[DEBUG] 图片生成成功，数量={len(portraits)}")
    except ImageGenerationNotConfigured as e:
        print(f"[WARN] 图片生成未配置: {e}")
        # 图片生成失败时，使用预制图片
        from app.role_catalog import pick_role_portraits
        portraits = pick_role_portraits(locale, 5)
        # 标记除了第一张外都锁定
        for i, p in enumerate(portraits):
            p["locked"] = i > 0
    except ImageGenerationError as e:
        print(f"[ERROR] 图片生成失败: {e}")
        # 图片生成失败时，使用预制图片
        from app.role_catalog import pick_role_portraits
        portraits = pick_role_portraits(locale, 5)
        # 标记除了第一张外都锁定
        for i, p in enumerate(portraits):
            p["locked"] = i > 0
    except Exception as e:
        print(f"[ERROR] 图片生成异常: {type(e).__name__}: {e}")
        # 其他异常也使用预制图片
        from app.role_catalog import pick_role_portraits
        portraits = pick_role_portraits(locale, 5)
        for i, p in enumerate(portraits):
            p["locked"] = i > 0
    
    return {
        "identity_name": identity_name,
        "era": era,
        "tags": text_result.get("tags", ["神秘", "传奇"]),
        "summary": summary[:100],  # 限制摘要长度
        "portraits": portraits,
        "stories": normalized_stories,
        "soul_cinema": text_result.get("soul_cinema", {"status": "pending"}),
    }


def _append_member_style_context(answers: list[dict[str, str]], styles: list[str], locale: str) -> list[dict[str, str]]:
    """把会员专属风格补充进模型问答上下文，让故事生成参考用户风格。"""
    if not styles:
        return answers
    if locale.startswith("zh"):
        value = f"请在人物身份、故事气质和视觉意象中参考会员专属风格：{'、'.join(styles)}。不要机械堆砌风格词，保持历史身份可信。"
        label = "会员专属风格"
    else:
        value = f"Use these membership-exclusive style preferences as subtle references for identity, story tone and visual motifs: {', '.join(styles)}. Keep the historical identity credible."
        label = "Membership exclusive styles"
    return [
        *answers,
        {
            "key": "membership_styles",
            "label": label,
            "value": value,
        },
    ]


def _generate_fallback_story(locale: str, index: int) -> dict[str, str]:
    """生成备用故事。"""
    fallbacks_zh = [
        {"title": "命运的召唤", "content": "一个偶然的契机，让我踏上了这条不归路..."},
        {"title": "转折时刻", "content": "命运的齿轮开始转动，一切都将改变..."},
        {"title": "传奇终章", "content": "岁月流转，这段故事终将成为永恒传说..."},
    ]
    fallbacks_en = [
        {"title": "Call of Destiny", "content": "A chance moment led me on this path..."},
        {"title": "Turning Point", "content": "The gears of fate began to turn..."},
        {"title": "Legend's End", "content": "Time passes, this story becomes eternal..."},
    ]
    fallbacks = fallbacks_zh if locale.startswith("zh") else fallbacks_en
    return fallbacks[index] if index < len(fallbacks) else fallbacks[0]


def infer_archive_role_key(identity_name: str = "", era: str = "", summary: str = "") -> str:
    """根据身份、时代和故事摘要推断最接近的默认人物图片。"""
    text = f"{identity_name} {era} {summary}".lower()
    scores: dict[str, int] = {}
    for role_key, keywords in ARCHIVE_ROLE_KEYWORDS.items():
        scores[role_key] = sum(1 for keyword in keywords if keyword.lower() in text)
    best_role = max(scores, key=scores.get)
    return best_role if scores[best_role] > 0 else "roman_knight"


def resolve_archive_cover_url(identity_name: str = "", era: str = "", summary: str = "", current_cover_url: str = "") -> str:
    """解析档案封面图，确保默认图和历史身份尽量一致。"""
    role_key = infer_archive_role_key(identity_name, era, summary)
    matched_cover = ARCHIVE_ROLE_COVERS[role_key]
    current_cover_url = normalize_role_image_url(current_cover_url)
    if not current_cover_url or current_cover_url in KNOWN_DEFAULT_COVERS:
        return matched_cover
    return current_cover_url


def serialize_task(task: GenerationTask) -> dict[str, Any]:
    """序列化生成任务，隐藏未解锁的完整内容。"""
    result = normalize_task_portrait_images(json.loads(task.result_json or "{}"))
    preview = {
        "identity_name": result.get("identity_name"),
        "summary": result.get("summary"),
        "cover_url": result.get("portraits", [{}])[0].get("preview_url"),
        "portraits": result.get("portraits", [])[:5],
    }
    return {
        "task_id": task.id,
        "status": task.status,
        "progress": task.progress,
        "current_step": task.current_step,
        "is_unlocked": task.is_unlocked,
        "error_message": task.error_message,
        "preview": preview,
        "result": result if task.is_unlocked else None,
    }


def ensure_archive_for_task(db: Session, user: User, task: GenerationTask) -> Archive:
    """确保生成任务有对应档案，避免离开结果页后丢失入口。"""
    result = json.loads(task.result_json or "{}")
    portrait = _get_result_portrait(result, 0)
    portrait_identity = str(portrait.get("name") or result.get("identity_name") or "前世身份")
    portrait_era = str(portrait.get("era") or result.get("era") or "未知时代")
    portrait_summary = str(portrait.get("story") or result.get("summary") or "")
    portrait_cover = portrait.get("hd_url") or portrait.get("preview_url") or ""
    archive_result = {
        **result,
        "portrait_index": 0,
        "portrait": portrait,
        "identity_name": portrait_identity,
        "era": portrait_era,
        "summary": portrait_summary,
    }
    cover_url = resolve_archive_cover_url(
        portrait_identity,
        portrait_era,
        portrait_summary,
        portrait_cover,
    )
    existing = _find_existing_portrait_archive(db, user.id, task.id, 0)
    if existing:
        existing.identity_name = portrait_identity or existing.identity_name
        existing.era = portrait_era or existing.era
        existing.summary = portrait_summary or existing.summary
        existing.cover_url = cover_url
        existing.result_json = json.dumps(archive_result, ensure_ascii=False)
        db.commit()
        db.refresh(existing)
        return existing
    # 检查剩余额度
    remaining_archive = user.archive_quota - user.used_archive
    if remaining_archive <= 0:
        raise ValueError("云端档案额度不足，请先购买额度")
    # 增加已用额度计数
    user.used_archive += 1
    archive = Archive(
        user_id=user.id,
        task_id=task.id,
        identity_name=portrait_identity,
        era=portrait_era,
        summary=portrait_summary,
        cover_url=cover_url,
        result_json=json.dumps(archive_result, ensure_ascii=False),
    )
    db.add(archive)
    db.commit()
    db.refresh(archive)
    return archive


def _get_result_portrait(result: dict[str, Any], portrait_index: int) -> dict[str, Any]:
    """从生成结果中读取指定肖像，缺失时返回空字典避免自动归档串名。"""
    portraits = result.get("portraits")
    if not isinstance(portraits, list) or portrait_index >= len(portraits):
        return {}
    portrait = portraits[portrait_index]
    return portrait if isinstance(portrait, dict) else {}


def _find_existing_portrait_archive(db: Session, user_id: int, task_id: int, portrait_index: int) -> Archive | None:
    """查找指定任务和肖像索引的既有档案，兼容旧完整任务自动归档数据。"""
    archives = db.query(Archive).filter(Archive.user_id == user_id, Archive.task_id == task_id).order_by(Archive.id).all()
    fallback_archive = None
    for archive in archives:
        try:
            data = json.loads(archive.result_json or "{}")
        except (TypeError, ValueError):
            data = {}
        index = data.get("portrait_index")
        if index == portrait_index:
            return archive
        if portrait_index == 0 and index is None and isinstance(data.get("portraits"), list):
            fallback_archive = fallback_archive or archive
    return fallback_archive


def unlock_task(db: Session, user: User, task: GenerationTask, consume_credit: bool = True) -> GenerationTask:
    """使用生成额度解锁完整结果，并同步创建档案。"""
    if not task.is_unlocked:
        if consume_credit:
            # 检查剩余额度
            remaining_generation = user.generation_credit - user.used_generation
            if remaining_generation <= 0:
                raise ValueError("生成额度不足，请先购买额度")
            # 增加已用额度计数
            user.used_generation += 1
        task.is_unlocked = True
    db.commit()
    db.refresh(task)
    ensure_archive_for_task(db, user, task)
    return task


def build_video_metadata(locale: str = "zh-CN", portrait: dict[str, Any] | None = None, storyboard_prompt: str = "", storyboard_scenes: list[str] | None = None) -> dict[str, Any]:
    """构建动态电影短片的镜头方案，支持按人物身份和用户自定义提示词生成。"""
    portrait = portrait or {}
    role_name = str(portrait.get("name") or "").strip()
    role_era = str(portrait.get("era") or "").strip()
    role_story = str(portrait.get("story") or "").strip()
    role_tags = portrait.get("tags") if isinstance(portrait.get("tags"), list) else []
    clean_prompt = storyboard_prompt.strip()
    clean_scenes = [str(scene).strip() for scene in storyboard_scenes or [] if str(scene).strip()]
    if locale.startswith("en"):
        default_scenes = [
            f"Open on a period-accurate {role_era or 'historical'} environment that reflects {role_name or 'the portrait identity'}.",
            f"The portrait gains subtle breathing motion while the camera reveals details tied to {', '.join(role_tags[:3]) or 'the character memory'}.",
            role_story or "A symbolic object moves through light and dust, suggesting an untold past-life memory.",
            "The final shot holds on the eyes, then fades out with elegant cinematic restraint.",
        ]
        return {
            "title": f"{role_name}: Cinematic Memory" if role_name else "Cinematic Past-Life Memory",
            "format": "9:16 cinematic short",
            "duration_range": "15-30s",
            "role_name": role_name,
            "role_era": role_era,
            "role_tags": role_tags,
            "storyboard_prompt": clean_prompt,
            "scenes": clean_scenes or default_scenes,
            "visual_effects": ["period-accurate setting", "film grain", "shallow depth of field", "slow parallax", "subtle portrait animation"],
            "bgm": "cinematic ambient score matched to the character era and emotional tone",
        }
    default_scenes = [
        f"开场呈现符合「{role_era or '历史时代'}」的场景氛围，突出「{role_name or '当前肖像'}」的身份气质。",
        f"肖像产生轻微呼吸感，镜头捕捉与「{'、'.join(role_tags[:3]) or '人物记忆'}」相关的服饰、器物和空间细节。",
        role_story or "象征性物件穿过光影与尘埃，暗示一段未被说出的前世记忆。",
        "最终镜头停留在人物眼神或关键道具上，以电影级光影和音乐收束。",
    ]
    return {
        "title": f"{role_name}：前世电影记忆" if role_name else "前世电影记忆",
        "format": "9:16 电影短片",
        "duration_range": "15-30 秒",
        "role_name": role_name,
        "role_era": role_era,
        "role_tags": role_tags,
        "storyboard_prompt": clean_prompt,
        "scenes": clean_scenes or default_scenes,
        "visual_effects": ["时代准确场景", "胶片颗粒", "浅景深", "慢速视差", "肖像轻微动态"],
        "bgm": "根据人物时代和情绪自动匹配的电影配乐",
    }


def create_video_task(db: Session, user: User, generation_task: GenerationTask, portrait_index: int = 0, locale: str = "zh-CN", storyboard_prompt: str = "", storyboard_scenes: list[str] | None = None) -> VideoTask:
    """创建肖像动态电影短片任务，并调用真实图生视频模型。"""
    result = json.loads(generation_task.result_json or "{}")
    portraits = result.get("portraits") or [{"preview_url": SAMPLE_COVER}]
    safe_index = min(max(portrait_index, 0), max(len(portraits) - 1, 0))
    existing_task = (
        db.query(VideoTask)
        .filter(
            VideoTask.user_id == user.id,
            VideoTask.generation_task_id == generation_task.id,
            VideoTask.portrait_index == safe_index,
            VideoTask.status.in_(["pending", "processing", "completed"]),
        )
        .order_by(VideoTask.id.desc())
        .first()
    )
    if existing_task and (existing_task.status != "completed" or existing_task.video_url):
        return refresh_video_task(db, existing_task)
    preview_url = portraits[safe_index].get("hd_url") or portraits[safe_index].get("preview_url") or SAMPLE_COVER
    portrait = portraits[safe_index] if portraits else {}
    metadata = build_video_metadata(locale, portrait, storyboard_prompt, storyboard_scenes)
    provider_task = None
    status = "pending"
    progress = 8
    error_message = ""
    try:
        source_image_url = ensure_public_video_source(user, preview_url)
        provider_task = create_image_to_video_task(source_image_url, metadata, locale)
        metadata["source_image_url"] = source_image_url
        metadata["provider_task_id"] = provider_task["provider_task_id"]
        metadata["provider_prompt"] = provider_task["prompt"]
    except (ValueError, VideoGenerationError, VideoGenerationNotConfigured) as error:
        status = "failed"
        progress = 100
        error_message = str(error)
    video_task = VideoTask(
        user_id=user.id,
        generation_task_id=generation_task.id,
        portrait_index=safe_index,
        status=status,
        progress=progress,
        duration_seconds=15,
        scene_style=metadata["role_era"] or ("Period-accurate historical setting" if locale.startswith("en") else "符合人物时代的历史场景"),
        camera_motion="Slow push-in + subtle orbit + parallax" if locale.startswith("en") else "缓慢推进 + 轻微环绕 + 视差动效",
        bgm_mood=metadata["bgm"],
        preview_url=preview_url,
        video_url="",
        metadata_json=json.dumps(metadata, ensure_ascii=False),
        error_message=error_message,
    )
    db.add(video_task)
    db.commit()
    db.refresh(video_task)
    return video_task


def ensure_public_video_source(user: User, preview_url: str) -> str:
    """确保图生视频输入图是模型可访问的公网 URL。"""
    if preview_url.startswith("http://") or preview_url.startswith("https://"):
        return preview_url
    if not preview_url.startswith("/assets/"):
        raise ValueError("短片输入图片地址无效")
    # 直接将本地路径转换为公网URL（前端静态资源已通过公网可访问）
    # 使用环境变量配置的前端URL，默认为生产环境地址
    from app.config import settings
    base_url = settings.frontend_url or "http://8.219.165.167:3000"
    public_url = f"{base_url.rstrip('/')}{preview_url}"
    return public_url


def refresh_video_task(db: Session, video_task: VideoTask) -> VideoTask:
    """刷新真实视频任务状态，成功后将模型临时视频转存到 OSS。"""
    metadata = json.loads(video_task.metadata_json or "{}")
    provider_task_id = metadata.get("provider_task_id")
    if video_task.status in {"completed", "failed"} or not provider_task_id:
        return video_task
    try:
        remote = query_image_to_video_task(provider_task_id)
        output = remote.get("output") or {}
        task_status = str(output.get("task_status") or "").upper()
        metadata["provider_output"] = remote
        if task_status in {"PENDING", "RUNNING"}:
            video_task.status = "processing"
            video_task.progress = 35 if task_status == "PENDING" else 70
        elif task_status == "SUCCEEDED":
            model_video_url = extract_model_video_url(output)
            video_task.video_url = persist_generated_video(video_task.user_id, model_video_url)
            video_task.status = "completed"
            video_task.progress = 100
        elif task_status in {"FAILED", "CANCELED"}:
            video_task.status = "failed"
            video_task.progress = 100
            video_task.error_message = str(output.get("message") or output.get("code") or "视频生成失败")
        video_task.metadata_json = json.dumps(metadata, ensure_ascii=False)
        video_task.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(video_task)
    except (ValueError, VideoGenerationError) as error:
        video_task.status = "failed"
        video_task.progress = 100
        video_task.error_message = str(error)
        video_task.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(video_task)
    return video_task


def extract_model_video_url(output: dict[str, Any]) -> str:
    """从百炼任务输出中提取视频 URL。"""
    if output.get("video_url"):
        return output["video_url"]
    results = output.get("results")
    if isinstance(results, list) and results:
        first = results[0]
        if isinstance(first, dict):
            return first.get("url") or first.get("video_url") or ""
    raise VideoGenerationError("视频生成成功但未返回视频地址")


def persist_generated_video(user_id: int, model_video_url: str) -> str:
    """下载模型生成视频并转存到 public bucket。"""
    video_bytes = download_video_bytes(model_video_url)
    uploaded = upload_public_bytes(user_id, "cinema.mp4", "video/mp4", video_bytes, "videos")
    return uploaded["file_url"]


def serialize_video_task(video_task: VideoTask) -> dict[str, Any]:
    """序列化动态电影短片任务，供前端展示生成结果和分镜方案。"""
    return {
        "video_task_id": video_task.id,
        "task_id": video_task.generation_task_id,
        "portrait_index": video_task.portrait_index,
        "status": video_task.status,
        "progress": video_task.progress,
        "duration_seconds": video_task.duration_seconds,
        "scene_style": video_task.scene_style,
        "camera_motion": video_task.camera_motion,
        "bgm_mood": video_task.bgm_mood,
        "preview_url": video_task.preview_url,
        "video_url": video_task.video_url,
        "metadata": json.loads(video_task.metadata_json or "{}"),
        "error_message": video_task.error_message,
    }


def save_portrait_as_archive(db: Session, user: User, task_id: int, portrait_index: int) -> Archive:
    """保存单个肖像为一份独立档案，同时消耗生成额度和档案额度。"""
    # 查询生成任务
    task = db.query(GenerationTask).filter(GenerationTask.id == task_id, GenerationTask.user_id == user.id).first()
    if not task:
        raise ValueError("生成任务不存在")
    
    # 保存新肖像必须同时拥有生成额度和档案额度。
    remaining_generation = user.generation_credit - user.used_generation
    if remaining_generation <= 0:
        raise ValueError("生成额度不足，请先购买额度")
    
    # 解析生成结果
    result = json.loads(task.result_json or "{}")
    portraits = result.get("portraits", [])
    
    if not portraits or portrait_index >= len(portraits):
        raise ValueError("肖像不存在")
    
    # 检查是否已保存
    existing = db.query(Archive).filter(
        Archive.user_id == user.id,
        Archive.task_id == task_id,
        Archive.result_json.contains(f'"portrait_index": {portrait_index}')
    ).first()
    
    if existing:
        raise ValueError("该肖像已保存")
    
    # 检查档案额度
    remaining_archive = user.archive_quota - user.used_archive
    if remaining_archive <= 0:
        raise ValueError("档案额度不足，请先购买额度")
    
    # 提取单个肖像数据
    portrait = portraits[portrait_index]
    portrait_identity = portrait.get("name", "前世身份")
    portrait_era = portrait.get("era", "未知时代")
    portrait_story = portrait.get("story", "")
    portrait_cover = portrait.get("hd_url") or portrait.get("preview_url") or ""
    
    # 规范化图片地址
    portrait_cover = normalize_role_image_url(portrait_cover)
    
    # 如果AI返回的图片是默认图，根据身份信息推断合适的角色图片
    if portrait_cover in KNOWN_DEFAULT_COVERS or not portrait_cover:
        portrait_cover = resolve_archive_cover_url(
            portrait_identity,
            portrait_era,
            portrait_story,
            portrait_cover
        )
    
    # 构建单肖像档案数据
    archive_data = {
        "portrait_index": portrait_index,
        "portrait": portrait,
        "task_id": task_id,
        "answers": json.loads(task.answers_json or "[]"),
        "identity_name": portrait_identity,
        "era": portrait_era,
        "summary": portrait_story
    }
    
    # 同一事务内同时消耗两类额度，避免出现只扣其中一种的半状态。
    user.used_generation += 1
    user.used_archive += 1
    
    # 创建档案
    archive = Archive(
        user_id=user.id,
        task_id=task_id,
        identity_name=portrait_identity,
        era=portrait_era,
        summary=portrait_story,
        cover_url=portrait_cover,
        result_json=json.dumps(archive_data)
    )
    
    db.add(archive)
    db.commit()
    db.refresh(archive)
    
    return archive

def check_saved_portraits(db: Session, user: User, task_id: int) -> dict[str, Any]:
    """检查生成任务中已保存的肖像列表。"""
    archives = db.query(Archive).filter(Archive.user_id == user.id, Archive.task_id == task_id).all()
    
    saved_indices = []
    for archive in archives:
        try:
            data = json.loads(archive.result_json or "{}")
            index = data.get("portrait_index")
            if isinstance(index, int):
                saved_indices.append(index)
            elif isinstance(data.get("portraits"), list) and data["portraits"]:
                # 兼容旧自动归档数据：完整结果档案代表第一个肖像已保存。
                saved_indices.append(0)
        except:
            pass
    
    # 计算剩余额度
    remaining_quota = user.archive_quota - user.used_archive
    
    return {
        "saved_indices": sorted(set(saved_indices)),
        "saved_count": len(set(saved_indices)),
        "remaining_quota": remaining_quota,
        "total_portraits": 5
    }

def seed_archives(db: Session, user: User) -> list[Archive]:
    """同步用户已完成的生成任务到档案，不为空用户创建演示档案。"""
    for task in db.query(GenerationTask).filter(GenerationTask.user_id == user.id, GenerationTask.status == "completed").all():
        ensure_archive_for_task(db, user, task)
    return db.query(Archive).filter(Archive.user_id == user.id).all()


def list_or_create_chat_sessions(db: Session, user: User) -> list[ChatSession]:
    """获取或创建每个档案的独立聊天窗口，聊天人物名称与档案名称保持一致。"""
    archives = seed_archives(db, user)
    for archive in archives:
        ensure_archive_chat_session(db, user, archive)
    return (
        db.query(ChatSession)
        .filter(ChatSession.user_id == user.id, ChatSession.archive_id.isnot(None))
        .order_by(ChatSession.id)
        .all()
    )


def ensure_archive_chat_session(db: Session, user: User, archive: Archive) -> ChatSession:
    """确保单个档案拥有独立聊天会话，并同步档案人物名称。"""
    role_name = archive.identity_name or "前世身份"
    memory_summary = f"{role_name}记忆已开启 · 云端存档"
    session = db.query(ChatSession).filter(ChatSession.user_id == user.id, ChatSession.archive_id == archive.id).first()
    if session:
        session.role_name = role_name
        session.memory_summary = memory_summary
        # 只修正系统默认开场白，避免覆盖用户已经产生的真实聊天记录。
        first_message = db.query(ChatMessage).filter(ChatMessage.session_id == session.id, ChatMessage.role == "ai").order_by(ChatMessage.id).first()
        if first_message and str(first_message.content or "").startswith("我是") and "你的气息让我想起了很久以前的一段旧事" in first_message.content:
            first_message.content = f"我是{role_name}。你的气息让我想起了很久以前的一段旧事。"
        db.commit()
        db.refresh(session)
        return session
    session = ChatSession(user_id=user.id, archive_id=archive.id, role_name=role_name, memory_summary=memory_summary)
    db.add(session)
    db.commit()
    db.refresh(session)
    first = ChatMessage(session_id=session.id, role="ai", content=f"我是{role_name}。你的气息让我想起了很久以前的一段旧事。")
    db.add(first)
    db.commit()
    return session


def get_or_create_chat_session(db: Session, user: User, role_name: str = "罗马骑士") -> ChatSession:
    """获取或创建指定人物的独立聊天窗口。"""
    session = db.query(ChatSession).filter(ChatSession.user_id == user.id, ChatSession.role_name == role_name).first()
    if session:
        return session
    return create_chat_session(db, user, role_name)


def create_chat_session(db: Session, user: User, role_name: str) -> ChatSession:
    """创建指定人物聊天窗口，并写入角色开场白。"""
    session = ChatSession(user_id=user.id, role_name=role_name, memory_summary=f"{role_name}记忆已开启 · 云端存档")
    db.add(session)
    db.commit()
    db.refresh(session)
    first = ChatMessage(session_id=session.id, role="ai", content=f"我是{role_name}。你的气息让我想起了很久以前的一段旧事。")
    db.add(first)
    db.commit()
    return session


def send_chat_message(db: Session, user: User, session: ChatSession, content: str, locale: str = "zh-CN") -> list[ChatMessage]:
    """保存用户消息并通过统一模型入口生成 AI 回复。"""
    # 检查剩余额度
    remaining_chat = user.chat_credit - user.used_chat
    if remaining_chat <= 0:
        raise ValueError("AI 对话额度不足，请先购买额度")
    existing_messages = db.query(ChatMessage).filter(ChatMessage.session_id == session.id).order_by(ChatMessage.id).all()
    history = [{"role": message.role, "content": message.content} for message in existing_messages]
    reply = generate_chat_reply(history, content, locale, session.role_name)
    user_msg = ChatMessage(session_id=session.id, role="user", content=content)
    ai_msg = ChatMessage(
        session_id=session.id,
        role="ai",
        content=reply,
    )
    # 增加已用额度计数
    user.used_chat += 1
    db.add_all([user_msg, ai_msg])
    db.commit()
    return db.query(ChatMessage).filter(ChatMessage.session_id == session.id).order_by(ChatMessage.id).all()


def send_guest_chat_message(content: str, role_name: str = "罗马骑士", locale: str = "zh-CN") -> list[dict[str, Any]]:
    """为未登录游客生成临时聊天回复，不创建账号、不写入云端会话。"""
    reply = generate_chat_reply([], content, locale, role_name)
    return [
        {"id": "guest-user", "role": "user", "content": content},
        {"id": "guest-ai", "role": "ai", "content": reply},
    ]


def build_membership_overview(db: Session, user: User) -> dict[str, Any]:
    """汇总会员中心展示数据，包含总额度和剩余额度。"""
    # 历史数据或旧保存路径可能只扣档案额度，这里将生成额度用量校正到不低于档案用量。
    if user.used_archive > user.used_generation:
        user.used_generation = user.used_archive
        db.commit()
        db.refresh(user)
    selected_styles = ensure_membership_styles(db, user)
    archive_count = db.query(Archive).filter(Archive.user_id == user.id).count()
    # 计算剩余额度
    remaining_generation = user.generation_credit - user.used_generation
    remaining_chat = user.chat_credit - user.used_chat
    remaining_archive = user.archive_quota - user.used_archive
    return {
        "user_id": user.id,
        "email": user.email,
        "nickname": user.nickname,
        "plan_type": user.plan_type,
        "generation_credit": user.generation_credit,        # 生成总额度
        "remaining_generation": remaining_generation,       # 生成剩余额度
        "chat_credit": user.chat_credit,                  # 对话总额度
        "remaining_chat": remaining_chat,                  # 对话剩余额度
        "archive_quota": user.archive_quota,              # 档案总额度
        "remaining_archive": remaining_archive,            # 档案剩余额度
        "archive_count": archive_count,
        "styles": DEFAULT_MEMBERSHIP_STYLES,               # 固定 12 种可选会员风格
        "available_styles": DEFAULT_MEMBERSHIP_STYLES,
        "selected_styles": selected_styles,
    }


def get_membership_styles(user: User) -> list[str]:
    """读取用户已选择的会员专属风格，只保留固定候选风格。"""
    try:
        styles = json.loads(user.style_preferences_json or "[]")
    except (TypeError, ValueError):
        styles = []
    clean_styles = []
    for style in styles:
        clean_style = str(style).strip()
        if clean_style in DEFAULT_MEMBERSHIP_STYLES and clean_style not in clean_styles:
            clean_styles.append(clean_style)
    return clean_styles


def ensure_membership_styles(db: Session, user: User, count: int = 3) -> list[str]:
    """确保用户至少拥有默认会员专属风格，空数据会随机补齐并保存。"""
    selected_styles = get_membership_styles(user)
    if selected_styles:
        return selected_styles
    selected_styles = pick_default_membership_styles(count)
    user.style_preferences_json = json.dumps(selected_styles, ensure_ascii=False)
    db.commit()
    db.refresh(user)
    return selected_styles


def update_membership_styles(db: Session, user: User, styles: list[str]) -> User:
    """保存用户从固定 12 种风格里选择的会员专属风格。"""
    clean_styles: list[str] = []
    for style in styles:
        clean_style = str(style).strip()
        if clean_style and clean_style not in DEFAULT_MEMBERSHIP_STYLES:
            raise ValueError("只能选择系统提供的会员专属风格")
        if clean_style and clean_style not in clean_styles:
            clean_styles.append(clean_style)
    if len(clean_styles) < 1:
        raise ValueError("至少保留 1 个会员专属风格")
    if len(clean_styles) > 12:
        raise ValueError("最多保存 12 个会员专属风格")
    user.style_preferences_json = json.dumps(clean_styles, ensure_ascii=False)
    db.commit()
    db.refresh(user)
    return user


def apply_mock_checkout(db: Session, user: User, plan_title: str) -> User:
    """根据演示支付套餐同步用户套餐和额度。"""
    
    # 单次套餐：$7.99
    if "单次" in plan_title or "Single" in plan_title:
        user.generation_credit += 5    # 生成额度+5
        user.chat_credit += 50          # 对话额度+50
        user.archive_quota += 5        # 档案额度+5
        user.plan_type = "single"
    
    # 三次套餐：$19.99（按单次×3计算）
    elif "3" in plan_title or "Pack" in plan_title or "三次" in plan_title:
        user.generation_credit += 15   # 生成额度+15（5×3）
        user.chat_credit += 150        # 对话额度+150（50×3）
        user.archive_quota += 15      # 档案额度+15（5×3）
        user.plan_type = "3-pack"
    
    # 轻会员：$4.99/月（方案A，每月重置）
    elif "轻会员" in plan_title or "Premium" in plan_title or "会员" in plan_title:
        user.generation_credit += 10   # 生成额度+10（每月重置）
        user.chat_credit += 100        # 对话额度+100（每月重置）
        user.archive_quota += 10      # 档案额度+10（每月重置）
        user.plan_type = "premium"
    
    # 默认无套餐
    else:
        user.plan_type = "none"
    
    db.commit()
    db.refresh(user)
    return user


def buy_extra_generation_credits(db: Session, user: User) -> User:
    """购买额外 3 次生成额度并同步用户余额。"""
    user.generation_credit += 3
    db.commit()
    db.refresh(user)
    return user
