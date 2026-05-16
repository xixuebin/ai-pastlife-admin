"use client";

import React, { useRef } from 'react';
import { Upload, Loader, Check, X } from 'lucide-react';
import { Button, cn } from '../shared/Button';

export default function UploadStep({ onSamplePhoto, onChooseFile, uploading, uploadedPhoto, t, lang }) {
  const fileInputRef = useRef(null);
  
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 md:px-6 md:pb-24 md:pt-12">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-black md:text-4xl lg:text-5xl">{t.uploadTitle}</h1>
        <p className="mt-3 text-sm text-white/60 md:mt-4 md:text-base">{t.uploadDesc}</p>
      </div>
      
      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_.75fr] md:mt-10 md:gap-6">
        {/* 上传区域 */}
        <div className="rounded-[1.5rem] border border-dashed border-violet-300/30 bg-white/[0.04] p-6 text-center backdrop-blur md:rounded-[2rem] md:p-10">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-[1.5rem] bg-violet-500/20 text-violet-100 md:h-20 md:w-20 md:rounded-[2rem]">
            <Upload size={24} className="md:hidden" />
            <Upload size={30} className="hidden md:block" />
          </div>
          <h2 className="mt-4 text-xl font-bold md:mt-6 md:text-2xl">{t.drag}</h2>
          <p className="mt-2 text-xs text-white/50 md:text-sm">{t.uploadRules}</p>
          
          <div className="mt-6 flex flex-col gap-3 md:mt-8 md:flex-row md:justify-center">
            <Button 
              onClick={onSamplePhoto} 
              disabled={uploading} 
              className="w-full md:w-auto"
            >
              {uploading ? (
                <>
                  <Loader size={18} className="animate-spin" /> 上传中
                </>
              ) : t.samplePhoto}
            </Button>
            <Button 
              variant="ghost" 
              onClick={() => fileInputRef.current?.click()} 
              disabled={uploading} 
              className="w-full md:w-auto"
            >
              {t.chooseFile}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => onChooseFile?.(event.target.files?.[0])}
            />
          </div>
        </div>
        
        {/* 上传指南 */}
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-4 backdrop-blur md:rounded-[2rem] md:p-6">
          <h3 className="text-sm font-bold md:text-base">{t.photoGuide}</h3>
          <div className="mt-4 space-y-2 text-xs text-white/60 md:mt-5 md:space-y-3 md:text-sm">
            {t.guideItems.map((text, i) => (
              <div 
                key={text} 
                className="flex items-center gap-3 rounded-[1rem] bg-white/[0.04] p-3 md:rounded-2xl"
              >
                <div className={cn(
                  "grid h-6 w-6 place-items-center rounded-full", 
                  i === 3 ? "bg-red-500/20 text-red-200" : "bg-emerald-500/20 text-emerald-200"
                )}>
                  {i === 3 ? (
                    <>
                      <X size={14} className="md:hidden" />
                      <X size={15} className="hidden md:block" />
                    </>
                  ) : (
                    <>
                      <Check size={14} className="md:hidden" />
                      <Check size={15} className="hidden md:block" />
                    </>
                  )}
                </div>
                {text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}