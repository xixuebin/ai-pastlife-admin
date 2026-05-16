"use client";

import React from 'react';

export function ActionCard({ icon: Icon, title, text, onClick }) {
  return (
    <button 
      onClick={onClick} 
      className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5 text-left transition hover:-translate-y-1 hover:bg-white/[0.08]"
    >
      <Icon className="mb-4 text-violet-200" />
      <div className="font-bold">{title}</div>
      <div className="text-sm text-white/45">{text}</div>
    </button>
  );
}