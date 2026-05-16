"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Sparkles } from 'lucide-react';
import { Button, cn } from '../shared/Button';

// Sparkles图标组件（从原文件迁移）
const SparklesIcon = (p) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>
    <path d="M19 14l.9 2.6L22 18l-2.1.7L19 21l-.9-2.3L16 18l2.1-1.4L19 14z"/>
  </svg>
);

export default function Shell({ children, page, setPage, user, onLogin, onLogout, lang, setLang, t }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // 未登录时不展示会员中心入口，避免用户在登录前进入会员页。
  const navItems = [
    { id: "home", key: "product", label: t.navHome },
    { id: "pricing", key: "pricing", label: t.navPrice },
    { id: "profile", key: "archive", label: t.navArchive },
    { id: "result", key: "stories", label: t.navStories },
    { id: "chat", key: "chat", label: t.navChat },
    ...(user ? [{ id: "membership", key: "membership", label: t.navPricing }] : []),
  ];
  
  return (
    <div className="min-h-screen overflow-hidden bg-[#05050d] text-white">
      {/* 背景效果 */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_18%,rgba(87,70,190,.46),transparent_34%),radial-gradient(circle_at_86%_6%,rgba(244,63,94,.34),transparent_32%),radial-gradient(circle_at_50%_92%,rgba(14,80,130,.28),transparent_28%),linear-gradient(180deg,#090914_0%,#070710_52%,#05050b_100%)]" />
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/[0.14] to-transparent opacity-40" />
        <div className="absolute left-[12%] top-[16%] h-[520px] w-[520px] rounded-full bg-violet-600/18 blur-[120px]" />
        <div className="absolute right-[2%] top-[5%] h-[520px] w-[520px] rounded-full bg-rose-600/16 blur-[120px]" />
      </div>

      {/* 导航栏 */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/18 backdrop-blur-2xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:h-16 md:px-6">
          {/* Logo */}
          <button onClick={() => setPage("home")} className="flex items-center gap-2 md:gap-3">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-fuchsia-400 via-pink-500 to-rose-500 shadow-lg shadow-pink-500/40 md:h-10 md:w-10">
              <SparklesIcon size={18} className="md:hidden" />
              <SparklesIcon size={20} className="hidden md:block" />
            </div>
            <div className="text-left">
              <div className="text-sm font-bold tracking-wide md:text-base">PastLife AI</div>
              <div className="hidden text-xs text-white/45 md:block">{t.subtitle}</div>
            </div>
          </button>
          
          {/* Mobile hamburger menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.08] md:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileMenuOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <path d="M3 12h18M3 6h18M3 18h18" />
              )}
            </svg>
          </button>
          
          {/* Desktop navigation */}
          <nav className="hidden items-center gap-1 text-sm md:flex">
            {navItems.map(({ id, key, label }) => (
              <button
                key={key}
                onClick={() => setPage(id)}
                className={cn(
                  "rounded-full px-4 py-2 transition",
                  page === id ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/5 hover:text-white"
                )}
              >
                {label}
              </button>
            ))}
          </nav>
          
          {/* Desktop actions */}
          <div className="hidden items-center gap-2 md:flex">
            <button 
              onClick={() => setLang(lang === "en" ? "zh" : "en")} 
              className="rounded-full border border-white/10 bg-white/[0.08] px-4 py-2 text-sm text-white hover:bg-white/[0.12]"
            >
              {lang === "en" ? "中文" : "EN"}
            </button>
            {user ? (
              <>
                <button 
                  onClick={() => setPage("membership")} 
                  className="hidden rounded-full border border-emerald-300/20 bg-emerald-300/10 px-4 py-2 text-sm text-emerald-100 hover:bg-emerald-300/15 md:block"
                >
                  {user.credits ?? user.generation_credit ?? 0} {lang === "zh" ? "额度" : "credits"}
                </button>
                <button 
                  onClick={onLogout} 
                  className="rounded-full border border-white/10 bg-white/[0.08] px-4 py-2 text-sm text-white/75 hover:bg-white/[0.12]"
                >
                  {lang === "zh" ? "退出" : "Logout"}
                </button>
              </>
            ) : (
              <button 
                onClick={onLogin} 
                className="rounded-full border border-white/10 bg-white/[0.08] px-4 py-2 text-sm text-white/75 hover:bg-white/[0.12]"
              >
                {lang === "zh" ? "登录" : "Login"}
              </button>
            )}
            <Button onClick={() => setPage("upload")}>
              {t.start} <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </header>
      
      {/* Mobile menu panel */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed inset-x-0 top-14 z-[100] border-b border-white/10 bg-black/95 backdrop-blur-2xl md:hidden"
          >
            <div className="px-4 py-4">
              {/* Mobile navigation */}
              <nav className="grid gap-2">
                {navItems.map(({ id, key, label }) => (
                  <button
                    key={key}
                    onClick={() => {
                      setPage(id);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      "rounded-lg px-4 py-3 text-left text-sm transition",
                      page === id ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/5"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </nav>
              
              {/* Mobile actions */}
              <div className="mt-4 grid gap-2 border-t border-white/10 pt-4">
                <button
                  onClick={() => setLang(lang === "en" ? "zh" : "en")}
                  className="rounded-lg border border-white/10 bg-white/[0.08] px-4 py-3 text-sm text-white"
                >
                  {lang === "en" ? "切换中文" : "Switch to EN"}
                </button>
                {user ? (
                  <>
                    <button
                      onClick={() => {
                        setPage("membership");
                        setMobileMenuOpen(false);
                      }}
                      className="rounded-lg border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-100"
                    >
                      {user.credits ?? user.generation_credit ?? 0} {lang === "zh" ? "额度" : "credits"}
                    </button>
                    <button 
                      onClick={onLogout} 
                      className="rounded-lg border border-white/10 bg-white/[0.08] px-4 py-3 text-sm text-white/75"
                    >
                      {lang === "zh" ? "退出" : "Logout"}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      onLogin();
                      setMobileMenuOpen(false);
                    }}
                    className="rounded-lg border border-white/10 bg-white/[0.08] px-4 py-3 text-sm text-white/75"
                  >
                    {lang === "zh" ? "登录" : "Login"}
                  </button>
                )}
                <Button
                  onClick={() => {
                    setPage("upload");
                    setMobileMenuOpen(false);
                  }}
                  className="w-full"
                >
                  {t.start} <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* 主内容区域 */}
      <main className="relative z-10 pt-14 md:pt-16">{children}</main>
    </div>
  );
}