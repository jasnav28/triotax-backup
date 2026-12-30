import React, { useState } from "react";
import {
  Eye,
  EyeOff,
  Sun,
  Moon,
  BarChart3,
  Users,
  ShieldCheck,
  FolderOpen,
  Building2,
  Briefcase,
} from "lucide-react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string;
}

const Input = ({ className = "", ...props }: InputProps) => {
  return (
    <input
      className={`flex h-11 w-full rounded-lg border bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white border-slate-200 dark:border-zinc-700 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003153]/25 focus-visible:border-[#003153] dark:focus-visible:border-sky-400 disabled:cursor-not-allowed disabled:opacity-50 transition-all ${className}`}
      {...props}
    />
  );
};

export const SignInCard = ({
  onLogin,
  variant = "user",
  onCustomLogin,
}: {
  onLogin?: (username: string, password: string) => void;
  variant?: "user" | "admin";
  onCustomLogin?: (username: string, password: string) => { ok: boolean; error?: string };
}) => {
  const isAdminVariant = variant === "admin";
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isDark, setIsDark] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    setErrorMsg("");

    if (onCustomLogin) {
      const result = onCustomLogin(username, password);
      if (!result.ok) {
        setErrorMsg(result.error || "Invalid username or password");
      }
      return;
    }

    setIsLoading(true);
    try {
      const getCleanApiUrl = (endpoint: string) => {
        let base = (import.meta as any).env?.VITE_API_URL || "https://triotax-backend-production.up.railway.app";
        base = base.trim().replace(/\/+$/, "");
        if (base.endsWith("/api")) {
          base = base.substring(0, base.length - 4);
        }
        const cleanEndpoint = endpoint.replace(/^\/+/, "");
        const finalEndpoint = cleanEndpoint.startsWith("api/") ? cleanEndpoint : `api/${cleanEndpoint}`;
        return `${base}/${finalEndpoint}`;
      };
      const resp = await fetch(getCleanApiUrl("login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (resp.ok) {
        try {
          const loginResult = await resp.json().catch(() => ({}));
          localStorage.setItem("triotax_login_result", JSON.stringify(loginResult));
        } catch {}
        if (onLogin) onLogin(username, password);
        return;
      } else {
        const data = await resp.json();
        setErrorMsg(data.message || "Invalid username or password");
        return;
      }
    } catch {
      // Offline local fallback check for admin-created profiles
      try {
        const localData = localStorage.getItem("triotax_stored_users");
        const localUsers = localData ? JSON.parse(localData) : [];
        const found = localUsers.find(
          (u: any) => u.username === username.toLowerCase().replace(/\s+/g, "") && u.password === password
        );
        if (found) {
          try {
            localStorage.setItem(
              "triotax_login_result",
              JSON.stringify({ success: true, username: found.username, role: "USER", accountType: "owner" })
            );
          } catch {}
          if (onLogin) onLogin(username, password);
          return;
        }
      } catch {}
      if (!navigator.onLine) {
        setErrorMsg("No Internet Connection. Please check your network and try again.");
      } else {
        setErrorMsg("Unable to connect to the authentication server. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const features = [
    {
      icon: BarChart3,
      title: "Books & Invoicing",
      desc: "Track sales, purchases & payments.",
    },
    {
      icon: Users,
      title: "People & Payroll",
      desc: "Attendance, leaves & pay slips.",
    },
    {
      icon: ShieldCheck,
      title: "Tax & Compliance",
      desc: "GST, TDS, ROC & renewals.",
    },
    {
      icon: FolderOpen,
      title: "Docs Management",
      desc: "Secure vault for company files.",
    },
  ];

  return (
    <div className={isDark ? "dark" : ""}>
      <div className="w-full min-h-[100dvh] lg:h-[calc(100dvh-72px)] lg:min-h-[620px] flex flex-col lg:flex-row bg-white dark:bg-zinc-950 relative overflow-hidden font-sans">
        {/* LEFT 50% — Deep Corporate Brand Panel with bg.png Pattern & 2x2 Feature Grid */}
        <section className="relative w-full lg:w-1/2 min-h-[380px] lg:min-h-full bg-[#001D33] text-white overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-14">
          {/* Subtle textured background artwork */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center opacity-25 scale-105"
            style={{ backgroundImage: "url('/bg.png')" }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 22% 20%, rgba(14, 165, 233, 0.22), transparent 48%), linear-gradient(155deg, rgba(0, 29, 51, 0.94) 0%, rgba(0, 49, 83, 0.88) 52%, rgba(2, 24, 43, 0.96) 100%)",
            }}
          />

          {/* Top Brand Header */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center p-1.5 shadow-lg">
              <img src="/logo.png" alt="Triotax" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight leading-none">
                Triotax<span className="text-sky-400">.in</span>
              </p>
              <p className="text-[11px] font-medium text-sky-100/75 mt-1 tracking-wide">
                Business · Tax · Compliance
              </p>
            </div>
          </div>

          {/* Center Hero Copy & 2x2 Pillars */}
          <div className="relative z-10 max-w-md my-10 lg:my-auto">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.12] tracking-tight text-white">
              Manage your business,
              <br />
              simplify your <span className="text-sky-400">compliance.</span>
            </h1>

            <p className="mt-4 text-sm sm:text-[15px] text-sky-100/75 leading-relaxed max-w-sm">
              Triotax helps you handle invoicing, payroll, statutory filings, and documents — all in one powerful
              platform.
            </p>

            {/* 2x2 Feature Grid matching reference */}
            <div className="mt-9 grid grid-cols-1 sm:grid-cols-2 gap-x-7 gap-y-6">
              {features.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="space-y-2">
                    <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 backdrop-blur-xs flex items-center justify-center text-sky-300">
                      <Icon size={17} strokeWidth={2} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{item.title}</p>
                      <p className="text-xs text-sky-100/65 mt-0.5 leading-snug">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subtle Bottom Watermark Icon matching reference */}
          <div className="relative z-10 hidden lg:flex justify-center pt-4 pointer-events-none select-none">
            <Building2 size={68} strokeWidth={1.3} className="text-white/15" />
          </div>
        </section>

        {/* RIGHT 50% — Crisp Minimal Sign-In Form */}
        <section className="relative w-full lg:w-1/2 flex-1 flex flex-col justify-center items-center px-6 sm:px-12 lg:px-16 py-12 bg-white dark:bg-zinc-950 overflow-y-auto">
          {/* Theme toggle in top right */}
          <button
            type="button"
            onClick={() => setIsDark(!isDark)}
            className="absolute top-5 right-6 p-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            title="Toggle Theme"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <div className="w-full max-w-[380px]">
            {isAdminVariant && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#003153]/10 dark:bg-sky-500/15 text-[#003153] dark:text-sky-300 text-[10px] font-bold uppercase tracking-wider mb-3">
                <ShieldCheck size={12} />
                <span>Admin Portal</span>
              </div>
            )}
            <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white">
              {isAdminVariant ? (
                <>
                  Admin <span className="text-[#0284C7] dark:text-sky-400">Sign In</span>
                </>
              ) : (
                <>
                  Welcome <span className="text-[#0284C7] dark:text-sky-400">Back!</span>
                </>
              )}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1.5 mb-7">
              {isAdminVariant
                ? "Restricted access area for authorized administrators."
                : "Enter your credentials to access your account."}
            </p>

            {errorMsg && (
              <div className="mb-5 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-bold text-slate-800 dark:text-zinc-200 mb-1.5"
                >
                  {isAdminVariant ? "Admin Username" : "Username / Email"}
                </label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={isAdminVariant ? "Enter admin username" : "name@example.com"}
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="password" className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    Password
                  </label>
                  <a
                    href="/contact"
                    onClick={(e) => {
                      e.preventDefault();
                      alert("Please contact your Triotax administrator or business owner to reset your password.");
                    }}
                    className="text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:underline"
                  >
                    Forgot Password?
                  </a>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={isPasswordVisible ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                    onClick={() => setIsPasswordVisible(!isPasswordVisible)}
                  >
                    {isPasswordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div className="pt-0.5 pb-1">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#003153] focus:ring-[#003153]"
                  />
                  <span className="text-xs text-slate-600 dark:text-zinc-400">Remember me</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 rounded-lg bg-[#003153] hover:bg-[#00243D] dark:bg-sky-500 dark:hover:bg-sky-600 text-white font-bold text-sm shadow-sm transition-all cursor-pointer disabled:opacity-60"
              >
                {isLoading ? "Signing in..." : isAdminVariant ? "Access Admin Portal" : "Sign In"}
              </button>
            </form>

            {isAdminVariant ? (
              <>
                <div className="my-5 flex items-center gap-3">
                  <span className="flex-1 h-px bg-slate-200 dark:bg-zinc-800" />
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">OR</span>
                  <span className="flex-1 h-px bg-slate-200 dark:bg-zinc-800" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    window.history.pushState(null, "", "/login");
                    window.dispatchEvent(new PopStateEvent("popstate"));
                  }}
                  className="w-full h-11 rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-800 dark:text-zinc-100 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Building2 size={15} className="text-[#003153] dark:text-sky-400" />
                  <span>Go to Business Login</span>
                </button>
              </>
            ) : (
              <>
                <p className="mt-6 text-center text-xs text-slate-500 dark:text-zinc-400">
                  Don&apos;t have an account?{" "}
                  <a
                    href="/contact"
                    onClick={(e) => {
                      e.preventDefault();
                      window.history.pushState(null, "", "/contact");
                      window.dispatchEvent(new PopStateEvent("popstate"));
                    }}
                    className="font-semibold text-[#0284C7] dark:text-sky-400 hover:underline"
                  >
                    Register your business
                  </a>
                </p>

                <div className="my-5 flex items-center gap-3">
                  <span className="flex-1 h-px bg-slate-200 dark:bg-zinc-800" />
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">OR</span>
                  <span className="flex-1 h-px bg-slate-200 dark:bg-zinc-800" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    window.history.pushState(null, "", "/staff");
                    window.dispatchEvent(new PopStateEvent("popstate"));
                  }}
                  className="w-full h-11 rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-800 dark:text-zinc-100 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Briefcase size={15} className="text-[#003153] dark:text-sky-400" />
                  <span>Open Staff Portal</span>
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

const Index = ({ onLogin }: { onLogin?: (username: string, password: string) => void }) => {
  return <SignInCard onLogin={onLogin} />;
};

export default Index;
