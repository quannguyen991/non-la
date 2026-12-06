/* ═══════════════════════════════════════════════════════════════
   khancap.js — Offline Vietnam emergency numbers, phrase cards & zone lookup
   ═══════════════════════════════════════════════════════════════ */

export const EMERGENCY_NUMBERS = [
  { code: "113", label: "Police", vi: "Công an" },
  { code: "114", label: "Fire & Rescue", vi: "Cứu hoả" },
  { code: "115", label: "Ambulance", vi: "Cấp cứu" },
  { code: "112", label: "Search & Rescue", vi: "Cứu nạn" },
];

export const EMERGENCY_PHRASES = [
  {
    id: "em-hosp",
    vi: "Xin đưa tôi tới bệnh viện gần nhất.",
    ph: "sin dua toy toy benh vien gan nyat",
    en: "Please take me to the nearest hospital.",
  },
  {
    id: "em-pharm",
    vi: "Nhà thuốc gần nhất ở đâu ạ?",
    ph: "nya thuok gan nyat uh dow ah",
    en: "Where is the nearest pharmacy?",
  },
  {
    id: "em-allergy",
    vi: "Tôi đang bị dị ứng nặng, cần cấp cứu.",
    ph: "toy dang bee zee ung nang, kan kap kuu",
    en: "I'm having a severe allergic reaction, I need medical help.",
  },
  {
    id: "em-police",
    vi: "Xin giúp tôi gọi công an (113).",
    ph: "sin zoop toy goy kong an",
    en: "Please help me call the police (113).",
  },
];

export function emergencyForZone(zoneId, data) {
  const z = zoneId && data?.zones ? data.zones[zoneId] : null;
  return {
    zoneId,
    numbers: EMERGENCY_NUMBERS,
    hospitals: z?.hospitals || [],
    pharmacyTip: z?.pharmacyTip || data?.defaultPharmacyTip || "",
    note: data?._note || "",
  };
}
