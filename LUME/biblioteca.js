/* Lume - Biblioteca: duas abas.
   Galeria: tudo o que o Lume mostrou de visual (desenhos, imagens, graficos, tabelas e formulas), em cards.
   Historico: o que pediste, por data; cada entrada abre a conversa ou reenvia o pedido.
   Usa as conversas que o chat ja guarda (lerConversas) e o mesmo desenho das mensagens (DOMPurify, KaTeX, XLang).
   Na app Android abre-se numa Activity propria (window.LumeNativo.abrirBiblioteca); la dentro corre em modo
   "standalone" (#biblioteca) e fala com a app por window.LumeBiblioteca. */
(function(){
"use strict";
var LOTE=12,aba="galeria",filtro="todos",pesquisa="",nGal=LOTE,nHist=40,standalone=false,raiz=null,ver=null;

function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function toast(m){try{mostrarToast(m)}catch(e){}}
function norm(t){return String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")}
function ponte(){return window.LumeBiblioteca||null}

/* ---------- dados ---------- */
function conversas(){try{return typeof lerConversas==="function"?lerConversas():[]}catch(e){return[]}}

function tipoVisual(m){
 if(!m||m.tipo!=="sistema")return null;
 var h=typeof m.html==="string"?m.html:"",t=m.texto||"";
 if(/<svg[\s>]/i.test(h))return "Desenho";
 if(/<img[\s>]/i.test(h))return "Imagem";
 if(/text\/xlang/i.test(h))return /grafic|plot/i.test(h)?"Gráfico":/tabela|<array/i.test(h)?"Tabela":"Visual";
 if(/data-tex=|class="lume-math"/.test(h)||/\$\$[\s\S]+?\$\$|\\begin\{/.test(t))return "Fórmula";
 return null;
}

function pedidoAnterior(ms,i){
 for(var k=i-1;k>=0;k--)if(ms[k]&&ms[k].tipo==="usuario"&&ms[k].texto)return ms[k].texto;
 return "";
}

function itensGaleria(){
 var r=[];
 conversas().forEach(function(c){
  var ms=c.mensagens||[];
  for(var i=ms.length-1;i>=0;i--){
   var t=tipoVisual(ms[i]);
   if(t)r.push({conv:c,m:ms[i],tipo:t,pedido:pedidoAnterior(ms,i)||c.titulo||"",data:c.criada});
  }
 });
 return r;
}

function itensHistorico(){
 var r=[];
 conversas().forEach(function(c){
  var ms=c.mensagens||[];
  for(var i=ms.length-1;i>=0;i--){
   if(ms[i]&&ms[i].tipo==="usuario"&&ms[i].texto&&ms[i].texto.trim())r.push({conv:c,texto:ms[i].texto.trim(),data:c.criada});
  }
 });
 return r;
}

function dia(iso){var d=new Date(iso);return isNaN(d)?null:d}
function rotuloDia(iso){
 var d=dia(iso);if(!d)return "Sem data";
 var h=new Date(),a=new Date(h.getFullYear(),h.getMonth(),h.getDate()),b=new Date(d.getFullYear(),d.getMonth(),d.getDate()),n=Math.round((a-b)/864e5);
 if(n===0)return "Hoje";if(n===1)return "Ontem";
 var p=function(x){return(x<10?"0":"")+x};
 return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear();
}

/* ---------- desenho de uma mensagem (igual ao do chat) ---------- */
function desenhar(m,no){
 var o=typeof m.html==="string"?m.html:null,e=m.texto||"",xl=[];
 try{if(o&&typeof fixarVariaveisXlang==="function")o=fixarVariaveisXlang(o)}catch(_){}
 if(o)o=o.replace(/<script\s+type=["']text\/xlang["']\s*>([\s\S]*?)<\/script>/gi,function(_,c){
  try{xl.push(typeof injetarVariaveisXlang==="function"?injetarVariaveisXlang(c):c)}catch(x){xl.push(c)}
  return '<div data-xlang-slot="'+(xl.length-1)+'"></div>';
 });
 no.classList.add("msg","sistema","markdown");
 try{
  var perm=typeof HTML_PERMITIDO!=="undefined"?HTML_PERMITIDO:undefined;
  if(o&&window.DOMPurify)no.innerHTML=DOMPurify.sanitize(o,perm);
  else if(window.marked&&window.DOMPurify)no.innerHTML=DOMPurify.sanitize(marked.parse(e),perm);
  else no.textContent=e;
 }catch(x){no.textContent=e}
 try{if(window.lumeMath)lumeMath(no)}catch(_){}
 xl.forEach(function(c,i){var s=no.querySelector('[data-xlang-slot="'+i+'"]');if(s){try{executarXlang(s,c)}catch(_){}}});
}

/* ---------- copiar e partilhar ---------- */
var SETA='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5L8 12l7 7"/></svg>';
function conteudo(it,no){
 if(it.tipo==="Fórmula"){
  var f=[].map.call(no.querySelectorAll("[data-tex]"),function(x){return x.getAttribute("data-tex")}).filter(Boolean);
  if(!f.length)f=((it.m.texto||"").match(/\$\$[\s\S]+?\$\$/g)||[]).map(function(s){return s.replace(/^\$\$|\$\$$/g,"").trim()});
  if(f.length)return f.join("\n");
 }
 if(it.tipo==="Desenho"){var s=no.querySelector("svg");if(s)return s.outerHTML}
 return String(it.m.texto||no.innerText||"").trim();
}
function copiar(t){
 function ok(){toast("Copiado")}
 function fb(){var a=el("textarea");a.value=t;a.style.cssText="position:fixed;opacity:0;top:0";document.body.appendChild(a);a.select();try{document.execCommand("copy");ok()}catch(e){toast("Não consegui copiar")}a.remove()}
 try{if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(ok,fb);return}}catch(e){}
 fb();
}
function carregarH2C(cb){
 if(window.html2canvas)return cb();
 var sc=el("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
 sc.onload=cb;sc.onerror=function(){cb(true)};document.head.appendChild(sc);
}
function guardarTexto(n,t,m){
 var P=ponte();
 try{
  if(P&&P.guardarFicheiro){P.guardarFicheiro(n,t,m);return}
  if(window.baixarFicheiro){window.baixarFicheiro(n,t,m);return}
 }catch(e){}
 try{var b=new Blob([t],{type:m+";charset=utf-8"}),a=el("a");a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove()}catch(e){toast("Não consegui baixar")}
}
/* Baixar: o cartao limpo como imagem PNG (desenhos ficam em SVG) */
function baixar(it,no){
 var base="lume-"+it.tipo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 if(it.tipo==="Desenho"){guardarTexto(base+".svg",conteudo(it,no),"image/svg+xml");return}
 toast("A preparar imagem...");
 carregarH2C(function(falhou){
  if(falhou||!window.html2canvas){guardarTexto(base+".txt",conteudo(it,no),"text/plain");return}
  var cs=getComputedStyle(document.documentElement),fundo=(cs.getPropertyValue("--bg")||"").trim()||"#000";
  window.html2canvas(no,{backgroundColor:fundo,scale:2,useCORS:true}).then(function(cv){
   var url=cv.toDataURL("image/png"),b64=url.split(",")[1],N=window.LumeNativo;
   if(N&&N.guardarImagem){try{N.guardarImagem(base+".png",b64);return}catch(e){}}
   var a=el("a");a.href=url;a.download=base+".png";document.body.appendChild(a);a.click();a.remove();
  }).catch(function(){guardarTexto(base+".txt",conteudo(it,no),"text/plain")});
 });
}
function partilhar(it,no){
 var t=conteudo(it,no);
 try{
  if(it.tipo==="Desenho"&&window.File&&navigator.canShare){
   var f=new File([t],"desenho.svg",{type:"image/svg+xml"});
   if(navigator.canShare({files:[f]})){navigator.share({files:[f],title:"Lume"}).catch(function(){});return}
  }
  if(navigator.share){navigator.share({text:t,title:"Lume"}).catch(function(){});return}
 }catch(e){}
 copiar(t);
}

/* ---------- estilos ---------- */
function estilos(){
 if(document.getElementById("bib-css"))return;
 var s=el("style");s.id="bib-css";
 s.textContent="#bib{position:fixed;inset:0;z-index:10000;background:var(--bg);color:var(--text);display:flex;flex-direction:column;font-size:15px}"
 +"#bib .bib-topo{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 6px}"
 +"#bib .bib-x,#bib-ver .bib-x{border:0;background:transparent;color:var(--text);display:flex;align-items:center;justify-content:center;width:40px;height:40px;padding:0;border-radius:50%;cursor:pointer}"
 +"#bib .bib-tit,#bib-ver .bib-tit{font-size:18px;font-weight:600;flex:1}"
 +"#bib .bib-abas{display:flex;gap:6px;padding:4px 12px 8px}"
 +"#bib .bib-aba{flex:1;border:1px solid var(--border);background:transparent;color:var(--text);border-radius:999px;padding:8px 0;font:inherit;cursor:pointer}"
 +"#bib .bib-aba.on{background:var(--r);color:var(--on);border-color:var(--r)}"
 +"#bib .bib-corpo{flex:1;overflow-y:auto;padding:4px 12px calc(env(safe-area-inset-bottom,0px) + 24px)}"
 +"#bib .bib-chips{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 10px}"
 +"#bib .bib-chip{border:1px solid var(--border);background:transparent;color:var(--muted);border-radius:999px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer}"
 +"#bib .bib-chip.on{color:var(--text);border-color:var(--text)}"
 +"#bib .bib-grelha{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}"
 +"#bib .bib-card{border:1px solid var(--border);background:var(--card);border-radius:16px;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;text-align:left;color:inherit;font:inherit;padding:0}"
 +"#bib .bib-card:active{background:var(--bg3)}"
 +"#bib .bib-prev{height:150px;overflow:hidden;position:relative;pointer-events:none;padding:6px}"
 +"#bib .bib-prev .msg{max-width:none!important;margin:0!important;padding:0!important;background:transparent!important;font-size:13px;transform:scale(.9);transform-origin:top left;width:111%}"
 +"#bib .bib-prev:after{content:'';position:absolute;left:0;right:0;bottom:0;height:34px;background:linear-gradient(transparent,var(--card))}"
 +"#bib .bib-rod{padding:8px 10px 10px;border-top:1px solid var(--border)}"
 +"#bib .bib-tipo{font-size:11px;letter-spacing:.5px;text-transform:uppercase;color:var(--muted)}"
 +"#bib .bib-pedido{font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px}"
 +"#bib .bib-mais{display:block;margin:14px auto 0;border:1px solid var(--border);background:transparent;color:var(--text);border-radius:999px;padding:8px 22px;font:inherit;cursor:pointer}"
 +"#bib .bib-vazio{color:var(--muted);text-align:center;padding:40px 18px;line-height:1.5}"
 +"#bib .bib-busca{width:100%;box-sizing:border-box;border:1px solid var(--border);background:var(--bg3);color:var(--text);border-radius:12px;padding:10px 12px;font:inherit;margin-bottom:8px}"
 +"#bib .bib-dia{font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:var(--muted);padding:12px 4px 6px}"
 +"#bib .bib-ent{border:1px solid var(--border);background:var(--card);border-radius:14px;padding:10px 12px;margin-bottom:8px}"
 +"#bib .bib-ent-t{font-size:15px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}"
 +"#bib .bib-ent-c,#bib-ver .bib-ent-c{font-size:12px;color:var(--muted);margin-top:2px}"
 +"#bib .bib-ent-b{display:flex;gap:8px;margin-top:8px}"
 +"#bib .bib-b,#bib-ver .bib-b{border:1px solid var(--border);background:transparent;color:var(--text);border-radius:999px;padding:6px 14px;font:inherit;font-size:13px;cursor:pointer}"
 +"#bib .bib-b.p,#bib-ver .bib-b.p{background:var(--r);color:var(--on);border-color:var(--r)}"
 +"#bib-ver{position:fixed;inset:0;z-index:10010;background:var(--bg);color:var(--text);display:flex;flex-direction:column}"
 +"#bib-ver .bib-topo{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 6px}"
 +"#bib-ver .bib-corpo{flex:1;overflow:auto;padding:8px 14px calc(env(safe-area-inset-bottom,0px) + 24px)}"
 +"#bib-ver .bib-acoes{display:flex;gap:8px;padding:8px 14px calc(env(safe-area-inset-bottom,0px) + 12px);border-top:1px solid var(--border)}"
 +"#bib-ver .bib-acoes .bib-b{flex:1;padding:10px 0;font-size:15px}";
 document.head.appendChild(s);
}

/* ---------- ecra ---------- */
function abrir(opc){
 estilos();
 if(raiz){desenharEcra();return}
 standalone=!!(opc&&opc.standalone);
 try{if(typeof fecharSidebar==="function")fecharSidebar()}catch(_){}
 raiz=el("div");raiz.id="bib";raiz.setAttribute("role","dialog");raiz.setAttribute("aria-label","Biblioteca");
 document.body.appendChild(raiz);
 desenharEcra();
}

function fechar(){
 if(ver){ver.remove();ver=null}
 if(raiz){raiz.remove();raiz=null}
 if(standalone&&ponte()&&ponte().fechar){try{ponte().fechar()}catch(_){}}
}

function desenharEcra(){
 var salto=raiz.querySelector(".bib-corpo"),pos=salto?salto.scrollTop:0;
 raiz.innerHTML="";
 var topo=el("div","bib-topo"),x=el("button","bib-x");x.innerHTML=SETA;x.type="button";x.setAttribute("aria-label","Voltar");x.onclick=fechar;
 topo.appendChild(x);topo.appendChild(el("div","bib-tit","Biblioteca"));raiz.appendChild(topo);
 var abas=el("div","bib-abas");
 [["galeria","Galeria"],["historico","Histórico"]].forEach(function(a){
  var b=el("button","bib-aba"+(aba===a[0]?" on":""),a[1]);b.type="button";
  b.onclick=function(){aba=a[0];desenharEcra()};abas.appendChild(b);
 });
 raiz.appendChild(abas);
 var corpo=el("div","bib-corpo");raiz.appendChild(corpo);
 if(aba==="galeria")desenharGaleria(corpo);else desenharHistorico(corpo);
 corpo.scrollTop=pos;
}

function desenharGaleria(corpo){
 var todos=itensGaleria();
 if(!todos.length){
  corpo.appendChild(el("div","bib-vazio","Ainda não há desenhos, gráficos ou fórmulas.\nPede, por exemplo: «desenha o gráfico de y = x^2 - 4x + 3» ou «deriva x^2*sen(x)»."));
  corpo.firstChild.style.whiteSpace="pre-line";return;
 }
 var tipos=[];todos.forEach(function(i){if(tipos.indexOf(i.tipo)<0)tipos.push(i.tipo)});
 if(tipos.indexOf(filtro)<0&&filtro!=="todos")filtro="todos";
 if(tipos.length>1){
  var chips=el("div","bib-chips");
  ["todos"].concat(tipos).forEach(function(t){
   var b=el("button","bib-chip"+(filtro===t?" on":""),t==="todos"?"Tudo":t);b.type="button";
   b.onclick=function(){filtro=t;nGal=LOTE;desenharEcra()};chips.appendChild(b);
  });
  corpo.appendChild(chips);
 }
 var lista=todos.filter(function(i){return filtro==="todos"||i.tipo===filtro});
 var g=el("div","bib-grelha");corpo.appendChild(g);
 lista.slice(0,nGal).forEach(function(it){
  var c=el("button","bib-card");c.type="button";
  var p=el("div","bib-prev"),m=el("div");p.appendChild(m);
  var r=el("div","bib-rod");r.appendChild(el("div","bib-tipo",it.tipo));r.appendChild(el("div","bib-pedido",it.pedido||"(sem pedido)"));
  c.appendChild(p);c.appendChild(r);c.onclick=function(){abrirItem(it)};g.appendChild(c);
  desenhar(it.m,m);
 });
 if(lista.length>nGal){
  var mais=el("button","bib-mais","Ver mais ("+(lista.length-nGal)+")");mais.type="button";
  mais.onclick=function(){nGal+=LOTE;desenharEcra()};corpo.appendChild(mais);
 }
}

function abrirItem(it){
 if(ver)ver.remove();
 ver=el("div");ver.id="bib-ver";
 var topo=el("div","bib-topo"),x=el("button","bib-x");x.innerHTML=SETA;x.type="button";x.setAttribute("aria-label","Voltar");x.onclick=fecharItem;
 topo.appendChild(x);topo.appendChild(el("div","bib-tit",it.tipo));ver.appendChild(topo);
 var corpo=el("div","bib-corpo"),no=el("div");no.style.cssText="padding:14px;display:inline-block;min-width:100%;box-sizing:border-box";corpo.appendChild(no);
 var info=el("div","bib-ent-c",it.pedido||"");info.style.marginBottom="8px";corpo.insertBefore(info,no);
 ver.appendChild(corpo);
 var ac=el("div","bib-acoes"),bc=el("button","bib-b p","Baixar"),bp=el("button","bib-b","Partilhar");
 bc.type=bp.type="button";
 bc.onclick=function(){baixar(it,no)};
 bp.onclick=function(){partilhar(it,no)};
 ac.appendChild(bc);ac.appendChild(bp);ver.appendChild(ac);
 document.body.appendChild(ver);
 desenhar(it.m,no);
}
function fecharItem(){if(ver){ver.remove();ver=null}}

function desenharHistorico(corpo){
 var b=el("input","bib-busca");b.type="search";b.placeholder="Pesquisar nos teus pedidos";b.value=pesquisa;
 corpo.appendChild(b);
 var lista=el("div");corpo.appendChild(lista);
 function pintar(){
  lista.innerHTML="";
  var q=norm(pesquisa),todos=itensHistorico().filter(function(i){return !q||norm(i.texto).indexOf(q)>=0});
  if(!todos.length){lista.appendChild(el("div","bib-vazio",q?"Nenhum pedido encontrado.":"Ainda não fizeste nenhum pedido."));return}
  var ultimo=null;
  todos.slice(0,nHist).forEach(function(it){
   var r=rotuloDia(it.data);
   if(r!==ultimo){lista.appendChild(el("div","bib-dia",r));ultimo=r}
   var e=el("div","bib-ent");
   e.appendChild(el("div","bib-ent-t",it.texto));
   e.appendChild(el("div","bib-ent-c",it.conv.titulo||"Conversa"));
   var bs=el("div","bib-ent-b"),a=el("button","bib-b","Abrir conversa"),re=el("button","bib-b p","Reenviar");
   a.type=re.type="button";
   a.onclick=function(){abrirConversaDe(it.conv.id)};
   re.onclick=function(){reenviar(it.texto)};
   bs.appendChild(a);bs.appendChild(re);e.appendChild(bs);lista.appendChild(e);
  });
  if(todos.length>nHist){
   var m=el("button","bib-mais","Ver mais ("+(todos.length-nHist)+")");m.type="button";
   m.onclick=function(){nHist+=40;pintar()};lista.appendChild(m);
  }
 }
 b.oninput=function(){pesquisa=b.value;nHist=40;pintar()};
 pintar();
}

/* ---------- ligacao ao chat ---------- */
function abrirConversaDe(id){
 if(standalone&&ponte()&&ponte().abrirConversa){try{ponte().abrirConversa(String(id))}catch(_){}return}
 fechar();
 try{abrirConversa(id)}catch(_){}
}
function reenviar(t){
 if(standalone&&ponte()&&ponte().reenviar){try{ponte().reenviar(String(t))}catch(_){}return}
 fechar();
 try{inputEl.value=t;if(typeof ajustarAltura==="function")ajustarAltura();enviar()}catch(_){}
}

/* devolve true se fechou alguma coisa (usado pelo botao Voltar do telemovel) */
window.lumeBibliotecaFechar=function(){
 if(ver){fecharItem();return true}
 if(raiz){fechar();return true}
 return false;
};
window.lumeAbrirBiblioteca=function(){
 var N=window.LumeNativo;
 if(N&&typeof N.abrirBiblioteca==="function"){N.abrirBiblioteca();return}
 abrir({standalone:false});
};

/* item no botao "+" */
if(typeof window.lumeRegistarItem==="function"){
 window.lumeRegistarItem({nome:"Biblioteca",desc:"Desenhos, gráficos, fórmulas e o teu histórico",
  cmd:["biblioteca","galeria","desenhos","formulas","graficos","meu historico","os meus pedidos"],
  ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg>',
  abrir:window.lumeAbrirBiblioteca});
}

/* dentro da Activity da app: abre logo a Biblioteca, avisa a cor do tema e que ja pode mostrar */
if(ponte()&&/#biblioteca/.test(location.hash)){
 var inicio=function(){
  abrir({standalone:true});
  try{
   var d=document.documentElement,c=(getComputedStyle(d).getPropertyValue("--bg")||"").trim();
   if(!/^#[0-9a-f]{6}$/i.test(c))c=d.classList.contains("tema-escuro")?"#000000":"#FFFFFF";
   if(ponte().definirTema)ponte().definirTema(c,d.classList.contains("tema-escuro"));
   if(ponte().pronto)requestAnimationFrame(function(){ponte().pronto()});
  }catch(_){}
 };
 if(document.readyState==="complete")inicio();else window.addEventListener("load",inicio);
}
})();
