import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  constantTimeEqualStrings,
  signSessionToken,
  verifyPbkdf2Password,
} from "@/lib/auth";

// Sliding-window rate limiter: max 5 failed attempts per 15 minutes per IP + username
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const attemptStore: Map<string, RateLimitEntry> =
  (globalThis as any).__csiLoginAttempts || new Map<string, RateLimitEntry>();
if (typeof globalThis !== "undefined") {
  (globalThis as any).__csiLoginAttempts = attemptStore;
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

function checkRateLimit(key: string): { blocked: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = attemptStore.get(key);
  if (!entry) return { blocked: false, retryAfterSec: 0 };

  if (now > entry.resetAt) {
    attemptStore.delete(key);
    return { blocked: false, retryAfterSec: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    return { blocked: true, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { blocked: false, retryAfterSec: 0 };
}

function recordFailure(key: string): void {
  const now = Date.now();
  const entry = attemptStore.get(key);
  if (!entry || now > entry.resetAt) {
    attemptStore.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid request payload." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const rawUsername = (body as Record<string, unknown>).username;
    const rawPassword = (body as Record<string, unknown>).password;

    if (typeof rawUsername !== "string" || typeof rawPassword !== "string") {
      return NextResponse.json(
        { success: false, error: "Username and password are required." },
        { status: 400 }
      );
    }

    const username = rawUsername.trim();
    const password = rawPassword;

    if (
      username.length === 0 ||
      username.length > 128 ||
      password.length === 0 ||
      password.length > 256
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid username or password." },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const rateKey = `${ip}:${username.toLowerCase()}`;
    const limit = checkRateLimit(rateKey);

    if (limit.blocked) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many failed login attempts. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minute(s).`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        }
      );
    }

    const configuredUser = process.env.AUTH_USERNAME?.trim();
    const configuredHash = process.env.AUTH_PASSWORD_HASH?.trim();
    const configuredPlain = process.env.AUTH_PASSWORD;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

    let authenticated = false;

    // Mode 1: Environment-configured credentials (PBKDF2-SHA256 hash preferred, or constant-time plain comparison)
    if (configuredUser && (configuredHash || configuredPlain)) {
      const userMatches = constantTimeEqualStrings(
        username.toLowerCase(),
        configuredUser.toLowerCase()
      );

      let passMatches = false;
      if (configuredHash) {
        passMatches = await verifyPbkdf2Password(password, configuredHash);
      } else if (configuredPlain) {
        passMatches = constantTimeEqualStrings(password, configuredPlain);
      }

      authenticated = userMatches && passMatches;
    }
    // Mode 2: Supabase Auth (if Supabase URL & Anon Key are configured and not placeholders)
    else if (
      supabaseUrl &&
      supabaseAnonKey &&
      !supabaseUrl.includes("your-project-id") &&
      !supabaseAnonKey.includes("your-supabase-anon-key")
    ) {
      const sb = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await sb.auth.signInWithPassword({
        email: username,
        password,
      });
      authenticated = !error && Boolean(data?.user);
    } else {
      return NextResponse.json(
        {
          success: false,
          error:
            "Authentication is not configured yet. Set AUTH_USERNAME and AUTH_PASSWORD (or AUTH_PASSWORD_HASH) in .env.local.",
        },
        { status: 503 }
      );
    }

    if (!authenticated) {
      recordFailure(rateKey);
      return NextResponse.json(
        { success: false, error: "Invalid username or password." },
        { status: 401 }
      );
    }

    // Clear rate limit on successful login
    attemptStore.delete(rateKey);

    const token = await signSessionToken(username);
    const res = NextResponse.json({
      success: true,
      user: { username, role: "admin" },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });

    return res;
  } catch {
    return NextResponse.json(
      { success: false, error: "Authentication service error." },
      { status: 500 }
    );
  }
}

