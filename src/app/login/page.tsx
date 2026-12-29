"use client";

import { useState, FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, User, Eye, EyeOff, ShieldCheck, AlertCircle, Loader2 } from "lucide-react";

function sanitizeRedirectPath(rawNext: string | null): string {
  if (!rawNext) return "/";
  // Prevent open redirects (e.g. //evil.com or https://evil.com)
  if (rawNext.startsWith("/") && !rawNext.startsWith("//")) {
    return rawNext;
  }
  return "/";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError("Please enter both username and password.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: trimmedUser, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Invalid username or password.");
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Unable to reach authentication server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-csi-bg text-csi-text flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="csi-module w-14 h-14 rounded-2xl bg-csi-purple flex items-center justify-center font-extrabold text-xl text-white shadow-lg shadow-csi-purple/30 mb-4">
            OP
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-csi-text">
            Operations Platform
          </h1>
          <p className="text-sm text-csi-textMuted mt-1">
            Sign in to access the Student Chapter Hub
          </p>
        </div>

        {/* Login Card */}
        <div className="csi-panel bg-csi-surface border border-csi-border rounded-2xl p-7 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-csi-purpleLight mb-6">
            <ShieldCheck className="w-4 h-4" />
            <span>Protected Admin Access</span>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-semibold text-csi-textMuted mb-2"
              >
                Username or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-csi-textDim absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  maxLength={128}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-csi-bg border border-csi-border text-sm text-csi-text placeholder:text-csi-textDim focus:outline-none focus:ring-2 focus:ring-csi-purple focus:border-transparent transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-csi-textMuted mb-2"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-csi-textDim absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  maxLength={256}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-csi-bg border border-csi-border text-sm text-csi-text placeholder:text-csi-textDim focus:outline-none focus:ring-2 focus:ring-csi-purple focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-csi-textDim hover:text-csi-text transition p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="csi-control csi-control--lime w-full py-2.5 px-4 rounded-xl disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm shadow-lg shadow-csi-purple/25 transition flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-csi-textDim mt-6 font-mono">
          Operations v1.2 • Secured Session
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-csi-bg flex items-center justify-center text-csi-textMuted text-sm">
          Loading...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

