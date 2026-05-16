"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Archive, Share2, ChevronRight, Film, MessageCircle, Play, Loader, Check } from 'lucide-react';
import { SafeImage } from '../shared/SafeImage';
import { Paywall } from '../shared/Paywall';
import { Button, cn } from '../shared/Button';

// 工具函数：标准化任务肖像数据
function normalizeTaskPortraits(task, fallbackPortraits) {
  const rawPortraits = task?.result?.portraits?.length ? task.result.portraits : task?.preview?.portraits || [];
  if (!rawPortraits.length) return fallbackPortraits.slice(0, 5);
  return rawPortraits.slice(0, 5).map((portrait, index) => {
    const fallback = fallbackPortraits[index] || fallbackPortraits[0];
    return {
      id: portrait.id || fallback.id || `portrait_${index}`,
      name: portrait.name || (index === 0 ? task?.preview?.identity_name : fallback.name),
      era: portrait.era || fallback.era,
      tags: portrait.tags?.length ? portrait.tags : fallback.tags,
      story: portrait.story || (index === 0 ? task?.preview?.summary : fallback.story),
      image: portrait.hd_url || portrait.preview_url || fallback.image,
    };
  });
}

// TODO: 提取以下工具函数到utils目录
// - buildDefaultStoryboardPrompt
// - buildStoryboardScenesFromPrompt
// - playNarration
// - stopNarration

export default function Result({
  setPage,
  unlocked,
  paidPlan,
  startCheckout,
  onSaveArchive,
  generatedTask,
  selectedPortraitId,
  onOpenChatRole,
  cinemaTasksByPortrait,
  cinemaGenerating,
  onCreateCinema,
  hasPackageBalance = false,
  t,
  portraits,
  lang
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [tab, setTab] = useState("identity");
  const [saved, setSaved] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  
  const visiblePortraits = normalizeTaskPortraits(generatedTask, portraits);
  const item = visiblePortraits[activeIndex] || visiblePortraits[0];
  const hasFullAccess = Boolean(unlocked || paidPlan || hasPackageBalance);
  const isLockedPortrait = activeIndex > 0 && !hasFullAccess;
  const cinemaTask = cinemaTasksByPortrait?.[activeIndex] || null;
  const cinemaCompleted = cinemaTask?.status === "completed" && cinemaTask?.video_url;
  const cinemaInProgress = cinemaGenerating || cinemaTask?.status === "processing" || cinemaTask?.status === "pending";

  useEffect(() => {
    if (!selectedPortraitId) return;
    const nextIndex = visiblePortraits.findIndex((portrait) => portrait.id === selectedPortraitId);
    if (nextIndex >= 0) setActiveIndex(nextIndex);
  }, [selectedPortraitId]);

  // TODO: 添加保存逻辑、旁白逻辑、电影短片逻辑

  function nextStory() {
    if (!hasFullAccess) {
      setShowPaywall(true);
      return;
    }
    setActiveIndex((v) => (v + 1) % visiblePortraits.length);
    setTab("identity");
    setSaved(false);
  }

  function saveStory() {
    if (isLockedPortrait) {
      setShowPaywall(true);
      return;
    }
    onSaveArchive?.(item);
    setSaved(true);
    setTimeout(() => setSaved(false), 1400);
  }

  function selectPortrait(index) {
    if (index > 0 && !hasFullAccess) {
      setShowPaywall(true);
      setActiveIndex(index);
      setTab("identity");
      return;
    }
    setActiveIndex(index);
    setTab("identity");
  }

  function unlock(plan) {
    startCheckout(plan, async () => {
      // TODO: 添加解锁逻辑
      setShowPaywall(false);
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-10">
      <div className="grid gap-4 lg:grid-cols-[.95fr_1.05fr] md:gap-6">
        {/* 主图片 */}
        <div className="relative overflow-hidden rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-2 md:rounded-[2rem] md:p-3">
          <SafeImage 
            src={item?.image} 
            alt={item?.name} 
            className="h-[400px] w-full rounded-[1rem] object-cover md:h-[640px] md:rounded-[1.5rem]" 
            priority={true} 
          />
          
          {/* 背景渐变 */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          
          {/* 肖像信息 */}
          <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6">
            <div className="mb-2 inline-flex rounded-full bg-violet-500/20 px-3 py-1 text-xs text-violet-100">
              {item?.era}
            </div>
            <h2 className="text-2xl font-black md:text-3xl">{item?.name}</h2>
          </div>
        </div>
        
        {/* 详情区域 */}
        <div className="space-y-4 md:space-y-5">
          {/* Tab切换 */}
          <div className="grid grid-cols-3 rounded-2xl bg-white/[0.05] p-1 text-sm font-bold">
            {[
              { key: "identity", label: t?.identityFile || "身份档案" },
              { key: "story", label: t?.pastStory || "前世故事" },
              { key: "cinema", label: t?.cinemaTitle || "电影短片" },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  "rounded-xl px-4 py-3 transition",
                  tab === key ? "bg-violet-500 text-white" : "text-white/55 hover:text-white"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          
          {/* Tab内容 */}
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-4 md:rounded-[2rem] md:p-6">
            {tab === "identity" && (
              <div>
                <div className="mb-2 flex flex-wrap gap-2">
                  {item?.tags?.map(tag => (
                    <span 
                      key={tag} 
                      className="rounded-full bg-violet-400/15 px-2 py-0.5 text-xs text-violet-100"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <h3 className="text-xl font-bold md:text-2xl">{item?.name}</h3>
                <p className="mt-2 text-white/50">{item?.era}</p>
              </div>
            )}
            
            {tab === "story" && (
              <div>
                <h3 className="text-xl font-bold md:text-2xl">{t?.pastStory || "前世故事"}</h3>
                <p className="mt-4 text-sm leading-7 text-white/68 md:text-base md:leading-8">
                  {item?.story}
                </p>
              </div>
            )}
            
            {tab === "cinema" && (
              <div>
                <h3 className="text-xl font-bold md:text-2xl">{t?.cinemaTitle || "电影短片"}</h3>
                {/* TODO: 添加电影短片生成逻辑 */}
                <p className="mt-2 text-white/50">{t?.cinemaDesc || "将当前肖像生成电影化短片"}</p>
                <Button 
                  className="mt-4" 
                  onClick={() => onCreateCinema?.(activeIndex)}
                  disabled={cinemaInProgress}
                >
                  {cinemaInProgress ? (
                    <>
                      <Loader size={18} className="animate-spin" />
                      {t?.cinemaWorking || "生成中"}
                    </>
                  ) : (
                    <>
                      <Film size={18} />
                      {t?.cinemaButton || "生成短片"}
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
          
          {/* 操作按钮 */}
          <div className="flex flex-wrap gap-2 md:gap-3">
            <Button 
              variant={saved ? "success" : "ghost"} 
              className="rounded-full px-6" 
              onClick={saveStory}
            >
              <Archive size={16} /> 
              {saved ? (t?.archiveSaved || "已保存") : (t?.saveArchive || "保存")}
            </Button>
            <Button 
              variant="ghost" 
              className="rounded-full px-6" 
              onClick={() => onOpenChatRole?.(item?.name)}
            >
              <MessageCircle size={16} /> {t?.chatButton || "对话"}
            </Button>
            <Button 
              className="rounded-full px-6" 
              onClick={nextStory}
            >
              <ChevronRight size={16} /> {t?.nextStory || "下一个"}
            </Button>
          </div>
          
          {/* 肖像缩略图列表 */}
          <div className="grid grid-cols-5 gap-2 md:gap-3">
            {visiblePortraits.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => selectPortrait(idx)}
                className={cn(
                  "relative h-16 w-16 overflow-hidden rounded-lg border-2 transition md:h-20 md:w-20 md:rounded-xl",
                  activeIndex === idx ? "border-violet-400" : "border-white/10 hover:border-white/30",
                  idx > 0 && !hasFullAccess ? "opacity-50" : ""
                )}
              >
                <SafeImage src={p.image} alt={p.name} className="h-full w-full object-cover" />
                {idx > 0 && !hasFullAccess && (
                  <div className="absolute inset-0 grid place-items-center bg-black/50">
                    <Lock size={12} />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
      
      {/* 付费墙弹窗 */}
      <AnimatePresence>
        {showPaywall && (
          <Paywall 
            onClose={() => setShowPaywall(false)} 
            onUnlock={unlock} 
            paidPlan={paidPlan}
            t={t}
          />
        )}
      </AnimatePresence>
    </div>
  );
}