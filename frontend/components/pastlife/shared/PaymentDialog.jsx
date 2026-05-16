"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, CreditCard, Check, Loader } from 'lucide-react';
import { Button } from './Button';

export function PaymentDialog({ plan, onClose, onSuccess, t }) {
  const [status, setStatus] = useState("confirm");
  
  function pay() {
    setStatus("paying");
    setTimeout(() => {
      setStatus("success");
      setTimeout(() => onSuccess(plan), 800);
    }, 1200);
  }
  
  if (!plan) return null;
  
  return (
    <motion.div 
      className="fixed inset-0 z-[60] grid place-items-center bg-black/75 p-5 backdrop-blur" 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
    >
      <motion.div 
        initial={{ scale: 0.96, y: 20 }} 
        animate={{ scale: 1, y: 0 }} 
        exit={{ scale: 0.96, y: 20 }} 
        className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#0c0c22] p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <div className="mb-2 inline-flex rounded-full bg-pink-500/15 px-3 py-1 text-xs font-bold text-pink-100">
              {t?.checkout || "Checkout"}
            </div>
            <h3 className="text-2xl font-black">{plan.title}</h3>
            <p className="mt-1 text-white/50">{plan.desc}</p>
          </div>
          <button 
            onClick={onClose} 
            disabled={status === "paying"} 
            className="rounded-full bg-white/10 p-2 hover:bg-white/15"
          >
            <X size={18} />
          </button>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-5">
          <div className="flex items-center justify-between text-sm text-white/55">
            <span>{t?.orderAmount || "Order amount"}</span>
            <span className="text-2xl font-black text-white">{plan.price}</span>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-slate-950/50 p-4 text-sm text-white/60">
            <CreditCard size={18} /> 
            {t?.checkoutNote || "Secure checkout confirmation"}
          </div>
        </div>

        {status === "success" ? (
          <div className="mt-5 rounded-3xl bg-emerald-400/10 p-5 text-center text-emerald-100">
            <Check size={34} className="mx-auto mb-2" />
            <div className="font-black">{t?.paymentSuccess || "Payment successful"}</div>
          </div>
        ) : (
          <Button 
            onClick={pay} 
            disabled={status === "paying"} 
            className="mt-5 w-full py-4" 
            variant="gold"
          >
            {status === "paying" ? (
              <>
                <Loader size={18} className="animate-spin" /> 
                {t?.processing || "Processing..."}
              </>
            ) : (
              <>
                <CreditCard size={18} /> 
                {t?.payNow || "Pay now"}
              </>
            )}
          </Button>
        )}
      </motion.div>
    </motion.div>
  );
}