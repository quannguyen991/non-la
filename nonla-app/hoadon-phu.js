/* ═══════════════════════════════════════════════════════════════
   hoadon-phu.js — Lookalike VND banknote guide & bill extras inspector

   Pure ES module with zero DOM dependencies.
   ═══════════════════════════════════════════════════════════════ */

export const LOOKALIKE_PAIRS = [
  {
    id: "20k-500k",
    lo: 20000,
    hi: 500000,
    loColor: "#2563EB",
    hiColor: "#0EA5E9",
    label: "20,000₫ vs 500,000₫",
    hint: "Both look cool blue in dim light — check the extra zero and larger size of 500k.",
  },
  {
    id: "10k-200k",
    lo: 10000,
    hi: 200000,
    loColor: "#CA8A04",
    hiColor: "#DC2626",
    label: "10,000₫ vs 200,000₫",
    hint: "Yellow-brown 10k and red-brown 200k can look similar at night — count the zeros carefully.",
  },
  {
    id: "50k-500k",
    lo: 50000,
    hi: 500000,
    loColor: "#EC4899",
    hiColor: "#0EA5E9",
    label: "50,000₫ vs 500,000₫",
    hint: "Both start with 5 and have multiple zeros — fold 500k bills into an inner wallet pocket.",
  },
];

export function detectLookalikeNotes(notes = []) {
  if (!Array.isArray(notes) || notes.length === 0) return LOOKALIKE_PAIRS;
  const set = new Set(
    notes
      .map((n) => (typeof n === "number" ? n : Number(n?.denom ?? n?.value ?? n?.vnd ?? n)))
      .filter((n) => Number.isFinite(n) && n > 0),
  );
  if (set.size === 0) return LOOKALIKE_PAIRS;
  return LOOKALIKE_PAIRS.filter((pair) => set.has(pair.lo) || set.has(pair.hi));
}

const DISCOUNT_LINE_RE = /gi[aả]m|discount|\boff\b|khuy[eế]n\s*m[aã]i|chi[eế]t\s*kh[aấ]u|promo|voucher|ho[aà]n\s*ti[eề]n/i;
const VAT_KEYWORD_RE = /(?:^|[^\p{L}\p{N}_])(?:vat|gtgt|thu[eế])(?=$|[^\p{L}\p{N}_])/iu;
const VAT_RATE_RE = /(?<!\d)(8|10)\s*%/;
const SERVICE_KEYWORD_RE = /service\s*(?:charge|fee)|ph[ií]\s*ph[uụ]c\s*v[uụ]|ph[uụ]\s*thu|\bsvc\b/i;
const SERVICE_RATE_RE = /(?:^|[\s+:])(?<!\d)(5)\s*%/;
const WET_WIPE_RE = /kh[aă]n\s*l[aạ]nh|wet\s*wipes?|tissues?/i;
const ICED_TEA_RE = /tr[aà]\s*[đd][aá]|iced\s*tea/i;
const PEANUTS_RE = /[đd][aậ]u\s*ph[oộ]ng|l[aạ]c\s*rang|peanuts?/i;

export function inspectBillExtras(rows = [], rawText = "") {
  const parts = [];
  if (typeof rawText === "string" && rawText.trim()) parts.push(rawText);
  if (Array.isArray(rows)) {
    for (const r of rows) {
      if (typeof r === "string") parts.push(r);
      else if (r && typeof r === "object") {
        if (r.name) parts.push(String(r.name));
        if (r.raw) parts.push(String(r.raw));
      }
    }
  }

  const combined = parts.join("\n");
  const lines = combined.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let hasVat = false;
  let vatRate = null;
  let hasService = false;
  let serviceRate = null;

  for (const line of lines) {
    if (DISCOUNT_LINE_RE.test(line)) continue;
    const vatKw = VAT_KEYWORD_RE.test(line);
    const vatRateHit = VAT_RATE_RE.exec(line);
    if (vatKw || vatRateHit) {
      hasVat = true;
      if (!vatRate) {
        const anyRate = /(?<!\d)(\d{1,2})\s*%/.exec(line);
        if (vatRateHit) vatRate = `${vatRateHit[1]}%`;
        else if (vatKw && anyRate) vatRate = `${anyRate[1]}%`;
      }
    }

    const svcKw = SERVICE_KEYWORD_RE.test(line);
    const svcRateHit = SERVICE_RATE_RE.exec(line);
    if (svcKw || svcRateHit) {
      hasService = true;
      if (!serviceRate) {
        const anyRate = /(?<!\d)(\d{1,2})\s*%/.exec(line);
        if (svcRateHit) serviceRate = `${svcRateHit[1]}%`;
        else if (svcKw && anyRate) serviceRate = `${anyRate[1]}%`;
      }
    }
  }

  const tableExtras = [];
  if (WET_WIPE_RE.test(combined)) tableExtras.push("Wet wipes · khăn lạnh");
  if (ICED_TEA_RE.test(combined)) tableExtras.push("Iced tea · trà đá");
  if (PEANUTS_RE.test(combined)) tableExtras.push("Peanuts · đậu phộng");

  return {
    hasVat,
    hasService,
    vatRate,
    serviceRate,
    tableExtras,
    hasAny: Boolean(hasVat || hasService || tableExtras.length > 0),
  };
}
