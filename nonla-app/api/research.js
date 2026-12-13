/* ═══════════════════════════════════════════════════════════════
   api/research.js — hàm tra cứu & research trực tuyến cho Nón Lá

   Truy vấn song song 3 nguồn công khai (Google News RSS, Wikipedia API,
   OpenStreetMap Nominatim) và (nếu máy chủ có khoá model) tổng hợp ngắn
   kèm dẫn nguồn thật. Không bịa kết quả hay phán giá từng quán.
   ═══════════════════════════════════════════════════════════════ */

import { nguonHopLe, cauHinh, cors, kiemTraThan, quaTai, goiModel } from "./_chan.js";

export const config = { maxDuration: 60 };

const UA = "NonLaTravelApp/1.0 (https://nonla-etm.pages.dev)";
const TRUSTED_PRESS = /vnexpress|tuoi tre|tuoitre|thanh nien|thanhnien|lao dong|laodong|vietnamnet|vietnamplus|dan tri|dantri|chinh phu|baochinhphu|vtv|vov|nhan dan|nhandan|tin tuc|vnanet/i;

function decodeXml(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchJson(url, timeoutMs = 6000) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { "User-Agent": UA, Accept: "application/json" } });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(tm);
  }
}

async function fetchText(url, timeoutMs = 6000) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml" } });
    return r.ok ? await r.text() : "";
  } catch {
    return "";
  } finally {
    clearTimeout(tm);
  }
}

function parseGoogleNewsRss(xml) {
  if (!xml) return [];
  const items = [];
  const re = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const block = m[1];
    const rawTitle = decodeXml(/<title>([\s\S]*?)<\/title>/i.exec(block)?.[1] || "");
    const link = decodeXml(/<link>([\s\S]*?)<\/link>/i.exec(block)?.[1] || "");
    const pub = decodeXml(/<pubDate>([\s\S]*?)<\/pubDate>/i.exec(block)?.[1] || "");
    let source = decodeXml(/<source[^>]*>([\s\S]*?)<\/source>/i.exec(block)?.[1] || "");
    let title = rawTitle;
    if (!source && rawTitle.includes(" - ")) {
      const idx = rawTitle.lastIndexOf(" - ");
      source = rawTitle.slice(idx + 3).trim();
      title = rawTitle.slice(0, idx).trim();
    } else if (source && rawTitle.endsWith(` - ${source}`)) {
      title = rawTitle.slice(0, -(` - ${source}`.length)).trim();
    }
    if (!title || !/^https?:\/\//.test(link)) continue;
    let isoDate = "";
    if (pub) {
      const ts = Date.parse(pub);
      if (Number.isFinite(ts)) isoDate = new Date(ts).toISOString().slice(0, 10);
    }
    items.push({ title, source: source || "News", url: link, published: isoDate || pub.slice(0, 16) });
  }
  return items.sort((a, b) => Number(TRUSTED_PRESS.test(b.source)) - Number(TRUSTED_PRESS.test(a.source)));
}

async function searchNews(query, lang) {
  const qVi = `${query} Việt Nam`;
  const jobs = [
    fetchText(`https://news.google.com/rss/search?q=${encodeURIComponent(qVi)}&hl=vi&gl=VN&ceid=VN:vi`),
  ];
  if (lang && lang !== "vi") {
    jobs.push(fetchText(`https://news.google.com/rss/search?q=${encodeURIComponent(`${query} Vietnam`)}&hl=en-US&gl=US&ceid=US:en`));
  }
  const xmls = await Promise.all(jobs);
  const seen = new Set();
  const out = [];
  for (const xml of xmls) {
    for (const it of parseGoogleNewsRss(xml)) {
      const key = it.title.toLowerCase().slice(0, 60);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(it);
      if (out.length >= 5) return out;
    }
  }
  return out;
}

async function searchWiki(query, lang) {
  const langs = lang === "vi" ? ["vi", "en"] : ["en", "vi"];
  const results = await Promise.all(langs.map(async (lg) => {
    const s = await fetchJson(`https://${lg}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=1&format=json&origin=*`);
    const hit = s?.query?.search?.[0];
    if (!hit?.pageid) return null;
    const d = await fetchJson(`https://${lg}.wikipedia.org/w/api.php?action=query&pageids=${hit.pageid}&prop=extracts|info&exintro=1&explaintext=1&exchars=300&inprop=url&format=json&origin=*`);
    const pg = d?.query?.pages?.[String(hit.pageid)];
    if (!pg?.title || !pg?.fullurl) return null;
    return {
      title: pg.title,
      extract: decodeXml(pg.extract || "").slice(0, 280),
      url: pg.fullurl,
      lang: lg,
    };
  }));
  return results.filter(Boolean).slice(0, 2);
}

async function searchVenues(query) {
  const arr = await fetchJson(`https://nominatim.openstreetmap.org/search?format=json&limit=3&countrycodes=vn&addressdetails=1&q=${encodeURIComponent(query)}`);
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((x) => x?.display_name && x?.lat && x?.lon)
    .slice(0, 3)
    .map((x) => {
      const lat = Number(x.lat), lng = Number(x.lon);
      return {
        name: String(x.name || x.display_name.split(",")[0] || "").trim(),
        address: String(x.display_name || "").trim(),
        lat,
        lng,
        maps_url: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      };
    });
}

function buildFallbackSummary({ query, lang, articles, wiki, venues }) {
  const isVi = lang === "vi";
  const parts = [];
  if (articles.length) {
    const top = articles[0];
    parts.push(isVi
      ? `• Tin mới: "${top.title}" (${top.source}${top.published ? `, ${top.published}` : ""}).`
      : `• Latest press: "${top.title}" (${top.source}${top.published ? `, ${top.published}` : ""}).`);
  }
  if (wiki.length) {
    const w = wiki[0];
    parts.push(`• ${w.title}: ${w.extract}`);
  }
  if (venues.length) {
    const v = venues[0];
    parts.push(isVi
      ? `• Địa điểm liên quan: ${v.name} — ${v.address}.`
      : `• Venue match: ${v.name} — ${v.address}.`);
  }
  if (!parts.length) {
    parts.push(isVi
      ? `Chưa tìm thấy thêm tin trực tuyến mới cho "${query}"; xem dữ liệu sự kiện & địa điểm đã lưu bên dưới.`
      : `No additional live web results matched "${query}"; check the curated local events and spots below.`);
  }
  return parts.join("\n");
}

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method === "GET") return res.status(200).json({ on: true, mode: "live-research" });
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!nguonHopLe(req.headers.origin || "")) return res.status(403).json({ error: "origin" });
  if (quaTai(req, "research", 30)) return res.status(429).json({ error: "rate" });

  const than = kiemTraThan(req, 50_000);
  if (!than.ok) return res.status(than.status).json({ error: than.error });

  const query = String(req.body?.query || "").replace(/\s+/g, " ").trim().slice(0, 300);
  const zone = String(req.body?.zone || "").trim().slice(0, 64);
  const lang = String(req.body?.lang || "en").trim().slice(0, 12);
  if (query.length < 2) return res.status(400).json({ error: "query" });

  const [articles, wiki, venues] = await Promise.all([
    searchNews(query, lang),
    searchWiki(query, lang),
    searchVenues(query),
  ]);

  let summary = buildFallbackSummary({ query, lang, articles, wiki, venues });
  const cfg = cauHinh("TRO_LY_MODEL");
  if (cfg.key && cfg.base && cfg.model && (articles.length || wiki.length || venues.length)) {
    const prompt = `Summarize live Vietnam travel research for "${query}" (${zone || "Vietnam"}) in 3 concise bullet points in ${lang === "vi" ? "Vietnamese" : "English"}. Cite ONLY facts present below, never invent venues, dates, or specific venue prices.\n\nNEWS:\n${articles.map((a) => `- ${a.title} (${a.source}, ${a.published})`).join("\n") || "(none)"}\n\nWIKI:\n${wiki.map((w) => `- ${w.title}: ${w.extract}`).join("\n") || "(none)"}\n\nVENUES:\n${venues.map((v) => `- ${v.name}: ${v.address}`).join("\n") || "(none)"}`;
    try {
      const txt = await goiModel(cfg, [{ role: "user", content: prompt }], { maxTokens: 380, henMs: 12_000 });
      if (txt && txt.trim().length > 20) summary = txt.trim();
    } catch {
      // keep deterministic fallback summary
    }
  }

  return res.status(200).json({
    ok: true,
    query,
    summary,
    articles,
    wiki,
    venues,
    fetchedAt: new Date().toISOString(),
  });
}
