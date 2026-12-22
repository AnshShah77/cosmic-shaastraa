import { isAdmin } from "../lib/auth.js";
import { readReport, saveReport } from "../lib/store.js";
import { generateInterpretation } from "../lib/gemini.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!isAdmin(req)) return res.status(401).json({ error: "Please sign in again." });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  const id = String(req.body?.id || req.query.id || "");
  if (!id) return res.status(400).json({ error: "Report ID is required." });
  try {
    const report = await readReport(id);
    if (!report) return res.status(404).json({ error: "Report not found." });
    const interpretation = await generateInterpretation(report);
    report.interpretation = interpretation;
    report.generationStatus = "Complete";
    report.updatedAt = new Date().toISOString();
    await saveReport(report);
    return res.status(200).json({ report: { id: report.id, generationStatus: report.generationStatus } });
  } catch (error) {
    console.error("Gemini report generation failed", { reportId: id, message: error.message });
    return res.status(error.status || 502).json({ error: error.message || "AI report generation failed. Please retry." });
  }
}