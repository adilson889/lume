/* Teste do aviso no Discord (sem rede nem Discord). Uso: node LUME/tests/visita.test.js */
"use strict";
var path = require("path"), fs = require("fs"), assert = require("assert");
var enviados = [];
global.fetch = async function (u, o) { enviados.push({ u: u, body: JSON.parse(o.body) }); return { ok: true }; };
process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/123/abc";
var handler = require(path.join(__dirname, "..", "..", "api", "visita.js"));
function pedido(o) { o = o || {}; return { method: o.method || "POST", headers: Object.assign({ origin: "https://chat-lume.vercel.app", "user-agent": "Mozilla/5.0 (Linux; Android 14; wv) Chrome/120", "x-forwarded-for": o.ip || "1.1.1.1", "x-vercel-ip-country": "AO", "x-vercel-ip-city": "Mo%C3%A7%C3%A2medes" }, o.h || {}), body: o.body === undefined ? { e: "visita", p: "/mobile.html", app: true, w: 390, l: "pt-PT" } : o.body }; }
async function correr(o) { var r = { headers: {}, setHeader: function (k, v) { this.headers[k] = v; }, end: function () { this.fim = true; } }; await handler(pedido(o), r); return r; }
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
  await t("GET nao avisa (405)", async function () { var r = await correr({ method: "GET", ip: "6.6.6.6" }); assert.strictEqual(r.statusCode, 405); assert.strictEqual(enviados.length, 0); });
  await t("nao deixa mencoes nem formatacao do Discord", async function () { await correr({ ip: "7.7.7.7", body: { p: "@everyone `x`", l: "<@123>", w: 390 } }); var c = enviados[0].body.content; assert.ok(!/[@<>`]/.test(c), c); });
  await t("cidade so aparece com VISITA_CIDADE=1", async function () { process.env.VISITA_CIDADE = "1"; await correr({ ip: "8.8.8.8" }); delete process.env.VISITA_CIDADE; assert.ok(/Moçâmedes/.test(enviados[0].body.content), enviados[0].body.content); });
  await t("sem webhook configurado nao faz nada", async function () { var u = process.env.DISCORD_WEBHOOK_URL; delete process.env.DISCORD_WEBHOOK_URL; var r = await correr({ ip: "9.9.9.9" }); process.env.DISCORD_WEBHOOK_URL = u; assert.strictEqual(r.statusCode, 204); assert.strictEqual(enviados.length, 0); });
  await t("falha do Discord nao estraga a resposta", async function () { var f = global.fetch; global.fetch = async function () { throw new Error("rede"); }; var r = await correr({ ip: "10.10.10.10" }); global.fetch = f; assert.strictEqual(r.statusCode, 204); });
  await t("servidor: clique em Baixar app tem mensagem propria", async function () { await correr({ ip: "11.11.11.11", body: { e: "baixar", p: "/index.html", w: 1280, l: "pt-PT" } }); assert.ok(/^Clicou em Baixar app/.test(enviados[0].body.content), enviados[0].body.content); });
  await t("servidor: entrar e clicar em Baixar seguidos avisam os dois", async function () { await correr({ ip: "12.12.12.12" }); await correr({ ip: "12.12.12.12", body: { e: "baixar", p: "/index.html" } }); assert.strictEqual(enviados.length, 2); });
  /* cliente */
  var src = fs.readFileSync(path.join(__dirname, "..", "visita.js"), "utf8");
  function cliente(o) {
    var beacons = [], sess = {};
    var ctx = { location: { hostname: o.host || "chat-lume.vercel.app", pathname: o.path || "/mobile.html" },
      navigator: { userAgent: o.ua || "Mozilla/5.0 (Linux; Android 14; wv)", language: "pt-PT", webdriver: !!o.webdriver, sendBeacon: function (u, b) { beacons.push(u); return true; } },
      localStorage: { getItem: function (k) { return o.dono && k === "lume_dono" ? "1" : null; } },
      sessionStorage: { getItem: function (k) { return sess[k] || null; }, setItem: function (k, v) { sess[k] = v; } },
      screen: { width: 390 }, window: {}, matchMedia: function () { return { matches: false }; }, Blob: function () {}, fetch: function () { return { catch: function () {} }; } };
    ctx.window = ctx;
    var chaves = Object.keys(ctx), vals = chaves.map(function (k) { return ctx[k]; });
    new Function(chaves.join(","), src).apply(null, vals);
    return { beacons: beacons, ctx: ctx, de: function () { new Function(chaves.join(","), src).apply(null, vals); return beacons; } };
  }
  await t("cliente (mobile): avisa uma vez por sessao", async function () { var c = cliente({}); assert.strictEqual(c.beacons.length, 1); assert.strictEqual(c.de().length, 1); });
  await t("cliente: nao avisa fora do site oficial", async function () { assert.strictEqual(cliente({ host: "localhost" }).beacons.length, 0); assert.strictEqual(cliente({ host: "adilson889.github.io" }).beacons.length, 0); });
  await t("cliente: nao avisa para o dono nem para automatismos", async function () { assert.strictEqual(cliente({ dono: true }).beacons.length, 0); assert.strictEqual(cliente({ webdriver: true }).beacons.length, 0); });
  await t("cliente (site): entrar no index.html nao avisa", async function () { assert.strictEqual(cliente({ path: "/index.html" }).beacons.length, 0); assert.strictEqual(cliente({ path: "/" }).beacons.length, 0); });
  await t("cliente (site): o botao Baixar avisa", async function () { var c = cliente({ path: "/index.html" }); c.ctx.lumeAvisarBaixar(); assert.strictEqual(c.beacons.length, 1); });
  await t("cliente (site): o botao Baixar nao avisa fora do site oficial nem para o dono", async function () { var a = cliente({ path: "/index.html", host: "localhost" }); a.ctx.lumeAvisarBaixar(); var b = cliente({ path: "/index.html", dono: true }); b.ctx.lumeAvisarBaixar(); assert.strictEqual(a.beacons.length + b.beacons.length, 0); });
  console.log(falhas ? "\nFALHAS: " + falhas : "\nTUDO OK");
  process.exit(falhas ? 1 : 0);
})();
