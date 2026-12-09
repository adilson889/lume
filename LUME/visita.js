/* Avisa o servidor (api/visita.js) de duas coisas, so no site oficial:
   - quando alguem entra, uma vez por sessao, tanto no link normal (index.html) como na app (mobile.html);
   - quando alguem clica em "Baixar" na janela "Lume para Android" (index.html).
   Nao envia mensagens, nomes nem conversas: so o evento, a pagina, a largura do ecra, a lingua e o tipo (navegador, PWA ou app). */
(function () {
  "use strict";
  function oficial() {
    try { return location.hostname === "chat-lume.vercel.app" && !navigator.webdriver; }
    catch (e) { return false; }
  }
  function enviar(evento) {
    var d = {
      e: evento,
      p: String(location.pathname || "/").slice(-20),
      app: /; wv\)/.test(navigator.userAgent || ""),
      t: (window.matchMedia && matchMedia("(display-mode: standalone)").matches) ? "pwa" : "web",
      w: Math.round(screen.width || 0),
      l: String(navigator.language || "").slice(0, 6)
    };
    var corpo = JSON.stringify(d);
    try { if (navigator.sendBeacon && navigator.sendBeacon("/api/visita", new Blob([corpo], { type: "application/json" }))) return; } catch (e) {}
    try { fetch("/api/visita", { method: "POST", headers: { "Content-Type": "application/json" }, body: corpo, keepalive: true }).catch(function () {}); } catch (e) {}
  }
  /* chamado pelo botao "Baixar" do index.html */
  window.lumeAvisarBaixar = function () { if (oficial()) enviar("baixar"); };
  /* index.html (link normal) e mobile.html (app): basta entrar, uma vez por sessao */
  if (!oficial()) return;
  try { if (sessionStorage.getItem("lume_visita")) return; sessionStorage.setItem("lume_visita", "1"); } catch (e) { return; }
  enviar("visita");
})();
