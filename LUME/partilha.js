/* Partilhar conversa: o link leva a conversa dentro dele (#conversa=...), sem servidor.
   Quem abre o link recebe a conversa como uma conversa nova. Texto simples, comprimido. */
(function () {
  "use strict";
  var MAX = 7000; /* tamanho maximo do codigo no link */
  function b64(bytes) {
    var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function deB64(t) {
    t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "=";
    var s = atob(t), b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  async function pipe(bytes, F) {
    var s = new Blob([bytes]).stream().pipeThrough(new F("deflate-raw"));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function codificar(obj) {
    var u8 = new TextEncoder().encode(JSON.stringify(obj));
    if (window.CompressionStream) return "z" + b64(await pipe(u8, CompressionStream));
    return "r" + b64(u8);
  }
  async function descodificar(t) {
    var b = deB64(t.slice(1));
    if (t[0] === "z") b = await pipe(b, DecompressionStream);
    return JSON.parse(new TextDecoder().decode(b));
  }
  function toast(m) { try { mostrarToast(m) } catch (e) {} }

  window.lumeLinkConversa = async function () {
    var c = lerConversas().find(function (x) { return x.id === conversaAtualId });
    var ms = c ? c.mensagens.filter(function (m) {
      return (m.tipo === "usuario" || m.tipo === "bot") && m.texto;
    }).map(function (m) { return { t: m.tipo === "usuario" ? "u" : "b", x: String(m.texto).slice(0, 8000) } }) : [];
    if (!ms.length) return null;
    var cod = await codificar({ v: 1, n: c.titulo || "Conversa", m: ms }), cortou = 0;
    while (cod.length > MAX && ms.length > 1) { ms.shift(); cortou++; cod = await codificar({ v: 1, n: c.titulo || "Conversa", m: ms }) }
    var base = location.href.split("#")[0].split("?")[0];
    return { url: base + "#conversa=" + cod, cortou: cortou };
  };

  window.partilharConversa = async function () {
    var r = null;
    try { r = await window.lumeLinkConversa() } catch (e) {}
    if (!r) { toast("Ainda não há conversa para partilhar"); return }
    if (r.cortou) toast("Conversa longa: o link leva só as últimas mensagens");
    var txt = "Conversa no Lume\n" + r.url;
    if (navigator.share) { try { await navigator.share({ title: "Conversa no Lume", text: txt }) } catch (e) {} return }
    try { await navigator.clipboard.writeText(txt); toast("Link copiado — cola para partilhar") }
    catch (e) { try { prompt("Copia o link da conversa:", r.url) } catch (_) {} }
  };

  async function abrirDoLink() {
    var m = /^#conversa=([zr][A-Za-z0-9_-]+)$/.exec(location.hash || "");
    if (!m) return;
    try {
      var d = await descodificar(m[1]);
      if (!d || !Array.isArray(d.m) || !d.m.length) throw 0;
      var id = "p" + m[1].length + m[1].slice(-8), lista = lerConversas();
      if (!lista.some(function (x) { return x.id === id })) {
        lista.unshift({ id: id, titulo: String(d.n || "Conversa partilhada").slice(0, 40), criada: new Date().toISOString(),
          mensagens: d.m.slice(0, 200).map(function (x) {
            var tx = String(x.x || "").slice(0, 8000), o = { tipo: x.t === "u" ? "usuario" : "bot", texto: tx, md: x.t !== "u" };
            if (x.t !== "u" && window.marked && window.DOMPurify) { try { o.html = DOMPurify.sanitize(marked.parse(tx)) } catch (e) {} }
            return o;
          }) });
        escreverConversas(lista);
      }
      abrirConversa(id);
      if (typeof renderizarListaConversas === "function") renderizarListaConversas();
      toast("Conversa partilhada aberta");
    } catch (e) { toast("Este link de conversa não é válido") }
    try { history.replaceState(null, "", location.href.split("#")[0]) } catch (e) {}
  }
  window.addEventListener("load", function () { setTimeout(abrirDoLink, 1500) });
  window.addEventListener("hashchange", abrirDoLink);
})();
