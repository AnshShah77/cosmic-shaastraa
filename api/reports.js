import { isAdmin } from "../lib/auth.js";
import { calculateCharts } from "../lib/navamsha.js";
import { generateInterpretation } from "../lib/gemini.js";
import { resolveBirthplace } from "../lib/geocode.js";
import { listReports, saveReport } from "../lib/store.js";
import { randomUUID, randomInt } from "node:crypto";

const TAROT_DECK = ["The Fool","The Magician","The High Priestess","The Empress","The Emperor","The Hierophant","The Lovers","The Chariot","Strength","The Hermit","Wheel of Fortune","Justice","The Hanged Man","Death","Temperance","The Devil","The Tower","The Star","The Moon","The Sun","Judgement","The World","Ace of Wands","Two of Wands","Three of Wands","Four of Wands","Five of Wands","Six of Wands","Seven of Wands","Eight of Wands","Nine of Wands","Ten of Wands","Page of Wands","Knight of Wands","Queen of Wands","King of Wands","Ace of Cups","Two of Cups","Three of Cups","Four of Cups","Five of Cups","Six of Cups","Seven of Cups","Eight of Cups","Nine of Cups","Ten of Cups","Page of Cups","Knight of Cups","Queen of Cups","King of Cups","Ace of Swords","Two of Swords","Three of Swords","Four of Swords","Five of Swords","Six of Swords","Seven of Swords","Eight of Swords","Nine of Swords","Ten of Swords","Page of Swords","Knight of Swords","Queen of Swords","King of Swords","Ace of Pentacles","Two of Pentacles","Three of Pentacles","Four of Pentacles","Five of Pentacles","Six of Pentacles","Seven of Pentacles","Eight of Pentacles","Nine of Pentacles","Ten of Pentacles","Page of Pentacles","Knight of Pentacles","Queen of Pentacles","King of Pentacles"];
const TAROT_POSITIONS = ["Annual Overview","Career, Business & Success","Money & Finance","Love & Relationships","Family & Home","Education & Learning","Health & Wellness","Spiritual Growth","Major Events","Important Periods","Practical Guidance","Final Advice"];
function drawTarotSpread() {
  const deck = [...TAROT_DECK];
  const cards = [];
  for (let position = 1; position <= 12; position++) {
    const index = randomInt(deck.length);
    const cardName = deck.splice(index, 1)[0];
    cards.push({ position, cardName, orientation: randomInt(2) ? "upright" : "reversed", lifeArea: TAROT_POSITIONS[position - 1] });
  }
  return cards;
}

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
    const name = String(body.name || "").trim();
    const place = String(body.place || "").trim();
    const dob = String(body.dob || "");
    const time = String(body.time || "");
    if (!name || name.length > 100 || !place || place.length > 160 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dob) || !/^\d{2}:\d{2}$/.test(time)) {
      return fail(res, 400, "Enter a valid name, birth date, birth time and birthplace.");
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
    const tarotCards = drawTarotSpread();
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
      tarotCards,
      language: "English",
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
