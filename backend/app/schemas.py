from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    """邮箱登录请求。"""

    email: EmailStr
    password: str


class RegisterRequest(BaseModel):
    """邮箱注册请求。"""

    email: EmailStr
    password: str
    nickname: str = "前世旅人"


class UserResponse(BaseModel):
    """当前用户响应。"""

    id: int
    email: str
    nickname: str
    plan_type: str
    generation_credit: int
    chat_credit: int


class UploadResponse(BaseModel):
    """照片上传响应。"""

    upload_id: int
    file_url: str
    face_check_status: str


class AnswerItem(BaseModel):
    """单个问答答案。"""

    question_key: str
    answer_key: str


class CreateGenerationRequest(BaseModel):
    """创建生成任务请求。"""

    upload_id: int
    answers: list[AnswerItem]
    locale: str = "zh-CN"


class UnlockRequest(BaseModel):
    """解锁生成结果请求。"""

    unlock_type: str = "credit"


class CreateVideoRequest(BaseModel):
    """创建动态电影短片请求。"""

    task_id: int
    portrait_index: int = 0
    locale: str = "zh-CN"
    storyboard_prompt: str = ""
    storyboard_scenes: list[str] = []


class ChatMessageRequest(BaseModel):
    """发送聊天消息请求。"""

    content: str
    locale: str = "zh-CN"
    role_name: str = "罗马骑士"


class PaymentRequest(BaseModel):
    """演示支付请求。"""

    plan_title: str


class CreatePayPalOrderRequest(BaseModel):
    """创建 PayPal 支付订单请求。"""

    plan_title: str


class CapturePayPalOrderRequest(BaseModel):
    """捕获 PayPal 支付订单请求。"""

    order_id: str
    plan_title: str

class SavePortraitRequest(BaseModel):
    """保存单个肖像为档案请求。"""

    task_id: int
    portrait_index: int


class UpdateMembershipStylesRequest(BaseModel):
    """更新会员专属风格请求。"""

    styles: list[str]
