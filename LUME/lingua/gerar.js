/* Realizador de frases do Lume (portugues).
   Recebe NOS de frase (dados, como o gerador de codigo recebe nos de programa) e escreve o texto por regras:
   conjugacao, concordancia de numero, pronomes cliticos (disseste-me / nao me disseste), ordem das palavras
   (sujeito depois do verbo em "como se chama o teu irmao") e pontuacao. Nao guarda frases feitas.
   Depois verifica o texto. Se algo falhar devolve null e quem chama usa a frase antiga: nunca sai lixo.

   Nos:
     Texto    {partes:[Frase|Pergunta|Literal]}
     Frase    {v, suj:{np}|{foco:true}, compl:[...], adv, marca, cl, fronte, inv, fim}   (Pergunta e igual, termina em "?")
     v        {lema, tempo:"pres|pret|imp", pess:"1s|2s|3s|1p|3p|auto|obj", neg, refl}
              auto = numero do sujeito; obj = numero do foco (a pessoa ou coisa de que se fala)
     compl    texto | {forma:"SN",np} | {forma:"SN",foco:true} | {forma:"SNs",lista:[np]} | {forma:"Lit",texto}
              | {forma:"Pron",prep:"de"} (ele/ela/eles/elas do foco; com contracao: dele, dela, deles, delas)
              | {forma:"Sub",conj,fronte,frase}
     marca    abertura do discurso ("Então", "Ora,") antes da frase
     realizar(no,{foco:np}): o foco e o sintagma nominal de que se esta a falar
     Literal  {texto}  (uma frase ja escrita, para o que ainda nao tem regras)
*/
(function(root){
"use strict";
var N=null,G={ativo:true,pronto:false,versao:"0.2"};
var PESS={"1s":0,"2s":1,"3s":2,"1p":3,"3p":4};

function cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):s;}
function numeroDe(np){return np&&(np.num==="p"||(typeof np.q==="number"&&np.q>1)||typeof np.q==="string")?"p":"s";}

/* conjugacao: usa as tabelas da camada de lingua (irregulares) e as regras dos regulares */
function formaVerbo(v,num,ctx){
 var p=v.pess;
 if(p==="auto")p=num==="p"?"3p":"3s";
 else if(p==="obj"){if(!ctx||!ctx.foco)throw new Error("sem foco");p=numeroDe(ctx.foco)==="p"?"3p":"3s";}
 var f=N.conjugar(v.lema,v.tempo||"pres",PESS[p]);
 if(!f)throw new Error("sem forma de "+v.lema);
 return f;
}

/* contracoes preposicao + pronome */
var CONTR={"de+ele":"dele","de+ela":"dela","de+eles":"deles","de+elas":"delas","em+ele":"nele","em+ela":"nela","em+eles":"neles","em+elas":"nelas"};
function pronome(np){var pl=numeroDe(np)==="p",f=np.gen==="f";return pl?(f?"elas":"eles"):(f?"ela":"ele");}
function foco(ctx){if(!ctx||!ctx.foco)throw new Error("sem foco");return ctx.foco;}
function peca(p,ctx){
 if(typeof p==="string")return p;
 if(p.forma==="SN")return N.renderNP(p.foco?foco(ctx):p.np);
 if(p.forma==="Pron"){var pr=pronome(foco(ctx));return p.prep?(CONTR[p.prep+"+"+pr]||p.prep+" "+pr):pr;}
 if(p.forma==="SNs")return p.lista.map(function(n){return N.renderNP(n);}).join(" e ");
 if(p.forma==="Lit")return p.texto;
 if(p.forma==="Sub"){ /* subordinada: "que tens muitos amigos", "quantos amigos tens", "como se chama o teu irmao" */
  var o={},k;for(k in p.frase)o[k]=p.frase[k];
  o.subordinada=true;if(p.fronte)o.fronte=p.fronte;
  return (p.conj?p.conj+" ":"")+oracao(o,ctx);
 }
 throw new Error("no desconhecido: "+p.forma);
}

/* uma oracao sem maiuscula nem pontuacao */
function sujNP(f,ctx){return f.suj?(f.suj.foco?foco(ctx):f.suj.np):null;}
function oracao(f,ctx){
 var sn=sujNP(f,ctx),num=sn?numeroDe(sn):null;
 var v=formaVerbo(f.v,num,ctx),pre=[],nucleo=v,cl=f.v.refl||f.cl;
 /* negacao, palavra interrogativa, adverbio e subordinada atraem o pronome para antes do verbo */
 var atrai=!!(f.v.neg||f.fronte||f.adv||f.subordinada);
 if(f.v.neg)pre.push("não");
 if(cl){if(atrai)pre.push(cl);else nucleo=v+"-"+cl;}
 var t=[];
 (f.fronte||[]).forEach(function(x){t.push(peca(x,ctx));});
 if(f.adv)t.push(f.adv);
 if(sn&&!f.inv)t.push(N.renderNP(sn));
 t=t.concat(pre);t.push(nucleo);
 if(sn&&f.inv)t.push(N.renderNP(sn));
 (f.compl||[]).forEach(function(c){t.push(peca(c,ctx));});
 return t.join(" ");
}

function parte(p,ctx){
 if(p.forma==="Literal")return p.texto;
 if(p.forma==="Frase"||p.forma==="Pergunta")return cap((p.marca?p.marca+" ":"")+oracao(p,ctx))+(p.fim||(p.forma==="Pergunta"?"?":"."));
 throw new Error("parte desconhecida: "+p.forma);
}

/* verificador: o texto tem de ser uma frase portuguesa inteira, sem restos de campos */
function verificar(t){
 if(!t||typeof t!=="string")return false;
 if(/[{}]|undefined|null|NaN|\[object/.test(t))return false;
 if(/\s{2,}/.test(t)||/^\s|\s$/.test(t))return false;
 if(/\s[.,!?]/.test(t))return false;
 if(!/[.!?]$/.test(t))return false;
 if(!/^[A-ZÀ-Ý0-9«"]/.test(t))return false;
 var w=t.toLowerCase().split(/\s+/);
 for(var i=1;i<w.length;i++)if(w[i]===w[i-1]&&w[i].length>2)return false;
 return true;
}

G.realizar=function(no,ctx){
 if(!G.ativo||!N||!no)return null;
 try{
  var partes=no.forma==="Texto"?no.partes:[no];
  var txt=partes.map(function(p){return parte(p,ctx);}).join(" ");
  return verificar(txt)?txt:null;
 }catch(e){return null;}
};
G.verificar=verificar;
G.iniciar=function(nucleo){N=nucleo;G.pronto=!!(nucleo&&nucleo.conjugar&&nucleo.renderNP);};

root.LumeLinguaGerar=G;
if(typeof module!=="undefined"&&module.exports)module.exports=G;
})(typeof window!=="undefined"?window:globalThis);
