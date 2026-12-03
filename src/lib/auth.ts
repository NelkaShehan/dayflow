import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { db } from "@/db";
import { appSecrets } from "@/db/schema";
import type { SessionUser } from "@/lib/types";

const COOKIE_NAME = "dayflow_session";
const SESSION_LENGTH = 60 * 60 * 24 * 7;
const FALLBACK_KEY_NAME = "session-jwt-v1";
let cachedFallbackKey: Uint8Array | undefined;
let pendingFallbackKey: Promise<Uint8Array> | undefined;

/** A configured secret is preferred; previews share a random DB-backed key. */
async function signingKey(): Promise<Uint8Array> {
  const configured = process.env.JWT_SECRET || process.env.AUTH_SECRET;
  if (configured) {
    if (configured.length < 32) throw new Error("JWT_SECRET must contain at least 32 characters");
    return new TextEncoder().encode(configured);
  }

  if (cachedFallbackKey) return cachedFallbackKey;
  if (!pendingFallbackKey) {
    pendingFallbackKey = (async () => {
      await db.insert(appSecrets)
        .values({ name: FALLBACK_KEY_NAME, value: randomBytes(48).toString("hex") })
        .onConflictDoNothing({ target: appSecrets.name });
      const [stored] = await db.select({ value: appSecrets.value })
        .from(appSecrets)
        .where(eq(appSecrets.name, FALLBACK_KEY_NAME))
        .limit(1);
      if (!stored) throw new Error("Could not initialize the session signing key");
      return new TextEncoder().encode(stored.value);
    })();
  }

  try {
    cachedFallbackKey = await pendingFallbackKey;
    return cachedFallbackKey;
  } catch (error) {
    pendingFallbackKey = undefined;
    throw error;
  }
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ name: user.name, email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(await signingKey());

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_LENGTH,
  });
  return token;
}

/** Verify a signed token supplied in a request body, without reading headers or cookies. */
export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, await signingKey(), { algorithms: ["HS256"] });
    if (payload.sub && typeof payload.name === "string" && typeof payload.email === "string") {
      return { id: payload.sub, name: payload.name, email: payload.email };
    }
  } catch { /* Expired, malformed or incorrectly signed token. */ }
  return null;
}

/** Prefer the app-specific preview header, then bearer or HTTP-only cookie. */
export async function getSession(): Promise<SessionUser | null> {
  const requestHeaders = await headers();
  const previewToken = requestHeaders.get("x-dayflow-session");
  const bearer = requestHeaders.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  const cookie = (await cookies()).get(COOKIE_NAME)?.value;

  for (const token of [previewToken, bearer, cookie]) {
    if (!token) continue;
    const user = await verifySessionToken(token);
    if (user) return user;
  }
  return null;
}

export async function clearSession() {
  (await cookies()).delete(COOKIE_NAME);
}
