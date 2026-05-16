"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

// Sparkles图标组件
const SparklesIcon = (p) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>
    <path d="M19 14l.9 2.6L22 18l-2.1.7L19 21l-.9-2.3L16 18l2.1-1.4L19 14z"/>
  </svg>
);

export default function Generating({ setPage, generatedResult, t }) {
  const lines = t.generatingLines;
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [visualProgress, setVisualProgress] = useState(8);

  useEffect(() => {
    const timer = setInterval(() => {
      setPhaseIndex((current) => (current + 1) % lines.length);
      setVisualProgress((current) => Math.min(current + 13, generatedResult ? 100 : 92));
    }, 900);
    return () => clearInterval(timer);
  }, [generatedResult, lines.length]);

  useEffect(() => {
    if (!generatedResult) return undefined;
    setVisualProgress(100);
    const timer = setTimeout(() => setPage("preview"), 900);
    return () => clearTimeout(timer);
  }, [generatedResult, setPage]);

  return (
    <div className="mx-auto grid min-h-[60vh] max-w-5xl place-items-center px-4 py-8 md:min-h-[72vh] md:px-6 md:py-12">
      <div className="w-full rounded-[1.5rem] border border-white/10 bg-white/[0.045] p-6 text-center shadow-2xl shadow-fuchsia-950/20 backdrop-blur md:rounded-[2rem] md:p-8">
        {/* 动画图标 */}
        <div className="relative mx-auto mb-6 h-36 w-36 md:mb-8 md:h-44 md:w-44">
          <motion.div 
            animate={{ rotate: 360 }} 
            transition={{ repeat: Infinity, duration: 8, ease: "linear" }} 
            className="absolute inset-0 rounded-full border border-violet-300/30 bg-violet-500/10 shadow-[0_0_60px_rgba(139,92,246,.28)] md:shadow-[0_0_90px_rgba(139,92,246,.28)]" 
          />
          <motion.div 
            animate={{ rotate: -360 }} 
            transition={{ repeat: Infinity, duration: 11, ease: "linear" }} 
            className="absolute inset-5 rounded-full border border-fuchsia-300/25 border-dashed" 
          />
          <motion.div 
            animate={{ scale: [0.92, 1.04, 0.92], opacity: [0.55, 1, 0.55] }} 
            transition={{ repeat: Infinity, duration: 2.4 }} 
            className="absolute inset-0 grid place-items-center"
          >
            <SparklesIcon size={36} className="text-violet-100 md:hidden" />
            <SparklesIcon size={44} className="text-violet-100 hidden md:block" />
          </motion.div>
        </div>
        
        {/* 标题 */}
        <h1 className="text-3xl font-black md:text-4xl">{t.generatingTitle}</h1>
        
        {/* 提示文本 */}
        <div className="mt-4 h-7 text-sm text-white/68 md:mt-6 md:h-8 md:text-base">
          <AnimatePresence mode="wait">
            <motion.div 
              key={phaseIndex} 
              initial={{ opacity: 0, y: 8 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -8 }}
            >
              {generatedResult ? (t.freeReady || lines[lines.length - 1]) : lines[phaseIndex]}
            </motion.div>
          </AnimatePresence>
        </div>
        
        {/* 进度条 */}
        <div className="mx-auto mt-6 h-1.5 max-w-md overflow-hidden rounded-full bg-white/10 md:mt-8 md:h-2 md:max-w-xl">
          <motion.div 
            className="h-full rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-rose-400" 
            animate={{ width: `${visualProgress}%` }} 
            transition={{ duration: 0.55 }} 
          />
        </div>
        
        {/* 提示卡片 */}
        <div className="mt-6 grid gap-2 md:mt-8 md:gap-3 md:grid-cols-3">
          {lines.slice(0, 3).map((line, index) => (
            <motion.div
              key={line}
              animate={{ opacity: phaseIndex % 3 === index ? 1 : 0.48, y: phaseIndex % 3 === index ? -3 : 0 }}
              className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs text-white/58 md:rounded-2xl md:px-4 md:py-4 md:text-sm"
            >
              {line}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}