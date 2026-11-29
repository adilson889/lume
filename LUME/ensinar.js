/* Lume - folha "Ensinar o Lume".
   Substitui a sequencia de mensagens do inicio ("escreve a pergunta" e depois "escreve a resposta") por uma
   folha com a pergunta e o editor da resposta, tudo num so ecra. O editor e o que ja existe (abrirEnsinar:
   formatacao, pre-visualizacao, limites, links aceites, nome do autor e envio ao servidor); aqui so se
   acrescenta o campo da pergunta, o rascunho e a confirmacao no chat. O caminho de ensinar a partir de uma
   resposta "Ainda nao sei" continua igual (editor dentro do chat).
   Chamada: window.iniciarEnsinar() (botao do inicio e menu). window.lumeFecharEnsinar() fecha a folha. */
(function(){
"use strict";
if(typeof MODO_REPO==="undefined"||!MODO_REPO||typeof abrirEnsinar!=="function")return;
var MIN_P=5,MAX_P=300,rascunho={p:"",r:""};

var css=document.createElement("style");
css.textContent=
"#folha-ens-fundo{position:fixed;inset:0;z-index:2500;background:rgba(0,0,0,.38);opacity:0;transition:opacity .2s}"+
"#folha-ens-fundo.aberta{opacity:1}"+
"#folha-ens{position:fixed;left:0;right:0;bottom:0;z-index:2501;max-height:92vh;overflow:auto;box-sizing:border-box;padding:12px 16px calc(18px + env(safe-area-inset-bottom));background:var(--bg2,var(--bg));color:var(--text);border:1px solid var(--border);border-bottom:0;border-radius:28px 28px 0 0;transform:translateY(100%);transition:transform .28s cubic-bezier(.32,.72,0,1)}"+
"#folha-ens.aberta{transform:none}"+
"#folha-ens .fe-topo{display:flex;align-items:center;gap:8px}"+
"#folha-ens .fe-topo h3{flex:1;margin:0;font-size:18px}"+
"#folha-ens .fe-x{border:0;background:transparent;color:var(--text);font-size:28px;line-height:1;padding:0 6px;cursor:pointer}"+
"#folha-ens .fe-sub{margin:4px 0 14px;font-size:14px;color:var(--muted)}"+
"#folha-ens label.fe-rot{display:flex;justify-content:space-between;font-size:14px;font-weight:700;margin:0 0 6px}"+
"#folha-ens label.fe-rot span{font-weight:400;color:var(--muted)}"+
"#folha-ens .fe-perg{width:100%;box-sizing:border-box;border:1px solid var(--border);border-radius:12px;background:var(--card);color:var(--text);font:inherit;font-size:15px;padding:11px 12px;outline:none;margin-bottom:14px}"+
"#folha-ens .fe-perg:focus{border-color:var(--muted)}"+
"#folha-ens .msg-ensinar{margin:0}"+
"#folha-ens .msg-ensinar>label:first-child{display:none}";
document.head.appendChild(css);

var folha=null,fundo=null,aberta=false;

function fechar(guardarRascunho){
 if(!folha)return;
 if(guardarRascunho!==false){
  var p=folha.querySelector(".fe-perg"),t=folha.querySelector(".ens-ta");
  rascunho={p:p?p.value:"",r:t?t.value:""};
 }
 var f=folha,g=fundo;folha=fundo=null;aberta=false;
 f.classList.remove("aberta");g.classList.remove("aberta");
 setTimeout(function(){f.remove();g.remove()},300);
}

function confirmar(pergunta,resposta){
 var corte=resposta.length>400?resposta.slice(0,400)+"...":resposta;
 var m=adicionarMensagem("Obrigado, já aprendi isto.\n\n**Pergunta:** "+pergunta+"\n\n**Resposta:**\n\n"+corte,"sistema",false);
 if(m&&m.nextElementSibling&&m.nextElementSibling.classList.contains("msg-acoes"))m.nextElementSibling.style.display="none";
 rascunho={p:"",r:""};
}

function abrirFolha(pergunta){
 if(aberta)return;aberta=true;
 fundo=document.createElement("div");fundo.id="folha-ens-fundo";fundo.addEventListener("click",function(){fechar()});
 folha=document.createElement("div");folha.id="folha-ens";folha.setAttribute("role","dialog");folha.setAttribute("aria-label","Ensinar o Lume");
 folha.innerHTML=
  '<div class="fe-topo"><h3>Ensinar o Lume</h3><button type="button" class="fe-x" aria-label="Fechar">×</button></div>'+
  '<p class="fe-sub">O que ensinares passa a servir para responder a perguntas parecidas.</p>'+
  '<label class="fe-rot" for="fe-perg">Pergunta</label>'+
  '<input id="fe-perg" class="fe-perg" type="text" maxlength="'+MAX_P+'" placeholder="Ex.: O que é uma variável?" autocomplete="off" enterkeyhint="next">'+
  '<label class="fe-rot">Resposta</label>'+
  '<div class="fe-corpo"><div class="usuario" hidden></div><div class="msg-acoes" hidden></div></div>';
 document.body.appendChild(fundo);document.body.appendChild(folha);
 var inp=folha.querySelector(".fe-perg"),q=folha.querySelector(".usuario"),acoes=folha.querySelector(".msg-acoes");
 inp.value=pergunta||rascunho.p;q.textContent=inp.value.trim();
 inp.addEventListener("input",function(){q.textContent=inp.value.trim()});
 inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();var t=folha.querySelector(".ens-ta");if(t)t.focus()}});
 folha.querySelector(".fe-x").addEventListener("click",function(){fechar()});
 abrirEnsinar(acoes,{
  validar:function(){
   var p=inp.value.trim();
   if(p.length<MIN_P){inp.focus();return"Escreve a pergunta (pelo menos "+MIN_P+" letras)"}
   return"";
  },
  aoEnviar:function(p,r){fechar(false);confirmar(p,r)}
 });
 var t=folha.querySelector(".ens-ta");
 if(t&&rascunho.r&&!pergunta){t.value=rascunho.r;t.dispatchEvent(new Event("input"))}
 requestAnimationFrame(function(){
  requestAnimationFrame(function(){
   if(!folha)return;
   folha.classList.add("aberta");fundo.classList.add("aberta");
   if(!inp.value)inp.focus();else if(t)t.focus();
  });
 });
}

window.iniciarEnsinar=function(pergunta){abrirFolha(typeof pergunta==="string"?pergunta:"")};
window.lumeFecharEnsinar=function(){if(!aberta)return false;fechar();return true};
})();
