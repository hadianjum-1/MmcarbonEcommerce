"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  ArrowRight,
  Lock,
  Mail,
  Eye,
  EyeOff,
  KeyRound,
} from "lucide-react";

const ADMIN_EMAIL_DEFAULT = "Saadredot@gmail.com";

export default function AdminLoginPage() {
  const router = useRouter();
  const [authTab, setAuthTab] = useState<"password" | "otp">("password");
  const [email, setEmail] = useState(ADMIN_EMAIL_DEFAULT);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // OTP state
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfoMsg("");

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "password", email, password }),
      });
      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error || "Login failed");
      }

      router.push("/admin/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfoMsg("");

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "request_otp", email }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || "Could not send security code");
      }
      setOtpRequested(true);
      setInfoMsg(data.message || "Security code sent to your Gmail inbox.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to request code");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "verify_otp", email, code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || "Invalid code");
      }
      router.push("/admin/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xl lg:grid-cols-2">
        {/* Left Charcoal Brand Panel */}
        <div className="bg-[#101418] p-8 sm:p-10 text-white flex flex-col justify-between">
          <div>
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="text-3xl font-black italic tracking-tighter text-[#b52e32]">
                MM
              </span>
              <span className="text-lg font-extrabold tracking-tight">MM CARBON LLC</span>
            </Link>

            <div className="mt-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-[#b52e32]">
                <ShieldCheck size={13} /> Zero-Trust Admin Gateway
              </span>
              <h1 className="mt-4 text-3xl font-extrabold font-heading leading-tight">
                Executive Command & Fulfillment Suite
              </h1>
              <p className="mt-3 text-xs text-zinc-400 leading-relaxed">
                Manage steering wheel inventory, verify Wise & Stripe payments, dispatch real-time browser + email order updates, and respond to customer inquiries.
              </p>
            </div>
          </div>

          <div className="mt-10 space-y-2.5 border-t border-zinc-800 pt-6 text-[11px] text-zinc-400">
            <p className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b52e32]" />
              Database Session + Signed HS256 JWT Verification
            </p>
            <p className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b52e32]" />
              Sliding-Window IP Rate Limiting & Brute-Force Lockout
            </p>
            <p className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b52e32]" />
              Locked exclusively to authorized administrator
            </p>
          </div>
        </div>

        {/* Right Primary White Sign-In Form */}
        <div className="p-8 sm:p-10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#b52e32]">
                Administrator Access
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#101418] font-heading">
                Sign In
              </h2>
            </div>
            <Link
              href="/"
              className="text-xs font-semibold text-zinc-500 hover:text-[#101418] transition"
            >
              ← Storefront
            </Link>
          </div>

          {/* Auth Mode Switcher */}
          <div className="mt-6 grid grid-cols-2 rounded-xl bg-[#f4f5f6] p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthTab("password");
                setError("");
                setInfoMsg("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                authTab === "password"
                  ? "bg-[#101418] text-white shadow-xs"
                  : "text-zinc-600 hover:text-[#101418]"
              }`}
            >
              <Lock size={13} /> Password
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("otp");
                setError("");
                setInfoMsg("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                authTab === "otp"
                  ? "bg-[#101418] text-white shadow-xs"
                  : "text-zinc-600 hover:text-[#101418]"
              }`}
            >
              <KeyRound size={13} /> Email Security Code
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-[#b52e32]"
            >
              {error}
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-700"
            >
              {infoMsg}
            </div>
          )}

          {authTab === "password" ? (
            <form onSubmit={handlePasswordLogin} method="POST" className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-bold text-zinc-700 mb-1">
                  Authorized Admin Email
                </label>
                <div className="relative">
                  <Mail
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
                  />
                  <input
                    id="admin-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 bg-white pl-10 pr-3.5 py-3 text-base sm:text-sm text-[#101418] outline-none focus:border-[#101418]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-bold text-zinc-700 mb-1">
                  Admin Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 pr-11 py-3 text-base sm:text-sm text-[#101418] outline-none focus:border-[#101418]"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#101418]"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b52e32] py-3.5 text-sm font-bold text-white transition hover:bg-[#962427] disabled:opacity-50"
              >
                {loading ? "Verifying Session & JWT..." : "Sign In to Admin Panel"}{" "}
                <ArrowRight size={16} />
              </button>
            </form>
          ) : !otpRequested ? (
            <form onSubmit={handleRequestOtp} method="POST" className="mt-6 space-y-4">
              <div>
                <label htmlFor="otp-email" className="block text-xs font-bold text-zinc-700 mb-1">
                  Authorized Admin Email
                </label>
                <input
                  id="otp-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-3 text-base sm:text-sm text-[#101418] outline-none focus:border-[#101418]"
                />
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  We will send a 6-digit one-time verification code via Nodemailer to{" "}
                  <strong>Saadredot@gmail.com</strong>.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#101418] py-3.5 text-sm font-bold text-white transition hover:bg-[#b52e32] disabled:opacity-50"
              >
                {loading ? "Sending Code..." : "Send 6-Digit Code to Gmail"}{" "}
                <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} method="POST" className="mt-6 space-y-4">
              <div>
                <label htmlFor="otp-code" className="block text-xs font-bold text-zinc-700 mb-1">
                  6-Digit Verification Code
                </label>
                <input
                  id="otp-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-center font-mono text-xl font-extrabold tracking-[0.4em] text-[#101418] outline-none focus:border-[#b52e32]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b52e32] py-3.5 text-sm font-bold text-white transition hover:bg-[#962427] disabled:opacity-50"
              >
                {loading ? "Verifying Code..." : "Verify & Enter Dashboard"}{" "}
                <ArrowRight size={16} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setOtpRequested(false);
                  setOtpCode("");
                }}
                className="w-full text-center text-xs font-semibold text-zinc-500 hover:text-[#101418]"
              >
                Resend or choose another sign-in option
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
