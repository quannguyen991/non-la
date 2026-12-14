/* ═══════════════════════════════════════════════════════════════
   api/ke-hoach.js — hàm máy chủ: AI chọn món và mốc cho một chuyến

   Người gọi gửi {zone, days, soThich}: mã vùng, số ngày (1–7) và sở thích lấy từ
   TẬP ĐÓNG (khungchi.js SO_THICH). Không có ô chữ tự do, không có ngân sách —
   model không cần và không được thấy số tiền nào.

   MODEL CHỈ TRẢ MÃ. Máy chủ đưa danh sách món và mốc HỢP LỆ của vùng; lời model
   đi qua kiemAI() — mã lạ bị bỏ, câu lý do có chữ số bị bỏ. Con số hiển thị do
   app tính lại từ data/prices.json, không bao giờ lấy từ lời model. Model tắt
   hay trả hỏng thì hàm trả lỗi và app tự lập kế hoạch cục bộ.

   Lịch sử không lưu ở đâu: nhận, gọi model, trả lời, hết. Chốt chặn dùng chung
   api/_chan.js.
   ═══════════════════════════════════════════════════════════════ */

import { nguonHopLe, cauHinh, cors, kiemTraThan, quaTai, goiModel } from "./_chan.js";
import { SO_THICH, kiemAI, loiNhacKeHoach, monCuaVung, WHY_MAX_SAU } from "../khungchi.js";

export const config = { maxDuration: 60 };

import pricesDoc from "../data/prices.json" with { type: "json" };
import dishesDoc from "../data/dishes.json" with { type: "json" };
import mapsDoc from "../data/maps.json" with { type: "json" };

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const cfg = cauHinh("KE_HOACH_MODEL");
  const bat = !!(cfg.key && cfg.base && cfg.model);
  if (req.method === "GET") return res.status(200).json({ on: bat });
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!nguonHopLe(req.headers.origin || "")) return res.status(403).json({ error: "origin" });
  if (!bat) return res.status(503).json({ error: "off" });
  const than = kiemTraThan(req, 100_000);
  if (!than.ok) return res.status(than.status).json({ error: than.error });
  const sau = req.body?.deep === true;      // "Deep research": suy luận kỹ hơn, tốn hơn → hạn mức riêng, chặt hơn
  if (quaTai(req, sau ? "ke-hoach-sau" : "ke-hoach", sau ? 3 : 8)) return res.status(429).json({ error: "rate" });

  const zid = String(req.body?.zone || "");
  const z = pricesDoc.zones[zid];
  if (!z) return res.status(400).json({ error: "zone" });
  const days = Math.round(Number(req.body?.days));
  if (!(days >= 1 && days <= 7)) return res.status(400).json({ error: "days" });
  const soThich = (Array.isArray(req.body?.soThich) ? req.body.soThich : []).map(String).filter((k) => SO_THICH[k]).slice(0, 6);

  const mon = monCuaVung(zid, z.items, dishesDoc.dishes).map((id) => {
    const d = dishesDoc.dishes.find((x) => x.id === id);
    return { id, vi: d?.vi || id, en: d?.en || "" };
  });
  const lm = mapsDoc.zones[zid]?.landmarks || [];
  const moc = lm.map((l, i) => ({ ref: `sight:${i}`, name: l.n, star: !!l.star, at: Array.isArray(l.at) ? l.at : null })).filter((m) => m.name)
    .sort((a, b) => Number(b.star) - Number(a.star)).slice(0, 40);

  const prompt = loiNhacKeHoach({ zoneName: z.en || z.name, days, soThich, mon, moc, sau });
  try {
    const text = await goiModel(cfg, [{ role: "user", content: prompt }], sau ? { maxTokens: 3000, henMs: 45_000 } : { maxTokens: 900 });
    const plan = kiemAI(text, { dishIds: new Set(mon.map((m) => m.id)), refs: new Set(moc.map((m) => m.ref)), days, ...(sau ? { whyMax: WHY_MAX_SAU } : {}) });
    if (!plan) return res.status(502).json({ error: "shape" });
    return res.status(200).json({ plan });
  } catch (e) {
    return res.status(e.name === "AbortError" ? 504 : 502).json({ error: "model" });
  }
}
