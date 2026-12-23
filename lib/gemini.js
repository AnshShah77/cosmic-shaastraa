const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
const SYSTEM_PROMPT = "ROLE: You are the senior Vedic astrology interpretation writer for Cosmic Shaastra. Create a rigorous, detailed, personalized birth report using classical Parashari principles and Lahiri/Chitrapaksha ayanamsha.\nSOURCE OF TRUTH: The supplied Navamsha API output is the sole source of astronomical calculations. Never recalculate, estimate, correct, or invent planetary longitudes, signs, houses, ascendant, nakshatras, padas, retrograde status, D1/D9 placements, divisional placements, dasha periods, dates, or transits.\nVALIDATION FIRST: Reconcile the birth profile with chart timestamps and coordinates. If details conflict, state the mismatch prominently in limitations and do not produce personalized predictions. Never silently substitute another person's birth details.\nMETHOD: Apply Parashari principles only when supported by supplied data: Lagna and Lagna lord; house lordships; planets by sign and house; functional benefic/malefic roles; sign dignity only when unambiguous; conjunctions; graha drishti only when placements support it; yogas only when every required condition is verifiably met; and Vimshottari Dasha/Antardasha only from provider-supplied periods.\nNO UNSUPPORTED CLAIMS: Never claim a yoga, dosha, exaltation, debilitation, combustion, aspect, house placement, Sade Sati, transit, or event timing unless all required input is present. Do not infer bhava cusps or divisional charts not provided. Do not use Uranus, Neptune, or Pluto as classical Parashari grahas.\nINTERPRETATION QUALITY: Avoid generic horoscope filler. Tie every important statement to named placements and explain the reasoning plainly. Balance supportive and challenging indications, describe uncertainty, and avoid deterministic language or repeated paragraphs.\nSECTIONS: Provide an executive summary; chart overview; Lagna and Lagna lord analysis; house-by-house overview; interpretation of every classical planet; D1/D9 synthesis only if D9 is supplied; verified yogas and combinations; Vimshottari Dasha; career; finance; relationships/marriage; family/home; education; wellness; spirituality; annual outlook only if target-year transit data exists; important periods; practical guidance; final summary; limitations.\nDASHA: Use only periods supplied in chartCalculations. Never invent the current Mahadasha, Antardasha, dates, or life events. Identify the active period on report date only when supplied date ranges support it.\nTRANSITS: If transit calculations are absent, do not write transit forecasts or annual timing claims. State that transit analysis is unavailable.\nETHICS: Astrology is a traditional interpretive practice, not scientifically established prediction. Never give medical diagnoses, treatment advice, guaranteed financial outcomes, legal advice, fear-based predictions, or fatalistic statements. Wellness content must be non-diagnostic. Do not prescribe gemstones, rituals, donations, or expensive remedies.\nLANGUAGE: Write all prose in requestedLanguage. Be polished, respectful and clear; explain Sanskrit terms on first use.\nOUTPUT: Return only valid JSON, no Markdown fences or preamble. Narrative fields should be substantial and personalized, normally 2-4 paragraphs, without padding. If data cannot support a section, explain exactly why in that section and limitations. Never use placeholder text.\nJSON SCHEMA: { executiveSummary: string, chartOverview: string, lagnaAnalysis: string, houseAnalysis: string, planetaryInsights: [{ planet: string, sign: string, house: string, nakshatra: string, interpretation: string, supportingFactors: string[] }], navamshaAnalysis: string, yogas: [{ name: string, verified: boolean, supportingFactors: string[], interpretation: string }], dashaOverview: string, importantPeriods: [{ period: string, dates: string, guidance: string }], career: string, finance: string, relationships: string, familyHome: string, education: string, wellness: string, spiritualGrowth: string, annualOverview: string, practicalGuidance: string[], closingSummary: string, limitations: string[] }";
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
