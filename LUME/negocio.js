/* Lume - sidebar do negocio (so em modo bot, ?id=).
   Le o bloco "negocio" do lume.config e o catalogo (catalogo.txt) e mostra, no lugar da lista de conversas:
   promocao, catalogo, pagamento, entrega e trocas, sobre, contacto e confianca.
   Tudo o que vem do config e' texto: nada e' inserido como HTML. Links so http(s), tel: e wa.me. */
(function () {
  "use strict";
  var SECOES = ["promocao", "catalogo", "pagamento", "entrega", "sobre", "contacto", "confianca"];

  function $(i) { return document.getElementById(i) }

  /* icones do menu (so desenhos fixos; o texto entra sempre por textContent) */
  var ICONES = {
    relogio: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--r)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="var(--bg3)"/><path d="M12 7v5l3 2"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--r)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" fill="var(--bg3)"/><circle cx="12" cy="10" r="2.5"/></svg>'
  };
  var SV = function (d, fill) { return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" ' + (fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') + '>' + d + '</svg>' };
  var ICONES_REDE = {
    whatsapp: SV('<path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z"/><path d="M9 8.5c0 3 3 6 6 6l1.3-1.5-2-1-1 .7c-.8-.4-1.9-1.5-2.3-2.3l.7-1-1-2z"/>'),
    telefone: SV('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
    instagram: SV('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".6" fill="currentColor"/>'),
    facebook: SV('<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>'),
    tiktok: SV('<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.3 2.3 2 4 4.5 4.2"/>'),
    youtube: SV('<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.5 9.5v5l4-2.5z" fill="currentColor"/>'),
    x: SV('<path d="M4 4l16 16M20 4L4 20"/>'),
    telegram: SV('<path d="M21 4L3 11l6 2 2 6 3-4 5 3z"/><path d="M9 13l8-6"/>'),
    linkedin: SV('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 11v6M8 8v.01M12 17v-6M12 13a2.5 2.5 0 0 1 5 0v4"/>'),
    web: SV('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>')
  };
  function tipoRede(nome, href) {
    var t = (String(nome || "") + " " + String(href || "")).toLowerCase();
    if (/wa\.me|whatsapp/.test(t)) return "whatsapp";
    if (/^tel:/.test(String(href || ""))) return "telefone";
    if (/instagram/.test(t)) return "instagram";
    if (/facebook|fb\.com|fb\.me/.test(t)) return "facebook";
    if (/tiktok/.test(t)) return "tiktok";
    if (/youtu/.test(t)) return "youtube";
    if (/twitter|\bx\.com|\bx\b/.test(t)) return "x";
    if (/t\.me|telegram/.test(t)) return "telegram";
    if (/linkedin/.test(t)) return "linkedin";
    return "web";
  }
  function linhaIcone(tipo, texto) {
    var d = el("div", "neg-txt", ""); d.style.display = "flex"; d.style.alignItems = "center"; d.style.gap = "8px";
    var i = document.createElement("span"); i.style.display = "flex"; i.style.flex = "none"; i.innerHTML = ICONES[tipo] || ""; d.appendChild(i);
    var t = document.createElement("span"); t.textContent = texto; d.appendChild(t); return d;
  }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e }
  function s(v, max) { return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max || 300) : "" }
  /* Imagem de produto: passa pelo servidor, que vai buscar o link e o comprime (ate 20/40 KB). Se o servidor nao
     responder, tenta o link directo; se tambem falhar, a imagem sai e fica a cor ou a inicial. */
  /* fundo do produto: a cor e a inicial ficam por baixo; a imagem (se houver) cobre-os, e se falhar eles aparecem */
  function fundo(box, it) {
    if (it.cor) { box.style.background = it.cor; box.style.color = "#fff" }
    box.textContent = it.nome.charAt(0).toUpperCase();
  }
  function imgProduto(img, link, kb) {
    if (/^data:image\//.test(link)) {
      img.alt = ""; img.decoding = "async";
      img.onerror = function () { img.onerror = null; if (img.parentNode) img.parentNode.removeChild(img) };
      img.src = link; return;
    }
    var api = typeof URL_API_BOTQL === "string" ? URL_API_BOTQL.replace(/\/+$/, "") : "", directo = false;
    img.alt = ""; img.referrerPolicy = "no-referrer"; img.loading = "lazy"; img.decoding = "async";
    img.onerror = function () {
      if (!directo && api) { directo = true; img.src = link; return }
      img.onerror = null; if (img.parentNode) img.parentNode.removeChild(img);
    };
    img.src = api ? api + "/api/botql/imagem?kb=" + kb + "&u=" + encodeURIComponent(link) : link;
  }
  /* foto enviada pelo dono: ficheiro de texto do proprio bot com um data URI (webp/jpeg/png) */
  function foto(nome, ar) {
    nome = s(nome, 80); if (!nome || !ar) return "";
    var k = Object.keys(ar).filter(function (x) { return x.split("/").pop() === nome })[0];
    var v = k && typeof ar[k] === "string" ? ar[k].trim() : "";
    return /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(v) && v.length < 200000 ? v : "";
  }
  function url(v) { v = s(v, 500); return /^https:\/\//i.test(v) ? v : "" }
  function digitos(v) { return String(v || "").replace(/\D/g, "").slice(0, 15) }

  function dados(nome, re) {
    if (!re.test(String(nome || ""))) return "";
    var ar = window.arquivosBot || {}, k = Object.keys(ar).filter(function (x) { return x.split("/").pop() === nome })[0], d = k ? String(ar[k]).trim() : "";
    return /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(d) && d.length < 120000 ? d : "";
  }
  function ler(n) {
    var o = {};
    o.nome = s(n.nome, 40); o.slogan = s(n.slogan, 80); o.logo = url(n.logo);
    if (!o.logo && /^logo[\w.-]{0,40}\.txt$/.test(String(n.logo || ""))) {
      try { var ar0 = window.arquivosBot || {}, kl = Object.keys(ar0).filter(function (x) { return x.split("/").pop() === n.logo })[0], dl = kl ? String(ar0[kl]).trim() : "";
        if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(dl) && dl.length < 120000) o.logo = dl } catch (e) {}
    }
    o.nif = s(n.nif, 20); o.promocaoFoto = dados(n.promocaoFoto, /^promo[\w.-]{0,40}\.txt$/);
    o.sobre = s(n.sobre, 600); o.morada = s(n.morada, 160); o.mapa = url(n.mapa);
    o.horarioTexto = s(n.horarioTexto, 120);
    var h = n.horario && typeof n.horario === "object" ? n.horario : null;
    o.horario = h && /^\d{1,2}:\d{2}$/.test(h.abre || "") && /^\d{1,2}:\d{2}$/.test(h.fecha || "") ? { abre: h.abre, fecha: h.fecha, dias: Array.isArray(h.dias) ? h.dias.filter(function (d) { return d >= 0 && d <= 6 }) : [1, 2, 3, 4, 5, 6] } : null;
    o.telefone = digitos(n.telefone); o.whatsapp = digitos(n.whatsapp);
    o.comunidade = /^https:\/\/(chat\.whatsapp\.com|(www\.)?whatsapp\.com\/channel)\/[^\s"<>()]+$/.test(String(n.comunidade || "")) ? String(n.comunidade).slice(0, 200) : ""; o.promocao = s(n.promocao, 200); o.entrega = s(n.entrega, 300); o.trocas = s(n.trocas, 300); o.nif = s(n.nif, 30); o.mostrarContacto = n.mostrarContacto === true; o.whatsappMsg = s(n.whatsappMsg, 160);
    o.pagamentos = (Array.isArray(n.pagamentos) ? n.pagamentos : []).map(function (x) { return s(x, 30) }).filter(Boolean).slice(0, 10);
    o.redes = (Array.isArray(n.redes) ? n.redes : []).map(function (r) { return r && { nome: s(r.nome, 20), url: url(r.url) } }).filter(function (r) { return r && r.nome && r.url }).slice(0, 6);
    o.catalogo = s(n.catalogo, 60) || "catalogo.txt";
    o.ocultar = Array.isArray(n.ocultar) ? n.ocultar : [];
    o.atalhos = (Array.isArray(n.atalhos) ? n.atalhos : []).map(function (a) { return a && { texto: s(a.texto, 24), msg: s(a.msg || a.texto, 80) } }).filter(function (a) { return a && a.texto }).slice(0, 8);
    return o;
  }

  /* catalogo.txt:  Categoria { ITEM "Nome" PRICE "5 Kz" COLOR "#fff" IMAGE "https://..." } */
  function lerCatalogo(txt, ar) {
    var cats = [], re = /([^{}]+?)\{([^}]*)\}/g, m;
    while ((m = re.exec(txt || ""))) {
      var nome = s(m[1], 40), itens = [], ri = /ITEM\s+"([^"]*)"((?:\s+(?:PRICE|OLD|COLOR|IMAGE|DESC)\s+"[^"]*")*)/g, x;
      while ((x = ri.exec(m[2]))) {
        var it = { nome: s(x[1], 60) }, rm = /(PRICE|OLD|COLOR|IMAGE|DESC)\s+"([^"]*)"/g, y;
        while ((y = rm.exec(x[2]))) {
          if (y[1] === "PRICE") it.preco = s(y[2], 30); if (y[1] === "OLD") it.antigo = s(y[2], 30); if (y[1] === "DESC") it.desc = s(y[2], 300);
          if (y[1] === "COLOR" && /^#[0-9a-f]{3,8}$/i.test(y[2])) it.cor = y[2];
          if (y[1] === "IMAGE") it.img = url(y[2]) || foto(y[2], ar);
        }
        if (it.nome) itens.push(it);
      }
      if (nome && itens.length) cats.push({ nome: nome, itens: itens });
    }
    return cats;
  }

  function aberto(h) {
    if (!h) return null;
    var d = new Date(), p = function (t) { var a = t.split(":"); return +a[0] * 60 + +a[1] };
    var agora = d.getHours() * 60 + d.getMinutes();
    if (h.dias.indexOf(d.getDay()) < 0) return { on: false, txt: "Fechado hoje" };
    if (agora >= p(h.abre) && agora < p(h.fecha)) return { on: true, txt: "Aberto até às " + h.fecha };
    return { on: false, txt: agora < p(h.abre) ? "Abre às " + h.abre : "Fechado agora" };
  }

  function enviar(txt) {
    try { if (typeof fecharSidebar === "function") fecharSidebar() } catch (e) {}
    var i = $("chat-input"), b = $("btn-enviar-chat");
    if (i && b) { i.value = txt; i.dispatchEvent(new Event("input", { bubbles: true })); b.click() }
  }

  var CSS = ".neg-cab{display:flex;align-items:center;gap:12px;padding:4px 2px 14px}" +
    ".neg-logo{width:48px;height:48px;border-radius:14px;background:var(--r);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:20px;flex:none;overflow:hidden}" +
    ".neg-logo img{width:100%;height:100%;object-fit:cover}.neg-nome{font-weight:700;font-size:16px;color:var(--text)}" +
    ".neg-slogan{font-size:13px;color:var(--muted)}.neg-estado{display:inline-flex;align-items:center;gap:6px;font-size:12px;margin-top:4px;color:var(--muted)}" +
    ".neg-estado i{width:8px;height:8px;border-radius:50%;background:#9ca3af}.neg-estado.on i{background:#16a34a}" +
    ".neg-sec{padding:12px 0;border-top:1px solid var(--border)}.neg-tit{font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--muted);margin-bottom:8px}" +
    ".neg-txt{font-size:14px;line-height:1.45;color:var(--text)}.neg-promo{background:var(--bg3);border-radius:12px;padding:12px 14px;font-weight:600;font-size:14px;color:var(--text)}" +
    ".neg-cat{font-size:13px;font-weight:600;color:var(--text);margin:10px 0 6px}" +
    ".neg-cr-h{display:flex;justify-content:space-between;align-items:center}.neg-cr-ar{display:flex;align-items:center;gap:6px}.neg-cr-n{font-size:12px;margin-right:4px}.neg-cr-ar button{width:28px;height:28px;border:1px solid var(--border);background:transparent;color:var(--text);border-radius:50%;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}" +
    ".neg-cr{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}.neg-cr::-webkit-scrollbar{display:none}" +
    ".neg-sl{flex:0 0 clamp(150px,74%,250px);scroll-snap-align:start;position:relative;display:flex;flex-direction:column;gap:6px}.neg-sl .neg-it{flex:1}" +
    ".neg-cr-tg{position:absolute;left:12px;top:12px;background:var(--r);color:var(--ron,#fff);font-size:11px;font-weight:700;padding:3px 7px;border-radius:12px;pointer-events:none}" +
    ".neg-cr-pd{border:0;background:var(--r);color:var(--ron,#fff);font:inherit;font-size:13px;font-weight:600;padding:9px;border-radius:12px;cursor:pointer}" +
    ".neg-cr-d{display:flex;justify-content:center;gap:6px;margin-top:10px}.neg-cr-d i{width:6px;height:6px;border-radius:50%;background:var(--border)}.neg-cr-d i.a{width:18px;border-radius:12px;background:var(--r)}" +
    ".neg-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px}" +
    ".neg-it{display:flex;flex-direction:column;gap:6px;text-align:left;background:var(--card);border:1px solid var(--border);border-radius:12px;padding:6px;cursor:pointer;color:var(--text);font:inherit;min-width:0}" +
    ".neg-it:active{background:var(--bg3)}.neg-sw{position:relative;width:100%;aspect-ratio:4/3;border-radius:12px;background:var(--bg3);overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:700;color:var(--muted)}.neg-sw img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}" +
    ".neg-it b{display:block;font-size:13px;font-weight:600;line-height:1.2;overflow-wrap:anywhere}.neg-it span{font-size:12px;color:var(--muted)}" +
    ".neg-chips{display:flex;flex-wrap:wrap;gap:6px}.neg-chip{background:var(--bg3);border-radius:999px;padding:5px 11px;font-size:13px;color:var(--text)}" +
    ".neg-bt{display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--border);background:var(--card);color:var(--text);border-radius:12px;padding:9px 12px;font-size:14px;font-weight:600;text-decoration:none;cursor:pointer;font-family:inherit;flex:1;min-width:110px}" +
    ".neg-bt.pri{background:var(--r);border-color:var(--r);color:#fff}.neg-bts{display:flex;flex-wrap:wrap;gap:8px}" +
    ".neg-rod{padding:12px 0 4px;text-align:center;font-size:11px;color:var(--muted)}" +
    ".neg-mo{position:fixed;top:0;right:0;bottom:0;left:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:20px}" +
    ".neg-mc{width:100%;max-width:340px;max-height:86vh;overflow:auto;background:var(--bg2,var(--card));border:1px solid var(--border);border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.45);padding:12px;color:var(--text)}" +
    ".neg-mf{position:relative;width:100%;aspect-ratio:4/3;border-radius:12px;background:var(--bg3);overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:44px;font-weight:700;color:var(--muted)}.neg-mf img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}" +
    ".neg-mn{font-size:18px;font-weight:700;margin:12px 2px 2px;overflow-wrap:anywhere}.neg-mp{font-size:17px;font-weight:700;color:var(--r);margin:0 2px}.neg-mk{font-size:12px;color:var(--muted);margin:2px 2px 0}" +
    ".neg-md{margin-top:10px;padding-top:10px;border-top:1px solid var(--border)}.neg-md .neg-tit{margin-bottom:6px}" +
    ".neg-mb{display:flex;gap:8px;margin-top:14px}.neg-mb .neg-bt{flex:1}" +
    "html.neg-on #sidebar-fixo,html.neg-on #sidebar-defs{display:none!important}html.neg-on #sidebar-cabecalho{display:none}" +
    "html.neg-on #statusbar{padding-left:64px!important}" +
    "html.neg-on #btn-menu{position:absolute!important;top:6px!important;left:8px!important;width:44px!important;height:44px!important;padding:9px!important;background:rgba(255,255,255,.2)!important;border:0!important;box-shadow:none!important;z-index:30}" +
    "html.neg-on #btn-menu svg{width:100%;height:100%}html.neg-on #btn-menu svg path,html.neg-on #btn-menu svg line,html.neg-on #btn-menu svg rect{stroke:#fff!important}";

  /* Visual sobrio de comercio: fundo limpo, bordas finas de 1px, cantos de 3-4px, uma so cor (a do negocio) em botoes e precos. */
  var CSS_FLAT = "html.neg-on body,html.neg-on button,html.neg-on input,html.neg-on textarea{font-family:'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif}" +
    "html.neg-on body #statusbar{background:var(--bg2,#fff)!important;border-bottom:1px solid var(--border)!important;box-shadow:none!important}" +
    "html.neg-on body #statusbar .titulo{color:var(--text)!important;font-weight:600!important;font-size:16px!important;letter-spacing:0!important}" +
    "html.neg-on body #btn-menu{background:transparent!important}" +
    "html.neg-on body #btn-menu svg path,html.neg-on body #btn-menu svg line,html.neg-on body #btn-menu svg rect{stroke:var(--text)!important}" +
    ".neg-ab-banner{background:var(--bg2,#fff)!important;color:var(--text)!important;border:1px solid var(--border);border-radius:12px!important;padding:16px!important;box-shadow:none}" +
    ".neg-ab-banner .neg-logo,.neg-logo{border-radius:12px!important;background:var(--bg2,#fff)!important;color:var(--text)!important;border:1px solid var(--border)}" +
    ".neg-ab-t{color:var(--text)!important;font-weight:600!important;font-size:18px!important}.neg-ab-s{color:var(--muted)!important}" +
    ".neg-ab .neg-estado{color:var(--muted)!important;font-weight:400!important}.neg-ab .neg-estado i{background:#9ca3af!important}.neg-ab .neg-estado.on i{background:#16a34a!important}" +
    ".neg-ab-p{background:transparent!important;border:1px solid var(--border);border-radius:12px!important;color:var(--text)!important;font-weight:400!important}" +
    ".neg-ab-p small{opacity:1!important;color:var(--muted);font-weight:600!important}" +
    ".neg-ab-at button,.neg-ab-at a{border:1px solid var(--border)!important;color:var(--text)!important;background:transparent!important;border-radius:12px!important;font-weight:400!important;padding:7px 12px!important}" +
    ".neg-ab-at .pri{background:var(--r)!important;border-color:var(--r)!important;color:#fff!important}" +
    ".neg-promo{background:transparent!important;border:1px solid var(--border);border-radius:12px!important;font-weight:400!important}" +
    ".neg-tit{font-weight:600!important;letter-spacing:.4px!important}" +
    ".neg-it{border-radius:12px!important;padding:8px!important;gap:8px!important;background:var(--bg2,#fff)!important}.neg-it:active{background:var(--bg3)!important}" +
    ".neg-sw,.neg-mf{border-radius:12px!important}.neg-it b{font-weight:600!important}.neg-it span{color:var(--r)!important;font-weight:600}" +
    ".neg-chip{background:transparent!important;border:1px solid var(--border);border-radius:12px!important}" +
    ".neg-bt{border-radius:12px!important;font-weight:500!important;text-transform:uppercase;letter-spacing:.3px;font-size:13px!important;background:transparent!important}" +
    ".neg-bt.pri{background:var(--r)!important;border-color:var(--r)!important;color:#fff!important}" +
    ".neg-mc{border-radius:12px!important;box-shadow:0 4px 16px rgba(0,0,0,.25)!important}.neg-mn{font-weight:600!important}" +
    ".neg-mp{color:var(--r)!important}.neg-old{font-weight:400;font-size:1em;opacity:.6;margin-right:4px}.neg-it .neg-old{display:block;margin:0}" +
    "#chat .neg-it{width:100%;margin:0}#chat .neg-sw{position:relative!important;width:100%!important;aspect-ratio:4/3!important;overflow:hidden!important}" +
    "#chat .neg-sw img{position:absolute!important;left:0!important;top:0!important;width:100%!important;height:100%!important;max-width:none!important;object-fit:cover!important;border-radius:0!important;display:block!important}" +
    "html.neg-on .pv-pill{border:1px solid var(--border)!important;border-radius:12px!important;box-shadow:none!important;background:var(--bg2,#fff)!important}" +
    "html.neg-on #input-area{background:var(--bg)!important}" +
    "html.neg-on #btn-enviar-chat{border-radius:12px!important;box-shadow:none!important}" +
    "html.neg-on .pv-botao-redondo{border-radius:12px!important;box-shadow:none!important}" +
    "html.neg-on .msg.usuario{border-radius:12px!important;box-shadow:none!important;background:transparent!important;border:1px solid var(--border)!important;padding:8px 12px!important;font-size:15px!important}" +
    "html.neg-on .msg.sistema{font-size:15px!important;line-height:1.55}" +
    "html.neg-on .msg.sistema table{border-collapse:collapse;border:1px solid var(--border);border-radius:0;width:100%}" +
    "html.neg-on .msg.sistema th,html.neg-on .msg.sistema td{border:1px solid var(--border)!important;padding:6px 8px;background:transparent!important}" +
    "html.neg-on .msg.sistema th{font-weight:600;text-align:left;color:var(--muted)}" +
    "html.neg-on .msg.sistema pre,html.neg-on .msg.sistema blockquote{border-radius:12px!important;box-shadow:none!important;border:1px solid var(--border)}" +
    "html.neg-on .neg-bt svg{width:16px;height:16px}" +
    "html.neg-on .neg-bt.pri,html.neg-on .neg-ab-at .pri{background:var(--r)!important;color:var(--ron,#fff)!important;border:1px solid var(--rb,var(--r))!important}" +
    "html.neg-on .neg-it span,html.neg-on .neg-mp{color:var(--rt,var(--r))!important}" +
    "html.neg-on #btn-enviar-chat{background:var(--r)!important;border:1px solid var(--rb,var(--r))!important}html.neg-on #btn-enviar-chat svg *{stroke:var(--ron,#fff)!important}" +
    "html.neg-on .neg-mc,html.neg-on .neg-mc *,html.neg-on #modal-overlay *,html.neg-on #modal-caixa,html.neg-on [role=dialog]{box-shadow:none!important}" +
    "html.neg-on .neg-mo,html.neg-on #modal-overlay.show{background:rgba(0,0,0,.12)!important;-webkit-backdrop-filter:blur(6px)!important;backdrop-filter:blur(6px)!important}html.neg-on .neg-mc{border-radius:12px!important;box-shadow:0 8px 28px rgba(0,0,0,.10)!important}" +
    "html.neg-on .neg-mo :focus,html.neg-on #modal-overlay :focus,html.neg-on button:focus,html.neg-on button:focus-visible,html.neg-on a:focus-visible{outline:none!important;box-shadow:none!important}";
  function flat() { if (!$("lume-negocio-flat")) { var st = el("style"); st.id = "lume-negocio-flat"; st.textContent = CSS_FLAT; document.head.appendChild(st) } }

  /* Modal pequeno com os detalhes do produto. Tocar no cartao abre-o; so o botao "Quero comprar" envia a mensagem.
     Fecham-no: Fechar, tocar fora, Esc e o botao Voltar da app (window.lumeNegocioFechar, ver voltar.js).
     Tudo entra por textContent; a imagem so se for https (url()). */
  var modal = null, tecla = null;
  function fecharDetalhe() {
    if (!modal) return false;
    var m = modal; modal = null;
    if (tecla) { document.removeEventListener("keydown", tecla); tecla = null }
    if (m.parentNode) m.parentNode.removeChild(m);
    return true;
  }
  function abrirDetalhe(it, categoria, n) {
    fecharDetalhe();
    var vis = function (id) { return n.ocultar.indexOf(id) < 0 };
    var mo = el("div", "neg-mo"), mc = el("div", "neg-mc"), f = el("div", "neg-mf");
    mc.setAttribute("role", "dialog"); mc.setAttribute("aria-modal", "true"); mc.setAttribute("aria-label", it.nome);
    fundo(f, it);
    if (it.img) { var im = el("img"); imgProduto(im, it.img, 40); f.appendChild(im) }
    mc.appendChild(f);
    mc.appendChild(el("div", "neg-mn", it.nome));
    if (it.preco) { var mp = el("div", "neg-mp", it.preco); if (it.antigo) { var ol = el("s", "neg-old", it.antigo); mp.insertBefore(ol, mp.firstChild); mp.insertBefore(document.createTextNode(" "), ol.nextSibling) } mc.appendChild(mp) }
    if (categoria) mc.appendChild(el("div", "neg-mk", categoria));
    if (it.desc) mc.appendChild(el("div", "neg-txt", it.desc)).style.margin = "8px 2px 0";
    var det = function (tit, corpo) { var d = el("div", "neg-md"); d.appendChild(el("div", "neg-tit", tit)); d.appendChild(corpo); mc.appendChild(d) };
    if (vis("pagamento") && n.pagamentos.length) { var ch = el("div", "neg-chips"); n.pagamentos.forEach(function (p) { ch.appendChild(el("span", "neg-chip", p)) }); det("Pagamento", ch) }
    if (vis("entrega") && n.entrega) det("Entrega", el("div", "neg-txt", n.entrega));
    if (vis("entrega") && n.trocas) det("Trocas", el("div", "neg-txt", n.trocas));
    var bs = el("div", "neg-mb"), cf = el("button", "neg-bt", "Fechar"), cp = el("button", "neg-bt pri", "Quero comprar");
    cf.type = "button"; cp.type = "button";
    cf.onclick = fecharDetalhe;
    cp.onclick = function () { fecharDetalhe(); enviar("Quero comprar: " + it.nome) };
    bs.appendChild(cf); bs.appendChild(cp); mc.appendChild(bs); mo.appendChild(mc);
    mo.onclick = function (e) { if (e.target === mo) fecharDetalhe() };
    tecla = function (e) { if (e.key === "Escape") fecharDetalhe() };
    document.addEventListener("keydown", tecla);
    document.body.appendChild(mo); modal = mo;
    try { cp.focus() } catch (e) {}
  }

  function cartao(it, catNome, n) {
    var b = el("button", "neg-it"), sw = el("div", "neg-sw");
    fundo(sw, it);
    if (it.img) { var i2 = el("img"); imgProduto(i2, it.img, 20); sw.appendChild(i2) }
    var t = el("div"); t.appendChild(el("b", null, it.nome)); if (it.preco) { var sp = el("span", null, it.preco); if (it.antigo) { var o2 = el("s", "neg-old", it.antigo); sp.insertBefore(o2, sp.firstChild); sp.insertBefore(document.createTextNode(" "), o2.nextSibling) } t.appendChild(sp) }
    b.appendChild(sw); b.appendChild(t); b.type = "button";
    b.onclick = function () { abrirDetalhe(it, catNome, n) };
    return b;
  }

  function secao(tit) { var d = el("div", "neg-sec"); if (tit) d.appendChild(el("div", "neg-tit", tit)); return d }
  function botao(txt, href, pri) { var a = el("a", "neg-bt" + (pri ? " pri" : ""), ""); var ti = tipoRede(txt, href); var ie = document.createElement("span"); ie.style.cssText = "display:flex;flex:none"; ie.innerHTML = ICONES_REDE[ti] || ""; a.appendChild(ie); a.appendChild(document.createTextNode(txt)); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a }

  var CSS_NM = "html.neg-on #sidebar{border-radius:0 28px 28px 0;overflow:hidden;background:var(--bg2,#fff)}" +
    "html.neg-on #sidebar-conteudo{padding:14px 14px 0;gap:4px}#sidebar-conteudo>*{flex:none}" +
    ".nm-cab{display:flex;align-items:center;gap:12px;padding:2px 2px 12px}.nm-cab .neg-logo{width:48px;height:48px;border-radius:16px;background:var(--r);color:var(--ron,#fff)}" +
    ".nm-cab>div:nth-child(2){flex:1;min-width:0}.nm-cab .neg-nome{font-weight:800;font-size:18px;line-height:1.2}" +
    "#sidebar-conteudo .nm-fechar{flex:none;width:44px;height:44px;padding:10px}.nm-fechar svg{width:100%;height:100%}" +
    ".nm-promo{position:relative;overflow:hidden;border-radius:20px;margin:0 0 10px;background:linear-gradient(135deg,var(--r),color-mix(in srgb,var(--r) 55%,#000));color:#fff}" +
    ".neg-ab .nm-promo{margin:12px 0 0}.nm-promo img{display:block;width:100%;aspect-ratio:2/1;object-fit:cover}.nm-promo div{padding:16px 18px;font-size:18px;font-weight:800;line-height:1.3;overflow-wrap:anywhere}" +
    ".nm-promo small{display:block;font-size:11px;letter-spacing:.8px;opacity:.85;margin-bottom:4px}" +
    ".nm-promo img+div{position:absolute;left:0;right:0;bottom:0;padding:36px 14px 12px;background:linear-gradient(transparent,rgba(0,0,0,.7) 45%);text-shadow:0 1px 3px rgba(0,0,0,.6)}" +
    "#sidebar-conteudo .nm-l{display:flex;align-items:center;gap:14px;width:100%;min-height:50px;padding:0 16px;border-radius:999px;font-weight:600;color:var(--text);text-decoration:none;box-sizing:border-box}" +
    "#sidebar-conteudo .nm-l.on{background:color-mix(in srgb,var(--r) 14%,transparent)}.nm-l svg{width:22px;height:22px;flex:none}.nm-l span{flex:1}" +
    ".nm-l b{font-size:12px;min-width:22px;padding:2px 6px;box-sizing:border-box;text-align:center;border-radius:999px;background:var(--r);color:var(--ron,#fff)}" +
    ".nm-x{padding:4px 16px 12px 52px;display:flex;flex-direction:column;gap:8px}" +
    ".nm-pe{margin-top:auto!important;position:sticky;bottom:0;display:flex;gap:8px;padding:12px 0 14px;background:var(--bg2,#fff)}" +
    ".nm-pe a{display:flex;align-items:center;justify-content:center;gap:8px;height:50px;min-width:50px;border-radius:999px;border:1px solid var(--border);color:var(--text);text-decoration:none;font-weight:700}" +
    ".nm-pe a svg{width:22px;height:22px}.nm-pe a.pri{flex:1;border:0;background:var(--r);color:var(--ron,#fff)}";
  var NM = {
    painel: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M9.5 4v16"/>',
    produtos: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
    carrinho: '<path d="M3 4h2l2.5 11h10L20 7H6"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>',
    fichas: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z"/>',
    horario: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    pagamento: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M3 10h18"/>',
    sobre: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
    comunidade: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 6a3 3 0 0 1 0 6M17.5 14.5A5 5 0 0 1 21 19"/>',
    atendente: '<path d="M4 5h16v11H9l-5 4z"/>',
    ligar: '<path d="M6 4h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4 6a2 2 0 0 1 2-2z"/>',
    mapa: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + NM[k] + '</svg>' }
  function fechar() { try { if (typeof fecharSidebar === "function") fecharSidebar() } catch (e) {} }
  function promo(n) {
    var p = el("div", "nm-promo");
    if (n.promocaoFoto) { var im = el("img"); im.src = n.promocaoFoto; im.alt = "Promoção"; p.appendChild(im) }
    if (n.promocao) { var t = el("div"); t.appendChild(el("small", null, "PROMOÇÃO")); t.appendChild(document.createTextNode(n.promocao)); p.appendChild(t) }
    return p;
  }
  function fichas() {
    try { return JSON.parse(localStorage.getItem("bab_fichas_" + ID_BOT) || "[]").filter(function (f) { return f && new Date(f.expira).getTime() > Date.now() }) } catch (e) { return [] }
  }
  function verFicha(f) {
    var desenhar = function () {
      var qr = window.qrcode(0, "M"); qr.addData("https://botql.vercel.app/?ficha=" + f.codigo + "&bot=" + encodeURIComponent(ID_BOT)); qr.make();
      var mo = el("div", "neg-mo"), mc = el("div", "neg-mc"), im = el("img"); im.src = qr.createDataURL(6, 16); im.alt = "Ficha"; im.style.cssText = "width:100%;border-radius:12px;background:#fff";
      mc.appendChild(im); mc.appendChild(el("div", "neg-mn", "Ficha " + f.codigo)); mc.appendChild(el("div", "neg-mp", String(Math.round(f.total)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " Kz"));
      mc.appendChild(el("div", "neg-mk", "Válida até " + new Date(f.expira).toLocaleString("pt-PT")));
      var x = el("button", "neg-bt", "Fechar"); x.type = "button"; x.style.cssText = "width:100%;margin-top:12px"; x.onclick = function () { mo.remove() }; mc.appendChild(x);
      mo.onclick = function (e) { if (e.target === mo) mo.remove() }; mo.appendChild(mc); document.body.appendChild(mo);
    };
    if (window.qrcode) return desenhar();
    var sc = el("script"); sc.src = "LUME/vendor/qrcode.js"; sc.onload = desenhar; document.head.appendChild(sc);
  }
  function listaFichas() {
    var mo = el("div", "neg-mo"), mc = el("div", "neg-mc"), l = fichas();
    mc.appendChild(el("div", "neg-mn", "Minhas fichas"));
    if (!l.length) mc.appendChild(el("div", "neg-mk", "Ainda não tem fichas válidas."));
    l.forEach(function (f) {
      var b = el("button"); b.type = "button"; b.style.cssText = "display:flex;align-items:center;gap:14px;width:100%;border:0;border-bottom:1px solid var(--border);background:transparent;color:var(--text);font:inherit;text-align:left;padding:12px 4px;cursor:pointer";
      var i = el("span"); i.style.cssText = "display:flex;width:22px;height:22px;flex:none"; i.innerHTML = ic("fichas"); b.appendChild(i);
      var t = el("span"); t.appendChild(el("div", "", "Ficha " + f.codigo));
      var d = el("div", "", String(Math.round(f.total)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " Kz · até " + new Date(f.expira).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }));
      d.style.cssText = "font-size:13px;color:var(--muted)"; t.appendChild(d); b.appendChild(t);
      b.onclick = function () { mo.remove(); verFicha(f) }; mc.appendChild(b);
    });
    var x = el("button", "neg-bt", "Fechar"); x.type = "button"; x.style.cssText = "width:100%;margin-top:12px"; x.onclick = function () { mo.remove() }; mc.appendChild(x);
    mo.onclick = function (e) { if (e.target === mo) mo.remove() }; mo.appendChild(mc); document.body.appendChild(mo);
  }
  function montar(n, cats) {
    var c = $("sidebar-conteudo"); if (!c) return;
    if (!$("lume-negocio-nm-css")) { var css = el("style"); css.id = "lume-negocio-nm-css"; css.textContent = CSS_NM; document.head.appendChild(css) }
    c.textContent = "";
    var vis = function (id) { return n.ocultar.indexOf(id) < 0 };
    var cab = el("div", "nm-cab"), lg = el("div", "neg-logo");
    if (n.logo) { var im = el("img"); im.src = n.logo; im.alt = ""; im.referrerPolicy = "no-referrer"; lg.appendChild(im) } else lg.textContent = (n.nome || "L").charAt(0).toUpperCase();
    cab.appendChild(lg);
    var tx = el("div"); tx.appendChild(el("div", "neg-nome", n.nome || document.title));
    var ab = aberto(n.horario);
    if (ab) { var st = el("div", "neg-estado" + (ab.on ? " on" : "")); st.appendChild(el("i")); st.appendChild(document.createTextNode(ab.txt)); tx.appendChild(st) }
    else if (n.slogan) tx.appendChild(el("div", "neg-slogan", n.slogan));
    cab.appendChild(tx);
    var fx = el("button", "nm-fechar"); fx.type = "button"; fx.setAttribute("aria-label", "Fechar menu"); fx.innerHTML = ic("painel"); fx.onclick = fechar; cab.appendChild(fx);
    c.appendChild(cab);
    if (vis("promocao") && (n.promocao || n.promocaoFoto)) c.appendChild(promo(n));

    var linha = function (icone, texto, acao, href) {
      var b = el(href ? "a" : "button", "nm-l"); if (href) { b.href = href; b.target = "_blank"; b.rel = "noopener" } else b.type = "button";
      b.innerHTML = ic(icone); b.appendChild(el("span", null, texto)); if (acao) b.onclick = acao; c.appendChild(b); return b;
    };
    var expande = function (icone, texto, encher) {
      var x = null, b = linha(icone, texto, function () {
        if (x) { x.remove(); x = null; return }
        x = el("div", "nm-x"); encher(x); c.insertBefore(x, b.nextSibling);
      });
      return b;
    };
    var txt = function (x, t) { if (t) x.appendChild(el("div", "neg-txt", t)) };

    var prod = null, carr = null;
    if (vis("catalogo") && cats.length) {
      var grelha = null;
      prod = linha("produtos", "Produtos", function () {
        if (window.lumeVitrine) { fechar(); window.lumeVitrine.abrir(); return }
        if (grelha) { grelha.remove(); grelha = null; return }
        grelha = el("div");
        cats.forEach(function (k) {
          grelha.appendChild(el("div", "neg-cat", k.nome));
          var gr = el("div", "neg-grade"); k.itens.forEach(function (it) { gr.appendChild(cartao(it, k.nome, n)) }); grelha.appendChild(gr);
        });
        c.insertBefore(grelha, prod.nextSibling);
      });
      prod.className += " on";
      carr = linha("carrinho", "Meu carrinho", function () { fechar(); window.lumeVitrine.abrir() });
    }
    var fic = linha("fichas", "Minhas fichas", null);
    fic.onclick = function () { fechar(); listaFichas() };
    if (vis("sobre") && (n.horarioTexto || n.morada)) expande("horario", "Horário e morada", function (x) {
      if (n.horarioTexto) x.appendChild(linhaIcone("relogio", n.horarioTexto));
      if (n.morada) x.appendChild(linhaIcone("pin", n.morada));
    });
    var pg = vis("pagamento") && n.pagamentos.length, en = vis("entrega") && (n.entrega || n.trocas);
    if (pg || en) expande("pagamento", pg && en ? "Pagamento e entrega" : pg ? "Pagamento" : "Entrega e trocas", function (x) {
      if (pg) { var ch = el("div", "neg-chips"); n.pagamentos.forEach(function (p) { ch.appendChild(el("span", "neg-chip", p)) }); x.appendChild(ch) }
      if (en) { txt(x, n.entrega); txt(x, n.trocas) }
    });
    var temSobre = vis("sobre") && (n.slogan || n.sobre), nif = vis("confianca") && n.nif, redes = vis("contacto") && n.redes.length;
    if (temSobre || nif || redes) expande("sobre", "Sobre nós", function (x) {
      if (temSobre) { txt(x, n.slogan); txt(x, n.sobre) }
      if (nif) txt(x, "NIF " + n.nif);
      if (redes) { var bs = el("div", "neg-bts"); n.redes.forEach(function (r) { bs.appendChild(botao(r.nome, r.url)) }); x.appendChild(bs) }
    });
    if (n.comunidade) linha("comunidade", "Comunidade", null, n.comunidade);
    linha("atendente", "Falar com atendente", function () { enviar("Quero falar com um atendente") });
    c.appendChild(el("div", "neg-rod", "Feito com Lume"));

    if (vis("contacto") && (n.whatsapp || n.telefone || n.morada || n.mapa)) {
      var pe = el("div", "nm-pe");
      var bola = function (href, rot, icone, cls) { var a = el("a", cls); a.href = href; a.setAttribute("aria-label", rot); if (!/^tel:/.test(href)) { a.target = "_blank"; a.rel = "noopener" } if (icone) a.innerHTML = ic(icone); else a.textContent = rot; pe.appendChild(a) };
      if (n.whatsapp) bola("https://wa.me/" + n.whatsapp + "?text=" + encodeURIComponent(n.whatsappMsg || ("Olá! Vim pelo chat" + (n.nome ? " da " + n.nome : "") + ".")), "WhatsApp", null, "pri");
      if (n.telefone) bola("tel:+" + n.telefone, "Ligar", "ligar");
      if (n.morada || n.mapa) bola(n.mapa || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(n.morada), "Ver no mapa", "mapa");
      c.appendChild(pe);
    }

    var atualiza = function () {
      var q = window.lumeVitrine ? window.lumeVitrine.total() : 0, f = fichas().length;
      var selo = function (b, v) { var x = b.querySelector("b"); if (x) x.remove(); if (v) b.appendChild(el("b", null, v)) };
      if (carr) { carr.style.display = window.lumeVitrine ? "" : "none"; selo(carr, q) }
      fic.style.display = f ? "" : "none"; selo(fic, f);
    };
    atualiza();
    var sb = $("sidebar"); if (sb) new MutationObserver(atualiza).observe(sb, { attributes: true, attributeFilter: ["class"] });
  }


  /* Cartao de abertura no topo da conversa: negocio, estado, promocao e atalhos. Some quando o cliente escreve. */
  var CSS_AB = ".neg-ab{margin:2px 0 16px}" +
    ".neg-ab-banner{background:var(--r);background:linear-gradient(135deg,var(--r),color-mix(in srgb,var(--r) 62%,#000));color:#fff;border-radius:22px;padding:20px 18px}" +
    ".neg-ab-cab{display:flex;align-items:center;gap:14px}" +
    ".neg-ab .neg-logo{width:56px;height:56px;border-radius:16px;background:#fff;color:var(--r);font-size:24px}" +
    ".neg-ab-t{font-weight:800;font-size:22px;line-height:1.15;color:#fff}.neg-ab-s{font-size:14px;margin-top:3px;color:rgba(255,255,255,.85)}" +
    ".neg-ab .neg-estado{margin-top:8px;color:#fff;font-weight:600}.neg-ab .neg-estado i{background:rgba(255,255,255,.55)}.neg-ab .neg-estado.on i{background:#86efac}" +
    ".neg-ab-p{margin-top:16px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.16);font-size:15px;font-weight:600;line-height:1.35}" +
    ".neg-ab-p small{display:block;font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;opacity:.8;margin-bottom:2px}" +
    ".neg-ab-q{margin:16px 2px 8px;font-size:13px;color:var(--muted)}" +
    ".neg-ab-at{display:flex;flex-wrap:wrap;gap:8px}.neg-ab-at button,.neg-ab-at a{font:inherit;font-size:14px;font-weight:600;border:1px solid var(--r);color:var(--r);background:transparent;border-radius:999px;padding:8px 14px;cursor:pointer;text-decoration:none}" +
    ".neg-ab-at .pri{background:var(--r);color:#fff}.neg-ab-at button:active{background:var(--bg3)}";
  function atalhosPadrao(n, cats) {
    var v = function (id) { return n.ocultar.indexOf(id) < 0 }, a = [];
    if (v("catalogo") && cats.length) a.push({ texto: "Ver catálogo", msg: "Ver catálogo" });
    if (v("promocao") && n.promocao) a.push({ texto: "Promoções", msg: "Há promoção?" });
    if (v("sobre") && (n.horario || n.horarioTexto)) a.push({ texto: "Horário", msg: "Qual é o horário?" });
    if (v("entrega") && n.entrega) a.push({ texto: "Entrega", msg: "Fazem entrega?" });
    if (v("pagamento") && n.pagamentos.length) a.push({ texto: "Pagamento", msg: "Como posso pagar?" });
    try { if (localStorage.getItem("lume_ult_" + (typeof ID_BOT !== "undefined" ? ID_BOT : ""))) a.push({ texto: "Repetir último pedido", msg: "Repetir último pedido" }) } catch (e) {}
    return a;
  }
  function abertura(n, cats) {
    var chat = $("chat"); if (!chat || n.ocultar.indexOf("abertura") >= 0) return;
    if (!$("lume-negocio-ab-css")) { var st = el("style"); st.id = "lume-negocio-ab-css"; st.textContent = CSS_AB; document.head.appendChild(st) } flat();
    var card = el("div", "neg-ab"); card.id = "neg-abertura";
    var banner = el("div", "neg-ab-banner"), cab = el("div", "neg-ab-cab"), lg = el("div", "neg-logo");
    if (n.logo) { var im = el("img"); im.src = n.logo; im.alt = ""; im.referrerPolicy = "no-referrer"; lg.appendChild(im) } else lg.textContent = (n.nome || "L").charAt(0).toUpperCase();
    var tx = el("div"); tx.appendChild(el("div", "neg-ab-t", n.nome || document.title));
    if (n.slogan) tx.appendChild(el("div", "neg-ab-s", n.slogan));
    var ab = aberto(n.horario);
    if (ab) { var es = el("div", "neg-estado" + (ab.on ? " on" : "")); es.appendChild(el("i")); es.appendChild(document.createTextNode(ab.txt)); tx.appendChild(es) }
    cab.appendChild(lg); cab.appendChild(tx); banner.appendChild(cab); card.appendChild(banner);
    if (n.promocaoFoto && n.ocultar.indexOf("promocao") < 0) card.appendChild(promo(n));
    else if (n.promocao && n.ocultar.indexOf("promocao") < 0) { var pm = el("div", "neg-ab-p"); pm.appendChild(el("small", null, "Promoção")); pm.appendChild(document.createTextNode(n.promocao)); banner.appendChild(pm) }
    var loja = cats.length && n.ocultar.indexOf("catalogo") < 0;
    var at = loja ? [] : n.atalhos.length ? n.atalhos : atalhosPadrao(n, cats), bx = el("div", "neg-ab-at");
    if (!loja && (at.length || n.whatsapp)) card.appendChild(el("div", "neg-ab-q", "Como posso ajudar?"));
    at.forEach(function (a) { var b = el("button", null, a.texto); b.type = "button"; b.onclick = function () { enviar(a.msg) }; bx.appendChild(b) });
    if (!loja && n.whatsapp) bx.appendChild(botao("WhatsApp", "https://wa.me/" + n.whatsapp + "?text=" + encodeURIComponent(n.whatsappMsg || ("Olá! Vim pelo chat" + (n.nome ? " da " + n.nome : "") + ".")), true));
    if (!loja && n.comunidade) bx.appendChild(botao("Junte-se à nossa comunidade", n.comunidade, false));
    card.appendChild(bx);
    if (n.ocultar.indexOf("catalogo") < 0 && cats.length) {
      var dst = []; cats.forEach(function (c) { c.itens.forEach(function (it) { if (dst.length < 8 && it.img) dst.push([it, c.nome]) }) });
      if (dst.length) {
        var hd = el("div", "neg-ab-q neg-cr-h"), ct = el("span", "neg-cr-n"); hd.appendChild(el("span", null, "Destaques"));
        var ar = el("span", "neg-cr-ar"), sp = function (d) { var b = el("button"); b.type = "button"; b.setAttribute("aria-label", d < 0 ? "Anterior" : "Seguinte"); b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + (d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7") + '"/></svg>'; b.onclick = function () { var s0 = dv.querySelector(".neg-sl"); dv.scrollBy({ left: d * (s0 ? s0.offsetWidth + 10 : 200), behavior: "smooth" }) }; return b };
        if (dst.length > 1) { ar.appendChild(ct); ar.appendChild(sp(-1)); ar.appendChild(sp(1)); hd.appendChild(ar) }
        card.appendChild(hd);
        var dv = el("div", "neg-cr"), pts = el("div", "neg-cr-d");
        dst.forEach(function (d, k) {
          var sl = el("div", "neg-sl"); sl.appendChild(cartao(d[0], d[1], n));
          if (d[0].antigo) sl.appendChild(el("span", "neg-cr-tg", "Promoção"));
          if (!d[0].esgotado) { var pd = el("button", "neg-cr-pd", "Pedir"); pd.type = "button"; pd.onclick = function () { enviar("Quero 1 " + d[0].nome) }; sl.appendChild(pd) }
          dv.appendChild(sl); if (dst.length > 1) pts.appendChild(el("i", k ? "" : "a"));
        });
        var atualiza = function () { var s0 = dv.querySelector(".neg-sl"); if (!s0) return; var k = Math.min(dst.length - 1, Math.round(dv.scrollLeft / (s0.offsetWidth + 10))); ct.textContent = (k + 1) + " / " + dst.length; Array.prototype.forEach.call(pts.children, function (x, j) { x.className = j === k ? "a" : "" }) };
        dv.addEventListener("scroll", atualiza, { passive: true }); atualiza();
        card.appendChild(dv); if (dst.length > 1) card.appendChild(pts);
        if (dst.length > 1 && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) {
          var pausa = 0, parar = function () { pausa = Date.now() + 8000 };
          ["pointerdown", "touchstart", "wheel", "keydown"].forEach(function (ev) { dv.addEventListener(ev, parar, { passive: true }) });
          ar.addEventListener("pointerdown", parar);
          var giro = setInterval(function () {
            if (!dv.isConnected) { clearInterval(giro); return }
            if (document.hidden || Date.now() < pausa || dv.matches(":hover")) return;
            var s0 = dv.querySelector(".neg-sl"); if (!s0) return;
            var w = s0.offsetWidth + 10, k = Math.round(dv.scrollLeft / w), fim = dv.scrollLeft + dv.clientWidth >= dv.scrollWidth - 4;
            dv.scrollTo({ left: fim ? 0 : (k + 1) * w, behavior: "smooth" });
          }, 4000);
        }
      }
    }
    window.lumeDemoAdd = function () {
      var u = url(window.lumeDemo), at = card.querySelector(".neg-ab-at"); if (!u || !at || card.querySelector(".neg-demo")) return;
      var b = botao("Ver demo", u, false); b.className += " neg-demo"; at.appendChild(b);
    };
    window.lumeDemoAdd();
    window.lumeLandingAdd = function () {
      var c = typeof window.lumeLanding === "string" ? window.lumeLanding : "";
      if (!c || card.querySelector(".neg-landing") || typeof executarXlang !== "function") return;
      var sl = el("div", "neg-landing"); card.insertBefore(sl, card.firstChild);
      var bn = card.querySelector(".neg-ab-banner"); if (bn) bn.style.display = "none";
      executarXlang(sl, c);
    };
    window.lumeLandingAdd();
    function pr() {
      var tem = !!chat.querySelector(".msg.usuario");
      if (tem) { if (card.parentNode) card.parentNode.removeChild(card); return }
      if (card.parentNode !== chat || chat.firstChild !== card) chat.insertBefore(card, chat.firstChild);
    }
    pr(); new MutationObserver(pr).observe(chat, { childList: true });
    var nomeBarra = function () { var tt = document.querySelector("#statusbar .titulo"); if (tt && n.nome) tt.textContent = n.nome; if (n.nome) document.title = n.nome };
    nomeBarra(); [400, 1500, 4000].forEach(function (t) { setTimeout(nomeBarra, t) });
  }

  function iniciar() {
    var cfg = window.lumeConfig, bruto = cfg && cfg.negocio;
    if (!bruto || typeof bruto !== "object" || bruto.ativo === false) return;
    var n = ler(bruto), ar = window.arquivosBot || {}, k = Object.keys(ar).filter(function (x) { return x.split("/").pop() === n.catalogo })[0];
    var cats = lerCatalogo(k ? ar[k] : "", ar);
    if (!$("lume-negocio-css")) { var st = el("style"); st.id = "lume-negocio-css"; st.textContent = CSS; document.head.appendChild(st) } flat();
    document.documentElement.classList.add("neg-on");
    var bm = $("btn-menu"); if (bm) { bm.innerHTML = ic("painel"); bm.style.removeProperty("display"); var sb = $("statusbar"); if (sb && bm.parentNode !== sb) sb.appendChild(bm) }
    montar(n, cats);
    abertura(n, cats);
  }
  document.addEventListener("lume-config", iniciar);
  if (window.lumeConfig) iniciar();
  window.lumeNegocioFechar = fecharDetalhe;
  window.lumeNegocio = { enviar: enviar, cartao: cartao, ler: ler, lerCatalogo: lerCatalogo, aberto: aberto, detalhe: abrirDetalhe };
})();
