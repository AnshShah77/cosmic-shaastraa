import PDFDocument from "pdfkit";
import { isAdmin } from "../lib/auth.js";
import { readReport } from "../lib/store.js";

function section(doc, title, value) {
  doc.moveDown(0.7).font("Helvetica-Bold").fontSize(13).fillColor("#392c4a").text(title);
  doc.moveDown(0.25).font("Helvetica").fontSize(8.5).fillColor("#34303b").text(value, { width: 495, lineGap: 2 });
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!isAdmin(req)) return res.status(401).json({ error: "Please sign in again." });
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const report = await readReport(String(req.query.id || ""));
  if (!report) return res.status(404).json({ error: "Report not found." });
  const safeName = report.profile.name.replace(/[^a-z0-9-_]/gi, "_").slice(0, 40);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${safeName}-cosmic-shaastra.pdf"`);
  const doc = new PDFDocument({ size: "A4", margin: 48, bufferPages: true });
  doc.pipe(res);
  doc.fillColor("#332642").font("Helvetica-Bold").fontSize(24).text("COSMIC SHAASTRA");
  doc.moveDown(0.2).font("Helvetica").fontSize(10).fillColor("#8a7d91").text("VEDIC ASTROLOGY REPORT · PARASHARI");
  doc.moveDown(1).font("Helvetica-Bold").fontSize(18).fillColor("#332642").text(report.profile.name);
  doc.font("Helvetica").fontSize(10).fillColor("#4d4854")
    .text(`Birth: ${report.profile.dob} · ${report.profile.time}`)
    .text(`Place: ${report.profile.place}`)
    .text(`Coordinates: ${report.profile.latitude}, ${report.profile.longitude} · UTC offset ${report.profile.timezone}`)
    .text(`Report: ${report.reportType} · Language preference: ${report.language}`)
    .text(`Report ID: ${report.id} · Status: ${report.status}`);
  section(doc, "CALCULATION METHOD", "Provider: Navamsha API | Ayanamsha: Lahiri / Chitrapaksha | Node: Mean | Observation: Geocentric. Calculations are generated from the birth details entered by the administrator.");
  section(doc, "D1 · RASHI / BIRTH CHART", JSON.stringify(report.chart.rasi, null, 2).slice(0, 14000));
  section(doc, "D9 · NAVAMSHA", JSON.stringify(report.chart.navamsha, null, 2).slice(0, 10000));
  section(doc, "VIMSHOTTARI DASHA", JSON.stringify(report.chart.dasha, null, 2).slice(0, 10000));
  doc.moveDown(1).fontSize(8).fillColor("#8a7d91").text("Administrative report. Verify sensitive birth-time and location inputs before interpretation. Astrology is a traditional belief system and not a substitute for professional advice.", { align: "left" });
  doc.end();
}
