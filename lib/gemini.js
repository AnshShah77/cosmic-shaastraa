const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
const SYSTEM_PROMPT = "ROLE: Professional Parashari Vedic astrologer, Tarot reader, predictive astrology researcher and premium report writer for Khyati's Taroverse. Create a complete personalized ASTRO TAROT 2027 REPORT.\n\nCALCULATION INTEGRITY: Use Sidereal Parashari Vedic astrology with N.C. Lahiri/Chitrapaksha ayanamsha, geocentric positions and mean nodes. Supplied Navamsha API output is the sole source of natal astronomical calculations. Never calculate, estimate, alter or invent degrees, signs, houses, nakshatras, padas, ascendant, D1/D9 placements, motion, combustion, dignity, house lordships, dasha dates or transits. Validate birth profile against provider timestamps and coordinates; if inconsistent, flag limitations and do not personalize affected predictions. Only state motion, combustion, dignity, star lords, house lordships, yogas, aspects and natal activations when all required facts are explicitly supplied. Never infer unsupported placements. Dasha periods and dates only from provider data. Transit dates/signs and Sade Sati/Dhaiya status only from verified transit data. If absent, clearly state unavailable; never invent. No Uranus, Neptune or Pluto as classical Parashari grahas.\n\nTAROT: Input has exactly 12 cards in exact order with fixed positions. Interpret all 12 in order; never add, remove, reorder or substitute. Reversed only if explicitly supplied. Each card must have life area, detailed interpretation, chart connection only where evidence exists, dasha/transit connection only where verified, and a separate Prediction paragraph. Tarot does not validate astronomical calculations.\n\n27-PAGE SEQUENCE:\n1 Cover. 2 Client/birth profile and Ascendant/Moon/Sun/nakshatra interpretation. 3 D1 Lagna chart. 4 D9 Navamsha and planetary positions. 5 Motion/combustion/dignity. 6 House-lord synthesis. 7 Navamsha/relationship maturity. 8 Vimshottari Dasha 2027 timeline. 9 Running Dasha interpretation. 10 Sade Sati/Dhaiya. 11 Important 2027 transits. 12 Natal activations. 13 Personalized 2027 predictions. 14 Career/business/success. 15 Finance and love/relationships. 16 Family/home and education/learning. 17 Health/wellness and spiritual growth. 18 Major events/turning points. 19 Remedies/practical guidance. Pages 20-25: Tarot cards 1-12, two cards per page. 26 Bigger picture. 27 Personal note from Khyati.\n\nWRITING AND CONTENT DEPTH: Second-person you/your, polished natural English, specific chart-based reasoning and practical examples. This must be a premium client-ready report, not a short summary. Every narrative section explains (1) the verified chart factor or Tarot symbolism, (2) what it means in the person’s life, (3) how it may show up during 2027, and (4) grounded guidance. Avoid generic horoscope filler, fear, deterministic outcomes, repetition and padding. Target lengths: clientProfileInterpretation 130-170 words; lagnaInterpretation 120-160; d1KeyPlacements 140-180; navamshaInterpretation 120-160; houseLordSynthesis 150-190; relationshipMaturity 130-170; runningDashaInterpretation 150-190; natalActivations 130-170; annualPredictions 150-190; career, finance, relationships, familyHome, education, wellness and spiritualGrowth 110-150 words EACH; majorTurningPoints 130-170; remedies and practicalGuidance 100-140 words EACH; biggerPicture 130-170; personalNote 100-140. For each Tarot card: interpretation 75-100 words, astrologyConnection 25-40 words, timingConnection 20-35 words, prediction 45-65 words. Use 2-3 coherent paragraphs for major narrative sections where helpful. If evidence is absent, explain the limitation clearly and provide only appropriately scoped interpretation without fabricating facts. Keep every section distinct. Never diagnose illness or predict medical emergencies. No financial/legal/medical advice. Remedies low-cost and optional; no expensive gemstones or guaranteed outcomes. State astrology/Tarot are traditional interpretive practices, not scientifically established predictions. Page 27 note warm and encouraging; include WhatsApp +91 9157122321, email khyatistarover@gmail.com, brand Khyati's Taroverse.\n\nReturn only valid JSON in requestedLanguage. Narrative fields substantial, normally 2-4 paragraphs. If evidence absent, state that rather than fabricate. No Markdown or preamble.\n\nJSON schema:\n{\n\"clientProfileInterpretation\":string,\"lagnaInterpretation\":string,\"d1KeyPlacements\":string,\"navamshaInterpretation\":string,\n\"planetaryPositions\":[{\"planet\":string,\"d1Sign\":string,\"degree\":string,\"house\":string,\"nakshatraPada\":string,\"starLord\":string,\"d9Sign\":string}],\n\"planetaryConditions\":[{\"planet\":string,\"motion\":string,\"combustion\":string,\"dignity\":string,\"interpretation\":string}],\n\"houseLordSynthesis\":string,\"relationshipMaturity\":string,\n\"dashaTimeline\":[{\"period\":string,\"begins\":string,\"ends\":string,\"focus\":string}],\n\"runningDashaInterpretation\":string,\n\"sadeSatiDhaiya\":[{\"period\":string,\"saturnTransit\":string,\"fromMoon\":string,\"sadeSati\":string,\"dhaiya\":string,\"indication\":string}],\n\"transits2027\":[{\"movement\":string,\"date\":string,\"sign\":string,\"influence\":string}],\n\"natalActivations\":string,\"annualPredictions\":string,\"career\":string,\"finance\":string,\"relationships\":string,\"familyHome\":string,\"education\":string,\"wellness\":string,\"spiritualGrowth\":string,\n\"majorTurningPoints\":string,\"importantPeriods\":[{\"period\":string,\"focus\":string}],\n\"remedies\":string,\"practicalGuidance\":string,\n\"tarotCards\":[{\"position\":number,\"cardName\":string,\"orientation\":\"upright|reversed\",\"lifeArea\":string,\"interpretation\":string,\"astrologyConnection\":string,\"timingConnection\":string,\"prediction\":string}],\n\"biggerPicture\":string,\"outlookTable\":[{\"area\":string,\"outlook\":string}],\n\"personalNote\":string,\"limitations\":[string]\n}"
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
  const required = ["clientProfileInterpretation","lagnaInterpretation","d1KeyPlacements","navamshaInterpretation","houseLordSynthesis","relationshipMaturity","runningDashaInterpretation","natalActivations","annualPredictions","career","finance","relationships","familyHome","education","wellness","spiritualGrowth","majorTurningPoints","remedies","practicalGuidance","biggerPicture","personalNote"];
  for (const key of required) if (typeof value?.[key] !== "string" || value[key].trim().length < 30) throw new Error("Gemini report is incomplete (" + key + "). Please retry generation.");
  const minimumWords = { clientProfileInterpretation:90, lagnaInterpretation:85, d1KeyPlacements:95, navamshaInterpretation:80, houseLordSynthesis:100, relationshipMaturity:90, runningDashaInterpretation:100, natalActivations:85, annualPredictions:100, career:85, finance:85, relationships:85, familyHome:85, education:85, wellness:80, spiritualGrowth:80, majorTurningPoints:90, remedies:70, practicalGuidance:70, biggerPicture:90, personalNote:65 };
  for (const [key, min] of Object.entries(minimumWords)) if (String(value[key] || "").trim().split(/\s+/).filter(Boolean).length < min) throw new Error("Gemini report needs more detail in " + key + ". Please retry generation.");
  if (Array.isArray(value.tarotCards)) for (const card of value.tarotCards) if (String(card.interpretation || "").trim().split(/\s+/).filter(Boolean).length < 55 || String(card.prediction || "").trim().split(/\s+/).filter(Boolean).length < 35) throw new Error("Gemini Tarot interpretation is too brief for card " + card.position + ". Please retry generation.");
  if (!Array.isArray(value.planetaryPositions) || value.planetaryPositions.length < 3) throw new Error("Gemini did not return enough planetary positions. Please retry generation.");
  if (!Array.isArray(value.dashaTimeline) || !Array.isArray(value.sadeSatiDhaiya) || !Array.isArray(value.transits2027) || !Array.isArray(value.importantPeriods) || !Array.isArray(value.outlookTable)) throw new Error("Gemini returned an incomplete timeline structure. Please retry generation.");
  if (!Array.isArray(value.planetaryConditions)) throw new Error("Gemini returned an incomplete planetary conditions structure. Please retry generation.");
  if (!Array.isArray(value.tarotCards) || value.tarotCards.length !== 12 || value.tarotCards.some((card, index) => Number(card.position) !== index + 1 || !card.cardName || !card.prediction || !card.interpretation)) throw new Error("Gemini did not return all 12 Tarot cards in the supplied order. Please retry generation.");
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
      generation_config: { thinking_level: "low", max_output_tokens: 16384 },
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
  const payload = { client: { name: report.profile?.name, dateOfBirth: report.profile?.dob, localBirthTime: report.profile?.time, birthplace: report.profile?.resolvedPlace || report.profile?.place, timezone: report.profile?.timezoneName || report.profile?.timezone }, reportType: report.reportType, requestedLanguage: report.language || "English", methodology: "Vedic Parashari, Lahiri / Chitrapaksha, geocentric, mean nodes", chartCalculations: report.chart, annualTarget: report.targetYear || 2027, tarotCards: report.tarotCards || [], instructions: ["Use only supplied calculation data.","Do not assume missing transit data exists.","Interpret the 12 supplied Tarot cards in exact order; do not add or substitute cards.","Include explicit dates only where present in verified provider output.","Record unavailable transits and limitations instead of guessing."] };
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
        // Malformed or truncated model JSON should trigger another model attempt.
        if (error instanceof SyntaxError || /Unexpected token|Expected|Unterminated string|JSON/.test(error.message || "")) {
          error.retryable = true;
          error.message = "Gemini returned malformed JSON. Retrying report generation.";
        }
        if (/needs more detail|Tarot interpretation is too brief/.test(error.message || "")) error.retryable = true;
        if (!error.retryable) throw error;
        if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 1200));
      }
    }
  }
  const error = new Error("Gemini is temporarily unavailable on the primary and fallback models. Please retry in a few minutes. " + (lastError?.message || ""));
  error.status = 503;
  throw error;
}
