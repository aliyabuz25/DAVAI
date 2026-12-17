"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Menu,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import {
  AdminUser,
  AIConfigData,
  AIModelOption,
  AnnouncementItem,
  apiFetch,
  ChatLogItem,
  DeviceLogItem,
  fmtDate,
  getToken,
  HomeworkItem,
  PaymentItem,
  PromoCode,
  setToken,
} from "@/lib/api";
import { AdminTab, NAV_ITEMS, Sidebar } from "@/components/Sidebar";
import { DataTable } from "@/components/DataTable";
import { Offcanvas } from "@/components/Offcanvas";

const inputCls =
  "w-full bg-zinc-900 border border-white/10 rounded-md px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-white/35";
const labelCls =
  "block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5";
const btnPrimaryCls =
  "inline-flex items-center gap-1.5 bg-zinc-50 text-zinc-950 font-semibold text-xs px-3 py-1.5 rounded-md hover:opacity-90 cursor-pointer disabled:opacity-50";
const btnGhostCls =
  "inline-flex items-center gap-1.5 bg-zinc-900 text-zinc-300 border border-white/10 font-medium text-xs px-3 py-1.5 rounded-md hover:bg-zinc-800 hover:text-white cursor-pointer";
const btnDangerCls =
  "inline-flex items-center gap-1 bg-red-500/10 text-red-400 border border-red-500/25 font-medium text-xs px-2.5 py-1 rounded-md hover:bg-red-500/20 cursor-pointer";
const cardCls =
  "bg-white/[0.015] border border-white/[0.07] rounded-xl overflow-hidden";

function Badge({
  text,
  tone = "zinc",
}: {
  text: string;
  tone?: "zinc" | "blue" | "purple" | "amber" | "green" | "red" | "pink";
}) {
  const tones = {
    zinc: "bg-white/[0.06] text-zinc-300 border-white/10",
    blue: "bg-blue-500/10 text-blue-300 border-blue-500/20",
    purple: "bg-purple-500/10 text-purple-300 border-purple-500/25",
    amber: "bg-amber-500/10 text-amber-300 border-amber-500/20",
    green: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    red: "bg-red-500/10 text-red-300 border-red-500/20",
    pink: "bg-pink-500/10 text-pink-300 border-pink-500/20",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${tones[tone]}`}
    >
      {text}
    </span>
  );
}

export default function AdminDashboardPage() {
  const [adminUser, setAdminUser] = useState("admin");
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2500);
  }, []);

  // Data states
  const [stats, setStats] = useState<Record<string, unknown>>({});
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [paySettings, setPaySettings] = useState<Record<string, string>>({});
  const [codes, setCodes] = useState<PromoCode[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [prompts, setPrompts] = useState<Record<string, string>>({
    ib: "",
    ielts: "",
    tok: "",
    ee: "",
    general: "",
  });
  const [chatLogs, setChatLogs] = useState<ChatLogItem[]>([]);
  const [devices, setDevices] = useState<DeviceLogItem[]>([]);
  const [devSummary, setDevSummary] = useState({ total: 0, mobile: 0, cities: 0, countries: 0 });
  const [devSearch, setDevSearch] = useState("");
  const [siteCfg, setSiteCfg] = useState<Record<string, string>>({});
  const [rateLogs, setRateLogs] = useState<
    { key: string; count: number; plan: string; reset_in: number }[]
  >([]);

  // AI Config states
  const [aiCfg, setAiCfg] = useState<AIConfigData>({
    base_url: "",
    api_key: "",
    api_key_set: false,
    active_model: "davai",
    max_tokens: 800,
    free_limit: 15,
    pro_limit: 60,
    promax_limit: 150,
    models: [],
  });
  const [showKey, setShowKey] = useState(false);
  const [modelOptions, setModelOptions] = useState<AIModelOption[]>([]);
  const [customModel, setCustomModel] = useState("");
  const [modelsStatus, setModelsStatus] = useState("");
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");

  // Announcement form
  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annType, setAnnType] = useState<"info" | "warning" | "success" | "promo">("info");

  // Offcanvas: User
  const [userDrawerOpen, setUserDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<{
    id: string;
    name: string;
    email: string;
    program: string;
    school: string;
    plan: "free" | "pro" | "pro_max";
    password: string;
  }>({
    id: "",
    name: "",
    email: "",
    program: "IB",
    school: "",
    plan: "free",
    password: "",
  });

  // Offcanvas: Promo Code
  const [codeDrawerOpen, setCodeDrawerOpen] = useState(false);
  const [codePlan, setCodePlan] = useState("pro");
  const [codeCount, setCodeCount] = useState("5");

  // Loaders
  const loadDashboard = useCallback(async () => {
    const res = await apiFetch<Record<string, unknown>>("/admin/api/stats");
    if (res.ok) setStats(res.data);
  }, []);

  const loadUsers = useCallback(async () => {
    const res = await apiFetch<{ users: AdminUser[] }>("/admin/api/users");
    if (res.ok) setUsers(res.data.users || []);
  }, []);

  const loadHomework = useCallback(async () => {
    const res = await apiFetch<{ homework: HomeworkItem[] }>("/admin/api/homework");
    if (res.ok) setHomework(res.data.homework || []);
  }, []);

  const loadPayments = useCallback(async () => {
    const [pRes, sRes] = await Promise.all([
      apiFetch<{ payments: PaymentItem[] }>("/admin/api/payments"),
      apiFetch<Record<string, string>>("/admin/api/payment-settings"),
    ]);
    if (pRes.ok) setPayments(pRes.data.payments || []);
    if (sRes.ok) setPaySettings(sRes.data || {});
  }, []);

  const loadCodes = useCallback(async () => {
    const res = await apiFetch<{ codes: PromoCode[] }>("/admin/api/codes");
    if (res.ok) setCodes(res.data.codes || []);
  }, []);

  const loadAnnouncements = useCallback(async () => {
    const res = await apiFetch<{ announcements: AnnouncementItem[] }>("/admin/api/announcements");
    if (res.ok) setAnnouncements(res.data.announcements || []);
  }, []);

  const loadPrompts = useCallback(async () => {
    const res = await apiFetch<{ prompts: { mode: string; prompt: string }[] }>("/admin/api/prompts");
    if (res.ok) {
      const map: Record<string, string> = { ib: "", ielts: "", tok: "", ee: "", general: "" };
      (res.data.prompts || []).forEach((p) => {
        map[p.mode] = p.prompt;
      });
      setPrompts(map);
    }
  }, []);

  const loadChatLogs = useCallback(async () => {
    const res = await apiFetch<{ logs: ChatLogItem[] }>("/admin/api/chat-logs");
    if (res.ok) setChatLogs(res.data.logs || []);
  }, []);

  const loadDevices = useCallback(async (q = "") => {
    const url = "/admin/api/devices" + (q ? `?q=${encodeURIComponent(q)}` : "");
    const res = await apiFetch<{
      devices: DeviceLogItem[];
      summary: { total: number; mobile: number; cities: number; countries: number };
    }>(url);
    if (res.ok) {
      setDevices(res.data.devices || []);
      setDevSummary(res.data.summary || { total: 0, mobile: 0, cities: 0, countries: 0 });
    }
  }, []);

  const loadSiteConfig = useCallback(async () => {
    const res = await apiFetch<Record<string, string>>("/admin/api/site-config");
    if (res.ok) setSiteCfg(res.data || {});
  }, []);

  const fetchAIModels = useCallback(
    async (baseUrl: string, apiKey: string, hasSavedKey: boolean, manual: boolean) => {
      if (!baseUrl.trim()) {
        if (manual) setModelsStatus("Enter Base URL first.");
        return;
      }
      if (!apiKey.trim() && !hasSavedKey) {
        if (manual) setModelsStatus("Enter API Key first.");
        return;
      }
      setModelsStatus("Fetching models from API...");
      const res = await apiFetch<{ ok: boolean; models: AIModelOption[]; error?: string }>(
        "/admin/api/ai-models",
        {
          method: "POST",
          body: {
            base_url: baseUrl.trim(),
            ...(apiKey.trim() ? { api_key: apiKey.trim() } : {}),
          },
        }
      );
      if (res.ok && res.data.ok && res.data.models?.length > 0) {
        setModelOptions(res.data.models);
        setModelsStatus(`${res.data.models.length} models loaded from API`);
      } else {
        setModelsStatus(`Could not load models: ${res.data.error || "No models returned"}`);
      }
    },
    []
  );

  const loadSettings = useCallback(async () => {
    const res = await apiFetch<AIConfigData>("/admin/api/ai-config");
    if (!res.ok) return;
    const d = res.data;
    setAiCfg({
      base_url: d.base_url || "",
      api_key: d.api_key || "",
      api_key_set: !!d.api_key_set,
      api_key_hint: d.api_key_hint || "",
      active_model: d.active_model || "davai",
      max_tokens: d.max_tokens || 800,
      free_limit: d.free_limit || 15,
      pro_limit: d.pro_limit || 60,
      promax_limit: d.promax_limit || 150,
      models: d.models || [],
    });
    setModelOptions(d.models || []);
    setCustomModel(d.active_model || "");
    if (d.base_url && d.api_key_set) {
      fetchAIModels(d.base_url, d.api_key || "", true, false);
    }
  }, [fetchAIModels]);

  const loadRateLogs = useCallback(async () => {
    const res = await apiFetch<{ entries: { key: string; count: number; plan: string; reset_in: number }[] }>(
      "/admin/api/logs"
    );
    if (res.ok) setRateLogs(res.data.entries || []);
  }, []);

  // Auth check
  useEffect(() => {
    if (!getToken()) {
      window.location.href = "/admin/login/";
      return;
    }
    apiFetch<{ username: string }>("/admin/api/me").then((res) => {
      if (!res.ok) {
        window.location.href = "/admin/login/";
        return;
      }
      setAdminUser(res.data.username || "admin");
      loadDashboard();
    });
  }, [loadDashboard]);

  // Tab switch data loading
  useEffect(() => {
    const map: Record<AdminTab, () => void> = {
      dashboard: loadDashboard,
      users: loadUsers,
      homework: loadHomework,
      payments: loadPayments,
      codes: loadCodes,
      announcements: loadAnnouncements,
      prompts: loadPrompts,
      chatlogs: loadChatLogs,
      devices: () => loadDevices(devSearch),
      site: loadSiteConfig,
      settings: loadSettings,
      logs: loadRateLogs,
    };
    map[tab]?.();
  }, [
    tab,
    loadDashboard,
    loadUsers,
    loadHomework,
    loadPayments,
    loadCodes,
    loadAnnouncements,
    loadPrompts,
    loadChatLogs,
    loadDevices,
    devSearch,
    loadSiteConfig,
    loadSettings,
    loadRateLogs,
  ]);

  // Actions
  async function saveUser() {
    const isEdit = !!editingUser.id;
    const payload: Record<string, string> = {
      name: editingUser.name.trim(),
      email: editingUser.email.trim(),
      program: editingUser.program,
      school: editingUser.school.trim(),
      plan: editingUser.plan,
    };
    if (editingUser.password) payload.password = editingUser.password;
    const res = await apiFetch<{ message?: string }>(
      isEdit ? `/admin/api/users/${editingUser.id}` : "/admin/api/users",
      { method: isEdit ? "PATCH" : "POST", body: payload }
    );
    if (!res.ok) return toast(res.data.message || "Failed to save user.");
    setUserDrawerOpen(false);
    toast(isEdit ? "Student updated!" : "Student created!");
    loadUsers();
    loadDashboard();
  }

  async function deleteUser(id: string, name: string) {
    if (!confirm(`Delete student "${name}"?`)) return;
    const res = await apiFetch(`/admin/api/users/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Student deleted.");
      loadUsers();
      loadDashboard();
    }
  }

  async function deleteHomework(id: string) {
    const res = await apiFetch(`/admin/api/homework/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Homework removed.");
      loadHomework();
    }
  }

  async function approvePayment(id: string) {
    const res = await apiFetch(`/admin/api/payments/${id}/approve`, { method: "POST" });
    if (res.ok) {
      toast("Payment approved & Pro activated!");
      loadPayments();
      loadDashboard();
    }
  }

  async function rejectPayment(id: string) {
    const res = await apiFetch(`/admin/api/payments/${id}/reject`, { method: "POST" });
    if (res.ok) {
      toast("Payment rejected.");
      loadPayments();
      loadDashboard();
    }
  }

  async function savePaymentSettings() {
    const res = await apiFetch("/admin/api/payment-settings", {
      method: "POST",
      body: paySettings,
    });
    if (res.ok) toast("Bank details saved!");
  }

  async function generateCodes() {
    const res = await apiFetch("/admin/api/codes/generate", {
      method: "POST",
      body: { plan: codePlan, count: Number(codeCount) },
    });
    if (res.ok) {
      setCodeDrawerOpen(false);
      toast(`${codeCount} code(s) generated!`);
      loadCodes();
    }
  }

  async function deleteCode(id: string) {
    const res = await apiFetch(`/admin/api/codes/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Code removed.");
      loadCodes();
    }
  }

  async function addAnnouncement() {
    if (!annTitle.trim() || !annMessage.trim()) return toast("Title and message required.");
    const res = await apiFetch("/admin/api/announcements", {
      method: "POST",
      body: { title: annTitle.trim(), message: annMessage.trim(), type: annType },
    });
    if (res.ok) {
      setAnnTitle("");
      setAnnMessage("");
      toast("Announcement published!");
      loadAnnouncements();
    }
  }

  async function deleteAnnouncement(id: string) {
    const res = await apiFetch(`/admin/api/announcements/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Announcement removed.");
      loadAnnouncements();
    }
  }

  async function savePrompts() {
    const res = await apiFetch("/admin/api/prompts", {
      method: "POST",
      body: { prompts },
    });
    if (res.ok) toast("Coach prompts updated!");
  }

  async function saveSiteConfig() {
    const res = await apiFetch("/admin/api/site-config", {
      method: "POST",
      body: siteCfg,
    });
    if (res.ok) toast("Site content saved!");
  }

  async function saveAIConfig() {
    const activeModel = (customModel || aiCfg.active_model || "").trim();
    const res = await apiFetch("/admin/api/ai-config", {
      method: "POST",
      body: {
        base_url: aiCfg.base_url.trim(),
        active_model: activeModel,
        max_tokens: aiCfg.max_tokens,
        free_limit: aiCfg.free_limit,
        pro_limit: aiCfg.pro_limit,
        promax_limit: aiCfg.promax_limit,
        ...(aiCfg.api_key?.trim() ? { api_key: aiCfg.api_key.trim() } : {}),
      },
    });
    if (res.ok) {
      toast("AI settings saved!");
      loadSettings();
    }
  }

  async function changePassword() {
    if (!curPw || !newPw) return toast("Both passwords required.");
    const res = await apiFetch<{ message?: string }>("/admin/api/change-password", {
      method: "POST",
      body: { current: curPw, new_password: newPw },
    });
    if (res.ok) {
      setCurPw("");
      setNewPw("");
      toast("Password updated!");
    } else {
      toast(res.data.message || "Error updating password.");
    }
  }

  // Table Columns (TanStack Table)
  const userCols = useMemo<ColumnDef<AdminUser, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Student",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-zinc-100">{row.original.name}</div>
            <div className="text-[11px] text-zinc-500">{row.original.email}</div>
          </div>
        ),
      },
      {
        accessorKey: "program",
        header: "Program",
        cell: ({ row }) => <Badge text={row.original.program || "IB"} tone="blue" />,
      },
      {
        accessorKey: "school",
        header: "School",
        cell: ({ row }) => <span className="text-zinc-400">{row.original.school || "—"}</span>,
      },
      {
        accessorKey: "plan",
        header: "Plan",
        cell: ({ row }) => (
          <Badge
            text={row.original.plan}
            tone={
              row.original.plan === "pro_max"
                ? "purple"
                : row.original.plan === "pro"
                ? "blue"
                : "zinc"
            }
          />
        ),
      },
      {
        accessorKey: "homework_count",
        header: "Homework",
        cell: ({ row }) => row.original.homework_count ?? 0,
      },
      {
        accessorKey: "created_at",
        header: "Joined",
        cell: ({ row }) => <span className="text-zinc-400">{fmtDate(row.original.created_at)}</span>,
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEditingUser({
                  id: row.original.id,
                  name: row.original.name,
                  email: row.original.email,
                  program: row.original.program || "IB",
                  school: row.original.school || "",
                  plan: row.original.plan || "free",
                  password: "",
                });
                setUserDrawerOpen(true);
              }}
              className={btnGhostCls}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => deleteUser(row.original.id, row.original.name)}
              className={btnDangerCls}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  const hwCols = useMemo<ColumnDef<HomeworkItem, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Task",
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-zinc-100">{row.original.title}</div>
            <div className="text-[11px] text-zinc-500">{row.original.subject}</div>
          </div>
        ),
      },
      {
        accessorKey: "student_name",
        header: "Student",
        cell: ({ row }) => (
          <div>
            <div>{row.original.student_name || "—"}</div>
            <div className="text-[11px] text-zinc-500">{row.original.student_email || ""}</div>
          </div>
        ),
      },
      {
        accessorKey: "due_date",
        header: "Due Date",
        cell: ({ row }) => (
          <span className="text-zinc-300">
            {row.original.due_date} {row.original.due_time || ""}
          </span>
        ),
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => (
          <Badge
            text={row.original.priority}
            tone={
              row.original.priority === "high"
                ? "red"
                : row.original.priority === "medium"
                ? "amber"
                : "zinc"
            }
          />
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge
            text={row.original.status}
            tone={row.original.status === "done" ? "green" : "amber"}
          />
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => deleteHomework(row.original.id)}
            className={btnDangerCls}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        ),
      },
    ],
    []
  );

  const payCols = useMemo<ColumnDef<PaymentItem, unknown>[]>(
    () => [
      {
        accessorKey: "sender_name",
        header: "Sender",
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-zinc-100">{row.original.sender_name}</div>
            <div className="text-[11px] text-zinc-500">{row.original.user_email || ""}</div>
          </div>
        ),
      },
      {
        accessorKey: "plan_id",
        header: "Plan",
        cell: ({ row }) => <Badge text={row.original.plan_id} tone="blue" />,
      },
      {
        accessorKey: "sender_ref",
        header: "Reference",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-zinc-400">{row.original.sender_ref || "—"}</span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge
            text={row.original.status}
            tone={
              row.original.status === "approved"
                ? "green"
                : row.original.status === "rejected"
                ? "red"
                : "amber"
            }
          />
        ),
      },
      {
        accessorKey: "created_at",
        header: "Date",
        cell: ({ row }) => <span className="text-zinc-400">{fmtDate(row.original.created_at)}</span>,
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === "pending" ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => approvePayment(row.original.id)}
                className={btnPrimaryCls}
              >
                <Check className="w-3.5 h-3.5" /> Approve
              </button>
              <button
                type="button"
                onClick={() => rejectPayment(row.original.id)}
                className={btnDangerCls}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <span className="text-zinc-500 text-xs">—</span>
          ),
      },
    ],
    []
  );

  const codeCols = useMemo<ColumnDef<PromoCode, unknown>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Code",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(row.original.code);
              toast("Copied: " + row.original.code);
            }}
            className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-100 hover:text-blue-300 cursor-pointer"
          >
            {row.original.code} <Copy className="w-3 h-3 opacity-50" />
          </button>
        ),
      },
      {
        accessorKey: "plan",
        header: "Plan",
        cell: ({ row }) => (
          <Badge text={row.original.plan} tone={row.original.plan === "pro_max" ? "purple" : "blue"} />
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge text={row.original.used_at ? "Used" : "Available"} tone={row.original.used_at ? "zinc" : "green"} />
        ),
      },
      {
        accessorKey: "used_by",
        header: "Used By",
        cell: ({ row }) => <span className="text-zinc-400">{row.original.used_by || "—"}</span>,
      },
      {
        accessorKey: "created_at",
        header: "Created",
        cell: ({ row }) => <span className="text-zinc-400">{fmtDate(row.original.created_at)}</span>,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <button type="button" onClick={() => deleteCode(row.original.id)} className={btnDangerCls}>
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        ),
      },
    ],
    [toast]
  );

  const annCols = useMemo<ColumnDef<AnnouncementItem, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Title",
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-zinc-100">{row.original.title}</div>
            <div className="text-xs text-zinc-400">{row.original.message}</div>
          </div>
        ),
      },
      {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => <Badge text={row.original.type} tone="blue" />,
      },
      {
        accessorKey: "created_at",
        header: "Date",
        cell: ({ row }) => <span className="text-zinc-400">{fmtDate(row.original.created_at)}</span>,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <button type="button" onClick={() => deleteAnnouncement(row.original.id)} className={btnDangerCls}>
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        ),
      },
    ],
    []
  );

  const chatCols = useMemo<ColumnDef<ChatLogItem, unknown>[]>(
    () => [
      {
        accessorKey: "user_email",
        header: "Student",
        cell: ({ row }) => <span className="text-zinc-300">{row.original.user_email || "Guest"}</span>,
      },
      {
        accessorKey: "mode",
        header: "Mode",
        cell: ({ row }) => <Badge text={row.original.mode || "general"} tone="blue" />,
      },
      {
        accessorKey: "prompt",
        header: "Prompt",
        cell: ({ row }) => (
          <div className="max-w-xs truncate text-xs text-zinc-300">{row.original.prompt}</div>
        ),
      },
      {
        accessorKey: "created_at",
        header: "Time",
        cell: ({ row }) => <span className="text-zinc-400">{fmtDate(row.original.created_at)}</span>,
      },
    ],
    []
  );

  const deviceCols = useMemo<ColumnDef<DeviceLogItem, unknown>[]>(
    () => [
      {
        accessorKey: "device_model",
        header: "Cihaz Modeli / OS",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-zinc-100">{row.original.device_model || "Unknown"}</div>
            <div className="text-[11px] text-zinc-500">{row.original.os || ""}</div>
          </div>
        ),
      },
      {
        accessorKey: "platform",
        header: "Platform",
        cell: ({ row }) => (
          <Badge
            text={row.original.platform || "Web"}
            tone={
              row.original.platform === "iOS"
                ? "blue"
                : row.original.platform === "Android"
                ? "green"
                : "zinc"
            }
          />
        ),
      },
      {
        id: "location",
        header: "Şehir / Ülke",
        cell: ({ row }) => {
          const loc = [row.original.city, row.original.region, row.original.country]
            .filter(Boolean)
            .join(", ");
          return <span>{loc || "—"}</span>;
        },
      },
      {
        accessorKey: "ip",
        header: "IP",
        cell: ({ row }) => <span className="font-mono text-xs text-zinc-400">{row.original.ip || "—"}</span>,
      },
      {
        accessorKey: "user_email",
        header: "Kullanıcı",
        cell: ({ row }) =>
          row.original.user_name || row.original.user_email ? (
            <span>
              {row.original.user_name || ""}{" "}
              {row.original.user_email && (
                <span className="text-zinc-500">({row.original.user_email})</span>
              )}
            </span>
          ) : (
            <span className="text-zinc-500">Misafir</span>
          ),
      },
      { accessorKey: "hits", header: "Giriş" },
      {
        accessorKey: "last_seen",
        header: "Son Görülme",
        cell: ({ row }) => <span className="text-xs text-zinc-400">{row.original.last_seen || ""}</span>,
      },
    ],
    []
  );

  const logCols = useMemo<ColumnDef<{ key: string; count: number; plan: string; reset_in: number }, unknown>[]>(
    () => [
      { accessorKey: "key", header: "IP / Device" },
      { accessorKey: "count", header: "Requests" },
      { accessorKey: "plan", header: "Plan" },
      {
        accessorKey: "reset_in",
        header: "Window Reset",
        cell: ({ row }) => `${row.original.reset_in}s`,
      },
    ],
    []
  );

  const activeNav = NAV_ITEMS.find((n) => n.id === tab);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <Sidebar
        activeTab={tab}
        mobileOpen={mobileMenuOpen}
        onSelect={setTab}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={() => {
          setToken(null);
          window.location.href = "/admin/login/";
        }}
      />

      <div className="lg:pl-60 min-h-screen flex flex-col">
        <header className="h-[54px] sticky top-0 z-30 bg-zinc-950/85 backdrop-blur-md border-b border-white/[0.07] px-4 lg:px-7 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-white/10 text-zinc-300 hover:text-white cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-sm font-semibold text-zinc-100">{activeNav?.label || "Admin"}</h1>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs text-zinc-400 hidden sm:inline">{adminUser}</span>
            <div className="w-7 h-7 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-xs font-semibold">
              {adminUser.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-7 max-w-[1440px] w-full space-y-6">
          {/* DASHBOARD */}
          {tab === "dashboard" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
                {[
                  { label: "Total Students", val: stats.total_users ?? "—" },
                  { label: "Pro Users", val: stats.pro_users ?? "—" },
                  { label: "Pending Pay", val: stats.pending_payments ?? "—" },
                  { label: "Homework", val: stats.total_homework ?? "—" },
                  { label: "AI Queries", val: stats.total_chats ?? "—" },
                  { label: "Pro Codes", val: stats.active_codes ?? "—" },
                ].map((m) => (
                  <div key={m.label} className="bg-white/[0.02] border border-white/[0.07] rounded-lg p-3.5">
                    <div className="text-xl font-bold tracking-tight text-zinc-50">{String(m.val)}</div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mt-1">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-white/[0.06] text-xs text-zinc-500">
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    DB: <span className="font-mono text-zinc-300">{String(stats.db_path || "davai.db").split("/").slice(-3).join("/")}</span> ({String(stats.db_size_kb || 0)} KB)
                  </span>
                  <span>
                    Today: <strong className="text-zinc-200">{String(stats.today_signups ?? 0)}</strong>
                  </span>
                  <span>
                    Overdue: <strong className="text-red-400">{String(stats.overdue_homework ?? 0)}</strong>
                  </span>
                </div>
                <button type="button" onClick={loadDashboard} className={btnGhostCls}>
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className={cardCls}>
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
                    <h2 className="text-sm font-semibold">Recent Students</h2>
                    <button type="button" onClick={() => setTab("users")} className={btnGhostCls}>
                      See all
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/[0.07] text-zinc-500 uppercase text-[11px]">
                          <th className="px-4 py-2.5">Name</th>
                          <th className="px-4 py-2.5">Program</th>
                          <th className="px-4 py-2.5">Plan</th>
                          <th className="px-4 py-2.5">Joined</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {((stats.recent_users as AdminUser[]) || []).length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                              No students yet.
                            </td>
                          </tr>
                        ) : (
                          ((stats.recent_users as AdminUser[]) || []).map((u) => (
                            <tr key={u.id}>
                              <td className="px-4 py-2.5">
                                <div className="font-medium text-zinc-100">{u.name}</div>
                                <div className="text-[11px] text-zinc-500">{u.email}</div>
                              </td>
                              <td className="px-4 py-2.5"><Badge text={u.program || "IB"} tone="blue" /></td>
                              <td className="px-4 py-2.5"><Badge text={u.plan} tone={u.plan === "pro" ? "blue" : "zinc"} /></td>
                              <td className="px-4 py-2.5 text-zinc-400">{fmtDate(u.created_at)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className={cardCls}>
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
                    <h2 className="text-sm font-semibold">Pending Payments</h2>
                    <button type="button" onClick={() => setTab("payments")} className={btnGhostCls}>
                      Manage
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/[0.07] text-zinc-500 uppercase text-[11px]">
                          <th className="px-4 py-2.5">Sender</th>
                          <th className="px-4 py-2.5">Plan</th>
                          <th className="px-4 py-2.5">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {((stats.pending_payments_list as PaymentItem[]) || []).length === 0 ? (
                          <tr>
                            <td colSpan={3} className="px-4 py-8 text-center text-zinc-500">
                              No pending payments.
                            </td>
                          </tr>
                        ) : (
                          ((stats.pending_payments_list as PaymentItem[]) || []).map((p) => (
                            <tr key={p.id}>
                              <td className="px-4 py-2.5">{p.sender_name}</td>
                              <td className="px-4 py-2.5"><Badge text={p.plan_id} tone="blue" /></td>
                              <td className="px-4 py-2.5">
                                <button type="button" onClick={() => approvePayment(p.id)} className={btnPrimaryCls}>
                                  Approve
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* USERS */}
          {tab === "users" && (
            <div className={cardCls}>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.07]">
                <div>
                  <h2 className="text-sm font-semibold">Registered Students & Users</h2>
                  <p className="text-xs text-zinc-500">Synchronized with DAVAI mobile & web accounts</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser({ id: "", name: "", email: "", program: "IB", school: "", plan: "free", password: "" });
                    setUserDrawerOpen(true);
                  }}
                  className={btnPrimaryCls}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Student
                </button>
              </div>
              <DataTable data={users} columns={userCols} searchPlaceholder="Search students..." />
            </div>
          )}

          {/* HOMEWORK */}
          {tab === "homework" && (
            <div className={cardCls}>
              <div className="px-4 py-3 border-b border-white/[0.07]">
                <h2 className="text-sm font-semibold">Student Homework Tracker</h2>
              </div>
              <DataTable data={homework} columns={hwCols} searchPlaceholder="Search homework..." />
            </div>
          )}

          {/* PAYMENTS */}
          {tab === "payments" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className={`lg:col-span-2 ${cardCls}`}>
                <div className="px-4 py-3 border-b border-white/[0.07]">
                  <h2 className="text-sm font-semibold">Bank Transfer Requests</h2>
                </div>
                <DataTable data={payments} columns={payCols} searchPlaceholder="Search payments..." />
              </div>

              <div className={cardCls}>
                <div className="px-4 py-3 border-b border-white/[0.07]">
                  <h2 className="text-sm font-semibold">Bank & Recipient Details</h2>
                </div>
                <div className="p-4 space-y-3">
                  {[
                    ["recipient_name", "Recipient Full Name"],
                    ["bank_name", "Bank Name"],
                    ["card_number", "Card Number"],
                    ["iban", "IBAN Account"],
                    ["currency", "Currency"],
                    ["note_prefix", "Transfer Note Prefix"],
                  ].map(([k, lbl]) => (
                    <div key={k}>
                      <label className={labelCls}>{lbl}</label>
                      <input
                        className={inputCls}
                        value={paySettings[k] || ""}
                        onChange={(e) => setPaySettings({ ...paySettings, [k]: e.target.value })}
                      />
                    </div>
                  ))}
                  <button type="button" onClick={savePaymentSettings} className={btnPrimaryCls}>
                    Save Bank Details
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CODES */}
          {tab === "codes" && (
            <div className={cardCls}>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.07]">
                <h2 className="text-sm font-semibold">Pro Activation Codes</h2>
                <button type="button" onClick={() => setCodeDrawerOpen(true)} className={btnPrimaryCls}>
                  <Plus className="w-3.5 h-3.5" /> Generate Codes
                </button>
              </div>
              <DataTable data={codes} columns={codeCols} searchPlaceholder="Search codes..." />
            </div>
          )}

          {/* ANNOUNCEMENTS */}
          {tab === "announcements" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className={cardCls}>
                <div className="px-4 py-3 border-b border-white/[0.07]">
                  <h2 className="text-sm font-semibold">New Announcement</h2>
                </div>
                <div className="p-4 space-y-3">
                  <div>
                    <label className={labelCls}>Title</label>
                    <input className={inputCls} value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
                  </div>
                  <div>
                    <label className={labelCls}>Message</label>
                    <textarea rows={3} className={inputCls} value={annMessage} onChange={(e) => setAnnMessage(e.target.value)} />
                  </div>
                  <div>
                    <label className={labelCls}>Type</label>
                    <select className={inputCls} value={annType} onChange={(e) => setAnnType(e.target.value as "info" | "warning" | "success" | "promo")}>
                      <option value="info">Info</option>
                      <option value="success">Success</option>
                      <option value="warning">Warning</option>
                      <option value="promo">Promo</option>
                    </select>
                  </div>
                  <button type="button" onClick={addAnnouncement} className={btnPrimaryCls}>
                    Publish
                  </button>
                </div>
              </div>

              <div className={`lg:col-span-2 ${cardCls}`}>
                <div className="px-4 py-3 border-b border-white/[0.07]">
                  <h2 className="text-sm font-semibold">Active Announcements</h2>
                </div>
                <DataTable data={announcements} columns={annCols} searchPlaceholder="Search announcements..." />
              </div>
            </div>
          )}

          {/* PROMPTS */}
          {tab === "prompts" && (
            <div className={cardCls}>
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
                <h2 className="text-sm font-semibold">AI Study Coach Prompts</h2>
                <button type="button" onClick={savePrompts} className={btnPrimaryCls}>
                  Save Prompts
                </button>
              </div>
              <div className="p-4 space-y-4">
                {[
                  ["ib", "IB Diploma Coach Prompt"],
                  ["ielts", "IELTS Coach Prompt"],
                  ["tok", "Theory of Knowledge (TOK) Prompt"],
                  ["ee", "Extended Essay (EE) Prompt"],
                  ["general", "General Academic Assistant Prompt"],
                ].map(([k, lbl]) => (
                  <div key={k}>
                    <label className={labelCls}>{lbl}</label>
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={prompts[k] || ""}
                      onChange={(e) => setPrompts({ ...prompts, [k]: e.target.value })}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CHAT LOGS */}
          {tab === "chatlogs" && (
            <div className={cardCls}>
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
                <h2 className="text-sm font-semibold">Live AI Chat Queries</h2>
                <button type="button" onClick={loadChatLogs} className={btnGhostCls}>
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>
              <DataTable data={chatLogs} columns={chatCols} searchPlaceholder="Search queries..." />
            </div>
          )}

          {/* DEVICES & LOCATIONS */}
          {tab === "devices" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: "Toplam Cihaz", val: devSummary.total },
                  { label: "Mobil Cihaz", val: devSummary.mobile },
                  { label: "Farklı Şehir", val: devSummary.cities },
                  { label: "Farklı Ülke", val: devSummary.countries },
                ].map((m) => (
                  <div key={m.label} className="bg-white/[0.02] border border-white/[0.07] rounded-lg p-3.5">
                    <div className="text-xl font-bold text-zinc-50">{m.val}</div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mt-1">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className={cardCls}>
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.07]">
                  <h2 className="text-sm font-semibold">Mobil Cihazlar & Giriş Konumları</h2>
                  <div className="flex items-center gap-2">
                    <input
                      value={devSearch}
                      onChange={(e) => setDevSearch(e.target.value)}
                      placeholder="Şehir, cihaz, IP..."
                      className={`${inputCls} w-44`}
                    />
                    <button type="button" onClick={() => loadDevices(devSearch)} className={btnGhostCls}>
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <DataTable data={devices} columns={deviceCols} searchPlaceholder="Filter table..." />
              </div>
            </div>
          )}

          {/* SITE EDITOR */}
          {tab === "site" && (
            <div className={cardCls}>
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
                <h2 className="text-sm font-semibold">Site Content Editor</h2>
                <button type="button" onClick={saveSiteConfig} className={btnPrimaryCls}>
                  Save Site Content
                </button>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ["site_title", "Site Title"],
                  ["site_tagline", "Hero Tagline"],
                  ["cta_title", "CTA Title"],
                  ["cta_subtitle", "CTA Subtitle"],
                  ["features_title", "Features Title"],
                  ["footer_text", "Footer Text"],
                ].map(([k, lbl]) => (
                  <div key={k}>
                    <label className={labelCls}>{lbl}</label>
                    <input
                      className={inputCls}
                      value={siteCfg[k] || ""}
                      onChange={(e) => setSiteCfg({ ...siteCfg, [k]: e.target.value })}
                    />
                  </div>
                ))}
                <div className="md:col-span-2">
                  <label className={labelCls}>Hero Subtitle</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={siteCfg.hero_subtitle || ""}
                    onChange={(e) => setSiteCfg({ ...siteCfg, hero_subtitle: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {tab === "settings" && (
            <div className="space-y-5">
              <div className={cardCls}>
                <div className="px-4 py-3 border-b border-white/[0.07]">
                  <h2 className="text-sm font-semibold">AI Model & API Configuration</h2>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Anthropic API Base URL</label>
                    <input
                      className={inputCls}
                      value={aiCfg.base_url}
                      placeholder="https://openapi.octotech.az"
                      onChange={(e) => setAiCfg({ ...aiCfg, base_url: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Anthropic API Key</label>
                    <div className="flex gap-2">
                      <input
                        type={showKey ? "text" : "password"}
                        className={inputCls}
                        value={aiCfg.api_key || ""}
                        placeholder="Enter key to update..."
                        onChange={(e) => setAiCfg({ ...aiCfg, api_key: e.target.value })}
                      />
                      <button type="button" onClick={() => setShowKey(!showKey)} className={btnGhostCls}>
                        {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-1">
                      {aiCfg.api_key_set ? `Key set: ${aiCfg.api_key_hint}` : "No API key set"}
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Active AI Model</label>
                    <div className="flex gap-2">
                      <select
                        className={inputCls}
                        value={aiCfg.active_model}
                        onChange={(e) => {
                          setAiCfg({ ...aiCfg, active_model: e.target.value });
                          setCustomModel(e.target.value);
                        }}
                      >
                        {modelOptions.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label || m.id}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => fetchAIModels(aiCfg.base_url, aiCfg.api_key || "", aiCfg.api_key_set, true)}
                        className={`${btnGhostCls} whitespace-nowrap`}
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Modelleri Otomatik Çek
                      </button>
                    </div>
                    <input
                      className={`${inputCls} mt-2`}
                      value={customModel}
                      onChange={(e) => setCustomModel(e.target.value)}
                      placeholder="veya model adını elle girin (ör. codex/gpt-6-luna)"
                    />
                    {modelsStatus && <div className="text-[11px] text-zinc-400 mt-1">{modelsStatus}</div>}
                  </div>

                  <div>
                    <label className={labelCls}>Max Tokens / Reply</label>
                    <input
                      type="number"
                      className={inputCls}
                      value={aiCfg.max_tokens}
                      onChange={(e) => setAiCfg({ ...aiCfg, max_tokens: Number(e.target.value) })}
                    />
                  </div>

                  <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Free Student Limit / hr</label>
                      <input
                        type="number"
                        className={inputCls}
                        value={aiCfg.free_limit}
                        onChange={(e) => setAiCfg({ ...aiCfg, free_limit: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Pro Student Limit / hr</label>
                      <input
                        type="number"
                        className={inputCls}
                        value={aiCfg.pro_limit}
                        onChange={(e) => setAiCfg({ ...aiCfg, pro_limit: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Pro Max Limit / hr</label>
                      <input
                        type="number"
                        className={inputCls}
                        value={aiCfg.promax_limit}
                        onChange={(e) => setAiCfg({ ...aiCfg, promax_limit: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <button type="button" onClick={saveAIConfig} className={btnPrimaryCls}>
                      Save AI Settings
                    </button>
                  </div>
                </div>
              </div>

              <div className={`${cardCls} max-w-md`}>
                <div className="px-4 py-3 border-b border-white/[0.07]">
                  <h2 className="text-sm font-semibold">Change Admin Password</h2>
                </div>
                <div className="p-4 space-y-3">
                  <div>
                    <label className={labelCls}>Current Password</label>
                    <input type="password" className={inputCls} value={curPw} onChange={(e) => setCurPw(e.target.value)} />
                  </div>
                  <div>
                    <label className={labelCls}>New Password</label>
                    <input type="password" className={inputCls} value={newPw} onChange={(e) => setNewPw(e.target.value)} />
                  </div>
                  <button type="button" onClick={changePassword} className={btnPrimaryCls}>
                    Update Password
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* RATE LOGS */}
          {tab === "logs" && (
            <div className={cardCls}>
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
                <h2 className="text-sm font-semibold">Rate Limit Snapshot</h2>
                <button type="button" onClick={loadRateLogs} className={btnGhostCls}>
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>
              <DataTable data={rateLogs} columns={logCols} searchPlaceholder="Search rate logs..." />
            </div>
          )}
        </main>
      </div>

      {/* OFFCANVAS: ADD / EDIT STUDENT */}
      <Offcanvas
        open={userDrawerOpen}
        onClose={() => setUserDrawerOpen(false)}
        title={editingUser.id ? "Edit Student Profile" : "Add Student"}
        footer={
          <>
            <button type="button" onClick={() => setUserDrawerOpen(false)} className={btnGhostCls}>
              Cancel
            </button>
            <button type="button" onClick={saveUser} className={btnPrimaryCls}>
              Save Student
            </button>
          </>
        }
      >
        <div>
          <label className={labelCls}>Full Name</label>
          <input
            className={inputCls}
            value={editingUser.name}
            onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Email Address</label>
          <input
            type="email"
            className={inputCls}
            value={editingUser.email}
            onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Study Program</label>
          <select
            className={inputCls}
            value={editingUser.program}
            onChange={(e) => setEditingUser({ ...editingUser, program: e.target.value })}
          >
            <option value="IB">IB Diploma</option>
            <option value="IELTS">IELTS</option>
            <option value="Both">Both (IB & IELTS)</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>School / Institution</label>
          <input
            className={inputCls}
            value={editingUser.school}
            onChange={(e) => setEditingUser({ ...editingUser, school: e.target.value })}
            placeholder="e.g. Baku European Lyceum"
          />
        </div>
        <div>
          <label className={labelCls}>Subscription Plan</label>
          <select
            className={inputCls}
            value={editingUser.plan}
            onChange={(e) =>
              setEditingUser({ ...editingUser, plan: e.target.value as "free" | "pro" | "pro_max" })
            }
          >
            <option value="free">Free</option>
            <option value="pro">Pro</option>
            <option value="pro_max">Pro Max</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Password (leave empty to keep unchanged)</label>
          <input
            type="password"
            className={inputCls}
            value={editingUser.password}
            onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
            placeholder="Password..."
          />
        </div>
      </Offcanvas>

      {/* OFFCANVAS: GENERATE PROMO CODES */}
      <Offcanvas
        open={codeDrawerOpen}
        onClose={() => setCodeDrawerOpen(false)}
        title="Generate Pro Activation Codes"
        footer={
          <>
            <button type="button" onClick={() => setCodeDrawerOpen(false)} className={btnGhostCls}>
              Cancel
            </button>
            <button type="button" onClick={generateCodes} className={btnPrimaryCls}>
              Generate Now
            </button>
          </>
        }
      >
        <div>
          <label className={labelCls}>Plan</label>
          <select className={inputCls} value={codePlan} onChange={(e) => setCodePlan(e.target.value)}>
            <option value="pro">Pro ($4/mo)</option>
            <option value="pro_max">Pro Max ($8/mo)</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Quantity</label>
          <select className={inputCls} value={codeCount} onChange={(e) => setCodeCount(e.target.value)}>
            <option value="1">1 Code</option>
            <option value="5">5 Codes</option>
            <option value="10">10 Codes</option>
            <option value="25">25 Codes</option>
          </select>
        </div>
      </Offcanvas>

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-zinc-800 border border-white/10 text-zinc-100 text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
