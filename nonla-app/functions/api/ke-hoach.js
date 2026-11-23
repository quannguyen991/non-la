// Cloudflare Pages Function → /api/ke-hoach. Logic nằm ở api/ke-hoach.js (cùng logic với bản Vercel).
import { shim } from "../../api/_pages.js";
import handler from "../../api/ke-hoach.js";
export const onRequest = shim(handler);
