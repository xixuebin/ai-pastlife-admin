"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { PricingCards } from './PricingCards';

export function Paywall({ onClose, onUnlock, paidPlan, t }) {
  return (
    <motion.div 
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-5 backdrop-blur" 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
    >
      <motion.div 
        initial={{ scale: 0.96, y: 20 }} 
        animate={{ scale: 1, y: 0 }} 
        exit={{ scale: 0.96, y: 20 }} 
        className="max-h-[92vh] w-full max-w-5xl overflow-auto rounded-[2rem] border border-white/10 bg-[#0c0c22] p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex rounded-full bg-amber-300/15 px-3 py-1 text-xs font-bold text-amber-100">
              {t?.unlockComplete || "解锁完整内容"}
            </div>
            <h2 className="text-3xl font-black">{t?.revealAll || "查看所有前世身份"}</h2>
            <p className="mt-2 text-white/55">{t?.paywallDesc || "解锁后可查看所有结果、高清图片、详细故事"}</p>
          </div>
          <button 
            onClick={onClose} 
            className="rounded-full bg-white/10 p-2 hover:bg-white/15"
          >
            <X size={18} />
          </button>
        </div>
        <PricingCards onUnlock={onUnlock} paidPlan={paidPlan} t={t} />
      </motion.div>
    </motion.div>
  );
}