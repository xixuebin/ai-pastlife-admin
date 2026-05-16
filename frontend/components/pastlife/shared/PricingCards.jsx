"use client";

import React from 'react';
import { Check } from 'lucide-react';
import { Button, cn } from './Button';

export function PricingCards({ onUnlock, paidPlan, t }) {
  const plans = t?.plans || [];
  
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {plans.map((p) => {
        const isPaid = paidPlan?.title === p.title;
        return (
          <div 
            key={p.title} 
            className={cn(
              "relative rounded-[2rem] border p-5",
              p.hot ? "border-amber-300/50 bg-amber-300/10 shadow-[0_0_60px_rgba(251,191,36,.12)]" : "border-white/10 bg-white/[0.04]",
              isPaid ? "border-emerald-300/60 bg-emerald-300/10" : ""
            )}
          >
            <div className="mb-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/80">
              {isPaid ? (t?.paidBadge || "Activated") : p.badge}
            </div>
            <h3 className="text-xl font-black">{p.title}</h3>
            <div className="mt-3 text-3xl font-black">{p.price}</div>
            <p className="mt-1 text-sm text-white/50">{p.desc}</p>
            <div className="mt-5 space-y-2">
              {p.features.map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm text-white/65">
                  <Check size={15} className="text-emerald-300" /> 
                  {f}
                </div>
              ))}
            </div>
            <Button 
              variant={isPaid ? "success" : p.hot ? "gold" : "primary"} 
              className="mt-6 w-full" 
              onClick={() => onUnlock?.(p)} 
              disabled={isPaid}
            >
              {isPaid ? (t?.currentPlan || "Current plan") : t?.choose || "选择"}
            </Button>
          </div>
        );
      })}
    </div>
  );
}