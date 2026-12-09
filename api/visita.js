/* Aviso no Discord (Vercel serverless: /api/visita), com tres eventos:
   "visita" (alguem entrou no site ou na app), "baixar" (index.html: alguem clicou em Baixar app) e
   "mensagem" (alguem tocou em enviar no chat; so o aviso, o texto da mensagem nunca sai do telemovel).
   O endereco do webhook fica so no servidor, na variavel de ambiente DISCORD_WEBHOOK_URL (Vercel > Settings > Environment Variables).
   Nao guarda nada: nao grava IP, nem nomes, nem conversas. Manda para o Discord uma linha com o pais, o tipo de aparelho e a pagina.
   VISITA_CIDADE=1 (opcional) acrescenta a cidade. Ver LUME/VISITAS.md. */
"use strict";
var RECENTES = new Map();           /* ip+evento -> hora do ultimo aviso (so em memoria, 20 s) */
var JANELA = { t: 0, n: 0 };        /* maximo de avisos por minuto, por instancia */
var POR_IP_MS = 20000, MAX_POR_MINUTO = 40;
/* Contadores da instancia (so numeros e a origem do ultimo pedido recusado; sem IP, sem nomes, sem texto).
   GET /api/visita?ver=1 mostra-os: serve para perceber porque um aviso nao chegou. */
var ESTADO = { desde: new Date().toISOString(), recebidos: 0, enviados: 0, ignorados: {}, ultimo_discord: null, ultima_origem_recusada: "" };
function ignorar(m) { ESTADO.ignorados[m] = (ESTADO.ignorados[m] || 0) + 1; }

function limpo(v, max) {
  return String(v == null ? "" : v).replace(/[^\p{L}\p{N} ._:\/+-]/gu, "").replace(/\s+/g, " ").trim().slice(0, max || 30);
}
function cidade(v) { try { return decodeURIComponent(String(v || "")); } catch (e) { return ""; } }

var FORMATO = /^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//;
/* tolera espacos e aspas que sobram quando se cola o URL na Vercel */
function webhook() { return String(process.env.DISCORD_WEBHOOK_URL || "").trim().replace(/^["']+|["']+$/g, "").trim(); }

/* GET /api/visita            -> diz se a funcao esta no ar e se o webhook chegou (sem mostrar o URL)
   GET /api/visita?testar=1   -> manda uma mensagem de teste ao Discord e diz o que o Discord respondeu */
async function diagnostico(req, res) {
  var url = webhook(), q = String(req.url || "").split("?")[1] || "", out = { funcao: "ok" };
  out.webhook = !url ? "em falta: a variavel DISCORD_WEBHOOK_URL nao chegou a este deploy (cria-a para Production e faz Redeploy)"
    : (FORMATO.test(url) ? "configurado" : "formato invalido: tem de comecar por https://discord.com/api/webhooks/");
  if (/(^|&)ver=1(&|$)/.test(q)) out.estado = ESTADO;
  if (/(^|&)testar=1(&|$)/.test(q) && out.webhook === "configurado") {
    var agora = Date.now();
    if ((RECENTES.get("teste") || 0) > agora - 10000) out.discord = "espera 10 segundos entre testes";
    else {
      RECENTES.set("teste", agora);
      try {
        var r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: "Lume", content: "Teste do Lume: o aviso de visitas esta a funcionar.", allowed_mentions: { parse: [] } }) });
        out.discord = r.status;
        out.significa = (r.status === 204 || r.status === 200) ? "enviado: ve o canal do Discord"
          : r.status === 404 ? "o webhook nao existe (foi apagado ou o URL esta errado): cria outro no Discord"
          : r.status === 401 ? "o webhook e invalido (token errado): copia o URL outra vez"
          : r.status === 429 ? "o Discord limitou os pedidos: tenta daqui a um minuto"
          : "resposta inesperada do Discord";
      } catch (e) { out.discord = "sem ligacao ao Discord"; }
    }
  }
  res.statusCode = 200; res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(out));
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return diagnostico(req, res);
  if (req.method !== "POST") { res.statusCode = 405; return res.end(); }
  var url = webhook();
  var h = req.headers || {};
  var origem = String(h.origin || h.referer || "");
  var ua = String(h["user-agent"] || "");
  var d = req.body;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch (e) { d = {}; } }
  d = d || {};
  ESTADO.recebidos++;
  var motivo = !FORMATO.test(url) ? "webhook" : !/^https:\/\/chat-lume\.vercel\.app(\/|$)/.test(origem) ? "origem"
             : /bot|crawl|spider|headless|lighthouse|preview|monitor|vercel-screenshot/i.test(ua) ? "robo" : "";
  if (motivo === "origem") ESTADO.ultima_origem_recusada = limpo(origem, 60) || "(vazia)";
  var ok = !motivo;
  if (ok) {
    var chave = (String(h["x-forwarded-for"] || "").split(",")[0].trim() || "?") + ":" + (d.e === "baixar" ? "b" : d.e === "mensagem" ? "m" : "v"), agora = Date.now();
    if (agora - JANELA.t > 60000) { JANELA.t = agora; JANELA.n = 0; }
    if ((RECENTES.get(chave) || 0) > agora - POR_IP_MS || JANELA.n >= MAX_POR_MINUTO) { ok = false; motivo = "limite"; }
    else {
      RECENTES.set(chave, agora); JANELA.n++;
      if (RECENTES.size > 500) RECENTES.forEach(function (t, k) { if (t < agora - POR_IP_MS) RECENTES.delete(k); });
    }
  }
  if (ok) {
    var partes = [d.e === "baixar" ? "Clicou em Baixar app" : d.e === "mensagem" ? "Enviou mensagem" : "Nova visita", limpo(h["x-vercel-ip-country"], 3) || "?"];
    if (process.env.VISITA_CIDADE === "1" && h["x-vercel-ip-city"]) partes.push(limpo(cidade(h["x-vercel-ip-city"]), 30));
    partes.push(d.app ? "app Android" : (d.t === "pwa" ? "PWA" : "navegador"));
    partes.push(limpo(d.p, 20) || "/");
    if (d.w) partes.push(limpo(d.w, 5) + "px");
    if (d.l) partes.push(limpo(d.l, 6));
    try {
      var rd = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "Lume", content: partes.join(" \u00b7 ").slice(0, 200), allowed_mentions: { parse: [] } }) });
      ESTADO.ultimo_discord = rd && rd.status;
      if (rd && (rd.status === 204 || rd.status === 200)) ESTADO.enviados++; else ignorar("discord_" + (rd && rd.status));
    } catch (e) { ignorar("discord_falhou"); /* o aviso nunca pode estragar a pagina */ }
  } else ignorar(motivo || "outro");
  res.statusCode = 204; res.end();
};
