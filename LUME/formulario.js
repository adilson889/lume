/* Formulários do negócio preenchidos dentro da conversa (link ?form=ID ou sugestão). */
(function () {
  "use strict";
  var MAX_F = 1400000, MAX_T = 3500000, aberto = null, auto = false;
  function lista() {
    try {
      var l = JSON.parse((window.arquivosBot || {})["formularios.txt"] || "{}").formularios;
      return (l || []).filter(function (f) { return f && f.id && f.titulo && f.perguntas && f.perguntas.length && Date.parse(f.ate + "T23:59:59+01:00") > Date.now() });
    } catch (e) { return [] }
  }
  var CSS = ".msg .frm .ask-intro{border-left:0;padding-left:0}.msg .frm small{display:block;color:var(--muted);font-size:13px;margin:-8px 0 8px}" +
    ".msg .frm .frm-p .anexo-card{margin:10px 0 0}.msg .frm .frm-x{position:absolute;top:6px;right:6px;width:26px;height:26px;border:0;border-radius:50%;background:var(--bg);color:var(--text);font-size:17px;line-height:26px;padding:0}" +
    ".msg .frm textarea{width:100%;box-sizing:border-box;min-height:56px;resize:vertical;border:1px solid var(--border);border-radius:14px;background:var(--card);color:var(--text);font:inherit;font-size:16px;padding:12px 14px}" +
    ".msg .frm .frm-b{margin-top:10px;border:0;border-radius:20px;background:var(--r);color:var(--ron,var(--on));font:inherit;font-size:15px;font-weight:600;padding:11px 20px;cursor:pointer}" +
    ".msg .frm .frm-b:disabled{opacity:.5}.msg .frm .ask-opcao.sel{border-color:var(--r);box-shadow:0 0 0 1px var(--r)}.msg .frm .frm-e{color:#d1242f;font-size:14px;margin-top:8px}";
  function el(tag, cls, txt) { var x = document.createElement(tag); if (cls) x.className = cls; if (txt) x.textContent = txt; return x }
  function dizer(t) { return adicionarMensagem(t, "sistema", false) }
  function ler(file) {
    return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result) }; r.onerror = no; r.readAsDataURL(file) });
  }
  async function preparar(file) {
    if (file.type === "application/pdf") return ler(file);
    if (!/^image\//.test(file.type)) throw new Error("Envie uma foto ou um PDF.");
    var url = await ler(file), img = new Image();
    await new Promise(function (ok, no) { img.onload = ok; img.onerror = function () { no(new Error("Não foi possível abrir a foto.")) }; img.src = url });
    var k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .7);
  }
  function fechar(bloco) { bloco.querySelectorAll("button,input,textarea,.ask-opcao").forEach(function (x) { x.disabled = true; x.style.pointerEvents = "none" }) }
  function perguntar(est) {
    if (aberto !== est) return;
    var i = est.r.length, q = est.f.perguntas[i];
    if (!q) return terminar(est);
    var msg = dizer(q.p), bloco = el("div", "frm"), erro = el("div", "frm-e");
    bloco.appendChild(el("div", "ask-intro", q.p));
    bloco.appendChild(el("small", "", "Pergunta " + (i + 1) + " de " + est.f.perguntas.length + (q.t === "multipla" ? " · pode escolher várias" : "")));
    function responder(valor, eco) {
      if (aberto !== est || est.r.length !== i) return;
      fechar(bloco); est.r.push(valor); adicionarMensagem(eco, "usuario", false);
      setTimeout(function () { perguntar(est) }, 350);
    }
    function botao(t, fn) { var b = el("button", "frm-b", t); b.type = "button"; b.onclick = fn; bloco.appendChild(b); return b }
    if (q.t === "escolha" || q.t === "multipla") {
      var ops = el("div", "ask-opcoes"), sel = [];
      (q.o || []).forEach(function (o) {
        var x = el("div", "ask-opcao", o);
        x.onclick = function () {
          if (q.t === "escolha") { x.classList.add("sel"); return responder(o, o) }
          var k = sel.indexOf(o); if (k < 0) sel.push(o); else sel.splice(k, 1);
          x.classList.toggle("sel", k < 0); erro.textContent = "";
        };
        ops.appendChild(x);
      });
      bloco.appendChild(ops);
      if (q.t === "multipla") botao("Confirmar", function () {
        if (!sel.length) { erro.textContent = "Escolha pelo menos uma opção."; return }
        responder(sel.slice(), sel.join(", "));
      });
    } else if (q.t === "ficheiro") {
      var previa = el("div", "frm-p"), escolhido = null, b1, b2;
      bloco.appendChild(el("small", "", "Foto ou PDF (PDF até 1 MB)")).style.margin = "0";
      bloco.appendChild(previa);
      var limparF = function () { escolhido = null; previa.textContent = ""; b1.style.display = ""; b2.style.display = "none" };
      var receber = async function (files) {
        var file = files[0]; erro.textContent = "";
        try {
          var d = await preparar(file), usado = est.r.reduce(function (s, v) { return s + (v && v.dados ? v.dados.length : 0) }, 0);
          if (d.length > MAX_F || usado + d.length > MAX_T) throw new Error("O ficheiro é demasiado grande.");
          var min = null;
          if (/^data:image/.test(d)) min = await new Promise(function (ok) { window.lumeMiniatura(d, ok) });
          limparF(); escolhido = { nome: file.name, dados: d, miniatura: min };
          var card = el("div", "anexo-card"), x = el("button", "frm-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Remover"); x.onclick = limparF;
          if (min) { var im = el("img"); im.src = min; card.appendChild(im) } else card.appendChild(el("span", "nome", file.name));
          card.appendChild(x); previa.appendChild(card); b1.style.display = "none"; b2.style.display = ""; rolarParaFim();
        } catch (e) { erro.textContent = e.message || "Não foi possível ler o ficheiro." }
      };
      b1 = botao("Escolher ficheiro", function () { window.lumeMenuAnexo(b1, receber) });
      b2 = botao("Enviar", function () {
        if (!escolhido || aberto !== est || est.r.length !== i) return;
        previa.textContent = ""; b2.style.display = "none"; fechar(bloco);
        est.r.push({ nome: escolhido.nome, dados: escolhido.dados });
        window.adicionarMensagemAnexo("", { nome: escolhido.nome, tipo: "loja", miniatura: escolhido.miniatura });
        setTimeout(function () { perguntar(est) }, 350);
      });
      b2.style.display = "none";
    } else {
      var t = el("textarea"); t.maxLength = 1000; t.placeholder = "Escreva a sua resposta"; bloco.appendChild(t);
      botao("Enviar", function () {
        var v = t.value.trim(); if (!v) { erro.textContent = "Escreva a resposta."; return }
        responder(v, v);
      });
    }
    bloco.appendChild(erro);
    msg.textContent = ""; msg.appendChild(bloco); rolarParaFim();
  }
  function terminar(est) {
    var msg = dizer("Pronto. Quer enviar as respostas?"), bloco = el("div", "frm"), erro = el("div", "frm-e");
    bloco.appendChild(el("div", "ask-intro", "Pronto. Quer enviar as respostas?"));
    var b = el("button", "frm-b", "Enviar respostas"); b.type = "button"; bloco.appendChild(b); bloco.appendChild(erro);
    b.onclick = async function () {
      b.disabled = true; b.textContent = "A enviar..."; erro.textContent = "";
      try {
        var api = typeof URL_API_BOTQL !== "undefined" ? URL_API_BOTQL : "https://sire-kixikila-api.vercel.app";
        var r = await fetch(api + "/api/botql/" + encodeURIComponent(ID_BOT) + "/formulario/" + encodeURIComponent(est.f.id), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ respostas: est.r }) });
        var d = await r.json().catch(function () { return {} });
        if (!r.ok || !d.sucesso) throw new Error(d.erro || "Não foi possível enviar.");
        fechar(bloco); b.textContent = "Enviado"; aberto = null; dizer("Respostas enviadas. Obrigado.");
      } catch (e) { b.disabled = false; b.textContent = "Tentar de novo"; erro.textContent = e instanceof TypeError ? "Sem ligação. Tente de novo." : e.message }
    };
    msg.textContent = ""; msg.appendChild(bloco); rolarParaFim();
  }
  function abrir(id) {
    var f = lista().filter(function (x) { return x.id === id })[0];
    if (!f) { dizer("Este formulário já não está disponível."); return }
    aberto = { f: f, r: [] };
    adicionarMensagem("Preencher: " + f.titulo, "usuario", false);
    perguntar(aberto);
  }
  window.lumeFormularios = { lista: lista, abrir: abrir };
  var st = el("style", "", CSS); document.head.appendChild(st);
  var id = null; try { id = new URLSearchParams(location.search).get("form") } catch (e) {}
  if (!id || typeof ID_BOT === "undefined" || !ID_BOT) return;
  var voltas = 0, t = setInterval(function () {
    if (window.arquivosBot && !auto) { auto = true; clearInterval(t); setTimeout(function () { abrir(id) }, 1500) }
    else if (++voltas > 60) clearInterval(t);
  }, 500);
})();
