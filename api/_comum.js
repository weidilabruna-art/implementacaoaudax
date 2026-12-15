import { timingSafeEqual } from "node:crypto";
export const CLIENTE = "Rubens Godoy — Sessão de Implementação";
export function senhaOk(req) {
  const a = Buffer.from(String(req.headers["x-senha"] || "")), b = Buffer.from(String(process.env.PAINEL_SENHA || ""));
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}
export const limpa = (v, n = 300) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
