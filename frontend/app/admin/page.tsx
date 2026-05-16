"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  clearAdminSession,
  fetchAdminArchives,
  fetchAdminChatSessions,
  fetchAdminGenerationTasks,
  fetchAdminMe,
  fetchAdminOverview,
  fetchAdminUsers,
  fetchAdminVideoTasks,
  getAdminToken,
} from "@/lib/admin-api";

type AdminTab = "users" | "generation" | "videos" | "archives" | "chats";

type MetricMap = Record<string, number>;

type AdminRecord = Record<string, string | number | boolean | null | undefined>;

const tabs: Array<{ key: AdminTab; label: string }> = [
  { key: "users", label: "用户" },
  { key: "generation", label: "生成任务" },
  { key: "videos", label: "视频任务" },
  { key: "archives", label: "档案" },
  { key: "chats", label: "聊天" },
];

const statusOptions = ["", "pending", "processing", "completed", "failed"];

const metricLabels: Record<string, string> = {
  users: "用户数",
  generation_tasks: "生成任务",
  completed_tasks: "已完成",
  failed_tasks: "失败任务",
  video_tasks: "视频任务",
  archives: "档案数",
  chat_sessions: "聊天会话",
  chat_messages: "聊天消息",
};

const columns: Record<AdminTab, Array<{ key: string; label: string }>> = {
  users: [
    { key: "id", label: "ID" },
    { key: "email", label: "邮箱" },
    { key: "nickname", label: "昵称" },
    { key: "plan_type", label: "套餐" },
    { key: "generation_credit", label: "生成额度" },
    { key: "used_generation", label: "已用生成" },
    { key: "chat_credit", label: "聊天额度" },
    { key: "used_chat", label: "已用聊天" },
    { key: "created_at", label: "创建时间" },
  ],
  generation: [
    { key: "id", label: "ID" },
    { key: "user_email", label: "用户" },
    { key: "status", label: "状态" },
    { key: "progress", label: "进度" },
    { key: "current_step", label: "当前步骤" },
    { key: "identity_name", label: "身份" },
    { key: "identity_era", label: "时代" },
    { key: "is_unlocked", label: "已解锁" },
    { key: "created_at", label: "创建时间" },
  ],
  videos: [
    { key: "id", label: "ID" },
    { key: "user_email", label: "用户" },
    { key: "generation_task_id", label: "生成任务" },
    { key: "portrait_index", label: "肖像序号" },
    { key: "status", label: "状态" },
    { key: "progress", label: "进度" },
    { key: "duration_seconds", label: "时长" },
    { key: "scene_style", label: "场景" },
    { key: "created_at", label: "创建时间" },
  ],
  archives: [
    { key: "id", label: "ID" },
    { key: "user_email", label: "用户" },
    { key: "task_id", label: "任务" },
    { key: "identity_name", label: "身份" },
    { key: "era", label: "时代" },
    { key: "summary", label: "摘要" },
    { key: "created_at", label: "创建时间" },
  ],
  chats: [
    { key: "id", label: "ID" },
    { key: "user_email", label: "用户" },
    { key: "archive_id", label: "档案" },
    { key: "role_name", label: "角色" },
    { key: "message_count", label: "消息数" },
    { key: "memory_summary", label: "记忆摘要" },
    { key: "created_at", label: "创建时间" },
  ],
};

// 格式化日期时间，避免表格展示过长 ISO 字符串。
function formatDateTime(value: string | number | boolean | null | undefined) {
  if (!value || typeof value !== "string") return value ?? "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("zh-CN", { hour12: false });
}

// 格式化单元格内容，布尔值和空值转成中文。
function formatCellValue(value: string | number | boolean | null | undefined, key: string) {
  if (typeof value === "boolean") return value ? "是" : "否";
  if (key.endsWith("_at")) return formatDateTime(value);
  if (value === "" || value === null || value === undefined) return "-";
  return value;
}

// 渲染管理端工作台页面。
export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("users");
  const [metrics, setMetrics] = useState<MetricMap>({});
  const [items, setItems] = useState<AdminRecord[]>([]);
  const [adminName, setAdminName] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [databaseUrl, setDatabaseUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const activeColumns = useMemo(() => columns[activeTab], [activeTab]);

  // 检查管理员登录态，未登录时跳转登录页。
  useEffect(() => {
    if (!getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    fetchAdminMe()
      .then((data) => setAdminName(data.admin?.username || "管理员"))
      .catch(() => router.replace("/admin/login"))
      .finally(() => setCheckingAuth(false));
  }, [router]);

  // 加载顶部统计指标。
  useEffect(() => {
    if (checkingAuth) return;
    fetchAdminOverview()
      .then((data) => {
        setMetrics(data.metrics || {});
        setDatabaseUrl(data.database?.url || "");
      })
      .catch((error: Error) => {
        setErrorMessage(error.message);
        if (error.message.includes("登录")) router.replace("/admin/login");
      });
  }, [checkingAuth, router]);

  // 根据当前标签和筛选条件加载列表数据。
  useEffect(() => {
    if (checkingAuth) return;
    let ignore = false;
    setLoading(true);
    setErrorMessage("");

    const params = { limit: 80, keyword, status };
    const request =
      activeTab === "users"
        ? fetchAdminUsers({ limit: 80, keyword })
        : activeTab === "generation"
          ? fetchAdminGenerationTasks(params)
          : activeTab === "videos"
            ? fetchAdminVideoTasks(params)
            : activeTab === "archives"
              ? fetchAdminArchives({ limit: 80 })
              : fetchAdminChatSessions({ limit: 80 });

    request
      .then((data) => {
        if (!ignore) setItems(data.items || []);
      })
      .catch((error: Error) => {
        if (!ignore) {
          setErrorMessage(error.message);
          if (error.message.includes("登录")) router.replace("/admin/login");
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [activeTab, checkingAuth, keyword, router, status]);

  // 退出管理端并回到登录页。
  function handleLogout() {
    clearAdminSession();
    router.replace("/admin/login");
  }

  if (checkingAuth) {
    return (
      <main className="admin-page">
        <div className="admin-background" aria-hidden="true">
          <div className="admin-background-base" />
          <div className="admin-background-shine" />
        </div>
        <section className="admin-login-shell">
          <div className="admin-login-card">正在校验管理员登录态...</div>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="admin-background" aria-hidden="true">
        <div className="admin-background-base" />
        <div className="admin-background-shine" />
      </div>
      <section className="admin-shell">
        <header className="admin-header">
          <div className="admin-brand">
            <div className="admin-brand-mark">PL</div>
            <div>
              <p className="admin-kicker">PastLife AI Admin</p>
              <h1>管理端工作台</h1>
            </div>
          </div>
          <div className="admin-header-actions">
            <span className="admin-database-badge">当前管理员：{adminName || "管理员"}</span>
            <span className="admin-database-badge" title={databaseUrl || "使用项目同一数据库"}>
              使用项目同一数据库
            </span>
            <button className="admin-home-link" type="button" onClick={handleLogout}>
              退出登录
            </button>
            <a className="admin-home-link" href="/">
              返回用户端
            </a>
          </div>
        </header>

        <section className="admin-metrics" aria-label="管理端统计">
          {Object.entries(metricLabels).map(([key, label]) => (
            <article className="admin-metric-card" key={key}>
              <span>{label}</span>
              <strong>{metrics[key] ?? 0}</strong>
            </article>
          ))}
        </section>

        <section className="admin-panel">
          <div className="admin-toolbar">
            <div className="admin-tabs" role="tablist" aria-label="管理数据类型">
              {tabs.map((tab) => (
                <button
                  className={activeTab === tab.key ? "admin-tab active" : "admin-tab"}
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="admin-filters">
              {activeTab === "users" && (
                <input
                  aria-label="搜索用户"
                  className="admin-input"
                  placeholder="搜索邮箱或昵称"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                />
              )}
              {(activeTab === "generation" || activeTab === "videos") && (
                <select aria-label="筛选状态" className="admin-input" value={status} onChange={(event) => setStatus(event.target.value)}>
                  {statusOptions.map((item) => (
                    <option key={item || "all"} value={item}>
                      {item || "全部状态"}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {errorMessage && <div className="admin-error">{errorMessage}</div>}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  {activeColumns.map((column) => (
                    <th key={column.key}>{column.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={activeColumns.length}>正在加载数据...</td>
                  </tr>
                ) : items.length ? (
                  items.map((item) => (
                    <tr key={`${activeTab}-${item.id}`}>
                      {activeColumns.map((column) => (
                        <td key={column.key}>{formatCellValue(item[column.key], column.key)}</td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={activeColumns.length}>暂无数据</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </section>
    </main>
  );
}
