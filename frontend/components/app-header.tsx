"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navItems = [
  { href: "/", label: "产品" },
  { href: "/pricing", label: "价格" },
  { href: "/archive", label: "我的档案" },
  { href: "/stories", label: "历史故事" },
  { href: "/chat", label: "聊天" }
];

const memberNavItem = { href: "/membership", label: "会员中心" };

// 判断当前链接是否需要展示选中态。
function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

// 渲染全站顶部导航，保持与原型一致的入口布局。
export function AppHeader() {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // 读取本地登录态，控制会员中心入口是否展示。
  useEffect(() => {
    try {
      setIsLoggedIn(Boolean(localStorage.getItem("pastlife_user")));
    } catch {
      setIsLoggedIn(false);
    }
  }, []);

  // 根据登录状态生成导航项，未登录时隐藏会员中心。
  const visibleNavItems = isLoggedIn ? [...navItems, memberNavItem] : navItems;

  return (
    <header className="topbar">
      <Link href="/" className="brand">
        <span className="brand-mark">PL</span>
        <span>
          <span className="brand-title">PastLife AI</span>
          <span className="brand-subtitle">电影级前世身份生成器</span>
        </span>
      </Link>
      <nav className="nav">
        {visibleNavItems.map((item) => (
          <Link key={item.href} href={item.href} className={`nav-link ${isActive(pathname, item.href) ? "active" : ""}`}>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="top-actions">
        <button className="ghost-button" type="button">EN</button>
        <button className="ghost-button" type="button">登录</button>
        <Link href="/generate" className="primary-button">开始</Link>
      </div>
    </header>
  );
}
