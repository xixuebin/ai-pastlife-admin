"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

export default function Questions({ setPage, onGenerate, t, questions }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  
  const q = questions[step];
  const progress = ((step + 1) / questions.length) * 100;
  
  function choose(option) {
    const nextAnswers = [
      ...answers,
      { question_key: q.key || `q_${step + 1}`, answer_key: option },
    ];
    setAnswers(nextAnswers);
    
    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      onGenerate(nextAnswers);
    }
  }
  
  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 md:px-6 md:pb-24 md:pt-12">
      {/* 进度条 */}
      <div className="mb-8 md:mb-10">
        <div className="mb-3 flex justify-between text-xs text-white/50 md:text-sm">
          <span>{t.question} {step + 1} / 7</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10 md:h-2">
          <motion.div 
            className="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400" 
            animate={{ width: `${progress}%` }} 
          />
        </div>
      </div>
      
      {/* 问题卡片 */}
      <AnimatePresence mode="wait">
        <motion.div 
          key={step} 
          initial={{ opacity: 0, y: 18 }} 
          animate={{ opacity: 1, y: 0 }} 
          exit={{ opacity: 0, y: -18 }} 
          transition={{ duration: 0.25 }}
        >
          <h1 className="text-center text-3xl font-black md:text-4xl lg:text-5xl">{q.title}</h1>
          <div className="mt-8 grid gap-3 md:mt-10 md:gap-4 md:grid-cols-2">
            {q.options.map((o) => (
              <button 
                key={o} 
                onClick={() => choose(o)} 
                className="group rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5 text-left backdrop-blur transition hover:-translate-y-1 hover:border-violet-300/40 hover:bg-violet-400/10 md:rounded-[2rem] md:p-7"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold md:text-xl">{o}</span>
                  <ChevronRight 
                    size={18} 
                    className="text-white/30 transition group-hover:translate-x-1 group-hover:text-violet-200 md:hidden" 
                  />
                  <ChevronRight 
                    className="text-white/30 transition group-hover:translate-x-1 group-hover:text-violet-200 hidden md:block" 
                  />
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}