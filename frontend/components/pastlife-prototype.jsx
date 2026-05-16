"use client";

import React, { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import {
  buyGenerationCredits,
  capturePayPalOrder,
  checkSavedPortraits,
  createCinemaVideoTask,
  createGenerationTask,
  createPayPalOrder,
  fetchArchive,
  fetchCinemaVideoTask,
  fetchCinemaVideoTasksByGeneration,
  fetchChatMessages,
  fetchChatSessions,
  fetchGenerationTask,
  fetchMembershipOverview,
  fetchPayPalConfig,
  loginByEmail,
  logoutAccount,
  registerByEmail,
  savePortraitArchive,
  sendGuestChatMessage,
  sendChatMessage,
  unlockGenerationTask,
  updateMembershipStyles,
  uploadPhoto,
} from "../lib/pastlife-api";
import { portraitImages, roleText } from "../lib/role-catalog";

// 打字效果组件 - 用于 AI 回复的逐字显示
function TypewriterText({ text, speed = 30, onComplete }) {
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(true);
  const indexRef = useRef(0);

  useEffect(() => {
    if (!text) {
      setDisplayedText("");
      setIsTyping(false);
      return;
    }
    
    setDisplayedText("");
    indexRef.current = 0;
    setIsTyping(true);

    const timer = setInterval(() => {
      if (indexRef.current < text.length) {
        setDisplayedText(text.slice(0, indexRef.current + 1));
        indexRef.current += 1;
      } else {
        setIsTyping(false);
        clearInterval(timer);
        onComplete?.();
      }
    }, speed);

    return () => clearInterval(timer);
  }, [text, speed]);

  return (
    <span>
      {displayedText}
      {isTyping && <span className="animate-pulse">▊</span>}
    </span>
  );
}

// 消息状态组件 - 显示发送状态
function MessageStatus({ status }) {
  if (status === "sending") {
    return <span className="text-xs text-white/50 animate-pulse">发送中...</span>;
  }
  if (status === "sent") {
    return <span className="text-xs text-white/50">已发送 ✓</span>;
  }
  if (status === "error") {
    return <span className="text-xs text-red-400">发送失败</span>;
  }
  return null;
}

// AI 思考动画组件
function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-2 text-white/50">
      <span className="animate-bounce delay-0">●</span>
      <span className="animate-bounce delay-150">●</span>
      <span className="animate-bounce delay-300">●</span>
      <span className="ml-2">正在思考...</span>
    </div>
  );
}

// 时间间隔标记组件 - 显示对话中断时间
function TimeSeparator({ timestamp }) {
  const formatDate = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      // 今天
      return d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    } else if (diffDays === 1) {
      // 昨天
      return `昨天 ${d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}`;
    } else if (diffDays < 7) {
      // 一周内
      const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
      return `${weekdays[d.getDay()]} ${d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}`;
    } else {
      // 更早
      return d.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
    }
  };

  return (
    <div className="flex items-center justify-center my-4">
      <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.05] text-white/40 text-xs">
        <Clock3 size={14} />
        <span>{formatDate(timestamp)}</span>
      </div>
    </div>
  );
}

// 计算消息是否需要显示时间分隔（间隔5分钟以上）
function shouldShowTimeSeparator(currentMsg, prevMsg) {
  if (!prevMsg || !currentMsg) return false;
  
  // 消息格式可能是 [role, text] 或带时间戳的对象
  const currentTime = currentMsg.timestamp || currentMsg.created_at;
  const prevTime = prevMsg.timestamp || prevMsg.created_at;
  
  if (!currentTime || !prevTime) return false;
  
  const diffMs = new Date(currentTime) - new Date(prevTime);
  const diffMinutes = diffMs / (1000 * 60);
  
  return diffMinutes >= 5;
}

// 该文件迁移自用户提供的原型源码，尽量保持原始结构、视觉样式和交互状态，避免二次改写造成设计偏差。
const Icon = ({ children, size = 20, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {children}
  </svg>
);
const Sparkles = (p) => <Icon {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 14l.9 2.6L22 18l-2.1.7L19 21l-.9-2.3L16 18l2.1-1.4L19 14z"/></Icon>;
const Upload = (p) => <Icon {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></Icon>;
const Lock = (p) => <Icon {...p}><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></Icon>;
const Crown = (p) => <Icon {...p}><path d="M3 8l4 3 5-7 5 7 4-3-2 11H5L3 8z"/><path d="M5 19h14"/></Icon>;
const MessageCircle = (p) => <Icon {...p}><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-4-.9L3 21l1.6-4.4A8.5 8.5 0 1 1 21 11.5z"/></Icon>;
const Clock3 = (p) => <Icon {...p}><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></Icon>;
const ImageIcon = (p) => <Icon {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></Icon>;
const Film = (p) => <Icon {...p}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M16 4v16M3 9h18M3 15h18"/></Icon>;
const Download = (p) => <Icon {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></Icon>;
const Share2 = (p) => <Icon {...p}><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></Icon>;
const Wand2 = (p) => <Icon {...p}><path d="M15 4l5 5"/><path d="M14 5l5 5L7 22l-5-5L14 5z"/><path d="M9 2l1 2M3 7l2 1M16 14l2 1"/></Icon>;
const ChevronRight = (p) => <Icon {...p}><path d="M9 18l6-6-6-6"/></Icon>;
const Check = (p) => <Icon {...p}><path d="M20 6L9 17l-5-5"/></Icon>;
const X = (p) => <Icon {...p}><path d="M18 6L6 18M6 6l12 12"/></Icon>;
const Archive = (p) => <Icon {...p}><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></Icon>;
const Star = (p) => <Icon {...p}><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1L12 2z"/></Icon>;
const Send = (p) => <Icon {...p}><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></Icon>;
const Play = (p) => <Icon {...p}><path d="M8 5v14l11-7-11-7z"/></Icon>;
const ShieldCheck = (p) => <Icon {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-5"/></Icon>;
const CreditCard = (p) => <Icon {...p}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/></Icon>;
const TikTokIcon = (p) => <Icon {...p}><path d="M14 3v11.5a4.5 4.5 0 1 1-4.5-4.5"/><path d="M14 3c.8 3.1 2.8 5 6 5"/></Icon>;
const InstagramIcon = (p) => <Icon {...p}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></Icon>;
const XSocialIcon = (p) => <Icon {...p}><path d="M4 4l16 16"/><path d="M20 4L4 20"/></Icon>;
const RedditIcon = (p) => <Icon {...p}><circle cx="12" cy="13" r="7"/><path d="M9 13h.01M15 13h.01M9.5 16c1.7 1 3.3 1 5 0"/><path d="M13.5 6.2l1-3.2 4 1"/><circle cx="20" cy="10" r="2"/><circle cx="4" cy="10" r="2"/></Icon>;
const DiscordIcon = (p) => <Icon {...p}><path d="M7 8c3.4-1.4 6.6-1.4 10 0"/><path d="M6 17c1.5 1 3 1.5 4.5 1.7l.8-1.5"/><path d="M18 17c-1.5 1-3 1.5-4.5 1.7l-.8-1.5"/><path d="M6.5 7.5C5.2 10 4.7 12.7 5 16c2.2 1.8 4.5 2.7 7 2.7s4.8-.9 7-2.7c.3-3.3-.2-6-1.5-8.5"/><path d="M9.5 13h.01M14.5 13h.01"/></Icon>;
const Loader = (p) => <Icon {...p}><path d="M21 12a9 9 0 1 1-6.2-8.6"/></Icon>;

const copy = {
  en: {
    subtitle: "Cinematic identity generator",
    navHome: "Product",
    navArchive: "My Archive",
    navChat: "Chat",
    navPricing: "Membership",
    navStories: "Stories",
    navPrice: "Pricing",
    start: "Start",
    badge: "AI entertainment only · privacy friendly",
    heroPrefix: "Reveal your",
    heroHighlight: "cinematic past life",
    heroDesc: "Upload one photo, answer seven instinctive questions, and generate cinematic past-life portraits, stories, Soul Cinema movies, and AI character conversations.",
    startJourney: "Start My Journey",
    viewPricing: "View Pricing",
    portraits: "portraits",
    soulCinema: "Soul Cinema",
    roleChat: "role chat",
    generatedTitle: "Generated experiences",
    generatedDesc: "Free preview creates desire. Unlock reveals the complete cinematic set.",
    tryNow: "Try it now",
    featurePortraits: "Portraits",
    featurePortraitsDesc: "5 high-quality identity portraits",
    featureStories: "Stories",
    featureStoriesDesc: "Five emotional cinematic stories",
    featureSoul: "Soul Cinema",
    featureSoulDesc: "A 30-second shareable movie",
    featureChat: "AI Chat",
    featureChatDesc: "Continue the story through dialogue",
    preview: "Preview",
    uploadTitle: "Upload your photo",
    uploadDesc: "Use a clear single-person portrait. Your original photo can be automatically deleted after generation.",
    drag: "Drag your image here",
    uploadRules: "JPG, PNG, WEBP · max 10MB",
    samplePhoto: "Use default photo",
    chooseFile: "Choose file",
    photoGuide: "Photo guide",
    guideItems: ["Single clear face", "No sunglasses or mask", "Good lighting", "No group photos"],
    question: "Question",
    generatingTitle: "Awakening your past life",
    generatingLines: ["Analyzing your soul outline...", "Matching historical identity...", "Generating cinematic portraits...", "Writing your past-life story...", "Preparing free preview..."],
    freeReady: "Your free preview is ready",
    youWere: "You were",
    storyPreview: "Your story preview",
    hdLocked: "HD portrait locked",
    soulLocked: "Soul Cinema locked",
    chatLocked: "AI Chat locked",
    upgradeReveal: "Upgrade to reveal",
    unlockFull: "Unlock Full Past Life",
    unlockComplete: "Unlock complete result",
    revealAll: "Reveal all portraits, videos and AI chat history",
    paywallDesc: "Free preview shows the feeling. Upgrade unlocks the full cinematic identity.",
    choose: "Choose",
    unlocked: "Unlocked",
    download: "Download",
    hdImages: "HD images",
    share: "Share",
    socialCard: "Social card",
    continueStory: "Continue story",
    allPortraits: "All portraits",
    saveArchive: "Save to archive",
    archiveSaved: "Saved to archive",
    moviePreview: "30-second cinematic movie preview",
    chatHistory: "AI Chat History",
    chatHistoryDesc: "Your conversations become a long-term relationship asset.",
    upgradeHistory: "Upgrade for full history",
    filterAll: "Filter: All roles",
    guestChatEmpty: "Start a journey to unlock your own character chats.",
    archiveChatEmptyTitle: "No chat characters yet",
    archiveChatEmptyDesc: "Save a past-life portrait to My Archive before starting a character chat.",
    goGenerate: "Generate now",
    roleMemory: "Role memory enabled · Portrait archive",
    askPlaceholder: "Ask your past life...",
    archiveTitle: "My Past Lives",
    archiveDesc: "Only your generated content appears here. No pricing blocks.",
    newGeneration: "New generation",
    created: "Created",
    today: "today",
    view: "View",
    premiumEngine: "Premium engine",
    membershipTitle: "Free creates desire. Premium reveals everything.",
    membershipDesc: "1 complete generation includes 5 portraits and 5 portrait archive slots. Membership drives repeat visits with clear credits, chat history and exclusive styles.",
    freeVsPremium: "Free vs Premium",
    planRows: [["Complete generation", "Preview only", "5 portraits + 5 archive slots"], ["HD portraits", "Locked", "Included"], ["Soul Cinema", "Locked", "Included"], ["AI chat history", "Recent 1 only", "Full cloud history"], ["Monthly allowance", "0", "2 complete generations = 10 portraits"]],
    plans: [
      { title: "Single Pass", price: "$7.99", desc: "1 complete generation · 5 portraits", badge: "Fast unlock", features: ["5 portrait generation credits", "5 portrait archive slots", "5 stories + Soul Cinema", "50 AI chat messages"] },
      { title: "Premium", price: "$4.99/mo", desc: "2 complete generations monthly", badge: "Most Popular", features: ["10 portrait generation credits monthly", "10 portrait archive slots monthly", "Full chat history", "100 AI chat messages"], hot: true },
      { title: "3-Pack", price: "$19.99", desc: "3 complete generations · 15 portraits", badge: "For friends", features: ["15 portrait generation credits", "15 portrait archive slots", "Shareable HD results", "150 AI chat messages"] },
    ],
    messages: ["You returned earlier than I expected, traveler.", "Why do I feel connected to this identity?", "Because the vow you made was not about one life. It was about the kind of person you become when everything is uncertain."],
    messageUnit: "messages",
    paidBadge: "Activated",
    currentPlan: "Current plan",
    checkout: "Checkout",
    orderAmount: "Order amount",
    checkoutNote: "Secure checkout confirmation",
    paymentSuccess: "Payment successful",
    processing: "Processing...",
    payNow: "Pay now",
    ticketNow: "Unlocks current result instantly",
    packDesc: "Play with friends, average $6.66 each",
    premiumDescShort: "2 complete generations monthly + 10 archive slots + exclusive styles",
    bestDeal: "Best deal",
    safePay: "Secure payment · cancel anytime",
    continue: "Continue",
    benefits: ["5 HD portraits", "5 complete stories", "Soul Cinema", "AI past-life chat"],
  },
  zh: {
    subtitle: "电影级前世身份生成器",
    navHome: "产品",
    navArchive: "我的档案",
    navChat: "聊天",
    navPricing: "会员中心",
    navStories: "历史故事",
    navPrice: "价格",
    start: "开始",
    badge: "AI 前世娱乐内容生成器",
    heroPrefix: "生成你的",
    heroHighlight: "前世人生",
    heroDesc: "上传一张照片，回答 7 道直觉问题，生成电影感前世肖像、故事、Soul Cinema 微电影与 AI 前世角色对话。",
    startJourney: "开始生成我的前世",
    viewPricing: "查看价格",
    portraits: "张肖像",
    soulCinema: "前世微电影",
    roleChat: "角色对话",
    generatedTitle: "完整生成体验",
    generatedDesc: "免费预览制造好奇，付费解锁完整的电影级前世内容。",
    tryNow: "立即体验",
    featurePortraits: "前世肖像",
    featurePortraitsDesc: "5 张高质感身份肖像",
    featureStories: "前世故事",
    featureStoriesDesc: "5 段情绪化电影故事",
    featureSoul: "前世微电影",
    featureSoulDesc: "30 秒可分享电影短片",
    featureChat: "AI 对话",
    featureChatDesc: "与前世角色继续聊天",
    preview: "预览",
    uploadTitle: "上传你的照片",
    uploadDesc: "请使用清晰的单人正脸照片。原始照片可在生成后自动删除。",
    drag: "拖拽图片到这里",
    uploadRules: "JPG、PNG、WEBP · 最大 10MB",
    samplePhoto: "使用默认照片",
    chooseFile: "选择文件",
    photoGuide: "照片指南",
    guideItems: ["单人清晰正脸", "不要戴墨镜或口罩", "光线充足", "不要上传合照"],
    question: "问题",
    generatingTitle: "正在唤醒你的前世身份",
    generatingLines: ["正在分析你的灵魂轮廓...", "正在匹配历史身份...", "正在生成电影级肖像...", "正在书写你的前世故事...", "正在准备免费预览..."],
    freeReady: "你的免费预览已生成",
    youWere: "你的前世是",
    storyPreview: "前世故事预览",
    hdLocked: "高清肖像已锁定",
    soulLocked: "前世微电影已锁定",
    chatLocked: "AI 对话已锁定",
    upgradeReveal: "升级后解锁",
    unlockFull: "解锁完整前世人生",
    unlockComplete: "解锁完整结果",
    revealAll: "解锁全部肖像、视频与 AI 聊天历史",
    paywallDesc: "免费预览让你看到感觉，升级后获得完整的电影级前世身份。",
    choose: "选择",
    unlocked: "已解锁",
    download: "下载",
    hdImages: "高清图片",
    share: "分享",
    socialCard: "社交卡片",
    continueStory: "继续故事",
    allPortraits: "全部肖像",
    saveArchive: "保存到档案",
    archiveSaved: "已保存到档案",
    moviePreview: "30 秒电影短片预览",
    chatHistory: "AI 聊天历史",
    chatHistoryDesc: "你的对话会沉淀为长期可回访的关系资产。",
    upgradeHistory: "升级查看完整历史",
    filterAll: "筛选：全部角色",
    guestChatEmpty: "开始生成后即可解锁你的专属角色聊天。",
    archiveChatEmptyTitle: "暂无可聊天角色",
    archiveChatEmptyDesc: "将前世肖像保存到我的档案后，这里才会出现可聊天角色。",
    goGenerate: "去生成",
    roleMemory: "角色记忆已开启 · 云端存档",
    askPlaceholder: "向你的前世角色提问...",
    archiveTitle: "我的前世档案",
    archiveDesc: "这里只展示你生成过的内容，不展示任何会员套餐模块。",
    newGeneration: "重新生成",
    created: "创建于",
    today: "今天",
    view: "查看",
    premiumEngine: "会员复购引擎",
    membershipTitle: "免费制造好奇，会员解锁完整体验。",
    membershipDesc: "1 次完整生成包含 5 张肖像和 5 个肖像档案额度，用清晰额度、聊天历史和专属风格驱动复访。",
    freeVsPremium: "免费版 vs 会员版",
    planRows: [["完整生成", "仅预览", "5 张肖像 + 5 个档案位"], ["高清肖像", "已锁定", "已包含"], ["前世微电影", "已锁定", "已包含"], ["AI 聊天历史", "仅最近 1 条", "完整云端历史"], ["每月额度", "0", "2 次完整生成 = 10 张肖像"]],
    plans: [
      { title: "单次生成券", price: "$7.99", desc: "1 次完整生成 · 5 张肖像", badge: "快速解锁", features: ["5 个肖像生成额度", "5 个肖像档案额度", "5 段故事 + 前世微电影", "50 次 AI 对话"] },
      { title: "轻会员", price: "$4.99/月", desc: "每月 2 次完整生成", badge: "推荐", features: ["每月 10 个肖像生成额度", "每月 10 个肖像档案额度", "完整聊天历史", "100 次 AI 对话"], hot: true },
      { title: "3 次套餐", price: "$19.99", desc: "3 次完整生成 · 15 张肖像", badge: "适合好友", features: ["15 个肖像生成额度", "15 个肖像档案额度", "可分享高清结果", "150 次 AI 对话"] },
    ],
    messages: ["你比我预想中更早回来了，旅人。", "为什么我会和这个身份产生连接？", "因为你立下的誓言并不只属于一生。它关乎你在不确定中依然会成为什么样的人。"],
    messageUnit: "条消息",
    paidBadge: "已开通",
    currentPlan: "当前方案",
    checkout: "支付确认",
    orderAmount: "订单金额",
    checkoutNote: "安全支付确认",
    paymentSuccess: "支付成功",
    processing: "处理中...",
    payNow: "立即支付",
    ticketNow: "解锁当前 1 次完整结果",
    packDesc: "适合亲友一起玩，折合 $6.66 / 次",
    premiumDescShort: "每月 2 次完整生成 + 10 个档案位 + 专属风格",
    bestDeal: "最划算",
    safePay: "安全支付 · 可随时取消",
    continue: "继续",
    benefits: ["5 张高清肖像", "5 段完整故事", "Soul Cinema", "AI 前世对话"],
  },
};

function getPortraits(lang) {
  return Object.keys(roleText).map((id) => ({ id, image: portraitImages[id], ...roleText[id][lang] }));
}

// 首页固定使用 5 张默认 webp 肖像，避免首页展示生成后的角色池素材。
function getHomePortraits(lang) {
  const defaultImages = {
    roman_knight: "/assets/default-portraits/roman-knight.webp",
    qin_general: "/assets/default-portraits/qin-general.webp",
    song_scholar: "/assets/default-portraits/song-scholar.webp",
    japanese_geisha: "/assets/default-portraits/japanese-geisha.webp",
    tang_beauty: "/assets/default-portraits/tang-beauty.webp",
  };
  return Object.keys(defaultImages).map((id) => ({ id, image: defaultImages[id], ...roleText[id][lang] }));
}

// 将后端生成任务中的肖像结构转换成页面通用展示结构。
function normalizeTaskPortraits(task, fallbackPortraits) {
  const rawPortraits = task?.result?.portraits?.length ? task.result.portraits : task?.preview?.portraits || [];
  if (!rawPortraits.length) return fallbackPortraits.slice(0, 5);
  return rawPortraits.slice(0, 5).map((portrait, index) => {
    const fallback = fallbackPortraits[index] || fallbackPortraits[0];
    return {
      id: portrait.id || fallback.id || `portrait_${index}`,
      name: portrait.name || (index === 0 ? task?.preview?.identity_name : fallback.name),
      era: portrait.era || fallback.era,
      tags: portrait.tags?.length ? portrait.tags : fallback.tags,
      story: portrait.story || (index === 0 ? task?.preview?.summary : fallback.story),
      image: portrait.hd_url || portrait.preview_url || fallback.image,
    };
  });
}

// 根据当前肖像身份生成默认电影分镜，用户可在提交视频前继续编辑。
function buildDefaultStoryboardPrompt(item, lang = "zh") {
  const tags = item?.tags?.length ? item.tags.join(lang === "zh" ? "、" : ", ") : "";
  if (lang === "zh") {
    return [
      `请为「${item?.name || "当前肖像"}」生成 15-30 秒竖屏电影短片。`,
      `时代与场景：${item?.era || "符合人物身份的历史场景"}。`,
      tags ? `情绪标签：${tags}。` : "",
      `故事核心：${item?.story || "让人物从静态肖像中苏醒，呈现前世记忆片段。"}。`,
      "要求保持脸部身份稳定，使用电影级复古光影、缓慢推进、轻微环绕视差和匹配时代的 BGM。",
    ].filter(Boolean).join("\n");
  }
  return [
    `Create a 15-30 second vertical cinematic short for ${item?.name || "the current portrait"}.`,
    `Era and setting: ${item?.era || "a period-accurate historical scene"}.`,
    tags ? `Mood tags: ${tags}.` : "",
    `Story core: ${item?.story || "The portrait awakens into a past-life memory."}`,
    "Keep the face identity stable, use vintage cinematic lighting, slow push-in, subtle orbit parallax and era-matched BGM.",
  ].filter(Boolean).join("\n");
}

// 将可编辑分镜提示词拆成模型更容易理解的镜头段落。
function buildStoryboardScenesFromPrompt(prompt, lang = "zh") {
  const lines = String(prompt || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length >= 3) return lines.slice(0, 6);
  return lang === "zh"
    ? [
        "开场建立符合人物时代的历史场景与光影氛围。",
        "镜头缓慢推进到肖像，人物产生轻微呼吸与眼神变化。",
        "中段加入服饰、器物、风、尘埃或光影流动，呈现前世记忆。",
        "最终镜头停留在人物眼神或关键道具上，由 BGM 低频收束。",
      ]
    : [
        "Open with a period-accurate historical setting and cinematic lighting.",
        "Slowly push into the portrait as subtle breathing and eye movement appear.",
        "Add costume details, objects, wind, dust or light movement to reveal memory.",
        "End on the eyes or a symbolic object as the cinematic score fades.",
      ];
}

// 使用浏览器原生语音合成播放旁白，保证按钮不是纯 UI 动画。
function playNarration(text, lang = "zh", onDone = () => {}) {
  if (typeof window === "undefined" || !window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new window.SpeechSynthesisUtterance(text);
  utterance.lang = lang === "zh" ? "zh-CN" : "en-US";
  utterance.rate = lang === "zh" ? 0.92 : 0.9;
  utterance.pitch = 0.92;
  utterance.volume = 1;
  utterance.onend = onDone;
  utterance.onerror = onDone;
  window.speechSynthesis.speak(utterance);
  return true;
}

// 停止浏览器语音合成，避免切换页面后继续播放。
function stopNarration() {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

// 根据角色名称查找角色基础信息，支持中英文和档案恢复场景。
function findRoleByName(name, lang = "zh") {
  const normalizedName = String(name || "").trim();
  if (!normalizedName) return null;
  const roleId = Object.keys(roleText).find((id) => roleText[id].zh.name === normalizedName || roleText[id].en.name === normalizedName);
  if (!roleId) return null;
  return { id: roleId, image: portraitImages[roleId], ...roleText[roleId][lang] };
}

// 根据档案名称或图片地址推断角色 ID，用于结果页和聊天页选中同一个肖像。
function inferArchiveRoleId(item) {
  const byName = findRoleByName(item?.identity_name || item?.name);
  if (byName?.id) return byName.id;
  const image = item?.cover_url || item?.image || "";
  return Object.keys(roleText).find((id) => image.includes(id.replaceAll("_", "-"))) || "roman_knight";
}

function getQuestions(lang) {
  return lang === "zh"
    ? [
        { title: "哪一个世界最先吸引你？", options: ["古老城堡", "星光神殿", "荒漠道路", "月夜城市"] },
        { title: "哪种能量最熟悉？", options: ["守护", "神秘", "自由", "重生"] },
        { title: "选择你的视觉风格。", options: ["暗黑史诗", "星辰神秘", "东方幻想", "赛博未来"] },
        { title: "你愿意跨越多世守护什么？", options: ["爱", "真相", "家园", "权力"] },
        { title: "你更被哪种结局吸引？", options: ["英雄史诗", "浪漫传奇", "悲剧美学", "治愈重生"] },
        { title: "选择一个象征。", options: ["剑", "月亮", "地图", "王冠"] },
        { title: "你最想揭开什么？", options: ["身份", "故事", "命运", "秘密"] },
      ]
    : [
        { title: "Which world calls to you first?", options: ["Ancient Castle", "Starlit Temple", "Desert Road", "Moonlit City"] },
        { title: "What energy feels most familiar?", options: ["Protection", "Mystery", "Freedom", "Rebirth"] },
        { title: "Choose your visual style.", options: ["Dark Epic", "Celestial", "Eastern Fantasy", "Cyber Future"] },
        { title: "What would you protect across lifetimes?", options: ["Love", "Truth", "Home", "Power"] },
        { title: "What ending attracts you?", options: ["Heroic", "Romantic", "Tragic", "Healing"] },
        { title: "Pick a symbol.", options: ["Sword", "Moon", "Map", "Crown"] },
        { title: "What do you want to reveal?", options: ["Identity", "Story", "Destiny", "Secret"] },
      ];
}

function getChats(lang) {
  return lang === "zh"
    ? getPortraits("zh").map((portrait, index) => ({
        id: portrait.id,
        role: portrait.name,
        image: portrait.image,
        last: portrait.story,
        time: "历史窗口",
        count: 0,
        locked: false,
        favorite: index === 0,
      }))
    : getPortraits("en").map((portrait, index) => ({
        id: portrait.id,
        role: portrait.name,
        image: portrait.image,
        zhRole: roleText[portrait.id].zh.name,
        last: portrait.story,
        time: "History",
        count: 0,
        locked: false,
        favorite: index === 0,
      }));
}

const GUEST_CHAT_ROLE_COUNT = 4;

// 为未登录用户提供服务端和客户端一致的首屏角色，避免随机数造成水合错误。
function getStableGuestChatRoleIds() {
  return Object.keys(roleText).slice(0, GUEST_CHAT_ROLE_COUNT);
}

// 在客户端为未登录用户随机抽取 4 个默认聊天角色。
function getGuestChatRoleIds() {
  return Object.keys(roleText)
    .map((id) => ({ id, seed: Math.random() }))
    .sort((a, b) => a.seed - b.seed)
    .slice(0, GUEST_CHAT_ROLE_COUNT)
    .map((item) => item.id);
}

// 获取档案条目对应的中文聊天角色名，保证后端会话按人物身份隔离。
function getArchiveChatRoleName(item) {
  return item?.name || item?.identity_name || "前世身份";
}

// 将我的档案条目转换为聊天页角色卡片，登录后只允许展示这些角色。
function buildArchiveChatCard(item, lang, index) {
  const roleName = getArchiveChatRoleName(item);
  const roleId = inferArchiveRoleId(item);
  return {
    id: `archive-${item.id || roleId}`,
    archiveId: item.id,
    role: roleName,
    zhRole: roleName,
    roleName,
    image: item.image || portraitImages[roleId],
    last: item.story || "",
    time: lang === "zh" ? "我的档案" : "Archive",
    count: 0,
    locked: false,
    favorite: index === 0,
  };
}

// 根据游客随机角色 ID 过滤聊天卡片，保持未登录时只展示 4 个入口且仅首个可免费对话。
function buildGuestChatCards(chats, guestRoleIds) {
  const guestSet = new Set(guestRoleIds);
  return chats
    .filter((chat) => guestSet.has(chat.id))
    .slice(0, GUEST_CHAT_ROLE_COUNT)
    .map((chat, index) => ({ ...chat, guestFree: index === 0, locked: index > 0, favorite: index === 0 }));
}

const LangContext = React.createContext(null);

function useLang() {
  return React.useContext(LangContext);
}

function cn(...items) {
  return items.filter(Boolean).join(" ");
}

// 复制分享链接，兼容不支持 Clipboard API 的浏览器环境。
async function copyShareText(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

// 生成各平台分享入口，部分平台使用复制链接后跳转平台首页的方式。
function buildSharePlatforms({ url, text, lang }) {
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);
  const copyHint = lang === "zh" ? "已复制分享链接，请粘贴到平台发布。" : "Share link copied. Paste it into the platform post.";
  return [
    { key: "tiktok", label: "TikTok", icon: TikTokIcon, url: "https://www.tiktok.com/upload", copyFirst: true, hint: copyHint },
    { key: "instagram", label: "Instagram", icon: InstagramIcon, url: "https://www.instagram.com/", copyFirst: true, hint: copyHint },
    { key: "x", label: "X", icon: XSocialIcon, url: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}` },
    { key: "reddit", label: "Reddit", icon: RedditIcon, url: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}` },
    { key: "discord", label: "Discord", icon: DiscordIcon, url: "https://discord.com/channels/@me", copyFirst: true, hint: copyHint },
  ];
}

// 将后端用户字段转换为原型组件当前使用的字段。
function normalizeUser(rawUser) {
  if (!rawUser) return null;
  return {
    ...rawUser,
    credits: rawUser.remaining_generation ?? rawUser.generation_credit ?? rawUser.credits ?? 0,
    chatCredits: rawUser.remaining_chat ?? rawUser.chat_credit ?? rawUser.chatCredits ?? 0,
    plan: rawUser.plan_type ?? rawUser.plan ?? "single",
  };
}

// 获取当前生成额度余额，优先使用会员中心接口返回的实时数据。
function getGenerationCreditBalance(membership, user) {
  return membership?.remaining_generation ?? membership?.generation_credit ?? user?.remaining_generation ?? user?.generation_credit ?? user?.credits ?? 0;
}

// 获取当前 AI 对话额度余额，优先使用会员中心接口返回的实时数据。
function getChatCreditBalance(membership, user) {
  return membership?.remaining_chat ?? membership?.chat_credit ?? user?.remaining_chat ?? user?.chat_credit ?? user?.chatCredits ?? 0;
}

// 获取当前云端档案数量，页面已拉取档案列表时优先使用列表长度。
function getArchiveCount(membership, archiveItems) {
  if (Array.isArray(archiveItems)) return archiveItems.length;
  return membership?.archive_count ?? membership?.archive_quota ?? 0;
}

// 根据档案身份信息推断兜底图片，避免默认图和身份不一致。
function resolveArchiveImage(item) {
  const currentImage = item.cover_url || item.image || "";
  if (currentImage.startsWith("/assets/role-portraits/") && currentImage.endsWith(".svg")) return currentImage.replace(".svg", ".png");
  if (currentImage && !currentImage.includes("/assets/silent-knight.svg") && !currentImage.includes("/assets/default-portraits/roman-knight")) return currentImage;
  const text = `${item.identity_name || item.name || ""} ${item.era || ""} ${item.summary || item.story || ""}`.toLowerCase();
  if (["日本", "京都", "艺伎", "藝伎", "geisha", "kyoto", "japanese"].some((keyword) => text.includes(keyword.toLowerCase()))) return portraitImages.japanese_geisha;
  if (["民国", "学生", "學生", "校园", "republic", "student", "campus"].some((keyword) => text.includes(keyword.toLowerCase()))) return portraitImages.republic_student;
  if (["宋", "书生", "書生", "画院", "畫院", "文人", "scholar", "song", "poet"].some((keyword) => text.includes(keyword.toLowerCase()))) return portraitImages.song_scholar;
  if (["唐", "长安", "長安", "佳丽", "佳麗", "宫廷", "宮廷", "歌女", "美人", "beauty", "tang", "palace"].some((keyword) => text.includes(keyword.toLowerCase()))) return portraitImages.tang_beauty;
  if (["秦国", "秦军", "秦軍", "秦地", "将军", "將軍", "战国", "戰國", "甲胄", "qin", "general"].some((keyword) => text.includes(keyword.toLowerCase()))) return portraitImages.qin_general;
  return portraitImages.roman_knight;
}

// 将后端档案转换为卡片展示结构。
function normalizeArchiveItem(item) {
  const roleId = inferArchiveRoleId(item);
  return {
    id: item.id,
    taskId: item.task_id,
    roleId,
    name: item.identity_name,
    era: item.era,
    story: item.summary,
    image: resolveArchiveImage(item),
    isUnlocked: Boolean(item.is_unlocked),
    createdAt: item.created_at,
  };
}

// 校验账号密码规则，前端先拦截明显不合法的输入。
function validatePasswordRule(password) {
  return /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password || "");
}

// 将后端固定中文消息映射为当前语言，避免英文界面出现中文内容。
function localizeChatContent(content, lang, t) {
  if (lang !== "en") return content;
  const dictionary = {
    "你比我预想中更早回来了，旅人。": t.messages[0],
    "因为你立下的誓言并不只属于一生。它关乎你在不确定中依然会成为什么样的人。": t.messages[2],
  };
  return dictionary[content] || content;
}

function Button({ children, variant = "primary", className = "", ...props }) {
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

function SafeImage({ src, alt, className = "", fallbackClassName = "", children, width = 800, height = 1200, priority = false }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <div className={cn("relative grid place-items-center overflow-hidden bg-gradient-to-br from-violet-900/70 via-slate-950 to-rose-900/60", className, fallbackClassName)}>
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

// 展示全局中文提示，符合本项目 toast 文案约束。
function ToastNotice({ toast, onClose }) {
  React.useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 2200);
    return () => clearTimeout(timer);
  }, [toast, onClose]);
  if (!toast) return null;
  return (
    <motion.div
      className="fixed right-6 top-24 z-[90] max-w-sm rounded-2xl border border-white/10 bg-slate-950/90 px-5 py-4 text-sm text-white shadow-2xl backdrop-blur"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
    >
      {toast}
    </motion.div>
  );
}

function Shell({ children, page, setPage, user, onLogin, onLogout }) {
  const { lang, setLang, t } = useLang();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // 未登录时不展示会员中心入口，避免用户在登录前进入会员页。
  const navItems = [
    { id: "home", key: "product", label: t.navHome },
    { id: "pricing", key: "pricing", label: t.navPrice },
    { id: "profile", key: "archive", label: t.navArchive },
    { id: "result", key: "stories", label: t.navStories },
    { id: "chat", key: "chat", label: t.navChat },
    ...(user ? [{ id: "membership", key: "membership", label: t.navPricing }] : []),
  ];
  return (
    <div className="min-h-screen overflow-hidden bg-[#05050d] text-white">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_18%,rgba(87,70,190,.46),transparent_34%),radial-gradient(circle_at_86%_6%,rgba(244,63,94,.34),transparent_32%),radial-gradient(circle_at_50%_92%,rgba(14,80,130,.28),transparent_28%),linear-gradient(180deg,#090914_0%,#070710_52%,#05050b_100%)]" />
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/[0.14] to-transparent opacity-40" />
        <div className="absolute left-[12%] top-[16%] h-[520px] w-[520px] rounded-full bg-violet-600/18 blur-[120px]" />
        <div className="absolute right-[2%] top-[5%] h-[520px] w-[520px] rounded-full bg-rose-600/16 blur-[120px]" />
      </div>

      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/18 backdrop-blur-2xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:h-16 md:px-6">
        <button onClick={() => setPage("home")} className="flex items-center gap-2 md:gap-3">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-fuchsia-400 via-pink-500 to-rose-500 shadow-lg shadow-pink-500/40 md:h-10 md:w-10">
            <Sparkles size={18} className="md:hidden" />
            <Sparkles size={20} className="hidden md:block" />
          </div>
          <div className="text-left">
            <div className="text-sm font-bold tracking-wide md:text-base">PastLife AI</div>
            <div className="hidden text-xs text-white/45 md:block">{t.subtitle}</div>
          </div>
        </button>
        
        {/* Mobile hamburger menu button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.08] md:hidden"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {mobileMenuOpen ? (
              <path d="M18 6L6 18M6 6l12 12" />
            ) : (
              <path d="M3 12h18M3 6h18M3 18h18" />
            )}
          </svg>
        </button>
        
        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 text-sm md:flex">
          {navItems.map(({ id, key, label }) => (
            <button
              key={key}
              onClick={() => setPage(id)}
              className={cn(
                "rounded-full px-4 py-2 transition",
                page === id ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/5 hover:text-white"
              )}
            >
              {label}
            </button>
          ))}
        </nav>
        
        {/* Desktop actions */}
        <div className="hidden items-center gap-2 md:flex">
          <button onClick={() => setLang(lang === "en" ? "zh" : "en")} className="rounded-full border border-white/10 bg-white/[0.08] px-4 py-2 text-sm text-white hover:bg-white/[0.12]">
            {lang === "en" ? "中文" : "EN"}
          </button>
          {user ? (
            <>
              <button onClick={() => setPage("membership")} className="hidden rounded-full border border-emerald-300/20 bg-emerald-300/10 px-4 py-2 text-sm text-emerald-100 hover:bg-emerald-300/15 md:block">
                {user.credits ?? user.generation_credit ?? 0} {lang === "zh" ? "额度" : "credits"}
              </button>
              <button onClick={onLogout} className="rounded-full border border-white/10 bg-white/[0.08] px-4 py-2 text-sm text-white/75 hover:bg-white/[0.12]">{lang === "zh" ? "退出" : "Logout"}</button>
            </>
          ) : (
            <button onClick={onLogin} className="rounded-full border border-white/10 bg-white/[0.08] px-4 py-2 text-sm text-white/75 hover:bg-white/[0.12]">{lang === "zh" ? "登录" : "Login"}</button>
          )}
          <Button onClick={() => setPage("upload")}>
            {t.start} <ChevronRight size={16} />
          </Button>
        </div>
      </div>
      </header>
      
      {/* Mobile menu panel */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed inset-x-0 top-14 z-[100] border-b border-white/10 bg-black/95 backdrop-blur-2xl md:hidden"
          >
            <div className="px-4 py-4">
              {/* Mobile navigation */}
              <nav className="grid gap-2">
                {navItems.map(({ id, key, label }) => (
                  <button
                    key={key}
                    onClick={() => {
                      setPage(id);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      "rounded-lg px-4 py-3 text-left text-sm transition",
                      page === id ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/5"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </nav>
              
              {/* Mobile actions */}
              <div className="mt-4 grid gap-2 border-t border-white/10 pt-4">
                <button
                  onClick={() => setLang(lang === "en" ? "zh" : "en")}
                  className="rounded-lg border border-white/10 bg-white/[0.08] px-4 py-3 text-sm text-white"
                >
                  {lang === "en" ? "切换中文" : "Switch to EN"}
                </button>
                {user ? (
                  <>
                    <button
                      onClick={() => {
                        setPage("membership");
                        setMobileMenuOpen(false);
                      }}
                      className="rounded-lg border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-100"
                    >
                      {user.credits ?? user.generation_credit ?? 0} {lang === "zh" ? "额度" : "credits"}
                    </button>
                    <button onClick={onLogout} className="rounded-lg border border-white/10 bg-white/[0.08] px-4 py-3 text-sm text-white/75">
                      {lang === "zh" ? "退出" : "Logout"}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      onLogin();
                      setMobileMenuOpen(false);
                    }}
                    className="rounded-lg border border-white/10 bg-white/[0.08] px-4 py-3 text-sm text-white/75"
                  >
                    {lang === "zh" ? "登录" : "Login"}
                  </button>
                )}
                <Button
                  onClick={() => {
                    setPage("upload");
                    setMobileMenuOpen(false);
                  }}
                  className="w-full"
                >
                  {t.start} <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <main className="relative z-10 pt-14 md:pt-16">{children}</main>
    </div>
  );
}

function Home({ setPage }) {
  const { t, lang } = useLang();
  const heroCards = getHomePortraits(lang);
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-10">
      <section className="grid min-h-[calc(100vh-3.5rem)] items-center gap-12 lg:grid-cols-[1fr_.95fr] md:min-h-[calc(100vh-4rem)] md:gap-16">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="pt-6 lg:pt-0">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.08] px-3 py-2 text-xs text-white/70 shadow-inner shadow-white/5 backdrop-blur-xl md:mb-6 md:px-4 md:text-sm">
            <Sparkles size={14} className="text-pink-300 md:hidden" />
            <Sparkles size={15} className="text-pink-300 hidden md:block" /> {t.badge}
          </div>
          <h1 className="max-w-3xl text-3xl font-black leading-[1.08] tracking-tight md:text-5xl lg:text-7xl">
            {t.heroPrefix} <span className="bg-gradient-to-r from-violet-300 via-fuchsia-400 to-rose-400 bg-clip-text text-transparent">{t.heroHighlight}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/58 md:mt-6 md:text-base md:leading-8">
            {t.heroDesc}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 md:mt-8 md:gap-4">
            <Button onClick={() => setPage("upload")} className="w-full rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-6 shadow-[0_0_38px_rgba(244,63,94,.38)] md:w-auto md:px-8">
              {t.startJourney} <ChevronRight size={18} />
            </Button>
            <Button variant="ghost" onClick={() => setPage("pricing")} className="w-full rounded-full px-6 md:w-auto md:px-8">
              {t.viewPricing}
            </Button>
          </div>
          <div className="mt-6 grid max-w-xl grid-cols-3 gap-3 text-center md:mt-9 md:gap-4">
            {[
              ["1000万+", "用户"],
              ["4.8", "评分"],
              ["1–3", "分钟生成"],
            ].map(([n, label]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.07] p-3 shadow-inner shadow-white/5 backdrop-blur-xl md:rounded-3xl md:p-5">
                <Sparkles size={16} className="mx-auto mb-1 text-white/70 md:hidden" />
                <Sparkles size={18} className="mx-auto mb-2 text-white/70 hidden md:block" />
                <div className="text-xs font-bold text-white/70 md:text-sm">{n} {label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }} className="relative mx-auto w-full max-w-[620px] pt-6">
          <div className="grid grid-cols-2 gap-5">
            <HeroImageCard card={heroCards[0]} className="col-span-2 h-[330px]" />
            <HeroImageCard card={heroCards[1]} className="h-[230px]" />
            <HeroImageCard card={heroCards[2]} className="h-[230px]" />
            <HeroImageCard card={heroCards[3]} className="h-[240px]" />
            <HeroImageCard card={heroCards[4]} className="h-[240px]" />
          </div>
        </motion.div>
      </section>

      <section className="mt-10">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black">{t.generatedTitle}</h2>
            <p className="mt-2 text-white/55">{t.generatedDesc}</p>
          </div>
          <Button variant="ghost" onClick={() => setPage("upload")}>{t.tryNow}</Button>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            [ImageIcon, t.featurePortraits, t.featurePortraitsDesc],
            [Sparkles, t.featureStories, t.featureStoriesDesc],
            [Film, t.featureSoul, t.featureSoulDesc],
            [MessageCircle, t.featureChat, t.featureChatDesc],
          ].map(([Icon, title, text]) => (
            <div key={title} className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 backdrop-blur transition hover:-translate-y-1 hover:bg-white/[0.07]">
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-violet-500/20 text-violet-200"><Icon size={22} /></div>
              <div className="font-bold">{title}</div>
              <p className="mt-2 text-sm leading-6 text-white/55">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function HeroImageCard({ card, className = "" }) {
  return (
    <button className={cn("group relative overflow-hidden rounded-[1.65rem] bg-white/[0.04] shadow-2xl shadow-black/30 ring-1 ring-white/10 transition duration-500 hover:-translate-y-1 hover:ring-pink-300/40", className)}>
      <SafeImage src={card.image} alt={card.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" priority={true} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-6 text-left">
        <div className="text-2xl font-black text-white drop-shadow">{card.name}</div>
        <div className="mt-1 text-sm text-white/70">{card.era}</div>
      </div>
    </button>
  );
}

function UploadStep({ onSamplePhoto, onChooseFile, uploading }) {
  const { t } = useLang();
  const fileInputRef = React.useRef(null);
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 md:px-6 md:pb-24 md:pt-12">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-black md:text-4xl lg:text-5xl">{t.uploadTitle}</h1>
        <p className="mt-3 text-sm text-white/60 md:mt-4 md:text-base">{t.uploadDesc}</p>
      </div>
      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_.75fr] md:mt-10 md:gap-6">
        <div className="rounded-[1.5rem] border border-dashed border-violet-300/30 bg-white/[0.04] p-6 text-center backdrop-blur md:rounded-[2rem] md:p-10">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-[1.5rem] bg-violet-500/20 text-violet-100 md:h-20 md:w-20 md:rounded-[2rem]">
            <Upload size={24} className="md:hidden" />
            <Upload size={30} className="hidden md:block" />
          </div>
          <h2 className="mt-4 text-xl font-bold md:mt-6 md:text-2xl">{t.drag}</h2>
          <p className="mt-2 text-xs text-white/50 md:text-sm">{t.uploadRules}</p>
          <div className="mt-6 flex flex-col gap-3 md:mt-8 md:flex-row md:justify-center">
            <Button onClick={onSamplePhoto} disabled={uploading} className="w-full md:w-auto">
              {uploading ? <><Loader size={18} className="animate-spin" /> 上传中</> : t.samplePhoto}
            </Button>
            <Button variant="ghost" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="w-full md:w-auto">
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
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-4 backdrop-blur md:rounded-[2rem] md:p-6">
          <h3 className="text-sm font-bold md:text-base">{t.photoGuide}</h3>
          <div className="mt-4 space-y-2 text-xs text-white/60 md:mt-5 md:space-y-3 md:text-sm">
            {t.guideItems.map((t, i) => (
              <div key={t} className="flex items-center gap-3 rounded-[1rem] bg-white/[0.04] p-3 md:rounded-2xl">
                <div className={cn("grid h-6 w-6 place-items-center rounded-full", i === 3 ? "bg-red-500/20 text-red-200" : "bg-emerald-500/20 text-emerald-200")}>
                  {i === 3 ? <X size={14} className="md:hidden" /> : <Check size={14} className="md:hidden" />}
                  {i === 3 ? <X size={15} className="hidden md:block" /> : <Check size={15} className="hidden md:block" />}
                </div>
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Questions({ setPage, onGenerate }) {
  const { t, questions } = useLang();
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
    if (step < questions.length - 1) setStep(step + 1);
    else onGenerate(nextAnswers);
  }
  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 md:px-6 md:pb-24 md:pt-12">
      <div className="mb-8 md:mb-10">
        <div className="mb-3 flex justify-between text-xs text-white/50 md:text-sm">
          <span>{t.question} {step + 1} / 7</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10 md:h-2">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400" animate={{ width: `${progress}%` }} />
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.25 }}>
          <h1 className="text-center text-3xl font-black md:text-4xl lg:text-5xl">{q.title}</h1>
          <div className="mt-8 grid gap-3 md:mt-10 md:gap-4 md:grid-cols-2">
            {q.options.map((o) => (
              <button key={o} onClick={() => choose(o)} className="group rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5 text-left backdrop-blur transition hover:-translate-y-1 hover:border-violet-300/40 hover:bg-violet-400/10 md:rounded-[2rem] md:p-7">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold md:text-xl">{o}</span>
                  <ChevronRight size={18} className="text-white/30 transition group-hover:translate-x-1 group-hover:text-violet-200 md:hidden" />
                  <ChevronRight className="text-white/30 transition group-hover:translate-x-1 group-hover:text-violet-200 hidden md:block" />
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Generating({ setPage, generatedResult }) {
  const { t } = useLang();
  const lines = t.generatingLines;
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [visualProgress, setVisualProgress] = useState(8);
  const taskProgress = generatedResult?.progress ?? 0;
  const taskStep = generatedResult?.current_step || "";

  React.useEffect(() => {
    const timer = setInterval(() => {
      setPhaseIndex((current) => (current + 1) % lines.length);
      setVisualProgress((current) => Math.min(Math.max(current + 6, taskProgress || 8), generatedResult?.status === "completed" ? 100 : 96));
    }, 900);
    return () => clearInterval(timer);
  }, [generatedResult?.status, lines.length, taskProgress]);

  React.useEffect(() => {
    if (generatedResult?.status !== "completed") return undefined;
    setVisualProgress(100);
    const timer = setTimeout(() => setPage("preview"), 900);
    return () => clearTimeout(timer);
  }, [generatedResult?.status, setPage]);

  return (
    <div className="mx-auto grid min-h-[60vh] max-w-5xl place-items-center px-4 py-8 md:min-h-[72vh] md:px-6 md:py-12">
      <div className="w-full rounded-[1.5rem] border border-white/10 bg-white/[0.045] p-6 text-center shadow-2xl shadow-fuchsia-950/20 backdrop-blur md:rounded-[2rem] md:p-8">
        <div className="relative mx-auto mb-6 h-36 w-36 md:mb-8 md:h-44 md:w-44">
          <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 8, ease: "linear" }} className="absolute inset-0 rounded-full border border-violet-300/30 bg-violet-500/10 shadow-[0_0_60px_rgba(139,92,246,.28)] md:shadow-[0_0_90px_rgba(139,92,246,.28)]" />
          <motion.div animate={{ rotate: -360 }} transition={{ repeat: Infinity, duration: 11, ease: "linear" }} className="absolute inset-5 rounded-full border border-fuchsia-300/25 border-dashed" />
          <motion.div animate={{ scale: [0.92, 1.04, 0.92], opacity: [0.55, 1, 0.55] }} transition={{ repeat: Infinity, duration: 2.4 }} className="absolute inset-0 grid place-items-center">
            <Sparkles size={36} className="text-violet-100 md:hidden" />
            <Sparkles size={44} className="text-violet-100 hidden md:block" />
          </motion.div>
        </div>
        <h1 className="text-3xl font-black md:text-4xl">{t.generatingTitle}</h1>
        <div className="mt-4 h-7 text-sm text-white/68 md:mt-6 md:h-8 md:text-base">
          <AnimatePresence mode="wait">
            <motion.div key={phaseIndex} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              {generatedResult?.status === "completed" ? (t.freeReady || lines[lines.length - 1]) : taskStep || lines[phaseIndex]}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mx-auto mt-6 h-1.5 max-w-md overflow-hidden rounded-full bg-white/10 md:mt-8 md:h-2 md:max-w-xl">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-rose-400" animate={{ width: `${Math.max(visualProgress, taskProgress)}%` }} transition={{ duration: 0.55 }} />
        </div>
        <div className="mt-6 grid gap-2 md:mt-8 md:gap-3 md:grid-cols-3">
          {lines.slice(0, 3).map((line, index) => (
            <motion.div
              key={line}
              animate={{ opacity: phaseIndex % 3 === index ? 1 : 0.48, y: phaseIndex % 3 === index ? -3 : 0 }}
              className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs text-white/58 md:rounded-2xl md:px-4 md:py-4 md:text-sm"
            >
              {line}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PricingCards({ onUnlock, paidPlan }) {
  const { t } = useLang();
  const plans = t.plans;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {plans.map((p) => {
        const isPaid = paidPlan?.title === p.title;
        return (
          <div key={p.title} className={cn(
              "relative rounded-[2rem] border p-5",
              p.hot ? "border-amber-300/50 bg-amber-300/10 shadow-[0_0_60px_rgba(251,191,36,.12)]" : "border-white/10 bg-white/[0.04]",
              isPaid ? "border-emerald-300/60 bg-emerald-300/10" : ""
            )}>
            <div className="mb-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/80">{isPaid ? (t.paidBadge || "Activated") : p.badge}</div>
            <h3 className="text-xl font-black">{p.title}</h3>
            <div className="mt-3 text-3xl font-black">{p.price}</div>
            <p className="mt-1 text-sm text-white/50">{p.desc}</p>
            <div className="mt-5 space-y-2">
              {p.features.map((f) => <div key={f} className="flex items-center gap-2 text-sm text-white/65"><Check size={15} className="text-emerald-300" /> {f}</div>)}
            </div>
            <Button variant={isPaid ? "success" : p.hot ? "gold" : "primary"} className="mt-6 w-full" onClick={() => onUnlock?.(p)} disabled={isPaid}>
              {isPaid ? (t.currentPlan || "Current plan") : t.choose}
            </Button>
          </div>
        );
      })}
    </div>
  );
}

function PaymentDialog({ plan, onClose, onSuccess }) {
  const { t } = useLang();
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const paypalContainerId = useMemo(() => `paypal-buttons-${Math.random().toString(36).slice(2)}`, []);

  useEffect(() => {
    if (!plan) return;
    let cancelled = false;
    async function renderPayPalButtons() {
      setStatus("loading");
      setError("");
      try {
        const config = await fetchPayPalConfig();
        await loadPayPalSdk(config.client_id, config.currency || "USD");
        if (cancelled || !window.paypal) return;
        const container = document.getElementById(paypalContainerId);
        if (!container) return;
        container.innerHTML = "";
        window.paypal.Buttons({
          style: { layout: "vertical", color: "gold", shape: "pill", label: "paypal" },
          createOrder: async () => {
            const order = await createPayPalOrder(plan.title);
            return order.order_id;
          },
          onApprove: async (data) => {
            setStatus("paying");
            try {
              const membership = await capturePayPalOrder(data.orderID, plan.title);
              setStatus("success");
              setTimeout(() => onSuccess(plan, membership), 600);
            } catch (captureError) {
              setStatus("ready");
              setError(captureError.message || "支付确认失败，请稍后重试");
            }
          },
          onError: (paypalError) => {
            console.info("PayPal 支付失败", paypalError);
            setStatus("ready");
            setError("PayPal 支付失败，请稍后重试");
          },
          onCancel: () => {
            setStatus("ready");
            setError("支付已取消");
          },
        }).render(`#${paypalContainerId}`);
        setStatus("ready");
      } catch (loadError) {
        setStatus("error");
        setError(loadError.message || "PayPal 支付组件加载失败");
      }
    }
    renderPayPalButtons();
    return () => {
      cancelled = true;
    };
  }, [plan, paypalContainerId, onSuccess]);

  if (!plan) return null;
  return (
    <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-black/75 p-5 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ scale: 0.96, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 20 }} className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#0c0c22] p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <div className="mb-2 inline-flex rounded-full bg-pink-500/15 px-3 py-1 text-xs font-bold text-pink-100">{t.checkout || "Checkout"}</div>
            <h3 className="text-2xl font-black">{plan.title}</h3>
            <p className="mt-1 text-white/50">{plan.desc}</p>
          </div>
          <button onClick={onClose} disabled={status === "paying"} className="rounded-full bg-white/10 p-2 hover:bg-white/15"><X size={18} /></button>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-5">
          <div className="flex items-center justify-between text-sm text-white/55"><span>{t.orderAmount || "Order amount"}</span><span className="text-2xl font-black text-white">{plan.price}</span></div>
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-slate-950/50 p-4 text-sm text-white/60"><CreditCard size={18} /> PayPal Sandbox</div>
        </div>

        {status === "success" ? (
          <div className="mt-5 rounded-3xl bg-emerald-400/10 p-5 text-center text-emerald-100">
            <Check size={34} className="mx-auto mb-2" />
            <div className="font-black">{t.paymentSuccess || "Payment successful"}</div>
          </div>
        ) : (
          <div className="mt-5">
            {(status === "loading" || status === "paying") && (
              <div className="mb-4 flex items-center justify-center gap-2 rounded-2xl bg-white/[0.05] px-4 py-3 text-sm text-white/60">
                <Loader size={16} className="animate-spin" />
                {status === "paying" ? (t.processing || "Processing...") : "正在加载 PayPal 支付组件"}
              </div>
            )}
            {error && <div className="mb-4 rounded-2xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">{error}</div>}
            <div id={paypalContainerId} className={cn(status === "paying" ? "pointer-events-none opacity-50" : "")} />
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// 动态加载 PayPal SDK，避免在服务端渲染阶段访问 window。
async function loadPayPalSdk(clientId, currency = "USD") {
  if (typeof window === "undefined") throw new Error("PayPal 支付组件只能在浏览器中加载");
  if (window.paypal) return window.paypal;
  const existingScript = document.querySelector("script[data-paypal-sdk='true']");
  if (existingScript) {
    await new Promise((resolve, reject) => {
      existingScript.addEventListener("load", resolve, { once: true });
      existingScript.addEventListener("error", reject, { once: true });
    });
    return window.paypal;
  }
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${encodeURIComponent(currency)}&intent=capture`;
    script.async = true;
    script.dataset.paypalSdk = "true";
    script.onload = resolve;
    script.onerror = () => reject(new Error("PayPal 支付组件加载失败"));
    document.body.appendChild(script);
  });
  return window.paypal;
}

// 展示全部可购买套餐，用户选择后进入统一支付确认流程。
function PackagePlansDialog({ onClose, onSelectPlan, paidPlan }) {
  const { t, lang } = useLang();
  const title = lang === "zh" ? "选择购买套餐" : "Choose a package";
  const desc = lang === "zh" ? "购买更多额度时先查看全部套餐，再选择适合的方案完成支付。" : "Review every package first, then choose the plan that fits your needs.";
  return (
    <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-black/75 p-5 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ scale: 0.96, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 20 }} className="max-h-[88vh] w-full max-w-5xl overflow-y-auto rounded-[2rem] border border-white/10 bg-[#0c0c22] p-6 shadow-2xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex rounded-full bg-pink-500/15 px-3 py-1 text-xs font-bold text-pink-100">{t.checkout || "Checkout"}</div>
            <h3 className="text-2xl font-black">{title}</h3>
            <p className="mt-1 text-white/50">{desc}</p>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/15"><X size={18} /></button>
        </div>
        <PricingCards onUnlock={onSelectPlan} paidPlan={paidPlan} />
      </motion.div>
    </motion.div>
  );
}

function AuthDialog({ onClose, onLogin, onRegister }) {
  const { lang } = useLang();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState(lang === "zh" ? "前世旅人" : "PastLife Traveler");
  const isRegister = mode === "register";
  const passwordTip = lang === "zh" ? "密码至少 8 位，并且必须同时包含字母和数字" : "Use at least 8 characters with both letters and numbers.";
  return (
    <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-5 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ scale: 0.96, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 20 }} className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#0c0c22] p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <div className="mb-2 inline-flex rounded-full bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-100">{isRegister ? (lang === "zh" ? "用户注册" : "Create account") : (lang === "zh" ? "用户登录" : "Sign in")}</div>
            <h3 className="text-2xl font-black">{isRegister ? (lang === "zh" ? "创建账号保存你的前世档案" : "Create an account for your archive") : (lang === "zh" ? "登录后保存你的前世档案" : "Save your PastLife archive")}</h3>
            <p className="mt-1 text-white/50">{lang === "zh" ? "使用邮箱登录，保存你的前世档案、短片和聊天记录。" : "Use email sign-in to keep your archive, clips, and chat history."}</p>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/15"><X size={18} /></button>
        </div>
        <div className="mb-4 grid grid-cols-2 rounded-2xl bg-white/[0.05] p-1 text-sm font-bold">
          <button onClick={() => setMode("login")} className={cn("rounded-xl px-4 py-3 transition", !isRegister ? "bg-violet-500 text-white" : "text-white/55 hover:text-white")}>{lang === "zh" ? "登录" : "Sign in"}</button>
          <button onClick={() => setMode("register")} className={cn("rounded-xl px-4 py-3 transition", isRegister ? "bg-violet-500 text-white" : "text-white/55 hover:text-white")}>{lang === "zh" ? "注册" : "Register"}</button>
        </div>
        {isRegister && (
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} className="mb-3 w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 text-white outline-none placeholder:text-white/30" placeholder={lang === "zh" ? "昵称" : "Nickname"} />
        )}
        <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 text-white outline-none placeholder:text-white/30" placeholder="email@example.com" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" className="mt-3 w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 text-white outline-none placeholder:text-white/30" placeholder={lang === "zh" ? "密码" : "Password"} />
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs leading-5 text-white/48">{passwordTip}</div>
        <Button className="mt-5 w-full py-4" onClick={() => isRegister ? onRegister(email, password, nickname) : onLogin(email, password)}>{isRegister ? (lang === "zh" ? "注册并继续" : "Register and continue") : (lang === "zh" ? "登录并继续" : "Sign in and continue")}</Button>
      </motion.div>
    </motion.div>
  );
}

function Preview({ setPage, unlocked, setUnlocked, paidPlan, startCheckout, onUnlockCurrent, onSaveArchive, generatedTask, hasPackageBalance = false }) {
  const { t, portraits } = useLang();
  const [showPaywall, setShowPaywall] = useState(false);
  const [saved, setSaved] = useState(false);
  const previewPortraits = normalizeTaskPortraits(generatedTask, portraits);
  const canShowFullResult = Boolean(unlocked || paidPlan || hasPackageBalance);
  React.useEffect(() => {
    if (canShowFullResult) setShowPaywall(false);
  }, [canShowFullResult]);

  // 套餐仍有生成余额时，允许直接查看完整结果，不再强制弹出购买解锁。
  function showFullResult() {
    if (canShowFullResult) {
      setPage("result");
      return;
    }
    setShowPaywall(true);
  }

  function unlock(plan) {
    startCheckout(plan, async () => {
      await onUnlockCurrent?.();
      setUnlocked(true);
      setShowPaywall(false);
      setPage("result");
    });
  }

  // 将当前免费预览肖像保存到我的档案，保留生成任务 ID 方便后续回看。
  function savePreviewPortrait() {
    const previewItem = previewPortraits[0];
    if (!previewItem) return;
    onSaveArchive?.({
      ...previewItem,
      taskId: generatedTask?.task_id,
      isUnlocked: Boolean(generatedTask?.is_unlocked || unlocked),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1400);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-10">
      <div className="mb-6 text-center md:mb-8">
        <div className="mb-3 inline-flex rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-100 md:px-4 md:py-2 md:text-sm">{t.freeReady}</div>
        <h1 className="text-3xl font-black md:text-4xl lg:text-5xl">{t.youWere} {previewPortraits[0].name}</h1>
      </div>
      <div className="grid gap-4 lg:grid-cols-[.95fr_1.05fr] md:gap-6">
        <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-2 backdrop-blur md:rounded-[2rem] md:p-3">
          <SafeImage src={previewPortraits[0].image} alt={previewPortraits[0].name} className="h-[400px] w-full rounded-[1rem] object-cover md:h-[640px] md:rounded-[1.5rem]" priority={true} />
        </div>
        <div className="space-y-4 md:space-y-5">
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-4 backdrop-blur md:rounded-[2rem] md:p-6">
            <div className="mb-2 flex flex-wrap gap-2 md:mb-3">{previewPortraits[0].tags.map(t => <span key={t} className="rounded-full bg-violet-400/15 px-2 py-0.5 text-xs text-violet-100 md:px-3 md:py-1">{t}</span>)}</div>
            <h2 className="text-xl font-bold md:text-2xl">{t.storyPreview}</h2>
            <p className="mt-3 text-sm leading-7 text-white/68 md:mt-4 md:text-base md:leading-8">{previewPortraits[0].story}</p>
            <div className="mt-4 flex flex-wrap gap-2 md:mt-6 md:gap-3">
              <Button variant={saved ? "success" : "ghost"} className="w-full rounded-full px-6 md:w-auto" onClick={savePreviewPortrait}>
                <Archive size={16} /> {saved ? t.archiveSaved : t.saveArchive}
              </Button>
              <Button variant="ghost" className="w-full rounded-full px-6 md:w-auto" onClick={() => setPage("profile")}>
                {t.navArchive}
              </Button>
            </div>
          </div>
          <div className="grid gap-3 md:gap-4 md:grid-cols-2">
            {previewPortraits.slice(1).map((p) => <LockedTile key={p.id} image={p.image} title={p.name} onClick={showFullResult} />)}
          </div>
          <div className="grid gap-3 md:gap-4 md:grid-cols-2">
            <LockedFeature icon={Film} title={t.soulLocked} onClick={showFullResult} />
            <LockedFeature icon={MessageCircle} title={t.chatLocked} onClick={showFullResult} />
          </div>
          <Button className="w-full py-3 text-sm md:py-4 md:text-base" onClick={showFullResult}><Lock size={18} /> {canShowFullResult ? t.revealAll : t.unlockFull}</Button>
        </div>
      </div>
      <AnimatePresence>{showPaywall && <Paywall onClose={() => setShowPaywall(false)} onUnlock={unlock} paidPlan={paidPlan} />}</AnimatePresence>
    </div>
  );
}

function LockedTile({ image, title, onClick }) {
  const { t } = useLang();
  return (
    <button onClick={onClick} className="group relative h-36 overflow-hidden rounded-[1rem] border border-white/10 text-left md:h-48 md:rounded-[1.5rem]">
      <SafeImage src={image} alt={title} className="h-full w-full object-cover blur-[5px] brightness-50 transition group-hover:scale-105" />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 to-transparent p-3 md:p-4">
        <Lock size={16} className="mb-1 text-white/80 md:hidden" />
        <Lock className="mb-2 text-white/80 hidden md:block" />
        <div className="text-sm font-bold md:text-base">{title}</div>
        <div className="text-xs text-white/50">{t.hdLocked}</div>
      </div>
    </button>
  );
}

function LockedFeature({ icon: Icon, title, onClick }) {
  const { t } = useLang();
  return (
    <button onClick={onClick} className="rounded-[1rem] border border-white/10 bg-white/[0.04] p-4 text-left transition hover:bg-white/[0.08] md:rounded-[1.5rem] md:p-5">
      <div className="mb-2 flex items-center gap-2 md:mb-3 md:gap-3">
        <Lock size={14} className="text-amber-200 md:hidden" />
        <Lock size={16} className="text-amber-200 hidden md:block" />
        <Icon size={18} className="text-violet-200 md:hidden" />
        <Icon size={20} className="text-violet-200 hidden md:block" />
      </div>
      <div className="text-sm font-bold md:text-base">{title}</div>
      <div className="mt-1 text-xs text-white/45">{t.upgradeReveal}</div>
    </button>
  );
}

function Paywall({ onClose, onUnlock, paidPlan }) {
  const { t } = useLang();
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-5 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ scale: 0.96, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 20 }} className="max-h-[92vh] w-full max-w-5xl overflow-auto rounded-[2rem] border border-white/10 bg-[#0c0c22] p-6 shadow-2xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex rounded-full bg-amber-300/15 px-3 py-1 text-xs font-bold text-amber-100">{t.unlockComplete}</div>
            <h2 className="text-3xl font-black">{t.revealAll}</h2>
            <p className="mt-2 text-white/55">{t.paywallDesc}</p>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/15"><X size={18} /></button>
        </div>
        <PricingCards onUnlock={onUnlock} paidPlan={paidPlan} />
      </motion.div>
    </motion.div>
  );
}

function Result({ setPage, unlocked, paidPlan, startCheckout, onSaveArchive, onMembershipUpdate, onMembershipRefresh, generatedTask, selectedPortraitId, onOpenChatRole, cinemaTasksByPortrait, cinemaGenerating, onCreateCinema, onHydrateCinemaTasks, hasPackageBalance = false }) {
  const { t, portraits, lang } = useLang();
  const [activeIndex, setActiveIndex] = useState(0);
  const [tab, setTab] = useState("identity");
  const [narrating, setNarrating] = useState(false);
  const [saved, setSaved] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [narrationError, setNarrationError] = useState("");
  const [storyboardPromptByPortrait, setStoryboardPromptByPortrait] = useState({});
  const [storyboardDraftByPortrait, setStoryboardDraftByPortrait] = useState({});
  const [storyboardSavedIndex, setStoryboardSavedIndex] = useState(null);
  const [savedIndices, setSavedIndices] = useState([]);
  const [savingIndex, setSavingIndex] = useState(null);
  const [remainingQuota, setRemainingQuota] = useState(0);
  const [saveError, setSaveError] = useState("");
  const visiblePortraits = normalizeTaskPortraits(generatedTask, portraits);
  const item = visiblePortraits[activeIndex] || visiblePortraits[0];
  const hasFullAccess = Boolean(unlocked || paidPlan || hasPackageBalance);
  const isLockedPortrait = activeIndex > 0 && !hasFullAccess;
  const cinemaTask = cinemaTasksByPortrait?.[activeIndex] || null;
  const cinemaCompleted = Boolean(cinemaTask?.video_url);
  const cinemaInProgress = cinemaGenerating || cinemaTask?.status === "processing" || cinemaTask?.status === "pending";

  React.useEffect(() => {
    if (!selectedPortraitId) return;
    const nextIndex = visiblePortraits.findIndex((portrait) => portrait.id === selectedPortraitId);
    if (nextIndex >= 0) setActiveIndex(nextIndex);
  }, [selectedPortraitId, visiblePortraits.map((portrait) => portrait.id).join("|")]);

  // 进入结果页时恢复已生成的短片任务，保证已有视频默认直接播放。
  React.useEffect(() => {
    if (!generatedTask?.task_id) return;
    onHydrateCinemaTasks?.(generatedTask.task_id);
  }, [generatedTask?.task_id, onHydrateCinemaTasks]);

  // 解锁后查询已保存肖像状态
  React.useEffect(() => {
    if (!hasFullAccess || !generatedTask?.task_id) return;
    checkSavedPortraits(generatedTask.task_id)
      .then((data) => {
        setSavedIndices(data.saved_indices || []);
        setRemainingQuota(data.remaining_quota || 0);
      })
      .catch((err) => console.error("查询已保存状态失败", err));
  }, [hasFullAccess, generatedTask?.task_id]);

  // 保存单个肖像为档案
  async function handleSavePortrait(portraitIndex) {
    if (!generatedTask?.task_id) return;
    if (savedIndices.includes(portraitIndex)) return;
    if (remainingQuota <= 0) {
      setSaveError(lang === "zh" ? "肖像档案额度不足，请购买更多额度" : "Portrait archive slots insufficient, please buy more");
      return;
    }

    setSavingIndex(portraitIndex);
    setSaveError("");

    try {
      const result = await savePortraitArchive(generatedTask.task_id, portraitIndex);
      setSavedIndices((current) => current.includes(portraitIndex) ? current : [...current, portraitIndex]);
      const nextRemainingArchive = result.membership?.remaining_archive ?? remainingQuota - 1;
      setRemainingQuota(nextRemainingArchive);
      if (result.membership) onMembershipUpdate?.(result.membership);
      // 可选：触发onSaveArchive回调
      onSaveArchive?.({
        ...visiblePortraits[portraitIndex],
        taskId: generatedTask.task_id,
        archiveId: result.archive_id,
      });
      // 保存成功后统一刷新会员概览，确保会员中心和顶部余额都以服务端为准。
      await onMembershipRefresh?.();
    } catch (err) {
      const errorMsg = err.message || (lang === "zh" ? "保存失败" : "Save failed");
      setSaveError(errorMsg);
    } finally {
      setSavingIndex(null);
    }
  }

  const L = lang === "zh"
    ? {
        story: "前世故事",
        narrator: narrating ? "旁白播放中" : "旁白模式",
        narratorUnavailable: "当前浏览器不支持语音旁白",
        identity: "身份档案",
        life: "人生故事",
        relation: "今生关联",
        save: saved ? "已保存" : "保存",
        share: "分享",
        next: "下一个故事",
        chat: "对话",
        copied: "分享链接已复制",
        relationText: "这个身份解释了你今生对承诺、守护与边界感的敏锐。你会在关键时刻选择承担，也会本能地保护重要的人。",
        cinemaTitle: "动态电影短片",
        cinemaDesc: "将当前肖像生成 15-30 秒电影化短片，自动匹配复古场景、运镜和 BGM。",
        cinemaButton: cinemaGenerating ? "正在生成短片" : "生成电影短片",
        cinematicReady: "真实短片已生成",
        cinematicWorking: "短片生成中",
        cinematicFailed: "短片生成失败",
        duration: "时长",
        scene: "复古场景",
        camera: "运镜",
        bgm: "BGM",
        storyboard: "智能分镜",
        storyboardPrompt: "分镜提示词",
        storyboardEditHint: "可按你的想法修改场景、运镜、情绪和音乐，生成时会提交给视频模型。",
        saveStoryboard: "保存",
        storyboardSaved: "已保存",
        resetStoryboard: "恢复智能默认",
      }
    : {
        story: "Past-life Story",
        narrator: narrating ? "Narrating" : "Narration mode",
        narratorUnavailable: "Narration is not supported in this browser",
        identity: "Identity File",
        life: "Life Story",
        relation: "Present Connection",
        save: saved ? "Saved" : "Save",
        share: "Share",
        next: "Next Story",
        chat: "Chat",
        copied: "Share link copied",
        relationText: "This identity explains your present sensitivity to promises, protection, and boundaries. You step forward when it matters and instinctively protect what you value.",
        cinemaTitle: "Dynamic Cinematic Clip",
        cinemaDesc: "Turn the selected portrait into a 15-30s cinematic short with vintage scenes, camera movement and BGM.",
        cinemaButton: cinemaGenerating ? "Generating clip" : "Generate cinematic clip",
        cinematicReady: "Clip generated",
        cinematicWorking: "Generating clip",
        cinematicFailed: "Clip generation failed",
        duration: "Duration",
        scene: "Vintage scene",
        camera: "Camera",
        bgm: "BGM",
        storyboard: "Smart storyboard",
        storyboardPrompt: "Storyboard prompt",
        storyboardEditHint: "You can edit scenes, camera, mood and music before sending it to the video model.",
        saveStoryboard: "Save",
        storyboardSaved: "Saved",
        resetStoryboard: "Reset smart default",
      };

  const defaultStoryboardPrompt = useMemo(() => buildDefaultStoryboardPrompt(item, lang), [item?.id, item?.name, item?.era, item?.story, item?.tags?.join("|"), lang]);
  const savedStoryboardPrompt = storyboardPromptByPortrait[activeIndex] ?? defaultStoryboardPrompt;
  const storyboardDraft = storyboardDraftByPortrait[activeIndex] ?? savedStoryboardPrompt;
  const storyboardChanged = storyboardDraft !== savedStoryboardPrompt;
  const shareUrl = `https://pastlife.ai/share/${item.id}`;
  const shareText = lang === "zh" ? `我在 PastLife AI 生成了前世身份：${item.name}` : `I generated my past-life identity on PastLife AI: ${item.name}`;
  const sharePlatforms = buildSharePlatforms({ url: shareUrl, text: shareText, lang });

  React.useEffect(() => {
    setStoryboardPromptByPortrait((current) => {
      if (current[activeIndex]) return current;
      return { ...current, [activeIndex]: defaultStoryboardPrompt };
    });
    setStoryboardDraftByPortrait((current) => {
      if (current[activeIndex]) return current;
      return { ...current, [activeIndex]: defaultStoryboardPrompt };
    });
  }, [activeIndex, defaultStoryboardPrompt]);

  React.useEffect(() => () => stopNarration(), []);

  React.useEffect(() => {
    if (!narrating) return;
    stopNarration();
    setNarrating(false);
  }, [item?.id, lang]);

  // 点击旁白按钮时朗读当前故事内容，再次点击会停止播放。
  function toggleNarration() {
    if (narrating) {
      stopNarration();
      setNarrating(false);
      return;
    }
    const narrationText = [item?.name, item?.era, item?.story].filter(Boolean).join("。");
    const started = playNarration(narrationText, lang, () => setNarrating(false));
    if (!started) {
      setNarrationError(L.narratorUnavailable);
      return;
    }
    setNarrationError("");
    setNarrating(true);
  }

  function nextStory() {
    if (!hasFullAccess) {
      setShowPaywall(true);
      return;
    }
    setActiveIndex((v) => (v + 1) % visiblePortraits.length);
    setTab("identity");
    setSaved(false);
    setNarrating(false);
  }

  // 顶部 Save 与肖像卡片 Save to Archive 使用同一条保存接口，确保额度扣减一致。
  async function saveStory() {
    if (isLockedPortrait) {
      setShowPaywall(true);
      return;
    }
    await handleSavePortrait(activeIndex);
    setSaved(true);
    setTimeout(() => setSaved(false), 1400);
  }

  // 点击平台分享按钮，优先走平台分享链接；无预填接口的平台先复制链接再打开。
  async function shareToPlatform(platform) {
    if (platform.copyFirst) {
      await copyShareText(`${shareText}\n${shareUrl}`).catch(() => false);
    }
    if (typeof window !== "undefined") {
      window.open(platform.url, "_blank", "noopener,noreferrer");
    }
  }

  // 选择肖像时根据套餐状态决定是否展示真实内容。
  function selectPortrait(index) {
    if (index > 0 && !hasFullAccess) {
      setShowPaywall(true);
      setActiveIndex(index);
      setTab("identity");
      return;
    }
    setActiveIndex(index);
    setTab("identity");
  }

  // 保存当前肖像的分镜提示词草稿，生成视频时使用保存后的内容。
  function saveStoryboardPrompt() {
    setStoryboardPromptByPortrait((current) => ({ ...current, [activeIndex]: storyboardDraft }));
    setStoryboardSavedIndex(activeIndex);
    setTimeout(() => setStoryboardSavedIndex(null), 1200);
  }

  // 将当前肖像的分镜提示词恢复为系统默认内容。
  function resetStoryboardPrompt() {
    setStoryboardDraftByPortrait((current) => ({ ...current, [activeIndex]: defaultStoryboardPrompt }));
    setStoryboardPromptByPortrait((current) => ({ ...current, [activeIndex]: defaultStoryboardPrompt }));
    setStoryboardSavedIndex(activeIndex);
    setTimeout(() => setStoryboardSavedIndex(null), 1200);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-10">
      <div className="grid gap-4 lg:grid-cols-[.95fr_1.05fr] md:gap-6">
        <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-2 md:rounded-[2rem] md:p-3">
          <div className="group relative overflow-hidden rounded-[1rem] bg-black md:rounded-[1.5rem]">
            <AnimatePresence mode="wait">
              <motion.div key={`${item.id}-${cinemaCompleted ? "video" : "image"}`} initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.015 }} transition={{ duration: 0.28 }}>
                {cinemaCompleted ? (
                  <video src={cinemaTask.video_url} controls playsInline preload="metadata" className="h-[420px] w-full object-cover md:h-[620px]" poster={cinemaTask?.preview_url || item.image} />
                ) : (
                  <div onClick={() => setNarrating(true)} className="relative cursor-pointer">
                    <SafeImage src={cinemaTask?.preview_url || item.image} alt={item.name} className={cn("h-[420px] w-full object-cover opacity-90 transition duration-700 group-hover:scale-105 md:h-[620px]", isLockedPortrait && "blur-xl scale-105 opacity-55")} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/8 to-transparent" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,transparent_0%,rgba(0,0,0,.12)_38%,rgba(0,0,0,.72)_100%)]" />
                    <motion.div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-amber-200/10 to-transparent" animate={{ x: ["-80%", "180%"] }} transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }} />
                    <motion.div className="absolute bottom-0 left-0 h-1 bg-rose-300" initial={{ width: "18%" }} animate={{ width: cinemaInProgress ? ["18%", "82%"] : cinemaTask ? "100%" : "32%" }} transition={{ duration: 1.6, repeat: cinemaInProgress ? Infinity : 0, repeatType: "reverse" }} />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
            <div className={cn("absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-bold md:left-5 md:top-5 md:px-4 md:py-2 md:text-sm", isLockedPortrait ? "bg-amber-300 text-slate-950" : "bg-emerald-400 text-slate-950")}>{isLockedPortrait ? t.hdLocked : t.unlocked}</div>
            {cinemaInProgress && !cinemaCompleted && !isLockedPortrait && (
              <div className="absolute inset-0 grid place-items-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white shadow-2xl shadow-black/40 backdrop-blur-md md:h-20 md:w-20">
                  <span className="h-7 w-2 rounded-full bg-white md:h-9 md:w-2.5" />
                  <span className="ml-2 h-7 w-2 rounded-full bg-white md:ml-2.5 md:h-9 md:w-2.5" />
                </div>
              </div>
            )}
            {isLockedPortrait && (
              <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded-[1rem] border border-white/15 bg-black/45 p-4 text-center backdrop-blur-md md:inset-x-8 md:rounded-[1.5rem] md:p-5">
                <Lock size={20} className="mx-auto mb-2 text-amber-100 md:mb-3 md:hidden" />
                <Lock className="mx-auto mb-3 text-amber-100 hidden md:block" />
                <div className="text-base font-black md:text-lg">{t.unlockComplete}</div>
                <p className="mt-2 text-xs text-white/60 md:text-sm">{t.paywallDesc}</p>
                <Button className="mt-3 rounded-full md:mt-4" onClick={() => setShowPaywall(true)}>{t.upgradeReveal}</Button>
              </div>
            )}
            <div className="absolute bottom-5 left-5 right-5 md:bottom-7 md:left-7 md:right-7">
              <Sparkles size={22} className="mb-2 text-pink-200 md:hidden" />
              <Sparkles size={26} className="mb-2 text-pink-200 hidden md:block" />
              <div className="text-2xl font-black leading-tight drop-shadow md:text-3xl">{item.name}</div>
              <div className="mt-1 text-sm font-semibold text-white/65">{cinemaTask?.metadata?.format || (lang === "zh" ? "9:16 电影短片" : "9:16 cinematic short")}</div>
            </div>
          </div>

          <div className="p-3 md:p-4">
            <Button
              variant={cinemaCompleted ? "success" : "primary"}
              className="w-full rounded-full px-5 py-3"
              onClick={() => onCreateCinema?.(activeIndex, {
                storyboard_prompt: savedStoryboardPrompt,
                storyboard_scenes: buildStoryboardScenesFromPrompt(savedStoryboardPrompt, lang),
              })}
              disabled={cinemaGenerating || cinemaCompleted || !generatedTask?.task_id || isLockedPortrait}
            >
              <Film size={16} /> {cinemaTask?.status === "failed" ? L.cinematicFailed : cinemaCompleted ? L.cinematicReady : cinemaTask ? L.cinematicWorking : L.cinemaButton}
            </Button>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                [L.duration, `${cinemaTask?.duration_seconds || 24}s`],
                [L.scene, cinemaTask?.scene_style || (lang === "zh" ? "复古欧洲城堡长廊" : "Vintage European castle corridor")],
                [L.camera, cinemaTask?.camera_motion || (lang === "zh" ? "缓慢推进 + 环绕视差" : "Slow push-in + orbit parallax")],
                [L.bgm, cinemaTask?.bgm_mood || (lang === "zh" ? "低沉弦乐与复古鼓点" : "Low strings and antique drums")],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white/[0.05] p-4">
                  <div className="text-xs font-bold text-white/40">{label}</div>
                  <div className="mt-2 text-sm font-bold leading-5 text-white/80">{value}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white/40">{L.storyboard}</div>
                  <p className="mt-1 text-xs leading-5 text-white/38">{L.storyboardEditHint}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="ghost"
                    className="rounded-full px-3 py-2 text-xs"
                    disabled={Boolean(cinemaTask) || !storyboardChanged}
                    onClick={saveStoryboardPrompt}
                  >
                    {storyboardSavedIndex === activeIndex ? L.storyboardSaved : L.saveStoryboard}
                  </Button>
                  <Button
                    variant="ghost"
                    className="rounded-full px-3 py-2 text-xs"
                    disabled={Boolean(cinemaTask)}
                    onClick={resetStoryboardPrompt}
                  >
                    {L.resetStoryboard}
                  </Button>
                </div>
              </div>
              <textarea
                value={storyboardDraft}
                disabled={Boolean(cinemaTask)}
                onChange={(event) => setStoryboardDraftByPortrait((current) => ({ ...current, [activeIndex]: event.target.value }))}
                className="min-h-[220px] w-full resize-y rounded-2xl border border-white/10 bg-black/25 p-4 text-sm leading-6 text-white/75 outline-none transition placeholder:text-white/25 focus:border-violet-300/50 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-7 backdrop-blur">
            <div className="flex items-start justify-between gap-5">
              <div>
                <div className="mb-2 text-sm font-bold text-pink-400">{L.story}</div>
                <AnimatePresence mode="wait">
                  <motion.div key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
                    <h1 className="text-4xl font-black">{item.name}</h1>
                    <p className="mt-2 text-white/50">{item.era}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {item.tags.map(tag => (
                        <span key={tag} className="rounded-full bg-violet-400/15 px-3 py-1 text-xs text-violet-100">{tag}</span>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
              <Button variant={narrating ? "success" : "ghost"} className="shrink-0 rounded-full" onClick={toggleNarration}>
                <Play size={16} /> {L.narrator}
              </Button>
            </div>

            {narrating && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl border border-emerald-300/20 bg-emerald-300/10 p-4 text-sm text-emerald-100">
                <div className="mb-2 flex items-center justify-between"><span>{lang === "zh" ? "AI 旁白正在播放" : "AI narration is playing"}</span><span>00:18</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full rounded-full bg-emerald-300" initial={{ width: "8%" }} animate={{ width: "68%" }} transition={{ duration: 2.2, repeat: Infinity, repeatType: "reverse" }} /></div>
              </motion.div>
            )}
            {narrationError && (
              <div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm text-amber-100">{narrationError}</div>
            )}

            <div className="mt-6 flex gap-3">
              {["identity","life","relation"].map(k => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={cn(
                    "rounded-full px-5 py-2 text-sm font-bold transition",
                    tab === k
                      ? "bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-[0_0_26px_rgba(244,63,94,.25)]"
                      : "bg-white/10 text-white/60 hover:bg-white/15 hover:text-white"
                  )}
                >
                  {L[k]}
                </button>
              ))}
            </div>

            <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-black/20 p-6">
              <AnimatePresence mode="wait">
                {tab === "identity" && (
                  <motion.div key="identity" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-[1.25rem] bg-white/[0.05] p-6">
                      <div className="text-sm text-white/50">{L.identity}</div>
                      <div className="mt-3 text-2xl font-black">{item.name}</div>
                      <div className="mt-1 text-white/40">{item.era}</div>
                    </div>
                    <div className="rounded-[1.25rem] bg-white/[0.05] p-6">
                      <div className="text-sm text-white/50">Tag</div>
                      <div className="mt-3 text-xl font-black">{item.tags.join(" · ")}</div>
                      <div className="mt-1 text-white/40">{L.story}</div>
                    </div>
                  </motion.div>
                )}
                {tab === "life" && (
                  <motion.div key="life" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="rounded-[1.25rem] bg-white/[0.05] p-6 text-white/70 leading-8">
                    {item.story}
                  </motion.div>
                )}
                {tab === "relation" && (
                  <motion.div key="relation" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="rounded-[1.25rem] bg-white/[0.05] p-6 text-white/65 leading-8">
                    {L.relationText}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                variant={savedIndices.includes(activeIndex) || saved ? "success" : "primary"}
                className="rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-6"
                disabled={savingIndex === activeIndex || savedIndices.includes(activeIndex)}
                onClick={saveStory}
              >
                {savingIndex === activeIndex
                  ? (lang === "zh" ? "保存中..." : "Saving...")
                  : savedIndices.includes(activeIndex)
                    ? (lang === "zh" ? "已保存" : "Saved")
                    : L.save}
              </Button>
              <Button variant="ghost" className="rounded-full px-6" onClick={() => setShareOpen(true)}><Share2 size={16} /> {L.share}</Button>
              <Button variant="ghost" className="rounded-full px-6" onClick={nextStory}><Play size={16} /> {L.next}</Button>
              <Button variant="ghost" className="rounded-full px-6" onClick={() => onOpenChatRole?.(item)}><MessageCircle size={16} /> {L.chat}</Button>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-4 sm:p-5 md:p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h3 className="text-2xl font-black md:text-3xl">{t.allPortraits}</h3>
              {hasFullAccess && (
                <div className="shrink-0 text-sm font-semibold text-white/60 md:text-base">
                  {lang === "zh" ? `剩余额度: ${remainingQuota}` : `Remaining: ${remainingQuota}`}
                </div>
              )}
            </div>
            {saveError && (
              <div className="mb-4 rounded-xl border border-red-300/20 bg-red-300/10 p-3 text-sm text-red-100">
                {saveError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:gap-6">
              {visiblePortraits.map((p, i) => {
                const lockedTile = i > 0 && !hasFullAccess;
                const isSaved = savedIndices.includes(i);
                const isSaving = savingIndex === i;
                return (
                  <div
                    key={p.id}
                    className={cn(
                      "group relative overflow-hidden rounded-[1.45rem] border bg-slate-950/45 shadow-inner shadow-white/5 transition",
                      i === activeIndex ? "border-pink-300/70 ring-2 ring-pink-400/60" : "border-white/12 hover:border-white/30"
                    )}
                  >
                    <button
                      onClick={() => selectPortrait(i)}
                      className={cn(
                        "relative aspect-[1.24] w-full text-left sm:aspect-[1.28] md:aspect-[1.34]"
                      )}
                    >
                      <SafeImage src={p.image} alt={p.name} className={cn("h-full w-full object-cover transition duration-500 group-hover:scale-105", lockedTile && "scale-110 blur-lg brightness-[.48] saturate-[.75]")} />
                      <div className={cn("absolute inset-0", lockedTile ? "bg-gradient-to-t from-black/85 via-black/30 to-black/10" : "bg-gradient-to-t from-black/65 via-black/10 to-transparent")} />
                      <div className="absolute bottom-5 left-5 right-5 md:bottom-6 md:left-6 md:right-6">
                        {lockedTile ? <Lock size={20} className="mb-3 text-white/90" /> : <Check size={20} className="mb-3 text-emerald-200" />}
                        <div className="text-2xl font-black leading-tight text-white drop-shadow md:text-3xl">{p.name}</div>
                        <div className="mt-2 text-sm font-semibold text-white/78 md:text-base">{lockedTile ? t.hdLocked : t.unlocked}</div>
                      </div>
                    </button>
                    {hasFullAccess && !lockedTile && (
                      <div className="flex justify-center px-4 py-4">
                        <Button
                          variant={isSaved ? "success" : "primary"}
                          className={cn(
                            "h-10 min-w-[148px] rounded-full px-5 py-2 text-sm md:h-11 md:min-w-[168px]",
                            isSaved && "opacity-60 cursor-not-allowed"
                          )}
                          disabled={isSaved || isSaving}
                          onClick={() => handleSavePortrait(i)}
                        >
                          {isSaving
                            ? (lang === "zh" ? "保存中..." : "Saving...")
                            : isSaved
                              ? (lang === "zh" ? "已保存" : "Saved")
                              : (lang === "zh" ? "保存到档案" : "Save to Archive")}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showPaywall && <Paywall onClose={() => setShowPaywall(false)} onUnlock={(plan) => startCheckout?.(plan, () => setShowPaywall(false))} paidPlan={paidPlan} />}
        {shareOpen && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-5 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.96, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 20 }} className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#0c0c22] p-6 shadow-2xl">
              <div className="mb-4 flex items-start justify-between">
                <div><h3 className="text-2xl font-black">{L.share}</h3><p className="mt-1 text-white/50">{L.copied}</p></div>
                <button onClick={() => setShareOpen(false)} className="rounded-full bg-white/10 p-2 hover:bg-white/15"><X size={18} /></button>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-4">
                <div className="mb-3 text-sm text-white/45">PastLife AI / {item.name}</div>
                <div className="break-all rounded-2xl bg-black/25 p-4 text-sm text-white/65">{shareUrl}</div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {sharePlatforms.map((platform) => {
                  const PlatformIcon = platform.icon;
                  return (
                    <button
                      key={platform.key}
                      type="button"
                      onClick={() => shareToPlatform(platform)}
                      className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm font-bold text-white/78 transition hover:border-pink-300/40 hover:bg-pink-400/12 hover:text-white"
                      title={platform.hint || platform.label}
                    >
                      <PlatformIcon size={18} />
                      {platform.label}
                    </button>
                  );
                })}
              </div>
              <Button className="mt-5 w-full rounded-full" onClick={() => setShareOpen(false)}>{lang === "zh" ? "完成" : "Done"}</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ActionCard({ icon: Icon, title, text, onClick }) {
  return <button onClick={onClick} className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5 text-left transition hover:-translate-y-1 hover:bg-white/[0.08]"><Icon className="mb-4 text-violet-200" /><div className="font-bold">{title}</div><div className="text-sm text-white/45">{text}</div></button>;
}

function Chat({ setPage, user, archiveItems = [], guestChatRoleIds = [], unlocked, paidPlan, startCheckout, chatSessions = [], activeChatRole = "罗马骑士", guestActiveRole = "", setGuestActiveRole, chatMessagesByRole = {}, onSelectChat, onSendChat, chatSendingRole = "" }) {
  const { t, chats, lang } = useLang();
  const [paywall, setPaywall] = useState(false);
  const [input, setInput] = useState("");
  const sourceCards = user
    ? archiveItems.map((item, index) => buildArchiveChatCard(item, lang, index))
    : buildGuestChatCards(chats, guestChatRoleIds);
  const chatCards = sourceCards.map((chat) => {
    const session = chat.archiveId
      ? chatSessions.find((item) => item.archive_id === chat.archiveId)
      : chatSessions.find((item) => item.role_name === chat.role || item.role_name === chat.zhRole);
    const roleName = chat.zhRole || chat.role;
    const roleMessages = chatMessagesByRole[roleName] || [];
    const latestMessage = roleMessages[roleMessages.length - 1];
    return {
      ...chat,
      roleName,
      sessionId: session?.id,
      memory: session?.memory_summary,
      count: roleMessages.length || session?.message_count || chat.count,
      last: latestMessage?.content || session?.last_message || chat.last,
    };
  });
  const visibleActiveRole = user ? activeChatRole : guestActiveRole || activeChatRole;
  const active = chatCards.find((chat) => chat.roleName === visibleActiveRole) || chatCards[0];
  const activeMessages = chatMessagesByRole[active?.roleName] || [];
  // 保留时间戳信息，用于显示时间分隔
  const messages = activeMessages.length ? activeMessages.map((msg) => ({
    role: msg.role,
    content: localizeChatContent(msg.content, lang, t),
    timestamp: msg.timestamp || msg.created_at
  })) : [{role: "ai", content: active?.last || t.messages[0], timestamp: null}];
  const activeSending = Boolean(active?.roleName && chatSendingRole === active.roleName);

  React.useEffect(() => {
    if (!user || !chatCards.length) return;
    if (chatCards.some((chat) => chat.roleName === activeChatRole)) return;
    onSelectChat?.(chatCards[0]);
  }, [user, activeChatRole, chatCards, onSelectChat]);

  // 发送当前输入框内容，并清空本地输入。
  function submitMessage() {
    const text = input.trim();
    if (!text) return;
    onSendChat?.(text, active);
    setInput("");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-10">
      <div className="mb-4 md:mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-black md:text-4xl">{t.chatHistory}</h1>
          <p className="mt-2 text-sm text-white/55 md:text-base">{t.chatHistoryDesc}</p>
        </div>
        <Button variant={unlocked ? "success" : "ghost"} onClick={() => unlocked ? setPage("membership") : startCheckout(copy[lang].plans[1])} className="hidden md:inline-flex">
          {unlocked ? (paidPlan?.title || t.currentPlan) : t.upgradeHistory}
        </Button>
      </div>
      <div className="grid h-[calc(100vh-8.5rem)] min-h-[500px] overflow-hidden rounded-[1.5rem] border border-white/10 bg-white/[0.04] backdrop-blur md:h-[calc(100vh-11rem)] md:min-h-[620px] md:rounded-[2rem] lg:grid-cols-[360px_1fr]">
        <aside className="min-h-0 overflow-y-auto border-b border-white/10 p-3 md:p-4 lg:border-b-0 lg:border-r">
          <div className="mb-4 rounded-2xl bg-white/[0.05] px-4 py-3 text-sm text-white/50">{t.filterAll}</div>
          <div className="space-y-3">
            {chatCards.map(c => (
              <button key={c.id} onClick={() => user ? onSelectChat?.(c) : c.guestFree ? setGuestActiveRole(c.roleName) : onSelectChat?.(c)} className={cn("w-full rounded-2xl border p-4 text-left transition", active?.roleName === c.roleName ? "border-violet-300/40 bg-violet-400/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]") }>
                <div className="flex items-start gap-3">
                  <SafeImage src={c.image} alt={c.role} className="h-12 w-12 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3"><div className="font-bold">{c.role}</div>{c.locked && !unlocked ? <Lock size={15} className="text-amber-200" /> : c.favorite ? <Star size={15} className="fill-amber-200 text-amber-200" /> : null}</div>
                    <p className="mt-2 line-clamp-2 text-sm text-white/50">{c.last}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 text-xs text-white/35"><Clock3 size={13} /> {c.time} · {c.count} {t.messageUnit || "messages"}</div>
              </button>
            ))}
            {!chatCards.length && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm leading-6 text-white/55">
                {user ? t.archiveChatEmptyDesc : t.guestChatEmpty}
              </div>
            )}
          </div>
        </aside>
        <section className="flex min-h-0 flex-col">
          <div className="border-b border-white/10 p-5"><div className="text-xl font-black">{active?.role || t.archiveChatEmptyTitle}</div><div className="text-sm text-white/45">{active?.memory || (active ? t.roleMemory : t.archiveChatEmptyDesc)}</div></div>
          {/* 聊天内容超过当前视口时，只滚动消息区，保留顶部角色信息和底部输入框。 */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-6">
            {active ? (
              (() => {
                // 构建渲染列表：如果正在发送，在末尾添加AI思考占位符
                const renderMessages = [...messages];
                if (activeSending && messages.length > 0) {
                  // 用户刚发送消息，最后一条是用户消息，添加AI思考占位符
                  const lastMsg = messages[messages.length - 1];
                  if (lastMsg.role === "user") {
                    renderMessages.push({ role: "ai", content: "", timestamp: null, isThinkingPlaceholder: true });
                  }
                }
                
                return renderMessages.map((msg, i) => {
                  const { role, content, timestamp, isThinkingPlaceholder } = msg;
                  const isLastMessage = i === renderMessages.length - 1;
                  const isAiMessage = role === "ai";
                  
                  // 检查是否需要显示时间分隔
                  const prevMsg = renderMessages[i - 1];
                  const showTimeSeparator = shouldShowTimeSeparator(msg, prevMsg);
                  
                  // 思考占位符显示思考动画
                  const isThinking = isThinkingPlaceholder && isLastMessage;
                  
                  // 最新生成的AI回复使用打字效果（不是占位符，且刚收到响应）
                  const shouldUseTypewriter = isAiMessage && isLastMessage && !activeSending && !isThinkingPlaceholder;

                  return (
                    <React.Fragment key={i}>
                      {/* 时间分隔标记 */}
                      {showTimeSeparator && <TimeSeparator timestamp={timestamp} />}
                      
                      <div className={cn("flex gap-2", role === "user" ? "justify-end" : "justify-start")}>
                        <div className={cn("max-w-[75%] rounded-3xl px-5 py-4 leading-7", role === "user" ? "bg-violet-500 text-white" : "bg-white/[0.06] text-white/75")}>
                          {isThinking ? (
                            <ThinkingIndicator />
                          ) : shouldUseTypewriter ? (
                            <TypewriterText text={content} speed={25} />
                          ) : (
                            content
                          )}
                        </div>
                        {/* 用户消息发送状态 */}
                        {role === "user" && isLastMessage && activeSending && (
                          <div className="flex items-end">
                            <MessageStatus status="sending" />
                          </div>
                        )}
                      </div>
                    </React.Fragment>
                  );
                });
              })()
            ) : (
              <div className="grid h-full place-items-center text-center">
                <div>
                  <div className="text-2xl font-black">{t.archiveChatEmptyTitle}</div>
                  <p className="mt-3 max-w-md text-white/50">{t.archiveChatEmptyDesc}</p>
                  <Button className="mt-6" onClick={() => setPage("upload")}>{t.goGenerate}</Button>
                </div>
              </div>
            )}
          </div>
          <div className="border-t border-white/10 p-5">
            <div className="flex gap-3 rounded-2xl bg-white/[0.05] p-2">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") submitMessage();
                }}
                placeholder={t.askPlaceholder}
                disabled={!active}
                className="flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-white/30"
              />
              <Button onClick={submitMessage} disabled={!active || activeSending}>{activeSending ? <Loader size={16} className="animate-spin" /> : <Send size={16} />}</Button>
            </div>
          </div>
        </section>
      </div>
      <AnimatePresence>{paywall && <Paywall onClose={() => setPaywall(false)} onUnlock={(plan) => startCheckout(plan, () => setPaywall(false))} paidPlan={paidPlan} />}</AnimatePresence>
    </div>
  );
}

function Profile({ setPage, user, archiveItems, onOpenArchive, onOpenArchiveChat }) {
  const { t } = useLang();
  const visibleArchiveItems = archiveItems?.length ? archiveItems : user?.archives?.length ? user.archives : [];
  return (
    <div className="mx-auto max-w-7xl px-6 pb-24 pt-10">
      <div className="mb-8 flex items-end justify-between">
        <div><h1 className="text-4xl font-black">{t.archiveTitle}</h1><p className="mt-2 text-white/55">{t.archiveDesc}</p></div>
        <Button onClick={() => setPage("upload")}><Wand2 size={18} /> {t.newGeneration}</Button>
      </div>
      {visibleArchiveItems.length ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleArchiveItems.map((p, i) => (
            <ArchivePreviewCard key={p.id} item={p} index={i} t={t} onOpenArchive={onOpenArchive} onOpenArchiveChat={onOpenArchiveChat} />
          ))}
        </div>
      ) : (
        <div className="grid min-h-[420px] place-items-center rounded-[2rem] border border-white/10 bg-white/[0.04] p-10 text-center backdrop-blur">
          <div>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-violet-100">
              <Archive size={30} />
            </div>
            <h2 className="mt-5 text-2xl font-black">{t.archiveChatEmptyTitle}</h2>
            <p className="mt-3 max-w-md text-white/50">{t.archiveChatEmptyDesc}</p>
            <Button className="mt-6" onClick={() => setPage("upload")}><Wand2 size={18} /> {t.goGenerate}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Pricing({ paidPlan, startCheckout }) {
  const { t, lang } = useLang();
  const plans = t.plans;
  const selectedPlan = plans[1];
  const L = lang === "zh"
    ? {
        title: "选择解锁方式",
        subtitle: "1 次完整生成包含 5 张肖像、5 个肖像档案额度、完整故事和前世微电影。正式版本可接 Stripe / Apple Pay / Google Pay。",
        singleDesc: "1 次完整生成：5 张肖像 + 5 个档案位",
        packDesc: "3 次完整生成：15 张肖像 + 15 个档案位",
        premiumDesc: "每月 2 次完整生成：10 张肖像 + 10 个档案位",
        best: "最划算",
        continue: "继续",
        safe: "安全支付 · 可随时取消",
        benefits: ["5 张高清肖像 / 次", "5 个肖像档案位 / 次", "完整故事 + Soul Cinema", "AI 前世对话"],
      }
    : {
        title: "Choose your unlock method",
        subtitle: "1 complete generation includes 5 portraits, 5 portrait archive slots, complete stories and Soul Cinema. Production can connect Stripe / Apple Pay / Google Pay.",
        singleDesc: "1 complete generation: 5 portraits + 5 archive slots",
        packDesc: "3 complete generations: 15 portraits + 15 archive slots",
        premiumDesc: "2 complete generations monthly: 10 portraits + 10 archive slots",
        best: "Best deal",
        continue: "Continue",
        safe: "Secure payment · cancel anytime",
        benefits: ["5 HD portraits / generation", "5 portrait archive slots / generation", "Complete stories + Soul Cinema", "AI past-life chat"],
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
          const isPaid = paidPlan?.title === plan.title;
          return (
            <button
              key={plan.title}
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
              <h3 className="text-3xl font-black">{plan.title}</h3>
              <p className="mt-4 text-lg leading-7 text-white/52">{desc}</p>
              <div className="mt-8 text-5xl font-black tracking-tight">{plan.price}</div>
              {isPaid && <div className="absolute bottom-8 right-8 rounded-full bg-emerald-300 px-4 py-2 text-sm font-bold text-slate-950">{t.currentPlan}</div>}
            </button>
          );
        })}
      </section>

      <section className="mt-8 flex flex-col gap-5 rounded-[2rem] border border-white/10 bg-white/[0.055] p-8 shadow-inner shadow-white/5 backdrop-blur-xl md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          <Crown size={36} className="text-rose-400" />
          <div>
            <div className="text-2xl font-black">{selectedPlan.title}</div>
            <div className="mt-1 text-white/50">{L.safe}</div>
          </div>
        </div>
        <Button onClick={() => startCheckout?.(selectedPlan)} className="rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-10 py-4 text-base shadow-[0_0_38px_rgba(244,63,94,.35)]">
          {L.continue} <ChevronRight size={18} />
        </Button>
      </section>

      <section className="mt-10 rounded-[2rem] border border-white/10 bg-white/[0.04] p-6">
        <h2 className="mb-5 text-2xl font-black">{t.freeVsPremium}</h2>
        <div className="grid gap-3">
          {t.planRows.map((row) => (
            <div key={row[0]} className="grid grid-cols-3 rounded-2xl bg-white/[0.04] p-4 text-sm">
              <div className="font-semibold">{row[0]}</div>
              <div className="text-white/45">{row[1]}</div>
              <div className="font-bold text-emerald-200">{row[2]}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Membership({ paidPlan, startCheckout, membership, archiveItems, onBuyCredits, onGenerateAgain, onSaveStyles, onOpenArchive, onOpenArchiveChat }) {
  const { t, lang } = useLang();
  const plans = t.plans;
  const L = lang === "zh"
    ? {
        currentPlan: "当前套餐",
        title: "会员工作台",
        desc: "1 次完整生成包含 5 张肖像和 5 个肖像档案额度。管理肖像生成额度、AI 对话额度、肖像档案额度和专属风格。",
        regenerate: "再次生成",
        buyMore: "购买更多额度",
        choosePackage: "查看全部套餐",
        remaining: "剩余",
        remainingGeneration: "剩余肖像生成额度",
        remainingChat: "剩余 AI 对话额度",
        remainingArchive: "剩余肖像档案额度",
        generationCredits: "肖像生成额度",
        chatCredits: "AI 对话额度",
        cloudArchive: "肖像档案额度",
        exclusiveStyles: "会员专属风格",
        editStyles: "编辑风格",
        saveStyles: "保存风格",
        styleSaved: "风格已保存",
        exclusiveTag: "专属",
        chooseStyleTip: "从 12 种风格中选择适合自己的专属风格",
        saveArchive: "保存到档案",
        styles: ["宫廷", "赛博", "暗黑幻想", "东方古风", "星际", "复古电影", "蒸汽朋克", "水墨国风", "废土末日", "巴洛克", "未来机甲", "北欧神话"],
        sampleRole: "最近档案",
        historicalIdentity: "历史身份",
      }
    : {
        currentPlan: "Current plan",
        title: "Membership dashboard",
        desc: "1 complete generation includes 5 portraits and 5 portrait archive slots. Manage portrait generation credits, AI chat credits, archive slots and exclusive styles.",
        regenerate: "Generate again",
        buyMore: "Buy more credits",
        choosePackage: "View all packages",
        remaining: "Remaining",
        remainingGeneration: "Remaining portrait generation credits",
        remainingChat: "Remaining AI chat credits",
        remainingArchive: "Remaining portrait archive slots",
        generationCredits: "Portrait generation credits",
        chatCredits: "AI chat credits",
        cloudArchive: "Portrait archive slots",
        exclusiveStyles: "Member exclusive styles",
        editStyles: "Edit styles",
        saveStyles: "Save styles",
        styleSaved: "Styles saved",
        exclusiveTag: "Exclusive",
        chooseStyleTip: "Choose your exclusive styles from 12 fixed options",
        saveArchive: "Save to archive",
        styles: ["Royal", "Cyber", "Dark fantasy", "Eastern ancient", "Interstellar", "Retro cinema", "Steampunk", "Ink wash", "Wasteland", "Baroque", "Mecha future", "Norse myth"],
        sampleRole: "Recent archive",
        historicalIdentity: "Historical identity",
      };
  // 会员能力卡显示套餐总能力，不随使用消耗减少。
  const generationCredit = membership?.generation_credit ?? 1;
  const chatCredit = membership?.chat_credit ?? 10;
  const cloudArchiveQuota = membership?.archive_quota ?? 1;
  // 右侧购买卡显示剩余额度，随生成、对话和保存档案变化。
  const remainingGeneration = membership?.remaining_generation ?? generationCredit;
  const remainingChat = membership?.remaining_chat ?? chatCredit;
  const remainingArchive = membership?.remaining_archive ?? cloudArchiveQuota;
  const planName = paidPlan?.title || membership?.plan_type || "single";
  const styles = membership?.available_styles?.length ? membership.available_styles : membership?.styles?.length ? membership.styles : L.styles;
  const selectedStyles = membership?.selected_styles?.length ? membership.selected_styles : [];
  const [editingStyles, setEditingStyles] = useState(false);
  const [styleDrafts, setStyleDrafts] = useState(selectedStyles);
  const [styleSaving, setStyleSaving] = useState(false);
  const [styleMessage, setStyleMessage] = useState("");
  const archiveCards = archiveItems?.length ? archiveItems : [];

  React.useEffect(() => {
    if (!editingStyles) setStyleDrafts(selectedStyles);
  }, [editingStyles, selectedStyles.join("|")]);

  // 切换固定候选风格的选择状态，用户不能编辑风格名称。
  function toggleStyleDraft(style) {
    if (!editingStyles) return;
    setStyleDrafts((current) => current.includes(style) ? current.filter((item) => item !== style) : [...current, style]);
  }

  // 保存用户从 12 种固定候选中选择的会员风格。
  async function saveStyleDrafts() {
    setStyleSaving(true);
    setStyleMessage("");
    try {
      const nextMembership = await onSaveStyles(styleDrafts);
      setStyleDrafts(nextMembership?.selected_styles || styleDrafts);
      setEditingStyles(false);
      setStyleMessage(L.styleSaved);
    } catch (error) {
      setStyleMessage(error.message || (lang === "zh" ? "风格保存失败" : "Failed to save styles"));
    } finally {
      setStyleSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-6 pb-24 pt-10">
      {/* 顶部卡片 */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-900/70 via-fuchsia-900/40 to-rose-900/50 p-8">
          <div className="text-sm text-white/50">{L.currentPlan}</div>
          <h1 className="mt-2 text-4xl font-black">{L.title}</h1>
          <p className="mt-3 text-white/60">{L.desc}</p>

          <div className="mt-6 flex gap-3">
            <Button className="bg-gradient-to-r from-rose-500 to-pink-500" onClick={onGenerateAgain}>{L.regenerate}</Button>
            <Button variant="ghost" onClick={onBuyCredits}>{L.buyMore}</Button>
          </div>
        </div>

        {/* 右侧购买卡 */}
        <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-6">
          <div className="text-lg font-bold">{L.buyMore}</div>
          <div className="mt-1 text-sm text-white/50">{L.choosePackage}</div>

          <div className="mt-6 grid gap-3 rounded-2xl bg-black/30 p-6">
            {[
              [L.remainingGeneration, remainingGeneration],
              [L.remainingChat, remainingChat],
              [L.remainingArchive, remainingArchive],
            ].map(([title, value]) => (
              <div key={title} className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3">
                <div className="text-sm text-white/50">{title}</div>
                <div className="text-2xl font-black">{value}</div>
              </div>
            ))}
          </div>

          <Button className="mt-6 w-full bg-gradient-to-r from-rose-500 to-pink-500" onClick={onBuyCredits}>
            {L.choosePackage}
          </Button>
        </div>
      </div>

      {/* 数据卡 */}
      <div className="mt-6 grid gap-4 md:grid-cols-4">
        {[
          [L.generationCredits, String(generationCredit)],
          [L.chatCredits, String(chatCredit)],
          [L.cloudArchive, String(cloudArchiveQuota)],
          [L.currentPlan, planName],
        ].map(([title, value]) => (
          <div key={title} className="rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-5">
            <div className="text-sm text-white/50">{title}</div>
            <div className="mt-2 text-3xl font-black">{value}</div>
          </div>
        ))}
      </div>

      {/* 风格选择 */}
      <div className="mt-8 rounded-[2rem] border border-white/10 bg-white/[0.04] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black">{L.exclusiveStyles}</h2>
            {editingStyles && <p className="mt-1 text-sm text-white/45">{L.chooseStyleTip}</p>}
          </div>
          <div className="flex gap-2">
            <Button
              variant={editingStyles ? "success" : "ghost"}
              onClick={editingStyles ? saveStyleDrafts : () => setEditingStyles(true)}
              disabled={styleSaving}
            >
              {editingStyles ? (styleSaving ? (lang === "zh" ? "保存中..." : "Saving...") : L.saveStyles) : L.editStyles}
            </Button>
          </div>
        </div>
        {styleMessage && (
          <div className="mb-4 rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-100">{styleMessage}</div>
        )}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {styles.map((s) => {
            const selected = editingStyles ? styleDrafts.includes(s) : selectedStyles.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleStyleDraft(s)}
                className={cn(
                  "flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all",
                  selected
                    ? "border-emerald-300/70 bg-emerald-300/15 text-emerald-50 shadow-[0_0_24px_rgba(45,212,191,.18)]"
                    : editingStyles
                      ? "border-white/10 bg-white/[0.05] text-white/80 hover:border-emerald-300/40 hover:bg-emerald-300/10"
                      : "border-white/10 bg-white/[0.04] text-white/55"
                )}
                disabled={!editingStyles}
              >
                <span className="font-semibold">{s}</span>
                {selected && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/30 bg-emerald-200/15 px-2 py-1 text-xs font-bold text-emerald-100">
                    <Check size={13} />
                    {L.exclusiveTag}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 云端档案 */}
      <div className="mt-8 rounded-[2rem] border border-white/10 bg-white/[0.04] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-black">{L.cloudArchive}</h2>
          <Button variant="ghost">{L.saveArchive}</Button>
        </div>

        {archiveCards.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {archiveCards.map((item, i) => (
              <ArchivePreviewCard key={item.id || i} item={item} index={i} t={t} onOpenArchive={onOpenArchive} onOpenArchiveChat={onOpenArchiveChat} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-white/40">
            <div className="text-lg">{lang === "zh" ? "还没有肖像档案" : "No portrait archives yet"}</div>
            <div className="mt-2 text-sm">{lang === "zh" ? "快去创建你的第一个前世档案吧！" : "Create your first past life archive!"}</div>
          </div>
        )}
      </div>
    </div>
  );
}

// 档案卡片组件，供我的档案和会员中心云端档案共用同一套展示与操作。
function ArchivePreviewCard({ item, index, t, onOpenArchive, onOpenArchiveChat }) {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.04] p-3 backdrop-blur">
      <SafeImage src={item.image} alt={item.name} className="h-72 w-full rounded-[1.5rem] object-cover" />
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-black">{item.name}</h3>
            <p className="text-sm text-white/45">{t.created} {index === 0 ? t.today : "Apr 27"}</p>
          </div>
          <Archive className="text-violet-200" />
        </div>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-white/55">{item.story}</p>
        <div className="mt-5 flex gap-3">
          <Button variant="ghost" className="flex-1" onClick={() => onOpenArchive?.(item)}>{t.view}</Button>
          <Button variant="dark" className="flex-1" onClick={() => onOpenArchiveChat?.(item)}>{t.featureChat}</Button>
        </div>
      </div>
    </div>
  );
}

export default function App({ initialPage = "home" }) {
  const [page, setPage] = useState(initialPage);
  const [unlocked, setUnlocked] = useState(false);
  const [paidPlan, setPaidPlan] = useState(null);
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [packagePlansOpen, setPackagePlansOpen] = useState(false);
  const [afterPay, setAfterPay] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadId, setUploadId] = useState(null);
  const [generatedTask, setGeneratedTask] = useState(null);
  const [selectedPortraitId, setSelectedPortraitId] = useState("");
  const [archiveItems, setArchiveItems] = useState([]);
  const [membership, setMembership] = useState(null);
  const [chatSessions, setChatSessions] = useState([]);
  const [activeChatRole, setActiveChatRole] = useState("罗马骑士");
  const [guestActiveRole, setGuestActiveRole] = useState("");
  const [chatMessagesByRole, setChatMessagesByRole] = useState({});
  const [chatSendingRole, setChatSendingRole] = useState("");
  const [guestChatRoleIds, setGuestChatRoleIds] = useState(() => getStableGuestChatRoleIds());
  const [cinemaTasksByPortrait, setCinemaTasksByPortrait] = useState({});
  const [cinemaGenerating, setCinemaGenerating] = useState(false);
  const [toast, setToast] = useState("");
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadOwnerEmail, setUploadOwnerEmail] = useState("");
  const [lang, setLang] = useState("en");
  const langValue = useMemo(() => ({
    lang,
    setLang,
    t: copy[lang],
    portraits: getPortraits(lang),
    questions: getQuestions(lang),
    chats: getChats(lang),
  }), [lang]);
  React.useEffect(() => {
    setPage(initialPage);
  }, [initialPage]);
  React.useEffect(() => {
    if (user) return;
    setGuestChatRoleIds(getGuestChatRoleIds());
  }, [user?.email]);
  React.useEffect(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("pastlife_user"));
      if (storedUser) setUser(normalizeUser(storedUser));
    } catch {
      setUser(null);
    } finally {
      setAuthReady(true);
    }
  }, []);
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (user) localStorage.setItem("pastlife_user", JSON.stringify(user));
  }, [user]);

  React.useEffect(() => {
    if (!user) return;
    hydrateDashboard();
  }, [user?.email]);

  React.useEffect(() => {
    if (page === "chat" && user) hydrateChat(activeChatRole);
    if ((page === "profile" || page === "membership") && user) hydrateDashboard();
  }, [page, user?.email]);

  // 未登录直接访问会员页时拦截到首页并打开登录弹窗。
  React.useEffect(() => {
    if (!authReady || user || page !== "membership") return;
    setPage("home");
    setAuthOpen(true);
    setToast("请先登录后查看会员中心");
  }, [authReady, user, page]);

  // 刷新会员和档案数据，保持页面与后端状态一致。
  async function hydrateDashboard() {
    try {
      const [membershipData, archiveData] = await Promise.all([fetchMembershipOverview(), fetchArchive()]);
      setMembership(membershipData);
      setArchiveItems((archiveData.items || []).map(normalizeArchiveItem));
      setUser((current) => current ? normalizeUser({ ...current, ...membershipData }) : null);
    } catch (error) {
      setToast("服务暂时不可用，请稍后重试");
    }
  }

  // 初始化指定人物的聊天会话和历史消息。
  async function hydrateChat(roleName = activeChatRole) {
    try {
      const sessions = await fetchChatSessions();
      const items = sessions.items || [];
      const session = items.find((item) => item.role_name === roleName) || items[0];
      if (!session) return;
      setChatSessions(items);
      setActiveChatRole(session.role_name);
      const messages = await fetchChatMessages(session.id);
      setChatMessagesByRole((current) => ({ ...current, [session.role_name]: messages.items || [] }));
    } catch (error) {
      setToast("聊天记录加载失败，请稍后重试");
    }
  }

  // 同步当前生成任务下的全部短片任务，确保已有视频能恢复为播放态。
  const hydrateCinemaTasks = useCallback(async (taskId = generatedTask?.task_id) => {
    if (!taskId) return;
    try {
      const data = await fetchCinemaVideoTasksByGeneration(taskId);
      const nextTasks = {};
      (data.items || []).forEach((task) => {
        nextTasks[task.portrait_index ?? 0] = task;
      });
      setCinemaTasksByPortrait((current) => ({ ...current, ...nextTasks }));
    } catch (error) {
      console.info("短片任务同步失败", error);
    }
  }, [generatedTask?.task_id]);

  // 切换人物聊天窗口，每个人物的历史记录独立加载和展示。
  function selectChatRole(chat) {
    if (!user) setToast("请先登录后解锁该角色聊天");
    requireLogin(async () => {
      const roleName = chat?.roleName || chat?.zhRole || chat?.role || "罗马骑士";
      setActiveChatRole(roleName);
      await hydrateChat(roleName);
    });
  }

  function requireLogin(action) {
    if (user) return action(user);
    setPendingAction(() => action);
    setAuthOpen(true);
  }
  async function login(email, password) {
    if (!validatePasswordRule(password)) {
      setToast("密码至少 8 位，并且必须同时包含字母和数字");
      return;
    }
    try {
      const result = await loginByEmail(email, password);
      const nextUser = normalizeUser(result.user);
      localStorage.setItem("pastlife_user", JSON.stringify(nextUser));
      setUser(nextUser);
      setAuthOpen(false);
      setToast("登录成功");
    } catch (error) {
      setToast(error.message || "账号或密码错误");
      return;
    }
    if (pendingAction) {
      pendingAction(nextUser);
      setPendingAction(null);
    }
  }

  // 注册账号并延续当前待执行动作。
  async function register(email, password, nickname) {
    if (!validatePasswordRule(password)) {
      setToast("密码至少 8 位，并且必须同时包含字母和数字");
      return;
    }
    try {
      const result = await registerByEmail(email, password, nickname);
      const nextUser = normalizeUser(result.user);
      localStorage.setItem("pastlife_user", JSON.stringify(nextUser));
      setUser(nextUser);
      setAuthOpen(false);
      setToast("注册成功");
      if (pendingAction) {
        pendingAction(nextUser);
        setPendingAction(null);
      }
    } catch (error) {
      setToast(error.message || "注册失败，请更换邮箱后重试");
    }
  }

  // 退出当前账号并清理本地页面状态。
  async function logout() {
    try {
      await logoutAccount();
    } catch {
      console.info("退出登录接口未响应，继续清理本地登录态");
    }
    localStorage.removeItem("pastlife_user");
    setUser(null);
    setMembership(null);
    setArchiveItems([]);
    setChatSessions([]);
    setActiveChatRole("罗马骑士");
    setChatMessagesByRole({});
    setCinemaTasksByPortrait({});
    setPaidPlan(null);
    setUnlocked(false);
    setPendingAction(null);
    setAuthOpen(false);
    setPage("home");
    setToast("已退出登录");
  }
  function startCheckout(plan, callback) {
    requireLogin(() => {
      setCheckoutPlan(plan);
      setAfterPay(() => callback || null);
    });
  }

  // 会员中心购买更多额度时先展示全部套餐，再由用户选择具体购买方案。
  function openPackagePlans() {
    requireLogin(() => {
      setPackagePlansOpen(true);
    });
  }

  // 从套餐列表选择方案后复用现有支付确认和套餐购买逻辑。
  function selectPackagePlan(plan) {
    setPackagePlansOpen(false);
    setCheckoutPlan(plan);
    setAfterPay(null);
  }

  // 上传默认照片或用户选择的照片，成功后进入问答流程。
  async function startUpload(file) {
    setUploading(true);
    try {
      const upload = await uploadPhoto(file);
      setUploadId(upload.upload_id);
      setUploadedFile(file || null);
      setUploadOwnerEmail(user?.email || "");
      setPage("questions");
      setToast(file ? "照片上传成功" : "默认照片已载入");
    } catch (error) {
      setToast(error.message || "照片上传失败，请检查后端服务");
    } finally {
      setUploading(false);
    }
  }

  async function startGeneration(answers = []) {
    requireLogin(async (currentUser) => {
      let currentUploadId = uploadId;
      if (currentUploadId && uploadOwnerEmail !== (currentUser?.email || "")) {
        try {
          const upload = await uploadPhoto(uploadedFile);
          currentUploadId = upload.upload_id;
          setUploadId(upload.upload_id);
          setUploadOwnerEmail(currentUser?.email || "");
        } catch (error) {
          setToast(error.message || "照片同步失败，请重新上传");
          setPage("upload");
          return;
        }
      }
      if (!currentUploadId) {
        setToast("请先上传照片");
        setPage("upload");
        return;
      }
      if (getGenerationCreditBalance(membership, currentUser) <= 0) {
        setToast("肖像生成额度不足，请先购买额度");
        setPage("membership");
        return;
      }
      setGeneratedTask(null);
      setSelectedPortraitId("");
      setCinemaTasksByPortrait({});
      setUnlocked(false);
      setPage("generating");
      try {
        const task = await createGenerationTask({
          upload_id: currentUploadId,
          answers,
          locale: lang === "zh" ? "zh-CN" : "en-US",
        });
        setGeneratedTask(task);
        setUnlocked(Boolean(task.is_unlocked));
        pollGenerationTask(task.task_id);
      } catch (error) {
        setPage("questions");
        setToast(error.message || "生成失败，请稍后重试");
      }
    });
  }

  // 轮询人物肖像生成任务，完成后进入预览页。
  async function pollGenerationTask(taskId) {
    if (!taskId) return;
    for (let attempt = 0; attempt < 150; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 800 : 2000));
      try {
        const latestTask = await fetchGenerationTask(taskId);
        setGeneratedTask(latestTask);
        setUnlocked(Boolean(latestTask.is_unlocked));
        if (latestTask.status === "completed") {
          hydrateDashboard();
          return;
        }
        if (latestTask.status === "failed") {
          setPage("questions");
          setToast(latestTask.error_message || "生成失败，请稍后重试");
          return;
        }
      } catch (error) {
        setPage("questions");
        setToast("生成状态查询失败，请稍后重试");
        return;
      }
    }
    setPage("questions");
    setToast("生成时间过长，请稍后在我的档案查看结果");
  }
  function saveArchive(item) {
    requireLogin(() => {
      const archiveItem = { ...item, savedAt: new Date().toISOString() };
      setUser((u) => {
        const archives = [archiveItem, ...(u?.archives || []).filter((x) => x.id !== item.id)].slice(0, 12);
        return { ...u, archives };
      });
      setToast("已保存到档案");
    });
  }

  // 保存肖像成功后同步后端返回的会员额度，保证顶部和会员中心余额即时刷新。
  function updateMembershipSnapshot(nextMembership) {
    if (!nextMembership) return;
    setMembership(nextMembership);
    setUser((current) => current ? normalizeUser({ ...current, ...nextMembership }) : null);
  }

  // 从档案恢复生成任务入口，保证离开结果页后仍可回看并选中对应肖像。
  function openArchiveResult(item) {
    (async () => {
      const roleId = inferArchiveRoleId(item);
      try {
        const task = item?.taskId ? await fetchGenerationTask(item.taskId) : null;
        if (task) {
          setGeneratedTask(task);
          setUnlocked(Boolean(task.is_unlocked));
        } else {
          const role = findRoleByName(item?.name, lang) || { id: roleId, name: item?.name, era: item?.era, story: item?.story, tags: [], image: item?.image };
          setGeneratedTask({
            task_id: item?.taskId,
            status: "completed",
            progress: 100,
            current_step: "生成完成",
            is_unlocked: item?.isUnlocked,
            preview: {
              identity_name: role.name,
              summary: role.story,
              cover_url: role.image,
              portraits: [{ id: role.id, name: role.name, era: role.era, tags: role.tags || [], story: role.story, preview_url: role.image, hd_url: role.image }],
            },
            result: null,
          });
          setUnlocked(Boolean(item?.isUnlocked));
        }
        setSelectedPortraitId(roleId);
        setCinemaTasksByPortrait({});
        setPage("result");
      } catch (error) {
        setToast("档案加载失败，请稍后重试");
      }
    })();
  }

  // 从档案进入聊天页时，选中该档案对应的人物窗口。
  function openArchiveChat(item) {
    (async () => {
      const roleName = getArchiveChatRoleName(item);
      setActiveChatRole(roleName);
      if (user) await hydrateChat(roleName);
      setPage("chat");
    })();
  }

  // 从结果页当前肖像进入聊天页时，保持聊天窗口和当前肖像一致。
  function openResultChatRole(portrait) {
    (async () => {
      const roleName = roleText[portrait?.id]?.zh?.name || findRoleByName(portrait?.name, "zh")?.name || portrait?.name || "罗马骑士";
      setActiveChatRole(roleName);
      if (user) await hydrateChat(roleName);
      setPage("chat");
    })();
  }

  async function unlockCurrentResult() {
    if (!generatedTask?.task_id) return;
    try {
      const task = await unlockGenerationTask(generatedTask.task_id, "mock_payment");
      setGeneratedTask(task);
      setUnlocked(true);
      hydrateDashboard();
      setToast("完整结果已解锁");
    } catch (error) {
      setToast(error.message || "解锁失败，请稍后重试");
    }
  }

  // 为当前肖像创建 15-30 秒动态电影短片任务。
  async function createCinemaClip(portraitIndex = 0, storyboard = {}) {
    requireLogin(async () => {
      if (!generatedTask?.task_id) {
        setToast("请先完成一次前世生成");
        setPage("upload");
        return;
      }
      const existingTask = cinemaTasksByPortrait[portraitIndex];
      if (existingTask?.status === "completed" && existingTask?.video_url) {
        setToast("该肖像已生成短片，可直接播放");
        return;
      }
      if (existingTask?.video_task_id && ["pending", "processing"].includes(existingTask.status)) {
        pollCinemaTask(existingTask.video_task_id, portraitIndex);
        setToast("该肖像短片正在生成中");
        return;
      }
      setCinemaGenerating(true);
      try {
        const task = await createCinemaVideoTask({
          task_id: generatedTask.task_id,
          portrait_index: portraitIndex,
          locale: lang === "zh" ? "zh-CN" : "en-US",
          storyboard_prompt: storyboard.storyboard_prompt || "",
          storyboard_scenes: storyboard.storyboard_scenes || [],
        });
        setCinemaTasksByPortrait((current) => ({ ...current, [portraitIndex]: task }));
        await hydrateCinemaTasks(generatedTask.task_id);
        setToast(task.status === "failed" ? task.error_message || "短片生成失败，请稍后重试" : "动态电影短片已提交，正在生成");
        if (task.video_task_id) {
          pollCinemaTask(task.video_task_id, portraitIndex);
        }
      } catch (error) {
        setToast("短片生成失败，请稍后重试");
      } finally {
        setCinemaGenerating(false);
      }
    });
  }

  // 轮询真实视频任务，直到模型返回成片或失败。
  async function pollCinemaTask(videoTaskId, portraitIndex) {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 2500 : 6000));
      try {
        const latestTask = await fetchCinemaVideoTask(videoTaskId);
        setCinemaTasksByPortrait((current) => ({ ...current, [portraitIndex ?? latestTask.portrait_index ?? 0]: latestTask }));
        if (latestTask.status === "completed") {
          await hydrateCinemaTasks(latestTask.task_id);
          setToast("真实短片已生成");
          return;
        }
        if (latestTask.status === "failed") {
          await hydrateCinemaTasks(latestTask.task_id);
          setToast(latestTask.error_message || "短片生成失败，请稍后重试");
          return;
        }
      } catch (error) {
        setToast("短片状态查询失败，请稍后重试");
        return;
      }
    }
    setToast("短片仍在生成中，请稍后刷新查看");
  }

  async function finishCheckout(plan, paidMembership) {
    setPaidPlan(plan);
    try {
      const nextMembership = paidMembership || await fetchMembershipOverview();
      setMembership(nextMembership);
      setUser((u) => normalizeUser({ ...(u || { email: "" }), ...nextMembership, plan: plan.title }));
      setToast("支付成功，额度已更新");
    } catch (error) {
      setToast(error.message || "支付已完成，会员数据同步失败");
    }
    setCheckoutPlan(null);
    const cb = afterPay;
    setAfterPay(null);
    if (cb) cb(plan);
  }
  async function buyCredits() {
    requireLogin(async () => {
      try {
        const nextMembership = await buyGenerationCredits();
        setMembership(nextMembership);
        setUser((u) => normalizeUser({ ...(u || {}), ...nextMembership }));
        setToast("肖像生成额度购买成功");
      } catch (error) {
        setToast(error.message || "购买额度失败，请稍后重试");
      }
    });
  }

  // 保存会员中心编辑后的专属风格，并同步最新会员概览。
  async function saveMembershipStyles(styles) {
    const nextMembership = await updateMembershipStyles(styles);
    setMembership(nextMembership);
    setToast("会员专属风格已保存");
    return nextMembership;
  }

  // 发送当前人物窗口的聊天消息，避免不同人物之间混用历史记录。
  async function sendChat(content, chat) {
    const allowGuestChat = !user && chat?.guestFree;
    const sendAction = async () => {
      const roleName = chat?.roleName || activeChatRole || "罗马骑士";
      if (!allowGuestChat && getChatCreditBalance(membership, user) <= 0) {
        setToast("AI 对话额度不足，请先购买额度");
        setPage("membership");
        return;
      }
      
      // 乐观更新：先在本地添加用户消息，避免渲染时把旧AI消息显示为"正在思考"
      const now = new Date().toISOString();
      setChatMessagesByRole((current) => {
        const existingMessages = current[roleName] || [];
        return {
          ...current,
          [roleName]: [...existingMessages, { role: "user", content: content, timestamp: now }]
        };
      });
      
      setChatSendingRole(roleName);
      try {
        if (allowGuestChat) {
          const messages = await sendGuestChatMessage(content, lang === "zh" ? "zh-CN" : "en-US", roleName);
          setGuestActiveRole(roleName);
          // Guest聊天API每次只返回最新消息，需要合并到历史消息
          setChatMessagesByRole((current) => {
            const existing = current[roleName] || [];
            // messages.items 包含 [用户消息, AI回复]
            // 用户消息已通过乐观更新添加，只需添加AI回复
            const aiMessage = messages.items?.find(m => m.role === "ai");
            if (aiMessage) {
              return { ...current, [roleName]: [...existing, aiMessage] };
            }
            return { ...current, [roleName]: existing };
          });
          return;
        }
        let sessions = chatSessions;
        if (!sessions.length) {
          const sessionResponse = await fetchChatSessions();
          sessions = sessionResponse.items || [];
          setChatSessions(sessions);
        }
        let session = chat?.archiveId
          ? sessions.find((item) => item.archive_id === chat.archiveId)
          : sessions.find((item) => item.role_name === roleName);
        if (!session) {
          await hydrateChat(roleName);
          const sessionResponse = await fetchChatSessions();
          sessions = sessionResponse.items || [];
          setChatSessions(sessions);
          session = chat?.archiveId
            ? sessions.find((item) => item.archive_id === chat.archiveId)
            : sessions.find((item) => item.role_name === roleName);
          session = session || sessions[0];
        }
        if (!session) return;
        setActiveChatRole(session.role_name);
        const messages = await sendChatMessage(session.id, content, lang === "zh" ? "zh-CN" : "en-US", session.role_name);
        setChatMessagesByRole((current) => ({ ...current, [session.role_name]: messages.items || [] }));
        hydrateDashboard();
      } catch (error) {
        // 发送失败时，移除乐观添加的用户消息
        setChatMessagesByRole((current) => {
          const existingMessages = current[roleName] || [];
          return {
            ...current,
            [roleName]: existingMessages.slice(0, -1)
          };
        });
        setToast(error.message || "消息发送失败，请稍后重试");
      } finally {
        setChatSendingRole("");
      }
    };
    if (allowGuestChat) {
      await sendAction();
      return;
    }
    requireLogin(sendAction);
  }
  const hasPackageBalance = getGenerationCreditBalance(membership, user) > 0;
  // 页面内容不要缓存，避免保存档案等跨页面回调使用旧闭包导致额度不刷新。
  let content = <Home setPage={setPage} />;
  if (page === "home") content = <Home setPage={setPage} />;
  if (page === "upload") content = <UploadStep onSamplePhoto={() => startUpload()} onChooseFile={startUpload} uploading={uploading} />;
  if (page === "questions") content = <Questions setPage={setPage} onGenerate={startGeneration} />;
  if (page === "generating") content = <Generating setPage={setPage} generatedResult={generatedTask} />;
  if (page === "preview") content = <Preview setPage={setPage} unlocked={unlocked} setUnlocked={setUnlocked} paidPlan={paidPlan} startCheckout={startCheckout} onUnlockCurrent={unlockCurrentResult} onSaveArchive={saveArchive} generatedTask={generatedTask} hasPackageBalance={hasPackageBalance} />;
  if (page === "result") content = <Result setPage={setPage} unlocked={unlocked} paidPlan={paidPlan} startCheckout={startCheckout} onSaveArchive={saveArchive} onMembershipUpdate={updateMembershipSnapshot} onMembershipRefresh={hydrateDashboard} generatedTask={generatedTask} selectedPortraitId={selectedPortraitId} onOpenChatRole={openResultChatRole} cinemaTasksByPortrait={cinemaTasksByPortrait} cinemaGenerating={cinemaGenerating} onCreateCinema={createCinemaClip} onHydrateCinemaTasks={hydrateCinemaTasks} hasPackageBalance={hasPackageBalance} />;
  if (page === "chat") content = <Chat setPage={setPage} user={user} archiveItems={archiveItems} guestChatRoleIds={guestChatRoleIds} unlocked={unlocked} paidPlan={paidPlan} startCheckout={startCheckout} chatSessions={chatSessions} activeChatRole={activeChatRole} guestActiveRole={guestActiveRole} setGuestActiveRole={setGuestActiveRole} chatMessagesByRole={chatMessagesByRole} onSelectChat={selectChatRole} onSendChat={sendChat} chatSendingRole={chatSendingRole} />;
  if (page === "profile") content = <Profile setPage={setPage} user={user} archiveItems={archiveItems} onOpenArchive={openArchiveResult} onOpenArchiveChat={openArchiveChat} />;
  if (page === "pricing") content = <Pricing paidPlan={paidPlan} startCheckout={startCheckout} />;
  if (page === "membership") content = <Membership paidPlan={paidPlan} startCheckout={startCheckout} membership={membership} archiveItems={archiveItems} onBuyCredits={openPackagePlans} onGenerateAgain={() => setPage("upload")} onSaveStyles={saveMembershipStyles} onOpenArchive={openArchiveResult} onOpenArchiveChat={openArchiveChat} />;
  return (
    <LangContext.Provider value={langValue}>
      <Shell page={page} setPage={setPage} user={user} onLogin={() => setAuthOpen(true)} onLogout={logout}>{content}</Shell>
      <AnimatePresence>{packagePlansOpen && <PackagePlansDialog onClose={() => setPackagePlansOpen(false)} onSelectPlan={selectPackagePlan} paidPlan={paidPlan} />}</AnimatePresence>
      <AnimatePresence>{checkoutPlan && <PaymentDialog plan={checkoutPlan} onClose={() => setCheckoutPlan(null)} onSuccess={finishCheckout} />}</AnimatePresence>
      <AnimatePresence>{authOpen && <AuthDialog onClose={() => setAuthOpen(false)} onLogin={login} onRegister={register} />}</AnimatePresence>
      <AnimatePresence>{toast && <ToastNotice toast={toast} onClose={() => setToast("")} />}</AnimatePresence>
    </LangContext.Provider>
  );
}
