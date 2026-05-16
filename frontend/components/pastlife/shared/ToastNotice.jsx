"use client";

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';

export function ToastNotice({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 2200);
    return () => clearTimeout(timer);
  }, [toast, onClose]);
  
  if (!toast) return null;
  
  return (
    <motion.div
      className="fixed right-6 top-24 z-[90] max-w-sm rounded-2xl border border-white/10 bg-slate-950/90 px-5 py-4 text-sm text-white shadow-2xl backdrop-blur"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
    >
      {toast}
    </motion.div>
  );
}