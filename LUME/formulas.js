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
function enviar(rec){try{fetch("/api/lume/formulas",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({nome:rec.nome,eq:rec.eq,simbolos:rec.simbolos,exemplo:rec.exemplo,autor:rec.autor})}).then(function(r){return r.json()}).then(function(d){if(d&&d.sucesso)toast("Enviada para aprovação.")}).catch(function(){})}catch(e){}}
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
function analisar(eq){
 var t=limpar(eq);if((t.match(/=/g)||[]).length!==1)return {erro:"A equação tem de ter um único sinal =."};
 if(/[^A-Za-z0-9+\-*\/^().=]/.test(t))return {erro:"Há símbolos que não percebo na equação."};
 var p=t.split("=");if(!p[0]||!p[1])return {erro:"Falta um lado da equação."};
 try{
  var AL=LD().parse(p[0]),AR=LD().parse(p[1]),vs={};
  Object.keys(LD().vars(AL)).forEach(function(k){vs[k]=1});Object.keys(LD().vars(AR)).forEach(function(k){vs[k]=1});
  var vars=Object.keys(vs).sort();
  if(vars.length<2)return {erro:"A fórmula precisa de pelo menos duas letras."};
  if(vars.length>6)return {erro:"Por agora aceito até 6 letras."};
  return {AL:AL,AR:AR,vars:vars,texto:t};
 }catch(e){return {erro:"Não consegui ler a equação. Usa +, -, *, /, ^ e parênteses."}}
}
function ocorre(nd,v){return !!LD().vars(nd)[v]}
function fN(x){var r=Math.round(x*1e6)/1e6;if(r===0)r=0;return String(r).replace(".",",")}
function sub(nd,vals){var o=nd;Object.keys(vals).forEach(function(k){o=LD().subV(o,k,{k:"n",v:vals[k]})});return o}

/* ---------- resolver para uma incognita ---------- */
function resolver(an,alvo,vals,un){
 var L=[],tx=function(n){return LD().tex(n)},AL=an.AL,AR=an.AR,sv=sub(AL,vals),dv=sub(AR,vals);
 L.push(tx(AL)+" = "+tx(AR));
 if(AL.k==="v"&&AL.n===alvo&&!ocorre(AR,alvo)){
  L.push(alvo+" = "+tx(dv));
  var v0=LD().ev(dv,{});if(!isFinite(v0))return null;L.push(alvo+" = "+fN(v0));return {L:L,v:v0};
 }
 if(AR.k==="v"&&AR.n===alvo&&!ocorre(AL,alvo)){
  L.push(alvo+" = "+tx(sv));
  var v1=LD().ev(sv,{});if(!isFinite(v1))return null;L.push(alvo+" = "+fN(v1));return {L:L,v:v1};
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
  if(node.k==="v"){L.push(alvo+" = "+fN(c));return {L:L,v:c}}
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
 var pl=function(){var t="",ks=[[c2,alvo+"^{2}"],[c1,alvo],[c0,""]];ks.forEach(function(p){if(Math.abs(p[0])<1e-12)return;var m=Math.abs(p[0]),b=p[1]===""?fN(m):(Math.abs(m-1)<1e-12?"":fN(m))+p[1];t+=t===""?(p[0]<0?"-":"")+b:(p[0]<0?" - ":" + ")+b});return t||"0"}();
 out.push(pl+" = 0");
 if(Math.abs(c2)>1e-12){var D=c1*c1-4*c2*c0;out.push("\\Delta = "+fN(D));if(D<-1e-12)return null;var sq=Math.sqrt(Math.max(D,0));rs=D<1e-12?[-c1/(2*c2)]:[(-c1-sq)/(2*c2),(-c1+sq)/(2*c2)];rs.forEach(function(r,i){out.push(alvo+"_{"+(i+1)+"} = "+fN(r))})}
 else if(Math.abs(c1)>1e-12){rs=[-c0/c1];out.push(alvo+" = "+fN(rs[0]))}else return null;
 var pos=rs.filter(function(r){return r>=-1e-9});if(!pos.length)return null;
 var v=pos[pos.length-1];if(rs.length>1&&pos.length<rs.length)out.push("\\text{Rejeitada a raiz negativa (grandeza física)}");
 return {L:out,v:v,varias:pos.length>1?pos:null};
}

/* ---------- validar uma formula ---------- */
function validar(f){
 var erros=[];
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
   else return {erros:erros,an:an,ok:ok,naoOk:naoOk,teste:fN(r2.v)}}
 }
 return {erros:erros,an:an,ok:ok,naoOk:naoOk};
}

/* ---------- usar no chat ---------- */
function tokens(n){return norm(n).split(/[^a-z0-9]+/).filter(function(w){return w.length>=3&&!/^(de|da|do|das|dos|com|para|que|uma|um)$/.test(w)})}
function pedir(q){
 try{
  if(!LD())return null;var fs=ler();if(!fs.length)return null;
  var o=norm(q).replace(/,(?=\d)/g,".");
  var rx=/(?<![a-z0-9])([a-z])\s*=\s*(-?\d+(?:\.\d+)?)(?:\s*(?![a-z]\s*=)([a-z°µ]+(?:\/[a-z]+)?[23²³]?))?/g,m,dados={},un={};
  while((m=rx.exec(o))){dados[m[1]]=parseFloat(m[2]);un[m[1]]=m[3]||""}
  var alvoPed=null,mq=/(?<![a-z0-9])([a-z])\s*=\s*\?/.exec(o)||/\b(?:calcula|calcule|determina|determine|qual\s+(?:e|o valor d[aeo]))\s+([a-z])\b/.exec(o);
  if(mq)alvoPed=mq[1];
  var melhor=null;
  fs.forEach(function(f){
   var an=analisar(f.eq);if(an.erro)return;
   var tk=tokens(f.nome),nome=tk.length&&tk.every(function(w){return o.indexOf(w)>=0});
   var dadosOk=an.vars.filter(function(k){return dados[k]!==undefined});
   var falta=an.vars.filter(function(k){return dados[k]===undefined});
   if(falta.length>1&&!(alvoPed&&falta.indexOf(alvoPed)>=0&&falta.length===1))return;
   if(falta.length!==1&&!(falta.length===0&&alvoPed))return;
   if(!nome&&!(alvoPed&&an.vars.indexOf(alvoPed)>=0&&dadosOk.length===an.vars.length-1))return;
   melhor={f:f,an:an,falta:falta};
  });
  if(!melhor)return null;
  var f=melhor.f,an=melhor.an,alvo=alvoPed&&an.vars.indexOf(alvoPed)>=0?alvoPed:melhor.falta[0];if(!alvo)return null;
  var vals={},conv=[];
  an.vars.forEach(function(k){if(k===alvo)return;var x=dados[k],ud=f.simbolos&&f.simbolos[k]?f.simbolos[k].un:"";
   if(un[k]&&ud){var c=converter(x,un[k],ud);if(c.conv){conv.push(fN(x)+"\\,\\text{"+un[k]+"} = "+fN(c.v)+"\\,\\text{"+ud+"}");x=c.v}}
   vals[k]=x});
  var r=resolver(an,alvo,vals);if(!r||!isFinite(r.v))return null;
  var L=r.L.slice(0,1).concat(conv,r.L.slice(1)).filter(function(z,i,a){return i===0||z!==a[i-1]}),ua=f.simbolos&&f.simbolos[alvo]?f.simbolos[alvo].un:"";
  var res=r.varias?r.varias.map(function(v){return "$"+alvo+" = "+fN(v)+(ua?"\\,\\text{"+ua+"}":"")+"$"}).join(" ou "):"$"+alvo+" = "+fN(r.v)+(ua?"\\,\\text{"+ua+"}":"")+"$";
  var leg=an.vars.map(function(k){var s=f.simbolos[k];return "$"+k+"$ "+s.sig+(s.un?" ("+s.un+")":"")}).join("; ");
  return "**"+f.nome+"** (fórmula ensinada"+(f.autor?" por "+f.autor:"")+")\n\n"+leg+".\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** "+res;
 }catch(e){return null}
}
window.lumeFormulaResolver=pedir;
window.lumeFormulas={ler:ler,validar:validar,analisar:analisar,resolver:resolver};

/* ---------- formulario ---------- */
var ui=null;
function css(){
 if(document.getElementById("frm-css"))return;var s=document.createElement("style");s.id="frm-css";
 s.textContent="#frm{position:fixed;inset:0;z-index:10001;background:var(--bg);color:var(--text);display:flex;flex-direction:column;font-size:15px}"
 +"#frm .fr-top{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid var(--border)}"
 +"#frm .fr-x{border:0;background:none;color:var(--text);width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer}"
 +"#frm .fr-t{font-size:18px;font-weight:700}#frm .fr-c{flex:1;overflow:auto;padding:14px 16px 28px;-webkit-overflow-scrolling:touch}"
 +"#frm label{display:block;font-size:13px;color:var(--muted);margin:14px 0 6px}"
 +"#frm input,#frm select{width:100%;box-sizing:border-box;background:var(--bg3);border:1px solid var(--border);color:var(--text);border-radius:12px;padding:11px 12px;font-size:16px;font-family:inherit}"
 +"#frm .fr-sim{display:grid;grid-template-columns:34px 1fr 90px;gap:8px;align-items:center;margin-bottom:8px}#frm .fr-sim b{font-size:18px;text-align:center}"
 +"#frm .fr-ex{display:grid;grid-template-columns:34px 1fr;gap:8px;align-items:center;margin-bottom:8px}#frm .fr-ex b{text-align:center}"
 +"#frm .fr-msg{margin-top:12px;padding:10px 12px;border-radius:12px;background:var(--bg3);border:1px solid var(--border);font-size:14px}"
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
 var estado={sig:{},ex:{}},anAtual=null;
 function campo(rot,tipo,ph){c.appendChild(el("label",null,rot));var i=el("input");i.type=tipo||"text";if(ph)i.placeholder=ph;c.appendChild(i);return i}
 var nome=campo("Nome da fórmula","text","ex.: velocidade média");
 var eq=campo("Equação","text","ex.: v = d / t");
 c.appendChild(el("label",null,"O que significa cada letra (e a unidade)"));
 var simsBox=el("div");c.appendChild(simsBox);
 c.appendChild(el("label",null,"Exemplo (o Lume só aprende se acertar)"));
 var exBox=el("div");c.appendChild(exBox);
 var msg=el("div","fr-msg");msg.style.display="none";c.appendChild(msg);
 var bt=el("div","fr-bt"),bT=el("button","fr-b","Testar"),bG=el("button","fr-b p","Guardar");bT.type=bG.type="button";bG.disabled=true;bt.appendChild(bT);bt.appendChild(bG);c.appendChild(bt);
 c.appendChild(el("label",null,"As tuas fórmulas"));var lst=el("div","fr-lst");c.appendChild(lst);
 function mostrar(t,k){msg.style.display="";msg.className="fr-msg"+(k?" "+k:"");msg.textContent=t}
 function lista(){lst.textContent="";var fs=lerLocal();if(!fs.length){lst.appendChild(el("small",null,"Ainda não ensinaste nenhuma."));return}
  fs.forEach(function(f,i){var it=el("div","it"),d=el("div");d.appendChild(el("b",null,f.nome));d.appendChild(el("small",null,f.eq));it.appendChild(d);
   var b=el("button","fr-b","Apagar");b.type="button";b.style.flex="none";b.style.padding="8px 14px";b.onclick=function(){var a=lerLocal();a.splice(i,1);gravar(a);lista()};it.appendChild(b);lst.appendChild(it)})}
 function refazer(){
  var an=analisar(eq.value);anAtual=an.erro?null:an;
  simsBox.textContent="";exBox.textContent="";bG.disabled=true;
  if(!anAtual){if(eq.value.trim())mostrar(an.erro,"err");else msg.style.display="none";return}
  msg.style.display="none";
  anAtual.vars.forEach(function(k){var r=el("div","fr-sim");r.appendChild(el("b",null,k));var s=el("input");s.placeholder="significado";s.value=estado.sig[k]&&estado.sig[k].sig||"";
   var u=el("input");u.placeholder="unidade";u.value=estado.sig[k]&&estado.sig[k].un||"";
   var sv=function(){estado.sig[k]={sig:s.value,un:u.value};bG.disabled=true};s.oninput=u.oninput=sv;r.appendChild(s);r.appendChild(u);simsBox.appendChild(r)});
  var sel=el("select");anAtual.vars.forEach(function(k){var o=el("option",null,"Calcular "+k);o.value=k;sel.appendChild(o)});sel.value=estado.ex.alvo&&anAtual.vars.indexOf(estado.ex.alvo)>=0?estado.ex.alvo:anAtual.vars[anAtual.vars.length-1];estado.ex.alvo=sel.value;exBox.appendChild(sel);
  var vbox=el("div");vbox.style.marginTop="8px";exBox.appendChild(vbox);
  function vals(){vbox.textContent="";estado.ex.alvo=sel.value;estado.ex.valores=estado.ex.valores||{};
   anAtual.vars.forEach(function(k){if(k===sel.value)return;var r=el("div","fr-ex");r.appendChild(el("b",null,k));var i=el("input");i.placeholder="valor de "+k;i.inputMode="decimal";i.value=estado.ex.valores[k]||"";i.oninput=function(){estado.ex.valores[k]=i.value;bG.disabled=true};r.appendChild(i);vbox.appendChild(r)});
   var r2=el("div","fr-ex");r2.appendChild(el("b",null,sel.value));var e=el("input");e.placeholder="resultado esperado";e.inputMode="decimal";e.value=estado.ex.esperado||"";e.oninput=function(){estado.ex.esperado=e.value;bG.disabled=true};r2.appendChild(e);vbox.appendChild(r2)}
  sel.onchange=function(){estado.ex.esperado="";vals()};vals();
 }
 eq.oninput=refazer;nome.oninput=function(){bG.disabled=true};
 var res=null;
 bT.onclick=function(){
  if(!LD()){mostrar("O Lume ainda está a carregar. Tenta outra vez daqui a pouco.","err");return}
  var f={nome:nome.value.trim(),eq:eq.value.trim(),simbolos:estado.sig,exemplo:estado.ex};
  res=validar(f);
  if(res.erros.length){mostrar(res.erros.join(" "),"err");bG.disabled=true;return}
  var txt="O Lume acertou o teu exemplo ("+res.teste+"). Sabe calcular: "+res.ok.join(", ")+(res.naoOk.length?". Ainda não sabe calcular: "+res.naoOk.join(", ")+".":".");
  mostrar(txt,"ok");bG.disabled=false;res.f=f;
 };
 bG.onclick=function(){
  if(!res||res.erros.length||!res.f)return;var a=lerLocal();
  var rec={id:Date.now().toString(36),nome:res.f.nome,eq:res.f.eq,simbolos:res.f.simbolos,exemplo:res.f.exemplo,autor:"",criada:new Date().toISOString()};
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
