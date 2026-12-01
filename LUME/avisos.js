/* Aviso de resposta (so na app Android): quando o Lume responde com a app em segundo plano,
   pede a notificacao nativa. Liga-se em Definicoes > Respostas > "Avisar quando o Lume responder". */
(function () {
  "use strict";
  var N = window.LumeNativo;
  if (!N || typeof N.notificar !== "function") return;
  function ligado() {
    try { return JSON.parse(localStorage.getItem("lume_defs") || "{}").avisar !== false } catch (e) { return true }
  }
  function pedido() {
    try { if (localStorage.getItem("lume_avisos_pedido")) return; localStorage.setItem("lume_avisos_pedido", "1") } catch (e) {}
    try { if (N.pedirNotificacoes) N.pedirNotificacoes() } catch (e) {}
  }
  /* espera o texto estabilizar (a resposta pode ser escrita aos poucos) e avisa se a app continua em segundo plano */
  function avisar(no) {
    var antes = "", rep = 0, t0 = Date.now();
    (function ver() {
      var t = (no.textContent || "").replace(/\s+/g, " ").trim();
      if (t && t === antes) rep++; else rep = 0;
      antes = t;
      if (rep >= 2 || Date.now() - t0 > 20000) {
        if (t && document.hidden && ligado()) { try { N.notificar("Lume respondeu", t.slice(0, 160)) } catch (e) {} }
        return;
      }
      setTimeout(ver, 600);
    })();
  }
  function ligar() {
    var chat = document.getElementById("chat");
    if (!chat) return setTimeout(ligar, 500);
    new MutationObserver(function (lista) {
      lista.forEach(function (r) {
        r.addedNodes.forEach(function (n) {
          if (!n.classList || !n.classList.contains("msg") || n.classList.contains("digitando")) return;
          if (n.classList.contains("usuario")) { if (ligado()) pedido(); return }
          if (document.hidden && ligado()) avisar(n);
        });
      });
    }).observe(chat, { childList: true });
  }
  ligar();
})();
