"use client";

import React from 'react';
import { Archive, MessageCircle, Share2 } from 'lucide-react';
import { SafeImage } from '../shared/SafeImage';
import { Button } from '../shared/Button';

export default function Archive({
  archiveItem,
  setPage,
  onOpenChat,
  t,
  lang
}) {
  if (!archiveItem) {
    return (
      <div className="mx-auto max-w-7xl px-6 pb-24 pt-10">
        <div className="grid min-h-[420px] place-items-center rounded-[2rem] border border-white/10 bg-white/[0.04] p-10 text-center backdrop-blur">
          <div>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-violet-100">
              <Archive size={30} />
            </div>
            <h2 className="mt-5 text-2xl font-black">{t?.archiveChatEmptyTitle || "暂无档案"}</h2>
            <p className="mt-3 max-w-md text-white/50">{t?.archiveChatEmptyDesc || "开始生成前世身份"}</p>
            <Button className="mt-6" onClick={() => setPage("upload")}>{t?.goGenerate || "开始生成"}</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 pb-24 pt-10">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* 主图片 */}
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.05] p-3">
          <SafeImage 
            src={archiveItem.image} 
            alt={archiveItem.name} 
            className="h-[500px] w-full rounded-xl object-cover md:h-[640px]" 
            priority={true} 
          />
          
          {/* 背景渐变 */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          
          {/* 肖像信息 */}
          <div className="absolute bottom-0 left-0 right-0 p-6">
            <div className="mb-2 inline-flex rounded-full bg-violet-500/20 px-3 py-1 text-xs text-violet-100">
              {archiveItem.era}
            </div>
            <h2 className="text-3xl font-black">{archiveItem.name}</h2>
          </div>
        </div>

        {/* 详情区 */}
        <div className="space-y-6">
          {/* 标签 */}
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5 backdrop-blur">
            <div className="flex flex-wrap gap-2">
              {archiveItem.tags?.map(tag => (
                <span 
                  key={tag} 
                  className="rounded-full bg-violet-400/15 px-3 py-1 text-xs text-violet-100"
                >
                  {tag}
                </span>
              ))}
            </div>
            <h3 className="mt-4 text-xl font-bold">{archiveItem.name}</h3>
            <p className="mt-2 text-white/50">{archiveItem.era}</p>
          </div>

          {/* 故事 */}
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5 backdrop-blur">
            <h3 className="text-xl font-bold">{t?.pastStory || "前世故事"}</h3>
            <p className="mt-4 text-sm leading-7 text-white/68 md:text-base md:leading-8">
              {archiveItem.story}
            </p>
          </div>

          {/* 操作按钮 */}
          <div className="flex flex-wrap gap-3">
            <Button 
              variant="ghost" 
              className="rounded-full px-6" 
              onClick={() => onOpenChat?.(archiveItem)}
            >
              <MessageCircle size={16} /> {t?.chatButton || "对话"}
            </Button>
            <Button 
              variant="ghost" 
              className="rounded-full px-6" 
              onClick={() => setPage("profile")}
            >
              <Archive size={16} /> {t?.navArchive || "档案列表"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}