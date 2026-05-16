import json
import urllib.error
import urllib.request
from typing import Any

from app.config import settings


class VideoGenerationNotConfigured(Exception):
    """视频生成模型配置缺失时抛出。"""


class VideoGenerationError(Exception):
    """视频生成模型调用失败时抛出。"""


def create_image_to_video_task(image_url: str, storyboard: dict[str, Any], locale: str = "zh-CN") -> dict[str, Any]:
    """调用百炼图生视频模型创建异步短片任务。"""
    if not settings.dashscope_api_key:
        raise VideoGenerationNotConfigured("视频生成模型未配置密钥")
    prompt = build_video_prompt(storyboard, locale)
    payload = {
        "model": settings.dashscope_video_model,
        "input": {
            "prompt": prompt,
            "img_url": image_url,
        },
        "parameters": {
            "resolution": settings.dashscope_video_resolution,
            "duration": settings.dashscope_video_duration,
            "prompt_extend": True,
            "watermark": False,
            "audio": True,
        },
    }
    request = urllib.request.Request(
        f"{settings.dashscope_video_base_url.rstrip('/')}/services/aigc/video-generation/video-synthesis",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {settings.dashscope_api_key}",
            "Content-Type": "application/json",
            "X-DashScope-Async": "enable",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=settings.model_timeout_seconds) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = _read_error_detail(error)
        raise VideoGenerationError(detail or f"视频任务创建失败：{error.code}") from error
    except urllib.error.URLError as error:
        raise VideoGenerationError("视频任务创建失败：无法连接模型服务") from error

    task_id = data.get("output", {}).get("task_id")
    if not task_id:
        raise VideoGenerationError("视频任务创建失败：模型未返回任务 ID")
    return {"provider_task_id": task_id, "raw": data, "prompt": prompt}


def query_image_to_video_task(provider_task_id: str) -> dict[str, Any]:
    """查询百炼图生视频异步任务状态。"""
    if not settings.dashscope_api_key:
        raise VideoGenerationNotConfigured("视频生成模型未配置密钥")
    request = urllib.request.Request(
        f"{settings.dashscope_video_base_url.rstrip('/')}/tasks/{provider_task_id}",
        headers={"Authorization": f"Bearer {settings.dashscope_api_key}"},
        method="GET",
    )
    try:
        with urllib.request.urlopen(request, timeout=settings.model_timeout_seconds) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = _read_error_detail(error)
        raise VideoGenerationError(detail or f"视频任务查询失败：{error.code}") from error
    except urllib.error.URLError as error:
        raise VideoGenerationError("视频任务查询失败：无法连接模型服务") from error


def download_video_bytes(video_url: str) -> bytes:
    """下载模型生成的短片文件，便于转存到 OSS。"""
    try:
        with urllib.request.urlopen(video_url, timeout=120) as response:
            return response.read()
    except urllib.error.URLError as error:
        raise VideoGenerationError("视频下载失败：无法读取模型结果") from error


def build_video_prompt(storyboard: dict[str, Any], locale: str = "zh-CN") -> str:
    """根据分镜方案构建图生视频提示词。"""
    scenes = storyboard.get("scenes") or []
    visual_effects = storyboard.get("visual_effects") or []
    custom_prompt = str(storyboard.get("storyboard_prompt") or "").strip()
    if locale.startswith("en"):
        return (
            "Create a 15-second cinematic image-to-video short from the portrait. "
            f"User storyboard direction: {custom_prompt}. " if custom_prompt else ""
        ) + (
            "Use the storyboard as multi-shot direction: "
            f"{'; '.join(str(scene) for scene in scenes)}. "
            f"Camera and visual language: {', '.join(str(item) for item in visual_effects)}. "
            "Keep the face identity stable, add subtle breathing motion, period-accurate vintage scene, "
            "slow push-in, parallax depth, film grain, dramatic but elegant lighting, and cinematic BGM. "
            "No subtitles, no text, no watermark."
        )
    return (
        "请基于这张肖像生成 15 秒电影感图生视频短片。"
        f"用户分镜要求：{custom_prompt}。" if custom_prompt else ""
    ) + (
        f"分镜方案：{'; '.join(str(scene) for scene in scenes)}。"
        f"视觉效果：{', '.join(str(item) for item in visual_effects)}。"
        "保持人物脸部身份稳定，加入轻微呼吸感、复古历史场景、缓慢推进、视差层次、胶片颗粒、戏剧化但高级的光影，并生成匹配氛围的 BGM。"
        "不要字幕，不要文字，不要水印。"
    )


def _read_error_detail(error: urllib.error.HTTPError) -> str:
    """读取模型错误响应并转为中文错误。"""
    try:
        data = json.loads(error.read().decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return ""
    message = data.get("message") or data.get("Message") or data.get("code") or data.get("Code")
    return f"视频模型调用失败：{message}" if message else ""
