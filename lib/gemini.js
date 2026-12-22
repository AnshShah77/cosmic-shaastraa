const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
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
function interactionText(body) {
  if (typeof body?.output_text === "string" && body.output_text.trim()) return body.output_text.trim();
  const steps = Array.isArray(body?.steps) ? body.steps : [];
  return steps
    .filter(step => step?.type === "model_output")
    .flatMap(step => Array.isArray(step.content) ? step.content : [])
    .filter(part => part?.type === "text" && typeof part.text === "string")
    .map(part => part.text)
    .join("\n").trim();
}
async function requestInteraction(model, apiKey, input) {
  let response;
  try {
    response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      model,
      input,
      system_instruction: SYSTEM_PROMPT,
      response_format: { type: "text", mime_type: "application/json" },
      generation_config: { thinking_level: "low", max_output_tokens: 8192 },
      store: false
    }),
    signal: AbortSignal.timeout(45000)
    });
  } catch (cause) {
    if (cause?.name === "TimeoutError" || cause?.name === "AbortError") {
      const error = new Error("Gemini is taking longer than expected. Please retry; no report was saved.");
      error.status = 504;
      error.retryable = false;
      throw error;
    }
    throw cause;
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = body?.error?.message || body?.message || "Gemini request failed (" + response.status + ").";
    const error = new Error(String(detail).slice(0, 500));
    error.status = response.status === 429 ? 429 : response.status >= 500 ? 502 : 400;
    error.retryable = response.status === 429 || response.status >= 500;
    throw error;
  }
  return body;
}
export async function generateInterpretation(report) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) { const error = new Error("GEMINI_API_KEY is not configured in Vercel."); error.status = 503; throw error; }
  const payload = { client: { name: report.profile?.name, dateOfBirth: report.profile?.dob, localBirthTime: report.profile?.time, birthplace: report.profile?.resolvedPlace || report.profile?.place, timezone: report.profile?.timezoneName || report.profile?.timezone }, reportType: report.reportType, requestedLanguage: report.language || "English", methodology: "Vedic Parashari, Lahiri / Chitrapaksha, geocentric, mean nodes", chartCalculations: report.chart, annualTarget: report.targetYear || null, instructions: ["Use only supplied calculation data.","Do not assume missing transit data exists.","Do not create Tarot content.","Include explicit dates only where present in provider output.","Record limitations instead of guessing."] };
  const input = "Create the report interpretation from this data. Return only the required JSON.\n\n" + JSON.stringify(payload);
  const models = [MODEL, process.env.GEMINI_FALLBACK_MODEL || "gemini-3.8-flash"];
  let lastError;
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const body = await requestInteraction(model, apiKey, input);
        const generated = interactionText(body);
        if (!generated) {
          const status = body?.status || "unknown";
          const types = (body?.steps || []).map(step => step?.type).join(",") || "none";
          const error = new Error("Gemini completed without text output (status: " + status + "; steps: " + types + ").");
          error.retryable = true;
          throw error;
        }
        return validateReport(extractJson(generated));
      } catch (error) {
        lastError = error;
        if (!error.retryable) throw error;
        if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 1200));
      }
    }
  }
  const error = new Error("Gemini is temporarily unavailable on the primary and fallback models. Please retry in a few minutes. " + (lastError?.message || ""));
  error.status = 503;
  throw error;
}
