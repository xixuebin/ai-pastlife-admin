"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { Loader } from 'lucide-react';

// 首屏模块（立即导入）
import Shell from './modules/Shell';

// 非首屏模块（动态导入）
const Home = lazy(() => import('./modules/Home'));
const Upload = lazy(() => import('./modules/Upload'));
const Questions = lazy(() => import('./modules/Questions'));
const Generating = lazy(() => import('./modules/Generating'));
const Preview = lazy(() => import('./modules/Preview'));
const Result = lazy(() => import('./modules/Result'));
const Chat = lazy(() => import('./modules/Chat'));
const Profile = lazy(() => import('./modules/Profile'));
const Pricing = lazy(() => import('./modules/Pricing'));
const Membership = lazy(() => import('./modules/Membership'));
const Archive = lazy(() => import('./modules/Archive'));

// API hooks
import { useUser, useMembership, useArchive, useChatSessions, useGenerationTask } from '../../lib/use-api';

// 加载fallback组件
function LoadingFallback() {
  return (
    <div className="grid min-h-[500px] place-items-center">
      <div className="flex items-center gap-3 text-white/50">
        <Loader size={20} className="animate-spin" />
        <span>加载中...</span>
      </div>
    </div>
  );
}

// 语言配置
const translations = {
  zh: {
    navHome: '首页',
    navArchive: '档案',
    navChat: '聊天',
    navMembership: '会员',
    startJourney: '开始我的旅程',
    heroTitle: '揭示你的前世身份',
    heroDesc: '上传一张照片，回答七个问题，生成电影级前世肖像',
    uploadTitle: '上传照片',
    generating: '正在生成...',
    previewTitle: '预览结果',
    resultTitle: '完整结果',
    chatTitle: '聊天记录',
    archiveTitle: '我的档案',
    membershipTitle: '会员中心',
    pricingTitle: '价格',
    toastSaved: '已保存',
    toastError: '操作失败',
    currentPlan: '当前套餐',
    upgradeNow: '立即升级',
    goGenerate: '开始生成',
    newGeneration: '新生成',
    chatInputPlaceholder: '输入消息...',
    plans: [
      { title: '单次解锁', price: '$9.99' },
      { title: 'Premium会员', price: '$19.99/月' },
      { title: '5次套餐', price: '$33.99' },
    ],
  },
  en: {
    navHome: 'Home',
    navArchive: 'Archive',
    navChat: 'Chat',
    navMembership: 'Membership',
    startJourney: 'Start My Journey',
    heroTitle: 'Reveal Your Past Life',
    heroDesc: 'Upload a photo, answer 7 questions, generate cinematic portraits',
    uploadTitle: 'Upload Photo',
    generating: 'Generating...',
    previewTitle: 'Preview',
    resultTitle: 'Full Result',
    chatTitle: 'Chat History',
    archiveTitle: 'My Archive',
    membershipTitle: 'Membership',
    pricingTitle: 'Pricing',
    toastSaved: 'Saved',
    toastError: 'Failed',
    currentPlan: 'Current plan',
    upgradeNow: 'Upgrade now',
    goGenerate: 'Start generate',
    newGeneration: 'New',
    chatInputPlaceholder: 'Type message...',
    plans: [
      { title: 'Single unlock', price: '$9.99' },
      { title: 'Premium member', price: '$19.99/mo' },
      { title: '5-pack', price: '$33.99' },
    ],
  },
};

// 示例肖像数据（fallback）
const examplePortraits = [
  { id: 'roman_knight', name: '罗马骑士', era: '公元前27年', image: '/portraits/roman-knight.webp' },
  { id: 'qin_general', name: '秦朝将军', era: '公元前221年', image: '/portraits/qin-general.webp' },
  { id: 'song_scholar', name: '宋朝书生', era: '公元960年', image: '/portraits/song-scholar.webp' },
];

/**
 * 重构后的主组件 - 真实API版本
 * 
 * 特性：
 * - React.lazy动态导入
 * - SWR缓存API调用
 * - 真实后端交互
 * - 核心状态管理
 */
export default function PastlifePrototype() {
  // 核心状态
  const [page, setPage] = useState('home');
  const [lang, setLang] = useState('zh');
  const [toast, setToast] = useState('');
  
  // 流程状态
  const [uploadedPhoto, setUploadedPhoto] = useState(null);
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [taskId, setTaskId] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  
  // 会员状态
  const [paidPlan, setPaidPlan] = useState(null);
  
  // 聊天状态
  const [activeChatRole, setActiveChatRole] = useState('罗马骑士');
  const [chatMessagesByRole, setChatMessagesByRole] = useState({});
  
  // API hooks（SWR缓存）
  const { user, isLoading: userLoading, mutate: mutateUser } = useUser();
  const { membership, isLoading: membershipLoading, mutate: mutateMembership } = useMembership();
  const { archive, isLoading: archiveLoading, mutate: mutateArchive } = useArchive();
  const { sessions, isLoading: sessionsLoading, mutate: mutateSessions } = useChatSessions();
  const { task, isLoading: taskLoading } = useGenerationTask(taskId);
  
  // 语言对象
  const t = translations[lang] || translations.zh;
  const portraits = examplePortraits;
  
  // API Base URL
  const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://8.219.165.167:8000';
  
  // Toast自动关闭
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 2200);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  
  // 图片上传函数
  const uploadPhoto = useCallback(async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/api/uploads/photo`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('上传失败');
      }
      
      const result = await response.json();
      setUploadedPhoto(result.upload_id);
      setToast(lang === 'zh' ? '上传成功' : 'Upload success');
      
      return result;
    } catch (error) {
      setToast(lang === 'zh' ? '上传失败' : 'Upload failed');
      console.error('Upload error:', error);
      throw error;
    }
  }, [API_BASE, lang]);
  
  // 真实API调用函数
  const apiCall = useCallback(async (endpoint, options = {}) => {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: '请求失败' }));
      throw new Error(error.message || '请求失败');
    }
    
    return response.json();
  }, [API_BASE]);
  
  // 真实支付流程
  const startCheckout = useCallback(async (plan) => {
    try {
      // 调用支付API创建订单
      const result = await apiCall('/api/payment/mock-checkout', {
        method: 'POST',
        body: JSON.stringify({ plan_id: plan.id || plan.title }),
      });
      
      // 更新会员状态
      mutateMembership();
      mutateUser();
      
      setPaidPlan(plan);
      setUnlocked(true);
      setToast(lang === 'zh' ? '支付处理中...' : 'Processing payment...');
      
      // 模拟支付成功（真实环境需要支付回调）
      setTimeout(() => {
        setToast(lang === 'zh' ? '解锁成功' : 'Unlocked successfully');
      }, 2000);
    } catch (error) {
      setToast(lang === 'zh' ? '支付失败' : 'Payment failed');
      console.error('Payment error:', error);
    }
  }, [apiCall, mutateMembership, mutateUser, lang]);
  
  // 真实生成流程
  const startGeneration = useCallback(async () => {
    setPage('generating');
    
    try {
      // 调用生成API创建任务
      const result = await apiCall('/api/generation/tasks', {
        method: 'POST',
        body: JSON.stringify({
          photo: uploadedPhoto,
          questions: selectedQuestions,
        }),
      });
      
      // 设置任务ID，开始轮询任务状态
      setTaskId(result.task_id);
      
      // 等待任务完成
      // useGenerationTask hook会自动轮询，当task.status === 'completed'时跳转
    } catch (error) {
      setToast(lang === 'zh' ? '生成失败' : 'Generation failed');
      setPage('upload');
      console.error('Generation error:', error);
    }
  }, [apiCall, uploadedPhoto, selectedQuestions, lang]);
  
  // 监听任务完成状态
  useEffect(() => {
    if (task && task.status === 'completed' && page === 'generating') {
      setPage('preview');
    }
  }, [task, page]);
  
  // 真实档案保存
  const onSaveArchive = useCallback(async (item) => {
    try {
      // 调用档案API保存
      await apiCall('/api/archive', {
        method: 'POST',
        body: JSON.stringify({ portrait_id: item.id }),
      });
      
      // 更新档案列表
      mutateArchive();
      
      setToast(t.toastSaved);
    } catch (error) {
      setToast(t.toastError);
      console.error('Save archive error:', error);
    }
  }, [apiCall, mutateArchive, t]);
  
  // 真实聊天发送
  const onSendChat = useCallback(async (text, role) => {
    const roleName = role?.roleName || role?.name || activeChatRole;
    
    try {
      // 添加用户消息到本地状态
      setChatMessagesByRole(prev => ({
        ...prev,
        [roleName]: [...(prev[roleName] || []), { role: 'user', content: text, timestamp: new Date() }],
      }));
      
      // 调用聊天API（guest端点，无需session）
      const result = await apiCall('/api/chat/guest/messages', {
        method: 'POST',
        body: JSON.stringify({
          role_name: roleName,
          message: text,
        }),
      });
      
      // 添加AI回复
      setChatMessagesByRole(prev => ({
        ...prev,
        [roleName]: [...(prev[roleName] || []), { role: 'ai', content: result.reply, timestamp: new Date() }],
      }));
    } catch (error) {
      // 添加错误提示
      setChatMessagesByRole(prev => ({
        ...prev,
        [roleName]: [...(prev[roleName] || []), { role: 'ai', content: '抱歉，回复失败了...', timestamp: new Date() }],
      }));
      console.error('Chat error:', error);
    }
  }, [apiCall, activeChatRole]);
  
  // Props传递给各模块
  const commonProps = { t, lang, setLang, setPage, user: user || null, setUser: mutateUser };
  
  const homeProps = { ...commonProps, startGeneration: () => setPage('upload') };
  const uploadProps = {
    ...commonProps,
    uploadedPhoto,
    setUploadedPhoto,
    onSamplePhoto: async () => {
      // 使用示例图片
      setUploadedPhoto('sample_roman_knight');
      setToast(lang === 'zh' ? '已选择示例图片' : 'Sample photo selected');
    },
    onChooseFile: async (file) => {
      if (file) {
        try {
          await uploadPhoto(file);
        } catch (error) {
          console.error('Upload failed:', error);
        }
      }
    },
    onNext: () => setPage('questions'),
    uploading: false,
  };
  const questionsProps = {
    ...commonProps,
    selectedQuestions,
    setSelectedQuestions,
    onNext: startGeneration,
  };
  const generatingProps = {
    ...commonProps,
    generatedTask: task,
    progress: task?.progress || 0,
  };
  const previewProps = {
    ...commonProps,
    generatedTask: task,
    unlocked,
    setUnlocked,
    paidPlan: membership?.plan || paidPlan,
    startCheckout,
    onUnlockCurrent: () => setUnlocked(true),
    onSaveArchive,
    portraits: task?.preview?.portraits || portraits,
    hasPackageBalance: membership?.credits > 0,
  };
  const resultProps = {
    ...commonProps,
    generatedTask: task,
    unlocked,
    paidPlan: membership?.plan || paidPlan,
    startCheckout,
    onSaveArchive,
    portraits: task?.preview?.portraits || portraits,
    selectedPortraitId: (task?.preview?.portraits || portraits)[0]?.id,
    hasPackageBalance: membership?.credits > 0,
  };
  const chatProps = {
    ...commonProps,
    archiveItems: archive || [],
    activeChatRole,
    setActiveChatRole,
    chatMessagesByRole,
    onSendChat,
    unlocked,
    paidPlan: membership?.plan || paidPlan,
    startCheckout,
  };
  const profileProps = {
    ...commonProps,
    archiveItems: archive || [],
    onOpenArchive: (item) => setPage('archive'),
  };
  const pricingProps = { ...commonProps, paidPlan: membership?.plan || paidPlan, startCheckout };
  const membershipProps = {
    ...commonProps,
    paidPlan: membership?.plan || paidPlan,
    membership: membership || null,
    archiveItems: archive || [],
    startCheckout,
  };
  const archiveProps = {
    ...commonProps,
    archiveItem: null, // 由Profile页面传递
    onOpenChat: (role) => {
      setActiveChatRole(role);
      setPage('chat');
    },
  };

  return (
    <Shell
      page={page}
      setPage={setPage}
      user={user}
      lang={lang}
      setLang={setLang}
      t={t}
    >
      <AnimatePresence mode="wait">
        <Suspense fallback={<LoadingFallback />}>
          {page === 'home' && <Home {...homeProps} />}
          {page === 'upload' && <Upload {...uploadProps} />}
          {page === 'questions' && <Questions {...questionsProps} />}
          {page === 'generating' && <Generating {...generatingProps} />}
          {page === 'preview' && <Preview {...previewProps} />}
          {page === 'result' && <Result {...resultProps} />}
          {page === 'chat' && <Chat {...chatProps} />}
          {page === 'profile' && <Profile {...profileProps} />}
          {page === 'pricing' && <Pricing {...pricingProps} />}
          {page === 'membership' && <Membership {...membershipProps} />}
          {page === 'archive' && <Archive {...archiveProps} />}
        </Suspense>
      </AnimatePresence>
      
      {/* Toast提示 */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 right-4 z-50 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </Shell>
  );
}