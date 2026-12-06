/* ═══════════════════════════════════════════════════════════════
   api/doc-anh.js — hàm máy chủ: model thị giác ĐỌC một ảnh thực đơn, hoá đơn
   hoặc tiền mặt, rồi trả về cấu trúc đã kiểm (docanh.js).

   Cùng khuôn với api/nhan-mon.js: khoá nằm ở biến môi trường, chốt chặn ở
   _chan.js. Người gọi chỉ gửi {loai, image} — `loai` là một trong ba chữ cố
   định, lời nhắc nằm ở máy chủ, không có chỗ nào để chèn chữ vào lời nhắc.

   BIẾN MÔI TRƯỜNG
     DOC_ANH_MODEL    model đọc ảnh (không có thì dùng NHAN_MON_MODEL)
     NHAN_MON_EXTRA   tham số riêng của cổng, ví dụ {"enable_thinking":false}
     DU_PHONG_*       cổng dự phòng — xem _chan.js

   Ảnh KHÔNG được lưu: đọc xong, gửi đi, trả kết quả, hết.
   ═══════════════════════════════════════════════════════════════ */

import { LOAI, loiNhac, docKetQua } from "../docanh.js";
import { nguonHopLe, cauHinh, cors, kiemTraThan, quaTai, goiModel } from "./_chan.js";

export const config = { maxDuration: 60 };

const TOI_DA_ANH = 1_500_000;   // hoá đơn nhiệt và thực đơn phải đọc được chữ nhỏ
const TOI_DA_LUOT = 20;         // mỗi 10 phút một IP; rẻ hơn bản dịch thực đơn đầy đủ
const MAX_TOKEN = { menu: 1500, bill: 1500, cash: 400 };

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const origin = req.headers.origin || "";
  const cfg = cauHinh("DOC_ANH_MODEL");
  const bat = !!(cfg.key && cfg.base && cfg.model);
  if (req.method === "GET") return res.status(200).json({ on: bat });
  if (req.method !== "POST") return res.status(405).json({ error: "method" });

  if (!nguonHopLe(origin)) return res.status(403).json({ error: "origin" });
  if (!bat) return res.status(503).json({ error: "off" });
  const than = kiemTraThan(req, 2_000_000);
  if (!than.ok) return res.status(than.status).json({ error: than.error });

  const loai = req.body?.loai;
  if (!LOAI.includes(loai)) return res.status(400).json({ error: "loai" });
  const image = req.body?.image;
  if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) {
    return res.status(400).json({ error: "image" });
  }
  if (image.length > TOI_DA_ANH) return res.status(413).json({ error: "size" });
  if (quaTai(req, "doc-anh", TOI_DA_LUOT)) return res.status(429).json({ error: "rate" });

  try {
    const raw = await goiModel(cfg, [{ role: "user", content: [
      { type: "text", text: loiNhac(loai) },
      { type: "image_url", image_url: { url: image } },
    ] }], { maxTokens: MAX_TOKEN[loai] });
    return res.status(200).json(docKetQua(loai, raw));
  } catch (e) {
    if (e.name === "AbortError") return res.status(504).json({ error: "timeout" });
    if (e instanceof SyntaxError || /phản hồi/.test(e.message)) return res.status(502).json({ error: "parse" });
    return res.status(502).json({ error: "model", up: e.status ?? "net" });
  }
}
