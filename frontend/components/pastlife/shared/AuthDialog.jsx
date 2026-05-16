"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Button, cn } from './Button';

export function AuthDialog({ onClose, onLogin, onRegister, lang = "zh" }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState(lang === "zh" ? "前世旅人" : "PastLife Traveler");
  const isRegister = mode === "register";
  
  const passwordTip = lang === "zh" 
    ? "密码至少 8 位，并且必须同时包含字母和数字" 
    : "Use at least 8 characters with both letters and numbers.";
  
  return (
    <motion.div 
      className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-5 backdrop-blur" 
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
            <div className="mb-2 inline-flex rounded-full bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-100">
              {isRegister 
                ? (lang === "zh" ? "用户注册" : "Create account") 
                : (lang === "zh" ? "用户登录" : "Sign in")
              }
            </div>
            <h3 className="text-2xl font-black">
              {isRegister 
                ? (lang === "zh" ? "创建账号保存你的前世档案" : "Create an account for your archive") 
                : (lang === "zh" ? "登录后保存你的前世档案" : "Save your PastLife archive")
              }
            </h3>
            <p className="mt-1 text-white/50">
              {lang === "zh" 
                ? "使用邮箱登录，保存你的前世档案、短片和聊天记录。" 
                : "Use email sign-in to keep your archive, clips, and chat history."
              }
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="rounded-full bg-white/10 p-2 hover:bg-white/15"
          >
            <X size={18} />
          </button>
        </div>
        
        <div className="mb-4 grid grid-cols-2 rounded-2xl bg-white/[0.05] p-1 text-sm font-bold">
          <button 
            onClick={() => setMode("login")} 
            className={cn(
              "rounded-xl px-4 py-3 transition", 
              !isRegister ? "bg-violet-500 text-white" : "text-white/55 hover:text-white"
            )}
          >
            {lang === "zh" ? "登录" : "Sign in"}
          </button>
          <button 
            onClick={() => setMode("register")} 
            className={cn(
              "rounded-xl px-4 py-3 transition", 
              isRegister ? "bg-violet-500 text-white" : "text-white/55 hover:text-white"
            )}
          >
            {lang === "zh" ? "注册" : "Register"}
          </button>
        </div>
        
        {isRegister && (
          <input 
            value={nickname} 
            onChange={(e) => setNickname(e.target.value)} 
            className="mb-3 w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 text-white outline-none placeholder:text-white/30" 
            placeholder={lang === "zh" ? "昵称" : "Nickname"} 
          />
        )}
        
        <input 
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
          className="w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 text-white outline-none placeholder:text-white/30" 
          placeholder="email@example.com" 
        />
        
        <input 
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
          type="password" 
          className="mt-3 w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 text-white outline-none placeholder:text-white/30" 
          placeholder={lang === "zh" ? "密码" : "Password"} 
        />
        
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs leading-5 text-white/48">
          {passwordTip}
        </div>
        
        <Button 
          className="mt-5 w-full py-4" 
          onClick={() => isRegister ? onRegister(email, password, nickname) : onLogin(email, password)}
        >
          {isRegister 
            ? (lang === "zh" ? "注册并继续" : "Register and continue") 
            : (lang === "zh" ? "登录并继续" : "Sign in and continue")
          }
        </Button>
      </motion.div>
    </motion.div>
  );
}