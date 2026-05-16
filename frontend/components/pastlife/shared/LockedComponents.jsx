"use client";

import React from 'react';
import { Lock } from 'lucide-react';
import { SafeImage } from './SafeImage';

export function LockedTile({ image, title, onClick, t }) {
  return (
    <button 
      onClick={onClick} 
      className="group relative h-36 overflow-hidden rounded-[1rem] border border-white/10 text-left md:h-48 md:rounded-[1.5rem]"
    >
      <SafeImage 
        src={image} 
        alt={title} 
        className="h-full w-full object-cover blur-[5px] brightness-50 transition group-hover:scale-105" 
      />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 to-transparent p-3 md:p-4">
        <Lock size={16} className="mb-1 text-white/80 md:hidden" />
        <Lock className="mb-2 text-white/80 hidden md:block" />
        <div className="text-sm font-bold md:text-base">{title}</div>
        <div className="text-xs text-white/50">{t?.hdLocked || "高清已锁定"}</div>
      </div>
    </button>
  );
}

export function LockedFeature({ icon: Icon, title, onClick, t }) {
  return (
    <button 
      onClick={onClick} 
      className="rounded-[1rem] border border-white/10 bg-white/[0.04] p-4 text-left transition hover:bg-white/[0.08] md:rounded-[1.5rem] md:p-5"
    >
      <div className="mb-2 flex items-center gap-2 md:mb-3 md:gap-3">
        <Lock size={14} className="text-amber-200 md:hidden" />
        <Lock size={16} className="text-amber-200 hidden md:block" />
        <Icon size={18} className="text-violet-200 md:hidden" />
        <Icon size={20} className="text-violet-200 hidden md:block" />
      </div>
      <div className="text-sm font-bold md:text-base">{title}</div>
      <div className="mt-1 text-xs text-white/45">{t?.upgradeReveal || "升级解锁查看"}</div>
    </button>
  );
}