"use client";

import React from 'react';
import { SafeImage } from './SafeImage';
import { cn } from './Button';

export function HeroImageCard({ card, className = "" }) {
  return (
    <button className={cn(
      "group relative overflow-hidden rounded-[1.65rem] bg-white/[0.04] shadow-2xl shadow-black/30 ring-1 ring-white/10 transition duration-500 hover:-translate-y-1 hover:ring-pink-300/40", 
      className
    )}>
      <SafeImage 
        src={card.image} 
        alt={card.name} 
        className="h-full w-full object-cover transition duration-700 group-hover:scale-105" 
        priority={true} 
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-6 text-left">
        <div className="text-2xl font-black text-white drop-shadow">{card.name}</div>
        <div className="mt-1 text-sm text-white/70">{card.era}</div>
      </div>
    </button>
  );
}