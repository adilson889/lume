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
    cats.forEach(function (c) { c.itens.forEach(function (it) { itens.push({ nome: it.nome, cat: c.nome, preco: it.preco || "", v: numero(it.preco), n: norm(it.nome), desc: it.desc || "", ref: it }) }) });
    return itens.length ? { n: n, cats: cats, itens: itens } : null;
  }
  function tabela(itens, titulo) {
    var l = [];
    if (titulo) l.push("**" + titulo + "**", "");
    l.push("| Produto | Preço |", "|---|---:|");
    itens.forEach(function (it) { l.push("| " + it.nome.replace(/\|/g, "/") + " | " + (it.preco || "Sob consulta") + " |") });
    return l.join("\n");
  }
  function achar(D, q) {
    var qn = norm(q), melhor = null, pt = 0;
    D.itens.forEach(function (it) {
      var ps = it.n.split(" ").filter(function (w) { return w.length > 2 }), pts = 0;
      if (qn.indexOf(it.n) >= 0) pts = 100 + it.n.length;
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
      if (m) linhas.push({ it: it, q: +m[1] });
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
    if (it.preco) p.push(esc1(["Fica por", "O preço é", "Custa apenas"]) + " **" + it.preco + "**.");
    var ex = [];
    if (n.promocao) ex.push("Promoção: " + frase(n.promocao));
    if (n.entrega) ex.push("Entrega: " + frase(n.entrega));
    if (n.pagamentos && n.pagamentos.length) ex.push("Pagas por " + n.pagamentos.join(", ") + ".");
    if (n.trocas) ex.push("Trocas: " + frase(n.trocas));
    if (ex.length) p.push(ex.slice(0, 2).join(" "));
    p.push(esc1(["Queres levar? Diz a quantidade, por exemplo: «quero 2 de " + it.nome + "»", "Para pedir, escreve por exemplo «quero 1 de " + it.nome + "»"]) + ".");
    return p.join("\n\n");
  }
  function vista(D, it) {
    return persuadir(D, it) + "\n\n| Produto | Preço |\n|---|---:|\n| " + it.nome.replace(/\|/g, "/") + " | " + (it.preco || "Sob consulta") + " |";
  }
  function resolver(q) {
    var D; try { D = dados() } catch (e) { return null } if (!D) return null;
    var cartoes = [], r0 = resolver1(q, D, cartoes);
    if (r0 && cartoes.length) anexar(cartoes, D);
    return r0;
  }
  function resolver1(q, D, cartoes) {
    var qn = norm(q).replace(/[?!.]+$/, ""), cat;
    if (qn.length > 200) return null;
    /* pedido: "quero 3 camisas e 2 bones" / "Quero comprar: Camisa" */
    if (/\b(quero|queria|gostava|vou (querer|levar)|comprar|levar|encomendar|pedido|ponha|poe)\b/.test(qn)) {
      var L = pedido(D, q);
      if (L.length) {
        L.forEach(function (l) { cartoes.push(l.it) });
        var tot = 0, sem = false, t = ["| Produto | Qtd | Subtotal |", "|---|---:|---:|"];
        L.forEach(function (l) { var s = l.it.v == null ? null : l.it.v * l.q; if (s == null) sem = true; else tot += s; t.push("| " + l.it.nome + " | " + l.q + " | " + (s == null ? "Sob consulta" : kz(s)) + " |") });
        var out = ["**O teu pedido**", "", t.join("\n"), ""], pr = D.n.promocao, desc = 0;
        var pm = /(\d{1,2})\s*%[^\d]*?(?:acima|superior|mais)\s+de\s+([\d.\s]+)/i.exec(pr || "");
        if (pm && !sem && tot >= numero(pm[2])) { desc = tot * (+pm[1] / 100); out.push("Desconto da promoção (" + pm[1] + "%): -" + kz(desc), "") }
        out.push("**Total: " + kz(tot - desc) + "**" + (sem ? " (sem os itens sob consulta)" : ""));
        if (D.n.whatsapp) {
          var msg = "Olá! Quero fazer este pedido:\n" + L.map(function (l) { return "- " + l.q + " x " + l.it.nome }).join("\n") + "\nTotal: " + kz(tot - desc);
          out.push("", "[Enviar pedido no WhatsApp](https://wa.me/" + D.n.whatsapp + "?text=" + encodeURIComponent(msg) + ")");
        }
        return out.join("\n");
      }
    }
    /* mostra X / tens X / so o nome do produto */
    var it0 = achar(D, q);
    if (it0 && (/\b(mostra|mostre|mostrar|ver|tem|tens|ha|fala|sobre|detalhes|foto|imagem)\b/.test(qn) || qn.length <= it0.n.length + 12)) { cartoes.push(it0); return vista(D, it0) }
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
    return null;
  }
  window.lumeLojaResolver = resolver;
})();
