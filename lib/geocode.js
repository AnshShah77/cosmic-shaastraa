const cache = new Map();

function offsetAt(epochMs, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "longOffset"
  }).formatToParts(new Date(epochMs));
  const label = parts.find(part => part.type === "timeZoneName")?.value || "GMT";
  if (label === "GMT" || label === "UTC") return 0;
  const match = label.match(/^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) throw new Error("Could not determine the birthplace UTC offset.");
  const value = Number(match[2]) + Number(match[3]) / 60 + Number(match[4] || 0) / 3600;
  return (match[1] === "-" ? -1 : 1) * value;
}

function offsetForLocalBirth(dob, time, timeZone) {
  const [year, month, day] = dob.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const localAsUtc = Date.UTC(year, month - 1, day, hours, minutes, 0);
  const check = new Date(localAsUtc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day ||
      hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error("Enter a valid birth date and time.");
  }
  let offset = 0;
  for (let i = 0; i < 4; i++) {
    const next = offsetAt(localAsUtc - offset * 3600000, timeZone);
    if (Math.abs(next - offset) < 0.000001) break;
    offset = next;
  }
  return Number(offset.toFixed(6));
}

export async function resolveBirthplace(place, dob, time) {
  const query = String(place || "").trim();
  if (!query) throw Object.assign(new Error("Enter the birthplace, including its state/region and country."), { status: 400 });
  const cacheKey = query.toLocaleLowerCase();
  let location = cache.get(cacheKey);
  if (!location) {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search = new URLSearchParams({ name: query, count: "10", language: "en", format: "json" }).toString();
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw Object.assign(new Error("Birthplace lookup is temporarily unavailable. Please retry."), { status: 502 });
    const payload = await response.json();
    const results = Array.isArray(payload.results) ? payload.results : [];
    if (!results.length) throw Object.assign(new Error("Birthplace not found. Add the state/region and country, then retry."), { status: 422 });
    const first = results[0];
    if (!Number.isFinite(first.latitude) || !Number.isFinite(first.longitude) || !first.timezone) {
      throw Object.assign(new Error("The selected birthplace did not return coordinates and a time zone. Please enter a more specific place."), { status: 422 });
    }
    location = {
      latitude: Number(first.latitude),
      longitude: Number(first.longitude),
      timezoneName: String(first.timezone),
      resolvedPlace: [first.name, first.admin1, first.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ")
    };
    cache.set(cacheKey, location);
  }
  const timezone = offsetForLocalBirth(dob, time, location.timezoneName);
  return { ...location, timezone };
}
