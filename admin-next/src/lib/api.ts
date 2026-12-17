export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("davai_admin_token");
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("davai_admin_token", token);
  else localStorage.removeItem("davai_admin_token");
}

export async function apiFetch<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown } = {}
): Promise<{ ok: boolean; status: number; data: T }> {
  const token = getToken();
  const res = await fetch(path, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "X-Admin-Token": token } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  let data = {} as T;
  try {
    data = (await res.json()) as T;
  } catch {
    // ignore empty body
  }
  return { ok: res.ok, status: res.status, data };
}

export function fmtDate(s?: string | null): string {
  if (!s) return "—";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  program?: string;
  school?: string;
  plan: "free" | "pro" | "pro_max";
  homework_count?: number;
  created_at?: string;
}

export interface HomeworkItem {
  id: string;
  title: string;
  subject: string;
  due_date: string;
  due_time?: string;
  priority: "high" | "medium" | "low";
  status: "pending" | "in_progress" | "done";
  student_name?: string;
  student_email?: string;
}

export interface PaymentItem {
  id: string;
  sender_name: string;
  sender_ref?: string;
  plan_id: string;
  user_email?: string;
  status: "pending" | "approved" | "rejected";
  created_at?: string;
}

export interface PromoCode {
  id: string;
  code: string;
  plan: string;
  used_at?: string | null;
  used_by?: string | null;
  created_at?: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "success" | "promo";
  active: number;
  created_at?: string;
}

export interface ChatLogItem {
  id: string;
  user_email?: string;
  mode: string;
  prompt: string;
  response?: string;
  source?: string;
  created_at?: string;
}

export interface DeviceLogItem {
  id: string;
  device_id?: string;
  user_email?: string;
  user_name?: string;
  device_model?: string;
  os?: string;
  platform?: string;
  ip?: string;
  country?: string;
  region?: string;
  city?: string;
  hits: number;
  last_seen?: string;
}

export interface AIModelOption {
  id: string;
  label: string;
}

export interface AIConfigData {
  base_url: string;
  api_key?: string;
  api_key_set: boolean;
  api_key_hint?: string;
  active_model: string;
  max_tokens: number;
  free_limit: number;
  pro_limit: number;
  promax_limit: number;
  models: AIModelOption[];
}
