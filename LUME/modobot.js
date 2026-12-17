/* Lume - modo bot (?id= e ?bot=): cada bot traz o seu ficheiro lume.config e so usa o que o dono ligou.
   O Lume normal (sem ?id=) nao tem lume.config e fica exatamente como era.
   lume.config (JSON, nos ficheiros do bot):
     ordem        "bot-primeiro" (por omissao) | "lume-primeiro"
     usar_lume    true | false (por omissao false: o bot responde so com as suas regras)
     fallback_se  frases do bot que contam como "nao sei" e deixam o Lume tentar
     cor          cor do tema (ex.: "#8B0000")
   O ficheiro chama-se lume.config ou lume.config.txt. Sem ele: bot-primeiro e usar_lume=false. */
(function () {
  "use strict";
  var cfg = null, guardado = window.arquivosBot, baseLume = null;
  var BASE = new URL("./bot/", document.currentScript ? document.currentScript.src : location.href).href; /* .../LUME/bot/ */

  /* Os ficheiros de dados do Lume (capacidades, palavras, calculo...). O despachante le-os de window.arquivosBot,
     por isso um bot que usa o Lume precisa deles por baixo dos seus. Os ficheiros do bot ganham sempre. */
  function carregarBase() {
    if (baseLume) return baseLume;
    baseLume = (async function () {
      var lista = await (await fetch(BASE + "arquivos.json")).json(), r = {};
      await Promise.all(lista.filter(function (n) { return n !== "main.sql" }).map(async function (n) {
        var x = await fetch(BASE + n); if (x.ok) r[n] = await x.text();
      }));
      return r;
    })().catch(function () { baseLume = null; return {} });
    return baseLume;
  }

  function norm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim() }
  function ehLumeNormal() { try { return typeof MODO_REPO !== "undefined" && MODO_REPO } catch (e) { return false } }

  /* o editor guarda o ficheiro como lume.config.txt (ou com a pasta do bot antes do nome) */
  function procurar(arquivos) {
    if (!arquivos) return "";
    var k = Object.keys(arquivos).filter(function (n) { return /(^|\/)lume\.config(\.txt)?$/i.test(n) });
    return k.length ? arquivos[k[0]] : "";
  }
  function ler(arquivos) {
    if (ehLumeNormal()) return null;
    var c = { ordem: "bot-primeiro", usar_lume: false, fallback_se: [] }, txt = procurar(arquivos);
    if (txt) {
      try {
        var j = JSON.parse(txt);
        if (j.ordem === "lume-primeiro" || j.ordem === "bot-primeiro") c.ordem = j.ordem;
        c.usar_lume = j.usar_lume === true;
        if (Array.isArray(j.fallback_se)) c.fallback_se = j.fallback_se.map(norm).filter(Boolean);
        if (j.negocio && typeof j.negocio === "object") c.negocio = j.negocio;
        if (typeof j.cor === "string" && /^#[0-9a-f]{3,8}$/i.test(j.cor)) c.cor = j.cor;
      } catch (e) { try { console.warn("[modobot] lume.config invalido:", e.message) } catch (_) {} }
    }
    return c;
  }
  function aplicarTema(c) {
    try { if (c && c.cor) { document.documentElement.style.setProperty("--r", c.cor); document.documentElement.style.setProperty("--r2", c.cor) } } catch (e) {}
  }

  /* correrBotComDados faz window.arquivosBot = ...: aproveita-se isso para ler a configuracao do bot */
  Object.defineProperty(window, "arquivosBot", {
    configurable: true, enumerable: true,
    get: function () { return guardado },
    set: function (v) {
      guardado = v; cfg = ler(v); window.lumeConfig = cfg; aplicarTema(cfg);
      try { setTimeout(function () { document.dispatchEvent(new Event("lume-config")) }, 0) } catch (e) {}
      if (cfg && cfg.usar_lume) carregarBase().then(function (b) { if (guardado === v) guardado = Object.assign({}, b, v) });
    }
  });

  /* o chat pode ter carregado o bot antes deste ficheiro (rede rapida ou em cache): le a config agora */
  if (guardado && typeof guardado === "object" && Object.keys(guardado).length) window.arquivosBot = guardado;

  function semResposta() {
    var g = (typeof grupoRespostas !== "undefined" && grupoRespostas) || [];
    if (!g.length) return true;
    var f = cfg.fallback_se;
    if (!f.length) return false;
    return g.every(function (r) { var t = norm(r && r.text); return t && f.some(function (x) { return t.indexOf(x) >= 0 }) });
  }
  async function aoBot(q) { await botInstancia.receiveMessage(CLIENTE, tirarEnvoltorio(q)) }

  function ligar() {
    var D = window.LumeDespachante;
    if (!D || typeof D.tentar !== "function" || D._modobot) return false;
    var original = D.tentar; D._modobot = true;
    D.tentar = async function (q) {
      if (!cfg) return original.apply(this, arguments);       /* Lume normal: igual a antes */
      var self = this, args = arguments;
      try { var lj = cfg.negocio && window.lumeLojaResolver && window.lumeLojaResolver(q);
        if (lj && typeof window.lumeOnReply === "function") { window.lumeOnReply({ text: lj }); return true } } catch (e) {}
      if (cfg.ordem === "lume-primeiro" && cfg.usar_lume && await original.apply(self, args)) return true;
      await aoBot(q);
      if (cfg.ordem === "bot-primeiro" && cfg.usar_lume && semResposta()) {
        var g = grupoRespostas, guardadas = g.slice(); g.length = 0;
        if (!(await original.apply(self, args))) g.push.apply(g, guardadas);
      }
      return true;                                              /* o chat nao volta a perguntar ao bot */
    };
    return true;
  }
  if (!ligar()) window.addEventListener("load", ligar);

  /* ?min=1 (so com ?id=): versao minima do chat, so titulo, conversa e caixa de texto. */
  try {
    var qs = new URLSearchParams(location.search);
    var idCam = (location.pathname.split("/").filter(Boolean).pop() || "");
    var porCaminho = !qs.get("id") && /^[A-Za-z0-9_-]{3,64}$/.test(idCam);
    if ((qs.get("id") && qs.get("min") === "1") || porCaminho) {
      window.lumeModoMin = true; /* sem painel de Atividade nem pausas entre etapas */
      if (typeof window.aplicarPensar === "function") window.aplicarPensar();
      var st = document.createElement("style");
      st.textContent = "html:not(.neg-on) body #btn-menu#btn-menu,html body #btn-nova#btn-nova,html body #btn-topo#btn-topo," +
        "html body #btn-pensar#btn-pensar,html body #btn-modelo#btn-modelo,html body #btn-voz-modo#btn-voz-modo," +
        "html:not(.neg-on) body #sidebar#sidebar,html:not(.neg-on) body #sidebar-overlay#sidebar-overlay,html body #sug-chips#sug-chips," +
        "html body #input-area#input-area [onclick^='anexarFicheiro']{display:none!important}" +
        "html body #statusbar{height:52px;background:var(--r,#15803d);border-bottom:0;padding:0 16px;display:flex;align-items:center}" +
        "html body #statusbar .titulo{display:block;color:#fff;font-weight:700;font-size:17px;letter-spacing:.3px}";
      document.head.appendChild(st);
      var esc = function () {
        ["btn-modelo", "btn-voz-modo", "btn-pensar", "btn-menu", "btn-nova"].forEach(function (i) {
          if (i === "btn-menu" && document.documentElement.classList.contains("neg-on")) return;
          var e = document.getElementById(i);
          if (e) e.style.setProperty("display", "none", "important");
        });
      };
      esc(); [300, 1200, 3000].forEach(function (t) { setTimeout(esc, t); });
    }
  } catch (e) {}
  window.lumeConfigBot = { ler: ler, atual: function () { return cfg } };
})();
