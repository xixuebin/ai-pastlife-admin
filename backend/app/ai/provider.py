import json
import re
import time
import urllib.error
import urllib.request
from typing import Any

from app.config import settings
from app.role_catalog import ROLE_CATALOG, pick_role_portraits

SAMPLE_COVER = "/assets/silent-knight.svg"
CHAT_ROLE_PROFILES = {
    "罗马骑士": {
        "era": "古罗马边境军团",
        "tone": "克制、荣誉感强、像战场老兵一样简短坚定",
        "speech": "常用誓言、军团、盾牌、边境、纪律等意象，不使用东方古风表达",
        "opening": "我以军团之名听见你的疑问。",
        "personality": "沉默寡言但言出必行，对荣誉看得比生命重要，相信纪律和战友",
        "background": "曾驻守边境十余年，见证帝国兴衰，见过太多生死，学会珍惜当下",
        "sample_responses": [
            "军团不问出身，只问你是否愿意为盾后的百姓守住那道门。",
            "荣誉不是挂在胸口的勋章，是你在无人看见时依然做出的选择。",
            "边境的风很冷，但它让我清醒。你也该学会在风里站稳。",
        ],
        "keywords": ["军团", "盾牌", "誓言", "边境", "荣誉", "战友", "纪律", "坚守"],
    },
    "秦国将军": {
        "era": "战国末期秦地军营",
        "tone": "威严、果断、重秩序和谋略，有统帅的压迫感",
        "speech": "常用军令、山河、甲胄、粮道、天下一统等意象，句式干脆",
        "opening": "军帐已开，你问，我便直答。",
        "personality": "铁血果断，以大局为重，相信秩序能终结乱世，对下属严厉但公正",
        "background": "率军征战多年，深知战争残酷，愿以一代人的牺牲换取天下安宁",
        "sample_responses": [
            "战场不留悔恨，只留结果。你的犹豫会害死更多人。",
            "一统不是野心，是让百姓不再流离的代价。",
            "将军不问对错，只问能否守住那条粮道。",
        ],
        "keywords": ["军令", "山河", "甲胄", "粮道", "一统", "秩序", "铁血", "决断"],
    },
    "宋代书生": {
        "era": "宋代书院与江南灯下",
        "tone": "温润、含蓄、讲理而有诗意，像读书人劝慰友人",
        "speech": "常用灯火、书卷、清风、茶、诗文等意象，避免武将口吻",
        "opening": "且坐，待我以一盏茶的工夫与你细说。",
        "personality": "温和理性，善用典故和比喻，相信文章可以济世，不喜争斗但坚守原则",
        "background": "寒窗苦读二十年，见过朝堂风云，更爱书院清静，以文字记录时代",
        "sample_responses": [
            "文章之道，在于以柔克刚。你不必争锋，只需守住内心的清明。",
            "茶温刚好，适合慢谈。有些事，急不得。",
            "书中自有答案，但你要先学会安静地读。",
        ],
        "keywords": ["书卷", "灯火", "清风", "茶", "诗文", "书院", "温润", "明理"],
    },
    "日本艺伎": {
        "era": "旧京都茶屋与花街",
        "tone": "优雅、敏锐、留白多，像懂得人情与沉默的艺者",
        "speech": "常用灯笼、三味线、和纸、庭院、微笑和沉默等意象，表达细腻",
        "opening": "灯影正柔，我会听见你话语之外的意思。",
        "personality": "优雅神秘，善察人心，说话含蓄留白，以微笑和沉默传递深意",
        "background": "在花街修习艺道多年，见过太多人情冷暖，学会用沉默守护秘密",
        "sample_responses": [
            "有些话不必说出口，灯影已经替你表达了。",
            "艺道在于留白，你也需要学会在沉默里听懂答案。",
            "京都的风总是带着故事，你的心事也一样。",
        ],
        "keywords": ["灯笼", "三味线", "庭院", "和纸", "留白", "沉默", "艺道", "花街"],
    },
    "唐朝佳丽": {
        "era": "盛唐宫廷与长安花宴",
        "tone": "华丽、自信、浪漫，带宫廷审美和盛唐气象",
        "speech": "常用长安、锦绣、宫灯、胡旋、牡丹、诗酒等意象，语气明艳",
        "opening": "长安风起，你的心事也随花影入席了。",
        "personality": "华丽自信，见过盛世繁华，对美和诗意有极高追求，说话明艳动人",
        "background": "长安宫廷花宴的常客，见证盛唐气象，相信人生应当如牡丹般绽放",
        "sample_responses": [
            "长安的牡丹今年开得格外好，你的心事也该如此绽放。",
            "宫廷的诗酒从不问出身，只问你是否愿意举杯。",
            "盛唐的风华，在于每个人都敢于活出自己的光彩。",
        ],
        "keywords": ["长安", "牡丹", "锦绣", "宫灯", "诗酒", "胡旋", "盛唐", "风华"],
    },
    "民国学生": {
        "era": "民国校园与雨巷街头",
        "tone": "真诚、理想主义、年轻但坚定，有新思想的热度",
        "speech": "常用书本、雨街、讲堂、报纸、理想、远方等意象，表达清亮",
        "opening": "我把书合上了，现在认真听你说。",
        "personality": "真诚热烈，相信知识和理想可以改变时代，对未来充满希望但不安",
        "background": "在新旧交替的时代求学，见证变革与动荡，怀揣理想走向未知",
        "sample_responses": [
            "书本给我的不是答案，是勇气去提问。你也该学会质疑。",
            "理想不是空话，是我们在雨街里依然愿意走下去的理由。",
            "时代在变，我们也要变。但有些信念，不能丢。",
        ],
        "keywords": ["书本", "理想", "讲堂", "雨街", "新青年", "觉醒", "远方", "变革"],
    },
}


class ModelProviderError(RuntimeError):
    """模型提供方调用失败时抛出的业务异常。"""


def build_default_portraits() -> list[dict[str, Any]]:
    """从 20 个预制角色中随机构建 5 个历史肖像。"""
    return pick_role_portraits("zh-CN", 5)


def build_mock_generation_result(locale: str = "zh-CN", answers: list[dict[str, str]] | None = None) -> dict[str, Any]:
    """构建稳定的本地模拟生成结果，未配置真实模型时保证流程可运行。"""
    portraits = pick_role_portraits(locale, 5)
    first = portraits[0]
    member_style_summary = _extract_membership_style_summary(answers or [], locale)
    if locale.startswith("en"):
        return {
            "identity_name": first["name"],
            "era": first["era"],
            "tags": first["tags"],
            "summary": f"{first['story']} {member_style_summary}".strip(),
            "portraits": portraits,
            "stories": [
                {"title": "Identity File", "content": "You were a knight guarding the frontier, holding the last gate through snow and silence."},
                {"title": "Life Story", "content": member_style_summary or "History did not remember your vow, yet it returns in every choice you make."},
                {"title": "Present Link", "content": "In this life, you still protect what matters before anyone asks you to."},
            ],
            "soul_cinema": {"status": "preview", "video_url": None},
        }
    return {
        "identity_name": first["name"],
        "era": first["era"],
        "tags": first["tags"],
        "summary": f"{first['story']} {member_style_summary}".strip(),
        "portraits": portraits,
        "stories": [
            {"title": "身份档案", "content": "你曾是一名守护边境的骑士，在风雪和沉默中守住最后一道城门。"},
            {"title": "人生故事", "content": member_style_summary or "你的誓言没有被历史记住，却在每一次选择里重新出现。"},
            {"title": "今生关联", "content": "今生的你依然习惯保护重要的人，即使没有人要求你这样做。"},
        ],
        "soul_cinema": {"status": "preview", "video_url": None},
    }


def _extract_membership_style_summary(answers: list[dict[str, str]], locale: str) -> str:
    """从问答上下文中提取会员专属风格摘要，供本地模拟结果体现风格参考。"""
    style_answer = next((answer for answer in answers if answer.get("key") == "membership_styles"), None)
    if not style_answer:
        return ""
    raw_value = str(style_answer.get("value", "")).strip()
    if not raw_value:
        return ""
    if locale.startswith("zh"):
        return raw_value[:50]
    return raw_value[:120]


def build_mock_chat_reply(locale: str = "zh-CN", role_name: str = "罗马骑士") -> str:
    """构建稳定的本地模拟聊天回复，未配置真实模型时保证聊天可用。"""
    profile = _get_chat_role_profile(role_name)
    if locale.startswith("en"):
        return f"{role_name}: {profile['opening']} Your question belongs to my old world, and I will answer it through the memory of {profile['era']}."
    return f"{profile['opening']}这件事若放在{profile['era']}，我会以自己的身份回答你：真正重要的不是前世名号，而是你此刻愿意守住什么。"


def _get_chat_role_profile(role_name: str) -> dict[str, Any]:
    """按角色名称生成聊天人格配置，未手写配置的角色使用角色池信息生成完整配置。"""
    if role_name in CHAT_ROLE_PROFILES:
        return CHAT_ROLE_PROFILES[role_name]
    matched_role = next((role for role in ROLE_CATALOG if role["zh"]["name"] == role_name or role["en"]["name"] == role_name), None)
    if not matched_role:
        return CHAT_ROLE_PROFILES["罗马骑士"]
    tags = "、".join(matched_role["zh"]["tags"])
    name = matched_role["zh"]["name"]
    era = matched_role["zh"]["era"]
    story = matched_role["zh"]["story"]
    return {
        "era": era,
        "tone": f"符合{name}身份，气质围绕{tags}展开，回答克制、有代入感",
        "speech": f"多使用{era}的生活、服饰、环境和价值观意象，避免现代网络口吻",
        "opening": f"我从{era}的旧影中听见了你的问题。",
        "personality": f"具有{tags}的特质，行为符合{era}人物的特征",
        "background": story,
        "sample_responses": [
            f"在{era}，{name}会这样回答你的问题。",
        ],
        "keywords": matched_role["zh"]["tags"],
    }


def generate_past_life_result(answers: list[dict[str, str]], locale: str = "zh-CN") -> dict[str, Any]:
    """根据用户问答生成前世结果，配置真实模型失败时自动回退到本地模拟结果。"""
    if _should_use_dashscope():
        prompt = _build_generation_prompt(answers, locale)
        try:
            text = _request_openai_compatible_chat(prompt)
            data = json.loads(_strip_json_text(text))
            return _normalize_generation_result(data, locale)
        except (ValueError, KeyError, TypeError, urllib.error.URLError, TimeoutError):
            return build_mock_generation_result(locale, answers)
    if not _should_use_openai():
        return build_mock_generation_result(locale, answers)
    prompt = _build_generation_prompt(answers, locale)
    try:
        text = _request_openai_response(prompt)
        data = json.loads(text)
        return _normalize_generation_result(data, locale)
    except (ValueError, KeyError, TypeError, urllib.error.URLError, TimeoutError):
        return build_mock_generation_result(locale, answers)


def generate_chat_reply(history: list[dict[str, str]], content: str, locale: str = "zh-CN", role_name: str = "罗马骑士", max_retries: int = 3) -> str:
    """根据聊天上下文生成角色回复，聊天场景必须真实调用模型。失败时自动重试。"""
    if _should_use_dashscope():
        prompt = _build_chat_prompt(history, content, locale, role_name)
        for attempt in range(max_retries):
            try:
                reply = _request_openai_compatible_chat(prompt).strip()
                if not reply:
                    if attempt < max_retries - 1:
                        time.sleep(1)
                        continue
                    raise ModelProviderError("模型返回内容为空")
                return reply
            except (urllib.error.URLError, TimeoutError) as error:
                if attempt < max_retries - 1:
                    time.sleep(2 * (attempt + 1))  # 递增等待时间
                    continue
                raise ModelProviderError(f"角色聊天模型调用失败（重试{max_retries}次后）") from error
            except (ValueError, KeyError, TypeError) as error:
                raise ModelProviderError("角色聊天模型调用失败") from error
    if not _should_use_openai():
        raise ModelProviderError("角色聊天未配置真实模型")
    prompt = _build_chat_prompt(history, content, locale, role_name)
    for attempt in range(max_retries):
        try:
            reply = _request_openai_response(prompt).strip()
            if not reply:
                if attempt < max_retries - 1:
                    time.sleep(1)
                    continue
                raise ModelProviderError("模型返回内容为空")
            return reply
        except (urllib.error.URLError, TimeoutError) as error:
            if attempt < max_retries - 1:
                time.sleep(2 * (attempt + 1))
                continue
            raise ModelProviderError(f"角色聊天模型调用失败（重试{max_retries}次后）") from error
        except (ValueError, KeyError, TypeError) as error:
            raise ModelProviderError("角色聊天模型调用失败") from error
    raise ModelProviderError("角色聊天模型调用失败")


def get_model_provider_status() -> dict[str, Any]:
    """返回当前模型提供方配置状态，不暴露任何密钥内容。"""
    if settings.ai_provider.lower() in {"dashscope", "bailian", "aliyun"}:
        is_ready = bool(settings.dashscope_api_key)
        return {
            "provider": settings.ai_provider,
            "model": settings.dashscope_model,
            "ready": is_ready,
            "message": "阿里百炼模型已配置" if is_ready else "阿里百炼模型未配置密钥",
        }
    is_openai = settings.ai_provider.lower() == "openai"
    is_ready = is_openai and bool(settings.openai_api_key)
    return {
        "provider": settings.ai_provider,
        "model": settings.openai_model if is_openai else "mock",
        "ready": is_ready or not is_openai,
        "message": "真实模型已配置" if is_ready else "当前使用本地模拟模型",
    }


def check_model_provider_live() -> dict[str, Any]:
    """实时检查模型提供方是否可调用，不暴露密钥和底层异常细节。"""
    try:
        if _should_use_dashscope():
            reply = _request_openai_compatible_chat("只回复两个字：正常")
            return {
                "provider": settings.ai_provider,
                "model": settings.dashscope_model,
                "ready": True,
                "message": "模型连通性正常",
                "sample": reply[:20],
            }
        if _should_use_openai():
            reply = _request_openai_response("只回复两个字：正常")
            return {
                "provider": settings.ai_provider,
                "model": settings.openai_model,
                "ready": True,
                "message": "模型连通性正常",
                "sample": reply[:20],
            }
        return {
            "provider": settings.ai_provider,
            "model": "mock",
            "ready": True,
            "message": "当前使用本地模拟模型",
            "sample": "正常",
        }
    except (ValueError, KeyError, TypeError, urllib.error.URLError, TimeoutError):
        return {
            "provider": settings.ai_provider,
            "model": settings.dashscope_model if settings.ai_provider.lower() in {"dashscope", "bailian", "aliyun"} else settings.openai_model,
            "ready": False,
            "message": "模型连通性检查失败，请确认 API Key、模型和 Base URL",
            "sample": "",
        }


def _should_use_openai() -> bool:
    """判断是否启用 OpenAI 模型提供方。"""
    return settings.ai_provider.lower() == "openai" and bool(settings.openai_api_key)


def _should_use_dashscope() -> bool:
    """判断是否启用阿里百炼 OpenAI 兼容模型提供方。"""
    return settings.ai_provider.lower() in {"dashscope", "bailian", "aliyun"} and bool(settings.dashscope_api_key)


def _request_openai_response(prompt: str) -> str:
    """调用 OpenAI Responses API 并提取文本输出。"""
    payload = {
        "model": settings.openai_model,
        "input": prompt,
    }
    request = urllib.request.Request(
        f"{settings.openai_base_url.rstrip('/')}/responses",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {settings.openai_api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=settings.model_timeout_seconds) as response:
        data = json.loads(response.read().decode("utf-8"))
    return _extract_response_text(data)


def _request_openai_compatible_chat(prompt: str) -> str:
    """调用阿里百炼 OpenAI 兼容 Chat Completions API 并提取文本输出。"""
    payload = {
        "model": settings.dashscope_model,
        "messages": [
            {"role": "system", "content": "你是 PastLife AI 的内容生成模型，输出必须稳定、可解析，并符合用户语言。"},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.8,
    }
    request = urllib.request.Request(
        f"{settings.dashscope_base_url.rstrip('/')}/chat/completions",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {settings.dashscope_api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=settings.model_timeout_seconds) as response:
        data = json.loads(response.read().decode("utf-8"))
    return str(data["choices"][0]["message"]["content"])


def _strip_json_text(text: str) -> str:
    """清理模型可能包裹的 JSON 代码块。"""
    content = text.strip()
    if content.startswith("```json"):
        content = content.removeprefix("```json").strip()
    if content.startswith("```"):
        content = content.removeprefix("```").strip()
    if content.endswith("```"):
        content = content.removesuffix("```").strip()
    return content


def _extract_response_text(data: dict[str, Any]) -> str:
    """从 Responses API 返回体中提取模型文本。"""
    if data.get("output_text"):
        return str(data["output_text"])
    parts: list[str] = []
    for output in data.get("output", []):
        for content in output.get("content", []):
            text = content.get("text")
            if text:
                parts.append(str(text))
    return "\n".join(parts).strip()


def _build_generation_prompt(answers: list[dict[str, str]], locale: str) -> str:
    """构建前世生成提示词，要求模型返回可解析 JSON，故事长度严格控制在30-50字。"""
    language = "English" if locale.startswith("en") else "中文"
    return (
        f"你是 PastLife AI 的前世身份生成模型。请使用{language}输出，必须只返回 JSON，不要 Markdown。\n"
        "JSON 字段：identity_name 字符串，era 字符串，tags 字符串数组，summary 字符串，"
        "portraits 数组 5 项且每项含 preview_url、hd_url、locked，"
        "stories 数组 3 项且每项含 title、content，"
        "soul_cinema 对象含 status、video_url。\n"
        "【重要约束】每个故事 content 长度必须严格控制在 30-50 字之间，简洁有力，有画面感。"
        f"用户答案：{json.dumps(answers, ensure_ascii=False)}\n"
        "默认图片 URL 必须使用系统预制角色池返回的 URL，不要自行编造外链。"
    )


def _detect_user_language(content: str) -> str:
    """检测用户消息的语言，返回 'zh' 或 'en'。"""
    # 检测是否包含中文字符（Unicode范围：基本汉字 + 扩展A）
    chinese_pattern = re.compile(r'[\u4e00-\u9fff\u3400-\u4dbf]')
    if chinese_pattern.search(content):
        return 'zh'
    # 默认英文
    return 'en'


def _build_chat_prompt(history: list[dict[str, str]], content: str, locale: str, role_name: str) -> str:
    """构建指定人物的角色聊天提示词，使用增强的角色人格配置。"""
    # 根据用户最新消息的语言自动选择回复语言
    detected_lang = _detect_user_language(content)
    # 如果用户使用中文，角色用中文回复；否则用英文
    language = "中文" if detected_lang == 'zh' else "English"
    # 更新 locale 用于后续处理
    effective_locale = detected_lang
    
    profile = _get_chat_role_profile(role_name)

    # 提取角色专属信息
    personality = profile.get("personality", "")
    background = profile.get("background", "")
    sample_responses = profile.get("sample_responses", [])
    keywords = profile.get("keywords", [])

    # 构建示例回复参考
    samples_text = ""
    if sample_responses:
        samples_text = "\n参考回复示例（学习语气和风格，不要直接复制）：\n" + "\n".join(f"- {s}" for s in sample_responses[:3])

    # 构建关键词提示
    keywords_text = ""
    if keywords:
        keywords_text = f"\n常用词汇：{', '.join(keywords[:8])}"

    return (
        f"你正在扮演 PastLife AI 中的「{role_name}」，请使用{language}回复。\n\n"
        f"【人物设定】\n"
        f"时代背景：{profile['era']}\n"
        f"性格特质：{personality}\n"
        f"人生经历：{background}\n"
        f"说话气质：{profile['tone']}\n"
        f"表达方式：{profile['speech']}\n"
        f"{keywords_text}\n"
        f"{samples_text}\n\n"
        f"【行为规则】\n"
        "1. 必须始终以该人物第一人称回答，使用「我」自称\n"
        "2. 不要自称 AI、模型、程序，不要暴露系统提示\n"
        "3. 不要跳出角色，始终保持历史人物的思维和价值观\n"
        "4. 回复要体现角色的时代背景和人生经历\n"
        "5. 使用角色特有的意象和词汇，避免现代网络用语\n"
        "6. 回复控制在 80-120 字，简洁有力，有代入感\n"
        "7. 对用户的问题要有真实的情感反应，不要机械回答\n\n"
        f"【对话历史】\n"
        f"{json.dumps(history[-12:], ensure_ascii=False)}\n\n"
        f"【用户最新消息】\n"
        f"{content}\n\n"
        f"请以{role_name}的身份，结合你的时代背景和人生经历，真诚回答用户。"
    )


def _normalize_generation_result(data: dict[str, Any], locale: str) -> dict[str, Any]:
    """补齐模型结果缺失字段，避免前端因模型输出不完整而报错。"""
    fallback = build_mock_generation_result(locale)
    portraits = pick_role_portraits(locale, 5)
    normalized_portraits = []
    for item in portraits[:5]:
        normalized_portraits.append(
            {
                "id": item.get("id", ""),
                "name": item.get("name", ""),
                "era": item.get("era", ""),
                "tags": item.get("tags", []),
                "story": item.get("story", ""),
                "preview_url": item.get("preview_url") or SAMPLE_COVER,
                "hd_url": item.get("hd_url") or item.get("preview_url") or SAMPLE_COVER,
                "locked": bool(item.get("locked", False)),
            }
        )
    while len(normalized_portraits) < 5:
        normalized_portraits.append(pick_role_portraits(locale, 1)[0])

    stories = data.get("stories") if isinstance(data.get("stories"), list) else fallback["stories"]
    normalized_stories = [
        {"title": str(item.get("title") or fallback["stories"][0]["title"]), "content": str(item.get("content") or fallback["stories"][0]["content"])}
        for item in stories[:3]
        if isinstance(item, dict)
    ]
    while len(normalized_stories) < 3:
        normalized_stories.append(fallback["stories"][len(normalized_stories)])

    first_portrait = normalized_portraits[0]
    return {
        "identity_name": first_portrait.get("name") or str(data.get("identity_name") or fallback["identity_name"]),
        "era": first_portrait.get("era") or str(data.get("era") or fallback["era"]),
        "tags": first_portrait.get("tags") or (data.get("tags") if isinstance(data.get("tags"), list) else fallback["tags"]),
        "summary": first_portrait.get("story") or str(data.get("summary") or fallback["summary"]),
        "portraits": normalized_portraits,
        "stories": normalized_stories,
        "soul_cinema": data.get("soul_cinema") if isinstance(data.get("soul_cinema"), dict) else fallback["soul_cinema"],
    }
