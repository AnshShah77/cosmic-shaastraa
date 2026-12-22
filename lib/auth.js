import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "cosmic_admin";
const WEEK = 60 * 60 * 24 * 7;

function signature(value) {
  return createHmac("sha256", process.env.SESSION_SECRET || "missing-secret").update(value).digest("base64url");
}
function parseCookies(header = "") {
  return Object.fromEntries(header.split(";").map(v => v.trim()).filter(Boolean).map(v => {
    const i = v.indexOf("="); return [v.slice(0, i), decodeURIComponent(v.slice(i + 1))];
  }));
}
export function issueSession(res) {
  const expires = String(Math.floor(Date.now() / 1000) + WEEK);
  const value = expires + "." + signature(expires);
  res.setHeader("Set-Cookie", `${COOKIE}=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${WEEK}`);
}
export function clearSession(res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`);
}
export function isAdmin(req) {
  const token = parseCookies(req.headers.cookie || "")[COOKIE];
  if (!token || !process.env.SESSION_SECRET) return false;
  const [expires, provided] = token.split(".");
  if (!expires || !provided || Number(expires) < Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(signature(expires));
  const actual = Buffer.from(provided);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export function requireAdmin(req, res) {
  if (isAdmin(req)) return true;
  res.status(401).json({ error: "Please sign in again." });
  return false;
}
export function safePasswordCheck(candidate) {
  const expected = process.env.ADMIN_PASSWORD || "";
  if (!expected || typeof candidate !== "string" || candidate.length > 200) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(candidate);
  return a.length === b.length && timingSafeEqual(a, b);
}
