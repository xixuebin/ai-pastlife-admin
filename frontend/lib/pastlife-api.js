const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

// 读取当前演示用户邮箱，用于本地单体演示环境区分账号数据。
function getDemoEmailHeader() {
  if (typeof window === "undefined") return {};
  try {
    const user = JSON.parse(localStorage.getItem("pastlife_user"));
    return user?.email ? { "X-Demo-Email": user.email } : {};
  } catch {
    return {};
  }
}

// 统一解析接口响应，便于前端功能模块复用。
async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || "接口请求失败");
  }
  return data;
}

// 发送 JSON 请求，集中处理请求头和错误解析。
async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getDemoEmailHeader(),
      ...(options.headers || {}),
    },
  });
  return parseResponse(response);
}

// 使用邮箱登录演示账号。
export function loginByEmail(email, password) {
  return requestJson("/api/auth/login/email", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

// 使用邮箱注册演示账号。
export function registerByEmail(email, password, nickname) {
  return requestJson("/api/auth/register/email", {
    method: "POST",
    body: JSON.stringify({ email, password, nickname }),
  });
}

// 退出演示账号，后端无状态确认，前端负责清理登录态。
export function logoutAccount() {
  return requestJson("/api/auth/logout", {
    method: "POST",
  });
}

// 获取会员中心概览。
export function fetchMembershipOverview() {
  return requestJson("/api/membership/overview");
}

// 保存会员中心从固定候选中选择的专属风格。
export function updateMembershipStyles(styles) {
  return requestJson("/api/membership/styles", {
    method: "POST",
    body: JSON.stringify({ styles }),
  });
}

// 上传照片，演示版允许不传文件并创建示例照片。
export async function uploadPhoto(file) {
  if (!file) {
    const response = await fetch(`${API_BASE_URL}/api/uploads/photo`, {
      method: "POST",
      headers: getDemoEmailHeader(),
    });
    return parseResponse(response);
  }
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${API_BASE_URL}/api/uploads/photo`, {
    method: "POST",
    headers: getDemoEmailHeader(),
    body: formData,
  });
  return parseResponse(response);
}

// 创建前世生成任务。
export function createGenerationTask(payload) {
  return requestJson("/api/generation/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// 查询指定前世生成任务详情。
export function fetchGenerationTask(taskId) {
  return requestJson(`/api/generation/tasks/${taskId}`);
}

// 解锁当前生成任务。
export function unlockGenerationTask(taskId, unlockType = "credit") {
  return requestJson(`/api/generation/tasks/${taskId}/unlock`, {
    method: "POST",
    body: JSON.stringify({ unlock_type: unlockType }),
  });
}

// 创建肖像动态电影短片任务。
export function createCinemaVideoTask(payload) {
  return requestJson("/api/video/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// 查询肖像动态电影短片任务。
export function fetchCinemaVideoTask(videoTaskId) {
  return requestJson(`/api/video/tasks/${videoTaskId}`);
}

// 查询某次生成任务下已经创建的动态电影短片。
export function fetchCinemaVideoTasksByGeneration(taskId) {
  return requestJson(`/api/video/tasks/by-generation/${taskId}`);
}

// 获取用户前世档案。
export function fetchArchive() {
  return requestJson("/api/archive");
}

// 获取默认聊天会话。
export function fetchChatSessions() {
  return requestJson("/api/chat/sessions");
}

// 获取指定会话消息。
export function fetchChatMessages(sessionId) {
  return requestJson(`/api/chat/sessions/${sessionId}/messages`);
}

// 发送指定人物聊天消息并返回该窗口最新历史记录。
export function sendChatMessage(sessionId, content, locale = "zh-CN", roleName = "罗马骑士") {
  return requestJson(`/api/chat/sessions/${sessionId}/messages`, {
    method: "POST",
    body: JSON.stringify({ content, locale, role_name: roleName }),
  });
}

// 发送游客临时聊天消息，不携带账号头，避免未登录状态被默认演示账号污染。
export function sendGuestChatMessage(content, locale = "zh-CN", roleName = "罗马骑士") {
  return requestJson("/api/chat/guest/messages", {
    method: "POST",
    headers: {},
    body: JSON.stringify({ content, locale, role_name: roleName }),
  });
}

// 提交演示支付结果，用于同步套餐和额度。
export function submitPayment(planTitle) {
  return requestJson("/api/membership/checkout", {
    method: "POST",
    body: JSON.stringify({ plan_title: planTitle }),
  });
}

// 购买额外生成额度。
export function buyExtraCredits() {
  return requestJson("/api/membership/buy-credits", {
    method: "POST",
  });
}

// 保存单个肖像为一份独立档案。
export function savePortraitArchive(taskId, portraitIndex) {
  return requestJson("/api/archives/save-portrait", {
    method: "POST",
    body: JSON.stringify({ task_id: taskId, portrait_index: portraitIndex }),
  });
}

// 查询生成任务中已保存的肖像列表。
export function checkSavedPortraits(taskId) {
  return requestJson(`/api/archives/check-saved?task_id=${taskId}`);
}
export function mockCheckout(planTitle) {
  return requestJson("/api/payment/mock-checkout", {
    method: "POST",
    body: JSON.stringify({ plan_title: planTitle }),
  });
}

// 获取 PayPal 前端 SDK 公开配置。
export function fetchPayPalConfig() {
  return requestJson("/api/payment/paypal/config");
}

// 创建 PayPal 支付订单。
export function createPayPalOrder(planTitle) {
  return requestJson("/api/payment/paypal/orders", {
    method: "POST",
    body: JSON.stringify({ plan_title: planTitle }),
  });
}

// 捕获 PayPal 支付订单并同步套餐权益。
export function capturePayPalOrder(orderId, planTitle) {
  return requestJson("/api/payment/paypal/orders/capture", {
    method: "POST",
    body: JSON.stringify({ order_id: orderId, plan_title: planTitle }),
  });
}

// 购买额外生成额度。
export function buyGenerationCredits() {
  return requestJson("/api/membership/buy-credits", {
    method: "POST",
  });
}
