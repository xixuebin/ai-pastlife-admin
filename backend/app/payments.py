import base64
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from app.config import settings


class PaymentConfigurationError(RuntimeError):
    """支付配置缺失时抛出的业务异常。"""


class PaymentProviderError(RuntimeError):
    """支付服务商调用失败时抛出的业务异常。"""


PLAN_CATALOG = {
    "single": {"amount": "7.99", "plan_type": "single"},
    "premium": {"amount": "4.99", "plan_type": "premium"},
    "3-pack": {"amount": "19.99", "plan_type": "3-pack"},
}

PLAN_TITLES = {
    "single": "Single Pass",
    "premium": "Premium",
    "3-pack": "3-Pack",
}


def resolve_plan_key(plan_title: str) -> str:
    """根据前端套餐标题解析内部支付套餐标识。"""
    title = plan_title or ""
    if "3" in title or "Pack" in title or "三次" in title:
        return "3-pack"
    if "轻会员" in title or "Premium" in title or "会员" in title:
        return "premium"
    return "single"


def resolve_plan_title(plan_key: str, fallback_title: str = "") -> str:
    """根据 PayPal 订单里的套餐标识还原业务套餐标题。"""
    return PLAN_TITLES.get(plan_key or "", fallback_title or "Single Pass")


def get_paypal_client_id() -> str:
    """返回前端 PayPal SDK 需要的 client-id。"""
    if not settings.paypal_client_id:
        raise PaymentConfigurationError("PayPal client-id 未配置")
    return settings.paypal_client_id


def create_paypal_order(plan_title: str) -> dict[str, Any]:
    """调用 PayPal sandbox 创建订单，并返回前端确认所需的订单编号。"""
    plan_key = resolve_plan_key(plan_title)
    plan = PLAN_CATALOG[plan_key]
    token = _request_paypal_access_token()
    payload = {
        "intent": "CAPTURE",
        "purchase_units": [
            {
                "reference_id": plan_key,
                "description": plan_title,
                "amount": {
                    "currency_code": settings.paypal_currency,
                    "value": plan["amount"],
                },
            }
        ],
    }
    data = _paypal_json_request("/v2/checkout/orders", token, payload)
    order_id = data.get("id")
    if not order_id:
        raise PaymentProviderError("PayPal 创建订单失败：未返回订单号")
    return {
        "order_id": order_id,
        "plan_key": plan_key,
        "amount": plan["amount"],
        "currency": settings.paypal_currency,
    }


def capture_paypal_order(order_id: str) -> dict[str, Any]:
    """调用 PayPal 捕获订单，成功后返回订单状态。"""
    clean_order_id = _normalize_order_id(order_id)
    token = _request_paypal_access_token()
    data = _paypal_json_request(f"/v2/checkout/orders/{clean_order_id}/capture", token, {})
    status = str(data.get("status") or "")
    if status != "COMPLETED":
        raise PaymentProviderError(f"PayPal 支付未完成，当前状态：{status or '未知'}")
    purchase_units = data.get("purchase_units") or []
    plan_key = ""
    if purchase_units and isinstance(purchase_units[0], dict):
        plan_key = str(purchase_units[0].get("reference_id") or "")
    return {
        "order_id": clean_order_id,
        "status": status,
        "plan_key": plan_key,
        "raw": data,
    }


def _request_paypal_access_token() -> str:
    """使用 PayPal client-id 和 secret 换取访问令牌。"""
    if not settings.paypal_client_id or not settings.paypal_client_secret:
        raise PaymentConfigurationError("PayPal 支付账号未配置完整")
    credentials = f"{settings.paypal_client_id}:{settings.paypal_client_secret}".encode("utf-8")
    auth = base64.b64encode(credentials).decode("ascii")
    request = urllib.request.Request(
        f"{_paypal_base_url()}/v1/oauth2/token",
        data=urllib.parse.urlencode({"grant_type": "client_credentials"}).encode("utf-8"),
        headers={
            "Authorization": f"Basic {auth}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        raise PaymentProviderError(_read_paypal_error(error) or "PayPal 获取访问令牌失败") from error
    except urllib.error.URLError as error:
        raise PaymentProviderError(f"PayPal 网络请求失败：{error}") from error
    token = data.get("access_token")
    if not token:
        raise PaymentProviderError("PayPal 获取访问令牌失败：未返回 token")
    return token


def _paypal_json_request(path: str, token: str, payload: dict[str, Any]) -> dict[str, Any]:
    """发送 PayPal JSON 请求并解析响应。"""
    request = urllib.request.Request(
        f"{_paypal_base_url()}{path}",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        raise PaymentProviderError(_read_paypal_error(error) or "PayPal 订单请求失败") from error
    except urllib.error.URLError as error:
        raise PaymentProviderError(f"PayPal 网络请求失败：{error}") from error


def _paypal_base_url() -> str:
    """规范化 PayPal API 地址，兼容用户提供的 sandbox 页面域名。"""
    base_url = (settings.paypal_base_url or "https://api-m.sandbox.paypal.com").rstrip("/")
    if base_url in {"https://sandbox.paypal.com", "https://www.sandbox.paypal.com"}:
        return "https://api-m.sandbox.paypal.com"
    if base_url in {"https://paypal.com", "https://www.paypal.com"}:
        return "https://api-m.paypal.com"
    return base_url


def _normalize_order_id(order_id: str) -> str:
    """校验并清理 PayPal 订单编号。"""
    clean_order_id = str(order_id or "").strip()
    if not re.fullmatch(r"[A-Z0-9]+", clean_order_id):
        raise PaymentProviderError("PayPal 订单号格式无效")
    return clean_order_id


def _read_paypal_error(error: urllib.error.HTTPError) -> str:
    """读取 PayPal 错误响应，返回中文错误摘要。"""
    try:
        detail = error.read().decode("utf-8")
    except Exception:
        detail = ""
    return f"PayPal 请求失败：HTTP {error.code} {detail}".strip()
