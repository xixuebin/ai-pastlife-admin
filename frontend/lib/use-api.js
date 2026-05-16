import useSWR from 'swr';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

// Fetcher函数
const fetcher = async (url) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_BASE_URL}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });
  
  if (!response.ok) {
    throw new Error('API request failed');
  }
  
  return response.json();
};

// 缓存配置
const swrConfig = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  dedupingInterval: 60000, // 1分钟内去重请求
  errorRetryCount: 3,
  errorRetryInterval: 5000,
};

// 用户信息缓存
export function useUser() {
  const { data, error, mutate } = useSWR('/api/users/me', fetcher, {
    ...swrConfig,
    refreshInterval: 300000, // 5分钟刷新
  });
  
  return {
    user: data,
    isLoading: !error && !data,
    isError: error,
    mutate
  };
}

// 会员信息缓存
export function useMembership() {
  const { data, error, mutate } = useSWR('/api/membership/overview', fetcher, {
    ...swrConfig,
    refreshInterval: 900000, // 15分钟刷新
  });
  
  return {
    membership: data,
    isLoading: !error && !data,
    isError: error,
    mutate
  };
}

// 档案列表缓存
export function useArchive() {
  const { data, error, mutate } = useSWR('/api/archive', fetcher, {
    ...swrConfig,
    refreshInterval: 600000, // 10分钟刷新
  });
  
  return {
    archive: data || [],
    isLoading: !error && !data,
    isError: error,
    mutate
  };
}

// 聊天会话缓存
export function useChatSessions() {
  const { data, error, mutate } = useSWR('/api/chat/sessions', fetcher, {
    ...swrConfig,
    refreshInterval: 300000, // 5分钟刷新
  });
  
  return {
    sessions: data || [],
    isLoading: !error && !data,
    isError: error,
    mutate
  };
}

// 聊天消息缓存
export function useChatMessages(sessionId) {
  const { data, error, mutate } = useSWR(
    sessionId ? `/api/chat/sessions/${sessionId}/messages` : null,
    fetcher,
    swrConfig
  );
  
  return {
    messages: data || [],
    isLoading: !error && !data,
    isError: error,
    mutate
  };
}

// 生成任务缓存
export function useGenerationTask(taskId) {
  const { data, error, mutate } = useSWR(
    taskId ? `/api/generation/tasks/${taskId}` : null,
    fetcher,
    {
      ...swrConfig,
      refreshInterval: 5000, // 5秒刷新（任务进行中）
    }
  );
  
  return {
    task: data,
    isLoading: !error && !data,
    isError: error,
    mutate
  };
}

// 视频任务缓存
export function useCinemaVideoTask(videoTaskId) {
  const { data, error, mutate } = useSWR(
    videoTaskId ? `/api/cinema/tasks/${videoTaskId}` : null,
    fetcher,
    {
      ...swrConfig,
      refreshInterval: 5000, // 5秒刷新（视频生成中）
    }
  );
  
  return {
    videoTask: data,
    isLoading: !error && !data,
    isError: error,
    mutate
  };
}

// 预加载用户数据
export function preloadUserData() {
  return Promise.all([
    fetcher('/api/user/me'),
    fetcher('/api/membership/overview'),
    fetcher('/api/archive'),
  ]);
}

export { swrConfig };