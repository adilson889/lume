/* Loja no chat: grelha por categorias, carrinho e anexos enviados pelo WhatsApp. */
(function () {
  "use strict";
  var D, cart = {}, cat = 0, barra, ver, folha, pronto = false;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e }
  function bot(c, x, f) { var b = el("button", c, x); b.type = "button"; b.onclick = f; return b }
  function kz(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " Kz" }
  var CSS = ".vit{margin:12px 0}.vit-cats{display:flex;gap:8px;overflow-x:auto;padding-bottom:10px;scrollbar-width:none}" +
    ".vit-cats button{flex:none;font:inherit;font-size:14px;font-weight:600;height:40px;padding:0 16px;border-radius:999px;border:1px solid var(--border);background:transparent;color:var(--text)}" +
    ".vit-cats button.on{background:var(--text);color:var(--bg);border-color:var(--text)}" +
    ".vit-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}" +
    ".vit-p{display:flex;flex-direction:column;justify-content:space-between;gap:8px;border:1px solid var(--border);border-radius:16px;padding:8px}" +
    "html.neg-on .vit-p .neg-it{border:0!important;padding:0!important;display:block;text-align:left;background:transparent!important}" +
    ".vit-add,.vit-q button{font:inherit;font-weight:700;border:0;border-radius:12px;background:var(--r);color:var(--ron,#fff);height:44px}" +
    ".vit-add[disabled]{opacity:.45}.vit-q{display:flex;align-items:center;justify-content:space-between}.vit-q button{width:48px;font-size:20px}" +
    ".vit-bar{display:flex;justify-content:space-between;align-items:center;width:calc(100% - 24px);max-width:720px;margin:0 auto 8px;height:52px;padding:0 18px;border:0;border-radius:16px;background:var(--text);color:var(--bg);font:inherit;font-weight:700}" +
    ".vit-ver{display:block;margin:0 auto 8px;font:inherit;font-size:13px;font-weight:600;padding:8px 16px;border-radius:999px;border:1px solid var(--border);background:var(--bg);color:var(--text)}" +
    ".vit-folha{position:fixed;inset:0;z-index:9000;background:var(--bg);color:var(--text);display:flex;flex-direction:column}" +
    ".vit-rol{flex:1;overflow:auto;padding:12px}" +
    "html.neg-on.vit-on .neg-cr-h,html.neg-on.vit-on .neg-cr,html.neg-on.vit-on .neg-cr-d{display:none!important}" +
    "html.neg-on.vit-on #input-area .pv-pill{border-radius:26px!important}" +
    "html.neg-on.vit-on #input-area .pv-pill #btn-modelo.pv-botao-modelo,html.neg-on.vit-on #input-area .pv-pill #btn-pensar.pv-botao-pensar,html.neg-on.vit-on #input-area .pv-pill .pv-espaco{display:none!important}" +
    "html.neg-on.vit-on #input-area .pv-pill:not(.com-anexo){display:flex!important;flex-direction:row!important;align-items:center!important;gap:4px;padding:6px!important}" +
    "html.neg-on.vit-on #input-area .pv-pill:not(.com-anexo) .pv-linha-botoes{display:contents!important}" +
    "html.neg-on.vit-on #input-area .pv-pill:not(.com-anexo) .pv-linha-botoes>button{order:3!important;flex:none;margin:0!important;position:static!important}" +
    "html.neg-on.vit-on #input-area .pv-pill:not(.com-anexo) .pv-linha-botoes>button[aria-label=Anexar]{order:1!important}" +
    "html.neg-on.vit-on #input-area .pv-pill:not(.com-anexo) #chat-input{order:2!important;flex:1 1 auto!important;width:auto!important;min-width:0;margin:0!important;padding:10px 8px!important}" +
    "html.neg-on.vit-on #input-area .pv-pill:not(.com-anexo) #chat-input:placeholder-shown{height:44px!important;min-height:0!important}" +
    "html.neg-on.vit-on #input-area .pv-botao-redondo,html.neg-on.vit-on #btn-enviar-chat{border-radius:999px!important}" +
    "html.neg-on.vit-on body #btn-voz-modo#btn-voz-modo{display:flex!important;background:var(--r)!important}html.neg-on.vit-on #btn-voz-modo svg path{stroke:var(--ron,#fff)!important}";

  function total() {
    var n = 0, t = 0, linhas = [];
    D.itens.forEach(function (it) { var q = cart[it.nome]; if (!q) return; n += q; t += (it.v || 0) * q; linhas.push({ it: it, q: q }) });
    return { n: n, t: t, linhas: linhas };
  }
  function produto(it, repor) {
    var cx = el("div", "vit-p"); cx.appendChild(window.lumeNegocio.cartao(it.ref, it.cat, D.n));
    var q = cart[it.nome] || 0;
    var mudar = function (d) { cart[it.nome] = Math.max(0, Math.min(999, (cart[it.nome] || 0) + d)); repor(); pintarBarra() };
    if (it.esg) { var e = bot("vit-add", "Esgotado"); e.disabled = true; cx.appendChild(e) }
    else if (!q) cx.appendChild(bot("vit-add", "Adicionar", function () { mudar(1) }));
    else {
      var l = el("div", "vit-q"), m = bot("", "−", function () { mudar(-1) }), p = bot("", "+", function () { mudar(1) });
      m.setAttribute("aria-label", "Retirar um"); p.setAttribute("aria-label", "Juntar um");
      l.appendChild(m); l.appendChild(el("b", "", q)); l.appendChild(p); cx.appendChild(l);
    }
    return cx;
  }
  function vitrine() {
    var v = el("div", "vit");
    var pintar = function () {
      v.textContent = "";
      var cats = D.cats;
      if (cats.length > 1) {
        var cs = el("div", "vit-cats");
        cats.forEach(function (c, i) { cs.appendChild(bot(i === cat ? "on" : "", c.nome, function () { cat = i; pintar() })) });
        v.appendChild(cs);
      }
      var g = el("div", "vit-g"), nome = (cats[cat] || {}).nome;
      D.itens.filter(function (it) { return it.cat === nome }).forEach(function (it) { g.appendChild(produto(it, pintar)) });
      v.appendChild(g);
    };
    pintar(); v.pintar = pintar; return v;
  }
  function botaoBarra() {
    var r = total();
    var b = bot("vit-bar", null, function () { fecharFolha(); window.lumeLoja.finalizar(r.linhas) });
    b.appendChild(el("span", "", r.n + (r.n === 1 ? " item · " : " itens · ") + kz(r.t))); b.appendChild(el("span", "", "Finalizar"));
    return b;
  }
  function pintarBarra() {
    var tem = total().n > 0;
    barra.textContent = ""; if (tem) barra.appendChild(botaoBarra());
    if (folha) { folha.pe.textContent = ""; if (tem) folha.pe.appendChild(botaoBarra()) }
    var chat = document.getElementById("chat");
    ver.style.display = chat && chat.querySelector(".msg.usuario") ? "block" : "none";
  }
  function fecharFolha() {
    if (!folha) return; folha.el.remove(); folha = null;
    var v = document.querySelector("#neg-abertura .vit"); if (v) v.pintar();
  }
  function abrirFolha() {
    var f = el("div", "vit-folha"), rol = el("div", "vit-rol"), pe = el("div");
    rol.appendChild(bot("vit-ver", "Voltar à conversa", fecharFolha)); rol.appendChild(vitrine());
    f.appendChild(rol); f.appendChild(pe); document.body.appendChild(f);
    folha = { el: f, pe: pe }; pintarBarra();
  }

  /* o chat nao entrega ficheiros a loja: o cliente partilha-os pelo WhatsApp */
  var SV = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>' };
  var TIPOS = [
    ["Câmara", SV('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'), "image/*", true],
    ["Fotos", SV('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.5"/><path d="M21 16l-5-5L5 21"/>'), "image/*"],
    ["Ficheiros", SV('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 18v-6M9.5 14.5 12 12l2.5 2.5"/>'), "application/pdf"]
  ];
  /* Menu flutuante junto ao botao; fn recebe os ficheiros escolhidos. */
  function menuAnexo(ancora, fn, varios) {
    if (!document.getElementById("vit-pop-css")) {
      var st = el("style"); st.id = "vit-pop-css";
      st.textContent = ".vit-menu{position:fixed;inset:0;z-index:9500}.vit-pop{position:fixed;min-width:220px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:24px;box-shadow:0 8px 30px rgba(0,0,0,.16);padding:8px}" +
        ".vit-pop button{display:flex;align-items:center;gap:16px;width:100%;border:0;background:transparent;color:var(--text);font:inherit;font-size:16px;text-align:left;padding:14px 16px;border-radius:14px;cursor:pointer}.vit-pop button:active{background:var(--bg3)}.vit-pop svg{width:22px;height:22px;flex:none}";
      document.head.appendChild(st);
    }
    var fundo = el("div", "vit-menu"), cx = el("div", "vit-pop");
    fundo.onclick = function (e) { if (e.target === fundo) fundo.remove() };
    TIPOS.forEach(function (t) {
      var b = el("button"); b.type = "button"; b.innerHTML = t[1] + "<span></span>"; b.lastChild.textContent = t[0];
      b.onclick = function () {
        fundo.remove();
        var f = el("input"); f.type = "file"; f.accept = t[2]; f.multiple = !!varios && !t[3]; if (t[3]) f.setAttribute("capture", "environment");
        f.onchange = function () { if (f.files && f.files[0]) fn([].slice.call(f.files)) };
        f.click();
      };
      cx.appendChild(b);
    });
    fundo.appendChild(cx); document.body.appendChild(fundo);
    var r = ancora.getBoundingClientRect();
    cx.style.left = Math.max(8, Math.min(r.left, window.innerWidth - cx.offsetWidth - 8)) + "px";
    cx.style.top = Math.max(8, r.top - cx.offsetHeight - 8) + "px";
  }
  window.lumeMenuAnexo = menuAnexo;
  function juntar(files) {
    files.slice(0, 5).forEach(function (file) {
      var por = function (min) { window.lumeJuntarAnexo({ nome: file.name, tipo: "loja", miniatura: min, ficheiro: file }) };
      if (!/^image\//.test(file.type)) return por(null);
      var u = URL.createObjectURL(file);
      window.lumeMiniatura(u, function (m) { URL.revokeObjectURL(u); por(m) });
    });
  }
  function anexar() {
    var a = document.querySelector("#input-area [aria-label=Anexar]");
    if (a) menuAnexo(a, juntar, true);
  }
  function enviarAnexos(e) {
    var ax = window.anexo, inp = document.getElementById("chat-input");
    if (!ax || ax.tipo !== "loja") return;
    e.preventDefault(); e.stopImmediatePropagation();
    var files = ax.lista.map(function (i) { return i.ficheiro }).filter(Boolean), escrito = inp.value.trim();
    var texto = "Olá! Envio um ficheiro para a loja" + (D.n.nome ? " " + D.n.nome : "") + "." + (escrito ? " " + escrito : "") + " (Via assistente BAB)";
    window.adicionarMensagemAnexo(escrito, ax);
    inp.value = ""; window.limparAnexo(); inp.dispatchEvent(new Event("input", { bubbles: true }));
    var partilha = navigator.canShare && navigator.canShare({ files: files });
    var dica = partilha ? "Para a loja receber, toque em Enviar à loja e escolha o WhatsApp (+" + D.n.whatsapp + ")." : "Abra o WhatsApp da loja e anexe o ficheiro na conversa.";
    var msg = adicionarMensagem(dica, "sistema", false), b;
    if (partilha) b = bot("vit-env", "Enviar à loja", function () { navigator.share({ files: files, text: texto }).catch(function () {}) });
    else { b = el("a", "vit-env", "Abrir o WhatsApp da loja"); b.href = "https://wa.me/" + D.n.whatsapp + "?text=" + encodeURIComponent(texto); b.target = "_blank"; b.rel = "noopener" }
    b.style.cssText = "display:inline-block;margin-top:10px;border:0;border-radius:20px;background:var(--r);color:var(--ron,var(--on));font:inherit;font-size:15px;font-weight:600;padding:11px 20px;text-decoration:none";
    var p = el("div", "", dica); msg.textContent = ""; msg.appendChild(p); msg.appendChild(b); rolarParaFim();
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#btn-enviar-chat")) enviarAnexos(e) }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && e.target.id === "chat-input") enviarAnexos(e) }, true);

  function iniciar() {
    var cfg = window.lumeConfig, chat = document.getElementById("chat"), area = document.getElementById("input-area");
    if (pronto || !window.lumeLoja || !chat || !area || !cfg || !cfg.negocio) return;
    D = window.lumeLoja.dados(); if (!D || !D.itens.length) return;
    if (D.n.ocultar.indexOf("catalogo") >= 0 || D.n.ocultar.indexOf("abertura") >= 0) return;
    var card = document.getElementById("neg-abertura"); if (!card) return;
    pronto = true;
    window.lumeVitrine = { abrir: function () { if (!folha) abrirFolha() }, total: function () { return total().n } };
    var st = el("style"); st.textContent = CSS + ".sug:has(+ .pv-pill.com-anexo){display:none!important}html.vit-on #chat .msg.usuario:has(>.anexos-linha){border:0!important;background:none!important;box-shadow:none!important;padding:0!important}html.vit-on #input-area .pv-pill.com-anexo{border-radius:26px!important;border-top:1px solid var(--border)!important}html.vit-on #input-area .pv-pill.com-anexo .pv-linha-botoes>.pv-espaco{display:block!important;flex:1!important}"; document.head.appendChild(st);
    document.documentElement.classList.add("vit-on");
    var banner = card.querySelector(".nm-promo") || card.querySelector(".neg-ab-banner");
    card.insertBefore(vitrine(), banner ? banner.nextSibling : card.firstChild);
    barra = el("div"); ver = bot("vit-ver", "Ver produtos", abrirFolha);
    area.insertBefore(barra, area.firstChild); area.insertBefore(ver, barra);
    var inp = document.getElementById("chat-input"); if (inp) inp.placeholder = "Pergunte à loja...";
    /* o link da loja usa o modo minimo, que esconde estes botoes */
    var botoes = function () {
      var v = document.getElementById("btn-voz-modo"), a = area.querySelector("[aria-label=Anexar]");
      if (v) v.style.removeProperty("display");
      if (a && D.n.whatsapp) a.style.setProperty("display", "flex", "important");
    };
    if (D.n.whatsapp) window.anexarFicheiro = anexar;
    botoes(); [400, 1500, 3500].forEach(function (t) { setTimeout(botoes, t) });
    new MutationObserver(pintarBarra).observe(chat, { childList: true }); pintarBarra();
  }
  document.addEventListener("lume-config", function () { setTimeout(iniciar, 0) });
  if (window.lumeConfig) setTimeout(iniciar, 0);
})();
