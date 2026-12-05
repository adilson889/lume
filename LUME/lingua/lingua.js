/* Camada de lingua do Lume: analisa uma frase em portugues (quem faz o que, a quem pertence, quanto),
   guarda factos e responde a partir deles. JS puro, sem rede, sem localStorage: quem a usa (dialogo.js)
   guarda o estado. Dados em dados.js. Nao inventa: se nao percebe, devolve "delegar" e o Lume segue o caminho normal. */
(function(root){
"use strict";
var D=root.LumeLinguaDados||(typeof require==="function"?require("./dados.js"):null);
if(!D)return;
var PONT=/^[?!.,;]$/;
function nz(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
function cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):s;}
function add(m,k,v){(m[k]||(m[k]=[])).push(v);}
function has(o,k){return Object.prototype.hasOwnProperty.call(o,k);}

/* ---------- indices (construidos uma vez) ---------- */
var I=null;
function conjReg(l){
 var f=l.slice(-2),r=l.slice(0,-2),pres,pret,imp;
 if(f==="ar"){
  var p1=/c$/.test(r)?r.slice(0,-1)+"quei":/g$/.test(r)?r+"uei":/ç$/.test(r)?r.slice(0,-1)+"cei":r+"ei";
  pres=["o","as","a","amos","am"].map(function(x){return r+x});
  pret=[p1,r+"aste",r+"ou",r+"amos",r+"aram"];
  imp=[r+"ava",r+"avas",r+"ava",r+"ávamos",r+"avam"];
 }else{
  pres=[r+"o",r+"es",r+"e",r+(f==="er"?"emos":"imos"),r+"em"];
  pret=f==="er"?[r+"i",r+"este",r+"eu",r+"emos",r+"eram"]:[r+"i",r+"iste",r+"iu",r+"imos",r+"iram"];
  imp=[r+"ia",r+"ias",r+"ia",r+"íamos",r+"iam"];
 }
 return {pres:pres,pret:pret,imp:imp};
}
function plural(w,pl){
 if(pl)return pl;
 if(/ão$/.test(w))return w.slice(0,-2)+"ões";
 if(/[aeiouãõáéíóúâêô]$/.test(w))return w+"s";
 if(/[rz]$/.test(w))return w+"es";
 if(/m$/.test(w))return w.slice(0,-1)+"ns";
 if(/l$/.test(w))return w.slice(0,-1)+"is";
 if(/s$/.test(w))return w;
 return w+"s";
}
function construir(){
 var X={forma:{},exato:{},subst:{},porTipo:{},adj:{},fechada:{}};
 var conj={};
 Object.keys(D.irregulares).forEach(function(l){conj[l]=D.irregulares[l]});
 ["ar","er","ir"].forEach(function(c){D.regulares[c].forEach(function(l){
  var t=conjReg(l),o=D.overrides[l];
  if(o)Object.keys(o).forEach(function(k){if(k.indexOf(".")>0){var p=k.split(".");t[p[0]][+p[1]]=o[k]}else t[k]=o[k]});
  conj[l]=t;});});
 X.conj=conj;
 Object.keys(conj).forEach(function(l){
  add(X.forma,nz(l),{l:l,tempo:"inf",idx:-1});
  ["pres","pret","imp"].forEach(function(tp){conj[l][tp].forEach(function(f,ix){
   var a={l:l,tempo:tp,idx:ix,forma:f};add(X.forma,nz(f),a);add(X.exato,f.toLowerCase(),a);});});
 });
 D.substantivos.forEach(function(s){
  var tipo=nz(s.m||s.f);X.porTipo[tipo]=s;
  function reg(w,gen,num){add(X.subst,nz(w),{tipo:tipo,gen:gen,num:num,disp:w,cls:s.c});}
  var mf=s.m&&s.f&&s.m===s.f;
  if(s.m){reg(s.m,mf?"mf":"m","s");reg(plural(s.m,s.pl),mf?"mf":"m","p");}
  if(s.f&&!mf){reg(s.f,"f","s");reg(plural(s.f,s.fpl),"f","p");}
 });
 D.adjetivos.forEach(function(a){
  var tipo=nz(a.m);var base={tipo:tipo,pol:a.pol,cat:a.cat,sens:a.sens};
  function reg(w,gen,num){add(X.adj,nz(w),{tipo:tipo,gen:gen,num:num,disp:w,pol:a.pol,cat:a.cat,sens:a.sens});}
  reg(a.m,"m","s");if(!a.inv){reg(plural(a.m),"m","p");var f=a.f||(/o$/.test(a.m)?a.m.slice(0,-1)+"a":a.m);reg(f,"f","s");reg(plural(f),"f","p");}
 });
 [D.det,D.dem,D.poss,D.quant,D.pronomes,D.interrog].forEach(function(o){Object.keys(o).forEach(function(k){X.fechada[k]=1})});
 [D.preps,D.conj,D.neg,D.clitico,D.advTempo].forEach(function(a){a.forEach(function(k){X.fechada[k]=1})});
 X.fechada.nos=1;
 return X;
}
function idx(){return I||(I=construir());}

/* ---------- tokens ---------- */
function tokens(frase){
 var out=[],re=/[A-Za-zÀ-ÿ0-9]+(?:-[A-Za-zÀ-ÿ0-9]+)*|[?!.,;]/g,m;
 while((m=re.exec(frase))){var w=m[0];
  if(w.indexOf("-")>0&&!/^\d/.test(w))w.split("-").forEach(function(p){out.push(p)});else out.push(w);}
 return out.map(function(t,i){return {t:t,n:nz(t),i:i,maiusc:/^[A-ZÀ-Ý]/.test(t)};});
}
function ehFechada(n){return !!idx().fechada[n];}
function ehDetA(ts,j){
 var x=ts[j+1];if(!x)return false;
 return !!(D.poss[x.n]||idx().subst[x.n]||x.maiusc||D.quant[x.n]!==undefined);
}

/* ---------- grupo nominal ---------- */
function parseNP(ts,i,ctx){
 ctx=ctx||{};var X=idx();
 var np={def:false,indef:false,q:null,dono:null,nome:null,tipo:null,gen:null,num:null,cls:null,disp:null},j=i,t,g=0;
 while(j<ts.length&&g++<5){
  t=ts[j];
  if(D.det[t.n]&&(t.n!=="a"||ehDetA(ts,j))){var d=D.det[t.n];np.gen=d[0];np.num=d[1];if(d[2]){np.indef=true;if(t.n==="um"||t.n==="uma")np.q=1;}else np.def=true;j++;continue;}
  if(D.dem[t.n]){np.dem=t.t.toLowerCase();np.def=true;j++;continue;}
  if(has(D.poss,t.n)){np.dono=D.poss[t.n];np.possExpl=true;j++;continue;}
  if(has(D.quant,t.n)){np.q=D.quant[t.n];j++;continue;}
  if(has(D.numeros,t.n)){np.q=D.numeros[t.n];j++;continue;}
  if(/^\d+$/.test(t.n)){np.q=+t.n;np.qDig=true;j++;continue;}
  break;
 }
 t=ts[j];
 var temMod=np.def||np.indef||np.q!==null||np.dono;
 if(t&&!PONT.test(t.t)){
  if(X.subst[t.n]&&!(X.fechada[t.n])){
   var e=X.subst[t.n][0];np.tipo=e.tipo;np.gen=e.gen==="mf"?(np.gen||"mf"):e.gen;np.num=e.num;np.cls=e.cls;np.disp=e.disp;j++;
  }else if(t.maiusc&&!X.fechada[t.n]&&!X.forma[t.n]&&!X.adj[t.n]&&!np.tipo){
   var nome=[t.t];j++;
   while(j<ts.length&&ts[j].maiusc&&!X.fechada[ts[j].n]){nome.push(ts[j].t);j++;}
   np.nome=nome.join(" ");np.tipo="pessoa";np.cls="nome";
  }else if(!X.fechada[t.n]&&!X.adj[t.n]&&(temMod||ctx.aceitaDesconhecido)&&(temMod||!X.forma[t.n])){
   np.tipo=t.n;np.disp=t.t.toLowerCase();np.cls="coisa";np.desconhecido=true;j++;
  }
 }
 if(!np.tipo&&!np.nome)return null;
 /* "do Joao", "da Ana": quem possui */
 if(j<ts.length&&/^(de|do|da|dos|das)$/.test(ts[j].n)&&ts[j+1]){
  var r=parseNP(ts,j+1,{});
  if(r&&r.np.nome){np.dono={nome:r.np.nome};np.donoTxt=ts[j].t.toLowerCase()+" "+r.np.nome;j=r.next;}
 }
 return {np:np,next:j};
}
function parseNPs(ts,i,ctx){
 var r=parseNP(ts,i,ctx);if(!r)return null;
 var lista=[r.np],j=r.next;
 while(j<ts.length&&(ts[j].n==="e"||ts[j].t===",")){
  var s=parseNP(ts,j+1,ctx);if(!s)break;lista.push(s.np);j=s.next;
 }
 return {nps:lista,next:j};
}

/* ---------- verbo ---------- */
function acharVerbo(ts,ini,amb){
 var X=idx();
 for(var i=ini;i<ts.length;i++){
  var t=ts[i];if(PONT.test(t.t))continue;
  var c=X.forma[t.n];if(!c)continue;
  var ex=X.exato[t.t.toLowerCase()];
  var acento=t.t.toLowerCase()!==t.n;
  if(!(ex&&acento)&&X.fechada[t.n]&&!amb)continue;
  var p=ts[i-1];
  if(p&&(D.det[p.n]||D.dem[p.n]||has(D.poss,p.n)||has(D.quant,p.n)||/^(de|do|da|dos|das|em|no|na|nos|nas|para|pra|com|por|sem|ao|aos)$/.test(p.n)))continue;
  var cand=c.filter(function(x){return x.tempo!=="inf"});
  if(!cand.length)continue;
  var esc=(ex&&ex[0])||cand[0];
  if(!ex){
   var ser=cand.filter(function(x){return x.l==="ser"})[0],ir=cand.filter(function(x){return x.l==="ir"})[0];
   if(ser&&ir){var nx=ts[i+1];esc=(nx&&/^(a|ao|aos|para|pra|ate)$/.test(nx.n))?ir:ser;}
  }
  var neg=false;for(var k=Math.max(ini,i-3);k<i;k++)if(D.neg.indexOf(ts[k].n)>=0)neg=true;
  var cl=null;
  if(ts[i+1]&&D.clitico.indexOf(ts[i+1].n)>=0)cl=ts[i+1].n;
  else if(p&&D.clitico.indexOf(p.n)>=0)cl=p.n;
  return {i:i,l:esc.l,tempo:esc.tempo,idx:esc.idx,pess:["1s","2s","3s","1p","3p"][esc.idx],forma:t.t.toLowerCase(),neg:neg,refl:cl};
 }
 return null;
}
function ehInfinitivo(t){var c=idx().forma[t.n];return !!(c&&c.some(function(x){return x.tempo==="inf"}))&&!idx().fechada[t.n];}
function parseInf(ts,i){
 var j=i,partes=[];
 if(ts[j]&&/^(a|de|para|pra)$/.test(ts[j].n))j++;
 if(!ts[j]||!ehInfinitivo(ts[j]))return null;
 while(j<ts.length&&!PONT.test(ts[j].t)){partes.push(ts[j].t.toLowerCase());j++;}
 return {txt:partes.join(" "),next:j};
}
function conjugar(l,tempo,idx){var c=idx_conj(l);return c&&c[tempo]?c[tempo][idx]:null;}
function idx_conj(l){return idx().conj[l];}

/* ---------- analise de uma clausula ---------- */
function resolverPron(p,estado){
 var u=(estado&&estado.ultima)||{};
 if(p==="ele"||p==="eles")return u.m||u.qualquer||null;
 if(p==="ela"||p==="elas")return u.f||u.qualquer||null;
 return null;
}
function analisarClausula(ts,pergunta,estado){
 var X=idx(),cl={tipo:"afirmacao",texto:ts.map(function(t){return t.t}).join(" ")};
 if(!ts.length){cl.tipo="vazio";return cl;}
 var norm=ts.map(function(t){return t.n}).join(" ");
 /* expressoes feitas */
 if(/^lume$/.test(norm)){cl.tipo="social";cl.social="vocativo";return cl;}
 if(/^e tu$/.test(norm)){cl.tipo="social";cl.social="ecoada";return cl;}
 if(/^(que|ah que|ainda) (bom|otimo|fixe|giro|bem)$/.test(norm)||norm==="ainda bem"){cl.tipo="social";cl.social="reacao_pos";return cl;}
 if(/^(que|ah que) (pena|chato|triste|mau|horrivel)$/.test(norm)){cl.tipo="social";cl.social="reacao_neg";return cl;}
 if(/^tudo (bem|bom|ok)( contigo| com voce| consigo)?$/.test(norm)){cl.tipo="social";cl.social="bot_estado";return cl;}
 if((/^(ola|oi|boas|bom dia|boa tarde|boa noite|obrigad[oa]|valeu)\b/.test(norm)&&ts.length<=4)||(/^(sim|nao|ok|claro|talvez|pois)$/.test(norm))){cl.delegar="curta";return cl;}
 if(/^(eu )?(tenho|tinha) (uma|duas|algumas|umas) (pergunta|perguntas|duvida|duvidas)\b/.test(norm)){cl.tipo="social";cl.social="convite";return cl;}
 var vb=acharVerbo(ts,0,false)||acharVerbo(ts,0,true);
 if(!vb){cl.delegar="sem_verbo";return cl;}
 cl.v={l:vb.l,tempo:vb.tempo,pess:vb.pess,idx:vb.idx,forma:vb.forma,sem:D.sem[vb.l]||"acao"};
 cl.neg=vb.neg;
 /* antes do verbo: sujeito, adverbios, interrogativos */
 var pre=ts.slice(0,vb.i),k=0,sujeito=null,pk=null,antes=null;
 while(k<pre.length){
  var t=pre[k];
  if(PONT.test(t.t)||D.neg.indexOf(t.n)>=0||D.clitico.indexOf(t.n)>=0){k++;continue;}
  if(D.advTempo.indexOf(t.n)>=0){cl.quando=cl.quando||t.n;k++;continue;}
  if(has(D.interrog,t.n)&&!(t.n==="que"&&pre[k-1]&&pre[k-1].n==="o")){pk=D.interrog[t.n];k++;continue;}
  if(t.n==="o"&&pre[k+1]&&pre[k+1].n==="que"){pk="o_que";k+=2;continue;}
  if(has(D.pronomes,t.n)||t.t==="nós"){sujeito={pron:D.pronomes[t.n]?D.pronomes[t.n].p:"nos"};k++;continue;}
  var r=parseNP(pre,k,{aceitaDesconhecido:true});
  if(r){if(sujeito&&sujeito.np)antes=sujeito.np;sujeito={np:r.np};k=r.next;continue;}
  k++;
 }
 if(sujeito&&sujeito.np&&/^(quantidade|qual|o_que)$/.test(pk||"")&&(vb.pess==="1s"||vb.pess==="2s")){antes=sujeito.np;sujeito=null;}
 var posv=ts.slice(vb.i+1);
 /* objeto antecipado: "Quantos amigos eu tenho?" */
 if(sujeito&&sujeito.pron&&sujeito.np===undefined&&pre.length){var rr=null;for(var z=0;z<pre.length&&!rr;z++){if(has(D.interrog,pre[z].n))continue;if(PONT.test(pre[z].t)||D.clitico.indexOf(pre[z].n)>=0||D.neg.indexOf(pre[z].n)>=0||has(D.pronomes,pre[z].n))continue;var q0=parseNP(pre,z,{aceitaDesconhecido:true});if(q0){rr=q0.np;}}if(rr)antes=rr;}
 /* sujeito depois do verbo: "Como se chama o meu irmao?" */
 if(!sujeito&&D.sem[vb.l]==="nome"&&pk){var rs=parseNP(posv,0,{});if(rs){sujeito={np:rs.np};posv=posv.slice(rs.next);}}
 /* sujeito implicito pela pessoa do verbo */
 if(!sujeito){
  if(vb.pess==="1s")sujeito={pron:"eu"};else if(vb.pess==="2s")sujeito={pron:"tu"};
  else if(vb.pess==="3s"||vb.pess==="3p"){
   if(!pergunta&&!pk){cl.delegar="comando";return cl;}
   cl.delegar=(vb.l==="ser"&&/^(qual|quem|quando|onde)$/.test(pk||""))?"conhecimento":"pergunta_geral";return cl;
  }else sujeito={pron:"nos"};
 }
 if(sujeito.pron==="eu")cl.s="eu";else if(sujeito.pron==="tu")cl.s="lume";
 else if(sujeito.pron==="nos")cl.s="nos";
 else if(sujeito.pron){var id=resolverPron(sujeito.pron,estado);if(id)cl.s={id:id};else{cl.irresolvido=sujeito.pron;cl.s=null;}}
 else cl.s={np:sujeito.np};
 /* afirmacoes dirigidas ao proprio Lume ("tens nome"): nao sao factos da pessoa */
 if(cl.s==="lume"&&!pergunta&&!pk){cl.delegar="sobre_lume";return cl;}
 /* pergunta */
 if(pergunta||pk)cl.tipo="pergunta";
 cl.pk=pk||(pergunta?"sim_nao":null);
 /* adverbios depois do verbo */
 posv=posv.filter(function(t){if(D.advTempo.indexOf(t.n)>=0){cl.quando=cl.quando||t.n;return false}return !(PONT.test(t.t)||(D.clitico.indexOf(t.n)>=0&&posv[0]===t));});
 var sem=cl.v.sem,np1,r2;
 /* perguntas dirigidas ao Lume */
 if(cl.tipo==="pergunta"&&cl.s==="lume"){
  if(/^(ser|chamar)$/.test(vb.l)&&(pk==="quem"||pk==="como")){cl.delegar="identidade_bot";return cl;}
  if(sem==="opiniao"){if(/\bvou\b/.test(norm)){cl.bot="previsao";return cl;}cl.delegar="opiniao";return cl;}
  if(vb.l==="ter"){r2=parseNPs(posv,0,{aceitaDesconhecido:true});cl.os=r2?r2.nps:(antes?[antes]:[]);cl.bot=(cl.os[0]&&cl.os[0].tipo==="ano")?"idade":"posse";return cl;}
  if(vb.l==="estar"){cl.bot="estado";return cl;}
  if(vb.l==="fazer"&&pk==="o_que"){cl.bot="acao";return cl;}
  if(sem==="gosto"){cl.bot="gosto";return cl;}
  cl.delegar="pergunta_bot";return cl;
 }
 if(cl.tipo==="pergunta"&&sem==="opiniao"){if(/\bvou\b/.test(norm)){cl.bot="previsao";return cl;}cl.delegar="opiniao";return cl;}
 /* perguntas de conhecimento (nao falam de quem fala) */
 if(cl.tipo==="pergunta"&&/^(qual|quem|quando|onde)$/.test(pk||"")&&vb.l==="ser"){cl.delegar="conhecimento";return cl;}
 /* complemento por significado */
 function nps(aceita){var r=parseNPs(posv,0,{aceitaDesconhecido:aceita});if(r)cl.resto=posv.slice(r.next).filter(function(t){return !PONT.test(t.t)}).length;return r?r.nps:null;}
 function aposPrep(re){var f=posv[0];if(f&&re.test(f.n)){var r=parseNP(posv,1,{aceitaDesconhecido:true});if(r)return {np:r.np,prep:f.t.toLowerCase()};}return null;}
 if(sem==="posse"){
  var L=nps(true);
  if(L&&L[0].tipo==="ano"&&typeof L[0].q==="number"){cl.r="idade";cl.o=L[0].q;return cl;}
  if(L&&L.length===1&&has(D.comEstados,L[0].tipo)&&cl.tipo!=="pergunta"){cl.r="estado";cl.fisico=L[0].tipo;return cl;}
  cl.r="tem";cl.os=L||(antes?[antes]:[]);
  if(!L&&!antes&&cl.tipo!=="pergunta")cl.delegar="sem_objeto";
 }else if(sem==="identidade"){
  if(posv[0]&&/^(de|do|da)$/.test(posv[0].n)){
   var pp=aposPrep(/^(de|do|da)$/);
   if(pp&&pp.np.nome){cl.r=(posv[0].n==="de"&&cl.s&&cl.s.np===undefined)?"origem":"pertence_a";cl.o={nome:pp.np.nome,prep:pp.prep};return cl;}
  }
  if(posv[0]&&posv[0].n==="mais"&&posv[1]&&X.adj[posv[1].n]){
   var ad=X.adj[posv[1].n][0],q=posv[2]&&posv[2].n==="que"?posv.slice(3):null,ob=null;
   if(q&&q.length){if(has(D.pronomes,q[0].n))ob={pron:D.pronomes[q[0].n].p};else{var rq=parseNP(q,0,{aceitaDesconhecido:true});if(rq)ob={np:rq.np};}}
   if(ob){cl.r="comparativo";cl.adj=ad;cl.o=ob;return cl;}
  }
  var rn=parseNP(posv,0,{aceitaDesconhecido:false});
  if(rn){
   if(cl.s&&cl.s.np&&cl.s.np.desconhecido&&rn.np.cls==="relacao"&&rn.np.dono){var sn0=cl.s.np;sn0.nome=cap(sn0.disp);sn0.tipo="pessoa";sn0.cls="nome";sn0.desconhecido=false;}
   cl.resto=posv.slice(rn.next).filter(function(t){return !PONT.test(t.t)}).length;
   cl.r=rn.np.cls==="profissao"?"profissao":(rn.np.dono?"relacao":"e");cl.o=rn.np;return cl;}
  if(posv[0]&&X.adj[posv[0].n]){cl.r="atributo";cl.adj=X.adj[posv[0].n][0];return cl;}
  cl.delegar="sem_complemento";
 }else if(sem==="estado"){
  if(posv[0]&&X.adj[posv[0].n]){cl.adj=X.adj[posv[0].n][0];cl.r="estado";if(cl.adj.sens)cl.sens=true;return cl;}
  if(posv[0]&&posv[0].n==="com"&&posv[1]){cl.r="estado";cl.fisico=posv[1].n;return cl;}
  var pe=aposPrep(/^(em|no|na)$/);
  if(pe){cl.r="esta_em";cl.o=pe.np;cl.prep=pe.prep;return cl;}
  cl.delegar="sem_complemento";
 }else if(sem==="local"){
  var pl=aposPrep(/^(em|no|na|nos|nas)$/);
  if(pl){cl.r="mora_em";cl.o=pl.np;cl.prep=pl.prep;return cl;}
  cl.delegar="sem_complemento";
 }else if(sem==="gosto"||sem==="desejo"||sem==="necessidade"){
  var rel=sem==="gosto"?"gosta_de":sem==="desejo"?"quer":"precisa_de";
  if(sem==="necessidade"&&posv[0]&&posv[0].n==="de"&&posv[1]&&posv[1].n==="ajuda"){cl.delegar="capacidades";return cl;}
  var inf=sem==="desejo"?parseInf(posv,0):(posv[0]&&/^(de|a)$/.test(posv[0].n)?parseInf(posv,1):null);
  if(inf){cl.r=rel;cl.o={inf:inf.txt};return cl;}
  var po=sem==="desejo"?parseNP(posv,0,{aceitaDesconhecido:true}):aposPrep(/^de$/)&&{np:aposPrep(/^de$/).np};
  if(po&&sem!=="gosto"){cl.delegar="pedido";return cl;}
  if(po){cl.r=rel;cl.o=po.np;return cl;}
  cl.delegar="sem_complemento";
 }else if(sem==="trabalho"){
  var pt=aposPrep(/^(em|no|na|nos|nas)$/);
  if(pt){cl.r="trabalha_em";cl.o=pt.np;cl.prep=pt.prep;return cl;}
  cl.delegar="sem_complemento";
 }else if(sem==="nome"){
  var pn=parseNP(posv,0,{});
  if(pn&&pn.np.nome){
   var nomes=[pn.np.nome],jn=pn.next;
   while(posv[jn]&&posv[jn].n==="e"&&posv[jn+1]){var p2=parseNP(posv,jn+1,{});if(p2&&p2.np.nome){nomes.push(p2.np.nome);jn=p2.next;}else break;}
   cl.resto=posv.slice(jn).filter(function(t){return !PONT.test(t.t)}).length;
   if(nomes.length>1&&cl.s&&cl.s.np&&numNP(cl.s.np)==="s")cl.resto=cl.resto||1;
   cl.r="chama_se";cl.o={nome:nomes.join(" e "),nomes:nomes};return cl;}
  if(cl.tipo==="pergunta"){cl.r="chama_se";return cl;}
  var nl=nomeLivre(posv);
  if(nl){if(nl.length>1&&cl.s&&cl.s.np&&numNP(cl.s.np)==="s")cl.resto=1;cl.r="chama_se";cl.o={nome:nl.join(" e "),nomes:nl};return cl;}
  cl.delegar="sem_complemento";
 }else if(sem==="perda"||sem==="ganho"||sem==="compra"){
  var L2=nps(true);
  if(L2){cl.r=sem==="perda"?"perdeu":sem==="ganho"?"ganhou":"comprou";cl.os=L2;return cl;}
  cl.delegar="sem_complemento";
 }else{
  cl.delegar="verbo_"+sem;
 }
 return cl;
}

/* ---------- frases e clausulas ---------- */
function analisar(texto,estado){
 var ts=tokens(texto),frases=[],cur=[];
 ts.forEach(function(t){
  if(/^[?!.;]$/.test(t.t)){frases.push({ts:cur,perg:t.t==="?"});cur=[];}else cur.push(t);
 });
 if(cur.length)frases.push({ts:cur,perg:false});
 var cls=[];
 frases.forEach(function(f){
  var a=f.ts;
  if(a.length&&a[0].n==="lume"){a=a.slice(1);if(a.length&&a[0].t===",")a=a.slice(1);if(!a.length){var c0=analisarClausula(f.ts.slice(0,1),f.perg,estado);cls.push(c0);return;}}
  /* separa "..., e/mas ..." quando a segunda parte tem verbo ou e "e tu" */
  var partes=[],ini=0;
  for(var i=1;i<a.length;i++){
   if(a[i].n==="e"||a[i].t===","||a[i].n==="mas"){
    var dir=a.slice(i+1);
    var soTu=dir.length===1&&dir[0].n==="tu";
    var ok=dir.length&&(soTu||acharVerbo(dir,0,false));
    if(ok){partes.push(a.slice(ini,i));ini=soTu?i:i+1;if(soTu)break;}
   }
  }
  partes.push(a.slice(ini));
  partes.forEach(function(p,ix){
   if(p.length&&p[0].n==="e"&&p.length>1&&ix>0&&!(p.length===2&&p[1].n==="tu"))p=p.slice(1);
   var x=analisarClausula(p,f.perg&&ix===partes.length-1,estado);
   x.herdaDe=ix>0?cls[cls.length-1]:null;
   cls.push(x);
  });
 });
 return cls;
}

/* ---------- estado e factos ---------- */
function novoEstado(){return {seq:0,entidades:{},factos:[],ultima:{},fseq:0,turnos:0,espera:null,dito:[]};}
function chaveDono(d){return d===null||d===undefined?"-":(typeof d==="string"?d:"n:"+d.nome);}
function acharEntidade(E,tipo,dono){
 var r=null;Object.keys(E.entidades).forEach(function(id){var e=E.entidades[id];if(e.tipo===tipo&&chaveDono(e.dono)===chaveDono(dono))r=id;});
 return r;
}
function acharPorNome(E,nome){var r=null;Object.keys(E.entidades).forEach(function(id){E.entidades[id].nomes.forEach(function(n){if(nz(n)===nz(nome))r=id;});});return r;}
function entidade(E,np,tocar){
 var id=np.nome?acharPorNome(E,np.nome):acharEntidade(E,np.tipo,np.dono);
 if(!id&&np.nome){id="e"+(++E.seq);E.entidades[id]={tipo:"pessoa",cls:"nome",gen:null,dono:np.dono||null,nomes:[np.nome],q:null};}
 if(!id){id="e"+(++E.seq);E.entidades[id]={tipo:np.tipo,cls:np.cls,gen:np.gen==="mf"?null:np.gen,dono:np.dono,nomes:np.nome?[np.nome]:[],q:null};}
 var e=E.entidades[id];
 if(np.gen&&np.gen!=="mf"&&e.gen&&e.gen!==np.gen)e.gen="mf";else if(np.gen&&np.gen!=="mf"&&!e.gen)e.gen=np.gen;
 if(tocar!==false&&(e.cls==="relacao"||e.cls==="nome"||np.tipo==="pessoa")){
  var g=e.gen||"m";E.ultima[g==="f"?"f":"m"]=id;E.ultima.qualquer=id;
 }
 return id;
}
function facto(E,f,agora){
 f.id="f"+(++E.fseq);f.quando=agora;
 var dup=-1;E.factos.forEach(function(x,i){if(x.r===f.r&&x.s===f.s&&x.o===f.o&&!x.neg===!f.neg&&f.r!=="estado"&&f.r!=="perdeu")dup=i;});
 if(dup>=0){f.id=E.factos[dup].id;E.factos[dup]=f;}else E.factos.push(f);
 return f;
}
function subjId(E,cl){
 if(cl.s==="eu"||cl.s==="lume"||cl.s==="nos")return cl.s;
 if(cl.s&&cl.s.id)return cl.s.id;
 if(cl.s&&cl.s.np){var np=cl.s.np;if(np.nome&&!np.dono&&np.tipo==="pessoa")return entidade(E,np);if(np.tipo&&(np.dono||np.def))return entidade(E,np);}
 return null;
}
function registar(E,cl,agora){
 if(cl.tipo!=="afirmacao"||cl.delegar||cl.irresolvido||!cl.r||cl.resto>0)return [];
 var s=subjId(E,cl);if(!s)return [];
 var novos=[],base={s:s,r:cl.r,neg:!!cl.neg,frase:cl.texto};
 if(cl.sens)base.sensivel=true;
 if(cl.r==="tem"){
  (cl.os||[]).forEach(function(np){
   if(!np.dono)np.dono=s;
   var singular=np.num!=="p"&&typeof np.q!=="string"&&!(typeof np.q==="number"&&np.q>1);
   var id=entidade(E,np,singular&&np.cls==="relacao"),e=E.entidades[id];
   if(np.q!==null&&np.q!==undefined)e.q=np.q;
   if(cl.neg)e.q=0;
   novos.push(facto(E,{s:s,r:"tem",o:id,q:cl.neg?0:(np.q!==undefined?np.q:null),neg:!!cl.neg,frase:cl.texto},agora));
  });
 }else if(cl.r==="chama_se"){
  if(cl.o&&cl.o.nome){
   if(cl.s&&cl.s!=="eu"&&s!=="eu"&&E.entidades[s]){var ns=E.entidades[s].nomes;(cl.o.nomes||[cl.o.nome]).forEach(function(nm){if(ns.indexOf(nm)<0)ns.push(nm);});E.ultima.qualquer=s;}
   novos.push(facto(E,{s:s,r:"chama_se",o:cl.o.nome,frase:cl.texto},agora));
  }
 }else if(cl.r==="idade"){novos.push(facto(E,{s:s,r:"idade",o:cl.o,frase:cl.texto},agora));
 }else if(cl.r==="profissao"){novos.push(facto(E,{s:s,r:"profissao",o:cl.o.tipo,frase:cl.texto},agora));
 }else if(cl.r==="relacao"){
  var sid=(typeof s==="string"&&E.entidades[s])?s:null;
  if(sid){ /* "ela e minha amiga", "A Ana e minha vizinha": a entidade passa a ter este papel */
   var ex=E.entidades[sid];ex.tipo=cl.o.tipo;ex.dono=cl.o.dono;ex.cls=cl.o.cls;if(cl.o.gen&&cl.o.gen!=="mf")ex.gen=cl.o.gen;
   if(cl.s&&cl.s.np&&cl.s.np.nome&&ex.nomes.indexOf(cl.s.np.nome)<0)ex.nomes.push(cl.s.np.nome);
   E.ultima[ex.gen==="f"?"f":"m"]=sid;E.ultima.qualquer=sid;
   novos.push(facto(E,{s:sid,r:"relacao",o:cl.o.tipo,frase:cl.texto},agora));
  }else{var ide=entidade(E,cl.o);novos.push(facto(E,{s:s,r:"relacao",o:ide,frase:cl.texto},agora));}
 }else if(cl.r==="comparativo"){
  var o2=cl.o.pron==="eu"?"eu":cl.o.pron==="tu"?"lume":cl.o.np?entidade(E,cl.o.np):null;
  if(o2)novos.push(facto(E,{s:s,r:"mais_"+cl.adj.tipo+"_que",o:o2,frase:cl.texto},agora));
 }else if(cl.r==="estado"){
  var ob=cl.adj?cl.adj.tipo:cl.fisico;
  var f=facto(E,{s:s,r:"estado",o:ob,frase:cl.texto,exp:(agora||Date.now())+86400000},agora);if(cl.sens)f.sensivel=true;novos.push(f);
 }else if(cl.r==="atributo"){novos.push(facto(E,{s:s,r:"atributo",o:cl.adj.tipo,frase:cl.texto},agora));
 }else if(cl.r==="mora_em"||cl.r==="esta_em"){
  var nm=cl.o&&(cl.o.nome||cl.o.disp||cl.o.tipo);
  novos.push(facto(E,{s:s,r:cl.r,o:nm,prep:cl.prep,frase:cl.texto,exp:cl.r==="esta_em"?(agora||Date.now())+86400000:undefined},agora));
 }else if(cl.r==="gosta_de"||cl.r==="quer"||cl.r==="precisa_de"){
  var obj=cl.o.inf||cl.o.nome||cl.o.disp||cl.o.tipo;
  novos.push(facto(E,{s:s,r:cl.r,o:obj,frase:cl.texto},agora));
 }else if(cl.r==="perdeu"||cl.r==="ganhou"||cl.r==="comprou"){
  (cl.os||[]).forEach(function(np){var id=entidade(E,np,false);novos.push(facto(E,{s:s,r:cl.r,o:id,frase:cl.texto},agora));});
 }else if(cl.r==="trabalha_em"){
  novos.push(facto(E,{s:s,r:"trabalha_em",o:cl.o.nome||cl.o.disp||cl.o.tipo,prep:cl.prep,frase:cl.texto},agora));
 }else if(cl.r==="pertence_a"){
  novos.push(facto(E,{s:s,r:"pertence_a",o:cl.o.nome,frase:cl.texto},agora));
 }
 return novos;
}

/* ---------- escrever respostas ---------- */
function artDef(g,p){return g?(p?"as":"a"):(p?"os":"o");}
function artInd(g,p){return g?(p?"umas":"uma"):(p?"uns":"um");}
function possTu(g,p){return g?(p?"tuas":"tua"):(p?"teus":"teu");}
function numTxt(n,g){if(n===1)return g?"uma":"um";if(n===2)return g?"duas":"dois";return String(n);}
function numNP(np){return (np.num==="p"||(typeof np.q==="number"&&np.q>1)||typeof np.q==="string")?"p":"s";}
function formaNome(tipo,g,pl,disp){
 var s=idx().porTipo[tipo];
 if(!s)return disp?(pl&&!/s$/.test(disp)?disp+"s":disp):tipo;
 if(g&&s.f)return pl?plural(s.f,s.fpl):s.f;
 if(!g&&s.m)return pl?plural(s.m,s.pl):s.m;
 var w=s.m||s.f;return pl?plural(w,s.pl):w;
}
function renderNP(np){
 if(np.nome&&(np.tipo==="pessoa"||!np.tipo))return np.nome;
 var g=np.gen==="f"?1:0,pl=np.num==="p"||(typeof np.q==="number"&&np.q>1)||(typeof np.q==="string");
 var nome=formaNome(np.tipo,g,pl,np.disp),p=[];
 if(np.cls==="profissao")return nome;
 if(np.dem)p.push(np.dem);
 else if((np.dono==="eu"||np.dono==="lume")&&(np.possExpl||np.def)){
  if(np.def||np.q===null||np.q===undefined)p.push(artDef(g,pl),np.dono==="eu"?possTu(g,pl):"meu".replace("meu",g?(pl?"minhas":"minha"):(pl?"meus":"meu")));
  else p.push(qNP(np,g));
 }else if(np.q!==null&&np.q!==undefined&&np.q!==0){
  p.push(qNP(np,g));
 }else if(np.indef)p.push(artInd(g,pl));
 else if(np.def)p.push(artDef(g,pl));
 p.push(nome);
 if(np.donoTxt)p.push(np.donoTxt);
 return p.join(" ");
}
function qNP(np,g){return np.qDig?String(np.q):qTxt(np.q,g);}
function qTxt(q,g){if(typeof q==="number")return numTxt(q,g);return D.qtxt[q]?D.qtxt[q][g]:String(q);}
function escolher(chave,E){var a=D.resp[chave]||[""];E.ctr=(E.ctr||0)+1;return a[(E.ctr-1)%a.length];}
function preencher(t,c){return t.replace(/\{(\w+)\}/g,function(m,k){return c[k]!==undefined?c[k]:""});}
function dizer(E,chave,c){return preencher(escolher(chave,E),c||{});}
/* nos de frase para o realizador (gerar.js): a frase e calculada, nao copiada */
function noV(l,pess,extra){var v={lema:l,tempo:"pres",pess:pess},k;if(extra)for(k in extra)v[k]=extra[k];return v;}
function noFrase(v,compl,extra){var f={forma:"Frase",v:v,compl:compl||[]},k;if(extra)for(k in extra)f[k]=extra[k];return f;}
function noPergunta(v,compl,extra){var f=noFrase(v,compl,extra);f.forma="Pergunta";return f;}
/* memoria do que o Lume ja disse (E.dito): evita repetir a abertura e o seguimento das ultimas respostas */
function recentes(E,campo){return (E.dito||[]).filter(function(x){return x[campo]!==null&&x[campo]!==undefined}).slice(-2).map(function(x){return x[campo]});}
function escolherAto(E,ids,campo){var rec=recentes(E,campo);for(var i=0;i<ids.length;i++)if(rec.indexOf(ids[i])<0)return i;return 0;}
function lembrar(E,marca,ato){E.dito=E.dito||[];E.dito.push({m:marca,a:ato});if(E.dito.length>6)E.dito.shift();}
function segTxt(E,chave,foco){
 var a=D.seg&&D.seg[chave];if(!a)return null;
 var ids=a.map(function(x,i){return "seg:"+chave+":"+i;}),i=escolherAto(E,ids,"a"),it=a[i];
 lembrar(E,null,ids[i]);
 if(typeof it==="string")return it;
 if(it.e)E.querEspera={tipo:it.e,foco:foco||null,ato:ids[i]};
 return it.t;
}
/* tenta o realizador; se nao puder (ou o verificador recusar), usa a frase antiga */
function gerar(E,no,chave,campos){
 var G=root.LumeLinguaGerar;
 if(G&&G.pronto){var t=G.realizar(no);if(t)return t;}
 return dizer(E,chave,campos);
}
function verbo2(cl,tu){ /* conjuga o verbo da frase para "tu" no mesmo tempo */
 var f=conjugar(cl.v.l,cl.v.tempo,1);return f||cl.v.forma;
}
function quandoTxt(cl){return cl.quando&&/^(hoje|ontem|agora|amanha)$/.test(cl.quando)?" "+cl.quando:"";}

function npDeEntidade(E,id){var e=E.entidades[id];return {tipo:e.tipo,gen:e.gen,num:"s",def:true,dono:e.dono,cls:e.cls};}
/* "Tenho um irmao": reconhece o facto e escolhe um ato de fala a seguir (perguntar o nome, como e, convidar...) */
function responderPosse(E,cl,n0,plur,pool,lista){
 var A=D.atos,G=root.LumeLinguaGerar;
 var foco={tipo:n0.tipo,gen:n0.gen,num:plur?"p":"s",def:true,dono:"eu",cls:n0.cls,disp:n0.disp};
 var alts=A.seguir[pool],ai=escolherAto(E,alts.map(function(a){return a.id;}),"a");
 var mi=escolherAto(E,A.marcas.map(function(m){return "m:"+m;}),"m"),marca=A.marcas[mi],ato=alts[ai];
 var no={forma:"Texto",partes:[noFrase(noV("ter","2s"),[{forma:"SNs",lista:cl.os}],marca?{marca:marca}:null),ato.no]};
 var t=(G&&G.pronto)?G.realizar(no,{foco:foco}):null;
 if(t){lembrar(E,"m:"+marca,ato.id);if(ato.espera&&(ato.espera!=="nome"||!plur))E.querEspera={tipo:ato.espera,foco:foco,ato:ato.id};return t;}
 return dizer(E,pool==="coisa"?"posse_coisa":(plur?"posse_relacao_plur":"posse_relacao_sing"),{np:lista});
}
function descrever(E,cl){
 /* respostas a partir do significado; null = deixar para o resto do Lume */
 if(cl.delegar)return null;
 if(cl.irresolvido)return dizer(E,"irresolvido",{ele:cl.irresolvido});
 if(cl.tipo==="social"){
  if(cl.social==="vocativo")return dizer(E,"vocativo");
  if(cl.social==="convite")return dizer(E,"convite");
  if(cl.social==="reacao_pos")return dizer(E,"reacao_pos");
  if(cl.social==="reacao_neg")return dizer(E,"reacao_neg");
  if(cl.social==="bot_estado")return dizer(E,"bot_estado");
  if(cl.social==="ecoada"){
   var h=cl.herdaDe;
   if(h&&h.r==="tem"&&h.os&&h.os.length&&!h.neg)return dizer(E,"ecoada_posse",{np:renderNP(h.os[0]).replace(/^(um|uma|uns|umas|muitos|muitas|dois|duas|vários|várias|alguns|algumas|\d+) /,"")});
   return null;
  }
 }
 if(cl.delegar)return null;
 if(cl.bot==="posse"){var o=(cl.os&&cl.os[0])||null;return dizer(E,"bot_posse",{np:o?renderNP(o).replace(/^(um|uma|uns|umas|muitos|muitas|dois|duas) /,""):"isso"});}
 if(cl.bot==="estado")return dizer(E,"bot_estado");
 if(cl.bot==="idade")return dizer(E,"bot_idade");
 if(cl.bot==="acao")return dizer(E,"bot_acao");
 if(cl.bot==="gosto")return dizer(E,"bot_gosto");
 if(cl.bot==="previsao")return dizer(E,"previsao");
 /* perguntas sobre o que a pessoa ja disse */
 if(cl.tipo==="pergunta"){
  if(cl.pk==="quantidade"&&cl.r==="tem"&&cl.os&&cl.os[0]){
   var np=cl.os[0],id=acharEntidade(E,np.tipo,"eu");
   var fs=E.factos.filter(function(f){return f.r==="tem"&&f.s==="eu"&&f.o===id});
   var txt=renderNP({tipo:np.tipo,gen:np.gen,num:"p",cls:np.cls,disp:np.disp,q:null,indef:false,def:false});
   if(fs.length){
    var f0=fs[fs.length-1],e=E.entidades[id];
    var disse=noV("dizer","2s",{tempo:"pret"}),pl0={tipo:np.tipo,gen:np.gen,num:"p",cls:np.cls,disp:np.disp};
    if(f0.neg||e.q===0)return gerar(E,noFrase(disse,[{forma:"Sub",conj:"que",frase:noFrase(noV("ter","2s",{neg:true}),[{forma:"SN",np:pl0}])}],{cl:"me"}),"pergunta_quantidade_zero",{np:txt});
    var dito=(e.q!==null&&e.q!==undefined)?{tipo:np.tipo,gen:e.gen,num:e.q===1?"s":"p",cls:np.cls,q:e.q,disp:np.disp}:pl0;
    return gerar(E,noFrase(disse,[{forma:"Sub",conj:"que",frase:noFrase(noV("ter","2s"),[{forma:"SN",np:dito}])}],{cl:"me"}),"pergunta_quantidade_sim",{np:renderNP(dito)});
   }
   return gerar(E,noFrase(noV("dizer","2s",{tempo:"pret",neg:true}),[{forma:"Sub",fronte:[np.gen==="f"?"quantas":"quantos",{forma:"SN",np:{tipo:np.tipo,gen:np.gen,num:"p",cls:np.cls,disp:np.disp}}],frase:noFrase(noV("ter","2s"),[])}],{cl:"me",adv:"Ainda"}),"pergunta_quantidade_nao",{np:txt});
  }
  if(cl.r==="chama_se"&&cl.s&&cl.s.np){
   var sn=cl.s.np,ide=acharEntidade(E,sn.tipo,sn.dono),dn=renderNP({tipo:sn.tipo,gen:sn.gen,num:numNP(sn),def:true,dono:sn.dono,cls:sn.cls,disp:sn.disp});
   if(!ide)return dizer(E,"pergunta_nome_sement",{tipo:sn.disp||sn.tipo});
   var nomes=E.entidades[ide].nomes,dnNo={tipo:sn.tipo,gen:sn.gen,num:numNP(sn),def:true,dono:sn.dono,cls:sn.cls,disp:sn.disp};
   if(nomes.length)return gerar(E,noFrase(noV("chamar","auto",{refl:"se"}),[{forma:"Lit",texto:nomes.join(" e ")}],{suj:{np:dnNo}}),"pergunta_nome_sim",{Np:cap(dn),nome:nomes.join(" e ")});
   return gerar(E,noFrase(noV("dizer","2s",{tempo:"pret",neg:true}),[{forma:"Sub",fronte:["como"],frase:noFrase(noV("chamar","auto",{refl:"se"}),[],{suj:{np:dnNo},inv:true})}],{cl:"me",adv:"Ainda"}),"pergunta_nome_nao",{np:dn});
  }
  return null;
 }
 /* afirmacoes: so se a frase foi percebida ate ao fim */
 if(cl.resto>0)return null;
 /* "O meu pai tem um carro", "Temos dois carros": nao e a pessoa a falar de si, por isso nao se responde como se fosse */
 if(cl.s!=="eu"&&/^(tem|idade|profissao|mora_em|gosta_de|quer|precisa_de|perdeu|ganhou)$/.test(cl.r||""))return null;
 var q=quandoTxt(cl);
 if(cl.r==="tem"&&cl.os&&cl.os.length){
  var lista=cl.os.map(function(n){return renderNP(n)}).join(" e ");
  if(cl.neg){
   var pls=cl.os.map(function(n){return {tipo:n.tipo,gen:n.gen,num:"p",cls:n.cls,disp:n.disp}});
   return gerar(E,{forma:"Texto",partes:[noFrase(noV("ter","2s",{neg:true}),[{forma:"SNs",lista:pls}]),noPergunta(noV("querer","2s"),[{forma:"Lit",texto:"falar sobre isso"}])]},"posse_neg",{np:pls.map(function(n){return renderNP(n)}).join(" e ")});
  }
  var n0=cl.os[0],plur=n0.num==="p"||cl.os.length>1||(typeof n0.q==="number"&&n0.q>1)||typeof n0.q==="string";
  var contados=plur&&cl.os.every(function(n){return typeof n.q==="number"});
  if(cl.os.length>1){ /* varios objetos: o seguimento fala de todos (so se foram contados) */
   if(n0.cls==="relacao"&&contados)return gerar(E,{forma:"Texto",partes:[noFrase(noV("ter","2s"),[{forma:"SNs",lista:cl.os}]),noPergunta(noV("chamar","3p",{refl:"se"}),[],{fronte:["como"]})]},"posse_relacao_plur",{np:lista});
   return dizer(E,n0.cls==="relacao"?"posse_relacao_plur":"posse_coisa",{np:lista});
  }
  return responderPosse(E,cl,n0,plur,n0.cls==="relacao"?((!plur||contados)?"relacao_unico":"relacao_vago"):"coisa",lista);
 }
 if(cl.r==="idade")return dizer(E,"idade",{n:cl.o});
 if(cl.r==="profissao")return dizer(E,"profissao",{np:renderNP(cl.o)});
 if(cl.r==="chama_se"&&cl.s&&(cl.s.np||cl.s.id)&&cl.o){
  var s2=cl.s.np||npDeEntidade(E,cl.s.id),s2no={tipo:s2.tipo,gen:s2.gen,num:numNP(s2),def:true,dono:s2.dono,cls:s2.cls,disp:s2.disp};
  return gerar(E,{forma:"Texto",partes:[noFrase(noV("chamar","auto",{refl:"se"}),[{forma:"Lit",texto:cl.o.nome}],{suj:{np:s2no}}),{forma:"Literal",texto:segTxt(E,"conhecem",s2no)}]},"nome_outro",{Np:cap(renderNP(s2no)),nome:cl.o.nome});
 }
 if(cl.r==="chama_se")return null;
 if(cl.r==="esta_em"&&cl.o&&cl.s==="eu")return dizer(E,"esta_em",{prep:cl.prep,local:cl.o.nome||cl.o.disp||cl.o.tipo});
 if(cl.r==="trabalha_em"&&cl.o){var loc=cl.o.nome||cl.o.disp||cl.o.tipo;if(cl.s==="eu")return dizer(E,"trabalho_eu",{prep:cl.prep,local:loc});if(cl.s&&(cl.s.np||cl.s.id))return dizer(E,"trabalho_outro",{Np:cap(renderNP(cl.s.np||npDeEntidade(E,cl.s.id))),prep:cl.prep,local:loc});}
 if(cl.r==="mora_em"&&cl.o)return dizer(E,"local",{prep:cl.prep,nome:cl.o.nome||cl.o.disp||cl.o.tipo});
 if(cl.r==="gosta_de"){var ob=cl.o.inf||cl.o.disp||cl.o.nome||cl.o.tipo;return dizer(E,cl.neg?"gosto_neg":"gosto",{obj:ob});}
 if(cl.r==="quer")return dizer(E,"desejo",{obj:cl.o.inf||renderNP(cl.o)});
 if(cl.r==="precisa_de")return dizer(E,"necessidade",{obj:cl.o.inf||renderNP(cl.o)});
 if(cl.r==="estado"){
  if(cl.fisico){var d=D.comEstados[cl.fisico];return dizer(E,"estado_fisico",{x:cl.fisico,dica:d||"Queres falar sobre isso?"});}
  var propria=cl.s==="eu";
  if(!propria){
   if(cl.adj.sens&&cl.s&&(cl.s.np||cl.s.id)){
    var npS=cl.s.np||{tipo:E.entidades[cl.s.id].tipo,gen:E.entidades[cl.s.id].gen,num:"s",def:true,dono:E.entidades[cl.s.id].dono,cls:E.entidades[cl.s.id].cls};
    return dizer(E,"saude_outro",{np:renderNP(npS),verbo:cl.v.forma,adj:cl.adj.disp});
   }
   var npO=cl.s&&(cl.s.np||(cl.s.id&&npDeEntidade(E,cl.s.id)));
   if(npO&&cl.adj){
    var ck=cl.adj.pol==="neg"?"estado_outro_neg":cl.adj.pol==="pos"?"estado_outro_pos":"estado_outro_neu";
    return gerar(E,{forma:"Texto",partes:[noFrase(noV(cl.v.l,"auto",{tempo:cl.v.tempo}),[cl.adj.disp].concat(q?[q.trim()]:[]),{suj:{np:npO}}),{forma:"Literal",texto:segTxt(E,ck,npO)}]},ck,{Np:cap(renderNP(npO)),verbo:cl.v.forma,adj:cl.adj.disp,quando:q});
   }
   return null;
  }
  var chave=cl.adj.cat==="fisico"?"estado_adj_fisico":cl.adj.pol==="neg"?"estado_neg":cl.adj.pol==="pos"?"estado_pos":"estado_neu";
  var vf=cl.v.l==="ficar"&&cl.v.tempo==="pret"?conjugar("ficar","pret",1):(conjugar(cl.v.l,cl.v.tempo,1)||cl.v.forma);
  return gerar(E,{forma:"Texto",partes:[noFrase(noV(cl.v.l,"2s",{tempo:cl.v.tempo}),[cl.adj.disp].concat(q?[q.trim()]:[])),{forma:"Literal",texto:segTxt(E,chave)}]},chave,{verbo:cap(vf),adj:cl.adj.disp,quando:q});
 }
 if(cl.r==="perdeu"||cl.r==="ganhou"){
  var vv=conjugar(cl.v.l,cl.v.tempo,1)||cl.v.forma;
  return dizer(E,cl.r==="perdeu"?"perda":"ganho",{verbo:cap(vv),np:cl.os.map(function(n){return renderNP(n)}).join(" e "),quando:q});
 }
 if(cl.r==="pertence_a"){
  var sn2=cl.s&&cl.s.np;if(sn2)return dizer(E,"pertence",{np:cap(renderNP(sn2)),dono:cl.o.prep+" "+cl.o.nome});
 }
 if(cl.r==="relacao"){
  var el=cl.s&&cl.s.id?E.entidades[cl.s.id]:null;
  if(cl.s&&cl.s.np&&cl.s.np.nome){var gA=cl.o.gen;var art=gA==="f"?"A ":gA==="m"?"O ":"";
   var fNo={tipo:cl.o.tipo,gen:cl.o.gen,num:"s",def:true,dono:cl.o.dono,cls:cl.o.cls,disp:cl.o.disp};
   return art+cl.s.np.nome+" é "+renderNP(fNo)+". "+segTxt(E,"conhecem",fNo);}
  var ele=cl.s&&cl.s.id?(el&&el.gen==="f"?"Ela":"Ele"):"Isso";
  var npR=renderNP({tipo:cl.o.tipo,gen:cl.o.gen,num:"s",def:true,dono:cl.o.dono,cls:cl.o.cls,disp:cl.o.disp});
  var nm=el&&el.nomes.length?" "+el.nomes[0]:"";
  return dizer(E,nm?"ident_relacao_nome":"ident_relacao",{ele:ele,np:npR,nome:nm});
 }
 if(cl.r==="comparativo"){
  var a=cl.s&&cl.s.id?E.entidades[cl.s.id]:null,aTxt=a?renderNP({tipo:a.tipo,gen:a.gen,num:"s",def:true,dono:a.dono,cls:a.cls}):"isso";
  var bTxt=cl.o.pron==="eu"?"tu":cl.o.pron==="tu"?"eu":renderNP(cl.o.np);
  return dizer(E,"comparativo",{a:aTxt,adj:cl.adj.disp,b:bTxt});
 }
 return null;
}

/* ---------- API ---------- */
var NAO_NOME=/^(sim|nao|obrigad[oa]|ola|oi|ok|claro|talvez|pois|valeu|boas|tchau|adeus|depois|agora|nada|ninguem|nenhum|tambem|ainda|ja|entao|hoje|ontem|amanha|mais|menos|muito|pouco|tudo|isso|isto|aquilo)$/;
function palavraConhecida(n){var X=idx();return !!(X.fechada[n]||X.forma[n]||X.subst[n]||X.adj[n]||has(D.interrog,n)||NAO_NOME.test(n));}
/* nome escrito como a pessoa escreve no telemovel (muitas vezes em minusculas): 1 a 3 palavras que o Lume nao conhece de outro sitio */
function nomeLivre(ts){
 var p=ts.filter(function(t){return !PONT.test(t.t)});
 if(!p.length||p.length>5)return null;
 var nomes=[],atual=[];
 for(var i=0;i<p.length;i++){
  if(p[i].n==="e"){if(!atual.length)return null;nomes.push(atual.join(" "));atual=[];continue;}
  if(!/^[A-Za-zÀ-ÿ]+$/.test(p[i].t)||palavraConhecida(p[i].n))return null;
  atual.push(cap(p[i].t));
 }
 if(!atual.length)return null;
 nomes.push(atual.join(" "));
 return nomes.length<=3&&nomes.every(function(n){return n.split(" ").length<=3})?nomes:null;
}
function nomeDeResposta(texto){
 var t=String(texto||"").trim().replace(/[.!?]+$/,"").trim();
 var m=t.match(/^(?:chama[- ]se|chamo[- ]me|é o|é a)\s+(.+)$/i);if(m)t=m[1].trim();
 var ws=t.split(/\s+/);if(!ws.length||ws.length>3)return null;
 for(var i=0;i<ws.length;i++){
  var w=ws[i];
  if(!/^[A-Za-zÀ-ÿ]+$/.test(w))return null;
  if(/^[A-ZÀ-Ý]/.test(w)){if(ehFechada(nz(w))||has(D.interrog,nz(w))||NAO_NOME.test(nz(w)))return null;}
  else if(palavraConhecida(nz(w)))return null;
 }
 if(acharVerbo(tokens(t),0,false))return null;
 return ws.map(cap).join(" ");
}
var MAT_PALAVRAS=/\b(dobro|triplo|quadruplo|metade|soma|diferenca|produto|quociente|percentagem|por cento|equacao|juros|razao|proporcao|fracao|raiz|potencia)\b|%/;
/* um enunciado de Matematica (numeros + pergunta de quantidade, ou palavras de calculo) nao e conversa: o Lume resolve-o por outro lado */
function pareceEnunciado(texto){
 var n=nz(texto);
 var numero=/\d/.test(n)||/\b(dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|vinte|cem|mil)\b/.test(n);
 if(numero&&/\b(quantos|quantas|quanto|qual|quais)\b/.test(n))return true;
 if(MAT_PALAVRAS.test(n))return true;
 if(/\b(calcula|calcule|determina|determine|resolve|resolva|prova que|mostra que|demonstra)\b/.test(n))return true;
 return /\d\s*[-+*\/x×÷^=]\s*\d/.test(n);
}
/* ---------- fio da conversa: o que a pessoa responde depois de uma pergunta do Lume ---------- */
function euTxt(x){return x.replace(/\bteus\b/g,"meus").replace(/\btuas\b/g,"minhas").replace(/\bteu\b/g,"meu").replace(/\btua\b/g,"minha");}
function contrairDe(x){var m=x.match(/^(o|a|os|as) (.*)$/);return m?({o:"do",a:"da",os:"dos",as:"das"}[m[1]]+" "+m[2]):"de "+x;}
function simNao(t,gosto){
 if(/^nao (sei|tenho a certeza)/.test(t))return null;
 if(/^(nao|nunca|nem)\b/.test(t)||/\b(agora nao|nao quero|nao muito|nao gosto)\b/.test(t))return "nao";
 if(/^(sim|claro|pois|quero|pode ser|com certeza|certamente|ok|bora|vamos|ya)\b/.test(t))return "sim";
 if(gosto&&/^(gosto|adoro|amo|muito|bastante|imenso)\b/.test(t))return "sim";
 return null;
}
/* "e alto", "ela e muito simpatica", "vermelho": palavras que descrevem; null se for outra coisa */
function descricaoDe(texto){
 var t=String(texto||"").trim().replace(/[.!?]+$/,""),m=t.match(/^(?:(?:ele|ela|eles|elas)\s+)?(?:[eé]|s[aã]o)\s+(.+)$/i),resto=m?m[1]:t;
 if(/^mais\b|\bque\b/i.test(resto))return null;
 var ts=tokens(resto);if(!ts.length||ts.length>6)return null;
 for(var i=0;i<ts.length;i++){
  var w=ts[i];if(PONT.test(w.t))continue;
  if(!/^[A-Za-zÀ-ÿ]+$/.test(w.t))return null;
  if(w.n==="e"||/^(muito|bastante|um|uma|pouco|bem|mesmo|super|tao)$/.test(w.n))continue;
  if(ehFechada(w.n)||has(D.interrog,w.n))return null;
  if(idx().forma[w.n]&&!idx().adj[w.n])return null;
 }
 return resto.toLowerCase();
}
/* "ha 5 anos", "desde pequenos", "5 anos", "muito tempo" */
function duracaoDe(texto){
 var t=String(texto||"").trim().replace(/[.!?]+$/,""),n=nz(t);
 if(t.split(/\s+/).length>8)return null;
 if(/^(ha|desde|faz|ja ha|ja faz|toda a vida)\b/.test(n)||/\b(desde sempre|desde pequen[oa]s?|desde crianc[ao]s?)\b/.test(n))return t.charAt(0).toLowerCase()+t.slice(1);
 if(/^\d+\s*(anos?|meses|mes|dias?|semanas?)\b/.test(n)||/^(muito|pouco) tempo\b/.test(n))return "há "+t.charAt(0).toLowerCase()+t.slice(1);
 return null;
}
function nomeDeFio(E,esp,texto,agora){
 var en=esp.id&&E.entidades[esp.id];if(!en)return null;
 var nm=nomeDeResposta(texto);if(!nm)return null;
 if(en.nomes.indexOf(nm)<0)en.nomes.push(nm);
 var frase1=euTxt(renderNP(npDeEntidade(E,esp.id))+" chama-se "+nm);
 var ft=facto(E,{s:esp.id,r:"chama_se",o:nm,frase:frase1},agora);
 return {factos:[ft],texto:gerar(E,noFrase(noV("chamar","auto",{refl:"se"}),[{forma:"Lit",texto:nm}],{suj:{np:npDeEntidade(E,esp.id)}}),"nome_fixado",{Np:cap(renderNP(npDeEntidade(E,esp.id))),nome:nm})};
}
function respostaFio(E,esp,texto,agora){
 var tipo=esp.tipo||"nome",t=nz(texto).replace(/[.!?,;]+/g," ").replace(/\s+/g," ").trim(),foco=esp.foco,r=null,fs=[];
 var G=root.LumeLinguaGerar,ctx={foco:foco};
 var ficarSaber=function(sub){return noFrase(noV("ficar","1s"),["a saber",{forma:"Sub",conj:"que",frase:sub}]);};
 if(tipo==="nome"){r=nomeDeFio(E,esp,texto,agora);if(r){fs=r.factos;r=r.texto;}}
 else if(tipo==="convite"){
  var v=simNao(t,false);
  if(v)r=segTxt(E,v==="sim"?"fio_convite_sim":"fio_convite_nao");
 }else if(tipo==="gosto"&&foco){
  var g=simNao(t,true);
  if(g){
   var neg=g==="nao",np1=renderNP(foco);
   fs=[facto(E,{s:"eu",r:"gosta_de",o:esp.id||np1,neg:neg,frase:(neg?"não ":"")+"gosto "+contrairDe(euTxt(np1))},agora)];
   r=gerar(E,ficarSaber(noFrase(noV("gostar","2s",neg?{neg:true}:null),[{forma:"Pron",prep:"de"}])),neg?"fio_gosto_nao":"fio_gosto_sim",{});
   if(G&&G.pronto){var rr=G.realizar(ficarSaber(noFrase(noV("gostar","2s",neg?{neg:true}:null),[{forma:"Pron",prep:"de"}])),ctx);if(rr)r=rr;}
  }
 }else if(tipo==="descricao"&&foco&&esp.id&&E.entidades[esp.id]){
  var desc=descricaoDe(texto);
  if(desc){
   var np2=renderNP(foco),verbo=numNP(foco)==="p"?"são":"é";
   fs=[facto(E,{s:esp.id,r:"atributo",o:desc,frase:euTxt(np2)+" "+verbo+" "+desc},agora)];
   r=gerar(E,ficarSaber(noFrase(noV("ser","auto"),[desc],{suj:{np:foco}})),"fio_descricao",{np:np2,verbo:verbo,desc:desc});
  }
 }else if(tipo==="duracao"&&foco&&esp.id&&E.entidades[esp.id]){
  var dur=duracaoDe(texto);
  if(dur){
   fs=[facto(E,{s:esp.id,r:"conhece_ha",o:dur,frase:"conheço "+euTxt(renderNP(foco))+" "+dur},agora)];
   r=gerar(E,ficarSaber(noFrase(noV("conhecer","3p",{refl:"se"}),[dur])),"fio_duracao",{dur:dur});
  }
 }
 if(!r)return null;
 var cl0={tipo:"afirmacao",texto:String(texto).trim(),espera:true,esperaTipo:tipo,r:"fio_"+tipo,v:{l:"responder",tempo:"pres",pess:"1s",sem:"resposta"}};
 return {resposta:r,delegar:null,clausulas:[cl0],factos:fs,estado:E};
}
function processar(texto,estado,opcoes){
 var E=estado||novoEstado(),agora=(opcoes&&opcoes.agora)||Date.now();
 E.turnos=(E.turnos||0)+1;E.querEspera=null;
 var esp=E.espera;E.espera=null;
 /* a pessoa respondeu a uma pergunta minha: percebe-se a resposta a luz da pergunta */
 if(esp&&esp.turno===E.turnos-1){var rf=respostaFio(E,esp,texto,agora);if(rf)return rf;}
 if(pareceEnunciado(texto)){var ce={tipo:"delegar",delegar:"enunciado",texto:String(texto).trim()};return {resposta:null,delegar:"enunciado",clausulas:[ce],factos:[],estado:E};}
 var cls=analisar(texto,E),respostas=[],novos=[],delegar=null;
 /* esquecer o que expirou */
 E.factos=E.factos.filter(function(f){return !f.exp||f.exp>agora});
 cls.forEach(function(cl){
  var f=registar(E,cl,agora);novos=novos.concat(f);
  var r=descrever(E,cl);
  if(r)respostas.push(r);else if(cl.delegar&&!delegar)delegar=cl.delegar;
 });
 var resp=respostas.join(" ");
 var qe=E.querEspera;E.querEspera=null;
 if(!qe&&/Como se chama\?$/.test(resp)&&novos.length)qe={tipo:"nome"};
 if(qe&&resp){
  var u=novos[novos.length-1],alvo=null;
  if(u)alvo=u.r==="relacao"?u.s:(E.entidades[u.o]?u.o:(E.entidades[u.s]?u.s:null));
  if(qe.tipo!=="nome"||(alvo&&E.entidades[alvo]))E.espera={tipo:qe.tipo,id:alvo,foco:qe.foco||null,ato:qe.ato||null,turno:E.turnos};
 }
 return {resposta:resp||null,delegar:resp?null:(delegar||"sem_resposta"),clausulas:cls,factos:novos,estado:E};
}
function explicar(r){
 var cl=((r&&r.clausulas)||[]).filter(function(c){return c.v||c.espera})[0];
 if(!cl)return "Analisei a frase pela gramática.";
 if(cl.espera){
  var EX={nome:"Respondeste à minha pergunta sobre o nome; guardei-o.",convite:"Respondeste ao meu convite para falar mais.",gosto:"Respondeste se gostas; guardei-o.",descricao:"Descreveste o que te perguntei; guardei a descrição.",duracao:"Disseste há quanto tempo; guardei-o."};
  return EX[cl.esperaTipo]||"Respondeste à minha pergunta.";
 }
 var T={pres:"presente",pret:"pretérito",imp:"imperfeito"};
 var t="Li a frase pela gramática: verbo «"+cl.v.l+"» ("+(T[cl.v.tempo]||cl.v.tempo)+"), significado: "+cl.v.sem+".";
 if(r.factos&&r.factos.length)t+=" Guardei "+r.factos.length+(r.factos.length===1?" facto":" factos")+" sobre ti.";
 else if(cl.tipo==="pergunta")t+=" Procurei a resposta no que já me disseste.";
 return t;
}
function resumo(E){
 return E.factos.filter(function(f){return !f.sensivel}).map(function(f){return f.frase});
}
var API={processar:processar,explicar:explicar,analisar:analisar,novoEstado:novoEstado,resumo:resumo,conjugar:conjugar,nz:nz,versao:"0.1"};
API.nucleo={conjugar:conjugar,renderNP:renderNP};
root.LumeLingua=API;
var G0=root.LumeLinguaGerar;
if(!G0&&typeof require==="function"){try{G0=require("./gerar.js");}catch(e){}}
if(G0&&G0.iniciar)G0.iniciar(API.nucleo);
if(typeof module!=="undefined"&&module.exports)module.exports=API;
})(typeof window!=="undefined"?window:globalThis);
