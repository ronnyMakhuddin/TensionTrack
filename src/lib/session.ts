import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "tt_session";
export const SESSION_DAYS = 30;

export type SessionPayload = { sub: string; name: string };

async function getSecret(): Promise<Uint8Array> {
  const raw = process.env.AUTH_SECRET;
  if (raw && raw.length >= 16) return new TextEncoder().encode(raw);
  // Fallback: turunkan secret dari DATABASE_URL agar aplikasi tetap jalan
  // walau AUTH_SECRET belum diisi. Sangat disarankan mengisi AUTH_SECRET.
  const base = process.env.DATABASE_URL || process.env.POSTGRES_URL || "tensiontrack-dev-secret";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`tt:${base}`));
  return new Uint8Array(digest);
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT({ name: payload.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(await getSecret());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await getSecret(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return { sub: payload.sub, name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}
