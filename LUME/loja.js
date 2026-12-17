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
    var kp = Object.keys(ar).filter(function (x) { return x.split("/").pop() === (b.pagamentosArquivo || "pagamentos.txt") })[0], pag = [];
    if (kp) N.lerCatalogo(ar[kp], ar).forEach(function (c) { c.itens.forEach(function (it) { pag.push({ nome: it.nome, desc: it.desc || "", n: norm(it.nome) }) }) });
    return itens.length || pag.length ? { n: n, cats: cats, itens: itens, pag: pag } : null;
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
  function stem(w) { return w.length > 4 ? w.replace(/(es|s)$/, "") : w }
  function palavras(t) { return norm(t).replace(/[^a-z0-9 ]/g, " ").split(" ").filter(function (w) { return w.length > 2 && ["para", "com", "uma", "uns", "umas", "algo", "tens", "tem", "que", "dos", "das", "por", "mais", "ver", "mostra", "quero", "preciso", "procuro", "gostava", "voce", "voces"].indexOf(w) < 0 }) }
  function porCategoria(D, qn) {
    var q = qn.replace(/[^a-z0-9 ]/g, " "), achada = null;
    D.cats.forEach(function (c) { var cn = norm(c.nome).replace(/[^a-z0-9 ]/g, " ").trim(); if (cn && new RegExp("\\b" + stem(cn) + "(es|s)?\\b").test(q) && (!achada || cn.length > achada.l)) achada = { c: c, l: cn.length } });
    return achada && achada.c;
  }
  function tabelaDetalhe(its) {
    var l = ["| Produto | Categoria | Preço |", "|---|---|---:|"];
    its.forEach(function (it) { l.push("| " + it.nome.replace(/\|/g, "/") + " | " + (it.cat || "-") + " | " + (it.preco || "Sob consulta") + " |") });
    return l.join("\n");
  }
  function vista(D, it) {
    return persuadir(D, it) + "\n\n| Produto | Preço |\n|---|---:|\n| " + it.nome.replace(/\|/g, "/") + " | " + (it.preco || "Sob consulta") + " |";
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
    if (p.desc) o.push(frase(p.desc), "");
    o.push("Após efetuar o pagamento, solicitamos que envie o **comprovativo** para confirmarmos o seu pedido. O comprovativo é importante: é com ele que validamos o pagamento e garantimos a segurança de ambas as partes.");
    if (D.n.whatsapp) o.push("", "[Enviar comprovativo no WhatsApp](https://wa.me/" + D.n.whatsapp + "?text=" + encodeURIComponent("Olá! Segue o comprovativo de pagamento (" + p.nome + ").") + ")");
    return o.join("\n");
  }
  function resolver(q) {
    var D; try { D = dados() } catch (e) { return null } if (!D) return null;
    var cartoes = [], r0 = resolver1(q, D, cartoes);
    if (r0 && D.pag && D.pag.length && /^\*\*Pagamento\*\*|^Pode pagar por/.test(r0)) anexarPag(D);
    if (r0 && cartoes.length) anexar(cartoes, D);
    return r0;
  }
  function resolver1(q, D, cartoes) {
    var qn = norm(q).replace(/[?!.]+$/, ""), cat;
    if (qn.length > 200) return null;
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
      var L = pedido(D, q);
      if (L.length) {
        L.forEach(function (l) { cartoes.push(l.it) });
        var tot = 0, sem = false, t = ["| Produto | Qtd | Subtotal |", "|---|---:|---:|"];
        L.forEach(function (l) { var s = l.it.v == null ? null : l.it.v * l.q; if (s == null) sem = true; else tot += s; t.push("| " + l.it.nome + " | " + l.q + " | " + (s == null ? "Sob consulta" : kz(s)) + " |") });
        var out = ["**O teu pedido**", "", t.join("\n"), ""], pr = D.n.promocao, desc = 0;
        var pm = /(\d{1,2})\s*%[^\d]*?(?:acima|superior|mais)\s+de\s+([\d.\s]+)/i.exec(pr || "");
        if (pm && !sem && tot >= numero(pm[2])) { desc = tot * (+pm[1] / 100); out.push("Desconto da promoção (" + pm[1] + "%): -" + kz(desc), "") }
        out.push("**Total: " + kz(tot - desc) + "**" + (sem ? " (sem os itens sob consulta)" : ""));
        if (D.pag && D.pag.length) out.push("", "Para pagar, escreva «como pagar».");
        if (D.n.whatsapp) {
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
  function registar(href) {
    try {
      var u = new URL(href); if (u.hostname !== "wa.me") return;
      var t = u.searchParams.get("text") || ""; if (t.indexOf("Quero fazer este pedido") < 0) return;
      var itens = [], re = /^- (\d{1,3}) x (.+)$/gm, m; while ((m = re.exec(t))) itens.push({ nome: m[2], qtd: +m[1] });
      var tm = /Total:\s*([\d.,]+)/.exec(t), total = tm ? numero(tm[1]) : 0;
      var base = typeof URL_API_BOTQL !== "undefined" ? URL_API_BOTQL : "https://sire-kixikila-api.vercel.app", id = typeof ID_BOT !== "undefined" ? ID_BOT : "";
      if (!id || !itens.length) return;
      fetch(base + "/api/botql/" + encodeURIComponent(id) + "/pedido", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itens: itens, total: total || 0 }), keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  document.addEventListener("click", function (e) { var a = e.target && e.target.closest && e.target.closest("a"); if (a && a.href) registar(a.href) }, true);
  window.lumeLojaResolver = resolver;
})();
