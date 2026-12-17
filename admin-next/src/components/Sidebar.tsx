"use client";

import React from "react";
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  CreditCard,
  KeyRound,
  Megaphone,
  MessageSquareCode,
  Bot,
  Smartphone,
  Palette,
  Settings,
  Terminal,
  LogOut,
  X,
} from "lucide-react";

export type AdminTab =
  | "dashboard"
  | "users"
  | "homework"
  | "payments"
  | "codes"
  | "announcements"
  | "prompts"
  | "chatlogs"
  | "devices"
  | "site"
  | "settings"
  | "logs";

export const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; group?: "main" | "sys" }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, group: "main" },
  { id: "users", label: "Students / Users", icon: Users, group: "main" },
  { id: "homework", label: "Homework", icon: CheckSquare, group: "main" },
  { id: "payments", label: "Payments", icon: CreditCard, group: "main" },
  { id: "codes", label: "Promo Codes", icon: KeyRound, group: "main" },
  { id: "announcements", label: "Announcements", icon: Megaphone, group: "main" },
  { id: "prompts", label: "Coach Prompts", icon: MessageSquareCode, group: "sys" },
  { id: "chatlogs", label: "AI Chat Logs", icon: Bot, group: "sys" },
  { id: "devices", label: "Cihazlar & Konum", icon: Smartphone, group: "sys" },
  { id: "site", label: "Site Editor", icon: Palette, group: "sys" },
  { id: "settings", label: "Settings", icon: Settings, group: "sys" },
  { id: "logs", label: "Rate Logs", icon: Terminal, group: "sys" },
];

interface SidebarProps {
  activeTab: AdminTab;
  mobileOpen: boolean;
  onSelect: (tab: AdminTab) => void;
  onCloseMobile: () => void;
  onLogout: () => void;
}

export function Sidebar({
  activeTab,
  mobileOpen,
  onSelect,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  const mainItems = NAV_ITEMS.filter((i) => i.group === "main");
  const sysItems = NAV_ITEMS.filter((i) => i.group === "sys");

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/65 backdrop-blur-xs z-40 lg:hidden"
        />
      )}
      <aside
        className={`fixed top-0 left-0 bottom-0 w-60 bg-[#111114] border-r border-white/[0.08] flex flex-col z-50 transition-transform duration-200 ease-out lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-[54px] px-4 flex items-center justify-between border-b border-white/[0.07]">
          <button
            type="button"
            onClick={() => onSelect("dashboard")}
            className="flex items-center gap-2.5 text-zinc-100 font-semibold tracking-[0.12em] text-sm cursor-pointer"
          >
            <img
              src="/assets/logo.png"
              alt="DAVAI"
              className="w-[22px] h-[22px] rounded object-contain"
            />
            <span>DAVAI</span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {mainItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-zinc-800 text-zinc-50 font-semibold"
                    : "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 opacity-85" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="my-2.5 border-t border-white/[0.07]" />

          {sysItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-zinc-800 text-zinc-50 font-semibold"
                    : "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 opacity-85" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
