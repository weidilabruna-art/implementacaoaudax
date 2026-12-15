// Painel: lista as aplicações (GET) e muda status/nota (PATCH). Protegido por senha.
import { list, get, put } from "@vercel/blob";
import { senhaOk, limpa } from "./_comum.js";
const STATUS = ["novo", "chamado", "reuniao", "fechou", "perdido"];
async function ler(pathname) { const r = await get(pathname, { access: "private", useCache: false }); return JSON.parse(await new Response(r.stream).text()); }
export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (!senhaOk(req)) return res.status(401).json({ erro: "senha" });
  if (req.method === "GET") {
    const todos = []; let cursor;
    do { const r = await list({ prefix: "leads/", cursor, limit: 1000 }); todos.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined; } while (cursor);
    const leads = await Promise.all(todos.map(async (b) => { try { return { ...(await ler(b.pathname)), _arq: b.pathname }; } catch { return null; } }));
    return res.status(200).json(leads.filter(Boolean).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)));
  }
  if (req.method === "PATCH") {
    const b = typeof req.body === "object" && req.body ? req.body : JSON.parse(req.body || "{}");
    const arq = String(b._arq || ""); if (!/^leads\/[\w-]+\.json$/.test(arq)) return res.status(400).json({ erro: "arquivo" });
    const lead = await ler(arq);
    if (b.status && STATUS.includes(b.status)) lead.status = b.status;
    if (typeof b.nota === "string") lead.nota = limpa(b.nota, 2000);
    lead.atualizadoEm = new Date().toISOString();
    await put(arq, JSON.stringify(lead), { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });
    return res.status(200).json(lead);
  }
  return res.status(405).json({ erro: "método" });
}
