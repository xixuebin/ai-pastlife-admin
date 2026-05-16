type AdminQueryParams = {
  keyword?: string;
  status?: string;
  limit?: number;
};

type AdminRecord = Record<string, string | number | boolean | null | undefined>;

type AdminUser = {
  id: number;
  username: string;
  role: string;
};

export function getAdminToken(): string;
export function clearAdminSession(): void;
export function loginAdmin(username: string, password: string): Promise<{ admin: AdminUser; expires_at: string; token: string }>;
export function fetchAdminMe(): Promise<{ admin: AdminUser }>;
export function fetchAdminOverview(): Promise<{ database?: { url?: string }; metrics: Record<string, number> }>;
export function fetchAdminUsers(params?: AdminQueryParams): Promise<{ items: AdminRecord[] }>;
export function fetchAdminGenerationTasks(params?: AdminQueryParams): Promise<{ items: AdminRecord[] }>;
export function fetchAdminVideoTasks(params?: AdminQueryParams): Promise<{ items: AdminRecord[] }>;
export function fetchAdminArchives(params?: AdminQueryParams): Promise<{ items: AdminRecord[] }>;
export function fetchAdminChatSessions(params?: AdminQueryParams): Promise<{ items: AdminRecord[] }>;
