const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";
const ADMIN_TOKEN_KEY = "pastlife_admin_token";
const ADMIN_USER_KEY = "pastlife_admin_user";

// 读取本地管理员令牌，用于访问管理端接口。
export function getAdminToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(ADMIN_TOKEN_KEY) || "";
}

// 保存管理员登录态。
function saveAdminSession(data) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
  localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(data.admin || {}));
}

// 清理管理员登录态。
export function clearAdminSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
}

// 组装管理端请求头，携带管理员登录令牌。
function getAdminHeaders() {
  const token = getAdminToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// 统一解析管理端接口响应，向页面返回中文错误信息。
async function parseAdminResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      clearAdminSession();
    }
    throw new Error(data.detail || "管理端接口请求失败");
  }
  return data;
}

// 发送管理端 JSON 请求。
async function adminRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...getAdminHeaders(),
      ...(options.headers || {}),
    },
  });
  return parseAdminResponse(response);
}

// 发送管理端 GET 请求。
async function adminGet(path) {
  return adminRequest(path, {
    cache: "no-store",
  });
}

// 将参数对象转换为查询字符串。
function toQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
}

// 管理员登录并保存访问令牌。
export async function loginAdmin(username, password) {
  const data = await adminRequest("/api/admin/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  saveAdminSession(data);
  return data;
}

// 获取当前管理员信息，用于校验登录态是否有效。
export function fetchAdminMe() {
  return adminGet("/api/admin/auth/me");
}

// 获取管理端核心统计指标。
export function fetchAdminOverview() {
  return adminGet("/api/admin/overview");
}

// 获取管理端用户列表。
export function fetchAdminUsers(params) {
  return adminGet(`/api/admin/users${toQueryString(params)}`);
}

// 获取管理端生成任务列表。
export function fetchAdminGenerationTasks(params) {
  return adminGet(`/api/admin/generation-tasks${toQueryString(params)}`);
}

// 获取管理端视频任务列表。
export function fetchAdminVideoTasks(params) {
  return adminGet(`/api/admin/video-tasks${toQueryString(params)}`);
}

// 获取管理端档案列表。
export function fetchAdminArchives(params) {
  return adminGet(`/api/admin/archives${toQueryString(params)}`);
}

// 获取管理端聊天会话列表。
export function fetchAdminChatSessions(params) {
  return adminGet(`/api/admin/chat-sessions${toQueryString(params)}`);
}
