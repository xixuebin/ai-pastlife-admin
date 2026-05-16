"use client";

import React from 'react';
import { Archive, Wand2 } from 'lucide-react';
import { SafeImage } from '../shared/SafeImage';
import { Button } from '../shared/Button';

// TODO: 提取ArchivePreviewCard组件到shared目录

export default function Profile({
  setPage,
  user,
  archiveItems,
  onOpenArchive,
  onOpenArchiveChat,
  t,
  lang
}) {
  const visibleArchiveItems = archiveItems?.length 
    ? archiveItems 
    : user?.archives?.length 
      ? user.archives 
      : [];

  return (
    <div className="mx-auto max-w-7xl px-6 pb-24 pt-10">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-black">{t?.archiveTitle || "我的档案"}</h1>
          <p className="mt-2 text-white/55">{t?.archiveDesc || "前世身份档案库"}</p>
        </div>
        <Button onClick={() => setPage("upload")}>
          <Wand2 size={18} /> {t?.newGeneration || "新生成"}
        </Button>
      </div>
      
      {visibleArchiveItems.length ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleArchiveItems.map((p, i) => (
            <button 
              key={p.id || i} 
              onClick={() => onOpenArchive?.(p)} 
              className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-4 text-left transition hover:bg-white/[0.08] md:rounded-[2rem] md:p-5"
            >
              <SafeImage 
                src={p.image} 
                alt={p.name} 
                className="h-48 w-full rounded-xl object-cover md:h-56" 
              />
              <div className="mt-4">
                <h3 className="text-xl font-bold">{p.name}</h3>
                <p className="mt-2 text-sm text-white/50">{p.era}</p>
                <div className="mt-3 flex gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenArchive?.(p);
                    }}
                  >
                    查看
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenArchiveChat?.(p);
                    }}
                  >
                    聊天
                  </Button>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid min-h-[420px] place-items-center rounded-[2rem] border border-white/10 bg-white/[0.04] p-10 text-center backdrop-blur">
          <div>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-violet-100">
              <Archive size={30} />
            </div>
            <h2 className="mt-5 text-2xl font-black">{t?.archiveChatEmptyTitle || "暂无档案"}</h2>
            <p className="mt-3 max-w-md text-white/50">{t?.archiveChatEmptyDesc || "开始生成前世身份"}</p>
            <Button className="mt-6" onClick={() => setPage("upload")}>
              <Wand2 size={18} /> {t?.goGenerate || "开始生成"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}