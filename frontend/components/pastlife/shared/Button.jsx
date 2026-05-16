"use client";

export function cn(...items) {
  return items.filter(Boolean).join(" ");
}

export function Button({ children, variant = "primary", className = "", ...props }) {
  const base = "inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50";
  const styles = {
    primary: "bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-[0_0_30px_rgba(139,92,246,.35)] hover:scale-[1.02]",
    ghost: "border border-white/10 bg-white/5 text-white hover:bg-white/10",
    dark: "bg-slate-950/70 text-white border border-white/10 hover:bg-slate-900",
    gold: "bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 shadow-[0_0_30px_rgba(251,191,36,.24)] hover:scale-[1.02]",
    success: "bg-gradient-to-r from-emerald-300 to-teal-300 text-slate-950 shadow-[0_0_30px_rgba(16,185,129,.24)] hover:scale-[1.02]",
  };
  return (
    <button className={cn(base, styles[variant], className)} {...props}>
      {children}
    </button>
  );
}