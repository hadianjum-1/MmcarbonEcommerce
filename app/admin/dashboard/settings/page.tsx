"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    storeName: "MM Carbon LLC",
    contactEmail: "Saadredot@gmail.com",
    currency: "USD",
    freeShippingThreshold: "299",
    wisePaymentUrl: "https://wise.com/pay/me/mmcarbonllc",
    wiseAccountHolder: "MM Carbon LLC",
  });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Admin credential update
  const [adminName, setAdminName] = useState("Saad");
  const [newPassword, setNewPassword] = useState("");
  const [pwdSaved, setPwdSaved] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.settings) setSettings(data.settings);
      })
      .catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (data.success) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdSaving(true);
    setPwdSaved(false);
    try {
      const res = await fetch("/api/auth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: adminName, newPassword: newPassword || undefined }),
      });
      const data = await res.json();
      if (data.success) {
        setPwdSaved(true);
        setNewPassword("");
        setTimeout(() => setPwdSaved(false), 3000);
      }
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#b52e32]">
          Platform & Security Configuration
        </p>
        <h1 className="text-2xl font-extrabold font-heading text-[#101418]">
          Store Settings
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Store & Payment Settings */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
          <h2 className="text-base font-extrabold font-heading text-[#101418] mb-4">
            Storefront & Wise Payment Config
          </h2>

          {saved && (
            <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-700">
              <CheckCircle2 size={15} /> Settings saved successfully.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label htmlFor="s-name" className="block font-bold text-zinc-700 mb-1">
                Store Name
              </label>
              <input
                id="s-name"
                type="text"
                value={settings.storeName}
                onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                className="w-full rounded-xl border border-zinc-300 p-2.5 text-[#101418] outline-none focus:border-[#101418]"
              />
            </div>

            <div>
              <label htmlFor="s-email" className="block font-bold text-zinc-700 mb-1">
                Support & Notification Email
              </label>
              <input
                id="s-email"
                type="email"
                value={settings.contactEmail}
                onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                className="w-full rounded-xl border border-zinc-300 p-2.5 text-[#101418] outline-none focus:border-[#101418]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="s-curr" className="block font-bold text-zinc-700 mb-1">
                  Currency
                </label>
                <input
                  id="s-curr"
                  disabled
                  type="text"
                  value={settings.currency}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-100 p-2.5 text-zinc-500"
                />
              </div>
              <div>
                <label htmlFor="s-ship" className="block font-bold text-zinc-700 mb-1">
                  Free Shipping Over ($)
                </label>
                <input
                  id="s-ship"
                  type="number"
                  value={settings.freeShippingThreshold}
                  onChange={(e) =>
                    setSettings({ ...settings, freeShippingThreshold: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-300 p-2.5 text-[#101418] outline-none focus:border-[#101418]"
                />
              </div>
            </div>

            <div className="border-t border-zinc-100 pt-4 space-y-3">
              <p className="font-bold text-[#101418]">Wise Transfer Details</p>
              <div>
                <label htmlFor="s-wise-url" className="block font-bold text-zinc-700 mb-1">
                  Wise Payment URL
                </label>
                <input
                  id="s-wise-url"
                  type="text"
                  value={settings.wisePaymentUrl}
                  onChange={(e) => setSettings({ ...settings, wisePaymentUrl: e.target.value })}
                  className="w-full rounded-xl border border-zinc-300 p-2.5 text-[#101418] outline-none focus:border-[#101418]"
                />
              </div>
              <div>
                <label htmlFor="s-wise-holder" className="block font-bold text-zinc-700 mb-1">
                  Account Holder
                </label>
                <input
                  id="s-wise-holder"
                  type="text"
                  value={settings.wiseAccountHolder}
                  onChange={(e) => setSettings({ ...settings, wiseAccountHolder: e.target.value })}
                  className="w-full rounded-xl border border-zinc-300 p-2.5 text-[#101418] outline-none focus:border-[#101418]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#b52e32] px-6 py-2.5 font-bold text-white hover:bg-[#962427] transition disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Store Settings"}
            </button>
          </form>
        </div>

        {/* Admin Security & Password Update */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs h-fit">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck size={18} className="text-[#b52e32]" />
            <h2 className="text-base font-extrabold font-heading text-[#101418]">
              Administrator Account (Saadredot@gmail.com)
            </h2>
          </div>

          {pwdSaved && (
            <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-700">
              <CheckCircle2 size={15} /> Admin credentials updated.
            </div>
          )}

          <form onSubmit={handlePasswordUpdate} className="space-y-4 text-xs">
            <div>
              <label htmlFor="adm-disp-name" className="block font-bold text-zinc-700 mb-1">
                Display Name
              </label>
              <input
                id="adm-disp-name"
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 p-2.5 text-[#101418] outline-none focus:border-[#101418]"
              />
            </div>

            <div>
              <label htmlFor="adm-new-pwd" className="block font-bold text-zinc-700 mb-1">
                New Password (min 8 characters)
              </label>
              <input
                id="adm-new-pwd"
                type="password"
                minLength={8}
                autoComplete="new-password"
                placeholder="Leave blank to keep current password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 p-2.5 text-[#101418] outline-none focus:border-[#101418]"
              />
            </div>

            <button
              type="submit"
              disabled={pwdSaving}
              className="rounded-xl bg-[#101418] px-6 py-2.5 font-bold text-white hover:bg-[#b52e32] transition disabled:opacity-50"
            >
              {pwdSaving ? "Updating..." : "Update Admin Credentials"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
