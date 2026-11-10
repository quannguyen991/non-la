/* ═══════════════════════════════════════════════════════════════
   frames.js — khung ảnh đại diện: danh sách khung và cách vẽ một ảnh có khung.

   Khung là CSS thuần (xem frames.css), không phải ảnh tải về, nên không tốn
   băng thông và đổi màu theo giao diện. Tên khung (id) được lưu trong cột
   profiles.frame; "none" là không khung.
   ═══════════════════════════════════════════════════════════════ */

export const FRAMES = [
  ["none", "No frame"],
  ["lotus", "Lotus"],
  ["drum", "Bronze drum"],
  ["lantern", "Lantern"],
  ["bamboo", "Bamboo"],
  ["ink", "Ink wash"],
];

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** id khung hợp lệ; lạ thì về "none" để không sinh ra một lớp CSS không tồn tại. */
export const frameOk = (id) => (FRAMES.some(([k]) => k === id) ? id : "none");

/**
 * HTML của một ảnh đại diện có khung.
 * @param {object} o
 * @param {string} o.name   tên người dùng — lấy chữ cái đầu khi chưa có ảnh
 * @param {string} o.url    đường dẫn ảnh (đã dựng sẵn), "" nếu chưa có
 * @param {string} o.frame  id khung
 * @param {string} o.cls    lớp của phần tử ngoài cùng (mặc định "av")
 */
export function avatarHtml({ name = "", url = "", frame = "none", cls = "av" } = {}) {
  const ch = (String(name).trim()[0] || "?").toUpperCase();
  const body = url
    ? `<img src="${esc(url)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`
    : `<span class="av-ch" aria-hidden="true">${esc(ch)}</span>`;
  return `<span class="${cls} frm-${frameOk(frame)}" aria-hidden="true">${body}</span>`;
}
