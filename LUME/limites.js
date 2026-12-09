/* Lume - Limites.
   Resolve limites de funcoes de uma variavel: substituicao directa, indeterminacao 0/0 (factorizar (x-a), conjugado
   de raizes, desenvolvimento em serie para funcoes trigonometricas, exponenciais e logaritmos), k/0 com limites
   laterais e x tende para +-infinito (termos de maior grau). Cada resposta e verificada numericamente;
   se a verificacao falhar, o Lume nao responde (melhor calar do que errar). */
(function(){
"use strict";
var EP=1e-9;
function LD(){return window.lumeLD}

/* ---------- numeros ---------- */
function isInt(v){return Math.abs(v-Math.round(v))<1e-9}
function frac(v){if(!isFinite(v))return null;for(var q=1;q<=1000;q++){var p=Math.round(v*q);if(Math.abs(v-p/q)<1e-9*Math.max(1,Math.abs(v)))return [p,q]}return null}
function sqf(n){var o=1,i=2;while(i*i<=n){while(n%(i*i)===0){n/=i*i;o*=i}i++}return [o,n]}
function cabs(a){var f=frac(a);if(f)return f[1]===1?String(f[0]):"\\frac{"+f[0]+"}{"+f[1]+"}";
 var g=frac(a*a);if(g&&g[0]>0&&g[1]<=50){var pq=g[0]*g[1],s=sqf(pq),num=(s[0]===1?"":s[0])+(s[1]===1?"":"\\sqrt{"+s[1]+"}");if(!num)num="1";return g[1]===1?num:"\\frac{"+num+"}{"+g[1]+"}"}
 return null}
function fmt(v){var c=cabs(Math.abs(v));if(c===null)return null;return (v<0&&Math.abs(v)>EP?"-":"")+c}

/* ---------- polinomios (coeficientes do grau 0 para cima) ---------- */
function trim(p){var n=p.length;while(n>1&&Math.abs(p[n-1])<EP)n--;return p.slice(0,n)}
function padd(a,b){var n=Math.max(a.length,b.length),r=[];for(var i=0;i<n;i++)r.push((a[i]||0)+(b[i]||0));return trim(r)}
function pmul(a,b){var r=[];for(var i=0;i<a.length+b.length-1;i++)r.push(0);for(i=0;i<a.length;i++)for(var j=0;j<b.length;j++)r[i+j]+=a[i]*b[j];return trim(r)}
function pneg(a){return a.map(function(c){return -c})}
function ppow(a,n){var r=[1];for(var i=0;i<n;i++)r=pmul(r,a);return r}
function pev(a,x){var s=0;for(var i=a.length-1;i>=0;i--)s=s*x+a[i];return s}
function pzero(a){return a.length===1&&Math.abs(a[0])<EP}
function peq(a,b){return pzero(padd(a,pneg(b)))}
function raiz(a,x0){var m=1;for(var i=0;i<a.length;i++)m+=Math.abs(a[i])*Math.pow(Math.abs(x0),i);return Math.abs(pev(a,x0))<1e-9*m}
function pdiv(a,x0){var n=a.length-1,q=[],r=a[n];if(n===0)return [0];q.length=n;for(var i=n-1;i>=0;i--){q[i]=r;r=a[i]+r*x0}return trim(q)}
function pstr(p,x){var out="";
 for(var i=p.length-1;i>=0;i--){var c=p[i];if(Math.abs(c)<EP&&p.length>1)continue;
  var ab=Math.abs(c),cs=cabs(ab);if(cs===null)cs=String(Math.round(ab*1e6)/1e6).replace(".","{,}");
  var xs=i===0?"":i===1?x:x+"^{"+i+"}",body=i===0?cs:(Math.abs(ab-1)<EP?"":cs)+xs;
  out+=out===""?(c<0?"-":"")+body:(c<0?" - ":" + ")+body}
 return out||"0"}
function nterms(p){return p.filter(function(c){return Math.abs(c)>=EP}).length}
function pw(p,x){var s=pstr(p,x);return nterms(p)>1||s.charAt(0)==="-"&&p.length>1?"("+s+")":s}

/* ---------- arvore -> polinomio / racional / radical ---------- */
function cv(e){var d=LD();return Object.keys(d.vars(e)).length===0?d.ev(e,{}):null}
function Pol(e,x){var i,r,t;
 switch(e.k){
  case"n":return [e.v];
  case"v":return e.n===x?[0,1]:null;
  case"+":r=[0];for(i=0;i<e.a.length;i++){t=Pol(e.a[i],x);if(!t)return null;r=padd(r,t)}return r;
  case"*":r=[1];for(i=0;i<e.a.length;i++){t=Pol(e.a[i],x);if(!t)return null;r=pmul(r,t)}return r;
  case"^":var n=cv(e.b);if(n===null||!isInt(n)||n<0)return null;t=Pol(e.a,x);return t?ppow(t,Math.round(n)):null;
  case"/":t=Pol(e.a,x);var u=Pol(e.b,x);if(!t||!u||u.length!==1||pzero(u))return null;return pmul(t,[1/u[0]]);
 }return null}
function Rac(e,x){var i,s,t,a,b;
 switch(e.k){
  case"n":return {n:[e.v],d:[1]};
  case"v":return e.n===x?{n:[0,1],d:[1]}:null;
  case"+":s={n:[0],d:[1]};for(i=0;i<e.a.length;i++){t=Rac(e.a[i],x);if(!t)return null;s={n:padd(pmul(s.n,t.d),pmul(t.n,s.d)),d:pmul(s.d,t.d)}}return s;
  case"*":s={n:[1],d:[1]};for(i=0;i<e.a.length;i++){t=Rac(e.a[i],x);if(!t)return null;s={n:pmul(s.n,t.n),d:pmul(s.d,t.d)}}return s;
  case"/":a=Rac(e.a,x);b=Rac(e.b,x);if(!a||!b||pzero(b.n))return null;return {n:pmul(a.n,b.d),d:pmul(a.d,b.n)};
  case"^":var n=cv(e.b);if(n===null||!isInt(n))return null;n=Math.round(n);a=Rac(e.a,x);if(!a)return null;
   if(n>=0)return {n:ppow(a.n,n),d:ppow(a.d,n)};if(pzero(a.n))return null;return {n:ppow(a.d,-n),d:ppow(a.n,-n)};
 }return null}
/* radical: u + soma c_i*sqrt(g_i), com u, c_i, g_i polinomios */
function rx0(u){return {u:u,s:[]}}
function rxAdd(a,b){return {u:padd(a.u,b.u),s:a.s.concat(b.s)}}
function rxScale(a,p){return {u:pmul(a.u,p),s:a.s.map(function(t){return {c:pmul(t.c,p),g:t.g}})}}
function rxMerge(a){var o=[];a.s.forEach(function(t){for(var i=0;i<o.length;i++)if(peq(o[i].g,t.g)){o[i]={c:padd(o[i].c,t.c),g:t.g};return}o.push(t)});
 return {u:a.u,s:o.filter(function(t){return !pzero(t.c)})}}
function RX(e,x){var i,t,r;
 switch(e.k){
  case"+":r=rx0([0]);for(i=0;i<e.a.length;i++){t=RX(e.a[i],x);if(!t)return null;r=rxAdd(r,t)}return rxMerge(r);
  case"*":var q=null,p=[1];for(i=0;i<e.a.length;i++){t=RX(e.a[i],x);if(!t)return null;if(t.s.length){if(q)return null;q=t}else p=pmul(p,t.u)}return q?rxScale(q,p):rx0(p);
  case"^":var n=cv(e.b);if(n===null)return null;
   if(Math.abs(n-0.5)<1e-12){var g=Pol(e.a,x);return g?{u:[0],s:[{c:[1],g:g}]}:null}
   t=Pol(e,x);return t?rx0(t):null;
  case"/":t=RX(e.a,x);var u=Pol(e.b,x);if(!t||!u||u.length!==1||pzero(u))return null;return rxScale(t,[1/u[0]]);
  default:t=Pol(e,x);return t?rx0(t):null;
 }}
function rxev(r,t){var s=pev(r.u,t);r.s.forEach(function(z){s+=pev(z.c,t)*Math.sqrt(pev(z.g,t))});return s}
function rxdiv(r,a){if(!raiz(r.u,a))return null;var o={u:pdiv(r.u,a),s:[]};for(var i=0;i<r.s.length;i++){if(!raiz(r.s[i].c,a))return null;o.s.push({c:pdiv(r.s[i].c,a),g:r.s[i].g})}return o}
function rxstr(r,x){var out=pzero(r.u)?"":pstr(r.u,x);
 r.s.forEach(function(z){var c=z.c,neg,cs;
  if(c.length===1){neg=c[0]<0;cs=Math.abs(Math.abs(c[0])-1)<EP?"":cabs(Math.abs(c[0]))||""}else{neg=false;cs=pw(c,x)}
  var body=cs+"\\sqrt{"+pstr(z.g,x)+"}";out+=out===""?(neg?"-":"")+body:(neg?" - ":" + ")+body});
 return out||"0"}
function conj(r){var s=r.s;
 if(s.length===1&&!pzero(r.u)){var t=s[0];return {c:{u:r.u,s:[{c:pneg(t.c),g:t.g}]},prod:padd(pmul(r.u,r.u),pneg(pmul(pmul(t.c,t.c),t.g)))}}
 if(s.length===2&&pzero(r.u)){var a=s[0],b=s[1];return {c:{u:[0],s:[a,{c:pneg(b.c),g:b.g}]},prod:padd(pmul(pmul(a.c,a.c),a.g),pneg(pmul(pmul(b.c,b.c),b.g)))}}
 return null}

/* ---------- series (para 0/0 com funcoes transcendentes) ---------- */
var K=11;
function z0(){var a=[];for(var i=0;i<K;i++)a.push(0);return a}
function sC(c){var a=z0();a[0]=c;return {v:0,c:a}}
function sN(s){var i=0;while(i<K&&Math.abs(s.c[i])<1e-11)i++;if(i===K)return {v:0,c:z0(),zero:true};if(!i)return s;var c=s.c.slice(i);while(c.length<K)c.push(0);return {v:s.v+i,c:c}}
function sAdd(a,b){var v=Math.min(a.v,b.v),r=z0(),i,j;for(i=0;i<K;i++){j=i-(a.v-v);if(j>=0&&j<K)r[i]+=a.c[j];j=i-(b.v-v);if(j>=0&&j<K)r[i]+=b.c[j]}return sN({v:v,c:r})}
function sMul(a,b){var r=z0();for(var i=0;i<K;i++)for(var j=0;i+j<K;j++)r[i+j]+=a.c[i]*b.c[j];return sN({v:a.v+b.v,c:r})}
function sScale(a,k){return {v:a.v,c:a.c.map(function(c){return c*k})}}
function sInv(a){a=sN(a);if(a.zero)return null;var b=z0();b[0]=1/a.c[0];for(var n=1;n<K;n++){var s=0;for(var k=1;k<=n;k++)s+=a.c[k]*b[n-k];b[n]=-s/a.c[0]}return {v:-a.v,c:b}}
function comp(co,u){var r=sC(0),p=sC(1);for(var k=0;k<K;k++){if(co[k]!==0)r=sAdd(r,sScale(p,co[k]));p=sMul(p,u);if(p.zero)break}return r}
function fct(n){var f=1;for(var i=2;i<=n;i++)f*=i;return f}
function ser(nm,co){var a=[];for(var k=0;k<K;k++)a.push(co(k));return a}
var CO={exp:ser("e",function(k){return 1/fct(k)}),sin:ser("s",function(k){return k%2?(((k-1)/2)%2?-1:1)/fct(k):0}),cos:ser("c",function(k){return k%2?0:((k/2)%2?-1:1)/fct(k)}),
 ln1:ser("l",function(k){return k?(k%2?1:-1)/k:0}),atan:ser("t",function(k){return k%2?(((k-1)/2)%2?-1:1)/k:0}),
 asin:ser("a",function(k){if(k%2===0)return 0;var m=(k-1)/2;return fct(2*m)/(Math.pow(4,m)*fct(m)*fct(m)*(2*m+1))})};
function split(s){var c0=s.v===0?s.c[0]:0,u;if(s.v<0)return null;if(s.v===0){var c=s.c.slice();c[0]=0;u=sN({v:0,c:c})}else u=s;return {c0:c0,u:u}}
function sFn(nm,s){var p=split(s);if(!p)return null;var c0=p.c0,u=p.u,r;
 var ex=function(t){var q=split(t);return sScale(comp(CO.exp,q.u),Math.exp(q.c0))};
 switch(nm){
  case"exp":return ex(s);
  case"sin":return sAdd(sScale(comp(CO.cos,u),Math.sin(c0)),sScale(comp(CO.sin,u),Math.cos(c0)));
  case"cos":return sAdd(sScale(comp(CO.cos,u),Math.cos(c0)),sScale(comp(CO.sin,u),-Math.sin(c0)));
  case"tan":r=sInv(sFn("cos",s));return r?sMul(sFn("sin",s),r):null;
  case"cot":r=sInv(sFn("sin",s));return r?sMul(sFn("cos",s),r):null;
  case"sec":return sInv(sFn("cos",s));
  case"csc":return sInv(sFn("sin",s));
  case"sinh":return sScale(sAdd(ex(s),sScale(ex(sScale(s,-1)),-1)),0.5);
  case"cosh":return sScale(sAdd(ex(s),ex(sScale(s,-1))),0.5);
  case"tanh":r=sInv(sFn("cosh",s));return r?sMul(sFn("sinh",s),r):null;
  case"ln":case"lnabs":case"log":if(!(c0>0))return null;r=sAdd(sC(Math.log(c0)),comp(CO.ln1,sScale(u,1/c0)));return nm==="log"?sScale(r,1/Math.LN10):r;
  case"atan":return c0===0?comp(CO.atan,u):null;
  case"asin":return c0===0?comp(CO.asin,u):null;
 }return null}
function serie(e,x,a){var i,r,t,b;
 switch(e.k){
  case"n":return sC(e.v);
  case"v":if(e.n==="e")return sC(Math.E);if(e.n==="pi")return sC(Math.PI);if(e.n!==x)return null;
   if(Math.abs(a)<1e-12){var c=z0();c[0]=1;return {v:1,c:c}}var c2=z0();c2[0]=a;c2[1]=1;return {v:0,c:c2};
  case"+":r=sC(0);for(i=0;i<e.a.length;i++){t=serie(e.a[i],x,a);if(!t)return null;r=sAdd(r,t)}return r;
  case"*":r=sC(1);for(i=0;i<e.a.length;i++){t=serie(e.a[i],x,a);if(!t)return null;r=sMul(r,t)}return r;
  case"/":t=serie(e.a,x,a);b=serie(e.b,x,a);if(!t||!b)return null;b=sInv(b);return b?sMul(t,b):null;
  case"^":var n=cv(e.b);t=serie(e.a,x,a);
   if(n!==null&&t){if(isInt(n)){n=Math.round(n);r=sC(1);var base=n<0?sInv(t):t;if(!base)return null;for(i=0;i<Math.abs(n);i++)r=sMul(r,base);return r}
    if(t.v===0&&t.c[0]>0){var u=z0();for(i=1;i<K;i++)u[i]=t.c[i]/t.c[0];var co=[1];for(i=1;i<K;i++)co.push(co[i-1]*(n-i+1)/i);return sScale(comp(co,{v:0,c:u}),Math.pow(t.c[0],n))}return null}
   var bs=cv(e.a);if(bs!==null&&bs>0){t=serie(e.b,x,a);return t?sFn("exp",sScale(t,Math.log(bs))):null}
   if(e.a.k==="v"&&e.a.n==="e"){t=serie(e.b,x,a);return t?sFn("exp",t):null}return null;
  case"f":t=serie(e.a,x,a);return t?sFn(e.n,t):null;
 }return null}

/* ---------- pedido ---------- */
function pedido(q){
 var t=String(q||"").trim();if(!t||t.length>170)return null;
 var am=/raiz\s+(?:quadrada\s+)?d[eao]\s+([a-z0-9.^]+)\s*([+\-]\s*[a-z0-9.^]+)(?![a-z0-9(])/i.exec(t);
 if(am&&/(^|[^a-z])lim(ite|ites)?([^a-z]|$)/i.test(t)){var tk=am[1],ex=am[2].replace(/\s+/g,"");
  return {amb:[{rot:"\u221a("+tk+ex+")",q:t.replace(am[0],"\u221a("+tk+ex+")")},{rot:"\u221a"+tk+ex,q:t.replace(am[0],"\u221a"+tk+ex)}]}}
 t=t.replace(/\\left|\\right|\\displaystyle|\\,|\\!/g,"").replace(/\\to|\\rightarrow|→|⟶|-->|=>/g,"->").replace(/\\infty|∞/g,"inf").replace(/²/g,"^2").replace(/³/g,"^3").replace(/√\s*\(/g,"sqrt(").replace(/√\s*([a-z0-9.]+(?:\^\{?\d+\}?)?)/gi,"sqrt($1)").replace(/raiz\s+quadrada\s+d[eao]\s*/gi,"sqrt ").replace(/raiz\s+d[eao]\s*/gi,"sqrt ").replace(/raiz\s*\(/gi,"sqrt(").replace(/\[/g,"(").replace(/\]/g,")").replace(/π/g,"pi").replace(/[·×]/g,"*").replace(/\\cdot/g,"*")
  .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,"(($1)/($2))").replace(/\\(sin|cos|tan|ln|log|exp|sqrt)/g,"$1").replace(/\\lim/g,"lim").replace(/[−–]/g,"-").replace(/\$/g,"");
 var n=t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 if(!/(^|[^a-z])(lim|limite|limites)([^a-z]|$)/.test(n))return null;
 if(/\b(velocidade|idade|credito|peso|tempo|vitesse)\b/.test(n)&&!/->|tende/.test(n))return null;
 var re=/([a-z])\s*(?:->|tende(?:ndo)?\s*(?:para|a|à|pra)?)\s*(?:\^?\{?\s*)?(\+|-)?\s*(inf(?:init[oy])?|o{2}|0{2,}|\d+(?:[.,]\d+)?\s*\/\s*\d+|\d+(?:[.,]\d+)?|\d*\s*\*?\s*pi(?:\s*\/\s*\d+)?)(?:\s*\^\s*\{?\s*([+-])\s*\}?|([+-])(?![\d(a-z.]))?/i;
 var m=re.exec(t);if(!m)return null;
 var x=m[1].toLowerCase(),sg=m[2]==="-"?-1:1,raw=m[3].toLowerCase().replace(/\s+/g,""),pt;
 if(/^(inf|oo|00)/.test(raw))pt={inf:sg,val:sg*Infinity,tex:(sg<0?"-":"+")+"\\infty",rat:false};
 else if(/pi/.test(raw)){var mp=/^(\d*)\*?pi(?:\/(\d+))?$/.exec(raw);if(!mp)return null;var k=(mp[1]===""?1:parseFloat(mp[1]))*sg,dd=mp[2]?parseFloat(mp[2]):1;
  pt={inf:0,val:k*Math.PI/dd,tex:(k<0?"-":"")+(Math.abs(k)===1?"":Math.abs(k))+"\\pi"+(dd===1?"":"/"+dd),rat:false}}
 else{var v;if(raw.indexOf("/")>=0){var pp=raw.split("/");v=parseFloat(pp[0].replace(",","."))/parseFloat(pp[1])}else v=parseFloat(raw.replace(",","."));v*=sg;if(!isFinite(v))return null;pt={inf:0,val:v,tex:fmt(v),rat:true}}
 var side=0,sd=m[4]||m[5];if(sd)side=sd==="+"?1:-1;
 if(/pela\s+direita|lateral\s+direit|\bpor\s+valores\s+superiores/.test(n))side=1;else if(/pela\s+esquerda|lateral\s+esquerd|\bpor\s+valores\s+inferiores/.test(n))side=-1;
 var e=t.replace(m[0],"").replace(/(^|[^a-z])(?:lim|limites?)(?![a-z])/ig,"$1").replace(/[_{}]/g,"").replace(/\(\s*\)/g,"").replace(/pela\s+(direita|esquerda)|lateral\s+(direit[ao]|esquerd[ao])/ig,"");
 var go=true,old;
 do{old=e;e=e.replace(/^(?:[\s:,;.=]+|(?:calcul\w*|determin\w*|ach\w*|resolv\w*|qual|valor|[eé]|o|a|do|da|de|quando|se|com|para|fun[cç][aã]o|que|mostra|faz|fa[cç]a|pf|por favor)(?![a-z0-9(]))+/i,"")}while(e!==old);
 e=e.replace(/\s*\b(?:quando|se|com|para)\s*$/i,"").replace(/[\s?!.,;:]+$/,"").replace(/=\s*\??$/,"").replace(/^(?:f|y|g|h)\s*(?:\(\s*[a-z]\s*\))?\s*=\s*/i,"").trim();
 if(!e||e.length>100||/=/.test(e))return null;
 return {expr:e,x:x,pt:pt,side:side};
}

/* ---------- verificacao numerica ---------- */
function f_(e,x,t){var env={};env[x]=t;try{return LD().ev(e,env)}catch(_){return NaN}}
function verificar(e,x,pt,side,res){
 var d=LD(),pts=[],i,v;
 if(pt.inf){var s=pt.inf;[1e5,1e6].forEach(function(h){pts.push(s*h)});
  for(i=0;i<pts.length;i++){v=f_(e,x,pts[i]);
   if(res.kind==="fin"){if(!isFinite(v)||Math.abs(v-res.v)>1.5e-2*(1+Math.abs(res.v)))return false}
   else if(res.kind==="inf"){if(!isFinite(v)&&Math.abs(v)!==Infinity)return false;if(Math.abs(v)<100||(v>0?1:-1)!==res.s)return false}else return false}
  return true}
 var sides=side?[side]:[1,-1],ok=0,a=pt.val;
 var rs=res.kind==="dne"?null:res;
 for(var si=0;si<sides.length;si++){
  var sdx=sides[si],R=res.kind==="lat"?res[sdx>0?"r":"l"]:rs,got=false;
  if(!R)return false;
  for(i=0;i<2;i++){var h=i?1e-5:1e-4;v=f_(e,x,a+sdx*h);if(!isFinite(v)&&!(Math.abs(v)===Infinity))continue;got=true;
   if(R.kind==="fin"){if(!isFinite(v)||Math.abs(v-R.v)>2e-2*(1+Math.abs(R.v)))return false}
   else if(R.kind==="inf"){if(Math.abs(v)<1e3||(v>0?1:-1)!==R.s)return false}}
  if(got)ok++}
 return ok>0}

/* ---------- resolucao ---------- */
function lim(x,pt,side){var a=pt.tex;if(side)a+="^{"+(side>0?"+":"-")+"}";return "\\lim_{"+x+"\\to "+a+"}"}
function infTex(s){return (s<0?"-":"+")+"\\infty"}
function xm(x,pt,s){return pt.val===0?x:"("+x+(pt.val<0?"+"+pt.tex.slice(1):"-"+pt.tex)+")"}
function paren(t){return /[+\-]/.test(t.replace(/\\frac\{[^}]*\}\{[^}]*\}/g,"").replace(/^-/,""))?"("+t+")":t}

/* devolve {kind,v|s|l,r,L:[linhas depois da primeira],rac} ou null */
function frm(N,D){return D==="1"?N:"\\frac{"+N+"}{"+D+"}"}
function racional(e,x,pt,side){
 var R=Rac(e,x);if(!R||!pt.rat)return null;var a=pt.val,n=R.n,d=R.d,L=[],rac="",T=function(p){return pstr(p,x)};
 var nA=raiz(n,a),dA=raiz(d,a);
 var fr=frm;
 var comb=Rac(e,x);var simples=e.k==="/"&&Pol(e.a,x)&&Pol(e.b,x);
 if(!simples&&!(Pol(e,x)))L.push(fr(T(n),T(d)));
 if(!dA){var nv=pev(n,a),dv=pev(d,a),v=nv/dv;
  L.push(fr(fmt(nv)||String(nv),fmt(dv)||String(dv)));L.push(fmt(v)||String(v));
  return {kind:"fin",v:v,L:L,rac:"Substituí directamente: o denominador não se anula em "+pt.tex+"."}}
 var kn=0,kd=0,N1=n,D1=d;
 if(nA)L.push(fr("0","0"));else L.push(fr(fmt(pev(n,a))||"c","0"));
 while(raiz(N1,a)&&!pzero(N1)&&kn<8){N1=pdiv(N1,a);kn++}
 while(raiz(D1,a)&&kd<8){D1=pdiv(D1,a);kd++}
 if(pzero(N1))return null;
 var xa=xm(x,pt),fa=function(k,p){return k?(k>1?xa+"^{"+k+"}":xa)+(Math.abs(p.length)===1&&Math.abs(p[0]-1)<EP?"":pw(p,x)):T(p)},fac=function(k,p){return k===0?T(p):(p.length===1&&Math.abs(p[0]-1)<EP?(k>1?xa+"^{"+k+"}":xa):(k>1?xa+"^{"+k+"}":xa)+"\\cdot "+pw(p,x))};
 var kc=Math.min(kn,kd);
 if(kn>0||kd>0)L.push(fr(fac(kn,N1),fac(kd,D1)));
 var kn2=kn-kc,kd2=kd-kc;
 if(kc>0)L.push(fr(fac(kn2,N1),fac(kd2,D1)));
 if(kd2===0){
  var D1a=pev(D1,a),v2=kn2>0?0:pev(N1,a)/D1a;
  if(kn2===0)L.push(fr(fmt(pev(N1,a))||String(pev(N1,a)),fmt(D1a)||String(D1a)));
  L.push(fmt(v2)||"0");
  return {kind:"fin",v:v2,L:L,rac:"Indeterminação 0/0: o fator comum "+xa+" foi cancelado e depois substituí."}}
 var c=pev(N1,a)/pev(D1,a),m=kd2,sR=c>0?1:-1,sL=sR*(m%2?-1:1);
 var cs=fmt(pev(N1,a))||"c";
 if(side){var s1=side>0?sR:sL;L.push(fr(cs,"0^{"+(side>0?"+":"-")+"}"));L.push(infTex(s1));return {kind:"inf",s:s1,L:L,rac:"Depois de cancelar, o denominador tende para 0 e o numerador não: limite infinito; o sinal depende do lado."}}
 if(sR===sL){L.push(fr(cs,"0^{\\pm}"));L.push(infTex(sR));return {kind:"inf",s:sR,L:L,rac:"O denominador tende para 0 com o mesmo sinal dos dois lados: o limite é infinito."}}
 return {kind:"lat",l:{kind:"inf",s:sL},r:{kind:"inf",s:sR},L:L,rac:"Os limites laterais são infinitos com sinais opostos: o limite não existe."}
}

function radical(e,x,pt,side){
 var a=pt.val;if(!pt.rat||pt.inf)return null;var NR,DR,T=function(r){return rxstr(r,x)};
 if(e.k==="/"){NR=RX(e.a,x);DR=RX(e.b,x)}else{NR=RX(e,x);DR=rx0([1])}
 if(!NR||!DR||(!NR.s.length&&!DR.s.length))return null;
 var vn=rxev(NR,a),vd=rxev(DR,a),L=[],fr=function(N,D){return "\\frac{"+N+"}{"+D+"}"};
 if(isFinite(vn)&&isFinite(vd)&&Math.abs(vd)>EP){var v=vn/vd;var tv=fmt(v);if(tv===null)return null;
  L.push(fr(T(NR).replace(/x/g,x),T(DR)));L.push(tv);return {kind:"fin",v:v,L:L,rac:"Substituí directamente."}}
 if(!(Math.abs(vn)<EP&&Math.abs(vd)<EP))return null;
 L.push(fr("0","0"));
 var cn=NR.s.length?conj(NR):null,cd=DR.s.length?conj(DR):null;
 if((NR.s.length&&!cn)||(DR.s.length&&!cd))return null;
 var N=cn?rxScale(cd?cd.c:rx0([1]),cn.prod):rxScale(cd?cd.c:rx0([1]),NR.u);
 if(!cn&&NR.s.length)return null;
 var D=cd?rxScale(cn?cn.c:rx0([1]),cd.prod):rxScale(cn?cn.c:rx0([1]),DR.u);
 if(!cd&&DR.s.length)return null;
 var cj=function(c,r){return c?"\\left("+T(c.c)+"\\right)":"1"};
 L.push(fr(((cn?"("+T(NR)+")":"")+(cd?(cn?"":"")+"":"")+"").length?"":"",""));L.pop();
 L.push(fr("("+T(NR)+")"+(cn?"\\left("+T(cn.c)+"\\right)":"")+(cd?"\\left("+T(cd.c)+"\\right)":""),"("+T(DR)+")"+(cd?"\\left("+T(cd.c)+"\\right)":"")+(cn?"\\left("+T(cn.c)+"\\right)":"")));
 N=rxMerge(N);D=rxMerge(D);
 L.push(fr(T(N),T(D)));
 var k=0;while(k<8){var N2=rxdiv(N,a),D2=rxdiv(D,a);if(!N2||!D2)break;if(Math.abs(rxev(N,a))>EP*10||Math.abs(rxev(D,a))>EP*10)break;N=N2;D=D2;k++}
 if(k>0)L.push(fr(T(N),T(D)));
 var nN=rxev(N,a),nD=rxev(D,a);
 if(!isFinite(nN)||!isFinite(nD))return null;
 if(Math.abs(nD)>EP*10){var v2=nN/nD,tv2=fmt(v2);if(tv2===null)return null;
  L.push(fr(fmt(nN)||T(rx0([nN])),fmt(nD)||String(nD)));L.push(tv2);
  return {kind:"fin",v:v2,L:L,rac:"Indeterminação 0/0 com raízes: multipliquei pelo conjugado para eliminar a raiz, simplifiquei o fator ("+xm(x,pt)+") e substituí."}}
 return null}

function serieLim(e,x,pt,side){
 if(pt.inf)return null;var a=pt.val,top=e.k==="/",sN_,sD_,sF,h=xm(x,pt);
 var L=[],fr=function(N,D){return "\\frac{"+N+"}{"+D+"}"},tm=function(c,v){var cs=fmt(c);if(cs===null)return null;var hv=v===0?"":v===1?h:h+"^{"+v+"}";return (Math.abs(Math.abs(c)-1)<EP&&v!==0?(c<0?"-":""):cs)+hv};
 if(top){sN_=serie(e.a,x,a);sD_=serie(e.b,x,a);if(!sN_||!sD_)return null;if(sD_.zero)return null;
  if(sN_.zero){return {kind:"fin",v:0,L:["0"],rac:"O numerador é identicamente nulo."}}
  var vv=sN_.v-sD_.v,c=sN_.c[0]/sD_.c[0];
  if(sD_.v===0&&sN_.v>=0){var val=sN_.v===0?c:0;var tvv=fmt(val);if(tvv===null)return null;L.push(fr(fmt(sN_.v===0?sN_.c[0]:0)||"0",fmt(sD_.c[0])||"c"));L.push(tvv);return {kind:"fin",v:val,L:L,rac:"Substituí directamente."}}
  var tn=tm(sN_.c[0],sN_.v),td=tm(sD_.c[0],sD_.v);if(tn===null||td===null)return null;
  L.push(fr("0","0"));L.push(fr(tn+"+\\cdots",td+"+\\cdots"));
  if(vv>0){L.push("0");return {kind:"fin",v:0,L:L,rac:"Desenvolvi numerador e denominador em série (equivalentes) em torno de "+pt.tex+"; o numerador é de ordem maior."}}
  if(vv===0){var ct=fmt(c);if(ct===null)return null;L.push(fr(fmt(sN_.c[0]),fmt(sD_.c[0])));L.push(ct);return {kind:"fin",v:c,L:L,rac:"Desenvolvi numerador e denominador em série em torno de "+pt.tex+"; os termos de menor ordem têm a mesma ordem e o limite é a razão dos coeficientes."}}
  var m=-vv,sR=c>0?1:-1,sL=sR*(m%2?-1:1);
  L.push(fr(fmt(c)||"c",h+"^{"+m+"}"));
  if(side){var s1=side>0?sR:sL;L.push(infTex(s1));return {kind:"inf",s:s1,L:L,rac:"Em série: o denominador é de ordem menor, logo o limite é infinito."}}
  if(sR===sL){L.push(infTex(sR));return {kind:"inf",s:sR,L:L,rac:"Em série: o limite é infinito com o mesmo sinal dos dois lados."}}
  return {kind:"lat",l:{kind:"inf",s:sL},r:{kind:"inf",s:sR},L:L,rac:"Os limites laterais são infinitos com sinais opostos."}}
 sF=serie(e,x,a);if(!sF)return null;
 if(sF.zero||sF.v>0){return {kind:"fin",v:0,L:["0"],rac:"Em série, o termo de menor ordem tem expoente positivo: limite 0."}}
 if(sF.v===0){var t0=fmt(sF.c[0]);if(t0===null)return null;return {kind:"fin",v:sF.c[0],L:[t0],rac:"Substituição directa."}}
 return null}

/* x -> +-infinito: termos de maior grau */
function lead(r,s){var ts=[],i;
 for(i=r.u.length-1;i>=0;i--)if(Math.abs(r.u[i])>=EP)ts.push({d:i,c:r.u[i]*Math.pow(s,i),tx:(cabs(Math.abs(r.u[i]))===null?"c":(r.u[i]<0?"-":"")+(Math.abs(Math.abs(r.u[i])-1)<EP&&i>0?"":cabs(Math.abs(r.u[i]))))+(i===0?"":i===1?"x":"x^{"+i+"}")});
 for(var j=0;j<r.s.length;j++){var z=r.s[j],gp=z.g,n=gp.length-1,ga=gp[n],cp=z.c;
  if(ga*Math.pow(s,n)<=0)return null;
  var cn=cp.length-1,cc=cp[cn]*Math.pow(s,cn);
  ts.push({d:cn+n/2,c:cc*Math.sqrt(ga*Math.pow(s,n)*1)*1,tx:(cp[cn]<0?"-":"")+(Math.abs(Math.abs(cp[cn])-1)<EP?"":cabs(Math.abs(cp[cn])))+(cn===0?"":cn===1?"x":"x^{"+cn+"}")+"\\sqrt{"+(ga<0?"-":"")+(Math.abs(Math.abs(ga)-1)<EP&&n>0?"":cabs(Math.abs(ga)))+(n===0?"":n===1?"x":"x^{"+n+"}")+"}"})}
 var g={};ts.forEach(function(t){var k=String(t.d);(g[k]=g[k]||[]).push(t)});
 var ds=Object.keys(g).map(parseFloat).sort(function(a,b){return b-a});
 for(i=0;i<ds.length;i++){var gr=g[String(ds[i])],sum=gr.reduce(function(q,t){return q+t.c},0);
  if(Math.abs(sum)>1e-9)return {d:ds[i],c:sum,tx:gr.map(function(t,ix){return ix?(t.tx.charAt(0)==="-"?" - "+t.tx.slice(1):" + "+t.tx):t.tx}).join("")};
  return {cancel:true}}
 return {d:-1,c:0,tx:"0"}}
function infinito(e,x,pt,side){
 var s=pt.inf;if(!s)return null;var NR,DR,L=[],fr=function(N,D){return "\\frac{"+N+"}{"+D+"}"};
 var R=Rac(e,x);if(R){NR=rx0(R.n);DR=rx0(R.d)}
 else if(e.k==="/"){NR=RX(e.a,x);DR=RX(e.b,x)}else{NR=RX(e,x);DR=rx0([1])}
 if(!NR||!DR)return null;
 var pura=!NR.s.length&&!DR.s.length,T=function(r){return rxstr(r,x)};
 if(R&&!pzero(R.n)&&e.k!=="/"&&pzero(padd(R.d,[-1]))===false&&R.d.length===1&&Math.abs(R.d[0]-1)<EP===false){}
 var ln=lead(NR,s),ld=lead(DR,s);
 if(ln&&ln.cancel||ld&&ld.cancel){
  var cn=ln&&ln.cancel&&NR.s.length?conj(NR):null,cd=ld&&ld.cancel&&DR.s.length?conj(DR):null;
  if(!cn&&!cd)return null;
  if(cn&&cd)return null;
  var N2,D2;
  if(cn){if(DR.s.length)return null;N2=rx0(cn.prod);D2=rxMerge(rxScale(cn.c,DR.u));
   L.push(fr("\\left("+T(NR)+"\\right)\\left("+T(cn.c)+"\\right)","\\left("+T(DR)+"\\right)\\left("+T(cn.c)+"\\right)"))}
  else{if(NR.s.length)return null;N2=rxMerge(rxScale(cd.c,NR.u));D2=rx0(cd.prod);
   L.push(fr("\\left("+T(NR)+"\\right)\\left("+T(cd.c)+"\\right)","\\left("+T(DR)+"\\right)\\left("+T(cd.c)+"\\right)"))}
  L.push(fr(T(N2),T(D2)));NR=N2;DR=D2;ln=lead(NR,s);ld=lead(DR,s);
  if(!ln||!ld||ln.cancel||ld.cancel)return null}
 if(!ln||!ld||ld.c===0)return null;
 var e2=ln.d-ld.d,cr=ln.c/ld.c,rt=cr;
 L.push(fr(ln.tx,ld.tx));
 if(pura){
  if(e2<0){L.push(fr(fmt(ln.c*Math.pow(s,ln.d))?cabs(Math.abs(ln.c))&&"":"",""));L.pop();L.push("0");return {kind:"fin",v:0,L:L,rac:"Dividi pelo termo de maior grau: o denominador tem grau maior, por isso o limite é 0."}}
  if(e2===0){var ct=fmt(rt);if(ct===null)return null;L.push(ct);return {kind:"fin",v:rt,L:L,rac:"Graus iguais: o limite é a razão dos coeficientes principais."}}
  var sg=(cr>0?1:-1);L.push(infTex(sg));return {kind:"inf",s:sg,L:L,rac:"O numerador tem grau maior: o limite é infinito; o sinal vem dos coeficientes principais e de "+(s<0?"x tender para -infinito.":"x ser positivo.")}}
 if(e2<0){L.push("0");return {kind:"fin",v:0,L:L,rac:"Comparei os termos dominantes: o denominador cresce mais depressa."}}
 if(e2===0){var ct2=fmt(rt);if(ct2===null)return null;L.push(ct2);return {kind:"fin",v:rt,L:L,rac:"Comparei os termos dominantes (a raiz de x^2 comporta-se como |x|): o limite é a razão dos coeficientes."}}
 var sg2=cr>0?1:-1;L.push(infTex(sg2));return {kind:"inf",s:sg2,L:L,rac:"O numerador cresce mais depressa que o denominador: limite infinito."}}

function nz(e){if(!e||typeof e!=="object")return e;var o={};for(var k in e){var v=e[k];o[k]=Array.isArray(v)?v.map(nz):(v&&typeof v==="object"?nz(v):v)}
 if(o.k==="^"){var n=cv(e.b);if(n!==null&&Math.abs(n-0.5)<1e-12)o.b={k:"n",v:0.5}}return o}
function resolver(q,FL){
 try{
  var d=LD();if(!d)return null;
  var p=pedido(q);if(!p)return null;
  if(p.amb){var okq=p.amb.every(function(z){var w=pedido(z.q);return w&&!w.amb});if(!okq)return null;
   var esc=function(z){return z.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;")};
   var op=p.amb.map(function(z){return '<div class="ask-opcao" role="button" data-botql-ask="'+esc(z.q)+'">'+esc(z.rot)+"</div>"}).join("");
   return {texto:"",html:'<div class="ask-intro">Não tenho a certeza do que queres dentro da raiz. Qual destas expressões é a tua?</div><div class="ask-opcoes">'+op+"</div>",rac:"A raiz escrita por extenso, sem parênteses, pode ser lida de duas formas; perguntei qual é a certa em vez de adivinhar.",expl:""}}
  var e=d.parse(p.expr),vs=Object.keys(d.vars(e));
  if(vs.length!==1||vs[0]!==p.x)return null;
  var r=null,x=p.x,pt=p.pt;
  r=pt.inf?infinito(e,x,pt,p.side):(racional(e,x,pt,p.side)||radical(e,x,pt,p.side)||serieLim(e,x,pt,p.side));
  if(!r)return null;
  if(pt.inf&&(r.kind==="lat"))return null;
  if(!verificar(e,x,pt,pt.inf?0:p.side,r))return null;
  var ft=d.tex(nz(e));if(e.k==="+")ft="\\left("+ft+"\\right)";var L0=lim(x,pt,pt.inf?0:p.side),fin;
  var linhas=r.L.filter(function(z,i,A){return z!==(i?A[i-1]:ft)});if(!linhas.length)linhas=r.L.slice(-1);
  var resTxt;
  if(r.kind==="fin")resTxt=fmt(r.v);else if(r.kind==="inf")resTxt=infTex(r.s);else resTxt=null;
  if(r.kind==="fin"&&resTxt===null)return null;
  var texto="**Limite** $"+L0+" "+ft+"$\n\n";
  var ls=[],i;
  if(r.kind==="lat"){
   ls.push(L0.replace("\\to "+pt.tex,"\\to "+pt.tex+"^{-}")+ft+"&= "+infTex(r.l.s));
   ls.push(L0.replace("\\to "+pt.tex,"\\to "+pt.tex+"^{+}")+ft+"&= "+infTex(r.r.s));
   texto+="$$\\begin{aligned}"+(r.L.length?L0+ft+"&= "+r.L[0]+"\\\\"+r.L.slice(1).map(function(z){return "&= "+z}).join("\\\\")+(r.L.length>1?"\\\\":""):"")+ls.join("\\\\")+"\\end{aligned}$$\n\n";
   texto+="**Resultado:** os limites laterais são infinitos com sinais diferentes ($"+infTex(r.l.s)+"$ à esquerda e $"+infTex(r.r.s)+"$ à direita), logo $"+L0+" "+ft+"$ não existe.";
  }else{
   var corpo=L0+ft+"&= "+linhas[0];for(i=1;i<linhas.length;i++)corpo+="\\\\&= "+linhas[i];
   if(linhas.length===1&&linhas[0]===resTxt)corpo=L0+ft+"&= "+resTxt;
   texto+="$$\\begin{aligned}"+corpo+"\\end{aligned}$$\n\n**Resultado:** $L = "+resTxt+"$";
  }
  var rac="**Limite:** "+r.rac+" Verifiquei o resultado numericamente, aproximando-me do ponto dos dois lados."+(pt.inf?"":"");
  return {texto:texto,rac:rac,expl:"**Explicação passo a passo**\n\n"+r.rac+"\n\nEm todos os limites começa-se por substituir o valor; se der uma indeterminação (0/0, ∞/∞, ∞−∞) transforma-se a expressão (factorizar, multiplicar pelo conjugado, dividir pelo termo de maior grau) até se poder substituir. Quando o denominador tende para 0, comparam-se os limites laterais."};
 }catch(_){return null}
}
window.LumeLimites={resolver:resolver,pedido:pedido};
})();
