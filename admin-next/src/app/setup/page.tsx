"use client";

import React, { useEffect, useState } from "react";

export default function AdminSetupPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/admin/api/setup-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.done) window.location.href = "/admin/login/";
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!username.trim()) return setError("Username is required.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setLoading(true);
    try {
      const res = await fetch("/admin/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.message || "Setup failed.");
      window.location.href = "/admin/login/";
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-[#111114] border border-white/10 rounded-xl p-7 shadow-2xl space-y-5"
      >
        <div>
          <div className="text-xs font-bold tracking-[0.18em] text-zinc-400 mb-1">DAVAI</div>
          <h1 className="text-lg font-semibold text-zinc-50">Create Admin Account</h1>
          <p className="text-xs text-zinc-500 mt-1">
            This runs once. Set your credentials to access the admin panel.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/25 text-red-400 text-xs rounded-lg px-3 py-2.5">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Username
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin"
            className="w-full bg-zinc-900 border border-white/10 rounded-md px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-white/35"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min. 8 characters"
            className="w-full bg-zinc-900 border border-white/10 rounded-md px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-white/35"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Confirm Password
          </label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat password"
            className="w-full bg-zinc-900 border border-white/10 rounded-md px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-white/35"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-zinc-50 text-zinc-950 font-semibold text-sm rounded-md py-2.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Creating..." : "Create Account"}
        </button>
      </form>
    </div>
  );
}
