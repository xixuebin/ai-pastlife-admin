"use client";

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Lock, Star, Clock3, Send } from 'lucide-react';
import { SafeImage } from '../shared/SafeImage';
import { Button, cn } from '../shared/Button';

// TODO: 提取以下辅助组件到shared目录
// - TypewriterText（打字效果）
// - ThinkingIndicator（思考动画）
// - MessageStatus（消息状态）
// - TimeSeparator（时间分隔）
// - shouldShowTimeSeparator（工具函数）

// TODO: 提取以下工具函数到utils目录
// - buildArchiveChatCard
// - buildGuestChatCards
// - localizeChatContent

export default function Chat({
  setPage,
  user,
  archiveItems = [],
  guestChatRoleIds = [],
  unlocked,
  paidPlan,
  startCheckout,
  chatSessions = [],
  activeChatRole = "罗马骑士",
  guestActiveRole = "",
  setGuestActiveRole,
  chatMessagesByRole = {},
  onSelectChat,
  onSendChat,
  chatSendingRole = "",
  t,
  chats,
  lang
}) {
  const [paywall, setPaywall] = useState(false);
  const [input, setInput] = useState("");

  // TODO: 实现完整的聊天逻辑
  const chatCards = [];
  const active = null;
  const messages = [];
  const activeSending = false;

  function submitMessage() {
    const text = input.trim();
    if (!text) return;
    onSendChat?.(text, active);
    setInput("");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-10">
      <div className="mb-4 md:mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-black md:text-4xl">{t?.chatHistory || "聊天记录"}</h1>
          <p className="mt-2 text-sm text-white/55 md:text-base">{t?.chatHistoryDesc || "与前世身份对话"}</p>
        </div>
        <Button 
          variant={unlocked ? "success" : "ghost"} 
          onClick={() => unlocked ? setPage("membership") : startCheckout?.()} 
          className="hidden md:inline-flex"
        >
          {unlocked ? (paidPlan?.title || t?.currentPlan || "当前套餐") : t?.upgradeHistory || "升级解锁"}
        </Button>
      </div>
      
      <div className="grid min-h-[500px] overflow-hidden rounded-[1.5rem] border border-white/10 bg-white/[0.04] backdrop-blur md:min-h-[680px] md:rounded-[2rem] lg:grid-cols-[360px_1fr]">
        {/* 侧边栏 */}
        <aside className="border-b border-white/10 p-3 md:p-4 lg:border-b-0 lg:border-r">
          <div className="mb-4 rounded-2xl bg-white/[0.05] px-4 py-3 text-sm text-white/50">
            {t?.filterAll || "全部对话"}
          </div>
          
          <div className="space-y-3">
            {/* TODO: 实现聊天列表 */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm leading-6 text-white/55">
              {user ? (t?.archiveChatEmptyDesc || "暂无聊天记录") : (t?.guestChatEmpty || "游客暂无聊天")}
            </div>
          </div>
        </aside>
        
        {/* 聊天区 */}
        <section className="flex flex-col">
          <div className="border-b border-white/10 p-5">
            <div className="text-xl font-black">{active?.role || (t?.archiveChatEmptyTitle || "暂无聊天")}</div>
            <div className="text-sm text-white/45">{active?.memory || (t?.roleMemory || "角色记忆")}</div>
          </div>
          
          <div className="flex-1 space-y-4 overflow-auto p-6">
            {/* TODO: 实现消息列表 */}
            <div className="grid h-full place-items-center text-center">
              <div>
                <div className="text-2xl font-black">{t?.archiveChatEmptyTitle || "暂无聊天"}</div>
                <p className="mt-3 max-w-md text-white/50">{t?.archiveChatEmptyDesc || "开始生成前世身份后可聊天"}</p>
                <Button className="mt-6" onClick={() => setPage("upload")}>{t?.goGenerate || "开始生成"}</Button>
              </div>
            </div>
          </div>
          
          {/* 输入区 */}
          <div className="border-t border-white/10 p-5">
            <div className="flex gap-3 rounded-2xl bg-white/[0.05] p-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitMessage()}
                placeholder={t?.chatInputPlaceholder || "输入消息..."}
                className="flex-1 bg-transparent px-4 py-3 text-sm outline-none placeholder:text-white/30"
                disabled={!active}
              />
              <Button 
                onClick={submitMessage} 
                disabled={!active || !input.trim() || activeSending}
                className="rounded-xl px-6"
              >
                <Send size={16} />
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}