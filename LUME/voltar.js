/* Lume - botao Voltar da app Android.
   A app (MainActivity.onBackPressed) pergunta primeiro a pagina: window.lumeVoltar() fecha a camada que
   estiver por cima e devolve true; se nao houver nada para fechar, devolve false e a app segue (volta no
   historico ou sai). Assim o Voltar nunca sai da app enquanto houver um ecra ou janela aberta por cima do chat.
   As camadas estao pela ordem em que aparecem por cima umas das outras. Cada uma e verificada por si, para
   uma falha numa nao impedir as outras. */
(function(){
"use strict";
function el(i){return document.getElementById(i)}
function aberta(i){var e=el(i);return!!(e&&e.classList.contains("aberta"))}

var camadas=[
 function(){return!!(window.lumeNegocioFechar&&window.lumeNegocioFechar())},
 /* Biblioteca (item aberto e depois a propria Biblioteca) */
 function(){return!!(window.lumeBibliotecaFechar&&window.lumeBibliotecaFechar())},
 /* editor de projetos e resultado de um ficheiro .xl */
 function(){var P=window.lumeProjeto;return!!(P&&P.voltar&&P.voltar())},
 /* editor de um so ficheiro (cores, codigo, sites) */
 function(){return!!(window.lumeEditorFechar&&window.lumeEditorFechar())},
 /* resultado de codigo a correr */
 function(){var o=el("exec-ov");if(!o)return false;var b=o.querySelector(".exec-topo button");if(b)b.click();else o.remove();return true},
 /* janelas de aviso, confirmacao, renomear e codigo */
 function(){var m=el("modal-overlay");if(!m||!m.classList.contains("show"))return false;fecharModal();return true},
 /* folha Ensinar o Lume */
 function(){return!!(window.lumeFecharEnsinar&&window.lumeFecharEnsinar())},
 /* painel */
 function(){var p=el("painel");if(!p)return false;var x=p.querySelector(".painel-x");if(x)x.click();else p.remove();return true},
 /* folhas por baixo: modelos, pensamentos, menu da conversa */
 function(){if(!aberta("folha-modelos"))return false;fecharFolhaModelos();return true},
 function(){if(!aberta("folha-pens"))return false;fecharPensamentos();return true},
 function(){if(!el("menu-conv"))return false;fecharMenuConversa();return true},
 /* barra lateral: selecao de conversas, definicoes, a propria barra */
 function(){if(typeof modoSelecao!=="undefined"&&modoSelecao){sairSelecao();return true}return false},
 function(){if(typeof sidebar!=="undefined"&&sidebar.classList.contains("defs")){fecharDefinicoes();return true}return false},
 function(){if(typeof sidebar!=="undefined"&&sidebar.classList.contains("show")){fecharSidebar();return true}return false}
];

window.lumeVoltar=function(){
 for(var i=0;i<camadas.length;i++){
  try{if(camadas[i]())return true}catch(e){}
 }
 return false;
};
})();
