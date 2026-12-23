import { isAdmin } from "../lib/auth.js";
import { calculateCharts } from "../lib/navamsha.js";
import { generateInterpretation } from "../lib/gemini.js";
import { resolveBirthplace } from "../lib/geocode.js";
import { listReports, saveReport } from "../lib/store.js";
import { randomUUID } from "node:crypto";

function fail(res, status, message) { return res.status(status).json({ error: message }); }
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!isAdmin(req)) return fail(res, 401, "Please sign in again.");
  if (req.method === "GET") {
    try {
      const reports = await listReports();
      return res.status(200).json({ reports: reports.map(r => ({
        id: r.id, name: r.profile.name, place: r.profile.place, reportType: r.reportType,
        language: r.language, status: r.status, createdAt: r.createdAt
      })) });
    } catch {
      return fail(res, 500, "Could not load saved reports. Check private storage configuration.");
    }
  }
  if (req.method !== "POST") return fail(res, 405, "Method not allowed");
  try {
    const body = req.body || {};
    const tarotCards = Array.isArray(body.tarotCards) ? body.tarotCards : [];
    const name = String(body.name || "").trim();
    const place = String(body.place || "").trim();
    const dob = String(body.dob || "");
    const time = String(body.time || "");
    if (!name || name.length > 100 || !place || place.length > 160 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dob) || !/^\d{2}:\d{2}$/.test(time)) {
      return fail(res, 400, "Enter a valid name, birth date, birth time and birthplace.");
    }
    if (tarotCards.length !== 12 || tarotCards.some((card, index) => !card || Number(card.position) !== index + 1 || !String(card.cardName || "").trim() || !["upright","reversed"].includes(card.orientation || "upright"))) {
      return fail(res, 400, "Enter exactly 12 Tarot cards in positions 1–12, with each card name and orientation.");
    }

    // Resolve coordinates and the historical UTC offset from the birthplace and local birth time.
    const location = await resolveBirthplace(place, dob, time);
    const [year, month, date] = dob.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);
    const birth = {
      year, month, date, hours, minutes, seconds: 0,
      latitude: location.latitude,
      longitude: location.longitude,
      timezone: location.timezone
    };
    const chart = await calculateCharts(birth);
    const id = "CS-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + randomUUID().slice(0, 8).toUpperCase();
    const report = {
      id,
      profile: {
        name, dob, time, place,
        resolvedPlace: location.resolvedPlace,
        latitude: location.latitude,
        longitude: location.longitude,
        timezone: location.timezone,
        timezoneName: location.timezoneName
      },
      reportType: "ASTRO TAROT 2027 REPORT",
      targetYear: 2027,
      tarotCards: tarotCards.map((card, index) => ({ position: index + 1, cardName: String(card.cardName).trim(), orientation: card.orientation || "upright" })),
      language: ["English", "Hindi", "Gujarati"].includes(body.language) ? body.language : "English",
      status: "Ready for review",
      createdAt: new Date().toISOString(),
      chart,
      interpretation: null,
      generationStatus: "Generating AI interpretation"
    };
    report.interpretation = await generateInterpretation(report);
    report.generationStatus = "Complete";
    await saveReport(report);
    return res.status(201).json({ report: {
      id: report.id, name, place, reportType: report.reportType, language: report.language,
      status: report.status, createdAt: report.createdAt,
      generationStatus: report.generationStatus
    }});
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status : 502;
    return fail(res, status, error.message || "Chart calculation failed. Please retry.");
  }
}
