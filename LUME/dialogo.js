/* Dialogo do Lume: memoria de conversa, analise por particulas e resposta composta.
   1. analisar(texto)  -> particulas: sim/nao, pergunta, sentimento (lexico.txt), identidade, elogio, critica, riso, risco.
   2. registar(resposta) -> memoriza a pergunta que o Lume acabou de fazer (estado, ajuda, nome, confirmar, numeros).
   3. reescrever(texto) -> completa respostas curtas usando a pergunta pendente ("uma casa com arvore" -> "desenha uma casa com arvore").
   4. resolver(texto)   -> responde a "sim/nao/bem/cansado..." sabendo a que pergunta respondem.
   5. conversar(texto)  -> frases de 1.a pessoa: eco ("estou com sono" -> "estas com sono") + reacao + seguimento.
   As frases vivem em conversa.txt (tipo | texto) e o sentimento em lexico.txt. */
(function(){
"use strict";
var CH="lume_dialogo_v1";
var S={n:0,pend:null,humor:0,ultimoPedido:"",ultimaPergunta:"",ultimaResposta:"",ultimoEstado:null,hist:[]};
try{var j0=sessionStorage.getItem(CH);if(j0)S=Object.assign(S,JSON.parse(j0))}catch(e){}
function gravar(){try{sessionStorage.setItem(CH,JSON.stringify(S))}catch(e){}}
function nz(t){return String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")}
function arq(n){return String((window.arquivosBot||{})[n]||"")}
function tem(t,p){return new RegExp("(^|[^a-z0-9])"+p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"([^a-z0-9]|$)").test(t)}
var _u={};
function pick(a,k){
 if(!a.length)return "";
 var i=Math.floor(Math.random()*a.length);
 if(k&&a.length>1&&_u[k]===i)i=(i+1+Math.floor(Math.random()*(a.length-1)))%a.length;
 if(k)_u[k]=i;return a[i];
}
function L(tipo,padrao){
 var r=[];
 arq("conversa.txt").split(/\r?\n/).forEach(function(l){
  if(!l.trim()||l.trim().charAt(0)==="#")return;
  var i=l.indexOf("|");if(i<1)return;
  if(l.slice(0,i).trim()===tipo&&l.slice(i+1).trim())r.push(l.slice(i+1).trim());
 });
 return r.length?r:padrao;
}
/* escolhe uma frase do tipo e preenche os espacos {nome}, {eco}... */
function dizer(tipo,padrao,slots){
 var s=pick(L(tipo,padrao),"d_"+tipo);
 for(var k in (slots||{}))s=s.split("{"+k+"}").join(slots[k]);
 return s;
}
function frase(s){s=String(s||"").trim();if(!s)return "";s=s.charAt(0).toUpperCase()+s.slice(1);return /[.!?]$/.test(s)?s:s+"."}
function juntar(a){return a.filter(Boolean).map(frase).join(" ")}
/* ---------- sentimento ---------- */
var _lx=null,_lf="";
function lexico(){
 var f=arq("lexico.txt");if(_lx&&f===_lf)return _lx;
 var r={v:{},neg:{},int:{}};
 f.split(/\r?\n/).forEach(function(l){
  l=l.trim();if(!l||l.charAt(0)==="#")return;
  var i=l.indexOf("|");if(i<1)return;
  var k=l.slice(0,i).trim(),v=l.slice(i+1).trim();
  if(k==="@neg")v.split(",").forEach(function(w){r.neg[nz(w.trim())]=1});
  else if(k==="@int")v.split(",").forEach(function(w){var p=w.split(":");r.int[nz(p[0].trim())]=parseFloat(p[1])||1});
  else{var n=parseFloat(v);if(isFinite(n))r.v[nz(k)]=n}
 });
 _lx=r;_lf=f;return r;
}
function valencia(t){
 var lx=lexico(),w=t.split(/[^a-z0-9]+/).filter(Boolean),soma=0,hits=0;
 w.forEach(function(x,i){
  if(lx.v[x]===undefined)return;
  var v=lx.v[x];
  for(var k=1;k<=3&&i-k>=0;k++){var a=w[i-k];if(k===1&&lx.int[a])v*=lx.int[a];if(lx.neg[a]){v=-v*0.8;break}}
  soma+=v;hits++;
 });
 var val=Math.max(-1,Math.min(1,soma/2));
 return {v:val,hits:hits,pol:!hits?"":val>0.2?"pos":val<-0.2?"neg":"neutro"};
}
/* ---------- analise ---------- */
function analisar(q){
 var raw=String(q||"").trim(),t=nz(raw),c=t.replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim(),n=c?c.split(" ").length:0;
 var f={raw:raw,t:t,c:c,n:n,val:valencia(t)};
 f.pergunta=/\?\s*$/.test(raw)||/^(quem|qual|quais|quando|onde|como|porque|por que|quanto|quantos|o que|que)\b/.test(c);
 f.sim=/^(sim|claro|pode ser|pode|ok|okay|certo|combinado|com certeza|obvio|aham|uhum|isso|exato|exatamente|vamos|bora|vai|faz|por favor|quero|sim por favor|claro que sim|sim quero|pode sim)$/.test(c);
 f.nao=/^(nao|nao obrigado|nao obrigada|agora nao|nao quero|nao preciso|deixa|esquece|nada|nunca|nao por agora|por agora nao)$/.test(c)||/^(nao|nada|nenhum|nenhuma)( (por|de) (enquanto|agora|momento|hoje)| de especial| no momento| agora| ainda| obrigad[oa]| tenho| preciso)*$/.test(c)||/^(por enquanto|por agora|de momento|ainda|agora) (nada|nao)$/.test(c);
 f.devolve=/\be (tu|voce|vc|contigo|consigo|por ai|desse lado)\b/.test(c);
 f.identidade=/\b(quem es tu|quem es|o que es|que es tu|como te chamas|qual e o teu nome)\b/.test(c);
 f.elogio=/\b(es|estas|foste|ficou|voce e|voce esta|tu es)\s+(muito |mesmo |bastante )?(bom|boa|inteligente|esperto|fixe|incrivel|otimo|genial|perfeito|util)\b/.test(c)||/\b(bom trabalho|parabens|gostei|adorei|muito bem|excelente)\b/.test(c)||(n<=4&&/^(muito bom|muito boa|otimo|perfeito|genial|incrivel|bem feito|boa resposta|show de bola)\b/.test(c));
 f.critica=/\b(nao (percebeste|entendeste|sabes|funciona|serve|presta)|esta errado|errado|es (burro|estupido|inutil)|nao era isso)\b/.test(c);
 f.riso=/^(k{2,}|(ha){2,}h?|(he){2,}h?|rs+|lol|ahah+|haha+)( .*)?$/.test(c);
 f.risco=/\b(me matar|suicid\w*|quero morrer|nao quero (mais )?viver|acabar com (tudo|a minha vida)|me magoar|fazer mal a mim)\b/.test(c);
 return f;
}
/* ---------- eco: "estou com sono" -> "estas com sono" ---------- */
var FLIP=[[/\bnão estou\b/g,"não estás"],[/\bsinto-me\b/g,"sentes-te"],[/\bme sinto\b/g,"te sentes"],[/\bestou\b/g,"estás"],[/\bsou\b/g,"és"],[/\btenho\b/g,"tens"],[/\bsinto\b/g,"sentes"],[/\bgosto\b/g,"gostas"],[/\badoro\b/g,"adoras"],[/\bodeio\b/g,"odeias"],[/\bdetesto\b/g,"detestas"],[/\bacabei\b/g,"acabaste"],[/\bconsegui\b/g,"conseguiste"],[/\bpassei\b/g,"passaste"],[/\bchumbei\b/g,"chumbaste"],[/\bperdi\b/g,"perdeste"],[/\bganhei\b/g,"ganhaste"],[/\bcansei\b/g,"cansaste"],[/\bmeus\b/g,"teus"],[/\bminhas\b/g,"tuas"],[/\bmeu\b/g,"teu"],[/\bminha\b/g,"tua"],[/\bcomigo\b/g,"contigo"],[/\bmim\b/g,"ti"],[/\bme\b/g,"te"],[/\beu\b/g,"tu"]];
var DECL=/^(?:eu\s+)?(?:não\s+)?(estou|sou|sinto-me|me sinto|sinto|tenho|gosto|adoro|odeio|detesto|acabei|consegui|passei|chumbei|perdi|ganhei|cansei)\b/;
function eco(raw){
 var r=raw.toLowerCase().trim().replace(/[.!?…]+$/,"").replace(/^eu\s+/,"");
 FLIP.forEach(function(p){r=r.replace(p[0],p[1])});
 return r;
}
/* ---------- registar o que o Lume perguntou ---------- */
function registar(texto){
 try{
  var r0=String(texto||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();if(r0)S.ultimaResposta=r0.slice(0,1500);
  if(r0&&Array.isArray(S.hist)&&S.hist.length){var hu=S.hist[S.hist.length-1];if(hu&&!hu.r)hu.r=r0.slice(0,300)}
  if(S.pend&&S.pend.tipo==="proposta"&&S.pend.n===S.n){gravar();return}
  if(S.semPend===S.n){S.pend=null;S.ultimaPergunta="";gravar();return} /* resposta da camada de lingua: ela propria guarda o que espera */
  var s=String(texto||"");
  if(/^\s*(<program|<!doctype|<html)/i.test(s)||s.length>700){S.pend=null;S.ultimaPergunta="";gravar();return}
  s=s.replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
  var fr=s.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[],ult=fr.slice(-2).join(" ").trim(),qs="";
  fr.slice(-2).forEach(function(x){if(/\?\s*$/.test(x.trim()))qs=x.trim()});
  var n=nz(s),nq=nz(qs),tipo="";
  if(/coisas que (posso|sei) fazer|que tal fazermos algo|algo juntos|que tal experimentarmos|escolhe um numero ou diz o nome|escolher uma das opcoes ou/.test(n)){S.pend={tipo:"menu",sub:"",pergunta:"menu",n:S.n};S.ultimaPergunta="menu";gravar();return}
  if(/dois ou mais numeros|quantos numeros|que numeros/.test(n))tipo="numeros";
  else if(/como te chamas|qual e o teu nome/.test(nq))tipo="nome";
  else if(qs&&/como estas|como vais|como esta o teu dia|como esta a correr|tudo bem contigo|\be tu\b|e desse lado|e contigo|e voce/.test(nq))tipo="estado";
  else if(/em que (te )?posso ajudar|o que (queres|precisas|te traz|posso fazer)|em que estas a trabalhar|diz me o que precisas|escreve o que precisas|podes escrever o que precisas/.test(n))tipo="ajuda";
  else if(qs&&/^(queres|preferes|posso|devo|gostavas|desejas|vamos)\b|queres que/.test(nq))tipo="confirmar";
  else if(qs)tipo="livre";
  if(!tipo){S.pend=null;S.ultimaPergunta="";gravar();return}
  S.pend={tipo:tipo,sub:tipo==="confirmar"&&/falar sobre isso|desabafar|contar/.test(nq)?"ouvir":"",pergunta:qs||ult,n:S.n};
  S.ultimaPergunta=qs||ult;gravar();
 }catch(e){}
}
function rac(t){try{window.lumeAtualizarEtapa&&window.lumeAtualizarEtapa(t)}catch(e){}}
function cur(x,n){var s=String(x||"").replace(/\s+/g," ").trim();return s.length>n?s.slice(0,n-1)+"…":s}
function ver(q){
 S.n++;
 try{if(!Array.isArray(S.hist))S.hist=[];S.hist.push({n:S.n,p:String(q||"").slice(0,200),r:""});if(S.hist.length>6)S.hist.shift()}catch(e){}
 try{
  var caps=window.LumeDespachante&&window.LumeDespachante.ler?window.LumeDespachante.ler():[],t=nz(q);
  if(caps.some(function(c){return c.verbos.some(function(v){return tem(t,v)})}))S.ultimoPedido=String(q);
 }catch(e){}
 gravar();
}
/* "uma casa com arvore" depois de "Em que posso ajudar?" -> "desenha uma casa com arvore" */
function completar(q){
 var D=window.LumeDespachante;if(!D||!D.ler||!D.medidores)return null;
 var t=nz(q),caps=D.ler(),m=D.medidores(q);
 if(caps.some(function(c){return c.verbos.some(function(v){return tem(t,v)})}))return null;
 if(m.numeros>=2)return "calcula "+q;
 if(m.pecas>=1)return "desenha "+q;
 var c=caps.filter(function(x){return x.objetos.some(function(o){return o!=="numeros"&&o!=="pecas"&&o!=="componentes"&&tem(t,o)})})[0];
 if(c&&c.verbos[0])return c.verbos[0]+" "+q;
 if(m.componentes>=1)return "cria "+q;
 return null;
}
function reescrever(q){
 try{
  if(window.lumeTutorAtivo&&window.lumeTutorAtivo())return q;
  var cc=nz(q).replace(/[^a-z0-9 ]+/g," ").trim();
  if(S.ultimoPedido&&cc.split(" ").length<=4){
   if(/^(de novo|outra vez|repete)$/.test(cc)){rac("«"+cur(q,40)+"» refere-se ao teu último pedido; repeti-o: «"+cur(S.ultimoPedido,60)+"».");return S.ultimoPedido}
   if(/^(mais (curto|simples|longo|detalhado)|faz mais (curto|simples))$/.test(cc)){rac("«"+cur(q,40)+"» altera o teu último pedido; juntei-os: «"+cur(S.ultimoPedido,60)+"».");return S.ultimoPedido+" "+q}
  }
  /* seguimento: "e em Python?" depois de "o que e uma funcao?" -> "o que e uma funcao em Python" */
  var sg=String(q||"").trim().match(/^e\s+((?:em|no|na|nos|nas|com|para)\s+[^?!.]{2,30})\s*\??$/i);
  if(sg&&Array.isArray(S.hist)&&S.hist.length){
   var ph=S.hist[S.hist.length-1];
   if(ph&&S.n-ph.n<=1){
    var base=String((S.seg&&S.seg.n===ph.n)?S.seg.b:ph.p).replace(/\s*[?!.]+\s*$/,"").trim();
    if(base.split(" ").length>=3&&/^(o que|que|qual|quais|como|quando|onde|porque|por que|quem|quanto|explica|mostra|diz|fala|cria|faz|escreve|da me|exemplo|desenha|calcula)\b/.test(nz(base))){
     var nv=base+" "+sg[1].trim();
     S.seg={b:base,n:S.n+1};gravar();
     rac("«"+cur(q,40)+"» continua o assunto anterior; juntei-os: «"+cur(nv,60)+"».");
     return nv;
    }
   }
  }
  var p=S.pend;if(!p||S.n+1-p.n>3)return q;
  if(p.tipo==="proposta"&&p.pedido){var fa=analisar(q);if(fa.sim||/^(boa ideia|bora|pode ser|combinado|quero|vamos|ok|esta bem|ta bem)\b/.test(fa.c)){S.pend=null;gravar();rac("Aceitaste a minha proposta; transformei «"+cur(q,30)+"» no pedido «"+cur(p.pedido,60)+"».");return p.pedido}}
  var f=analisar(q);if(f.pergunta||f.n>12||f.sim||f.nao)return q;
  var novo=null;
  var nomeOk=p.tipo==="nome"&&/^[a-zà-ÿ]{2,20}( [a-zà-ÿ]{2,20})?$/i.test(f.raw)&&(typeof window.LumeNomeValido!=="function"||window.LumeNomeValido(f.raw));
  if(nomeOk)novo="o meu nome é "+f.raw.charAt(0).toUpperCase()+f.raw.slice(1);
  else if(p.tipo!=="numeros"&&!(p.tipo==="confirmar"&&p.sub==="ouvir")&&!DECL.test(f.raw.toLowerCase()))novo=completar(q);
  else if(p.tipo==="numeros"&&/\d/.test(q)&&S.ultimoPedido)novo=S.ultimoPedido+" "+q;
  if(novo&&novo!==q){rac("Respondeste à minha pergunta anterior; completei o pedido como «"+cur(novo,60)+"».");S.pend=null;gravar();return novo}
 }catch(e){}
 return q;
}
function sentir(f){S.humor=Math.round((0.6*S.humor+0.4*f.val.v)*100)/100}
/* ---------- iniciativa: o utilizador entrega a decisao ao Lume (regras e propostas em sugestoes.txt) ---------- */
var _sg=null,_sf="";
function sugestoes(){
 var f=arq("sugestoes.txt");if(_sg&&f===_sf)return _sg;
 var r={delega:null,topico:null,temas:[]};
 f.split(/\r?\n/).forEach(function(l){
  l=l.trim();if(!l||l.charAt(0)==="#")return;
  var p=l.split("::").map(function(x){return x.trim()});
  try{
   if(p[0]==="@delega"&&p[1])r.delega=new RegExp(p[1]);
   else if(p[0]==="@topico"&&p[1])r.topico=new RegExp(p[1]);
   else if(p.length>=3&&p[0].charAt(0)!=="@"){
    var ops=p.slice(2).join("::").split("||").map(function(x){var a=x.split("=>");return {t:a[0].trim(),pedido:(a[1]||"").trim()}}).filter(function(o){return o.t});
    r.temas.push({nome:p[0],re:new RegExp(p[1]),ops:ops});
   }
  }catch(e){}
 });
 _sg=r;_sf=f;return r;
}
/* escolhe uma proposta que ainda nao foi feita (do tema, ou de todos) e deixa-a pendente para a resposta */
function proposta(nome,outra,proativa){
 var g=sugestoes(),pool=[];
 g.temas.forEach(function(x){if(!nome||x.nome===nome)x.ops.forEach(function(o){pool.push({t:o.t,pedido:o.pedido})})});
 if(!pool.length)g.temas.forEach(function(x){x.ops.forEach(function(o){pool.push({t:o.t,pedido:o.pedido})})});
 if(!pool.length)return "";
 if(!Array.isArray(S.sug))S.sug=[];
 var novos=pool.filter(function(o){return S.sug.indexOf(o.t)<0});
 if(!novos.length){S.sug=[];novos=pool}
 var op=pick(novos,"d_proposta");S.sug.push(op.t);if(S.sug.length>12)S.sug.shift();
 S.pend={tipo:"proposta",sub:"",pergunta:op.t,pedido:op.pedido,tema:nome||"",n:S.n};gravar();
 if(proativa){rac("Tomei a iniciativa: propus «"+cur(op.t,70)+"» em vez de te pedir que escolhesses.");return dizer("ideia_proativa",["Se quiseres, posso mostrar-te algo: {sugestao}."],{sugestao:op.t})+" "+dizer("ideia_pergunta",["Queres experimentar?"])}
 var ab=outra?dizer("delega_outra",["Certo, outra ideia"]):nome?dizer("delega_tema",["Vamos {tema} então"],{tema:nome}):dizer("delega_aceita",["Deixa comigo"]);
 rac((outra?"Não gostaste da proposta; escolhi outra":"Escolhi uma proposta")+" que ainda não te tinha feito"+(nome?" sobre «"+nome+"»":"")+": «"+cur(op.t,70)+"».");
 return juntar([ab,dizer("delega_proposta",["Que tal {sugestao}?"],{sugestao:op.t}),dizer("delega_pergunta",["Queres experimentar?"])]);
}
function iniciativa(f){
 try{
  if(f.identidade||f.n>9)return "";
  var g=sugestoes(),del=!!(g.delega&&g.delega.test(f.c)),top=!!(g.topico&&g.topico.test(f.c)),tema=null;
  g.temas.forEach(function(x){if(!tema&&x.re.test(f.c))tema=x});
  if(!del&&!(top&&tema))return "";
  rac("Entregaste-me a iniciativa"+(tema?" sobre «"+tema.nome+"»":"")+"; vou propor algo em vez de te pedir mais detalhes.");
  return proposta(tema?tema.nome:"",false);
 }catch(e){return ""}
}
function ideia(){try{
 var IT=[["Desenhos","desenhar","uma casa com sol"],["Cálculos e equações","calcular","x³-6x²+11x-6=0"],["Gráficos","graficos","y = x²-4x+3"],["Tabelas","tabelas","a média de 4 4 5 7 9"],["Derivadas e integrais","estudar","x·eˣ"],["Frases","frases","uma frase original"],["Programação","programar","uma loja online"]];
 if(typeof S.menuI!=="number")S.menuI=0;
 var l=[],nm=[];for(var i=0;i<5;i++){var o=IT[(S.menuI+i)%IT.length];nm.push(o[1]);l.push((i+1)+". **"+o[0]+"** (por exemplo, "+o[2]+")")}
 S.menuI=(S.menuI+3)%IT.length;S.menuNomes=nm;
 S.pend={tipo:"menu",sub:"",pergunta:"menu",n:S.n};gravar();
 rac("Tomei a iniciativa: mostrei um menu numerado com coisas avançadas que sei fazer, para escolheres uma e eu sugerir a partir dela.");
 return "\n\n"+dizer("menu_intro",["Que tal fazermos algo? Olha algumas das coisas que posso fazer:"])+"\n\n"+l.join("\n")+"\n\n"+dizer("menu_fecho",["Escolhe um número ou diz o nome. Se preferires outra coisa, diz-me e vejo se tenho capacidade para isso."])
}catch(e){return ""}}
/* resposta a uma pergunta que o Lume fez */
function resolver(q){
 try{
  var p=S.pend;if(!p||S.n-p.n>3)return null;
  var f=analisar(q),r=null,ini="";
  if(p.tipo==="proposta"){
   if(f.sim||/^(boa ideia|bora|pode ser|combinado|quero|vamos|ok|esta bem|ta bem)\b/.test(f.c)){S.pend={tipo:"ajuda",sub:"",pergunta:"",n:S.n};r=dizer("sim_ajuda",["Diz-me o que precisas."])+ideia()}
   else if(f.nao||/\b(outra|outro|diferente|nao gosto|nao quero)\b/.test(f.c)){ini=proposta(p.tema,true);r=ini}
  }else if(p.tipo==="menu"){
   var g0=sugestoes(),t0=null,nmn=null,ord=/^(?:o |a |opcao |numero )?(?:([1-9])|(primeir|segund|terceir|quart|quint))/.exec(f.c);
   if(ord&&S.menuNomes){var ix=ord[1]?+ord[1]-1:["primeir","segund","terceir","quart","quint"].indexOf(ord[2]);nmn=S.menuNomes[ix]||null}
   g0.temas.forEach(function(x){if(!t0&&((nmn&&x.nome===nmn)||(!nmn&&x.re.test(f.c))))t0=x});
   if(t0){rac("Escolheste «"+t0.nome+"»; propus algo concreto a partir dessa escolha.");r=proposta(t0.nome,false,true)}
   else if(f.sim){r=proposta("",false,true)}
  }else if(p.tipo==="confirmar"||p.tipo==="ajuda"){
   if(f.sim){
    S.pend=p.tipo==="confirmar"&&p.sub==="ouvir"?null:{tipo:"ajuda",sub:"",pergunta:"",n:S.n};
    r=p.sub==="ouvir"?dizer("sim_ouvir",["Estou a ouvir."]):dizer("sim_ajuda",["Diz-me o que precisas."])+(p.sub==="ouvir"?"":ideia());
   }else if(f.nao){S.pend=null;r=dizer("nao_geral",["Tudo bem. Estou por aqui se precisares."])+ideia()}
  }else if(p.tipo==="estado"&&f.n<=8&&!/\d/.test(f.c)&&(f.val.hits||f.devolve)&&!f.identidade){
   sentir(f);S.ultimoEstado={pol:f.val.pol,n:S.n};
   var pol=f.val.pol;
   var rx=pol==="pos"?dizer("reage_bem",["Ainda bem"]):pol==="neg"?dizer("reage_mal",["Lamento ouvir isso"]):pol==="neutro"?dizer("reage_neutro",["Percebo"]):"";
   var dv=f.devolve?dizer("devolucao_resposta",["Eu também estou bem, obrigado"]):"";
   var sg=pol==="neg"?dizer("segue_neg",["Queres falar sobre isso?"]):pol==="pos"?dizer("segue_pos",["O que queres fazer agora?"]):dizer("segue",["Em que posso ajudar?"]);
   S.pend=null;r=juntar([rx,dv])+" "+sg;if(pol!=="neg"){var id=ideia();if(id)r=juntar([rx,dv])+id}
  }
  if(!r){ini=iniciativa(f);if(ini)r=ini}
  if(r){if(!ini)rac("A tua mensagem responde "+(p.pergunta?"à pergunta que te fiz («"+cur(p.pergunta,50)+"»)":"à minha pergunta anterior")+"; respondi em conformidade.");gravar();return {resposta:r.trim()}}
 }catch(e){}
 return null;
}
/* o que o Lume sabe sobre si (sobre.txt): quem e, quem o fez, como funciona, tecnologia, dados, limites */
function sobre(f){
 var D=window.LumeDespachante,nm={codigo:"código",desenhar:"desenhos",calcular:"cálculos",loja:"lojas e páginas",frases:"frases"},ls=[];
 try{(D&&D.ler?D.ler():[]).forEach(function(c){ls.push(nm[c.nome]||c.nome)})}catch(e){}
 var u=ls.pop(),lista=u?(ls.length?ls.join(", ")+" e ":"")+u:"cálculos, desenhos, páginas, frases e código";
 var linhas=arq("sobre.txt").split(/\r?\n/);
 for(var i=0;i<linhas.length;i++){
  var l=linhas[i];if(!l.trim()||l.trim().charAt(0)==="#")continue;
  var p=l.split("::");if(p.length<3)continue;
  var re;try{re=new RegExp(p[1].trim())}catch(e){continue}
  if(re.test(f.c)){var r=p.slice(2).join("::").split(" || ");return pick(r.map(function(x){return x.trim()}),"sobre_"+p[0].trim()).split("{lista}").join(lista)}
 }
 return "";
}
/* ---------- situacoes: o que o utilizador descreve de si (classes em situacoes.txt, frases em conversa.txt) ---------- */
var _ss=null,_ssf="";
function situacoes(){
 var f=arq("situacoes.txt");if(_ss&&f===_ssf)return _ss;
 var r=[];
 f.split(/\r?\n/).forEach(function(l){
  l=l.trim();if(!l||l.charAt(0)==="#")return;
  var i=l.indexOf("::");if(i<1)return;
  var c=l.slice(0,i).trim(),res=[];
  l.slice(i+2).split("||").forEach(function(x){x=x.trim();if(x)try{res.push(new RegExp(x))}catch(e){}});
  if(c&&res.length)r.push({c:c,res:res});
 });
 _ss=r;_ssf=f;return r;
}
function situacao(f){var r=[];situacoes().forEach(function(x){if(x.res.some(function(e){return e.test(f.c)}))r.push(x.c)});return r}
function acolher(f,classe,porque){
 sentir(f);S.pend=null;gravar();
 rac(porque+" Reconheci «"+classe+"» no que disseste; reagi e deixei a conversa aberta.");
 return juntar([dizer("reage_"+classe,["Percebo"]),dizer("segue_"+classe,["Queres contar-me mais?"])]);
}
/* conversa sem pedido: identidade, elogio, critica, riso, risco, sim/nao soltos, frases de 1.a pessoa */
function conversar(q){
 try{
  var f=analisar(q);if(!f.n||f.n>14)return "";
  if(f.risco)rac("Percebi sinais de que podes estar a passar por algo difícil; respondi com cuidado e indiquei onde procurar apoio.");if(f.risco)return dizer("risco",["Lamento muito que estejas a passar por isso. Não estás sozinho. Fala agora com alguém de confiança ou com um serviço de emergência da tua zona."]);
  /* "podes criar um projeto?": pedido sem assunto -> pergunta o que criar (a resposta e completada por reescrever) */
  if(/^(?:(?:podes|consegues|sabes|poderias|queres|quero|vamos)\s+)?(?:me\s+)?(criar|fazer|gerar|montar|construir|desenvolver|programar)\s+(?:um|uma|o|a)?\s*(projeto|projecto|app|aplicativo|aplicacao|programa|sistema|trabalho|algo|coisa|negocio)(?:\s+(?:para mim|novo|nova))?$/.test(f.c)){
   var cp=window.LumeDespachante&&window.LumeDespachante.ler?window.LumeDespachante.ler():[],np=[];
   var nmp={codigo:"código",desenhar:"desenhos",calcular:"cálculos",loja:"lojas e páginas",frases:"frases"};
   cp.forEach(function(c){np.push(nmp[c.nome]||c.nome)});
   var up=np.pop();
   rac("Pediste para criar algo sem dizer o quê; perguntei o que queres e listei o que sei fazer.");return dizer("pedido_vago",["Claro. O que queres criar? Sei trabalhar com {lista}."],{lista:(np.length?np.join(", ")+" e ":"")+up});
  }
  var ini0=iniciativa(f);if(ini0)return ini0;
  /* respostas curtas sem contexto: repetir, nao percebi, concordar, hesitar, dificuldade */
  var mc=f.c;
  if(/^(repete|repete la|repete por favor|podes repetir|diz (de )?novo|diz outra vez|outra vez)$/.test(mc)){
   rac("Pediste para repetir; repeti a minha última resposta.");
   return S.ultimaResposta?dizer("meta_repete",["Digo outra vez: {r}"],{r:S.ultimaResposta}):dizer("meta_repete_vazio",["Ainda não disse nada para repetir. O que queres saber?"]);
  }
  if(/^(nao (entendi|percebi|compreendi)( nada| bem| isso)?|como assim|nao fez sentido|explica melhor|explica de outra forma|nao percebo|nao entendo)$/.test(mc)){
   rac("Disseste que não percebeste; perguntei que parte ficou confusa.");
   return dizer("meta_nao_percebi",["Desculpa. Qual parte ficou confusa? Posso explicar por passos."]);
  }
  if(/^(beleza|blz|show|fixe|top|legal|massa|tudo certo|perfeito|esta bom|ta bom|esta certo|entendido|percebi|entendi)$/.test(mc)){
   rac("Concordaste; perguntei o que queres fazer a seguir.");
   return dizer("meta_ok",["Combinado. O que queres fazer a seguir?"]);
  }
  if(/^(nao sei (porque|explicar|dizer|bem porque)|sem razao|sem motivo)$/.test(mc)){
   rac("Disseste que não sabes explicar; não insisti e ofereci escuta.");
   return dizer("meta_sem_motivo",["Às vezes acontece, não precisa de ter um motivo claro. Queres contar-me como foi o teu dia?"]);
  }
  if(/^(talvez|nao sei|sei la|nao faco ideia|e agora|e depois|e entao|hmm+|hum+)$/.test(mc)){
   var pi=proposta("",false);if(pi)return pi;
   return dizer("meta_indeciso",["Sem pressa. Diz-me o que queres fazer."]);
  }
  if(/^(porque|porque\s+e que|por que|porque nao|e porque)$/.test(mc)){
   rac("Perguntaste «porquê» sem dizer de quê; pedi o assunto.");
   return dizer("meta_porque",["Porquê o quê? Diz-me a que te referes."]);
  }
  if(/^(que dificil|isto e dificil|e muito dificil|nao consigo|nao estou a conseguir|estou perdido|estou perdida|estou confuso|estou confusa|nao sei por onde comecar)$/.test(mc)){
   rac("Estás com dificuldade; ofereci ajuda por passos.");S.pend={tipo:"ajuda",sub:"",pergunta:"",n:S.n};
   return dizer("meta_dificil",["Calma, vamos por partes. Diz-me em que estás a trabalhar e qual é o primeiro passo que te trava."]);
  }
  var sb=sobre(f);if(sb)return sb;
  if(f.identidade){
   var caps=window.LumeDespachante&&window.LumeDespachante.ler?window.LumeDespachante.ler():[],nm=[];
   var nomes={codigo:"código",desenhar:"desenhos",calcular:"cálculos",loja:"lojas e páginas",frases:"frases"};
   caps.forEach(function(c){nm.push(nomes[c.nome]||c.nome)});
   var u=nm.pop();
   rac("Perguntaste quem sou; respondi com o meu nome e com o que sei fazer.");return dizer("identidade",["Sou o Lume."],{})+(u?" Sei trabalhar com "+(nm.length?nm.join(", ")+" e ":"")+u+".":"");
  }
  if(f.elogio&&!f.pergunta){rac("Percebi um elogio; agradeci e perguntei como posso ajudar.");sentir(f);return juntar([dizer("elogio_resp",["Obrigado"])+ideia()])}
  if(f.critica&&!f.pergunta){rac("Percebi uma crítica; pedi mais detalhe para tentar outra vez.");S.pend={tipo:"ajuda",sub:"",pergunta:"",n:S.n};return dizer("critica_resp",["Desculpa, ainda estou a aprender. Diz-me com mais detalhe o que esperavas e eu tento outra vez."])}
  if(f.riso)rac("Percebi que te riste; respondi no mesmo tom.");if(f.riso)return dizer("riso_resp",["Ainda bem que te ri."]);
  /* situacao descrita pelo utilizador ("nada", "tô descansando", "estudo fisica"): so depois de uma pergunta minha, ou em 1.a pessoa */
  var pq=S.pend&&S.n-S.pend.n<=3&&["ajuda","livre","confirmar","estado","nome"].indexOf(S.pend.tipo)>=0;
  var pp=/^(eu |entao |pois |ah |ai )?(estou|to|tou|ando|fico|vou|faco|fiz|estive|fui|tive|costumo|continuo|nao|nada|por enquanto|por agora|de momento|ainda|so |apenas |sem )/.test(f.c);
  if(!f.pergunta&&f.n<=12&&(pq||pp)){
   var st=situacao(f);
   if(st.length)return acolher(f,st[0],pq?"Respondeste à minha pergunta.":"Falaste de ti.");
  }
  if(f.sim||f.nao)rac("Disseste só «"+(f.sim?"sim":"não")+"» sem eu ter perguntado nada; pedi-te para explicares melhor.");if(f.sim||f.nao)return dizer(f.sim?"sim_solto":"nao_solto",["Sim a quê? Diz-me o que precisas."]);
  if(!f.pergunta&&DECL.test(f.raw.toLowerCase().replace(/^\s+/,""))){
   var pol=f.val.pol||"neutro",e=eco(f.raw);rac("Contaste-me algo sobre ti; percebi um tom "+({pos:"positivo",neg:"negativo"}[pol]||"neutro")+" e devolvi a conversa.");
   sentir(f);S.ultimoEstado={pol:pol,n:S.n};
   var rx=f.val.hits?(pol==="pos"?dizer("reage_bem",["Ainda bem"]):pol==="neg"?dizer("reage_mal",["Lamento ouvir isso"]):dizer("reage_neutro",["Percebo"])):"";
   var sg=pol==="neg"?dizer("segue_neg",["Queres falar sobre isso?"]):pol==="pos"?dizer("segue_pos",["O que queres fazer agora?"]):dizer("segue_neutro",["Queres que te ajude com isso?"]);
   return juntar([dizer("eco_modelo",["{eco}"],{eco:e}),rx,sg]);
  }
  if(!f.pergunta&&f.n<=10&&pq&&/^(eu )?(ando|fico|vou|faco|fiz|estive|fui|tive|costumo|continuo|estou|to|tou)\b/.test(f.c))return acolher(f,"geral","A tua mensagem seguiu uma pergunta minha e não pede nada que eu saiba fazer.");
 }catch(err){}
 return "";
}
/* ---------- memoria persistente: factos ditos pelo utilizador (regras em memoria.txt) ---------- */
var MK="lume_memoria_v1";
function mler(){try{return JSON.parse(localStorage.getItem(MK)||"{}")}catch(e){return {}}}
function mgravar(m){try{localStorage.setItem(MK,JSON.stringify(m))}catch(e){}}
function regrasMemoria(){
 var r=[];
 arq("memoria.txt").split(/\r?\n/).forEach(function(l){
  l=l.trim();if(!l||l.charAt(0)==="#")return;
  var p=l.split("|");if(p.length<3)return;
  try{r.push({k:p[0].trim(),rot:p[1].trim(),re:new RegExp(p.slice(2).join("|").trim(),"i")})}catch(e){}
 });
 return r;
}
function memorizar(q){
 try{
  var raw=String(q||"").trim();if(!raw||raw.length>200||/\?\s*$/.test(raw))return null;
  var rg=regrasMemoria(),m=mler();
  for(var i=0;i<rg.length;i++){
   var x=raw.match(rg[i].re);if(!x||!x[1])continue;
   var v=x[1].trim().replace(/[.!,;]+$/,"");if(!v)continue;
   if(rg[i].k==="nome")v=v.charAt(0).toUpperCase()+v.slice(1);
   var antes=m[rg[i].k]&&m[rg[i].k].val;
   if(antes===v)return {novo:false,k:rg[i].k,rot:rg[i].rot,val:v};
   m[rg[i].k]={rot:rg[i].rot,val:v,t:Date.now()};mgravar(m);
   if(rg[i].k==="nome"){try{localStorage.setItem("lume_nome",v)}catch(e){}}
   return {novo:true,k:rg[i].k,rot:rg[i].rot,val:v,antes:antes};
  }
 }catch(e){}
 return null;
}
/* Factos da camada de lingua (LUME/lingua/): o estado fica em localStorage, mas o que e sensivel
   (saude de alguem, por exemplo) so existe enquanto a pagina esta aberta. */
var FK="lume_factos_v1",FE=null;
function festado(){
 if(FE)return FE;
 try{var j=localStorage.getItem(FK);if(j){var o=JSON.parse(j);if(o&&o.entidades&&Array.isArray(o.factos))FE=o}}catch(e){}
 if(!FE&&window.LumeLingua)FE=window.LumeLingua.novoEstado();
 return FE;
}
function fgravar(){
 if(!FE)return;
 try{var c=JSON.parse(JSON.stringify(FE));c.espera=null;c.dito=[];c.querEspera=null;c.factos=c.factos.filter(function(f){return !f.sensivel});localStorage.setItem(FK,JSON.stringify(c))}catch(e){}
}
/* prioridade: o molde de eco nao sabe isto (posse, nome, pertenca, relacao, comparacao); fallback: so se o eco nao respondeu */
var PRIO={tem:1,chama_se:1,pertence_a:1,relacao:1,comparativo:1},FALL={perdeu:1,ganhou:1,trabalha_em:1,estado:1};
function lingua(q){
 var L=window.LumeLingua;if(!L||!q||q.length>200)return null;
 var E=festado();if(!E)return null;
 var r;try{r=L.processar(q,E)}catch(e){return null}
 if((r.factos&&r.factos.length)||r.resposta)fgravar();
 if(!r.resposta)return null;
 var cl=(r.clausulas||[])[0]||{},tipo=null;
 if(cl.resto>0)return null;
 if(cl.espera||PRIO[cl.r])tipo="prioridade";
 else if(FALL[cl.r]&&!(cl.r==="estado"&&cl.s==="eu"))tipo="fallback";
 return {resposta:r.resposta,explicacao:L.explicar(r),tipo:tipo,novos:(r.factos||[]).length};
}

function semPend(){S.semPend=S.n}
function recuperar(q){
 var c=nz(q).replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
 if(!/(o que sabes (de|sobre) mim|lembras te de mim|o que tens guardado|o que guardaste|a tua memoria|minha memoria)/.test(c))return null;
 var m=mler(),ks=Object.keys(m),E=festado(),fs=window.LumeLingua&&E?window.LumeLingua.resumo(E):[];
 if(!ks.length&&!fs.length)return {achou:false,resposta:"Ainda não tenho nada guardado sobre ti. Diz-me, por exemplo, como te chamas."};
 var rots=ks.map(function(k){return m[k].rot.toLowerCase()});
 if(fs.length)rots.push(fs.length+(fs.length===1?" frase tua":" frases tuas"));
 return {achou:true,n:ks.length+fs.length,rots:rots.join(", "),resposta:"Sei isto sobre ti: "+ks.map(function(k){return m[k].rot.toLowerCase()+": "+m[k].val}).concat(fs.map(function(f){return "«"+f+"»"})).join("; ")+"."};
}
function memoriaTexto(){
 var m=mler(),l=Object.keys(m).map(function(k){return "• "+m[k].rot+": "+m[k].val});
 if(S.ultimoPedido)l.push("• Último pedido: "+S.ultimoPedido);
 return l.length?l.join("\n"):"Ainda não há nada guardado.";
}
function lista(){
 var m=mler(),a=Object.keys(m).map(function(k){return {k:k,rot:m[k].rot,val:m[k].val}}),E=festado();
 if(E)E.factos.forEach(function(f){if(!f.sensivel)a.push({k:"f:"+f.id,rot:"Facto",val:f.frase})});
 return a;
}
function esquecer(k){
 if(/^f:/.test(k)){ /* um facto da camada de lingua: tira o facto e o nome que ele deu a uma pessoa */
  var E=festado();if(E){var f=E.factos.filter(function(x){return "f:"+x.id===k})[0];
   if(f&&f.r==="chama_se"&&E.entidades[f.s]){E.entidades[f.s].nomes=E.entidades[f.s].nomes.filter(function(n){return n!==f.o})}
   E.factos=E.factos.filter(function(x){return "f:"+x.id!==k});fgravar()}
  return;
 }
 var m=mler();delete m[k];mgravar(m);if(k==="nome"){try{localStorage.removeItem("lume_nome")}catch(e){}}}
function limpar(){FE=null;try{localStorage.removeItem(FK)}catch(e){}try{localStorage.removeItem(MK);localStorage.removeItem("lume_nome");S.ultimoPedido="";S.ultimaResposta="";S.hist=[];S.seg=null;gravar()}catch(e){}}
function historico(){return Array.isArray(S.hist)?S.hist.slice():[]}
window.LumeDialogo={memorizar:memorizar,recuperar:recuperar,memoriaTexto:memoriaTexto,lista:lista,esquecer:esquecer,limpar:limpar,ver:ver,registar:registar,reescrever:reescrever,resolver:resolver,conversar:conversar,lingua:lingua,semPend:semPend,analisar:analisar,historico:historico,estado:function(){return S}};
})();
