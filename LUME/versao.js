/* Lume - aviso de nova versao na app (mobile.html).
   O mobile.html nao regista o service worker (sw.js), que e do PWA no navegador e e quem avisa no index.html,
   por isso aqui compara-se o ficheiro LUME/VERSION: guarda-se o valor ao abrir e volta-se a ler de tempos a
   tempos e quando a app volta ao primeiro plano. Se mudou, aparece um cartao com "Atualizar" (recarrega a
   pagina, que a Vercel serve sempre revalidada) e "Depois". Uma versao recusada nao volta a ser oferecida
   ate sair outra. */
(function(){
"use strict";
var atual=null,recusada=null,cartao=null,ultimo=0;

function ler(){
 return fetch("LUME/VERSION?_="+Date.now(),{cache:"no-store"})
  .then(function(r){return r.ok?r.text():null})
  .then(function(t){t=(t||"").trim();return/^[\w.\-]{1,20}$/.test(t)?t:null})
  .catch(function(){return null});
}
function fechar(){if(cartao){cartao.remove();cartao=null}}
function mostrar(v){
 fechar();
 var c=document.createElement("div");c.setAttribute("role","status");
 c.style.cssText="position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2600;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 14px;border-radius:16px;background:var(--card,#fff);color:var(--text,#111);border:1px solid var(--border,#ccc);box-shadow:0 6px 24px rgba(0,0,0,.22);font-size:14px";
 var t=document.createElement("span");t.style.cssText="flex:1 1 160px";t.textContent="Há uma nova versão do Lume ("+v+").";
 function botao(txt,forte,fn){
  var b=document.createElement("button");b.type="button";b.textContent=txt;
  b.style.cssText="border:0;border-radius:12px;padding:9px 14px;font:inherit;font-weight:600;cursor:pointer;"+(forte?"background:var(--text,#111);color:var(--bg,#fff)":"background:transparent;color:var(--text,#111)");
  b.addEventListener("click",fn);return b;
 }
 c.appendChild(t);
 c.appendChild(botao("Depois",false,function(){recusada=v;fechar()}));
 c.appendChild(botao("Atualizar",true,function(){fechar();location.reload()}));
 document.body.appendChild(c);cartao=c;
}
function verificar(){
 ultimo=Date.now();
 ler().then(function(v){
  if(!v)return;
  if(atual===null){atual=v;return}
  if(v!==atual&&v!==recusada&&!cartao)mostrar(v);
 });
}

setTimeout(verificar,3000);
setInterval(verificar,30*60*1000);
document.addEventListener("visibilitychange",function(){
 if(!document.hidden&&Date.now()-ultimo>5*60*1000)verificar();
});
})();
