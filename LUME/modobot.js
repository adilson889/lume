/* Lume - modo bot (?id= e ?bot=): cada bot traz o seu ficheiro lume.config e so usa o que o dono ligou.
   O Lume normal (sem ?id=) nao tem lume.config e fica exatamente como era.
   lume.config (JSON, nos ficheiros do bot):
     ordem        "bot-primeiro" (por omissao) | "lume-primeiro"
     usar_lume    true | false (por omissao false; nos bots feitos pelo painel ("painel": true) a omissao e true)
     fallback_se  frases do bot que contam como "nao sei" e deixam o Lume tentar. Com usar_lume ligado ha sempre
                  um fallback oculto: "nao percebi", "nao entendi"... tambem deixam o Lume tentar (FALLBACK_PADRAO).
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
  /* fallback oculto: o que o bot diz quando nao sabe. Com usar_lume ligado, estas frases deixam sempre o Lume tentar. */
  var FALLBACK_PADRAO = ["nao percebi", "nao entendi", "nao compreendi", "nao consegui perceber", "nao consegui entender"];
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
        c.usar_lume = j.usar_lume === true || (j.painel === true && j.usar_lume === undefined);
        if (Array.isArray(j.fallback_se)) c.fallback_se = j.fallback_se.map(norm).filter(Boolean);
        if (c.usar_lume) c.fallback_se = FALLBACK_PADRAO.concat(c.fallback_se.filter(function (x) { return FALLBACK_PADRAO.indexOf(x) < 0 }));
        if (j.negocio && typeof j.negocio === "object") c.negocio = j.negocio;
        if (typeof j.cor === "string" && /^#[0-9a-f]{3,8}$/i.test(j.cor)) c.cor = j.cor;
      } catch (e) { try { console.warn("[modobot] lume.config invalido:", e.message) } catch (_) {} }
    }
    return c;
  }
  function aplicarTema(c) {
    try { if (c && c.cor) {
      var st = document.documentElement.style, h = c.cor;
      st.setProperty("--r", h); st.setProperty("--r2", h);
      if (/^#[0-9a-f]{6}$/i.test(h)) {
        var v = [1, 3, 5].map(function (k) { return parseInt(h.substr(k, 2), 16) }), L = (v[0] * 299 + v[1] * 587 + v[2] * 114) / 255000;
        var mx = function (b, t) { return "#" + v.map(function (x) { return ("0" + Math.round(x * (1 - t) + b * t).toString(16)).slice(-2) }).join("") };
        var claro = L > 0.72;     /* cor clara: texto escuro, destaque e borda mais escuros */
        st.setProperty("--ron", claro ? "#111" : "#fff"); st.setProperty("--rt", claro ? mx(0, 0.62) : h); st.setProperty("--rb", claro ? mx(0, 0.16) : h);
      }
    } } catch (e) {}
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
  function semRespostaBot() {
    var g = (typeof grupoRespostas !== "undefined" && grupoRespostas) || [];
    if (!g.length) return true;
    var f = FALLBACK_PADRAO.concat(cfg.fallback_se || []);
    return g.every(function (r) { var t = norm(r && r.text); return t && f.some(function (x) { return t.indexOf(x) >= 0 }) });
  }
  async function aoBot(q) { await botInstancia.receiveMessage(CLIENTE, tirarEnvoltorio(q)) }


  /* Bot de negocio (link com id): so existe o chat do dono. Se o bot falhar, nunca abre o Lume normal. */
  var _qs0 = new URLSearchParams(location.search), _cam0 = (location.pathname.split("/").filter(Boolean).pop() || "");
  var modoId = !!_qs0.get("id") || /^[A-Za-z0-9_-]{3,64}$/.test(_cam0);
  var _or = String(_qs0.get("origem") || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24);
  try { if (_or) sessionStorage.setItem("lume_origem", _or); else _or = sessionStorage.getItem("lume_origem") || "" } catch (e) {}
  window.lumeOrigem = _or; window.lumeOrigemQ = _or ? "?origem=" + _or : "";
  window.lumeBotIndisponivel = function (e) {
    try { console.warn("Bot:", e) } catch (_) {}
    var m = String((e && e.message) || e || "");
    var semNet = navigator.onLine === false || /failed to fetch|networkerror|load failed|network request failed/i.test(m);
    var txt = /n[aã]o existe|removido|404/i.test(m) ? "Este bot não existe ou foi removido."
      : semNet ? "Sem ligação à internet. Verifique a ligação e tente de novo." : "Este bot não está disponível de momento. Tente de novo daqui a pouco.";
    window.lumeBotFalhou = true;
    try { var t = document.getElementById("tela-carregando"); if (t) t.style.display = "none" } catch (_) {}
    var d = document.getElementById("bot-indisponivel");
    if (!d) {
      d = document.createElement("div"); d.id = "bot-indisponivel";
      d.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:#fff;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:system-ui,sans-serif";
      d.innerHTML = '<div style="max-width:340px"><div style="font-size:19px;font-weight:700;margin-bottom:8px">Bot indisponível</div>' +
        '<div id="bot-ind-txt" style="font-size:15px;color:#555;margin-bottom:22px;line-height:1.5"></div>' +
        '<button type="button" onclick="location.reload()" style="border:1px solid #111;background:#fff;color:#111;border-radius:4px;padding:11px 26px;font-size:15px;font-weight:600">Tentar de novo</button></div>';
      document.body.appendChild(d);
    }
    document.getElementById("bot-ind-txt").textContent = txt;
  };

  /* Ecra de abertura do bot do dono: anel de progresso + logotipo do dono (guardado na 1.a visita). */
  (function () {
    if (!modoId) return;
    var id = _qs0.get("id") || _cam0, ch = "botql_splash_" + id, c = {};
    try { c = JSON.parse(localStorage.getItem(ch) || "{}") } catch (e) {}
    var cor = /^#[0-9a-f]{3,8}$/i.test(c.cor || "") ? c.cor : "#15803d";
    var t = document.getElementById("tela-carregando");
    if (t) {
      var l = t.querySelector(".splash-logo"); if (l) l.style.display = "none";
      var w = document.createElement("div");
      w.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:16px";
      w.innerHTML = '<style>@keyframes bqAnel{to{transform:rotate(360deg)}}</style>' +
        '<div style="position:relative;width:96px;height:96px;display:flex;align-items:center;justify-content:center">' +
        '<svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%;animation:bqAnel 1.1s linear infinite"><circle cx="50" cy="50" r="46" fill="none" stroke="#e5e7eb" stroke-width="3"/>' +
        '<circle cx="50" cy="50" r="46" fill="none" stroke="' + cor + '" stroke-width="3" stroke-linecap="round" stroke-dasharray="72 217"/></svg>' +
        (c.logo ? '<img alt="" style="width:68px;height:68px;border-radius:50%;object-fit:cover">' : "") + '</div>' +
        (c.nome ? '<div class="bq-nome" style="font-size:16px;font-weight:700;color:#111"></div>' : "");
      t.insertBefore(w, t.firstChild);
      var im = w.querySelector("img"); if (im) im.src = c.logo;
      var nm = w.querySelector(".bq-nome"); if (nm) nm.textContent = c.nome;
    }
    function guardar() {
      try {
        var n = window.lumeNegocio && cfg && cfg.negocio && window.lumeNegocio.ler(cfg.negocio);
        if (!n) return;
        localStorage.setItem(ch, JSON.stringify({ logo: n.logo || "", nome: n.nome || "", cor: cfg.cor || c.cor || "" }));
      } catch (e) {}
    }
    [800, 2500, 6000].forEach(function (x) { setTimeout(guardar, x) });
  })();

  function ligar() {
    var D = window.LumeDespachante;
    if (!D || typeof D.tentar !== "function" || D._modobot) return false;
    var original = D.tentar; D._modobot = true;
    D.tentar = async function (q) {
      window.lumeUltQ = String(q || "").slice(0, 120);
      if (modoId && !window.lumeBotFalhou && /[?&]leve=1/.test(location.search)) {
        var lv = window.lumeLojaResolver && window.lumeLojaResolver(q);
        if (typeof window.lumeOnReply === "function") window.lumeOnReply({ text: lv || "No modo leve só respondo sobre a loja e os produtos." });
        return true;
      }
      if (modoId && (window.lumeBotFalhou || typeof botInstancia === "undefined" || !botInstancia)) {
        if (typeof window.lumeOnReply === "function") window.lumeOnReply({ text: "Este bot não está disponível de momento." });
        return true;                                            /* nunca cai no Lume normal */
      }
      if (!cfg) return original.apply(this, arguments);       /* Lume normal: igual a antes */
      var self = this, args = arguments;
      try { var lj = cfg.negocio && window.lumeLojaResolver && window.lumeLojaResolver(q);
        if (lj && typeof window.lumeOnReply === "function") { window.lumeOnReply({ text: lj }); return true } } catch (e) {}
      if (cfg.ordem === "lume-primeiro" && cfg.usar_lume && await original.apply(self, args)) return true;
      await aoBot(q);
      var semBot = false; try { semBot = semRespostaBot() } catch (e) {}
      var lumeRespondeu = false;
      if (cfg.ordem === "bot-primeiro" && cfg.usar_lume && semResposta()) {
        var g = grupoRespostas, guardadas = g.slice(); g.length = 0;
        lumeRespondeu = !!(await original.apply(self, args));
        if (!lumeRespondeu) g.push.apply(g, guardadas);
      }
      /* so conta como pergunta sem resposta se nem o bot nem o Lume responderam (saudacoes e conversa nao entram) */
      try { if (modoId && window.lumeInsight && semBot && !lumeRespondeu) window.lumeInsight("s", q) } catch (e) {}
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
