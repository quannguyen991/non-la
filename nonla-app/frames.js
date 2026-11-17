/* ═══════════════════════════════════════════════════════════════
   frames.js — khung ảnh đại diện: danh sách khung, ngưỡng mở khoá và cách vẽ.

   Hai loại khung:
   · CSS (lotus, drum, lantern, bamboo, ink): box-shadow hoặc một lớp ::before.
   · Hoạ tiết (mai, song, may): một vòng SVG vẽ sẵn, đặt đè quanh ảnh đại diện.
     Vòng SVG là dữ liệu nhúng trong file này, không tải ảnh ngoài.

   Khung mở khoá theo số bài đã đăng (min): đăng nhiều thì mở nhiều khung.
   Tên khung (id) lưu trong cột profiles.frame; "none" là không khung.
   ═══════════════════════════════════════════════════════════════ */

export const FRAMES = [
  ["none", "No frame"],
  ["lotus", "Lotus"],
  ["drum", "Bronze drum"],
  ["lantern", "Lantern"],
  ["bamboo", "Bamboo"],
  ["ink", "Ink wash"],
];
/* Tạm gỡ khỏi bản deploy: mai, song, may (vòng SVG). Mã vẽ vẫn còn trong SVG bên
   dưới, thêm lại vào FRAMES và MO_KHOA là có khung. */

/** Số bài tối thiểu để mở khung. Khung không có ở đây thì mở sẵn. */
export const MO_KHOA = {
  none: 0, lotus: 0, drum: 1, lantern: 3, bamboo: 5, ink: 10,
};

/* ── hoạ tiết SVG ─────────────────────────────────────────────── */
const canh = (n, cy, rx, ry, fill, stroke) => Array.from({ length: n }, (_, i) =>
  `<ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${(i * 360) / n} 100 100)" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`).join("");

const SVG = {
  // Hoa mai: năm cánh vàng quanh một vòng, nhuỵ đỏ.
  mai: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    ${canh(5, 22, 17, 20, "#F5D547", "#C49A14")}
    <circle cx="100" cy="100" r="88" fill="none" stroke="#C49A14" stroke-width="1.2" opacity=".6"/>
    ${Array.from({ length: 5 }, (_, i) => { const a = (i * 72 + 36) * Math.PI / 180;
      return `<circle cx="${(100 + 74 * Math.cos(a)).toFixed(1)}" cy="${(100 + 74 * Math.sin(a)).toFixed(1)}" r="3" fill="#B3261E"/>`; }).join("")}
  </svg>`,
  // Sóng biển: vòng sóng xanh nối đường nét đứt.
  song: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="93" fill="none" stroke="#2F6F8F" stroke-width="6" stroke-dasharray="14 7" stroke-linecap="round"/>
    <circle cx="100" cy="100" r="84" fill="none" stroke="#8FC1DA" stroke-width="2.5"/>
    <circle cx="100" cy="100" r="99" fill="none" stroke="#1F4E66" stroke-width="1" opacity=".5"/>
  </svg>`,
  // Mây cuộn: vòng chấm xoắn màu nâu gỗ, như hoạ tiết mây trên đồ gỗ cổ.
  may: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    ${Array.from({ length: 12 }, (_, i) => { const a = (i * 30) * Math.PI / 180;
      const x = (100 + 90 * Math.cos(a)).toFixed(1), y = (100 + 90 * Math.sin(a)).toFixed(1);
      return `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="#7A4E22" stroke-width="2"/>
        <circle cx="${x}" cy="${y}" r="2.2" fill="#7A4E22"/>`; }).join("")}
    <circle cx="100" cy="100" r="92" fill="none" stroke="#7A4E22" stroke-width="1.4" opacity=".7"/>
  </svg>`,
};

const uri = (svg) => "data:image/svg+xml," + encodeURIComponent(svg.replace(/\s+/g, " "))
  .replace(/[()']/g, (c) => ({ "(": "%28", ")": "%29", "'": "%27" }[c]));

/** id khung hợp lệ; lạ thì về "none" để không sinh ra một lớp CSS không tồn tại. */
export const frameOk = (id) => (FRAMES.some(([k]) => k === id) ? id : "none");

/** Khung đã mở khoá với số bài này chưa. Không biết số bài (null) thì cho qua. */
export const moKhoa = (id, soBai) => soBai == null || soBai >= (MO_KHOA[id] ?? 0);

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/**
 * HTML của một ảnh đại diện có khung.
 * @param {object} o
 * @param {string} o.name   tên người dùng — lấy chữ cái đầu khi chưa có ảnh
 * @param {string} o.url    đường dẫn ảnh (đã dựng sẵn), "" nếu chưa có
 * @param {string} o.frame  id khung
 * @param {string} o.cls    lớp của phần tử ngoài cùng (mặc định "av")
 */
export function avatarHtml({ name = "", url = "", frame = "none", cls = "av" } = {}) {
  const k = frameOk(frame);
  const ch = (String(name).trim()[0] || "?").toUpperCase();
  const body = url
    ? `<img src="${esc(url)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`
    : `<span class="av-ch" aria-hidden="true">${esc(ch)}</span>`;
  const vong = SVG[k] ? `<span class="av-ring" style="background-image:url('${uri(SVG[k])}')" aria-hidden="true"></span>` : "";
  return `<span class="${cls} frm-${k}" aria-hidden="true">${body}${vong}</span>`;
}
