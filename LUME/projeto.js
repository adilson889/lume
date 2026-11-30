/* Lume - pedidos sobre projetos (lado do chat).
   Entende frases para criar, abrir e editar projetos e responde com window.LumeProjetoChat.responder(q),
   que o despachante chama antes do gerador de codigo. Devolve null quando a frase nao e sobre projetos,
   para o Lume seguir o caminho normal. Os dados vivem nos modulos XLang xlang-projeto e xlang-editar
   (carregados por LUME/editor/lume-projeto.js); este ficheiro so interpreta a frase.
   Frases: "cria um projeto loja", "abre o projeto loja", "lista os projetos", "cria um exemplo",
   "cria o ficheiro app.xl", "escreve em app.xl: <texto>", "mostra app.xl", "lista os ficheiros",
   "troca 'ola' por 'bom dia' em app.xl", "procura total nos ficheiros", "desfaz app.xl",
   "corre app.xl", "abre o ficheiro app.xl", e codigo TypeScript gerado pelo Lume:
   "cria o ficheiro alunos.ts com uma lista notas com 10, 12 e 15" e "acrescenta em alunos.ts uma funcao dobro que calcula o dobro de a". */
(function(){
"use strict";
var EXEMPLO="<program>\n  <var name=\"nome\" value=\"'Mundo'\"></var>\n  <print>Ola, {nome}!</print>\n</program>\n";

/* sem acentos e em minusculas, sem mudar o comprimento (para cortar o texto original pelas mesmas posicoes) */
function nz(t){return String(t).replace(/[À-ſ]/g,function(c){var d=c.normalize("NFD").charAt(0);return d||c}).toLowerCase()}
function P(){return window.lumeProjeto||null}
function ok(texto,html,etapas){return{texto:texto,html:html||"",etapas:etapas||[]}}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function cartao(nome,n){return'<div class="lume-proj" data-proj="'+esc(nome)+'" data-n="'+n+'"></div>'}
function cerca(txt,lang){var f="```";return f+(lang||"")+"\n"+txt.replace(/\n$/,"")+"\n"+f}

function caminhoDe(n,q){
 var m=/(?:^|[\s"'`(])([\w\-]+(?:\/[\w\-.]+)*\.[a-z0-9]{1,5})(?=$|[\s"'`:,)])/.exec(n);
 if(!m)return"";
 var i=m.index+m[0].indexOf(m[1]);return q.slice(i,i+m[1].length);
}
function nomeProjeto(n,q){
 var m=/\bprojeto\b\s*(?:chamado|de nome|com o nome|com nome|:)?\s*(?:o |a )?/.exec(n);
 if(!m)return"";
 var ini=m.index+m[0].length,resto=n.slice(ini),fim=resto.search(/\s+(com|e|para|que|onde|agora)\b|[.,;!?]/);
 var nome=q.slice(ini,fim<0?q.length:ini+fim).replace(/["'`]/g,"").trim();
 return /^[\w\- ]{1,40}$/.test(nome)?nome:"";
}
function depoisDeDoisPontos(q){
 var i=q.indexOf(":");if(i<0)return null;
 var t=q.slice(i+1).replace(/^\s*\n?/,"");
 var f=/^```[\w-]*\n([\s\S]*?)\n?```\s*$/.exec(t);
 return(f?f[1]:t).replace(/\s+$/,"")+"\n";
}
function semProjeto(){return ok("Ainda não há um projeto aberto. Diz «cria um projeto» com um nome, ou «abre o projeto» com o nome dele.")}
function erro(e){return ok(String(e&&e.message||e).replace(/^[A-Za-z]+: /,"").replace(/^./,function(c){return c.toUpperCase()}))}

var pendNome=0;
/* "cria o ficheiro X.ts com <pedido>" ou "acrescenta em X.ts <pedido>": o Lume gera o codigo com o gerador de
   LUME/codigo/ (TypeScript). Com dois pontos logo a seguir ao ficheiro o texto e escrito tal como esta.
   Devolve {modo:"criar"|"acrescentar",pedidos:[...]} ou null. */
function geracaoPedida(n,q,caminho){
 var i=n.indexOf(caminho.toLowerCase());if(i<0)return null;
 var antes=n.slice(0,i),resto=q.slice(i+caminho.length);
 if(/^\s*:/.test(resto))return null;
 var criar=/\b(cria|criar|crie|faz|fazer|gera|gerar|novo|nova)\b/.test(antes)&&/\b(ficheiro|arquivo)\b/.test(antes);
 var acrescentar=/\b(acrescenta|acrescentar|adiciona|adicionar|junta|juntar|escreve|escrever|gera|gerar|coloca|colocar)\b/.test(antes);
 if(!criar&&!acrescentar)return null;
 var corpo=resto.replace(/^\s*(?:com|que tenha|que tem|para)\s*:?\s*/i,"").trim();
 if(!corpo)return null;
 var linhas=corpo.split(/\n|;/).map(function(x){return x.replace(/^\s*(e|depois)\s+/i,"").trim()}).filter(Boolean);
 if(!linhas.length||linhas.length>12)return null;
 var pedidos=linhas.map(function(l){return/^(cria|criar|crie|declara|declarar|define|definir|faz|fazer|gera|gerar|escreve|escrever)\b/i.test(l)?l:"cria "+l});
 return{modo:criar&&!/\b(acrescenta|acrescentar|adiciona|adicionar|junta|juntar)\b/.test(antes)?"criar":"acrescentar",pedidos:pedidos};
}
function nomesDeclarados(codigo){
 var v=[],re=/^(?:export\s+)?(?:const|let|function|interface|type|class)\s+([A-Za-z_$][\w$]*)/gm,m;
 while((m=re.exec(codigo)))v.push(m[1]);
 return v;
}
function gerarNoFicheiro(PR,caminho,g){
 if(!/\.ts$/i.test(caminho))return ok("Por agora só gero código TypeScript. Usa um ficheiro com a extensão .ts, por exemplo «alunos.ts».");
 var G=window.LumeCodigoChat;
 if(!G)return ok("O gerador de código ainda não está disponível. Tenta outra vez daqui a um instante.");
 var existe=PR.existe(caminho);
 if(g.modo==="criar"&&existe)return ok("«"+caminho+"» já existe. Para juntar código diz «acrescenta em "+caminho+"» e o pedido.");
 var base=existe?PR.ler(caminho):"",blocos=[],etapas=[],vistos=nomesDeclarados(base);
 for(var i=0;i<g.pedidos.length;i++){
  var r=null;try{r=G.responder(g.pedidos[i])}catch(e){r=null}
  if(!r)return ok("Não percebi o pedido «"+g.pedidos[i].replace(/^cria /,"")+"». Não escrevi nada no ficheiro. Diz, por exemplo, «uma lista notas com 10, 12 e 15» ou «uma função dobro que calcula o dobro de a».");
  var m=/^```ts\n([\s\S]*?)\n```$/.exec(r.texto||"");
  if(!m)return ok((r.texto||"Não consegui gerar esse código.")+"\n\nNão escrevi nada no ficheiro.");
  var nomes=nomesDeclarados(m[1]);
  for(var k=0;k<nomes.length;k++){
   if(vistos.indexOf(nomes[k])>=0)return ok("«"+nomes[k]+"» já está declarado em «"+caminho+"». Usa outro nome. Não escrevi nada no ficheiro.");
   vistos.push(nomes[k]);
  }
  blocos.push(m[1]);
  (r.etapas||[]).forEach(function(e){if(etapas.length<4)etapas.push(e)});
 }
 var novo=blocos.join("\n\n")+"\n";
 var texto=existe&&base.trim()?base.replace(/\n*$/,"\n\n")+novo:novo;
 PR.escrever(caminho,texto);PR.abrirFicheiro(caminho);
 return ok((existe?"Acrescentei ao «":"Criei o «")+caminho+"» ("+blocos.length+(blocos.length===1?" bloco":" blocos")+") no projeto «"+PR.atual()+"»:\n\n"+cerca(novo,"ts"),cartao(PR.atual(),PR.ficheiros().length),etapas);
}

async function responder(q){
 q=String(q||"").trim();
 if(!q||q.length>4000)return null;
 if(pendNome){var _ag=Date.now()-pendNome<180000;pendNome=0;if(_ag&&/^[\w\- ]{1,40}$/.test(q)&&!/\b(projeto|ficheiro|arquivo)\b/i.test(q))q="cria um projeto "+q}
 var n=nz(q),L=P();
 var fala=/\b(projetos?|ficheiros?|arquivos?)\b/.test(n)||(/\bexemplo\b/.test(n)&&!!(window.XLangProjeto&&window.XLangProjeto.atual()));
 var caminho=caminhoDe(n,q);
 if(!L||(!fala&&!caminho))return null;
 var verbo=function(r){return new RegExp("\\b("+r+")\\b").test(n)};
 try{
  /* ---- projetos ---- */
  if(/\bprojetos\b/.test(n)&&verbo("lista|listar|mostra|mostrar|quais|ver|tenho|meus")&&!/\bficheiros?\b/.test(n)){
   var l=await L.lista();
   return ok(l.length?"Os teus projetos: "+l.join(", ")+".":"Ainda não tens projetos. Diz «cria um projeto» com um nome.");
  }
  if(/\bprojeto\b/.test(n)&&(verbo("cria|criar|crie|faz|fazer|inicia")||/\bnovo projeto\b/.test(n))&&!verbo("abre|abrir|abra")&&!/\b(ficheiro|arquivo)\b/.test(n)&&!/\bexemplo\b/.test(n)){
   var nm=nomeProjeto(n,q);
   if(!nm){pendNome=Date.now();return ok("Que nome queres dar ao projeto? Usa letras, números, espaços ou hífens, até 40 caracteres.")}
   var ex=await L.lista();
   if(ex.indexOf(nm)>=0)return ok("O projeto «"+nm+"» já existe. Diz «abre o projeto "+nm+"» para o usares.");
   await L.criar(nm);window.XLangProjeto.abrir(nm);
   return ok("Criei o projeto «"+nm+"» e deixei-o aberto. Toca no cartão para abrir o editor.",cartao(nm,0),["Criei o projeto vazio."]);
  }
  if(/\bprojeto\b/.test(n)&&verbo("abre|abrir|abra|usa|usar|entra|muda")&&!/\b(ficheiro|arquivo)\b/.test(n)){
   var nome=nomeProjeto(n,q);
   if(!nome)return ok("Qual projeto queres abrir? Diz «abre o projeto» e o nome.");
   var lp=await L.lista();
   if(lp.indexOf(nome)<0)return ok("Não encontrei o projeto «"+nome+"»."+(lp.length?" Tens: "+lp.join(", ")+".":" Diz «cria um projeto "+nome+"»."));
   var fs=window.XLangProjeto.abrir(nome);
   return ok("Abri o projeto «"+nome+"» ("+fs.length+(fs.length===1?" ficheiro":" ficheiros")+").",cartao(nome,fs.length));
  }
  /* ---- a partir daqui precisa de um projeto aberto ---- */
  var PR=window.XLangProjeto;
  if(!PR)return null;
  var preciso=function(){return PR.atual()?null:semProjeto()};
  if(/\bexemplo\b/.test(n)&&verbo("cria|criar|crie|faz|fazer|gera|gerar|mostra")){
   var s=preciso();if(s)return s;
   var alvo="ola.xl";PR.escrever(alvo,EXEMPLO);PR.abrirFicheiro(alvo);
   return ok("Criei «"+alvo+"» no projeto «"+PR.atual()+"». Diz «corre ola.xl» para o ver a funcionar.\n\n"+cerca(EXEMPLO,"html"),cartao(PR.atual(),PR.ficheiros().length));
  }
  if(/\b(ficheiros|arquivos)\b/.test(n)&&verbo("lista|listar|mostra|mostrar|quais|ver")&&!caminho){
   var s2=preciso();if(s2)return s2;
   var fl=PR.ficheiros();
   return ok(fl.length?"Ficheiros de «"+PR.atual()+"»:\n"+fl.map(function(f){return"- "+f}).join("\n"):"O projeto «"+PR.atual()+"» ainda está vazio.",cartao(PR.atual(),fl.length));
  }
  var pc=/\b(?:procura|procurar|pesquisa|encontra|acha)\s+(?:["'`])?(.+?)(?:["'`])?\s+(?:no projeto|nos ficheiros|nos arquivos|em todos os ficheiros)\b/.exec(n);
  if(pc){
   var s4=preciso();if(s4)return s4;
   var i0=n.indexOf(pc[1],pc.index),achados=editar("edProcurar",q.slice(i0,i0+pc[1].length));
   return ok(achados.length?"Encontrei "+achados.length+(achados.length===1?" resultado:":" resultados:")+"\n"+achados.map(function(a){return"- "+a}).join("\n"):"Não encontrei «"+q.slice(i0,i0+pc[1].length)+"» no projeto «"+PR.atual()+"».");
  }
  if(!caminho)return null;
  var s3=preciso();if(s3)return s3;
  /* ---- codigo TypeScript gerado pelo Lume dentro do ficheiro ---- */
  var gp=geracaoPedida(n,q,caminho);
  if(gp)return gerarNoFicheiro(PR,caminho,gp);
  /* ---- linhas: acrescentar, inserir, apagar, substituir e mostrar ---- */
  var ln=/\blinhas?\s+(\d+)(?:\s*(?:a|ate|-)\s*(\d+))?/.exec(n);
  var cont=depoisDeDoisPontos(q),corpo=cont===null?null:cont.replace(/\n$/,"");
  var linhasDe=function(){return PR.ler(caminho).replace(/\n$/,"").split("\n")};
  var fimNum=function(){return linhasDe().length};
  if(verbo("acrescenta|acrescentar|adiciona|adicionar|junta|juntar|insere|inserir|coloca|colocar|poe|pon")&&(corpo!==null)){
   var fim=/\bno (fim|final)\b/.test(n),ini=/\bno (inicio|comeco|topo)\b/.test(n),dep;
   if(fim)dep=fimNum();
   else if(ini)dep=0;
   else if(ln&&/\bdepois da linha\b/.test(n))dep=parseInt(ln[1],10);
   else if(ln)dep=parseInt(ln[1],10)-1;
   else return ok("Diz onde: «acrescenta no fim de "+caminho+": texto», «no início», «na linha 3» ou «depois da linha 3».");
   var r1=editar("edInserir",caminho,dep,corpo);
   return ok("Inseri o texto na linha "+r1+" de «"+caminho+"».",cartao(PR.atual(),PR.ficheiros().length),["Inseri só essas linhas, sem refazer o ficheiro."]);
  }
  if(ln&&verbo("apaga|apagar|remove|remover|tira|tirar|elimina|eliminar")){
   var a1=parseInt(ln[1],10),b1=ln[2]?parseInt(ln[2],10):a1,ls=linhasDe();
   if(a1<1||b1<a1||b1>ls.length)return ok("«"+caminho+"» tem "+ls.length+(ls.length===1?" linha.":" linhas."));
   var apagadas=ls.splice(a1-1,b1-a1+1);PR.escrever(caminho,ls.join("\n")+"\n");
   return ok("Apaguei "+(b1>a1?"as linhas "+a1+" a "+b1:"a linha "+a1)+" de «"+caminho+"».\n\n"+cerca(apagadas.join("\n")),cartao(PR.atual(),PR.ficheiros().length));
  }
  if(ln&&corpo!==null&&verbo("substitui|substituir|troca|trocar|muda|mudar|altera|alterar")&&!/\bpor\b/.test(n)){
   var a2=parseInt(ln[1],10),b2=ln[2]?parseInt(ln[2],10):a2,l2=linhasDe();
   if(a2<1||b2<a2||b2>l2.length)return ok("«"+caminho+"» tem "+l2.length+(l2.length===1?" linha.":" linhas."));
   l2.splice.apply(l2,[a2-1,b2-a2+1].concat(corpo.split("\n")));PR.escrever(caminho,l2.join("\n")+"\n");
   return ok("Substituí "+(b2>a2?"as linhas "+a2+" a "+b2:"a linha "+a2)+" de «"+caminho+"».",cartao(PR.atual(),PR.ficheiros().length));
  }
  if(ln&&verbo("mostra|mostrar|le|ler|ver|diz|exibe")){
   var a3=parseInt(ln[1],10),b3=ln[2]?parseInt(ln[2],10):a3;
   if(b3<a3)return ok("O intervalo de linhas está ao contrário.");
   return ok("«"+caminho+"», linhas "+a3+(b3>a3?" a "+b3:"")+":\n\n"+cerca(editar("edLinhas",caminho,a3,b3)));
  }
  if(verbo("troca|trocar|substitui|substituir")){
   var m=/(?:troca|trocar|substitui|substituir)\s+(?:["'`])?(.+?)(?:["'`])?\s+por\s+(?:["'`])?(.+?)(?:["'`])?\s+(?:em|no|do)\s+(?:ficheiro\s+|arquivo\s+)?/.exec(n);
   if(!m)return ok("Diz assim: «troca 'texto antigo' por 'texto novo' em "+caminho+"».");
   var ini1=n.indexOf(m[1],m.index),ini2=n.indexOf(m[2],ini1+m[1].length);
   var antigo=q.slice(ini1,ini1+m[1].length),novo=q.slice(ini2,ini2+m[2].length);
   var r=editar("edTrocar",caminho,antigo,novo);
   return ok("Troquei o texto na linha "+r+" de «"+caminho+"».",cartao(PR.atual(),PR.ficheiros().length),["Troquei só esse trecho, sem refazer o ficheiro."]);
  }
  if(verbo("desfaz|desfazer|volta|voltar|reverte|reverter")){
   PR.desfazer(caminho);return ok("Voltei à versão anterior de «"+caminho+"».",cartao(PR.atual(),PR.ficheiros().length));
  }
  if(verbo("corre|correr|executa|executar|roda|rodar|testa|testar")){
   var tx=PR.ler(caminho);L.executar(caminho,tx);return ok("A correr «"+caminho+"».");
  }
  if(verbo("escreve|escrever|guarda|guardar|grava|gravar")||(verbo("cria|criar|crie|novo|nova")&&/\b(ficheiro|arquivo)\b/.test(n))){
   var conteudo=depoisDeDoisPontos(q),ja=PR.existe(caminho);
   if(conteudo===null){
    if(ja)return ok("«"+caminho+"» já existe. Para mudar o conteúdo diz «escreve em "+caminho+":» seguido do texto.");
    conteudo="";
   }
   PR.escrever(caminho,conteudo);PR.abrirFicheiro(caminho);
   return ok((ja?"Atualizei «":"Criei «")+caminho+"» no projeto «"+PR.atual()+"».",cartao(PR.atual(),PR.ficheiros().length));
  }
  if(verbo("abre|abrir|abra|edita|editar")){
   if(!PR.existe(caminho))return ok("Não encontrei «"+caminho+"» no projeto «"+PR.atual()+"».");
   PR.abrirFicheiro(caminho);L.abrir(PR.atual());return ok("Abri «"+caminho+"» no editor.");
  }
  if(verbo("mostra|mostrar|le|ler|ver|diz|exibe")){
   var t=PR.ler(caminho);
   return ok("«"+caminho+"»:\n\n"+cerca(t,/\.xl$/.test(caminho)?"html":""));
  }
  return null;
 }catch(e){return erro(e)}
}

/* edTrocar corre pelo registo de funcoes do XLang, tal como num programa */
function editar(nome,a,b,c){
 var R=window.XLangRegistry;
 if(!R||!R.call&&!R.get)throw new Error("o módulo xlang-editar não está carregado");
 var f=R.get?R.get(nome):null;
 if(typeof f!=="function")throw new Error("o módulo xlang-editar não está carregado");
 return f(a,b,c);
}

window.LumeProjetoChat={responder:responder};
})();
