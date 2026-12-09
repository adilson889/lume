/* Teste do aviso no Discord (sem rede nem Discord). Uso: node LUME/tests/visita.test.js */
"use strict";
var path = require("path"), fs = require("fs"), assert = require("assert");
var enviados = [];
global.fetch = async function (u, o) { enviados.push({ u: u, body: JSON.parse(o.body) }); return { ok: true, status: 204 }; };
process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/123/abc";
var handler = require(path.join(__dirname, "..", "..", "api", "visita.js"));
function pedido(o) { o = o || {}; return { method: o.method || "POST", url: o.url || "/api/visita", headers: Object.assign({ origin: "https://chat-lume.vercel.app", "user-agent": "Mozilla/5.0 (Linux; Android 14; wv) Chrome/120", "x-forwarded-for": o.ip || "1.1.1.1", "x-vercel-ip-country": "AO", "x-vercel-ip-city": "Mo%C3%A7%C3%A2medes" }, o.h || {}), body: o.body === undefined ? { e: "visita", p: "/mobile.html", app: true, w: 390, l: "pt-PT" } : o.body }; }
async function correr(o) { var r = { headers: {}, setHeader: function (k, v) { this.headers[k] = v; }, end: function (c) { this.fim = true; this.corpo = c || ""; } }; await handler(pedido(o), r); return r; }
var falhas = 0;
async function t(nome, f) { try { enviados.length = 0; await f(); console.log("ok    " + nome); } catch (e) { falhas++; console.log("FALHA " + nome + ": " + e.message); } }
(async function () {
  await t("visita valida avisa uma vez, sem IP nem cidade", async function () {
    var r = await correr({ ip: "2.2.2.2" });
    assert.strictEqual(r.statusCode, 204); assert.strictEqual(enviados.length, 1);
    var c = enviados[0].body.content; assert.ok(/^Nova visita/.test(c) && /AO/.test(c) && /app Android/.test(c) && /mobile\.html/.test(c) && /390px/.test(c), c);
    assert.ok(!/2\.2\.2\.2/.test(c) && !/Mo/.test(c), "nao deve ter IP nem cidade: " + c);
    assert.deepStrictEqual(enviados[0].body.allowed_mentions, { parse: [] });
  });
  await t("a mesma pessoa em 20 s so avisa uma vez", async function () { await correr({ ip: "3.3.3.3" }); await correr({ ip: "3.3.3.3" }); assert.strictEqual(enviados.length, 1); });
  await t("origem de outro site nao avisa", async function () { await correr({ ip: "4.4.4.4", h: { origin: "https://exemplo.com" } }); assert.strictEqual(enviados.length, 0); });
  await t("robos nao avisam", async function () { await correr({ ip: "5.5.5.5", h: { "user-agent": "Googlebot/2.1" } }); assert.strictEqual(enviados.length, 0); });
  await t("outros metodos (PUT) nao avisam (405)", async function () { var r = await correr({ method: "PUT", ip: "6.6.6.6" }); assert.strictEqual(r.statusCode, 405); assert.strictEqual(enviados.length, 0); });
  function lerJson(r) { return JSON.parse(r.corpo); }
  await t("diagnostico: GET diz que o webhook esta configurado e nao envia nada", async function () { var r = await correr({ method: "GET" }); assert.strictEqual(r.statusCode, 200); var j = lerJson(r); assert.strictEqual(j.funcao, "ok"); assert.strictEqual(j.webhook, "configurado"); assert.strictEqual(enviados.length, 0); assert.ok(!/abc/.test(r.corpo), "nao pode mostrar o URL"); });
  await t("diagnostico: ?testar=1 envia uma mensagem e diz o que o Discord respondeu", async function () { var r = await correr({ method: "GET", url: "/api/visita?testar=1" }); var j = lerJson(r); assert.strictEqual(enviados.length, 1); assert.strictEqual(j.discord, 204); assert.ok(/ve o canal/.test(j.significa), r.corpo); });
  await t("diagnostico: sem variavel diz que esta em falta", async function () { var u = process.env.DISCORD_WEBHOOK_URL; delete process.env.DISCORD_WEBHOOK_URL; var r = await correr({ method: "GET" }); process.env.DISCORD_WEBHOOK_URL = u; assert.ok(/em falta/.test(lerJson(r).webhook)); });
  await t("diagnostico: URL com aspas e espacos tambem funciona", async function () { var u = process.env.DISCORD_WEBHOOK_URL; process.env.DISCORD_WEBHOOK_URL = '  "' + u + '"  '; var r = await correr({ method: "GET" }); await correr({ ip: "20.20.20.20" }); process.env.DISCORD_WEBHOOK_URL = u; assert.strictEqual(lerJson(r).webhook, "configurado"); assert.strictEqual(enviados.length, 1); });
  await t("diagnostico: formato errado e avisado", async function () { var u = process.env.DISCORD_WEBHOOK_URL; process.env.DISCORD_WEBHOOK_URL = "https://exemplo.com/x"; var r = await correr({ method: "GET" }); process.env.DISCORD_WEBHOOK_URL = u; assert.ok(/formato invalido/.test(lerJson(r).webhook)); });
  await t("nao deixa mencoes nem formatacao do Discord", async function () { await correr({ ip: "7.7.7.7", body: { p: "@everyone `x`", l: "<@123>", w: 390 } }); var c = enviados[0].body.content; assert.ok(!/[@<>`]/.test(c), c); });
  await t("cidade so aparece com VISITA_CIDADE=1", async function () { process.env.VISITA_CIDADE = "1"; await correr({ ip: "8.8.8.8" }); delete process.env.VISITA_CIDADE; assert.ok(/Moçâmedes/.test(enviados[0].body.content), enviados[0].body.content); });
  await t("sem webhook configurado nao faz nada", async function () { var u = process.env.DISCORD_WEBHOOK_URL; delete process.env.DISCORD_WEBHOOK_URL; var r = await correr({ ip: "9.9.9.9" }); process.env.DISCORD_WEBHOOK_URL = u; assert.strictEqual(r.statusCode, 204); assert.strictEqual(enviados.length, 0); });
  await t("falha do Discord nao estraga a resposta", async function () { var f = global.fetch; global.fetch = async function () { throw new Error("rede"); }; var r = await correr({ ip: "10.10.10.10" }); global.fetch = f; assert.strictEqual(r.statusCode, 204); });
  await t("servidor: clique em Baixar app tem mensagem propria", async function () { await correr({ ip: "11.11.11.11", body: { e: "baixar", p: "/index.html", w: 1280, l: "pt-PT" } }); assert.ok(/^Clicou em Baixar app/.test(enviados[0].body.content), enviados[0].body.content); });
  await t("servidor: entrar e clicar em Baixar seguidos avisam os dois", async function () { await correr({ ip: "12.12.12.12" }); await correr({ ip: "12.12.12.12", body: { e: "baixar", p: "/index.html" } }); assert.strictEqual(enviados.length, 2); });
  await t("servidor: enviar mensagem tem aviso proprio e nunca leva o texto", async function () { await correr({ ip: "13.13.13.13", body: { e: "mensagem", p: "/mobile.html", w: 390, l: "pt-PT", texto: "segredo da conversa" } }); var c = enviados[0].body.content; assert.ok(/^Enviou mensagem/.test(c) && !/segredo/.test(c), c); });
  await t("servidor: entrar e enviar mensagem seguidos avisam os dois", async function () { await correr({ ip: "14.14.14.14" }); await correr({ ip: "14.14.14.14", body: { e: "mensagem", p: "/" } }); assert.strictEqual(enviados.length, 2); });
  await t("diagnostico: ?ver=1 conta pedidos enviados e recusados, com o motivo", async function () {
    await correr({ ip: "15.15.15.15" }); await correr({ ip: "16.16.16.16", h: { origin: "https://exemplo.com" } });
    var r = await correr({ method: "GET", url: "/api/visita?ver=1" }), o = JSON.parse(r.corpo);
    assert.ok(o.estado && o.estado.recebidos >= 2 && o.estado.enviados >= 1, r.corpo);
    assert.ok(o.estado.ignorados.origem >= 1 && /exemplo\.com/.test(o.estado.ultima_origem_recusada), r.corpo);
    assert.ok(!/15\.15\.15\.15|16\.16\.16\.16/.test(r.corpo), "nao deve mostrar IPs");
  });
  /* cliente */
  var src = fs.readFileSync(path.join(__dirname, "..", "visita.js"), "utf8");
  function cliente(o) {
    var beacons = [], sess = {};
    var ctx = { location: { hostname: o.host || "chat-lume.vercel.app", pathname: o.path || "/mobile.html" },
      navigator: { userAgent: o.ua || "Mozilla/5.0 (Linux; Android 14; wv)", language: "pt-PT", webdriver: !!o.webdriver, sendBeacon: function (u, b) { beacons.push(u); return true; } },
      localStorage: { getItem: function () { return null; } },
      sessionStorage: { getItem: function (k) { return sess[k] || null; }, setItem: function (k, v) { sess[k] = v; } },
      screen: { width: 390 }, window: {}, matchMedia: function () { return { matches: false }; }, Blob: function () {}, fetch: function () { return { catch: function () {} }; } };
    ctx.window = ctx;
    var chaves = Object.keys(ctx), vals = chaves.map(function (k) { return ctx[k]; });
    new Function(chaves.join(","), src).apply(null, vals);
    return { beacons: beacons, ctx: ctx, de: function () { new Function(chaves.join(","), src).apply(null, vals); return beacons; } };
  }
  await t("cliente (mobile): avisa uma vez por sessao", async function () { var c = cliente({}); assert.strictEqual(c.beacons.length, 1); assert.strictEqual(c.de().length, 1); });
  await t("cliente: nao avisa fora do site oficial", async function () { assert.strictEqual(cliente({ host: "localhost" }).beacons.length, 0); assert.strictEqual(cliente({ host: "adilson889.github.io" }).beacons.length, 0); });
  await t("cliente: avisa sempre (tambem o dono) e nao avisa para automatismos", async function () { assert.strictEqual(cliente({ dono: true }).beacons.length, 1); assert.strictEqual(cliente({ webdriver: true }).beacons.length, 0); });
  await t("cliente (site): entrar no link normal avisa (/ e /index.html), uma vez por sessao", async function () { assert.strictEqual(cliente({ path: "/index.html" }).beacons.length, 1); var c = cliente({ path: "/" }); assert.strictEqual(c.beacons.length, 1); assert.strictEqual(c.de().length, 1); });
  await t("cliente (site): entrar fora do site oficial nao avisa", async function () { assert.strictEqual(cliente({ path: "/", host: "localhost" }).beacons.length, 0); });
  await t("cliente (site): o botao Baixar avisa (alem do aviso de entrada)", async function () { var c = cliente({ path: "/index.html" }); assert.strictEqual(c.beacons.length, 1); c.ctx.lumeAvisarBaixar(); assert.strictEqual(c.beacons.length, 2); });
  await t("cliente (site): o botao Baixar nao avisa fora do site oficial", async function () { var a = cliente({ path: "/index.html", host: "localhost" }); a.ctx.lumeAvisarBaixar(); assert.strictEqual(a.beacons.length, 0); });
  await t("cliente: enviar mensagem avisa, mas so uma vez a cada 20 s", async function () { var c = cliente({ path: "/" }); assert.strictEqual(c.beacons.length, 1); c.ctx.lumeAvisarMensagem(); assert.strictEqual(c.beacons.length, 2); c.ctx.lumeAvisarMensagem(); c.ctx.lumeAvisarMensagem(); assert.strictEqual(c.beacons.length, 2); });
  await t("cliente: enviar mensagem nao avisa fora do site oficial", async function () { var c = cliente({ path: "/", host: "localhost" }); c.ctx.lumeAvisarMensagem(); assert.strictEqual(c.beacons.length, 0); });
  console.log(falhas ? "\nFALHAS: " + falhas : "\nTUDO OK");
  process.exit(falhas ? 1 : 0);
})();
