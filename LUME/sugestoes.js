/* Perguntas sugeridas ao abrir o chat da loja; mudam a cada visita e somem depois da primeira mensagem. */
(function () {
  "use strict";
  var feito = false;
  function escolher(n) {
    var vis = function (id) { return (n.ocultar || []).indexOf(id) < 0 };
    var vez = 0;
    try { var k = "bab_sug_" + (typeof ID_BOT !== "undefined" ? ID_BOT : ""); vez = +localStorage.getItem(k) || 0; localStorage.setItem(k, vez + 1) } catch (e) {}
    var roda = function (l) { return l.map(function (x, i) { return l[(i + vez) % l.length] }) };
    var dono = (Array.isArray(n.faq) ? n.faq : []).map(function (f) { return f && typeof f.p === "string" ? f.p.trim().slice(0, 120) : "" }).filter(Boolean);
    var loja = [];
    if (vis("sobre") && (n.horario || n.horarioTexto)) loja.push("Qual é o horário?");
    if (vis("catalogo")) loja.push("Ver catálogo");
    if (vis("entrega") && n.entrega) loja.push("Fazem entrega?");
    if (vis("pagamento") && n.pagamentos && n.pagamentos.length) loja.push("Como posso pagar?");
    if (vis("promocao") && n.promocao) loja.push("Há promoção?");
    var l = roda(dono).slice(0, 2);
    return l.concat(roda(loja)).concat(roda(dono).slice(2)).filter(function (x, i, t) { return t.indexOf(x) === i }).slice(0, 3);
  }
  var CSS = ".sug{margin:0 auto;box-sizing:border-box;border:1px solid var(--border);border-bottom:0;border-radius:24px 24px 0 0;background:var(--bg2,#fff)}" +
    ".sug button{display:flex;align-items:center;justify-content:space-between;gap:10px;width:calc(100% - 32px);min-height:46px;margin:0 16px;padding:8px 0;border:0;border-bottom:1px solid var(--border);background:transparent;color:var(--text);font:inherit;font-size:15px;text-align:left;cursor:pointer}" +
    ".sug svg{width:20px;height:20px;flex:none;color:var(--rt,var(--r))}" +
    "html.neg-on.sug-on #input-area .pv-pill.pv-pill{border-radius:0 0 26px 26px!important;border-top:0!important;margin-top:0!important}";
  var ENVIAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l17 8-17 8 3-8zM7 12h8"/></svg>';
  function iniciar() {
    var cfg = window.lumeConfig, chat = document.getElementById("chat"), area = document.getElementById("input-area"), inp = document.getElementById("chat-input");
    if (feito || !cfg || !cfg.negocio || cfg.negocio.ativo === false || !chat || !area || !inp || !window.lumeNegocio) return;
    var pill = area.querySelector(".pv-pill"); if (!pill) return;
    var forms = window.lumeFormularios ? window.lumeFormularios.lista().slice(0, 3) : [];
    var l = forms.map(function (x) { return "Preencher: " + x.titulo }).concat(escolher(cfg.negocio)).slice(0, 3); if (!l.length) return;
    feito = true;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    var cx = document.createElement("div"); cx.className = "sug";
    l.forEach(function (p) {
      var b = document.createElement("button"); b.type = "button"; b.innerHTML = "<span></span>" + ENVIAR; b.firstChild.textContent = p;
      var i = l.indexOf(p);
      b.onclick = function () { if (forms[i]) window.lumeFormularios.abrir(forms[i].id); else window.lumeNegocio.enviar(p) }; cx.appendChild(b);
    });
    pill.parentNode.insertBefore(cx, pill);
    var pintar = function () {
      var on = !chat.querySelector(".msg.usuario") && !inp.value;
      cx.style.display = on ? "" : "none";
      document.documentElement.classList.toggle("sug-on", on);
      if (on && pill.offsetWidth) { cx.style.width = pill.offsetWidth + "px" }
      chat.style.paddingBottom = on ? area.offsetHeight + 16 + "px" : "";
    };
    new MutationObserver(pintar).observe(chat, { childList: true });
    inp.addEventListener("input", pintar); window.addEventListener("resize", pintar);
    pintar(); [500, 1600, 3600].forEach(function (t) { setTimeout(pintar, t) });
  }
  var tentar = function () { [0, 300, 1200, 3000].forEach(function (t) { setTimeout(iniciar, t) }) };
  document.addEventListener("lume-config", tentar);
  if (window.lumeConfig) tentar();
})();
