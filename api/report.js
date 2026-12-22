import { isAdmin } from "../lib/auth.js";
import { readReport, saveReport } from "../lib/store.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!isAdmin(req)) return res.status(401).json({ error: "Please sign in again." });
  const id = String(req.query.id || "");
  if (!id) return res.status(400).json({ error: "Report ID is required." });
  try {
    const report = await readReport(id);
    if (!report) return res.status(404).json({ error: "Report not found." });
    if (req.method === "GET") return res.status(200).json({ report });
    if (req.method === "PATCH") {
      const status = req.body?.status;
      if (!["Draft", "Ready for review", "Approved"].includes(status)) return res.status(400).json({ error: "Invalid report status." });
      report.status = status;
      report.updatedAt = new Date().toISOString();
      await saveReport(report);
      return res.status(200).json({ report: { id: report.id, status: report.status } });
    }
    return res.status(405).json({ error: "Method not allowed" });
  } catch { return res.status(500).json({ error: "Could not open this report." }); }
}
