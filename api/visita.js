/* Aviso no Discord (Vercel serverless: /api/visita), com dois eventos:
   "visita" (mobile.html: alguem entrou) e "baixar" (index.html: alguem clicou em Baixar app).
   O endereco do webhook fica so no servidor, na variavel de ambiente DISCORD_WEBHOOK_URL (Vercel > Settings > Environment Variables).
   Nao guarda nada: nao grava IP, nem nomes, nem conversas. Manda para o Discord uma linha com o pais, o tipo de aparelho e a pagina.
   VISITA_CIDADE=1 (opcional) acrescenta a cidade. Ver LUME/VISITAS.md. */
"use strict";
var RECENTES = new Map();           /* ip+evento -> hora do ultimo aviso (so em memoria, 20 s) */
var JANELA = { t: 0, n: 0 };        /* maximo de avisos por minuto, por instancia */
var POR_IP_MS = 20000, MAX_POR_MINUTO = 40;

function limpo(v, max) {
  return String(v == null ? "" : v).replace(/[^\p{L}\p{N} ._:\/+-]/gu, "").replace(/\s+/g, " ").trim().slice(0, max || 30);
}
function cidade(v) { try { return decodeURIComponent(String(v || "")); } catch (e) { return ""; } }

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.statusCode = 405; return res.end(); }
  var url = process.env.DISCORD_WEBHOOK_URL || "";
  var h = req.headers || {};
  var origem = String(h.origin || h.referer || "");
  var ua = String(h["user-agent"] || "");
  var d = req.body;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch (e) { d = {}; } }
  d = d || {};
  var ok = /^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//.test(url) &&
           /^https:\/\/chat-lume\.vercel\.app(\/|$)/.test(origem) &&
           !/bot|crawl|spider|headless|lighthouse|preview|monitor|vercel-screenshot/i.test(ua);
  if (ok) {
    var chave = (String(h["x-forwarded-for"] || "").split(",")[0].trim() || "?") + ":" + (d.e === "baixar" ? "b" : "v"), agora = Date.now();
    if (agora - JANELA.t > 60000) { JANELA.t = agora; JANELA.n = 0; }
    if ((RECENTES.get(chave) || 0) > agora - POR_IP_MS || JANELA.n >= MAX_POR_MINUTO) ok = false;
    else {
      RECENTES.set(chave, agora); JANELA.n++;
      if (RECENTES.size > 500) RECENTES.forEach(function (t, k) { if (t < agora - POR_IP_MS) RECENTES.delete(k); });
    }
  }
  if (ok) {
    var partes = [d.e === "baixar" ? "Clicou em Baixar app" : "Nova visita", limpo(h["x-vercel-ip-country"], 3) || "?"];
    if (process.env.VISITA_CIDADE === "1" && h["x-vercel-ip-city"]) partes.push(limpo(cidade(h["x-vercel-ip-city"]), 30));
    partes.push(d.app ? "app Android" : (d.t === "pwa" ? "PWA" : "navegador"));
    partes.push(limpo(d.p, 20) || "/");
    if (d.w) partes.push(limpo(d.w, 5) + "px");
    if (d.l) partes.push(limpo(d.l, 6));
    try {
      await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "Lume", content: partes.join(" \u00b7 ").slice(0, 200), allowed_mentions: { parse: [] } }) });
    } catch (e) { /* o aviso nunca pode estragar a pagina */ }
  }
  res.statusCode = 204; res.end();
};
