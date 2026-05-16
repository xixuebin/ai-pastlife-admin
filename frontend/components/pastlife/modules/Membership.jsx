"use client";

import React, { useState, useEffect } from 'react';
import { Crown, Sparkles, Archive, MessageCircle, Wand2, Check } from 'lucide-react';
import { SafeImage } from '../shared/SafeImage';
import { Button, cn } from '../shared/Button';

export default function Membership({
  paidPlan,
  startCheckout,
  membership,
  archiveItems,
  onBuyCredits,
  onGenerateAgain,
  onSaveStyles,
  onOpenArchive,
  onOpenArchiveChat,
  t,
  lang
}) {
  const plans = t?.plans || [];
  
  const L = lang === "zh"
    ? {
        currentPlan: "当前套餐",
        title: "会员工作台",
        desc: "管理生成额度、AI对话额度、云端档案",
        regenerate: "再次生成",
        buyMore: "购买更多额度",
        buyCredits: "购买3次额度 · $13.99",
        remaining: "剩余",
        generationCredits: "生成额度",
        chatCredits: "AI对话额度",
        cloudArchive: "云端档案",
        exclusiveStyles: "会员专属风格",
        editStyles: "编辑风格",
        saveStyles: "保存风格",
        styleSaved: "风格已保存",
        styles: ["宫廷", "赛博", "暗黑幻想", "东方古风", "星际", "复古电影", "蒸汽朋克", "水墨国风", "废土末日", "巴洛克", "未来机甲", "北欧神话"],
        sampleRole: "最近档案",
      }
    : {
        currentPlan: "Current plan",
        title: "Membership dashboard",
        desc: "Manage credits, AI chat, and cloud archive",
        regenerate: "Generate again",
        buyMore: "Buy more credits",
        buyCredits: "Buy 3 credits · $13.99",
        remaining: "Remaining",
        generationCredits: "Generation credits",
        chatCredits: "AI chat credits",
        cloudArchive: "Cloud archive",
        exclusiveStyles: "Member exclusive styles",
        editStyles: "Edit styles",
        saveStyles: "Save styles",
        styleSaved: "Styles saved",
        styles: ["Royal", "Cyber", "Dark fantasy", "Eastern ancient", "Interstellar", "Retro cinema", "Steampunk", "Ink wash", "Wasteland", "Baroque", "Mecha future", "Norse myth"],
        sampleRole: "Recent archive",
      };

  const generationCredit = membership?.generation_credit ?? 1;
  const chatCredit = membership?.chat_credit ?? 10;
  const cloudArchiveQuota = membership?.archive_quota ?? 1;
  const remainingGeneration = membership?.remaining_generation ?? generationCredit;
  const remainingChat = membership?.remaining_chat ?? chatCredit;
  const remainingArchive = membership?.remaining_archive ?? cloudArchiveQuota;
  const planName = paidPlan?.title || membership?.plan_type || "single";
  const styles = membership?.available_styles?.length ? membership.available_styles : L.styles;
  const selectedStyles = membership?.selected_styles?.length ? membership.selected_styles : [];
  
  const [editingStyles, setEditingStyles] = useState(false);
  const [styleDrafts, setStyleDrafts] = useState(selectedStyles);
  const [styleSaving, setStyleSaving] = useState(false);

  useEffect(() => {
    if (!editingStyles) setStyleDrafts(selectedStyles);
  }, [editingStyles]);

  function toggleStyleDraft(style) {
    if (!editingStyles) return;
    setStyleDrafts((current) => current.includes(style) ? current.filter((item) => item !== style) : [...current, style]);
  }

  async function saveStyleDrafts() {
    setStyleSaving(true);
    try {
      await onSaveStyles?.(styleDrafts);
      setEditingStyles(false);
    } catch (error) {
      console.error("Failed to save styles", error);
    } finally {
      setStyleSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-6 pb-24 pt-10">
      {/* 顶部标题 */}
      <div className="mb-8">
        <h1 className="text-4xl font-black">{L.title}</h1>
        <p className="mt-2 text-white/55">{L.desc}</p>
      </div>

      {/* 套餐信息 */}
      <div className="mb-8 rounded-[2rem] border border-white/10 bg-white/[0.05] p-6 backdrop-blur">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Crown size={32} className="text-violet-400" />
            <div>
              <div className="text-xl font-bold">{planName}</div>
              <div className="text-sm text-white/50">{L.currentPlan}</div>
            </div>
          </div>
          <Button onClick={() => startCheckout?.(plans[1])}>
            {t?.upgradeNow || "升级套餐"}
          </Button>
        </div>
      </div>

      {/* 额度统计 */}
      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5 backdrop-blur">
          <div className="flex items-center gap-3">
            <Wand2 size={20} className="text-violet-400" />
            <div className="text-sm text-white/50">{L.generationCredits}</div>
          </div>
          <div className="mt-4 text-3xl font-black">{remainingGeneration}</div>
          <div className="text-sm text-white/40">{L.remaining}</div>
        </div>

        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5 backdrop-blur">
          <div className="flex items-center gap-3">
            <MessageCircle size={20} className="text-violet-400" />
            <div className="text-sm text-white/50">{L.chatCredits}</div>
          </div>
          <div className="mt-4 text-3xl font-black">{remainingChat}</div>
          <div className="text-sm text-white/40">{L.remaining}</div>
        </div>

        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5 backdrop-blur">
          <div className="flex items-center gap-3">
            <Archive size={20} className="text-violet-400" />
            <div className="text-sm text-white/50">{L.cloudArchive}</div>
          </div>
          <div className="mt-4 text-3xl font-black">{remainingArchive}</div>
          <div className="text-sm text-white/40">{L.remaining}</div>
        </div>
      </div>

      {/* 专属风格 */}
      <div className="mb-8 rounded-[2rem] border border-white/10 bg-white/[0.05] p-6 backdrop-blur">
        <div className="flex items-center justify-between mb-4">
          <div className="text-xl font-bold">{L.exclusiveStyles}</div>
          {editingStyles ? (
            <Button onClick={saveStyleDrafts} disabled={styleSaving}>
              {styleSaving ? "保存中..." : L.saveStyles}
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => setEditingStyles(true)}>
              {L.editStyles}
            </Button>
          )}
        </div>
        
        <div className="grid grid-cols-4 gap-2 md:grid-cols-6">
          {styles.map((style) => (
            <button
              key={style}
              onClick={() => toggleStyleDraft(style)}
              className={cn(
                "rounded-xl border px-3 py-2 text-sm transition",
                styleDrafts.includes(style)
                  ? "border-violet-400 bg-violet-400/15"
                  : "border-white/10 bg-white/[0.03]"
              )}
            >
              {style}
            </button>
          ))}
        </div>
      </div>

      {/* 最近档案 */}
      {archiveItems?.length > 0 && (
        <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-6 backdrop-blur">
          <div className="text-xl font-bold mb-4">{L.sampleRole}</div>
          <div className="grid gap-4 md:grid-cols-3">
            {archiveItems.slice(0, 3).map((item) => (
              <button
                key={item.id}
                onClick={() => onOpenArchive?.(item)}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:bg-white/[0.06]"
              >
                <SafeImage src={item.image} alt={item.name} className="h-24 w-full rounded-lg object-cover" />
                <div className="mt-2 text-sm font-bold">{item.name}</div>
                <div className="text-xs text-white/50">{item.era}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 购买更多 */}
      <div className="mt-8 flex gap-4">
        <Button variant="ghost" onClick={onBuyCredits}>
          {L.buyCredits}
        </Button>
        <Button onClick={onGenerateAgain}>
          {L.regenerate}
        </Button>
      </div>
    </div>
  );
}