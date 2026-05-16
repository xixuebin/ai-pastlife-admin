import base64
import hashlib
import hmac
import mimetypes
from email.utils import formatdate
from typing import Any
from urllib import error, request
from urllib.parse import quote
from uuid import uuid4

from app.config import settings

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
SAFE_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
SAFE_UPLOAD_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".mp4"}


class ObjectStorageNotConfigured(Exception):
    """对象存储配置不完整时抛出。"""


class ObjectStorageUploadError(Exception):
    """对象存储上传失败时抛出。"""


def is_oss_configured() -> bool:
    """判断 OSS 上传配置是否完整。"""
    return all(
        [
            settings.oss_access_key_id,
            settings.oss_access_key_secret,
            settings.oss_endpoint,
            settings.oss_bucket,
        ]
    )


def _normalize_endpoint(endpoint: str) -> str:
    """规范化 OSS endpoint，兼容带协议的环境变量。"""
    return endpoint.replace("https://", "").replace("http://", "").strip("/")


def _guess_safe_extension(filename: str | None, content_type: str, safe_extensions: set[str] | None = None) -> str:
    """根据文件名和类型推断安全文件后缀。"""
    safe_values = safe_extensions or SAFE_IMAGE_EXTENSIONS
    if filename and "." in filename:
        extension = "." + filename.rsplit(".", 1)[-1].lower()
        if extension in safe_values:
            return extension
    guessed = mimetypes.guess_extension(content_type) or ".bin"
    return guessed if guessed in safe_values else ".bin"


def build_object_key(user_id: int, filename: str | None, content_type: str, prefix: str = "uploads") -> str:
    """生成用户文件在 bucket 内的对象路径。"""
    extension = _guess_safe_extension(filename, content_type, SAFE_UPLOAD_EXTENSIONS)
    return f"{prefix}/{user_id}/{uuid4().hex}{extension}"


def _build_public_url(endpoint: str, bucket: str, object_key: str) -> str:
    """生成 public bucket 的公开访问地址。"""
    if settings.oss_public_base_url:
        return f"{settings.oss_public_base_url.rstrip('/')}/{quote(object_key, safe='/')}"
    return f"https://{bucket}.{endpoint}/{quote(object_key, safe='/')}"


def _build_authorization(content_md5: str, content_type: str, date_value: str, object_key: str) -> str:
    """按 OSS V1 签名规则生成上传授权头。"""
    canonical_resource = f"/{settings.oss_bucket}/{object_key}"
    string_to_sign = f"PUT\n{content_md5}\n{content_type}\n{date_value}\n{canonical_resource}"
    digest = hmac.new(settings.oss_access_key_secret.encode("utf-8"), string_to_sign.encode("utf-8"), hashlib.sha1).digest()
    signature = base64.b64encode(digest).decode("utf-8")
    return f"OSS {settings.oss_access_key_id}:{signature}"


def upload_public_object(user_id: int, filename: str | None, content_type: str, data: bytes) -> dict[str, Any]:
    """上传图片到 public bucket，并返回数据库可保存的公开地址。"""
    if not is_oss_configured():
        raise ObjectStorageNotConfigured("对象存储未配置，请先配置 OSS 凭证和 Bucket Endpoint")
    if not data:
        raise ValueError("上传文件不能为空")
    if len(data) > settings.upload_max_bytes:
        raise ValueError("图片大小不能超过 10MB")
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise ValueError("仅支持 JPG、PNG、WEBP 图片")

    return upload_public_bytes(user_id, filename, content_type, data, "uploads")


def upload_public_bytes(user_id: int, filename: str | None, content_type: str, data: bytes, prefix: str = "uploads") -> dict[str, Any]:
    """上传通用文件到 public bucket，并返回数据库可保存的公开地址。"""
    if not is_oss_configured():
        raise ObjectStorageNotConfigured("对象存储未配置，请先配置 OSS 凭证和 Bucket Endpoint")
    if not data:
        raise ValueError("上传文件不能为空")

    endpoint = _normalize_endpoint(settings.oss_endpoint)
    object_key = build_object_key(user_id, filename, content_type, prefix)
    upload_url = f"https://{settings.oss_bucket}.{endpoint}/{quote(object_key, safe='/')}"
    date_value = formatdate(usegmt=True)
    content_md5 = base64.b64encode(hashlib.md5(data).digest()).decode("utf-8")
    headers = {
        "Authorization": _build_authorization(content_md5, content_type, date_value, object_key),
        "Content-MD5": content_md5,
        "Content-Type": content_type,
        "Date": date_value,
    }
    upload_request = request.Request(upload_url, data=data, headers=headers, method="PUT")
    try:
        with request.urlopen(upload_request, timeout=30):
            pass
    except error.HTTPError as upload_error:
        raise ObjectStorageUploadError(f"OSS 上传失败：{upload_error.code}") from upload_error
    except error.URLError as upload_error:
        raise ObjectStorageUploadError("OSS 上传失败：无法连接对象存储") from upload_error

    return {
        "file_url": _build_public_url(endpoint, settings.oss_bucket, object_key),
        "object_key": object_key,
        "file_size": len(data),
        "file_type": content_type,
    }
