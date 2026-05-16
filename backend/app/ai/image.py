"""
历史人物肖像生成模块（优化版）

功能：基于用户上传的照片，生成5张不同历史人物的肖像图片

核心特性（优化后）：
- ✨ NEW: 为5个不同历史人物生成肖像（而非同一人物的5个角度）
- 每个历史人物有独特的：时代背景、性别、性格特征、形象特征
- 根据人物特征定制不同的提示词
- 保持用户面部特征，但展现不同人物的风格
- 使用阿里云 DashScope qwen-image-edit-plus 模型
- 强制写实风格（禁止卡通/动画风格）

技术实现：
- multimodal-generation API endpoint（图片编辑专用）
- messages格式：包含base64编码的用户照片和编辑指令
- 每个历史人物独立调用API，使用定制提示词
- 自动上传到OSS存储

优化历程：
- 2026-05-01: 初版实现（同一人物的5个角度）
- 2026-05-02: 修复API调用问题
  * 使用正确的multimodal-generation endpoint
  * messages格式而非image+prompt格式
  * base64使用data URI格式
- 2026-05-02: 逻辑优化
  * ✨ 改为生成5个不同历史人物的肖像
  * ✨ 每个历史人物有独特的性格和形象特征
  * ✨ 根据人物特征定制专属提示词
  * ✨ 新增 historical_characters.py 配置文件

状态：✅ 人物肖像生成功能已完成并优化
"""

import json
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any

from app.config import settings
from app.storage.oss import upload_public_bytes
from app.historical_characters import get_diverse_characters, get_character_details, get_character_prompt


class ImageGenerationNotConfigured(Exception):
    """图片生成模型配置缺失时抛出。"""


class ImageGenerationError(Exception):
    """图片生成模型调用失败时抛出。"""


def generate_historical_portraits(
    user_photo_url: str,
    locale: str = "zh-CN",
    count: int = 5,
    similarity: float = 0.3,
    style_reference: str = "",
    progress_callback=None,
) -> list[dict[str, Any]]:
    """基于用户照片生成5个不同历史人物的肖像图片。
    
    NEW: 每个历史人物有独特的性格和形象特征
    
    Args:
        user_photo_url: 用户上传的照片URL
        locale: 语言 (zh-CN 或 en-US)
        count: 生成数量（默认5个不同历史人物）
        similarity: 相似度（保持用户面部特征）
        style_reference: 会员专属风格参考，用于影响画面气质
    
    Returns:
        生成的图片列表，每个历史人物一张肖像
        """
    if not settings.dashscope_api_key:
        print("[WARN] DashScope API Key未配置")
        raise ImageGenerationNotConfigured("图片生成模型未配置密钥")

    lang = "zh" if locale.startswith("zh") else "en"
    print("[INFO] 开始生成多样化历史人物肖像：")
    print(f"  - 用户照片: {user_photo_url}")
    print(f"  - 语言: {lang} ({locale})")
    print(f"  - 人物数量: {count}")
    print(f"  - 相似度: {similarity}")
    if style_reference:
        print(f"  - 会员专属风格参考: {style_reference}")

    # NEW: 选择5个不同的历史人物（确保多样性）
    character_ids = get_diverse_characters(count, lang)
    print(f"[INFO] 已选择历史人物: {character_ids}")

    portraits = [None] * len(character_ids)

    def generate_one(index: int, character_id: str) -> dict[str, Any]:
        """生成单个历史人物肖像，供受控并发调用。"""
        character = get_character_details(character_id, lang)
        try:
            # 获取历史人物的详细信息和定制提示词
            character_prompt = get_character_prompt(character_id, lang)
            
            # 根据语言获取正确的名称、故事、标签
            name = character.get("name", "")
            era = character.get("era", "")
            personality = character.get("personality", [])
            
            print(f"[INFO] 生成第 {index+1} 张肖像: {name} ({era})")
            print(f"  - 性格特征: {personality}")
            print(f"  - 提示词: {character_prompt[:80]}...")
            
            image_url = _generate_character_portrait(
                user_photo_url,
                character_id,
                character,
                character_prompt,
                similarity,
                lang,
                index + 1,
                style_reference,
            )
            print(f"[INFO] 第 {index+1} 张肖像生成成功: {image_url}")
            
            # 从role_catalog获取完整的人物信息（包含story和tags）
            from app.role_catalog import ROLE_CATALOG
            role_info = next((r for r in ROLE_CATALOG if r["id"] == character_id), None)
            
            if role_info:
                lang_key = "zh" if lang == "zh" else "en"
                story = role_info[lang_key].get("story", "")
                tags = role_info[lang_key].get("tags", [])
            else:
                story = ""
                tags = personality
            
            return {
                "id": character_id,
                "name": name,           # 根据locale返回中/英文
                "era": era,             # 根据locale返回中/英文
                "story": story,         # 根据locale返回中/英文故事
                "tags": tags,           # 根据locale返回中/英文标签
                "preview_url": image_url,
                "hd_url": image_url,
                "locked": index > 0,  # 第一张免费，其余锁定
                "character_details": character,
            }
        except ImageGenerationError as e:
            print(f"[ERROR] 第 {index+1} 张肖像生成失败: {e}")
            fallback_portrait = _get_character_fallback_portrait(character_id)
            return {
                "id": character_id,
                "name": character.get('name', f"历史人物{index+1}"),
                "era": character.get('era', ""),
                "preview_url": fallback_portrait,
                "hd_url": fallback_portrait,
                "locked": index > 0,
            }
        except Exception as e:
            print(f"[ERROR] 第 {index+1} 张肖像生成异常: {type(e).__name__}: {e}")
            fallback_portrait = _get_character_fallback_portrait(character_id)
            return {
                "id": character_id,
                "name": character.get('name', f"历史人物{index+1}"),
                "era": character.get('era', ""),
                "preview_url": fallback_portrait,
                "hd_url": fallback_portrait,
                "locked": index > 0,
            }

    max_workers = min(5, len(character_ids))
    completed_count = 0
    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        future_map = {
            executor.submit(generate_one, index, character_id): index
            for index, character_id in enumerate(character_ids)
        }
        for future in as_completed(future_map):
            index = future_map[future]
            portraits[index] = future.result()
            completed_count += 1
            if progress_callback:
                progress = 42 + int(completed_count / len(character_ids) * 50)
                step = (
                    f"已生成 {completed_count}/{len(character_ids)} 张人物肖像"
                    if lang == "zh"
                    else f"Generated {completed_count}/{len(character_ids)} portraits"
                )
                progress_callback(progress, step)

    final_portraits = [portrait for portrait in portraits if portrait]
    successful_count = len([p for p in final_portraits if "fallback" not in p.get("preview_url", "")])
    print(f"[INFO] 多样化肖像生成完成，成功数量: {successful_count}/{count}")
    return final_portraits


def _generate_character_portrait(
    user_photo_url: str,
    character_id: str,
    character: dict[str, Any],
    character_prompt: str,
    similarity: float,
    locale: str,
    index: int,
    style_reference: str = "",
) -> str:
    """生成特定历史人物的肖像图片。
    
    NEW: 为每个历史人物使用定制的提示词
    
    Args:
        user_photo_url: 用户照片URL
        character_id: 历史人物ID
        character: 历史人物详细信息
        character_prompt: 该人物的定制提示词
        similarity: 相似度
        locale: 语言
        index: 索引
        style_reference: 会员专属风格参考
    
    Returns:
        生成的图片URL
    """
    language = "English" if locale == "en" else "中文"
    
    # NEW: 构建包含人物特征的完整提示词
    full_prompt = _build_character_specific_prompt(
        character_prompt,
        character,
        similarity,
        language,
        index,
        style_reference,
    )

    # 如果有用户照片，使用qwen-image-edit-plus进行编辑
    if user_photo_url and similarity > 0:
        return _generate_with_qwen_edit(user_photo_url, full_prompt, similarity, index)
    
    # 否则使用纯文本生成
    payload = {
        "model": "wan2.7-image-pro",
        "input": {"prompt": full_prompt},
        "parameters": {
            "style": "<realistic>",
            "size": "1024*1024",
            "n": 1,
        },
    }

    request = urllib.request.Request(
        f"{settings.dashscope_image_base_url.rstrip('/')}/services/aigc/image-generation/generation",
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
        raise ImageGenerationError(detail or f"图片生成失败：{error.code}") from error

    task_id = data.get("output", {}).get("task_id")
    if not task_id:
        raise ImageGenerationError("图片任务创建失败：未返回任务ID")

    return _wait_for_image_task(task_id, index)


def _build_character_specific_prompt(
    character_prompt: str,
    character: dict[str, Any],
    similarity: float,
    language: str,
    index: int,
    style_reference: str = "",
) -> str:
    """NEW: 为特定历史人物构建定制的提示词。
    
    根据人物的：
    - 时代背景
    - 性格特征
    - 形象特征
    - 服装风格
    构建独特的提示词
    """
    realism_keywords = "photorealistic, realistic portrait, real human face, lifelike, cinematic photography, professional photograph, high detail, 8K, no cartoon, no anime, no illustration, no digital art"
    
    # 获取人物的详细特征
    appearance = character.get("appearance", {})
    clothing = character.get("clothing", {})
    personality = character.get("personality", [])
    scene = character.get("scene", "")
    style_context = _build_membership_style_prompt(style_reference, language)
    
    if language == "中文":
        # 中文提示词：融合人物特征和写实风格
        appearance_desc = _build_appearance_description(appearance, "zh")
        clothing_desc = _build_clothing_description(clothing, "zh")
        personality_keywords = "、" .join(personality[:3]) if personality else ""
        
        prompt = (
            f"生成写实历史人物肖像：{character_prompt}。"
            f"外貌特征：{appearance_desc}。"
            f"服装风格：{clothing_desc}。"
            f"性格特质：{personality_keywords}。"
            f"场景背景：{scene}。"
            f"{style_context}"
            f"保持用户面部特征相似度约{int(similarity * 100)}%。"
            f"{realism_keywords}。"
            f"必须是真实人物照片质感，不能是卡通、动画或插画风格。"
        )
    else:
        # English prompt
        appearance_desc = _build_appearance_description(appearance, "en")
        clothing_desc = _build_clothing_description(clothing, "en")
        personality_keywords = "、".join(personality[:3]) if personality else ""
        
        prompt = (
            f"Generate realistic historical portrait: {character_prompt}. "
            f"Appearance: {appearance_desc}. "
            f"Clothing style: {clothing_desc}. "
            f"Personality: {personality_keywords}. "
            f"Scene: {scene}. "
            f"{style_context}"
            f"Maintain {int(similarity * 100)}% facial feature similarity. "
            f"{realism_keywords}. "
            f"MUST be realistic human portrait photography, NOT cartoon, anime, illustration or digital art."
        )
    
    return prompt


def _build_membership_style_prompt(style_reference: str, language: str) -> str:
    """构建会员专属风格提示片段，让肖像参考用户偏好的画面气质。"""
    if not style_reference:
        return ""
    if language == "中文":
        return f"会员专属风格参考：{style_reference}；只作为构图、光影、服饰细节和氛围参考，不要破坏历史人物身份。"
    return f"Membership style references: {style_reference}; use them subtly for composition, lighting, clothing details and mood without breaking the historical identity. "


def _build_appearance_description(appearance: dict, lang: str) -> str:
    """构建外貌特征描述"""
    if not appearance:
        return ""
    
    parts = []
    if appearance.get("age"):
        parts.append(f"年龄{appearance['age']}" if lang == "zh" else f"Age {appearance['age']}")
    if appearance.get("build"):
        parts.append(appearance['build'])
    if appearance.get("hair"):
        parts.append(f"发型：{appearance['hair']}" if lang == "zh" else f"Hair: {appearance['hair']}")
    if appearance.get("expression"):
        parts.append(appearance['expression'])
    
    return "，".join(parts) if lang == "zh" else ", ".join(parts)


def _build_clothing_description(clothing: dict, lang: str) -> str:
    """构建服装风格描述"""
    if not clothing:
        return ""
    
    parts = []
    # 处理不同类型的服装字段
    for key, value in clothing.items():
        if isinstance(value, str) and value:
            parts.append(value)
        elif isinstance(value, list) and value:
            parts.extend(value[:2])  # 最多取2个
    
    return "，".join(parts[:5]) if lang == "zh" else ", ".join(parts[:5])


# 保留旧函数以兼容旧版本调用（deprecated）
def _generate_single_portrait(
    user_photo_url: str,
    identity_name: str,
    era: str,
    style_prompt: str,
    similarity: float,
    locale: str,
    index: int,
) -> str:
    """生成单张历史人物肖像。"""
    language = "English" if locale.startswith("en") else "中文"
    full_prompt = _build_portrait_prompt(identity_name, era, style_prompt, similarity, language, index)

    # 如果有用户照片，使用qwen-image-edit-plus进行编辑
    if user_photo_url and similarity > 0:
        return _generate_with_qwen_edit(user_photo_url, full_prompt, similarity, index)
    
    # 否则使用纯文本生成（wan2.7-image-pro）
    payload = {
        "model": "wan2.7-image-pro",
        "input": {"prompt": full_prompt},
        "parameters": {
            "style": "<realistic>",
            "size": "1024*1024",
            "n": 1,
        },
    }

    request = urllib.request.Request(
        f"{settings.dashscope_image_base_url.rstrip('/')}/services/aigc/image-generation/generation",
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
        raise ImageGenerationError(detail or f"图片生成失败：{error.code}") from error

    task_id = data.get("output", {}).get("task_id")
    if not task_id:
        raise ImageGenerationError("图片任务创建失败：未返回任务ID")

    return _wait_for_image_task(task_id, index)


def _generate_with_qwen_edit(
    user_photo_url: str,
    prompt: str,
    similarity: float,
    index: int,
) -> str:
    """使用qwen-image-edit-plus进行图片编辑，保持面部特征。"""
    import base64
    
    # 下载用户照片
    print(f"[INFO] 下载用户照片: {user_photo_url}")
    try:
        with urllib.request.urlopen(user_photo_url, timeout=30) as response:
            user_photo_bytes = response.read()
            print(f"[INFO] 照片下载成功，大小: {len(user_photo_bytes)} bytes")
    except urllib.error.URLError as error:
        print(f"[ERROR] 用户照片下载失败: {error}")
        raise ImageGenerationError(f"用户照片下载失败：{error}")

    # 转换为base64 data URI
    user_photo_base64 = base64.b64encode(user_photo_bytes).decode("utf-8")
    image_type = "jpeg"
    if user_photo_bytes[:8] == b'\x89PNG\r\n\x1a\n':
        image_type = "png"
    user_photo_data_uri = f"data:image/{image_type};base64,{user_photo_base64}"
    print(f"[INFO] 照片转换为base64成功（类型: {image_type}）")

    # 使用multimodal-generation endpoint（图片编辑的正确endpoint）
    # 参考文档：https://help.aliyun.com/zh/model-studio/qwen-image-edit-guide
    payload = {
        "model": "qwen-image-edit-plus",
        "input": {
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"image": user_photo_data_uri},
                        {"text": prompt}
                    ]
                }
            ]
        },
        "parameters": {
            "n": 1,
            "size": "1024*1024",
            "watermark": False,
            "prompt_extend": True
        }
    }
    
    print(f"[INFO] 调用qwen-image-edit-plus API (multimodal endpoint)")
    
    request = urllib.request.Request(
        f"{settings.dashscope_image_base_url.rstrip('/')}/services/aigc/multimodal-generation/generation",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {settings.dashscope_api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    
    try:
        with urllib.request.urlopen(request, timeout=settings.model_timeout_seconds) as response:
            data = json.loads(response.read().decode("utf-8"))
            print(f"[INFO] API响应状态: {data.get('status_code', 'N/A')}")
            
            if data.get("code") and data.get("code") != "Success":
                error_msg = data.get("message", "未知错误")
                print(f"[ERROR] API返回错误: {error_msg}")
                raise ImageGenerationError(f"图片编辑失败：{error_msg}")
            
            # multimodal endpoint的响应格式不同
            choices = data.get("output", {}).get("choices", [])
            if choices:
                content = choices[0].get("message", {}).get("content", [])
                if content:
                    image_url = content[0].get("image")
                    if image_url:
                        print(f"[INFO] 图片生成成功，URL: {image_url[:50]}...")
                        return _download_and_upload_to_oss(image_url, index)
            
            print(f"[ERROR] 响应中未找到图片URL")
            raise ImageGenerationError("图片编辑成功但未返回图片URL")
    except urllib.error.HTTPError as error:
        detail = _read_error_detail(error)
        print(f"[ERROR] 图片编辑API调用失败: {detail}")
        raise ImageGenerationError(f"图片编辑失败：{detail}")


def _wait_for_image_task(task_id: str, index: int, max_wait: int = 60) -> str:
    """等待图片生成任务完成并上传到OSS。"""
    for _ in range(max_wait // 3):
        time.sleep(3)

        request = urllib.request.Request(
            f"{settings.dashscope_image_base_url.rstrip('/')}/tasks/{task_id}",
            headers={"Authorization": f"Bearer {settings.dashscope_api_key}"},
            method="GET",
        )

        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                data = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            continue

        status = data.get("output", {}).get("task_status")
        if status == "SUCCEEDED":
            results = data.get("output", {}).get("results") or []
            if results:
                image_url = results[0].get("url")
                if image_url:
                    return _download_and_upload_to_oss(image_url, index)
            raise ImageGenerationError("任务成功但未返回图片URL")
        elif status == "FAILED":
            message = data.get("output", {}).get("message") or "未知错误"
            raise ImageGenerationError(f"图片生成失败：{message}")

    raise ImageGenerationError("图片生成超时")


def _download_and_upload_to_oss(image_url: str, index: int) -> str:
    """下载生成的图片并上传到OSS。"""
    try:
        with urllib.request.urlopen(image_url, timeout=60) as response:
            image_bytes = response.read()
    except urllib.error.URLError as error:
        raise ImageGenerationError(f"图片下载失败：{error}")

    filename = f"portrait-{index}-{int(time.time())}.png"
    try:
        result = upload_public_bytes(
            user_id=1,
            filename=filename,
            content_type="image/png",
            data=image_bytes,
            prefix="portraits",
        )
        return result.get("file_url") or image_url
    except Exception:
        return image_url


def _build_style_prompts(style: str, locale: str) -> list[str]:
    """根据视觉风格构建提示词列表，强制写实风格。"""
    realism_prefix = "realistic portrait, photorealistic, hyperrealistic, real human face, lifelike, cinematic photography, professional photograph, 8K quality, no cartoon, no anime, no illustration, no digital art"
    
    style_map = {
        "暗黑史诗": [
            f"{realism_prefix}, dark epic historical portrait, medieval knight in armor, dramatic lighting, ancient castle background, stormy atmosphere",
            f"{realism_prefix}, ancient warrior in battle armor, realistic medieval scene, historical battlefield, cinematic composition",
            f"{realism_prefix}, noble knight portrait, real human features, medieval era, epic historical setting, dramatic shadows",
            f"{realism_prefix}, ancient general portrait, realistic armor details, historical atmosphere, cinematic lighting",
            f"{realism_prefix}, medieval lord portrait, real human face, castle ruins background, sunset lighting, historical epic",
        ],
        "星辰神秘": [
            f"{realism_prefix}, celestial mystic portrait, realistic robes, starlight background, divine presence, ethereal lighting",
            f"{realism_prefix}, ancient astrologer portrait, real human features, cosmic atmosphere, mystical setting",
            f"{realism_prefix}, celestial guardian portrait, realistic divine robes, galaxy sky background, ethereal glow",
            f"{realism_prefix}, ancient oracle portrait, realistic human face, mystical sanctuary, celestial atmosphere",
            f"{realism_prefix}, star priest portrait, realistic ceremonial robes, cosmic temple background, divine lighting",
        ],
        "东方幻想": [
            f"{realism_prefix}, ancient Chinese noble portrait, realistic silk robes, traditional palace background, oriental atmosphere",
            f"{realism_prefix}, eastern sage portrait, real human features, misty mountain background, traditional Chinese setting",
            f"{realism_prefix}, ancient Chinese warrior portrait, realistic armor, oriental temple background, historical atmosphere",
            f"{realism_prefix}, eastern princess portrait, realistic traditional robes, palace garden background, oriental elegance",
            f"{realism_prefix}, ancient Chinese scholar portrait, realistic silk attire, pagoda background, oriental aesthetics",
        ],
        "赛博未来": [
            f"{realism_prefix}, futuristic portrait, realistic cyberpunk style, neon lighting, real human face, advanced technology",
            f"{realism_prefix}, sci-fi portrait, realistic futuristic armor, holographic background, real human features",
            f"{realism_prefix}, cyberpunk portrait, realistic tech elements, neon atmosphere, real human face, futuristic city",
            f"{realism_prefix}, space station portrait, realistic astronaut, advanced technology background, real human features",
            f"{realism_prefix}, digital era portrait, realistic cyber elements, futuristic atmosphere, real human face",
        ],
    }

    default_styles = [
        f"{realism_prefix}, historical portrait, realistic human face, epic atmosphere",
        f"{realism_prefix}, ancient warrior portrait, real human features, historical setting",
        f"{realism_prefix}, noble portrait, realistic traditional attire, historical background",
        f"{realism_prefix}, historical figure portrait, real human face, cinematic atmosphere",
        f"{realism_prefix}, legendary portrait, realistic features, epic historical composition",
    ]

    return style_map.get(style, default_styles)


def _build_portrait_prompt(identity_name, era, style_prompt, similarity, language, index):
    """构建完整的肖像生成提示词，强制写实风格。"""
    realism_keywords = "photorealistic, realistic portrait, real human face, lifelike, cinematic photography, professional photograph, high detail, 8K, no cartoon, no anime, no illustration, no digital art, no fantasy art"
    
    if language == "中文":
        similarity_desc = f"保持人物面部特征相似度约{int(similarity * 100)}%，写实风格"
        return (
            f"生成写实历史人物肖像：{identity_name}，时代背景：{era}。"
            f"{style_prompt}。"
            f"{similarity_desc}。"
            f"视角：{_get_angle_description(index, 'zh')}。"
            f"{realism_keywords}。"
            "必须是真实人物照片质感，不能是卡通、动画或插画风格。"
        )
    else:
        similarity_desc = f"maintain approximately {int(similarity * 100)}% facial feature similarity, realistic style"
        return (
            f"Generate realistic historical portrait: {identity_name}, era: {era}. "
            f"{style_prompt}. "
            f"{similarity_desc}. "
            f"Angle: {_get_angle_description(index, 'en')}. "
            f"{realism_keywords}. "
            "MUST be realistic human portrait photography, NOT cartoon, anime, illustration or digital art."
        )


def _get_angle_description(index: int, language: str) -> str:
    """根据索引获取不同的拍摄角度描述。"""
    angles_zh = [
        "正面肖像，庄严肃穆",
        "侧面剪影，神秘深沉",
        "四分之三角度，威严自信",
        "远景全身，史诗构图",
        "特写肖像，情感张力",
    ]
    angles_en = [
        "frontal portrait, solemn and dignified",
        "side profile silhouette, mysterious and deep",
        "three-quarter angle, majestic and confident",
        "full body distant view, epic composition",
        "close-up portrait, emotional tension",
    ]
    angles = angles_zh if language == "zh" else angles_en
    return angles[index - 1] if index <= len(angles) else angles[0]


def _get_fallback_portrait(index: int) -> str:
    """获取备用预制图片。"""
    fallbacks = [
        "/assets/silent-knight.svg",
        "/assets/celestial-guard.svg",
        "/assets/eastern-sage.svg",
        "/assets/cyber-warrior.svg",
        "/assets/mystic-queen.svg",
    ]
    return fallbacks[index] if index < len(fallbacks) else fallbacks[0]


def _get_character_fallback_portrait(character_id: str) -> str:
    """获取当前历史人物对应的预制肖像，避免单张失败时展示通用占位图。"""
    from app.role_catalog import ROLE_CATALOG, normalize_role_image_url

    role = next((item for item in ROLE_CATALOG if item["id"] == character_id), None)
    if role:
        return normalize_role_image_url(role["image"])
    return _get_fallback_portrait(0)


def _read_error_detail(error: urllib.error.HTTPError) -> str:
    """读取模型错误响应。"""
    try:
        data = json.loads(error.read().decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return ""
    message = data.get("message") or data.get("Message") or data.get("code") or data.get("Code")
    return f"图片模型调用失败：{message}" if message else ""
