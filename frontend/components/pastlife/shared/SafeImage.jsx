"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { Sparkles } from 'lucide-react';
import { cn } from './Button';

export function SafeImage({ 
  src, 
  alt, 
  className = "", 
  fallbackClassName = "", 
  children, 
  width = 800, 
  height = 1200, 
  priority = false 
}) {
  const [failed, setFailed] = useState(false);
  
  if (failed || !src) {
    return (
      <div className={cn(
        "relative grid place-items-center overflow-hidden bg-gradient-to-br from-violet-900/70 via-slate-950 to-rose-900/60", 
        className, 
        fallbackClassName
      )}>
        <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="relative text-center text-white/70">
          <Sparkles size={28} className="mx-auto mb-2 text-pink-200" />
          <div className="text-sm font-bold">{alt || "PastLife AI"}</div>
        </div>
        {children}
      </div>
    );
  }
  
  return (
    <Image
      src={src}
      alt={alt || "PastLife Portrait"}
      width={width}
      height={height}
      className={className}
      onError={() => setFailed(true)}
      loading={priority ? "eager" : "lazy"}
      priority={priority}
      placeholder="blur"
      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBECEhEA8QAAAAAAAAAAAAAAAP/2Q=="
      style={{ objectFit: 'cover' }}
    />
  );
}