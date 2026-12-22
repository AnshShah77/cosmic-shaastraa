import { issueSession, safePasswordCheck } from "../../lib/auth.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) return res.status(503).json({ error: "Admin sign-in is not configured." });
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!safePasswordCheck(password)) return res.status(401).json({ error: "Incorrect password." });
  issueSession(res);
  return res.status(200).json({ ok: true });
}
