/* Lume - capacidades da loja (so em modo bot com bloco "negocio"):
   tabela de precos, mais barato/mais caro, ate X Kz, preco de um produto e pedido com total (+ WhatsApp).
   Le o catalogo via window.lumeNegocio. Desligar: "negocio": {"loja": false}. Devolve texto markdown ou null. */
(function () {
  "use strict";
  function norm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim() }
  function numero(p) {
    var m = /\d[\d.\s]*(?:,\d+)?/.exec(String(p || "")); if (!m) return null;
    var t = m[0].replace(/\s/g, ""); t = /,\d+$/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t.replace(/\./g, "");
    var v = parseFloat(t); return isFinite(v) ? v : null;
  }
  function kz(v) {
    var r = Math.round(v * 100) / 100, p = String(Math.abs(r).toFixed(r % 1 ? 2 : 0)).split("."), i = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return i + (p[1] ? "," + p[1] : "") + " Kz";
  }
  function dados() {
    var N = window.lumeNegocio, cfg = window.lumeConfig, b = cfg && cfg.negocio;
    if (!N || !b || typeof b !== "object" || b.ativo === false || b.loja === false) return null;
    var n = N.ler(b), ar = window.arquivosBot || {}, k = Object.keys(ar).filter(function (x) { return x.split("/").pop() === n.catalogo })[0];
    var cats = N.lerCatalogo(k ? ar[k] : "", ar), itens = [];
    cats.forEach(function (c) { c.itens.forEach(function (it) { itens.push({ esg: (b.esgotados || []).indexOf(it.nome) >= 0, nome: it.nome, cat: c.nome, preco: it.preco || "", antigo: it.antigo || "", v: numero(it.preco), n: norm(it.nome), desc: it.desc || "", ref: it }) }) });
    var kp = Object.keys(ar).filter(function (x) { return x.split("/").pop() === (b.pagamentosArquivo || "pagamentos.txt") })[0], pag = [];
    if (kp) N.lerCatalogo(ar[kp], ar).forEach(function (c) { c.itens.forEach(function (it) { pag.push({ nome: it.nome, desc: it.desc || "", n: norm(it.nome) }) }) });
    return itens.length || pag.length ? { n: n, cats: cats, itens: itens, pag: pag } : null;
  }
  function tabela(itens, titulo) {
    var l = [];
    if (titulo) l.push("**" + titulo + "**", "");
    l.push("| Produto | Preço |", "|---|---:|");
    itens.forEach(function (it) { l.push("| " + it.nome.replace(/\|/g, "/") + " | " + (it.esg ? "Esgotado" : ((it.antigo && it.preco ? "~~" + it.antigo + "~~ " : "") + (it.preco || "Sob consulta"))) + " |") });
    return l.join("\n");
  }
  function achar(D, q) {
    var qn = norm(q), melhor = null, pt = 0;
    D.itens.forEach(function (it) {
      var ps = it.n.split(" ").filter(function (w) { return w.length > 2 }), pts = 0;
      if (new RegExp("(^|[^a-z0-9])" + it.n.replace(/[^a-z0-9 ]/g, ".") + "(s|es)?($|[^a-z0-9])").test(qn)) pts = 100 + it.n.length;
      else if (ps.length && ps.every(function (w) { return new RegExp("\\b" + w.replace(/s$/, "") + "s?\\b").test(qn) })) pts = 50 + it.n.length;
      if (pts > pt) { pt = pts; melhor = it }
    });
    return melhor;
  }
  function pedido(D, q) {
    var qn = norm(q), linhas = [];
    D.itens.forEach(function (it) {
      var base = it.n.replace(/[^a-z0-9 ]/g, " ").trim(); if (!base) return;
      var stem = base.split(" ").map(function (w) { return w.length > 3 ? w.replace(/s$/, "") + "s?" : w }).join(" ");
      var m = new RegExp("(?:^|[^\\d.,])(\\d{1,3})\\s*(?:x|un\\.?|unidades?)?\\s*(?:de\\s+)?" + stem + "\\b").exec(qn);
      var mx = m ? null : new RegExp("\\b" + stem + "\\s*x\\s*(\\d{1,3})\\b").exec(qn);
      if (m) linhas.push({ it: it, q: +m[1] });
      else if (mx) linhas.push({ it: it, q: +mx[1] });
      else if (new RegExp("\\b" + stem + "\\b").test(qn)) linhas.push({ it: it, q: 1 });
    });
    return linhas.filter(function (l) { return l.q > 0 && l.q < 1000 });
  }

  /* cartoes clicaveis (os mesmos do menu lateral) por baixo da resposta do bot */
  function anexar(lista, D) {
    var chat = document.getElementById("chat"), N = window.lumeNegocio; if (!chat || !N || !N.cartao || !lista.length) return;
    var obs = new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
        var nd = ms[i].addedNodes[j];
        if (nd.nodeType === 1 && nd.classList && nd.classList.contains("msg") && !nd.classList.contains("user")) {
          obs.disconnect();
          var g = document.createElement("div"); g.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-top:10px;max-width:420px";
          lista.slice(0, 6).forEach(function (it) { g.appendChild(N.cartao(it.ref, it.cat, D.n)) });
          nd.appendChild(g); return;
        }
      }
    });
    obs.observe(chat, { childList: true }); setTimeout(function () { obs.disconnect() }, 10000);
  }
  /* frases de venda: so com dados do dono (nome, descricao, categoria, preco, entrega, pagamento, promocao, trocas). Nada inventado. */
  function esc1(a) { return a[Math.floor(Math.random() * a.length)] }
  function frase(s) { s = String(s || "").trim(); return s && !/[.!?]$/.test(s) ? s + "." : s }
  function persuadir(D, it) {
    var n = D.n, p = [];
    p.push(esc1(["Boa escolha!", "Ótima escolha!", "Temos mesmo o que procuras.", "Sim, temos."]) + " " + "**" + it.nome + "**" + (it.cat ? " (" + it.cat + ")" : "") + " está disponível.");
    if (it.desc) p.push(frase(it.desc));
    if (it.preco) p.push(esc1(["Fica por", "O preço é", "Custa apenas"]) + " **" + it.preco + "**" + (it.antigo ? " (antes ~~" + it.antigo + "~~)" : "") + ".");
    var ex = [];
    if (n.promocao) ex.push("Promoção: " + frase(n.promocao));
    if (n.entrega) ex.push("Entrega: " + frase(n.entrega));
    if (n.pagamentos && n.pagamentos.length) ex.push("Pagas por " + n.pagamentos.join(", ") + ".");
    if (n.trocas) ex.push("Trocas: " + frase(n.trocas));
    if (ex.length) p.push(ex.slice(0, 2).join(" "));
    p.push(esc1(["Queres levar? Diz a quantidade, por exemplo: «quero 2 de " + it.nome + "»", "Para pedir, escreve por exemplo «quero 1 de " + it.nome + "»"]) + ".");
    return p.join("\n\n");
  }
  function stem(w) { return w.length > 4 ? w.replace(/(es|s)$/, "") : w }
  function palavras(t) { return norm(t).replace(/[^a-z0-9 ]/g, " ").split(" ").filter(function (w) { return w.length > 2 && ["para", "com", "uma", "uns", "umas", "algo", "tens", "tem", "que", "dos", "das", "por", "mais", "ver", "mostra", "quero", "preciso", "procuro", "gostava", "voce", "voces"].indexOf(w) < 0 }) }
  function porCategoria(D, qn) {
    var q = qn.replace(/[^a-z0-9 ]/g, " "), achada = null;
    D.cats.forEach(function (c) { var cn = norm(c.nome).replace(/[^a-z0-9 ]/g, " ").trim(); if (cn && new RegExp("\\b" + stem(cn) + "(es|s)?\\b").test(q) && (!achada || cn.length > achada.l)) achada = { c: c, l: cn.length } });
    return achada && achada.c;
  }
  function tabelaDetalhe(its) {
    var l = ["| Produto | Categoria | Preço |", "|---|---|---:|"];
    its.forEach(function (it) { l.push("| " + it.nome.replace(/\|/g, "/") + " | " + (it.cat || "-") + " | " + (it.antigo && it.preco ? "~~" + it.antigo + "~~ " : "") + (it.preco || "Sob consulta") + " |") });
    return l.join("\n");
  }
  function vista(D, it) {
    return persuadir(D, it) + "\n\n| Produto | Preço |\n|---|---:|\n| " + it.nome.replace(/\|/g, "/") + " | " + (it.antigo && it.preco ? "~~" + it.antigo + "~~ " : "") + (it.preco || "Sob consulta") + " |";
  }

  /* formas de pagamento: cartoes clicaveis; ao tocar, o bot responde com os dados e lembra o comprovativo */
  function anexarPag(D) {
    var chat = document.getElementById("chat"), N = window.lumeNegocio; if (!chat || !N || !N.enviar) return;
    var obs = new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
        var nd = ms[i].addedNodes[j];
        if (nd.nodeType === 1 && nd.classList && nd.classList.contains("msg") && !nd.classList.contains("user")) {
          obs.disconnect();
          var g = document.createElement("div"); g.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px;max-width:440px";
          D.pag.slice(0, 8).forEach(function (p) {
            var b = document.createElement("button"); b.type = "button"; b.className = "neg-it"; b.style.cssText = "text-align:left;cursor:pointer";
            var t = document.createElement("div"), bn = document.createElement("b"); bn.textContent = p.nome; t.appendChild(bn);
            var sp = document.createElement("span"); sp.textContent = "Ver dados"; t.appendChild(sp); b.appendChild(t);
            b.onclick = function () { N.enviar("Quero pagar por " + p.nome) }; g.appendChild(b);
          });
          nd.appendChild(g); return;
        }
      }
    });
    obs.observe(chat, { childList: true }); setTimeout(function () { obs.disconnect() }, 10000);
  }
  function respostaPagamento(D, p) {
    var o = ["**Pagamento por " + p.nome + "**", ""];
    var dl = String(p.desc || "").split(/\n/).map(function (x) { return x.trim() }).filter(Boolean), dm = [];
    dl.forEach(function (x, i) { if (/^\d+[.)]?$/.test(x)) { if (/^\d+[.)]$/.test(x) && dl[i + 1]) dl[i + 1] = x + " " + dl[i + 1]; return } dm.push(x) });
    if (dm.length) o.push(dm.length > 1 ? dm.join("\n") : frase(dm[0]), "");
    o.push("Após efetuar o pagamento, solicitamos que envie o **comprovativo** para confirmarmos o seu pedido. O comprovativo é importante: é com ele que validamos o pagamento e garantimos a segurança de ambas as partes.");
    if (D.n.whatsapp) o.push("", "[Enviar comprovativo no WhatsApp](https://wa.me/" + D.n.whatsapp + "?text=" + encodeURIComponent("Olá! Segue o comprovativo de pagamento (" + p.nome + ").") + ")");
    return o.join("\n");
  }

  /* ---------- fatura proforma (SVG -> PNG) ---------- */
  function xml(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c] }) }
  function cortar(t, n) { t = String(t || ""); return t.length > n ? t.slice(0, n - 1) + "…" : t }
  function numFatura() { var d = new Date(); return "FP-" + String(d.getFullYear()).slice(2) + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2) + "-" + String(Math.floor(1000 + Math.random() * 9000)) }
  function ctr(c) { var m = /^#([0-9a-f]{6})$/i.exec(c || ""); if (!m) return "#fff"; var n = parseInt(m[1], 16), l = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); return l > 150 ? "#111" : "#fff" }
  function svgFatura(P, cli, N) {
    var cor = (window.lumeConfig && /^#[0-9a-f]{6}$/i.test(window.lumeConfig.cor || "") ? window.lumeConfig.cor : "#8B0000"), W = 400, c = W / 2, s = [], b = [], y = 22;
    var T = function (x, yy, t, tam, peso, fill, anc) { b.push('<text x="' + x + '" y="' + yy + '" font-size="' + tam + '"' + (peso ? ' font-weight="700"' : "") + ' fill="' + fill + '"' + (anc ? ' text-anchor="' + anc + '"' : "") + ">" + xml(t) + "</text>") };
    var tr = function () { b.push('<line x1="24" y1="' + y + '" x2="' + (W - 24) + '" y2="' + y + '" stroke="#ccc" stroke-dasharray="4 4"/>'); y += 24 };
    /* dono, em cima */
    if (N.logo) { b.push('<image href="' + xml(N.logo) + '" x="' + (c - 32) + '" y="' + y + '" width="64" height="64" preserveAspectRatio="xMidYMid meet"/>'); y += 84 } else y += 8;
    T(c, y, cortar(N.nome, 28), 20, 1, "#111", "middle"); y += 22;
    [N.nif ? "NIF: " + N.nif : "", N.morada, N.whatsapp ? "WhatsApp: +" + N.whatsapp : N.telefone ? "Tel.: +" + N.telefone : ""].filter(Boolean).forEach(function (t) { T(c, y, cortar(t, 46), 12, 0, "#555", "middle"); y += 17 });
    y += 10; tr();
    T(c, y, P.qr ? "FICHA DE PEDIDO" : "FATURA PROFORMA", 16, 1, "#111", "middle"); y += 20;
    T(c, y, "N.º " + P.num, 12, 0, "#555", "middle"); y += 17; T(c, y, P.data, 12, 0, "#555", "middle"); y += 14; tr();
    /* tabela */
    T(24, y, "PRODUTO", 11, 1, "#555"); T(W - 120, y, "QTD.", 11, 1, "#555", "end"); T(W - 24, y, "PREÇO", 11, 1, "#555", "end"); y += 10;
    b.push('<line x1="24" y1="' + y + '" x2="' + (W - 24) + '" y2="' + y + '" stroke="#ccc"/>');
    P.linhas.forEach(function (l) {
      y += 24; T(24, y, cortar(l.nome, 22), 14, 0, "#111"); T(W - 120, y, String(l.qtd), 14, 0, "#111", "end"); T(W - 24, y, l.v == null ? "Sob consulta" : kz(l.v * l.qtd), 14, 1, "#111", "end"); y += 10;
      b.push('<line x1="24" y1="' + y + '" x2="' + (W - 24) + '" y2="' + y + '" stroke="#eee"/>');
    });
    y += 26;
    if (P.desc) { T(24, y, "Desconto (" + P.pct + "%)", 13, 0, "#555"); T(W - 24, y, "-" + kz(P.desc), 13, 0, "#555", "end"); y += 26 }
    T(24, y, "TOTAL", 17, 1, "#111"); T(W - 24, y, kz(P.total), 19, 1, "#111", "end"); y += 22; tr();
    /* cliente e outras informacoes, em baixo */
    T(24, y, "CLIENTE", 11, 1, "#555"); y += 20;
    [["Nome", cli.nome], ["Telefone", cli.tel], ["Localização", cli.loc]].filter(function (r) { return r[1] }).forEach(function (r) { b.push('<text x="24" y="' + y + '" font-size="13" fill="#111"><tspan fill="#777">' + r[0] + ": </tspan>" + xml(cortar(r[1], 34)) + "</text>"); y += 20 });
    y += 4; tr();
    if (P.qr) {
      var q = P.qr, m = q.getModuleCount(), k = Math.floor(200 / m), x0 = c - m * k / 2, d = "";
      for (var i = 0; i < m; i++) for (var j = 0; j < m; j++) if (q.isDark(i, j)) d += "M" + (x0 + j * k) + " " + (y + i * k) + "h" + k + "v" + k + "h-" + k + "z";
      b.push('<path d="' + d + '" fill="#000"/>'); y += m * k + 24;
      T(c, y, P.num, 22, 1, "#111", "middle"); y += 18;
      T(c, y, "Mostre no balcão, pague e levante.", 12, 0, "#555", "middle"); y += 16;
      T(c, y, "Válida até " + P.ate, 12, 0, "#555", "middle"); y += 14; tr();
    }
    T(c, y + 4, "OBRIGADO. VOLTE SEMPRE.", 14, 1, "#111", "middle"); y += 24;
    T(c, y, "Documento de pedido sem valor fiscal.", 10, 0, "#888", "middle"); y += 14; T(c, y, "Guarde-o como comprovativo.", 10, 0, "#888", "middle"); y += 22;
    s.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + y + '" viewBox="0 0 ' + W + " " + y + '" font-family="Arial, Helvetica, sans-serif"><rect width="100%" height="100%" fill="#fff"/><rect width="' + W + '" height="6" fill="' + cor + '"/>');
    return s.join("") + b.join("") + "</svg>";
  }
  function svgParaPng(svg) {
    return new Promise(function (ok, falha) {
      var im = new Image(), u = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
      im.onload = function () { var c = document.createElement("canvas"), k = 2; c.width = im.width * k; c.height = im.height * k; var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function (b) { b ? ok(b) : falha(new Error("png")) }, "image/png") };
      im.onerror = function () { URL.revokeObjectURL(u); falha(new Error("svg")) }; im.src = u;
    });
  }
  function modalFatura(D) {
    var P = window._lojaPedido; if (!P) return;
    var cob = document.createElement("div"); cob.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.12);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:12px";
    var cx = document.createElement("div"); cx.style.cssText = "background:#fff;color:#111;border:1px solid #ccc;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.10);max-width:440px;width:100%;max-height:92vh;overflow:auto;padding:16px;font-family:'Segoe UI',Roboto,Arial,sans-serif;font-size:15px";
    var fechar = function () { cob.remove() }; cob.onclick = function (e) { if (e.target === cob) fechar() };
    var I = function (id, lab, ph, tp) { return '<label style="display:block;font-size:13px;color:#666;margin:10px 0 4px">' + lab + '</label><input id="' + id + '" type="' + (tp || "text") + '" placeholder="' + ph + '" style="width:100%;padding:11px;font-size:16px;border:1px solid #ccc;border-radius:12px;box-sizing:border-box">' };
    cx.innerHTML = '<b style="font-size:17px">Gerar a sua fatura</b><p style="color:#666;font-size:13px;margin:6px 0 0">Preencha os seus dados para emitirmos a fatura proforma do pedido.</p>' + I("fx-n", "Nome", "O seu nome") + I("fx-t", "Telefone", "ex.: 923 000 000", "tel") + I("fx-l", "Localização / morada de entrega", "ex.: Bairro Azul, Moçâmedes") +
      '<p id="fx-m" style="color:#c0392b;font-size:13px;margin:8px 0 0"></p><button id="fx-g" style="width:100%;margin-top:12px;padding:13px;border:0;border-radius:12px;background:' + (window.lumeConfig && window.lumeConfig.cor || "#8B0000") + ';color:' + ctr(window.lumeConfig && window.lumeConfig.cor) + ';font-size:15px;font-weight:600;text-transform:uppercase;letter-spacing:.3px;cursor:pointer">Gerar fatura</button><button id="fx-c" style="width:100%;margin-top:8px;padding:11px;border:1px solid #ccc;border-radius:12px;background:#fff;font-size:14px;cursor:pointer">Cancelar</button>';
    cob.appendChild(cx); document.body.appendChild(cob);
    try {
      var sv = JSON.parse(localStorage.getItem("lume_cliente") || "null") || {}, nl = localStorage.getItem("lume_nome") || "";
      if (sv.n || nl) cx.querySelector("#fx-n").value = sv.n || nl;
      if (sv.t) cx.querySelector("#fx-t").value = sv.t; if (sv.l) cx.querySelector("#fx-l").value = sv.l;
      if (sv.n && sv.t) {
        var lk = document.createElement("button"); lk.type = "button"; lk.textContent = "Não sou eu: limpar dados guardados";
        lk.style.cssText = "display:block;margin:8px 0 0;padding:0;border:0;background:none;color:#666;font-size:12px;text-decoration:underline;cursor:pointer";
        lk.onclick = function () { try { localStorage.removeItem("lume_cliente") } catch (e) {} ["#fx-n", "#fx-t", "#fx-l"].forEach(function (s) { cx.querySelector(s).value = "" }); lk.remove() };
        cx.querySelector("#fx-m").parentNode.insertBefore(lk, cx.querySelector("#fx-m"));
      }
    } catch (e) {}
    cx.querySelector("#fx-c").onclick = fechar;
    cx.querySelector("#fx-g").onclick = async function () {
      var nome = cx.querySelector("#fx-n").value.trim(), tel = cx.querySelector("#fx-t").value.replace(/[^\d+ ]/g, "").trim(), loc = cx.querySelector("#fx-l").value.trim(), ms = cx.querySelector("#fx-m");
      if (nome.length < 2) { ms.textContent = "Escreva o seu nome."; return } if (tel.replace(/\D/g, "").length < 9) { ms.textContent = "Escreva um telefone válido."; return } if (loc.length < 3) { ms.textContent = "Escreva a sua localização."; return }
      ms.textContent = "A gerar a fatura..."; try { localStorage.setItem("lume_cliente", JSON.stringify({ n: nome, t: tel, l: loc })); localStorage.setItem("lume_ult_" + (typeof ID_BOT !== "undefined" ? ID_BOT : ""), JSON.stringify(P.linhas.map(function (l) { return { nome: l.nome, qtd: l.qtd } }))) } catch (e) {} var Q = Object.assign({}, P, { num: numFatura(), data: new Date().toLocaleDateString("pt-PT") + " " + new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }) });
      var svg = svgFatura(Q, { nome: nome, tel: tel, loc: loc }, D.n), blob;
      try { blob = await svgParaPng(svg) } catch (e) { ms.textContent = "Não foi possível gerar a fatura neste navegador."; return }
      var url = URL.createObjectURL(blob), fn = "Fatura-" + Q.num + ".png";
      var msg = "Olá! Quero fazer este pedido:\n" + Q.linhas.map(function (l) { return "- " + l.qtd + " x " + l.nome }).join("\n") + "\nTotal: " + kz(Q.total) + "\nFatura: " + Q.num + "\nNome: " + nome + "\nTelefone: " + tel + "\nLocalização: " + loc;
      cx.innerHTML = '<b style="font-size:17px">A sua fatura</b><img alt="Fatura" src="' + url + '" style="width:100%;border:1px solid #ccc;border-radius:12px;margin-top:10px">' +
        '<a id="fx-d" href="' + url + '" download="' + fn + '" style="display:block;text-align:center;margin-top:12px;padding:13px;border-radius:12px;background:' + (window.lumeConfig && window.lumeConfig.cor || "#8B0000") + ';color:' + ctr(window.lumeConfig && window.lumeConfig.cor) + ';text-decoration:none;font-weight:600;text-transform:uppercase;font-size:15px">Baixar fatura</a>' +
        '<p style="color:#666;font-size:13px;margin:10px 0 0">Baixe a fatura: é o seu comprovativo do pedido. Depois de baixar, pode enviar o pedido.</p>' +
        (D.n.whatsapp ? '<a id="fx-w" href="#" style="display:block;text-align:center;margin-top:8px;padding:13px;border-radius:12px;border:1px solid #ccc;color:#999;text-decoration:none;font-size:15px;pointer-events:none">Enviar pedido no WhatsApp</a>' : "") +
        '<button id="fx-f" style="width:100%;margin-top:8px;padding:11px;border:1px solid #ccc;border-radius:12px;background:#fff;font-size:14px;cursor:pointer">Fechar</button>';
      cx.querySelector("#fx-f").onclick = fechar;
      if (typeof ID_BOT !== "undefined" && ID_BOT) { pagarNoChat(cx, D, Q, nome, tel, loc, msg); botaoFicha(cx, D, Q, nome, tel) }
      cx.querySelector("#fx-d").addEventListener("click", function () { var w = cx.querySelector("#fx-w"); if (w) { w.href = "https://wa.me/" + D.n.whatsapp + "?text=" + encodeURIComponent(msg); w.style.pointerEvents = "auto"; w.style.color = "#111"; w.style.borderColor = "#111"; w.target = "_blank"; w.rel = "noopener" } });
    };
  }
  /* ficha para pagar e levantar no balcao: o servidor guarda o pedido e o QR abre-o no painel */
  function carregarQr() {
    return new Promise(function (ok, falha) {
      if (window.qrcode) return ok();
      var sc = document.createElement("script"); sc.src = "LUME/vendor/qrcode.js"; sc.onload = ok; sc.onerror = falha; document.head.appendChild(sc);
    });
  }
  function botaoFicha(cx, D, Q, nome, tel) {
    var bt = document.createElement("button"); bt.type = "button"; bt.textContent = "Levantar no balcão (gerar ficha)";
    bt.style.cssText = "width:100%;margin-top:8px;padding:13px;border:1px solid #111;border-radius:12px;background:#fff;color:#111;font-size:15px;cursor:pointer";
    var ms = document.createElement("p"); ms.style.cssText = "color:#c0392b;font-size:13px;margin:6px 0 0";
    var antes = cx.querySelector("#fx-f"); cx.insertBefore(bt, antes); cx.insertBefore(ms, antes);
    bt.onclick = async function () {
      bt.disabled = true; ms.textContent = "";
      try {
        await carregarQr();
        var base = typeof URL_API_BOTQL !== "undefined" ? URL_API_BOTQL : "https://sire-kixikila-api.vercel.app";
        var r = await fetch(base + "/api/botql/" + encodeURIComponent(ID_BOT) + "/ficha", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itens: Q.linhas.map(function (l) { return { nome: l.nome, qtd: l.qtd } }), cliente: { nome: nome, telefone: tel }, origem: window.lumeOrigem || "" }) });
        var d = await r.json(); if (!r.ok || !d.sucesso) throw new Error(d.erro || "Não foi possível gerar a ficha.");
        var f = d.ficha, qr = window.qrcode(0, "M");
        try { var ch = "bab_fichas_" + ID_BOT, ant = JSON.parse(localStorage.getItem(ch) || "[]").filter(function (x) { return new Date(x.expira).getTime() > Date.now() && x.codigo !== f.codigo }); ant.unshift({ codigo: f.codigo, total: f.total, expira: f.expira }); localStorage.setItem(ch, JSON.stringify(ant.slice(0, 10))) } catch (e) {} qr.addData("https://botql.vercel.app/?ficha=" + f.codigo + "&bot=" + encodeURIComponent(ID_BOT)); qr.make();
        var linhas = f.itens.map(function (i) { return { nome: i.nome, qtd: i.qtd, v: i.preco } }), soma = linhas.reduce(function (t, l) { return t + (l.v || 0) * l.qtd }, 0);
        var desc = Math.max(0, Math.round(soma - f.total));
        var P = { num: f.codigo, data: new Date(f.criada).toLocaleString("pt-PT"), ate: new Date(f.expira).toLocaleString("pt-PT"), linhas: linhas, total: f.total, desc: desc, pct: Q.pct, qr: qr };
        var url = URL.createObjectURL(await svgParaPng(svgFatura(P, { nome: nome, tel: tel }, D.n)));
        cx.innerHTML = '<b style="font-size:17px">A sua ficha</b><img alt="Ficha" src="' + url + '" style="width:100%;border:1px solid #ccc;border-radius:12px;margin-top:10px">' +
          '<a href="' + url + '" download="Ficha-' + f.codigo + '.png" style="display:block;text-align:center;margin-top:12px;padding:13px;border-radius:12px;background:#111;color:#fff;text-decoration:none;font-weight:600">Baixar ficha</a>' +
          '<button type="button" style="width:100%;margin-top:8px;padding:11px;border:1px solid #ccc;border-radius:12px;background:#fff;cursor:pointer">Fechar</button>';
        cx.querySelector("button").onclick = function () { cx.parentNode.remove() };
      } catch (e) { ms.textContent = e.message || "Sem ligação. Tente de novo."; bt.disabled = false }
    };
  }
  function anexarFatura(D) {
    var chat = document.getElementById("chat"); if (!chat) return;
    var obs = new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
        var nd = ms[i].addedNodes[j];
        if (nd.nodeType === 1 && nd.classList && nd.classList.contains("msg") && !nd.classList.contains("user")) {
          obs.disconnect(); var b = document.createElement("button"); b.type = "button"; b.className = "neg-bt pri"; b.textContent = "Gerar fatura"; b.style.cssText = "margin-top:10px;display:block";
          b.onclick = function () { modalFatura(D) }; nd.appendChild(b); return;
        }
      }
    });
    obs.observe(chat, { childList: true }); setTimeout(function () { obs.disconnect() }, 10000);
  }
  /* ---- compreensao: abreviaturas, numeros por extenso, erros de escrita e contexto do ultimo produto ---- */
  var ABREV = { qt: "quanto", qto: "quanto", qnt: "quanto", vc: "voce", vcs: "voces", tb: "tambem", msm: "mesmo", pq: "porque", pfv: "por favor", pf: "por favor", dps: "depois", hj: "hoje", td: "tudo", n: "nao" };
  var NUMEXT = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, meia: 6, duzia: 12 };
  var BASE_VOC = ["catalogo", "promocao", "promocoes", "horario", "entrega", "entregas", "pagamento", "pagamentos", "preco", "precos", "morada", "contacto", "whatsapp", "produtos", "comprar", "quanto", "disponivel", "esgotado", "desconto", "encomendar", "fatura", "localizacao", "telefone", "multicaixa", "transferencia"];
  function dist(a, b) {
    if (a === b) return 0; var la = a.length, lb = b.length; if (Math.abs(la - lb) > 2) return 3;
    var d = []; for (var i = 0; i <= la; i++) { d[i] = [i]; } for (var j = 1; j <= lb; j++) d[0][j] = j;
    for (i = 1; i <= la; i++) for (j = 1; j <= lb; j++) {
      var c = a[i - 1] === b[j - 1] ? 0 : 1; d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[la][lb];
  }
  function vocab(D) {
    var v = {}; BASE_VOC.forEach(function (w) { v[w] = 1 });
    var add = function (t) { norm(t).replace(/[^a-z0-9 ]/g, " ").split(" ").forEach(function (w) { if (w.length >= 4) v[w] = 1; var s = w.replace(/(es|s)$/, ""); if (s.length >= 4) v[s] = 1 }) };
    D.itens.forEach(function (i) { add(i.nome); add(i.cat) });
    try { var f = window.lumeConfig.negocio.faq; if (Array.isArray(f)) f.forEach(function (x) { if (x && x.p) add(x.p) }) } catch (e) {}
    return Object.keys(v);
  }
  function entender(q, D) {
    var t = norm(q).replace(/[?!.,;]+/g, " ").replace(/\s+/g, " ").trim(); if (!t || t.length > 200) return q;
    var vc = vocab(D), set = {}; vc.forEach(function (w) { set[w] = 1 });
    var ws = t.split(" ").map(function (w, i, a) {
      if (ABREV[w] && (w.length > 1 || i === 0)) return ABREV[w];
      if (w.length < 5 || set[w] || set[w.replace(/(es|s)$/, "")] || /\d/.test(w)) return w;
      var melhor = null, md = 9, emp = false, lim = w.length >= 9 ? 2 : 1;
      vc.forEach(function (c) { if (c[0] !== w[0]) return; var d = dist(w, c); if (d < md) { md = d; melhor = c; emp = false } else if (d === md && c !== melhor) emp = true });
      return melhor && md <= lim && !emp ? melhor : w;
    });
    var s = ws.join(" ");
    s = s.replace(/\b(meia duzia|uma duzia)\b(?: de)?/g, function (m) { return /meia/.test(m) ? "6" : "12" });
    s = s.replace(/\b(um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez)\b(?= (?:de )?[a-z])/g, function (m) { return NUMEXT[m] });
    s = s.replace(/\b(quero|queria|levo|fico com|vou levar) (um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez)$/, function (m, v, n) { return v + " " + NUMEXT[n] });
    return s;
  }
  var CTX = { it: null, t: 0 };
  function comContexto(q, D) {
    if (!CTX.it || Date.now() - CTX.t > 600000) return q;
    var qn = norm(q);
    if (achar(D, q) || qn.split(" ").length > 7) return q;
    var nome = CTX.it.nome, num = /\b(\d{1,3})\b/.exec(qn);
    if (/\b(quanto custa|quanto e|quanto fica|qual (e )?o preco|preco|valor)\b/.test(qn)) return "quanto custa " + nome;
    if (/\b(foto|imagem|detalhes|descricao|mais info|mostra|mostre|ver)\b/.test(qn) && /\b(esse|este|isso|isto|dele|dela|desse|deste)\b|^(foto|detalhes|descricao|mostra|ver)$/.test(qn)) return "mostra " + nome;
    if (/\b(quero|queria|levo|vou levar|fico com|compro|levar|comprar)\b/.test(qn) && /\b(esse|este|essa|esta|isso|isto|o mesmo|a mesma|\d{1,3})\b|^(quero|queria|levo|fico com)$/.test(qn)) return "quero " + (num ? num[1] : 1) + " " + nome;
    if (/\b(disponivel|ainda tem|tem em stock|tem mais)\b/.test(qn)) return "tem " + nome;
    return q;
  }
  function resolver(q) {
    var D; try { D = dados() } catch (e) { return null } if (!D) return null;
    if (/\b(repet(ir|e)|mesmo pedido|ultimo pedido|último pedido|o mesmo de sempre)\b/i.test(q) && q.length < 50) {
      var ul = null; try { ul = JSON.parse(localStorage.getItem("lume_ult_" + (typeof ID_BOT !== "undefined" ? ID_BOT : "")) || "null") } catch (e) {}
      if (!ul || !ul.length) return "Ainda não tenho um pedido anterior neste aparelho. Diga-me o que pretende e eu preparo o pedido.";
      var ok = ul.filter(function (x) { return D.itens.some(function (i) { return i.nome === x.nome && !i.esg }) });
      if (!ok.length) return "Os produtos do seu último pedido já não estão disponíveis. Veja o catálogo para escolher outros.";
      q = "quero " + ok.map(function (x) { return x.qtd + " " + x.nome }).join(" e ");
    }
    try { q = comContexto(entender(q, D), D) } catch (e) {}
    var cartoes = [], r0 = resolver1(q, D, cartoes);
    if (r0 && cartoes.length === 1 && cartoes[0] && cartoes[0].nome) { CTX.it = cartoes[0]; CTX.t = Date.now() }
    if (r0 && D.pag && D.pag.length && /^\*\*Pagamento\*\*|^Pode pagar por/.test(r0)) anexarPag(D);
    if (r0 && cartoes.length) anexar(cartoes, D);
    if (r0 && cartoes.length && cartoes.length <= 3) cartoes.forEach(function (c) { if (c && c.nome && window.lumeInsight) window.lumeInsight("o", c.nome) });
    if (r0 && cartoes.fatura) anexarFatura(D);
    return r0;
  }
  /* respostas personalizadas do dono (negocio.faq): casa por palavras da pergunta */
  var PARAR = " o a os as um uma de do da dos das em no na nos nas por para com que e ou se ao aos qual quais como quando onde tem tens voces voce vcs ha ja ser sao foi pode posso podem ";
  function toks(t) { return norm(t).replace(/[^a-z0-9 ]/g, " ").split(" ").filter(function (w) { return w.length > 2 && PARAR.indexOf(" " + w + " ") < 0 }).map(function (w) { return w.slice(0, 6) }) }
  function respostaFaq(qn) {
    var f = window.lumeConfig && window.lumeConfig.negocio && window.lumeConfig.negocio.faq;
    if (!Array.isArray(f) || !f.length) return null;
    /* palavras-chave do dono: basta uma (palavra ou expressao inteira); ganha a mais longa */
    var limpa = function (t) { return " " + norm(t).replace(/[^a-z0-9]+/g, " ").trim() + " " }, frq = limpa(qn), pk = null, tk = 0;
    f.forEach(function (it) {
      if (!it || !it.r || !it.k) return;
      String(it.k).split(/[,;]/).forEach(function (w) { var n = limpa(w); if (n.trim() && n.length > tk && frq.indexOf(n) >= 0) { tk = n.length; pk = it } });
    });
    if (pk) return String(pk.r);
    var qt = toks(qn), melhor = null, mp = 0;
    if (!qt.length) return null;
    f.forEach(function (it) {
      if (!it || !it.p || !it.r) return;
      var ft = toks(it.p); if (!ft.length) return;
      var m = ft.filter(function (w) { return qt.indexOf(w) >= 0 }).length, sc = m / ft.length;
      if (m >= Math.min(2, ft.length) && sc >= 0.5 && sc > mp) { mp = sc; melhor = it }
    });
    return melhor ? String(melhor.r) : null;
  }
  function resolver1(q, D, cartoes) {
    var qn = norm(q).replace(/[?!.]+$/, ""), cat;
    if (qn.length > 200) return null;
    var rf = respostaFaq(qn); if (rf) return rf;
    /* pagamento com cartoes: metodo concreto ou pergunta geral */
    if (D.pag && D.pag.length && /\b(pagar|pago|pagamento|pagamentos|iban|multicaixa|express|transferencia|unitel|dinheiro|cash|formas de pagamento)\b/.test(qn)) {
      var pm0 = D.pag.filter(function (p) { return p.n && new RegExp("(^|[^a-z0-9])" + p.n.replace(/[^a-z0-9 ]/g, ".") + "($|[^a-z0-9])").test(qn) })[0]
        || (function () { var ks = ["iban", "express", "unitel", "multicaixa", "transferencia", "dinheiro", "cash"].filter(function (k) { return qn.indexOf(k) >= 0 });
          var c = D.pag.filter(function (p) { var b = norm(p.nome + " " + p.desc); return ks.some(function (k) { return b.indexOf(k) >= 0 }) }); return c.length === 1 ? c[0] : null })();
      if (pm0) return respostaPagamento(D, pm0);
      return "Pode pagar por: " + D.pag.map(function (p) { return "**" + p.nome + "**" }).join(", ") + ".\n\nToque numa forma de pagamento para ver os dados.";
    }
    /* informacao do negocio (os atalhos da abertura): so dados do dono */
    var n0 = D.n, hj = null; try { hj = window.lumeNegocio.aberto(n0.horario) } catch (e) {}
    if (n0.comunidade && /\b(comunidade|grupo|canal|novidades)\b/.test(qn))
      return "Junte-se à nossa comunidade no WhatsApp para receber novidades: [Entrar na comunidade](" + n0.comunidade + ")";
    if (/\b(promocao|promocoes|desconto|descontos|oferta|ofertas)\b/.test(qn))
      return n0.promocao ? "**Promoção:** " + frase(n0.promocao) + "\n\nQueres ver os produtos? Escreve «ver catálogo»." : "De momento não há promoções ativas. Escreve «ver catálogo» para ver os preços.";
    if (/\b(horario|hora de abertura|a que horas|abre|abrem|fecha|fecham|aberto|abertos)\b/.test(qn) && (n0.horarioTexto || n0.horario))
      return "**Horário:** " + (n0.horarioTexto || (n0.horario.abre + " às " + n0.horario.fecha)) + (hj ? "\n\n" + hj.txt + "." : "");
    if (/\b(entrega|entregam|entregas|levam a casa|domicilio|envio|enviam)\b/.test(qn) && n0.entrega) return "**Entrega:** " + frase(n0.entrega);
    if (/\b(pagar|pagamento|pagamentos|multicaixa|transferencia|numerario|cash|formas de pagamento)\b/.test(qn) && n0.pagamentos && n0.pagamentos.length) return "**Pagamento:** aceitamos " + n0.pagamentos.join(", ") + ".";
    if (/\b(troca|trocas|devolucao|devolver|garantia)\b/.test(qn) && n0.trocas) return "**Trocas:** " + frase(n0.trocas);
    if (/\b(onde ficam|onde fica|morada|localizacao|endereco|como chegar)\b/.test(qn) && n0.morada) return "**Morada:** " + frase(n0.morada) + (n0.mapa || n0.morada ? "\n\n[Ver no mapa](" + (n0.mapa || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(n0.morada)) + ")" : "");
    if (/\b(contacto|contactos|telefone|telemovel|whatsapp|falar com)\b/.test(qn) && (n0.whatsapp || n0.telefone))
      return "**Contacto:** " + (n0.whatsapp ? "[Falar no WhatsApp](https://wa.me/" + n0.whatsapp + ")" : "") + (n0.whatsapp && n0.telefone ? " · " : "") + (n0.telefone ? "[Ligar +" + n0.telefone + "](tel:+" + n0.telefone + ")" : "");
    /* objecao de preco: alternativa mais barata da mesma categoria + formas de ajudar */
    if (/\b(esta caro|muito caro|demasiado caro|caro demais|nao tenho dinheiro|sem dinheiro|mais em conta|tem mais barato)\b/.test(qn)) {
      var vp = D.itens.filter(function (i) { return i.v != null }).sort(function (a, b) { return a.v - b.v }).slice(0, 3);
      if (!vp.length) return null;
      vp.forEach(function (i) { cartoes.push(i) });
      var o2 = ["Percebo. Estas são as opções mais acessíveis:", "", tabela(vp)];
      var aj = []; if (n0.promocao) aj.push("Promoção: " + frase(n0.promocao)); if (n0.pagamentos && n0.pagamentos.length) aj.push("Aceitamos " + n0.pagamentos.join(", ") + ".");
      if (aj.length) o2.push("", aj.join(" "));
      return o2.join("\n");
    }
    /* pedido: "quero 3 camisas e 2 bones" / "Quero comprar: Camisa" */
    if (/\b(quero|queria|gostava|vou (querer|levar)|comprar|levar|encomendar|pedido|ponha|poe)\b/.test(qn)) {
      var L = pedido(D, q), esgL = L.filter(function (l) { return l.it.esg });
      if (esgL.length) {
        L = L.filter(function (l) { return !l.it.esg });
        if (!L.length) return "De momento, " + esgL.map(function (l) { return "**" + l.it.nome + "**" }).join(", ") + " está esgotado. Escreva «ver catálogo» para ver o que está disponível.";
      }
      if (L.length) {
        L.forEach(function (l) { cartoes.push(l.it) });
        var tot = 0, sem = false, t = ["| Produto | Qtd | Subtotal |", "|---|---:|---:|"];
        L.forEach(function (l) { var s = l.it.v == null ? null : l.it.v * l.q; if (s == null) sem = true; else tot += s; t.push("| " + l.it.nome + " | " + l.q + " | " + (s == null ? "Sob consulta" : kz(s)) + " |") });
        var out = ["**O teu pedido**", "", t.join("\n"), ""], pr = D.n.promocao, desc = 0;
        var pm = /(\d{1,2})\s*%[^\d]*?(?:acima|superior|mais)\s+de\s+([\d.\s]+)/i.exec(pr || "");
        if (pm && !sem && tot >= numero(pm[2])) { desc = tot * (+pm[1] / 100); out.push("Desconto da promoção (" + pm[1] + "%): -" + kz(desc), "") }
        out.push("**Total: " + kz(tot - desc) + "**" + (sem ? " (sem os itens sob consulta)" : ""));
        if (D.pag && D.pag.length) out.push("", "Para pagar, escreva «como pagar».");
        var fatOn = !(window.lumeConfig && window.lumeConfig.negocio && window.lumeConfig.negocio.fatura === false);
        window._lojaPedido = { linhas: L.map(function (l) { return { nome: l.it.nome, qtd: l.q, v: l.it.v } }), total: tot - desc, desc: desc, pct: pm ? +pm[1] : 0 };
        if (fatOn) { out.push("", "Para concluir, gere a sua fatura: é o seu comprovativo do pedido."); cartoes.fatura = true }
        else if (D.n.whatsapp) {
          var msg = "Olá! Quero fazer este pedido:\n" + L.map(function (l) { return "- " + l.q + " x " + l.it.nome }).join("\n") + "\nTotal: " + kz(tot - desc);
          out.push("", "[Enviar pedido no WhatsApp](https://wa.me/" + D.n.whatsapp + "?text=" + encodeURIComponent(msg) + ")");
        }
        var ja = {}; L.forEach(function (l) { ja[l.it.n] = 1 });
        var sug = D.itens.filter(function (i) { return !ja[i.n] }).sort(function (x, y) { return (x.cat === L[0].it.cat ? 0 : 1) - (y.cat === L[0].it.cat ? 0 : 1) }).slice(0, 2);
        if (sug.length) { out.push("", "Podes ainda ver: " + sug.map(function (i) { return "**" + i.nome + "**" + (i.preco ? " (" + i.preco + ")" : "") }).join(" e ") + "."); sug.forEach(function (i) { cartoes.push(i) }) }
        return out.join("\n");
      }
    }
    /* comparar dois produtos */
    if (/\b(compara|comparar|comparacao|diferenca|diferencas|qual (e )?melhor|ou|versus|vs)\b/.test(qn)) {
      var dois = D.itens.filter(function (it) { return new RegExp("(^|[^a-z0-9])" + it.n.replace(/[^a-z0-9 ]/g, ".") + "(s|es)?($|[^a-z0-9])").test(qn) }).slice(0, 3);
      if (dois.length >= 2) {
        dois.forEach(function (i) { cartoes.push(i) });
        var o3 = ["**Comparação**", "", tabelaDetalhe(dois), ""];
        dois.forEach(function (i) { if (i.desc) o3.push("- **" + i.nome + "**: " + frase(i.desc)) });
        var cm = dois.filter(function (i) { return i.v != null }).sort(function (a, b) { return a.v - b.v });
        if (cm.length >= 2 && cm[0].v !== cm[cm.length - 1].v) o3.push("", "O mais acessível é **" + cm[0].nome + "** (" + cm[0].preco + "); a diferença é de " + kz(cm[cm.length - 1].v - cm[0].v) + ".");
        return o3.join("\n");
      }
    }
    /* mostra X / tens X / so o nome do produto */
    var it0 = achar(D, q);
    if (it0 && (/\b(mostra|mostre|mostrar|ver|tem|tens|ha|fala|sobre|detalhes|foto|imagem)\b/.test(qn) || qn.length <= it0.n.length + 12)) { cartoes.push(it0); return vista(D, it0) }
    /* so uma categoria: "ver roupas" */
    var ct = porCategoria(D, qn);
    if (ct && !it0 && /\b(ver|mostra|mostre|mostrar|quero|tem|tens|ha|lista|mostra-me)\b|^[a-z ]{3,30}$/.test(qn)) {
      var di = D.itens.filter(function (i) { return i.cat === ct.nome });
      di.slice(0, 6).forEach(function (i) { cartoes.push(i) });
      return tabela(di, ct.nome);
    }
    /* ate X Kz */
    var ate = /\b(?:ate|menos de|abaixo de|no maximo|max(?:imo)?)\s+([\d.]+(?:,\d+)?|\d+(?:\s\d{3})*)\s*(?:kz|kwanzas?)?\b/.exec(qn);
    if (ate && /\b(tem|ha|mostra|quero|produtos?|algo|opcoes|ver)\b/.test(qn)) {
      var lim = numero(ate[1]), r = D.itens.filter(function (it) { return it.v != null && it.v <= lim }).sort(function (a, b) { return a.v - b.v });
      return r.length ? tabela(r, "Até " + kz(lim)) : "Não tenho produtos até " + kz(lim) + ". O mais barato custa " + kz(Math.min.apply(null, D.itens.filter(function (i) { return i.v != null }).map(function (i) { return i.v }))) + ".";
    }
    /* mais barato / mais caro */
    var mb = /\b(mais barat[oa]s?|menor preco|mais em conta)\b/.test(qn), mc = /\b(mais car[oa]s?|maior preco)\b/.test(qn);
    if (mb || mc) {
      var cp = D.itens.filter(function (i) { return i.v != null }).sort(function (a, b) { return mb ? a.v - b.v : b.v - a.v }).slice(0, 3);
      if (cp.length) return tabela(cp, mb ? "Os mais baratos" : "Os mais caros");
    }
    /* preco de um produto */
    if (/\b(quanto (custa|e|esta|fica)|preco d[oa]s?|valor d[oa]s?|qual (e )?o preco)\b/.test(qn)) {
      var it = achar(D, q); if (it) { cartoes.push(it); return vista(D, it) }
    }
    /* tabela de precos / catalogo */
    if (/\b(tabela de precos?|lista de precos?|lista de produtos|todos os precos|ver catalogo|catalogo|que produtos|o que (tem|vendem|vende))\b/.test(qn)) {
      var porCat = D.cats.length > 1 && D.itens.length > 8;
      if (!porCat) return tabela(D.itens, "Tabela de preços");
      return D.cats.map(function (c) { return tabela(D.itens.filter(function (i) { return i.cat === c.nome }), c.nome) }).join("\n\n");
    }
    /* "procuro / preciso de / tens algo para ...": procura nas palavras do nome, descricao e categoria */
    if (/\b(procuro|preciso|precisava|tens algo|tem algo|algo para|serve para|recomenda|sugere|indica)\b/.test(qn)) {
      var ps = palavras(qn); if (ps.length) {
        var pts = D.itens.map(function (i) { var base = norm(i.nome + " " + i.desc + " " + i.cat), p = 0; ps.forEach(function (w) { if (base.indexOf(stem(w)) >= 0) p++ }); return { i: i, p: p } }).filter(function (x) { return x.p > 0 }).sort(function (a, b) { return b.p - a.p }).slice(0, 3);
        if (pts.length) { var ls = pts.map(function (x) { return x.i }); ls.forEach(function (i) { cartoes.push(i) }); return "Encontrei estas opções:\n\n" + tabela(ls) + "\n\nQueres levar algum? Diz por exemplo «quero 1 de " + ls[0].nome + "»." }
        return "Não encontrei nada com isso no catálogo. Escreve «ver catálogo» para ver tudo o que temos.";
      }
    }
    return null;
  }

  /* regista o pedido no servidor quando o cliente toca em "Enviar pedido no WhatsApp" (soma por produto e por dia, para o painel do dono) */
  /* Pagamento no chat: PDF Express (automatico) ou comprovativo (o dono confirma no painel). WhatsApp fica como plano B. */
  function pagarNoChat(cx, D, Q, nome, tel, loc, msg) {
    var cor = window.lumeConfig && window.lumeConfig.cor || "#8B0000", base = typeof URL_API_BOTQL !== "undefined" ? URL_API_BOTQL : "https://sire-kixikila-api.vercel.app";
    var met = (D.pag || []).slice(0, 8).map(function (p) { return '<div style="border:1px solid #ccc;border-radius:12px;padding:9px 11px;margin-top:6px"><b style="font-size:14px">' + xml(p.nome) + '</b><div style="font-size:13px;color:#555;white-space:pre-line;margin-top:2px">' + xml(p.desc || "") + '</div></div>' }).join("");
    var w = document.createElement("div");
    w.innerHTML = '<button id="fx-p" type="button" style="width:100%;margin-top:10px;padding:13px;border:0;border-radius:12px;background:' + cor + ';color:' + ctr(cor) + ';font-size:15px;font-weight:600;text-transform:uppercase;letter-spacing:.3px;cursor:pointer">Pagar agora</button>' +
      '<div id="fx-pg" style="display:none;margin-top:10px"><b style="font-size:15px">Pagamento de ' + kz(Q.total) + '</b>' + met +
      '<p style="color:#555;font-size:13px;margin:10px 0 0">1. Faça o pagamento. 2. Anexe o comprovativo: com o <b>PDF original</b> do Multicaixa Express a confirmação é automática. Com foto, o dono confirma.</p>' +
      '<button id="fx-pu" type="button" style="width:100%;margin-top:8px;padding:12px;border:1px dashed #999;border-radius:12px;background:#fff;color:#111;font-size:14px;cursor:pointer">Anexar comprovativo (PDF ou foto)</button><input id="fx-pf" type="file" accept="application/pdf,image/*" style="display:none">' +
      '<p id="fx-pm" style="color:#c0392b;font-size:13px;margin:8px 0 0"></p>' +
      '<button id="fx-pc" type="button" style="width:100%;margin-top:8px;padding:13px;border:1px solid #111;border-radius:12px;background:#fff;color:#111;font-size:15px;font-weight:600;cursor:pointer">Confirmar pagamento</button></div>';
    var ref = cx.querySelector("#fx-w") || cx.querySelector("#fx-f"); cx.insertBefore(w, ref);
    var foto = null, pm = cx.querySelector("#fx-pm");
    cx.querySelector("#fx-p").onclick = function () { cx.querySelector("#fx-pg").style.display = "block"; this.style.display = "none" };
    cx.querySelector("#fx-pu").onclick = function () { cx.querySelector("#fx-pf").click() };
    cx.querySelector("#fx-pf").onchange = function () {
      var f = this.files && this.files[0]; this.value = ""; if (!f) return; pm.textContent = "";
      var ok = function (d, n) { foto = d; cx.querySelector("#fx-pu").textContent = n || "Comprovativo anexado"; cx.querySelector("#fx-pu").style.borderStyle = "solid" };
      var rd = new FileReader();
      if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
        if (f.size > 1800000) { pm.textContent = "O PDF é demasiado grande."; return }
        rd.onload = function () { ok(String(rd.result), f.name) }; rd.readAsDataURL(f); return;
      }
      rd.onload = function () {
        var im = new Image(); im.onerror = function () { pm.textContent = "Esta imagem não pode ser usada." };
        im.onload = function () { var k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.7), f.name) };
        im.src = rd.result;
      };
      rd.readAsDataURL(f);
    };
    cx.querySelector("#fx-pc").onclick = async function () {
      if (!foto) { pm.textContent = "Anexe o comprovativo do pagamento."; return }
      var bt = this; bt.disabled = true; bt.textContent = "A verificar..."; pm.textContent = "";
      try {
        var r = await fetch(base + "/api/botql/" + encodeURIComponent(ID_BOT) + "/pagar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itens: Q.linhas.map(function (l) { return { nome: l.nome, qtd: l.qtd } }), total: Q.total, origem: window.lumeOrigem || "", cliente: { nome: nome, telefone: tel, local: loc, fatura: Q.num }, foto: foto }) });
        var d = await r.json(); if (!r.ok || !d.sucesso) throw new Error(d.erro || "Não foi possível enviar.");
        window._lojaPagoFatura = Q.num;
        var pg = cx.querySelector("#fx-pg");
        if (d.status === "pago") { pg.innerHTML = '<div style="border:1px solid #2e7d32;border-radius:12px;padding:12px;color:#1b5e20"><b>Pagamento confirmado</b><div style="font-size:13px;margin-top:4px">O dono já recebeu o seu pedido. Obrigado!</div></div>'; var w2 = cx.querySelector("#fx-w"); if (w2) w2.style.display = "none" }
        else pg.innerHTML = '<div style="border:1px solid #ccc;border-radius:12px;padding:12px"><b>Comprovativo enviado</b><div style="font-size:13px;color:#555;margin-top:4px">' + xml(d.mensagem || "O dono vai confirmar o pagamento.") + ' Se preferir, pode também avisar pelo WhatsApp.</div></div>';
      } catch (e) { pm.textContent = e.message || "Sem ligação. Tente de novo."; bt.disabled = false; bt.textContent = "Confirmar pagamento" }
    };
  }
  function registar(href) {
    try {
      var u = new URL(href); if (u.hostname !== "wa.me") return;
      var t = u.searchParams.get("text") || ""; if (t.indexOf("Quero fazer este pedido") < 0) return;
      var itens = [], re = /^- (\d{1,3}) x (.+)$/gm, m; while ((m = re.exec(t))) itens.push({ nome: m[2], qtd: +m[1] });
      var tm = /Total:\s*([\d.,]+)/.exec(t), total = tm ? numero(tm[1]) : 0;
      var base = typeof URL_API_BOTQL !== "undefined" ? URL_API_BOTQL : "https://sire-kixikila-api.vercel.app", id = typeof ID_BOT !== "undefined" ? ID_BOT : "";
      var g = function (k) { var r = new RegExp("^" + k + ":\\s*(.+)$", "mi").exec(t); return r ? r[1].trim() : "" };
      var cli = { nome: g("Nome"), telefone: g("Telefone"), local: g("Localiza[cç][aã]o"), fatura: g("Fatura") };
      if (!id || !itens.length) return;
      if (cli.fatura && cli.fatura === window._lojaPagoFatura) return;
      fetch(base + "/api/botql/" + encodeURIComponent(id) + "/pedido", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itens: itens, total: total || 0, origem: window.lumeOrigem || "", cliente: cli }), keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  /* identifica para o comerciante que a mensagem veio do assistente */
  function marcarWa(href) {
    try {
      var u = new URL(href); if (u.hostname !== "wa.me" || !/^\/\+?\d+$/.test(u.pathname)) return href;
      var t = u.searchParams.get("text") || "", marca = "(Via assistente BAB";
      if (t.indexOf(marca) >= 0) return href;
      var nome = ""; try { nome = window.lumeConfig.negocio.nome || "" } catch (e) {}
      if (!t) t = "Olá! Venho do assistente" + (nome ? " da " + nome : "") + ".";
      t += "\n\n" + marca + (window.lumeOrigem ? " - " + window.lumeOrigem : "") + ")";
      return u.origin + u.pathname + "?text=" + encodeURIComponent(t);
    } catch (e) { return href }
  }
  function contarContacto(href) {
    try {
      var u = new URL(href), n = window.lumeConfig.negocio.whatsapp;
      if (u.hostname !== "wa.me" || u.pathname.replace(/\D/g, "") !== String(n).replace(/\D/g, "") || typeof ID_BOT === "undefined" || !ID_BOT || typeof URL_API_BOTQL === "undefined") return;
      fetch(URL_API_BOTQL + "/api/botql/" + encodeURIComponent(ID_BOT) + "/contacto" + (window.lumeOrigemQ || ""), { method: "POST", keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  document.addEventListener("click", function (e) { var a = e.target && e.target.closest && e.target.closest("a"); if (a && a.href) contarContacto(a.href) }, true);
  document.addEventListener("click", function (e) { var a = e.target && e.target.closest && e.target.closest("a"); if (a && a.href) { var m = marcarWa(a.href); if (m !== a.href) a.href = m } }, true);
  document.addEventListener("click", function (e) { var a = e.target && e.target.closest && e.target.closest("a"); if (a && a.href) registar(a.href) }, true);
  /* insights para o dono: perguntas sem resposta (s) e produtos procurados (o) */
  var _ins = { s: [], o: [], t: null };
  function enviarInsights(fim) {
    try {
      if (typeof ID_BOT === "undefined" || !ID_BOT || typeof URL_API_BOTQL === "undefined" || (!_ins.s.length && !_ins.o.length)) return;
      var corpo = JSON.stringify({ s: _ins.s.slice(0, 5), o: _ins.o.slice(0, 5) }); _ins.s = []; _ins.o = [];
      var u = URL_API_BOTQL + "/api/botql/" + encodeURIComponent(ID_BOT) + "/insight";
      if (fim && navigator.sendBeacon) { navigator.sendBeacon(u, new Blob([corpo], { type: "application/json" })); return }
      fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: corpo, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  window.lumeInsight = function (tipo, txt) {
    try {
      if (typeof ID_BOT === "undefined" || !ID_BOT) return;
      txt = String(txt || "").trim(); if (!txt) return;
      var a = tipo === "s" ? _ins.s : _ins.o; if (a.length < 5 && a.indexOf(txt) < 0) a.push(txt);
      if (!_ins.t) _ins.t = setTimeout(function () { _ins.t = null; enviarInsights(false) }, 6000);
    } catch (e) {}
  };
  window.addEventListener("pagehide", function () { enviarInsights(true) });
  /* feedback de vendas: "Nao ajudou" pergunta o que faltou e envia ao dono (perguntas sem resposta) */
  window.lumeSeguimento = function (acoes, pergunta) {
    try {
      if (typeof ID_BOT === "undefined" || !ID_BOT || !acoes || acoes.parentNode.querySelector(".seg-falta[data-m='" + acoes.dataset.msgId + "']")) return;
      var d = document.createElement("div"); d.className = "seg-falta"; d.dataset.m = acoes.dataset.msgId;
      d.style.cssText = "margin:6px 0 2px;padding:10px 12px;border:1px solid var(--border,#ddd);border-radius:12px;background:var(--card,transparent);font-size:14px";
      var wa = ""; try { wa = window.lumeConfig.negocio.whatsapp || "" } catch (e) {}
      var ops = ["Preço", "Entrega", "Outro produto"].concat(wa ? ["Falar com o dono"] : []);
      d.innerHTML = '<div style="margin-bottom:8px;font-weight:600">O que faltou?</div><div class="seg-ops" style="display:flex;flex-wrap:wrap;gap:6px"></div><div style="display:flex;gap:6px;margin-top:8px"><input type="text" maxlength="120" placeholder="Escreva aqui (opcional)" style="flex:1;min-width:0;border:1px solid var(--border,#ddd);border-radius:12px;padding:8px;font:inherit;background:transparent;color:inherit"><button type="button" class="seg-env" style="border:1px solid var(--border,#ddd);border-radius:12px;padding:8px 12px;background:transparent;color:inherit;font:inherit">Enviar</button></div>';
      var fim = function (msg) { d.innerHTML = '<div>' + msg + '</div>' };
      var enviar = function (motivo, livre) {
        var t = livre || (motivo ? motivo + " - " + (pergunta || "") : pergunta || ""); if (t && window.lumeInsight) window.lumeInsight("s", t);
        if (motivo === "Falar com o dono" && wa) { contarContacto("https://wa.me/" + wa); window.open(marcarWa("https://wa.me/" + wa), "_blank", "noopener"); }
        fim("Obrigado. O dono vai ver a sua indicação.");
      };
      var box = d.querySelector(".seg-ops");
      ops.forEach(function (o) { var b = document.createElement("button"); b.type = "button"; b.textContent = o; b.style.cssText = "border:1px solid var(--border,#ddd);border-radius:16px;padding:6px 12px;background:transparent;color:inherit;font:inherit;cursor:pointer"; b.onclick = function () { enviar(o, "") }; box.appendChild(b) });
      var inp = d.querySelector("input");
      d.querySelector(".seg-env").onclick = function () { var v = inp.value.trim(); if (v) enviar("", v) };
      acoes.parentNode.insertBefore(d, acoes.nextSibling);
    } catch (e) {}
  };
  function finalizar(linhas) {
    var D = dados(); if (!D || !linhas.length) return;
    var tot = 0, sem = false, desc = 0;
    linhas.forEach(function (l) { if (l.it.v == null) sem = true; else tot += l.it.v * l.q });
    var pm = /(\d{1,2})\s*%[^\d]*?(?:acima|superior|mais)\s+de\s+([\d.\s]+)/i.exec(D.n.promocao || "");
    if (pm && !sem && tot >= numero(pm[2])) desc = tot * (+pm[1] / 100);
    window._lojaPedido = { linhas: linhas.map(function (l) { return { nome: l.it.nome, qtd: l.q, v: l.it.v } }), total: tot - desc, desc: desc, pct: pm ? +pm[1] : 0 };
    if (!(window.lumeConfig.negocio.fatura === false)) return modalFatura(D);
    if (!D.n.whatsapp) return;
    var a = document.createElement("a"); a.target = "_blank"; a.rel = "noopener";
    a.href = "https://wa.me/" + D.n.whatsapp + "?text=" + encodeURIComponent("Olá! Quero fazer este pedido:\n" + linhas.map(function (l) { return "- " + l.q + " x " + l.it.nome }).join("\n") + "\nTotal: " + kz(tot - desc));
    document.body.appendChild(a); a.click(); a.remove();
  }
  window.lumeLoja = { dados: dados, finalizar: finalizar };
  window.lumeLojaResolver = resolver;
})();
