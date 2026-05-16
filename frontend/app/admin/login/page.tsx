"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAdminToken, loginAdmin } from "@/lib/admin-api";

// 渲染管理员登录页面，登录成功后进入管理端工作台。
export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // 已有登录令牌时直接进入管理端首页。
  useEffect(() => {
    if (getAdminToken()) {
      router.replace("/admin");
    }
  }, [router]);

  // 提交管理员账号密码并保存登录态。
  async function handleLogin() {
    setLoading(true);
    setErrorMessage("");
    try {
      await loginAdmin(username, password);
      router.replace("/admin");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "管理员登录失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-page admin-login-page">
      <div className="admin-background" aria-hidden="true">
        <div className="admin-background-base" />
        <div className="admin-background-shine" />
      </div>
      <section className="admin-login-shell">
        <div className="admin-login-card">
          <div className="admin-brand admin-login-brand">
            <div className="admin-brand-mark">PL</div>
            <div>
              <p className="admin-kicker">PastLife AI Admin</p>
              <h1>管理员登录</h1>
            </div>
          </div>

          <label className="admin-field">
            <span>管理员账号</span>
            <input
              className="admin-input admin-login-input"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              required
            />
          </label>

          <label className="admin-field">
            <span>管理员密码</span>
            <input
              className="admin-input admin-login-input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              autoComplete="current-password"
              required
            />
          </label>

          {errorMessage && <div className="admin-error admin-login-error">{errorMessage}</div>}

          <button className="admin-login-button" type="button" disabled={loading} onClick={handleLogin}>
            {loading ? "正在登录..." : "登录管理端"}
          </button>
        </div>
      </section>
    </main>
  );
}
