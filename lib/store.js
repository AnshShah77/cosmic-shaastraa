import { get, list, put } from "@vercel/blob";

const PREFIX = "reports/";
export async function saveReport(report) {
  const pathname = PREFIX + report.id + ".json";
  await put(pathname, JSON.stringify(report), {
    access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json"
  });
  return report;
}
export async function readReport(id) {
  if (!/^CS-[A-Z0-9-]{6,64}$/.test(id)) return null;
  const file = await get(PREFIX + id + ".json", { access: "private" });
  if (!file || file.statusCode !== 200) return null;
  return JSON.parse(await new Response(file.stream).text());
}
export async function listReports() {
  const { blobs } = await list({ prefix: PREFIX, limit: 200 });
  const values = await Promise.all(blobs.map(async blob => {
    try {
      const file = await get(blob.pathname, { access: "private" });
      if (!file || file.statusCode !== 200) return null;
      return JSON.parse(await new Response(file.stream).text());
    } catch { return null; }
  }));
  return values.filter(Boolean).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
