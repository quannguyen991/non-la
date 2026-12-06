/* ═══════════════════════════════════════════════════════════════
   truockhibay.js — Pre-arrival 72h checklist & 6-month passport check

   Pure ES module with zero DOM dependencies so it runs cleanly in both
   the browser and Node unit tests.
   ═══════════════════════════════════════════════════════════════ */

export const CHECKLIST_KEY = "nl.preflight.v1";

export const PREFLIGHT_ITEMS = [
  {
    id: "passport-6m",
    title: "6-month passport validity + 2 blank pages",
    detail: "Vietnam entry requires a passport valid at least 6 months past arrival and at least 2 blank pages for stamps.",
  },
  {
    id: "evisa-official",
    title: "Apply on the official e-visa portal only",
    detail: "Submit e-visa applications directly at https://evisa.gov.vn/ and double-check every passport digit and date.",
    linkUrl: "https://evisa.gov.vn/",
    linkLabel: "evisa.gov.vn",
  },
  {
    id: "esim-preinstall",
    title: "Install your Vietnam eSIM before boarding",
    detail: "Add the eSIM profile while on home Wi-Fi so data connects immediately on landing; Viettel and Vinaphone cover best outside cities.",
  },
  {
    id: "ride-app",
    title: "Set up Grab or Xanh SM and verify the plate",
    detail: "Install and add a card before arrival; at airports, walk to the marked ride-hailing lane and confirm the license plate before getting in.",
  },
  {
    id: "atm-cash",
    title: "Use VPBank/TPBank ATMs & split 500k notes",
    detail: "Check ATM fees on screen before confirming (VPBank/TPBank often waive or lower local ATM fees for foreign cards, subject to bank policy). Keep 500k notes in a separate pocket from lookalike 20k/50k bills.",
  },
  {
    id: "seasonal-check",
    title: "Check Tet closures & Oct–Mar Northern air",
    detail: "Many independent shops close during Lunar New Year / Tet. From Oct to Mar, pack N95 masks for Northern cities if PM2.5 rises.",
  },
  {
    id: "offline-ready",
    title: "Open Nón Lá on Wi-Fi to cache offline pack",
    detail: "Opening the app once while online caches menus, zone references, emergency contacts, and phrase cards for offline street use.",
  },
];

const REQUIRED_MIN_MONTHS = 6;

function parseIsoDate(iso) {
  if (typeof iso !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== mo - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return { y, m: mo, d, utcMs: dt.getTime() };
}

function addCalendarMonthsUtc(parsed, months) {
  const totalMonths = parsed.y * 12 + (parsed.m - 1) + months;
  const targetY = Math.floor(totalMonths / 12);
  const targetM = (totalMonths % 12) + 1;
  const maxDay = new Date(Date.UTC(targetY, targetM, 0)).getUTCDate();
  const targetD = Math.min(parsed.d, maxDay);
  return Date.UTC(targetY, targetM - 1, targetD);
}

/**
 * Pure 6-month passport validity check against arrival date.
 * @param {string} expiryIso  YYYY-MM-DD
 * @param {string} arrivalIso YYYY-MM-DD
 * @returns {{ ok: boolean, monthsLeft: number, status: "ok"|"warn"|"expired"|"invalid", requiredMinMonths: number }}
 */
export function checkPassportValidity(expiryIso, arrivalIso) {
  const exp = parseIsoDate(expiryIso);
  const arr = parseIsoDate(arrivalIso);
  if (!exp || !arr) {
    return {
      ok: false,
      monthsLeft: 0,
      status: "invalid",
      requiredMinMonths: REQUIRED_MIN_MONTHS,
    };
  }

  if (exp.utcMs <= arr.utcMs) {
    return {
      ok: false,
      monthsLeft: 0,
      status: "expired",
      requiredMinMonths: REQUIRED_MIN_MONTHS,
    };
  }

  let monthsLeft = (exp.y - arr.y) * 12 + (exp.m - arr.m);
  if (addCalendarMonthsUtc(arr, monthsLeft) > exp.utcMs) {
    monthsLeft -= 1;
  }
  monthsLeft = Math.max(0, monthsLeft);

  const minExpiryUtc = addCalendarMonthsUtc(arr, REQUIRED_MIN_MONTHS);
  const ok = exp.utcMs >= minExpiryUtc;

  return {
    ok,
    monthsLeft,
    status: ok ? "ok" : "warn",
    requiredMinMonths: REQUIRED_MIN_MONTHS,
  };
}

export function loadChecklist(storage = globalThis.localStorage) {
  try {
    if (!storage || typeof storage.getItem !== "function") return [];
    const raw = storage.getItem(CHECKLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const out = [];
    for (const id of parsed) {
      if (typeof id === "string" && id.length > 0 && !seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function saveChecklist(doneIds, storage = globalThis.localStorage) {
  try {
    if (!storage || typeof storage.setItem !== "function") return false;
    const clean = Array.isArray(doneIds)
      ? [...new Set(doneIds.filter((id) => typeof id === "string" && id.length > 0))]
      : [];
    storage.setItem(CHECKLIST_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function toggleChecklistItem(id, storage = globalThis.localStorage) {
  const current = loadChecklist(storage);
  if (typeof id !== "string" || !id) return current;
  const next = current.includes(id)
    ? current.filter((x) => x !== id)
    : [...current, id];
  saveChecklist(next, storage);
  return next;
}
