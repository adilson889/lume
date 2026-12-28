/* Voz na loja: a conversa fica visivel e a frase que esta a ser lida fica realcada. */
(function () {
  "use strict";
  var ov = document.getElementById("voz-overlay"), raiz = document.documentElement, pronto = false;
  if (!ov) return;
  var V = "html.neg-on #voz-overlay";
  var MIC = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='1.9' stroke-linecap='round'%3E%3Crect x='9' y='3' width='6' height='11' rx='3'/%3E%3Cpath d='M6 11a6 6 0 0 0 12 0M12 17v4'/%3E%3C/svg%3E\")";
  var CSS = V + "{top:auto!important;bottom:0;height:auto!important;background:linear-gradient(transparent,var(--bg) 26%)!important;padding:36px 0 calc(14px + env(safe-area-inset-bottom,0px));pointer-events:none}" +
    V + " #voz-centro{flex:none;display:flex;flex-direction:column;align-items:center;gap:10px;padding:0 20px;margin:0}" +
    V + " #voz-orb{pointer-events:auto;width:78px;height:78px;min-height:0;margin:0;order:2;border-radius:50%;background:var(--r) " + MIC + " center/34px no-repeat!important;border:0;box-shadow:0 0 0 8px color-mix(in srgb,var(--r) 18%,transparent);animation:none;cursor:pointer}" +
    V + " #voz-orb *," + V + " #voz-onda," + V + " #voz-pilula{display:none!important}" +
    V + " #voz-orb.ouvindo{animation:vozl 1.2s ease-in-out infinite}@keyframes vozl{50%{box-shadow:0 0 0 16px color-mix(in srgb,var(--r) 8%,transparent)}}" +
    V + " #voz-estado{order:1;font-size:13px;color:var(--muted);margin:0}" +
    V + " #voz-texto{order:0;font-size:15px;color:var(--text);max-height:66px;overflow:auto;margin:0}" + V + " #voz-texto:empty," + V + " #voz-orb.falando~#voz-texto{display:none}" +
    V + " #voz-botoes{pointer-events:auto;width:100%;max-width:480px;display:flex;justify-content:space-between;align-items:center;padding:16px 24px 0;box-sizing:border-box;margin:0}" +
    V + " #voz-botoes .vb{margin:0}" + V + " #voz-botoes span{display:none}" + V + " .vb:nth-child(1){order:1}" + V + " .vb:nth-child(3){order:2}" + V + " .vb:nth-child(2){order:3}" +
    V + " #voz-botoes button{width:56px;height:56px;border-radius:50%;border:1px solid var(--border);background:var(--bg2,#fff);color:var(--text);box-shadow:none;display:flex;align-items:center;justify-content:center;padding:0}" +
    V + " #voz-botoes button svg{width:24px;height:24px}" + V + " #voz-botoes #voz-fechar{background:var(--text);color:var(--bg);border:0}" + V + " #voz-botoes #voz-audio.mudo{opacity:.45}" +
    "html.neg-on.voz-on #chat{padding-bottom:280px!important}html.neg-on.voz-on #input-area{visibility:hidden}" +
    "::highlight(voz){background-color:#bbf7d0;color:#111}";
  function preparar() {
    if (pronto) return; pronto = true;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    var i = function (id, d) { document.getElementById(id).innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>' };
    i("voz-chat", "M12 5v14M5 12h14"); i("voz-fechar", "M6 6l12 12M18 6L6 18");
    document.getElementById("voz-chat").setAttribute("aria-label", "Anexar");
  }
  new MutationObserver(function () {
    var on = ov.classList.contains("show") && raiz.classList.contains("neg-on");
    if (on) { preparar(); document.getElementById("voz-chat").parentNode.style.visibility = window.anexarFicheiro && raiz.classList.contains("vit-on") ? "" : "hidden" }
    if (on !== raiz.classList.contains("voz-on")) {
      raiz.classList.toggle("voz-on", on);
      var c = document.getElementById("chat"); if (on && c) c.scrollTop = c.scrollHeight;
    }
    if (!on && window.CSS.highlights) window.CSS.highlights.delete("voz");
  }).observe(ov, { attributes: true, attributeFilter: ["class"] });
  /* na loja o botao da esquerda anexa em vez de voltar ao chat */
  document.addEventListener("click", function (e) {
    if (!raiz.classList.contains("voz-on") || !e.target.closest || !e.target.closest("#voz-chat")) return;
    e.stopPropagation(); if (window.anexarFicheiro) window.anexarFicheiro();
  }, true);
  window.addEventListener("lume-voz-frase", function (e) {
    var h = window.CSS && window.CSS.highlights, chat = document.getElementById("chat");
    if (!h || !window.Highlight) return;
    h.delete("voz");
    var alvo = String(e.detail || "").replace(/\s+/g, "");
    if (!alvo || !chat || !raiz.classList.contains("voz-on")) return;
    var msgs = chat.querySelectorAll(".msg.sistema");
    for (var m = msgs.length - 1; m >= 0 && m >= msgs.length - 3; m--) {
      var w = document.createTreeWalker(msgs[m], NodeFilter.SHOW_TEXT), no, txt = "", pos = [];
      while ((no = w.nextNode())) for (var k = 0; k < no.data.length; k++) if (!/\s/.test(no.data[k])) { txt += no.data[k]; pos.push([no, k]) }
      var ini = txt.indexOf(alvo); if (ini < 0) continue;
      var a = pos[ini], b = pos[ini + alvo.length - 1], r = document.createRange();
      r.setStart(a[0], a[1]); r.setEnd(b[0], b[1] + 1); h.set("voz", new window.Highlight(r));
      var q = r.getBoundingClientRect(), livre = window.innerHeight - 290;
      if (q.bottom > livre) chat.scrollTop += q.bottom - livre;
      return;
    }
  });
})();
