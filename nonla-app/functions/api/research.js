// Cloudflare Pages Function -> /api/research. Logic nam o api/research.js.
import { shim } from "../../api/_pages.js";
import handler from "../../api/research.js";
export const onRequest = shim(handler);
