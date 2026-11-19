// Cloudflare Pages Function → /api/doc-anh. Logic nằm ở api/doc-anh.js (cùng logic với bản Vercel).
import { shim } from "../../api/_pages.js";
import handler from "../../api/doc-anh.js";
export const onRequest = shim(handler);
