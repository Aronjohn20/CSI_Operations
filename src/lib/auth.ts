// ============================================================================
// CSI Operations - Edge-Compatible Authentication & Session Utilities
// ============================================================================
// Uses Web Crypto API (crypto.subtle) so it runs identically in both
// Next.js Edge Middleware and Node.js API Route Handlers.
// ============================================================================

export const SESSION_COOKIE_NAME = "csi_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export type UserRole = "admin" | "coordinator" | "viewer";

export interface SessionPayload {
  sub: string;
  role: UserRole;
  iat: number;
  exp: number;
}

function getEncoder(): TextEncoder {
  return new TextEncoder();
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Constant-time comparison to prevent timing side-channel attacks.
 */
export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function constantTimeEqualStrings(a: string, b: string): boolean {
  const enc = getEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.length !== bBytes.length) {
    // Still run a dummy comparison of equal length to avoid leaking length quickly
    constantTimeEqual(aBytes, aBytes);
    return false;
  }
  return constantTimeEqual(aBytes, bBytes);
}

// Ephemeral fallback secret for local development only if AUTH_SESSION_SECRET is unset
const DEV_EPHEMERAL_SECRET =
  typeof globalThis !== "undefined" && (globalThis as any).__csiDevSecret
    ? (globalThis as any).__csiDevSecret
    : (() => {
        const rand = new Uint8Array(32);
        crypto.getRandomValues(rand);
        const s = toBase64Url(rand);
        if (typeof globalThis !== "undefined") {
          (globalThis as any).__csiDevSecret = s;
        }
        return s;
      })();

function getSigningSecret(): string {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SESSION_SECRET must be set (at least 16 characters) in production.");
  }
  return DEV_EPHEMERAL_SECRET;
}

async function getHmacKey(): Promise<CryptoKey> {
  const secret = getSigningSecret();
  return crypto.subtle.importKey(
    "raw",
    getEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/**
 * Signs a session payload into a compact `<payloadB64>.<sigB64>` token.
 */
export async function signSessionToken(
  username: string,
  role: UserRole = "admin"
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: username,
    role,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const payloadB64 = toBase64Url(getEncoder().encode(JSON.stringify(payload)));
  const key = await getHmacKey();
  const sigBuffer = await crypto.subtle.sign("HMAC", key, getEncoder().encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuffer));
  return `${payloadB64}.${sigB64}`;
}

/**
 * Verifies an HMAC-SHA256 signed session token and checks expiration.
 */
export async function verifySessionToken(token: string | undefined): Promise<SessionPayload | null> {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const key = await getHmacKey();
    const expectedSigBuffer = await crypto.subtle.sign("HMAC", key, getEncoder().encode(payloadB64));
    const expectedSigBytes = new Uint8Array(expectedSigBuffer);
    const providedSigBytes = fromBase64Url(sigB64);

    if (!constantTimeEqual(expectedSigBytes, providedSigBytes)) {
      return null;
    }

    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(payloadJson) as SessionPayload;

    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || !payload.exp || payload.exp < now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Verifies a password against a PBKDF2-SHA256 hash (`pbkdf2_sha256$<iterations>$<saltHex>$<hashHex>`).
 */
export async function verifyPbkdf2Password(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return false;

  const iterations = parseInt(parts[1], 10);
  const saltHex = parts[2];
  const expectedHex = parts[3];

  if (!Number.isFinite(iterations) || iterations < 10000 || !saltHex || !expectedHex) {
    return false;
  }

  const saltBytes = new Uint8Array(
    saltHex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []
  );
  const expectedBytes = new Uint8Array(
    expectedHex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []
  );

  if (saltBytes.length === 0 || expectedBytes.length === 0) return false;

  const baseKey = await crypto.subtle.importKey(
    "raw",
    getEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    expectedBytes.length * 8
  );

  return constantTimeEqual(new Uint8Array(derivedBits), expectedBytes);
}

/**
 * Extracts the session cookie from a standard Request header.
 */
export function getSessionCookieFromHeader(cookieHeader: string | null): string | undefined {
  if (!cookieHeader) return undefined;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return undefined;
}

/**
 * Server-side authorization check (RBAC) for API Route Handlers.
 * Returns `{ session }` if authorized, or `{ errorStatus, errorMessage }` otherwise.
 */
export async function authorizeRequest(
  req: Request,
  allowedRoles: UserRole[]
): Promise<
  | { authorized: true; session: SessionPayload }
  | { authorized: false; status: 401 | 403; error: string }
> {
  const token = getSessionCookieFromHeader(req.headers.get("cookie"));
  const session = await verifySessionToken(token);

  if (!session) {
    return { authorized: false, status: 401, error: "Unauthorized: please sign in." };
  }

  if (!allowedRoles.includes(session.role)) {
    return {
      authorized: false,
      status: 403,
      error: "Forbidden: you do not have permission for this action.",
    };
  }

  return { authorized: true, session };
}

