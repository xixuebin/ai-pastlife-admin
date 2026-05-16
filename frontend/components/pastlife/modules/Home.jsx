"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Sparkles, ImageIcon, Film, MessageCircle } from 'lucide-react';
import { Button } from '../shared/Button';
import { HeroImageCard } from '../shared/HeroImageCard';

// Sparkles图标组件（从原文件迁移）
const SparklesIcon = (p) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>
    <path d="M19 14l.9 2.6L22 18l-2.1.7L19 21l-.9-2.3L16 18l2.1-1.4L19 14z"/>
  </svg>
);

export default function Home({ setPage, t, lang, heroCards }) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-10">
      {/* Hero区域 */}
      <section className="grid min-h-[calc(100vh-3.5rem)] items-center gap-12 lg:grid-cols-[1fr_.95fr] md:min-h-[calc(100vh-4rem)] md:gap-16">
        <motion.div 
          initial={{ opacity: 0, y: 24 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.6 }} 
          className="pt-6 lg:pt-0"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.08] px-3 py-2 text-xs text-white/70 shadow-inner shadow-white/5 backdrop-blur-xl md:mb-6 md:px-4 md:text-sm">
            <SparklesIcon size={14} className="text-pink-300 md:hidden" />
            <SparklesIcon size={15} className="text-pink-300 hidden md:block" /> 
            {t.badge}
          </div>
          <h1 className="max-w-3xl text-3xl font-black leading-[1.08] tracking-tight md:text-5xl lg:text-7xl">
            {t.heroPrefix} 
            <span className="bg-gradient-to-r from-violet-300 via-fuchsia-400 to-rose-400 bg-clip-text text-transparent">
              {t.heroHighlight}
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/58 md:mt-6 md:text-base md:leading-8">
            {t.heroDesc}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 md:mt-8 md:gap-4">
            <Button 
              onClick={() => setPage("upload")} 
              className="w-full rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-6 shadow-[0_0_38px_rgba(244,63,94,.38)] md:w-auto md:px-8"
            >
              {t.startJourney} <ChevronRight size={18} />
            </Button>
            <Button 
              variant="ghost" 
              onClick={() => setPage("pricing")} 
              className="w-full rounded-full px-6 md:w-auto md:px-8"
            >
              {t.viewPricing}
            </Button>
          </div>
          {/* 统计数据 */}
          <div className="mt-6 grid max-w-xl grid-cols-3 gap-3 text-center md:mt-9 md:gap-4">
            {[
              ["1000万+", "用户"],
              ["4.8", "评分"],
              ["1–3", "分钟生成"],
            ].map(([n, label]) => (
              <div 
                key={label} 
                className="rounded-2xl border border-white/10 bg-white/[0.07] p-3 shadow-inner shadow-white/5 backdrop-blur-xl md:rounded-3xl md:p-5"
              >
                <SparklesIcon size={16} className="mx-auto mb-1 text-white/70 md:hidden" />
                <SparklesIcon size={18} className="mx-auto mb-2 text-white/70 hidden md:block" />
                <div className="text-xs font-bold text-white/70 md:text-sm">{n} {label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Hero卡片展示 */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.96 }} 
          animate={{ opacity: 1, scale: 1 }} 
          transition={{ duration: 0.7, delay: 0.1 }} 
          className="relative mx-auto w-full max-w-[620px] pt-6"
        >
          <div className="grid grid-cols-2 gap-5">
            <HeroImageCard card={heroCards[0]} className="col-span-2 h-[330px]" />
            <HeroImageCard card={heroCards[1]} className="h-[230px]" />
            <HeroImageCard card={heroCards[2]} className="h-[230px]" />
            <HeroImageCard card={heroCards[3]} className="h-[240px]" />
            <HeroImageCard card={heroCards[4]} className="h-[240px]" />
          </div>
        </motion.div>
      </section>

      {/* Feature区域 */}
      <section className="mt-10">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black">{t.generatedTitle}</h2>
            <p className="mt-2 text-white/55">{t.generatedDesc}</p>
          </div>
          <Button variant="ghost" onClick={() => setPage("upload")}>{t.tryNow}</Button>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            [ImageIcon, t.featurePortraits, t.featurePortraitsDesc],
            [Sparkles, t.featureStories, t.featureStoriesDesc],
            [Film, t.featureSoul, t.featureSoulDesc],
            [MessageCircle, t.featureChat, t.featureChatDesc],
          ].map(([Icon, title, text]) => (
            <div 
              key={title} 
              className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 backdrop-blur transition hover:-translate-y-1 hover:bg-white/[0.07]"
            >
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-violet-500/20 text-violet-200">
                <Icon size={22} />
              </div>
              <div className="font-bold">{title}</div>
              <p className="mt-2 text-sm leading-6 text-white/55">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}