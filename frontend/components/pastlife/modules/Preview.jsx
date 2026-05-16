"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Archive, Lock, Film, MessageCircle } from 'lucide-react';
import { SafeImage } from '../shared/SafeImage';
import { LockedTile, LockedFeature } from '../shared/LockedComponents';
import { Paywall } from '../shared/Paywall';
import { Button } from '../shared/Button';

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

export default function Preview({ 
  setPage, 
  unlocked, 
  setUnlocked, 
  paidPlan, 
  startCheckout, 
  onUnlockCurrent, 
  onSaveArchive, 
  generatedTask, 
  hasPackageBalance = false,
  t,
  portraits
}) {
  const [showPaywall, setShowPaywall] = useState(false);
  const [saved, setSaved] = useState(false);
  
  const previewPortraits = normalizeTaskPortraits(generatedTask, portraits);
  const canShowFullResult = Boolean(unlocked || paidPlan || hasPackageBalance);
  
  useEffect(() => {
    if (canShowFullResult) setShowPaywall(false);
  }, [canShowFullResult]);

  // 套餐仍有生成余额时，允许直接查看完整结果，不再强制弹出购买解锁。
  function showFullResult() {
    if (canShowFullResult) {
      setPage("result");
      return;
    }
    setShowPaywall(true);
  }

  function unlock(plan) {
    startCheckout(plan, async () => {
      await onUnlockCurrent?.();
      setUnlocked(true);
      setShowPaywall(false);
      setPage("result");
    });
  }

  // 将当前免费预览肖像保存到我的档案，保留生成任务 ID 方便后续回看。
  function savePreviewPortrait() {
    const previewItem = previewPortraits[0];
    if (!previewItem) return;
    onSaveArchive?.({
      ...previewItem,
      taskId: generatedTask?.task_id,
      isUnlocked: Boolean(generatedTask?.is_unlocked || unlocked),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1400);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-10">
      {/* 标题区域 */}
      <div className="mb-6 text-center md:mb-8">
        <div className="mb-3 inline-flex rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-100 md:px-4 md:py-2 md:text-sm">
          {t.freeReady}
        </div>
        <h1 className="text-3xl font-black md:text-4xl lg:text-5xl">
          {t.youWere} {previewPortraits[0].name}
        </h1>
      </div>
      
      {/* 内容网格 */}
      <div className="grid gap-4 lg:grid-cols-[.95fr_1.05fr] md:gap-6">
        {/* 主图片 */}
        <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-2 backdrop-blur md:rounded-[2rem] md:p-3">
          <SafeImage 
            src={previewPortraits[0].image} 
            alt={previewPortraits[0].name} 
            className="h-[400px] w-full rounded-[1rem] object-cover md:h-[640px] md:rounded-[1.5rem]" 
            priority={true} 
          />
        </div>
        
        {/* 详情区域 */}
        <div className="space-y-4 md:space-y-5">
          {/* 故事预览 */}
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-4 backdrop-blur md:rounded-[2rem] md:p-6">
            <div className="mb-2 flex flex-wrap gap-2 md:mb-3">
              {previewPortraits[0].tags.map(t => (
                <span 
                  key={t} 
                  className="rounded-full bg-violet-400/15 px-2 py-0.5 text-xs text-violet-100 md:px-3 md:py-1"
                >
                  {t}
                </span>
              ))}
            </div>
            <h2 className="text-xl font-bold md:text-2xl">{t.storyPreview}</h2>
            <p className="mt-3 text-sm leading-7 text-white/68 md:mt-4 md:text-base md:leading-8">
              {previewPortraits[0].story}
            </p>
            <div className="mt-4 flex flex-wrap gap-2 md:mt-6 md:gap-3">
              <Button 
                variant={saved ? "success" : "ghost"} 
                className="w-full rounded-full px-6 md:w-auto" 
                onClick={savePreviewPortrait}
              >
                <Archive size={16} /> {saved ? t.archiveSaved : t.saveArchive}
              </Button>
              <Button 
                variant="ghost" 
                className="w-full rounded-full px-6 md:w-auto" 
                onClick={() => setPage("profile")}
              >
                {t.navArchive}
              </Button>
            </div>
          </div>
          
          {/* 锁定肖像卡片 */}
          <div className="grid gap-3 md:gap-4 md:grid-cols-2">
            {previewPortraits.slice(1).map((p) => (
              <LockedTile 
                key={p.id} 
                image={p.image} 
                title={p.name} 
                onClick={showFullResult}
                t={t}
              />
            ))}
          </div>
          
          {/* 锁定功能卡片 */}
          <div className="grid gap-3 md:gap-4 md:grid-cols-2">
            <LockedFeature icon={Film} title={t.soulLocked} onClick={showFullResult} t={t} />
            <LockedFeature icon={MessageCircle} title={t.chatLocked} onClick={showFullResult} t={t} />
          </div>
          
          {/* 解锁按钮 */}
          <Button 
            className="w-full py-3 text-sm md:py-4 md:text-base" 
            onClick={showFullResult}
          >
            <Lock size={18} /> {canShowFullResult ? t.revealAll : t.unlockFull}
          </Button>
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