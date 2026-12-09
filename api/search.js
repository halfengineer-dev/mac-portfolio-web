import { executeWebSearch } from "../server/safariApi.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  const reqUrl = new URL(req.url || "/", "http://localhost");
  const fwd = req.headers?.["x-forwarded-for"];
  const clientIp =
    typeof fwd === "string" && fwd.trim()
      ? fwd.split(",")[0].trim()
      : req.socket?.remoteAddress || "vercel";

  const result = await executeWebSearch({
    query: reqUrl.searchParams.get("q") || req.query?.q || "",
    page: reqUrl.searchParams.get("page") || req.query?.page || "1",
    count: reqUrl.searchParams.get("count") || req.query?.count || "10",
    engine: reqUrl.searchParams.get("engine") || req.query?.engine || "auto",
    clientIp,
  });

  res.statusCode = result.status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      res.setHeader(k, v);
    }
  }
  res.end(JSON.stringify(result.body));
}
