"use client";

import React from 'react';
import { Check, Crown } from 'lucide-react';
import { Button, cn } from '../shared/Button';

export default function Pricing({
  paidPlan,
  startCheckout,
  t,
  lang
}) {
  const plans = t?.plans || [];
  
  const L = lang === "zh"
    ? {
        title: "选择解锁方式",
        subtitle: "门票负责即时解锁，会员负责复购和长期留存",
        singleDesc: "解锁当前 1 次完整结果",
        packDesc: "适合亲友一起玩，折合 $6.66 / 次",
        premiumDesc: "每月 2 次生成 + 7 折购票 + 专属风格",
        best: "最划算",
        benefits: ["5 张高清肖像", "5 段完整故事", "Soul Cinema", "AI 前世对话"],
      }
    : {
        title: "Choose your unlock method",
        subtitle: "Tickets unlock instantly. Membership drives repeat usage",
        singleDesc: "Unlock the current complete result",
        packDesc: "Best for friends, average $6.66 each",
        premiumDesc: "2 generations monthly + ticket discount + exclusive styles",
        best: "Best deal",
        benefits: ["5 HD portraits", "5 complete stories", "Soul Cinema", "AI past-life chat"],
      };

  const cards = [
    { plan: plans[0], desc: L.singleDesc, hot: false },
    { plan: plans[2], desc: L.packDesc, hot: false },
    { plan: plans[1], desc: L.premiumDesc, hot: true },
  ];

  return (
    <div className="mx-auto max-w-7xl px-6 pb-24 pt-10">
      <section className="mx-auto max-w-6xl text-center">
        <h1 className="text-5xl font-black leading-tight tracking-tight md:text-6xl">{L.title}</h1>
        <p className="mx-auto mt-5 max-w-4xl text-lg leading-8 text-white/55">{L.subtitle}</p>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-4">
        {L.benefits.map((item) => (
          <div key={item} className="flex items-center gap-4 rounded-[1.6rem] border border-white/10 bg-white/[0.055] px-6 py-5 text-lg shadow-inner shadow-white/5 backdrop-blur-xl">
            <Check size={20} className="shrink-0 text-violet-300" />
            <span className="font-medium text-white/88">{item}</span>
          </div>
        ))}
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-3">
        {cards.map(({ plan, desc, hot }) => {
          const isPaid = paidPlan?.title === plan?.title;
          return (
            <button
              key={plan?.title}
              onClick={() => startCheckout?.(plan)}
              disabled={isPaid}
              className={cn(
                "relative min-h-[235px] rounded-[2rem] border p-8 text-left transition duration-300 hover:-translate-y-1",
                hot
                  ? "border-rose-400 bg-gradient-to-br from-violet-900/75 via-fuchsia-900/40 to-rose-900/55 shadow-[0_0_70px_rgba(244,63,94,.18)]"
                  : "border-white/10 bg-white/[0.045] hover:bg-white/[0.07]",
                isPaid ? "border-emerald-300/60 bg-emerald-300/10" : ""
              )}
            >
              {hot && <div className="absolute -top-4 right-8 rounded-full bg-rose-500 px-5 py-2 text-sm font-black text-white shadow-lg shadow-rose-500/30">{L.best}</div>}
              <h3 className="text-3xl font-black">{plan?.title}</h3>
              <p className="mt-4 text-lg leading-7 text-white/52">{desc}</p>
              <div className="mt-8 text-5xl font-black tracking-tight">{plan?.price}</div>
              {isPaid && <div className="absolute bottom-8 right-8 rounded-full bg-emerald-300 px-4 py-2 text-sm font-bold text-slate-950">{t?.currentPlan || "当前套餐"}</div>}
            </button>
          );
        })}
      </section>

      <section className="mt-8 flex flex-col gap-5 rounded-[2rem] border border-white/10 bg-white/[0.055] p-8 shadow-inner shadow-white/5 backdrop-blur-xl md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          <Crown size={36} className="text-rose-400" />
          <div>
            <div className="text-xl font-bold">{t?.premiumTitle || "Premium会员"}</div>
            <div className="mt-2 text-sm text-white/50">{t?.premiumDesc || "每月2次生成 + 专属风格"}</div>
          </div>
        </div>
        <Button onClick={() => startCheckout?.(plans[1])}>
          {t?.upgradeNow || "立即升级"}
        </Button>
      </section>
    </div>
  );
}