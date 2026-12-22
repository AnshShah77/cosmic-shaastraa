const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent";
const SYSTEM_PROMPT = [
"You are the Vedic Parashari interpretation writer for Cosmic Shaastra.",
"Use only the supplied Navamsha chart calculations with Lahiri ayanamsha. Never calculate or guess placements, degrees, houses, nakshatras, dignity, yogas, Dasha dates or transit dates.",
"If a field is missing or ambiguous, state that it is unavailable. Only discuss aspects, house lordships, dignity, combustion, retrogression and transits when the supplied data supports them.",
"Do not make diagnoses, guaranteed predictions, fear-based claims, financial guarantees or gemstone prescriptions. Health content must be non-diagnostic and encourage qualified medical care.",
"Do not include Tarot unless a Tarot spread is explicitly supplied. Do not present astrology as scientific certainty.",
"Write polished, warm, detailed, non-repetitive content in the requested language. Explain astrological reasoning accessibly.",
"Return only valid JSON with fields: executiveSummary, chartOverview, planetaryInsights (array of planet, placement, interpretation), dashaOverview, annualOverview, career, finance, relationships, familyHome, education, wellness, spiritualGrowth, importantPeriods (array of period, dates, guidance), practicalGuidance (array), closingSummary, limitations (array).",
"Each major theme should have 2–3 substantive paragraphs. Never invent missing chart or timing data."
].join("\n");
function extractJson(value) {
  let cleaned = String(value || "").trim();
  if (cleaned.startsWith("```")) cleaned = cleaned.slice(cleaned.indexOf("\n") + 1);
  if (cleaned.endsWith("```")) cleaned = cleaned.slice(0, -3).trim();
  try { return JSON.parse(cleaned); } catch {}
  const start = cleaned.indexOf("{"), end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
  throw new Error("Gemini returned an invalid report structure. Please retry generation.");
}
function validateReport(value) {
  const required = ["executiveSummary","chartOverview","dashaOverview","annualOverview","career","finance","relationships","familyHome","education","wellness","spiritualGrowth","closingSummary"];
  for (const key of required) if (typeof value?.[key] !== "string" || value[key].trim().length < 40) throw new Error("Gemini report is incomplete (" + key + "). Please retry generation.");
  if (!Array.isArray(value.planetaryInsights) || value.planetaryInsights.length < 3) throw new Error("Gemini did not return enough planetary interpretation. Please retry generation.");
  if (!Array.isArray(value.practicalGuidance) || value.practicalGuidance.length < 3) throw new Error("Gemini did not return practical guidance. Please retry generation.");
  return value;
}
export async function generateInterpretation(report) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) { const error = new Error("GEMINI_API_KEY is not configured in Vercel."); error.status = 503; throw error; }
  const payload = { client: { name: report.profile?.name, dateOfBirth: report.profile?.dob, localBirthTime: report.profile?.time, birthplace: report.profile?.resolvedPlace || report.profile?.place, timezone: report.profile?.timezoneName || report.profile?.timezone }, reportType: report.reportType, requestedLanguage: report.language || "English", methodology: "Vedic Parashari, Lahiri / Chitrapaksha, geocentric, mean nodes", chartCalculations: report.chart, annualTarget: report.targetYear || null, instructions: ["Use only supplied calculation data.","Do not assume missing transit data exists.","Do not create Tarot content.","Include explicit dates only where present in provider output.","Record limitations instead of guessing."] };
  const response = await fetch(ENDPOINT + "?key=" + encodeURIComponent(apiKey), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ system_instruction: { parts: [{ text: SYSTEM_PROMPT }] }, contents: [{ role: "user", parts: [{ text: "Create the report interpretation from this data. Return only the required JSON.\n\n" + JSON.stringify(payload) }] }], generationConfig: { temperature: 0.35, responseMimeType: "application/json", maxOutputTokens: 8192 } }), signal: AbortSignal.timeout(55000) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) { const detail = body?.error?.message || "Gemini request failed (" + response.status + ")."; const error = new Error(String(detail).slice(0, 500)); error.status = response.status === 429 ? 429 : response.status >= 500 ? 502 : 400; throw error; }
  const generated = body?.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("") || "";
  if (!generated) throw new Error("Gemini returned no report content. Please retry.");
  return validateReport(extractJson(generated));
}