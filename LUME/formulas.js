/* Lume - Formulas ensinadas.
   Em vez de texto solto, quem ensina preenche campos: nome, equacao, significado e unidade de cada simbolo e um
   exemplo com resultado. O Lume so aceita a formula se resolver o exemplo certo (validacao por calculo).
   Depois resolve para qualquer incognita, converte unidades simples e mostra os passos numa linha cada.
   Por agora ficam guardadas neste dispositivo (localStorage); o envio para o servidor vem a seguir. */
(function(){
"use strict";
var CHAVE="lume_formulas";
function LD(){return window.lumeLD}
function norm(t){return String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function toast(m){try{mostrarToast(m)}catch(e){}}
function lerLocal(){try{var a=JSON.parse(localStorage.getItem(CHAVE)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}}
var CHS="lume_formulas_srv";
function lerSrv(){try{var a=JSON.parse(localStorage.getItem(CHS)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}}
function ler(){var l=lerLocal(),n=l.map(function(z){return norm(z.nome)});return l.concat(lerSrv().filter(function(z){return n.indexOf(norm(z.nome))<0}))}
function sincronizar(){try{fetch("/api/lume/formulas").then(function(r){return r.json()}).then(function(d){if(d&&d.sucesso&&Array.isArray(d.formulas))localStorage.setItem(CHS,JSON.stringify(d.formulas))}).catch(function(){})}catch(e){}}
function enviar(rec){try{fetch("/api/lume/formulas",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({nome:rec.nome,eq:rec.eq,simbolos:rec.simbolos,exemplo:rec.exemplo,problema:rec.problema,coment:rec.coment,autor:rec.autor})}).then(function(r){return r.json()}).then(function(d){if(d&&d.sucesso)toast("Enviada para aprovação.")}).catch(function(){})}catch(e){}}
sincronizar();
function gravar(a){try{localStorage.setItem(CHAVE,JSON.stringify(a))}catch(e){}}

/* ---------- unidades simples ---------- */
var UN={"km":["m",1000],"m":["m",1],"cm":["m",0.01],"mm":["m",0.001],"h":["s",3600],"min":["s",60],"s":["s",1],"ms":["s",0.001],
 "g":["kg",0.001],"kg":["kg",1],"km/h":["m/s",1/3.6],"m/s":["m/s",1],"n":["n",1],"kn":["n",1000],"j":["j",1],"kj":["j",1000],"w":["w",1],"kw":["w",1000],
 "pa":["pa",1],"kpa":["pa",1000],"l":["l",1],"ml":["l",0.001],"m2":["m2",1],"cm2":["m2",1e-4],"m3":["m3",1],"cm3":["m3",1e-6]};
function uk(u){return norm(u).replace(/\s+/g,"").replace(/²/g,"2").replace(/³/g,"3")}
function converter(v,de,para){
 var a=UN[uk(de)],b=UN[uk(para)];
 if(!de||!para||uk(de)===uk(para))return {v:v,conv:false};
 if(a&&b&&a[0]===b[0])return {v:v*a[1]/b[1],conv:true};
 return {v:v,conv:false,aviso:true};
}

/* ---------- equacao ---------- */
function limpar(eq){return String(eq||"").replace(/[−–]/g,"-").replace(/×/g,"*").replace(/÷/g,"/").replace(/²/g,"^2").replace(/³/g,"^3").replace(/,/g,".").replace(/\s+/g,"")}
function TN(k){if(k.length===1)return k;var m=/^([A-Za-z])_?([A-Za-z0-9]+)$/.exec(k);return m?m[1]+"_{"+m[2]+"}":"\\mathrm{"+k.replace(/_/g,"\\_")+"}"}
function T(nd){var mp={},n=0;(function w(x){if(!x||typeof x!=="object")return;if(Array.isArray(x)){x.forEach(w);return}if(x.k==="v"&&x.n.length>1&&!mp[x.n])mp[x.n]=String.fromCharCode(57344+n++);Object.keys(x).forEach(function(k){w(x[k])})})(nd);
 var cp=function(x){if(!x||typeof x!=="object")return x;if(Array.isArray(x))return x.map(cp);var o={};Object.keys(x).forEach(function(k){o[k]=cp(x[k])});if(x.k==="v"&&mp[x.n])o.n=mp[x.n];return o};
 var t=LD().tex(cp(nd));Object.keys(mp).forEach(function(k){t=t.split(mp[k]).join(TN(k))});return t}
var FUN=/^(sqrt|sin|cos|tan|ln|log|exp|abs|pi)$/;
function ren(n,rev){if(!n||typeof n!=="object")return n;if(Array.isArray(n))return n.map(function(z){return ren(z,rev)});var o={};Object.keys(n).forEach(function(k){o[k]=ren(n[k],rev)});if(n.k==="v"&&rev[n.n])o.n=rev[n.n];return o}
function analisar(eq){
 var t=limpar(eq);if((t.match(/=/g)||[]).length!==1)return {erro:"A equação tem de ter um único sinal =."};
 if(/[^A-Za-z0-9_+\-*\/^().=]/.test(t))return {erro:"Há símbolos que não percebo na equação."};
 var p=t.split("=");if(!p[0]||!p[1])return {erro:"Falta um lado da equação."};
 var reais=[],er=null;
 (t.match(/[A-Za-z][A-Za-z0-9_]*/g)||[]).forEach(function(tk){
  if(FUN.test(tk.toLowerCase()))return;
  if(tk.length>6){er="O nome de cada grandeza pode ter até 6 caracteres. Lembra-te de usar * entre grandezas (ex.: m*v).";return}
  if(tk==="e"||tk==="i"){er="As letras e e i são reservadas (número de Euler e imaginário). Usa outra letra; o E maiúsculo serve.";return}
  if(reais.indexOf(tk)<0)reais.push(tk)});
 if(er)return {erro:er};
 var mapa={},usado={};reais.forEach(function(k){if(k.length===1&&k===k.toLowerCase()){mapa[k]=k;usado[k]=1}});
 var pool="abcdfghjklmnoqrstuvwxyz".split("").filter(function(z){return !usado[z]});
 reais.forEach(function(k){if(!mapa[k])mapa[k]=pool.shift()});
 var rev={};Object.keys(mapa).forEach(function(k){rev[mapa[k]]=k});
 try{
  var itn=function(x){return x.replace(/[A-Za-z][A-Za-z0-9_]*/g,function(tk){return FUN.test(tk.toLowerCase())?tk:mapa[tk]})};
  var AL=ren(LD().parse(itn(p[0])),rev),AR=ren(LD().parse(itn(p[1])),rev);
  var vars=reais.slice().sort();
  if(vars.length<2)return {erro:"A fórmula precisa de pelo menos duas letras."};
  if(vars.length>6)return {erro:"Por agora aceito até 6 letras."};
  return {AL:AL,AR:AR,vars:vars,texto:t};
 }catch(e){return {erro:"Não consegui ler a equação. Usa +, -, *, /, ^ e parênteses."}}
}
function ocorre(nd,v){if(!nd||typeof nd!=="object")return false;if(Array.isArray(nd))return nd.some(function(z){return ocorre(z,v)});if(nd.k==="v")return nd.n===v;return Object.keys(nd).some(function(k){return ocorre(nd[k],v)})}
function fN(x){var r=Math.round(x*1e6)/1e6;if(r===0)r=0;return String(r).replace(".",",")}
function sub(nd,vals){var o=nd;Object.keys(vals).forEach(function(k){o=LD().subV(o,k,{k:"n",v:vals[k]})});return o}

/* ---------- resolver para uma incognita ---------- */
function resolver(an,alvo,vals,un){
 var L=[],tx=T,AL=an.AL,AR=an.AR,sv=sub(AL,vals),dv=sub(AR,vals);
 L.push(tx(AL)+" = "+tx(AR));
 if(AL.k==="v"&&AL.n===alvo&&!ocorre(AR,alvo)){
  L.push(TN(alvo)+" = "+tx(dv));
  var v0=LD().ev(dv,{});if(!isFinite(v0))return null;L.push(TN(alvo)+" = "+fN(v0));return {L:L,v:v0};
 }
 if(AR.k==="v"&&AR.n===alvo&&!ocorre(AL,alvo)){
  L.push(TN(alvo)+" = "+tx(sv));
  var v1=LD().ev(sv,{});if(!isFinite(v1))return null;L.push(TN(alvo)+" = "+fN(v1));return {L:L,v:v1};
 }
 L.push(tx(sv)+" = "+tx(dv));
 var node,c;
 var nx=ocorre(sv,alvo),nd=ocorre(dv,alvo);
 if(nx&&!nd){node=sv;c=LD().ev(dv,{})}else if(!nx&&nd){node=dv;c=LD().ev(sv,{})}
 else if(nx&&nd){return poli(an,alvo,vals,L)}
 else return null;
 var last="",guard=0;
 function push(n,cv){var ln=tx(n)+" = "+fN(cv);if(ln!==last){L.push(ln);last=ln}}
 while(guard++<8){
  if(node.k==="v"){L.push(TN(alvo)+" = "+fN(c));return {L:L,v:c}}
  if(node.k==="+"){var xs=node.a.filter(function(z){return ocorre(z,alvo)});if(xs.length!==1)return poli(an,alvo,vals,L);
   var sm=node.a.filter(function(z){return !ocorre(z,alvo)}).reduce(function(a,z){return a+LD().ev(z,{})},0);node=xs[0];c=c-sm;push(node,c);continue}
  if(node.k==="*"){var xf=node.a.filter(function(z){return ocorre(z,alvo)});if(xf.length!==1)return poli(an,alvo,vals,L);
   var kf=node.a.filter(function(z){return !ocorre(z,alvo)}).reduce(function(a,z){return a*LD().ev(z,{})},1);if(Math.abs(kf)<1e-12)return null;node=xf[0];c=c/kf;push(node,c);continue}
  if(node.k==="/"){
   if(ocorre(node.a,alvo)&&!ocorre(node.b,alvo)){var kb=LD().ev(node.b,{});node=node.a;c=c*kb;push(node,c);continue}
   if(!ocorre(node.a,alvo)&&ocorre(node.b,alvo)){var ka=LD().ev(node.a,{});if(Math.abs(c)<1e-12)return null;node=node.b;c=ka/c;push(node,c);continue}
   return null}
  if(node.k==="^"&&ocorre(node.a,alvo)&&!ocorre(node.b,alvo)){
   var ex=LD().ev(node.b,{});if(Math.abs(ex)<1e-12)return null;
   if(c<0&&Math.round(ex)%2===0)return null;
   var r=c<0?-Math.pow(-c,1/ex):Math.pow(c,1/ex);node=node.a;c=r;L.push(tx(node)+" = "+fN(c)+"\\quad\\text{(raiz positiva)}");last="";continue}
  return poli(an,alvo,vals,L);
 }
 return null;
}
function poli(an,alvo,vals,L){ /* alvo repetido: polinomio ate grau 2, raizes nao negativas */
 var g=function(x){var e={};Object.keys(vals).forEach(function(k){e[k]=vals[k]});e[alvo]=x;return LD().ev(an.AL,e)-LD().ev(an.AR,e)};
 var c0=g(0),c1=(g(1)-g(-1))/2,c2=(g(1)+g(-1)-2*c0)/2;
 if(Math.abs(g(2)-(4*c2+2*c1+c0))>1e-7*(1+Math.abs(g(2)))||Math.abs(g(3)-(9*c2+3*c1+c0))>1e-7*(1+Math.abs(g(3))))return null;
 var out=L.slice(0,2),rs=[];
 var pl=function(){var t="",ks=[[c2,TN(alvo)+"^{2}"],[c1,TN(alvo)],[c0,""]];ks.forEach(function(p){if(Math.abs(p[0])<1e-12)return;var m=Math.abs(p[0]),b=p[1]===""?fN(m):(Math.abs(m-1)<1e-12?"":fN(m))+p[1];t+=t===""?(p[0]<0?"-":"")+b:(p[0]<0?" - ":" + ")+b});return t||"0"}();
 out.push(pl+" = 0");
 if(Math.abs(c2)>1e-12){var D=c1*c1-4*c2*c0;out.push("\\Delta = "+fN(D));if(D<-1e-12)return null;var sq=Math.sqrt(Math.max(D,0));rs=D<1e-12?[-c1/(2*c2)]:[(-c1-sq)/(2*c2),(-c1+sq)/(2*c2)];rs.forEach(function(r,i){out.push(TN(alvo)+"_{"+(i+1)+"} = "+fN(r))})}
 else if(Math.abs(c1)>1e-12){rs=[-c0/c1];out.push(TN(alvo)+" = "+fN(rs[0]))}else return null;
 var pos=rs.filter(function(r){return r>=-1e-9});if(!pos.length)return null;
 var v=pos[pos.length-1];if(rs.length>1&&pos.length<rs.length)out.push("\\text{Rejeitada a raiz negativa (grandeza física)}");
 return {L:out,v:v,varias:pos.length>1?pos:null};
}

/* ---------- validar uma formula ---------- */
function validar(f){
 var erros=[],teste,teste2;
 if(!f.nome||norm(f.nome).replace(/[^a-z]/g,"").length<3)erros.push("Dá um nome à fórmula (pelo menos 3 letras).");
 var an=analisar(f.eq);if(an.erro)return {erros:erros.concat(an.erro)};
 an.vars.forEach(function(k){var s=(f.simbolos||{})[k];if(!s||!s.sig||s.sig.trim().length<2)erros.push("Diz o que significa "+k+".")});
 if(erros.length)return {erros:erros,an:an};
 /* resolve para que incognitas? teste com valores de ensaio */
 var ok=[],naoOk=[],ens={};an.vars.forEach(function(k,i){ens[k]=1.5+i*0.75});
 an.vars.forEach(function(alvo){
  var vals={};an.vars.forEach(function(k){if(k!==alvo)vals[k]=ens[k]});
  var r=null;try{r=resolver(an,alvo,vals)}catch(e){}
  if(r&&isFinite(r.v)){var e2={};an.vars.forEach(function(k){e2[k]=k===alvo?r.v:ens[k]});var d=LD().ev(an.AL,e2)-LD().ev(an.AR,e2);if(Math.abs(d)<1e-6*(1+Math.abs(r.v)))ok.push(alvo);else naoOk.push(alvo)}else naoOk.push(alvo)});
 if(!ok.length)erros.push("Não consegui resolver esta fórmula para nenhuma letra.");
 /* exemplo obrigatorio */
 var ex=f.exemplo||{};
 if(!ex.alvo||an.vars.indexOf(ex.alvo)<0)erros.push("Falta o exemplo: escolhe a letra a calcular.");
 else{
  var vals2={},falta=false;an.vars.forEach(function(k){if(k!==ex.alvo){var x=parseFloat(String((ex.valores||{})[k]).replace(",","."));if(!isFinite(x))falta=true;vals2[k]=x}});
  var esp=parseFloat(String(ex.esperado).replace(",","."));
  if(falta||!isFinite(esp))erros.push("Preenche os valores do exemplo e o resultado esperado.");
  else{var r2=null;try{r2=resolver(an,ex.alvo,vals2)}catch(e){}
   if(!r2)erros.push("O Lume não conseguiu resolver o teu exemplo.");
   else if(Math.abs(r2.v-esp)>1e-4*(1+Math.abs(esp)))erros.push("O Lume calculou "+fN(r2.v)+" mas indicaste "+fN(esp)+". Confirma as contas.");
   else teste=fN(r2.v)}
 }
 var pb=f.problema;
 if(!erros.length&&pb&&pb.texto&&String(pb.texto).trim()){
  var pr=executar(f,pb.texto,pb.alvo),pe=parseFloat(String(pb.esperado).replace(",","."));
  if(!pr)erros.push("O Lume não conseguiu ler os dados do enunciado de exemplo. Confirma as palavras-chave de cada letra.");
  else if(!isFinite(pe))erros.push("Indica o resultado certo do enunciado de exemplo.");
  else if(Math.abs(pr.r.v-pe)>1e-4*(1+Math.abs(pe)))erros.push("No enunciado de exemplo o Lume calculou "+fN(pr.r.v)+" mas indicaste "+fN(pe)+".");
  else teste2=fN(pr.r.v);
 }
 return {erros:erros,an:an,ok:ok,naoOk:naoOk,teste:teste,teste2:teste2};
}

/* ---------- usar no chat ---------- */
function tokens(n){return norm(n).split(/[^a-z0-9]+/).filter(function(w){return w.length>=3&&!/^(de|da|do|das|dos|com|para|que|uma|um)$/.test(w)})}
function esc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
function palavras(s){var l=[];tokens(s.sig||"").forEach(function(w){l.push(w)});(s.chaves||[]).forEach(function(c){var n=norm(c).replace(/\s+/g," ").trim();if(n.length>=3)l.push(n)});return l}
function outraCaixa(k){return k.length===1?(k===k.toLowerCase()?k.toUpperCase():k.toLowerCase()):k}
function lerEnunciado(q,f,an){
 var o2=String(q).replace(/,(?=\d)/g,"."),dados={},un={},kw=[],m;
 var rx=/(?<![A-Za-z0-9_])([A-Za-z][A-Za-z0-9_]*)\s*=\s*(-?\d+(?:\.\d+)?)(?:\s*(?![A-Za-z][A-Za-z0-9_]*\s*=)([A-Za-z°µ]+(?:\/[A-Za-z]+)?[23²³]?))?/g;
 while((m=rx.exec(o2))){dados[m[1]]=parseFloat(m[2]);un[m[1]]=m[3]||""}
 an.vars.forEach(function(k){if(dados[k]===undefined){var a=outraCaixa(k);if(an.vars.indexOf(a)<0&&dados[a]!==undefined){dados[k]=dados[a];un[k]=un[a]}}});
 var o=norm(o2),NUM="(-?\\d+(?:\\.\\d+)?)",UNI="(?:\\s*([a-z°µ]+(?:\\/[a-z]+)?[23²³]?))?";
 an.vars.forEach(function(k){
  if(dados[k]!==undefined)return;var s=f.simbolos&&f.simbolos[k];if(!s)return;
  var ws=palavras(s);
  for(var i=0;i<ws.length;i++){
   var w=esc(ws[i]).replace(/ /g,"\\s+");
   var r1=new RegExp("(?<![a-z0-9])"+w+"[a-z]*\\s*(?:de|do|da|igual a|igual|=|:|e de|era de|foi de|com|a)?\\s*"+NUM+UNI).exec(o);
   var r2=r1?null:new RegExp(NUM+UNI+"\\s*(?:de|do|da)\\s+"+w+"(?![a-z])").exec(o);
   var mm=r1||r2;if(mm){dados[k]=parseFloat(mm[1]);un[k]=mm[2]||"";kw.push(k);break}
  }
 });
 return {dados:dados,un:un,kw:kw};
}
function executar(f,q,alvoF){
 var an=analisar(f.eq);if(an.erro)return null;
 var d=lerEnunciado(q,f,an),dados=d.dados,un=d.un;
 var falta=an.vars.filter(function(k){return dados[k]===undefined});
 var alvo=alvoF&&an.vars.indexOf(alvoF)>=0?alvoF:null;
 if(!alvo){if(falta.length!==1)return null;alvo=falta[0]}
 if(an.vars.some(function(k){return k!==alvo&&dados[k]===undefined}))return null;
 var vals={},conv=[];
 an.vars.forEach(function(k){if(k===alvo)return;var x=dados[k],ud=f.simbolos&&f.simbolos[k]?f.simbolos[k].un:"";
  if(un[k]&&ud){var c=converter(x,un[k],ud);if(c.conv){conv.push(fN(x)+"\\,\\text{"+un[k]+"} = "+fN(c.v)+"\\,\\text{"+ud+"}");x=c.v}}
  vals[k]=x});
 var r=null;try{r=resolver(an,alvo,vals)}catch(e){}
 if(!r||!isFinite(r.v))return null;
 return {f:f,an:an,alvo:alvo,r:r,conv:conv,kw:d.kw,dados:dados};
}
function pedir(q){
 try{
  if(!LD())return null;var fs=ler();if(!fs.length)return null;
  var o=norm(q),melhor=null,nomeado=false;
  var mq=/(?<![A-Za-z0-9_])([A-Za-z][A-Za-z0-9_]*)\s*=\s*\?/.exec(q)||/\b(?:calcula|calcule|determina|determine|qual\s+(?:e|é|o valor d[aeo]))\s+([A-Za-z][A-Za-z0-9_]*)\b/i.exec(q);
  fs.forEach(function(f){
   var an=analisar(f.eq);if(an.erro)return;
   var tk=tokens(f.nome),nome=tk.length&&tk.every(function(w){return o.indexOf(w)>=0});
   var ap=null;if(mq){ap=an.vars.indexOf(mq[1])>=0?mq[1]:(an.vars.indexOf(outraCaixa(mq[1]))>=0&&an.vars.indexOf(mq[1])<0?outraCaixa(mq[1]):null)}
   var ex=executar(f,q,ap);if(!ex)return;
   var ok=nome||(ap&&true)||(ex.kw.length>=2&&ex.kw.length===an.vars.length-1);
   if(!ok)return;
   if(nome||!melhor){if(!(nomeado&&!nome)){melhor=ex;nomeado=!!nome}}
  });
  if(!melhor)return null;
  var f=melhor.f,an=melhor.an,alvo=melhor.alvo,r=melhor.r;
  var L=r.L.slice(0,1).concat(melhor.conv,r.L.slice(1)).filter(function(z,i,a){return i===0||z!==a[i-1]}),ua=f.simbolos&&f.simbolos[alvo]?f.simbolos[alvo].un:"";
  var res=r.varias?r.varias.map(function(v){return "$"+TN(alvo)+" = "+fN(v)+(ua?"\\,\\text{"+ua+"}":"")+"$"}).join(" ou "):"$"+TN(alvo)+" = "+fN(r.v)+(ua?"\\,\\text{"+ua+"}":"")+"$";
  var leg=an.vars.map(function(k){var s=f.simbolos[k];return "$"+TN(k)+"$ "+s.sig+(s.un?" ("+s.un+")":"")}).join("; ");
  window._lumeFormulaNota=f.coment||"";
  return "**"+f.nome+"** (fórmula ensinada"+(f.autor?" por "+f.autor:"")+")\n\n"+leg+".\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** "+res;
 }catch(e){return null}
}
window.lumeFormulaResolver=pedir;
window.lumeFormulas={ler:ler,validar:validar,analisar:analisar,resolver:resolver,executar:executar};

/* ---------- formulario ---------- */
var ui=null;
function css(){
 if(document.getElementById("frm-css"))return;var s=document.createElement("style");s.id="frm-css";
 s.textContent="#frm{position:fixed;inset:0;z-index:10001;background:var(--bg);color:var(--text);display:flex;flex-direction:column;font-size:15px}"
 +"#frm .fr-top{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid var(--border)}"
 +"#frm .fr-x{border:0;background:none;color:var(--text);width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer}"
 +"#frm .fr-t{font-size:18px;font-weight:700}#frm .fr-c{flex:1;overflow:auto;padding:14px 16px 32px;-webkit-overflow-scrolling:touch}"
 +"#frm .fr-sec{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:22px 0 8px;font-weight:700}"
 +"#frm .fr-sec:first-child{margin-top:4px}"
 +"#frm label{display:block;font-size:13px;color:var(--muted);margin:10px 0 5px}"
 +"#frm input,#frm select,#frm textarea{width:100%;box-sizing:border-box;background:var(--bg3);border:1px solid var(--border);color:var(--text);border-radius:12px;padding:11px 12px;font-size:16px;font-family:inherit}"
 +"#frm textarea{min-height:84px;resize:vertical}"
 +"#frm .fr-prev{margin-top:10px;padding:14px;border-radius:12px;border:1px dashed var(--border);text-align:center;min-height:28px;overflow-x:auto}"
 +"#frm .fr-card{background:var(--bg3);border:1px solid var(--border);border-radius:14px;padding:12px;margin-bottom:10px}"
 +"#frm .fr-card .h{display:flex;align-items:center;gap:10px;margin-bottom:6px}#frm .fr-card .h b{font-size:20px;min-width:26px;text-align:center}"
 +"#frm .fr-card .h input{background:var(--bg);flex:1}#frm .fr-card .h .u{flex:none;width:86px}"
 +"#frm .fr-card input.k{background:var(--bg);font-size:14px;padding:9px 12px}"
 +"#frm .fr-ex{display:grid;grid-template-columns:34px 1fr;gap:8px;align-items:center;margin-bottom:8px}#frm .fr-ex b{text-align:center}"
 +"#frm .fr-msg{margin-top:14px;padding:10px 12px;border-radius:12px;background:var(--bg3);border:1px solid var(--border);font-size:14px;line-height:1.45}"
 +"#frm .fr-msg.ok{border-color:#3fb950}#frm .fr-msg.err{border-color:#f85149}"
 +"#frm .fr-bt{display:flex;gap:10px;margin-top:16px}#frm .fr-b{flex:1;border:1px solid var(--border);background:none;color:var(--text);border-radius:999px;padding:12px;font-size:15px;cursor:pointer}"
 +"#frm .fr-b.p{background:var(--r);color:var(--on);border-color:var(--r)}#frm .fr-b[disabled]{opacity:.4}"
 +"#frm .fr-lst .it{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)}#frm .fr-lst .it div{flex:1}#frm .fr-lst small{color:var(--muted);display:block}";
 document.head.appendChild(s);
}
function fechar(){if(ui){ui.remove();ui=null}}
function abrir(){
 if(ui)return;css();
 ui=el("div");ui.id="frm";
 var top=el("div","fr-top"),x=el("button","fr-x");x.type="button";x.setAttribute("aria-label","Voltar");
 x.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5L8 12l7 7"/></svg>';x.onclick=fechar;
 top.appendChild(x);top.appendChild(el("div","fr-t","Ensinar uma fórmula"));ui.appendChild(top);
 var c=el("div","fr-c");ui.appendChild(c);
 var dl=el("datalist");dl.id="frm-un";Object.keys(UN).concat(["m/s2","J","N","W","Pa","K","C","V","A"]).forEach(function(u){var o=el("option");o.value=u;dl.appendChild(o)});c.appendChild(dl);
 var estado={sig:{},ex:{},pb:{}},anAtual=null,res=null;
 function sec(t){c.appendChild(el("div","fr-sec",t))}
 function campo(rot,tipo,ph,pai){(pai||c).appendChild(el("label",null,rot));var i=el(tipo==="area"?"textarea":"input");if(tipo!=="area")i.type=tipo||"text";if(ph)i.placeholder=ph;(pai||c).appendChild(i);return i}
 function inval(){bG.disabled=true;res=null}
 sec("1. A fórmula");
 var nome=campo("Nome","text","ex.: energia cinética");
 var eq=campo("Equação (usa * para multiplicar e ^ para potências)","text","ex.: E = m * v^2 / 2");
 var prev=el("div","fr-prev");prev.style.display="none";c.appendChild(prev);
 sec("2. As letras");
 var simsBox=el("div");c.appendChild(simsBox);
 simsBox.appendChild(el("small",null,"Escreve a equação para aparecerem as letras."));
 sec("3. Exemplo de cálculo");
 var exBox=el("div");c.appendChild(exBox);
 sec("4. Exemplo de problema (enunciado)");
 var pbTxt=campo("Enunciado como alguém o escreveria","area","ex.: Um corpo de massa 4 kg move-se com velocidade de 5 m/s. Calcula a energia cinética.");
 var pbBox=el("div");c.appendChild(pbBox);
 sec("5. Comentário");
 var coment=campo("Quando se aplica, condições, notas (aparece no painel de pensamento)","area","ex.: Válida para velocidades muito menores que a da luz.");
 var msg=el("div","fr-msg");msg.style.display="none";c.appendChild(msg);
 var bt=el("div","fr-bt"),bT=el("button","fr-b","Testar"),bG=el("button","fr-b p","Guardar");bT.type=bG.type="button";bG.disabled=true;bt.appendChild(bT);bt.appendChild(bG);c.appendChild(bt);
 sec("As tuas fórmulas");var lst=el("div","fr-lst");c.appendChild(lst);
 function mostrar(t,k){msg.style.display="";msg.className="fr-msg"+(k?" "+k:"");msg.textContent=t}
 function lista(){lst.textContent="";var fs=lerLocal();if(!fs.length){lst.appendChild(el("small",null,"Ainda não ensinaste nenhuma."));return}
  fs.forEach(function(f,i){var it=el("div","it"),d=el("div");d.appendChild(el("b",null,f.nome));d.appendChild(el("small",null,f.eq));it.appendChild(d);
   var b=el("button","fr-b","Apagar");b.type="button";b.style.flex="none";b.style.padding="8px 14px";b.onclick=function(){var a=lerLocal();a.splice(i,1);gravar(a);lista()};it.appendChild(b);lst.appendChild(it)})}
 function selLetras(valor){var s=el("select");anAtual.vars.forEach(function(k){var o=el("option",null,"Calcular "+k);o.value=k;s.appendChild(o)});s.value=valor&&anAtual.vars.indexOf(valor)>=0?valor:anAtual.vars[0];return s}
 function gerarEx(sel){var st=estado.ex;st.valores={};var n=2;anAtual.vars.forEach(function(k){if(k!==sel){st.valores[k]=String(n);n++}});
  var vv={};Object.keys(st.valores).forEach(function(k){vv[k]=parseFloat(st.valores[k])});var r=null;try{r=resolver(anAtual,sel,vv)}catch(e){}st.esperado=r&&isFinite(r.v)?String(Math.round(r.v*1e6)/1e6):""}
 function desenharEx(){
  exBox.textContent="";var st=estado.ex;st.valores=st.valores||{};
  var sel=selLetras(st.alvo);st.alvo=sel.value;exBox.appendChild(sel);
  var vbox=el("div");vbox.style.marginTop="8px";exBox.appendChild(vbox);
  function vals(){vbox.textContent="";st.alvo=sel.value;
   anAtual.vars.forEach(function(k){if(k===sel.value)return;var r=el("div","fr-ex");r.appendChild(el("b",null,k));var i=el("input");i.placeholder="valor de "+k;i.inputMode="decimal";i.value=st.valores[k]||"";i.oninput=function(){st.valores[k]=i.value;inval()};r.appendChild(i);vbox.appendChild(r)});
   var r2=el("div","fr-ex");r2.appendChild(el("b",null,sel.value));var e=el("input");e.placeholder="resultado certo (confirma tu)";e.inputMode="decimal";e.value=st.esperado||"";e.oninput=function(){st.esperado=e.value;inval()};r2.appendChild(e);vbox.appendChild(r2);
   var g=el("button","fr-b","Gerar exemplo com valores simples");g.type="button";g.onclick=function(){gerarEx(sel.value);vals();inval()};vbox.appendChild(g)}
  sel.onchange=function(){st.esperado="";vals();inval()};vals();
 }
 function desenharPb(){
  pbBox.textContent="";var st=estado.pb;var sel=selLetras(st.alvo||anAtual.vars[0]);st.alvo=sel.value;
  pbBox.appendChild(el("label",null,"Letra que o enunciado pede"));pbBox.appendChild(sel);
  pbBox.appendChild(el("label",null,"Resultado certo do enunciado"));var e=el("input");e.inputMode="decimal";e.value=st.esperado||"";e.oninput=function(){st.esperado=e.value;inval()};pbBox.appendChild(e);
  sel.onchange=function(){st.alvo=sel.value;inval()};
 }
 function refazer(){
  var an=analisar(eq.value);anAtual=an.erro?null:an;inval();
  if(!anAtual){prev.style.display="none";simsBox.textContent="";exBox.textContent="";pbBox.textContent="";
   if(eq.value.trim())mostrar(an.erro,"err");else msg.style.display="none";return}
  msg.style.display="none";
  try{prev.style.display="";prev.textContent="$"+T(anAtual.AL)+" = "+T(anAtual.AR)+"$";if(window.lumeMath)lumeMath(prev)}catch(e){prev.style.display="none"}
  simsBox.textContent="";
  anAtual.vars.forEach(function(k){
   var cd=el("div","fr-card"),h=el("div","h");h.appendChild(el("b",null,k));
   var s=el("input");s.placeholder="significado (ex.: massa)";s.value=estado.sig[k]&&estado.sig[k].sig||"";
   var u=el("input","u");u.placeholder="unid.";u.setAttribute("list","frm-un");u.value=estado.sig[k]&&estado.sig[k].un||"";
   var kk=el("input","k");kk.placeholder="palavras do enunciado, separadas por vírgula (ex.: massa, peso)";kk.value=estado.sig[k]&&(estado.sig[k].chaves||[]).join(", ")||"";
   var sv=function(){estado.sig[k]={sig:s.value,un:u.value,chaves:kk.value.split(",").map(function(z){return z.trim()}).filter(Boolean)};inval()};
   s.oninput=u.oninput=kk.oninput=sv;sv();h.appendChild(s);h.appendChild(u);cd.appendChild(h);cd.appendChild(kk);simsBox.appendChild(cd)});
  desenharEx();desenharPb();
 }
 eq.oninput=refazer;nome.oninput=coment.oninput=pbTxt.oninput=inval;
 bT.onclick=function(){
  if(!LD()){mostrar("O Lume ainda está a carregar. Tenta outra vez daqui a pouco.","err");return}
  var f={nome:nome.value.trim(),eq:eq.value.trim(),simbolos:estado.sig,exemplo:estado.ex,coment:coment.value.trim()};
  if(pbTxt.value.trim())f.problema={texto:pbTxt.value.trim(),alvo:estado.pb.alvo,esperado:estado.pb.esperado};
  var r=validar(f);
  if(r.erros.length){mostrar(r.erros.join(" "),"err");bG.disabled=true;res=null;return}
  var txt="O Lume acertou o exemplo de cálculo ("+r.teste+")"+(r.teste2!==undefined?" e leu o enunciado ("+r.teste2+")":"")+". Sabe calcular: "+r.ok.join(", ")+(r.naoOk.length?". Ainda não sabe calcular: "+r.naoOk.join(", ")+".":".");
  mostrar(txt,"ok");bG.disabled=false;r.f=f;res=r;
 };
 bG.onclick=function(){
  if(!res||res.erros.length||!res.f)return;var a=lerLocal(),f=res.f;
  var rec={id:Date.now().toString(36),nome:f.nome,eq:f.eq,simbolos:f.simbolos,exemplo:f.exemplo,problema:f.problema||null,coment:f.coment||"",autor:"",criada:new Date().toISOString()};
  a=a.filter(function(z){return norm(z.nome)!==norm(rec.nome)});a.push(rec);gravar(a);enviar(rec);
  toast("Fórmula guardada. Experimenta pedir: "+rec.nome);lista();bG.disabled=true;
 };
 lista();document.body.appendChild(ui);
}
window.lumeEnsinarFormula=abrir;
if(typeof window.lumeRegistarItem==="function"){
 window.lumeRegistarItem({nome:"Ensinar fórmula",desc:"Ensina ao Lume uma fórmula de Matemática ou Física",
  cmd:["ensinar formula","ensinar uma formula","nova formula","as minhas formulas"],
  ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 5H7l6 7-6 7h11"/></svg>',
  abrir:abrir});
}
})();
