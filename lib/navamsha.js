const BASE = "https://api.navamsha.in";

export async function calculateCharts(birth) {
  const apiKey = process.env.NAVAMSHA_API_KEY;
  if (!apiKey) throw new Error("Navamsha API key is not configured in Vercel.");
  const request = {
    year: birth.year, month: birth.month, date: birth.date,
    hours: birth.hours, minutes: birth.minutes, seconds: birth.seconds || 0,
    latitude: birth.latitude, longitude: birth.longitude, timezone: birth.timezone,
    settings: {
      ayanamsha: "lahiri",
      node_type: "mean",
      observation_point: "geocentric",
      language: "en"
    }
  };
  async function post(path) {
    const response = await fetch(BASE + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(25000)
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { message: text.slice(0, 500) }; }
    if (!response.ok) {
      const message = response.status === 401 || response.status === 403
        ? "Navamsha rejected the API key. Check the key in your Vercel environment variables."
        : (data.detail?.[0]?.msg || data.message || `Navamsha request failed (${response.status}).`);
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }
    if (!data || data.statusCode >= 400) throw new Error("Navamsha returned an unsuccessful calculation response.");
    return data.output ?? data;
  }
  const [rasi, navamsha, dasha] = await Promise.all([
    post("/api/v1/kundali/basic"),
    post("/api/v1/divisional/d9"),
    post("/api/v1/astrology/dasha-periods")
  ]);
  return { rasi, navamsha, dasha, calculation: { provider: "Navamsha", ayanamsha: "Lahiri / Chitrapaksha", nodeType: "mean", observationPoint: "geocentric" } };
}
