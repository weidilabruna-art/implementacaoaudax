// Recebe a aplicação do formulário, guarda no Blob privado e avisa por e-mail (Resend).
import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { CLIENTE, limpa, esc } from "./_comum.js";

const CAMPOS = ["nome", "whatsapp", "instagram", "email", "area", "momento", "faturamento", "dificuldade", "investimento"];
const ROTULOS = { nome: "Nome", whatsapp: "WhatsApp", instagram: "Instagram", email: "E-mail", area: "Área", momento: "Momento", faturamento: "Faturamento", dificuldade: "Maior dificuldade", investimento: "Tem R$ 5 mil para investir" };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ erro: "método" });
  const origem = req.headers.origin || "";
  if (origem && !/^https:\/\/(rubensgodoy|rubens-godoy)[a-z0-9-]*\.vercel\.app$/.test(origem) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origem)) return res.status(403).json({ erro: "origem" });
  const b = typeof req.body === "object" && req.body ? req.body : JSON.parse(req.body || "{}");
  if (b.site_url) return res.status(200).json({ ok: true }); // armadilha anti-robô
  const lead = { id: randomUUID(), criadoEm: new Date().toISOString(), status: "novo", nota: "" };
  for (const c of CAMPOS) lead[c] = limpa(b[c]);
  lead.pagina = limpa(b.pagina, 600);
  try { const u = new URL(lead.pagina); for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) lead[k] = limpa(u.searchParams.get(k) || "", 120); } catch {}
  if (lead.nome.length < 3 || lead.whatsapp.replace(/\D/g, "").length < 10) return res.status(400).json({ erro: "dados" });
  await put(`leads/${lead.criadoEm.slice(0, 19).replace(/[:T]/g, "-")}-${lead.id.slice(0, 8)}.json`, JSON.stringify(lead), { access: "private", contentType: "application/json", addRandomSuffix: false });

  const chave = process.env.RESEND_API_KEY, para = process.env.LEADS_EMAIL;
  if (chave && para) {
    const tel = lead.whatsapp.replace(/\D/g, ""); const wa = `https://wa.me/${tel.length <= 11 ? "55" + tel : tel}`;
    const linhas = CAMPOS.filter((c) => lead[c]).map((c) => `<tr><td style="padding:6px 12px;color:#667085">${ROTULOS[c]}</td><td style="padding:6px 12px;font-weight:600">${esc(lead[c])}</td></tr>`).join("");
    const html = `<div style="font-family:Arial,sans-serif;max-width:560px"><h2 style="margin:0 0 4px">Nova aplicação: ${esc(lead.nome)}</h2><p style="color:#667085;margin:0 0 16px">${esc(CLIENTE)}</p><table style="border-collapse:collapse;width:100%;background:#f7f8fb;border-radius:8px">${linhas}</table><p style="margin:20px 0"><a href="${wa}" style="background:#16a34a;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:700">Chamar no WhatsApp</a></p><p style="color:#98a2b3;font-size:12px">Origem: ${esc(lead.utm_source || "direto")} ${esc(lead.utm_campaign || "")}</p></div>`;
    try {
      await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${chave}`, "content-type": "application/json" },
        body: JSON.stringify({ from: process.env.LEADS_FROM || "Leads <onboarding@resend.dev>", to: para.split(",").map((s) => s.trim()), subject: `Nova aplicação: ${lead.nome}`, html }) });
    } catch {}
  }
  return res.status(200).json({ ok: true });
}
