/* Opcoes clicaveis: transforma a lista numerada do menu do Lume em botoes. Ao tocar, envia o nome da opcao. */
(function(){
 var chat=document.getElementById("chat"),inp=document.getElementById("chat-input");
 if(!chat||!inp)return;
 var css=document.createElement("style");
 css.textContent=".opcoes-lume{display:flex;flex-direction:column;gap:8px;margin:10px 0}.opcao-lume{display:flex;gap:10px;align-items:center;text-align:left;border:1px solid var(--border,#444);background:transparent;color:inherit;border-radius:14px;padding:10px 14px;font:inherit;cursor:pointer}.opcao-lume:active{background:var(--bg3,rgba(127,127,127,.2))}.opcao-lume b{font-weight:600}.opcao-lume small{opacity:.7;display:block;font-size:.85em}.opcao-n{flex:none;width:24px;height:24px;border-radius:50%;border:1px solid var(--border,#666);display:flex;align-items:center;justify-content:center;font-size:.85em}.opcoes-lume.usado .opcao-lume{opacity:.5;pointer-events:none}";
 document.head.appendChild(css);
 function conv(no){
  if(!no||no.nodeType!==1)return;
  var ols=no.matches&&no.matches("ol")?[no]:[].slice.call(no.querySelectorAll?no.querySelectorAll("ol"):[]);
  ols.forEach(function(ol){
   if(ol.dataset.opc)return;
   var msg=ol.closest(".sistema,.msg,.mensagem")||ol.parentElement,t=(msg&&msg.textContent)||"";
   if(!/coisas que posso fazer|que tal fazermos|algo juntos/i.test(t))return;
   ol.dataset.opc="1";
   var box=document.createElement("div");box.className="opcoes-lume";
   [].slice.call(ol.children).forEach(function(li,i){
    var st=li.querySelector("strong,b"),nome=(st?st.textContent:li.textContent).trim(),resto=li.textContent.replace(nome,"").replace(/^[\s(]+|[\s)]+$/g,"");
    var b=document.createElement("button");b.type="button";b.className="opcao-lume";
    b.innerHTML='<span class="opcao-n">'+(i+1)+'</span><span><b></b><small></small></span>';
    b.querySelector("b").textContent=nome;b.querySelector("small").textContent=resto;
    b.onclick=function(){box.classList.add("usado");inp.value=nome;try{inp.dispatchEvent(new Event("input",{bubbles:true}))}catch(e){}if(typeof enviar==="function")enviar()};
    box.appendChild(b);
   });
   ol.replaceWith(box);
  });
 }
 new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(conv);if(m.target&&m.type==="characterData")conv(m.target.parentElement)})}).observe(chat,{childList:true,subtree:true});
 [].slice.call(chat.children).forEach(conv);
})();

/* Na app Android: o botao "+" ganha o item "Estudo" (exercicio do dia, lembrete diario, historico offline) */
(function(){
 var N=window.LumeNativo;
 if(!N||typeof N.abrirEstudo!=="function"||typeof window.lumeRegistarItem!=="function")return;
 window.lumeRegistarItem({nome:"Estudo",desc:"Exercício do dia, lembrete e histórico",cmd:["estudo","exercicio do dia","treino","lembrete","historico"],
  ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2z"/><path d="M22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z"/></svg>',
  abrir:function(){N.abrirEstudo()}});
})();

/* Na app Android: o botao "+" ganha o item "Projetos" (pastas de conversas e personalidades) */
(function(){
 var N=window.LumeNativo;
 if(!N||typeof N.abrirProjetos!=="function"||typeof window.lumeRegistarItem!=="function")return;
 window.lumeRegistarItem({nome:"Projetos",desc:"Pastas de conversas e personalidades",cmd:["projetos","pastas","organizar","faculdade","trabalho"],
  ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-8l-2-2H5a2 2 0 0 0-2 2z"/></svg>',
  abrir:function(){N.abrirProjetos()}});
})();

/* Na app Android: o botao "+" ganha o item "Jogos" (jogos prontos e jogos criados com o Lume) */
(function(){
 var N=window.LumeNativo;
 if(!N||typeof N.abrirJogos!=="function"||typeof window.lumeRegistarItem!=="function")return;
 window.lumeRegistarItem({nome:"Jogos",desc:"Jogos prontos e jogos criados com o Lume",cmd:["jogos","jogar","damas","jogo"],
  ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10a5 5 0 0 1 5 6v2a3 3 0 0 1-3 3l-2-3H7l-2 3a3 3 0 0 1-3-3v-2a5 5 0 0 1 5-6z"/><path d="M7 9.5v4M5 11.5h4"/><path d="M16 10h.01M18.5 12.5h.01"/></svg>',
  abrir:function(){N.abrirJogos()}});
})();

