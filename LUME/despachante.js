/* Lume - despachante de capacidades.
   Le LUME/bot/capacidades.txt (dados) e decide, para cada pergunta, que capacidade executar,
   se o pedido tem o que e preciso e o que dizer quando falta algo. Nao tem frases decoradas:
   so verbos, objetos e medidores (numeros, pecas) declarados no registo.
   Usa do chat: window.arquivosBot, window.lumeOnReply, numerosDaPergunta (opcional). */
(function(){
function norm(t){return String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\s+/g," ").trim()}
function esc(t){return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
function tem(texto,palavra){return new RegExp("(^|[^a-z0-9])"+esc(palavra)+"([^a-z0-9]|$)").test(texto)}
function arq(n){return String((window.arquivosBot||{})[n]||"")}

function lerCapacidades(){
 var l=[];
 arq("capacidades.txt").split(/\r?\n/).forEach(function(x){
  if(!x.trim()||x.trim().charAt(0)==="#")return;
  var p=x.split("|").map(function(y){return y.trim()});
  if(p.length<5)return;
  l.push({nome:p[0],verbos:lista(p[1]),objetos:lista(p[2]),requer:p[3],resposta:p[4],aviso:p[5]||"",entrega:/^(sim|s|1|true)$/i.test(p[6]||"")});
 });
 return l;
}
function lista(s){return s.split(",").map(norm).filter(Boolean)}

/* medidores: quantos numeros e quantas pecas ha na pergunta */
function pecasDaPergunta(t){
 var vistos={},nomes=[];
 arq("pecas.txt").split(/\r?\n/).forEach(function(l){
  if(!l.trim()||l.trim().charAt(0)==="#")return;
  var p=l.split("|");if(p.length<3)return;
  var nome=p[0].trim(),chaves=(p[0]+","+p[1]).split(",").map(norm).filter(Boolean);
  if(chaves.some(function(k){return tem(t,k)}))if(!vistos[nome]){vistos[nome]=1;nomes.push(nome)}
 });
 return nomes;
}
/* quantas pecas ha no pedido, contando as repeticoes: "duas casas" = 2, "uma casa e tres arvores" = 4 */
function quantidadesPecas(t){
 var NUM={dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12};
 var vistos={},total=0;
 arq("pecas.txt").split(/\r?\n/).forEach(function(l){
  if(!l.trim()||l.trim().charAt(0)==="#")return;
  var p=l.split("|");if(p.length<3)return;
  var nome=p[0].trim(),chaves=(p[0]+","+p[1]).split(",").map(norm).filter(Boolean);
  if(vistos[nome]||!chaves.some(function(k){return tem(t,k)}))return;
  vistos[nome]=1;var q=1;
  chaves.forEach(function(k){
   var re=new RegExp("(?:^|\\s)(\\d+|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze)\\s+"+k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?=\\s|$)");
   var m=re.exec(t);if(m){var v=/^\d+$/.test(m[1])?parseInt(m[1],10):NUM[m[1]];if(v>q)q=v}
  });
  total+=Math.min(q,12);
 });
 return total;
}
function todasAsPecas(){
 var n=[];arq("pecas.txt").split(/\r?\n/).forEach(function(l){if(!l.trim()||l.trim().charAt(0)==="#")return;var p=l.split("|");if(p.length>=3)n.push(p[0].trim())});return n;
}
/* registos: "nome | sinonimos | ..." uma linha por entrada; chaves = nome + sinonimos, com e sem acentos */
function lerRegisto(ficheiro,minimo){
 var r=[];
 arq(ficheiro).split(/\r?\n/).forEach(function(l){
  if(!l.trim()||l.trim().charAt(0)==="#")return;
  var p=l.split("|").map(function(x){return x.trim()});
  if(p.length>=minimo)r.push(p);
 });
 return r;
}
function chavesDe(p,colunaSinonimos){
 var vistos={},ch=[];
 (p[0]+","+p[colunaSinonimos]).split(",").forEach(function(a){
  a=a.trim().toLowerCase();if(!a)return;
  [a,a.normalize("NFD").replace(/[\u0300-\u036f]/g,"")].forEach(function(k){if(!vistos[k]){vistos[k]=1;ch.push(k)}});
 });
 return ch;
}
function componentesDaPergunta(t){
 return lerRegisto("componentes.txt",5).filter(function(p){return chavesDe(p,1).some(function(k){return tem(t,norm(k))})}).length;
}
function lit(a){return"["+a.map(function(x){return typeof x==="number"?String(x):"'"+String(x).replace(/\\/g,"\\\\").replace(/'/g,"\\'").replace(/"/g,'\\"')+"'"}).join(",")+"]"}
/* variaveis XLang injetadas quando o programa usa comp_ ou cores_ */
window.variaveisGerador=function(codigo){
 var c=String(codigo),v="";
 if(c.indexOf("comp_")>=0){
  var L=lerRegisto("componentes.txt",5),nome=[],padrao=[],html=[],css=[],ch=[],mp=[];
  L.forEach(function(p,i){nome.push(p[0]);padrao.push(p[2]);html.push(p[3]);css.push(p.slice(4).join("|"));chavesDe(p,1).forEach(function(k){ch.push(k);mp.push(i)})});
  v+='<array name="comp_nome" value="'+lit(nome)+'"></array><array name="comp_padrao" value="'+lit(padrao)+'"></array><array name="comp_html" value="'+lit(html)+'"></array><array name="comp_css" value="'+lit(css)+'"></array><array name="comp_chaves" value="'+lit(ch)+'"></array><array name="comp_mapa" value="'+lit(mp)+'"></array><var name="comp_nchaves" value="'+ch.length+'"></var>';
 }
 if(c.indexOf("cores_")>=0){
  var C=lerRegisto("cores.txt",4),cn=[],hx=[],so=[],cc=[],cm=[];
  C.forEach(function(p,i){cn.push(p[0]);hx.push(p[1]);so.push(p[2]);chavesDe(p,3).forEach(function(k){cc.push(k);cm.push(i)})});
  v+='<array name="cores_nome" value="'+lit(cn)+'"></array><array name="cores_hex" value="'+lit(hx)+'"></array><array name="cores_sobre" value="'+lit(so)+'"></array><array name="cores_chaves" value="'+lit(cc)+'"></array><array name="cores_mapa" value="'+lit(cm)+'"></array><var name="cores_nchaves" value="'+cc.length+'"></var>';
 }
 if(c.indexOf("grafico_")>=0){
  var gq=String(typeof ultimaPergunta==="string"?ultimaPergunta:""),gr=graficoFuncao(gq);
  if(gr&&!gr.e)v+='<var name="temgrafico" value="true"></var><var name="grafico_erro" value="\'\'"></var><var name="grafico_titulo" value="\''+gr.titulo+'\'"></var><array name="grafico_svg" value="'+lit([gr.svg])+'"></array><array name="grafico_info" value="'+lit(gr.info)+'"></array>';
  else if(gr)v+='<var name="temgrafico" value="true"></var><var name="grafico_erro" value="\''+gr.e+'\'"></var><var name="grafico_titulo" value="\'\'"></var><array name="grafico_svg" value="[]"></array><array name="grafico_info" value="[]"></array>';
  else v+='<var name="temgrafico" value="false"></var>';
 }
 return v;
};
function medidores(q,t){
 /* "um" e "uma" sao quase sempre artigos ("cria um botao"), por isso nao contam como numeros aqui */
 var nums=(String(q).match(/-?\d+(?:[.,]\d+)?|\b(?:zero|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez)\b/gi)||[]);
 return{numeros:nums.length,pecas:/\b(grafico|graficos|pontas|seno|funcao)\b/.test(t)||/\by\s*=/.test(t)?0:quantidadesPecas(t),componentes:componentesDaPergunta(t)};
}
function cumpre(requer,m){
 if(!requer||requer==="-")return true;
 return requer.split(/[,&]/).every(function(c){
  var x=/^\s*(\w+)\s*(>=|<=|==|>|<)\s*(\d+)\s*$/.exec(c);if(!x)return true;
  var v=m[x[1]]||0,n=+x[3];
  return x[2]===">="?v>=n:x[2]==="<="?v<=n:x[2]==="=="?v===n:x[2]===">"?v>n:v<n;
 });
}
/* palavras que nao sao de contas: "preciso de 2 ou 3 frases mais curtas" nao e uma soma */
var _palavrasConta={calcula:1,calcule:1,calcular:1,quanto:1,e:1,a:1,o:1,de:1,da:1,do:1,por:1,com:1,mais:1,menos:1,vezes:1,dividido:1,dividir:1,divide:1,soma:1,somar:1,multiplica:1,multiplicar:1,subtrai:1,subtrair:1,resultado:1,qual:1,que:1,da_:1,favor:1,x:1,ao:1,quadrado:1,cubo:1,elevado:1,raiz:1,numeros:1,numero:1,total:1,valor:1,entre:1,e_:1};
function estranhasNaConta(t){
 var nomes={};arq("numeros.txt").split(/\r?\n/).forEach(function(l){if(!l.trim()||l.trim().charAt(0)==="#")return;var p=l.split("|");if(p.length>1)p[1].split(",").forEach(function(w){nomes[norm(w)]=1})});
 return t.split(/[^a-z0-9]+/).filter(function(w){return w&&!/^\d/.test(w)&&!_palavrasConta[w]&&!nomes[w]}).length;
}
function ativa(c,t,m){
 if(!c.verbos.some(function(v){return tem(t,v)}))return false;
 if(c.nome==="calcular"&&estranhasNaConta(t)>=2)return false;
 if(!c.objetos.length)return true;
 return c.objetos.some(function(o){return o==="numeros"?m.numeros>=1:o==="pecas"?m.pecas>=1:o==="componentes"?m.componentes>=1:tem(t,o)});
}

/* entrada N de um ficheiro no formato N-{ ... } (chavetas equilibradas) */
function entrada(ficheiro,n){
 var s=arq(ficheiro),re=new RegExp("(^|\\n)\\s*"+n+"\\s*-\\s*\\{","g"),m=re.exec(s);
 if(!m)return null;
 var i=re.lastIndex,d=1,j=i;
 while(j<s.length&&d>0){var c=s.charAt(j);if(c==="{")d++;else if(c==="}")d--;j++}
 if(d!==0)return null;
 var dentro=s.slice(i,j-1).trim();
 /* forma "N-{xlang}" seguida do programa ate a proxima entrada */
 if(dentro.toLowerCase()==="xlang"){
  var resto=s.slice(j),f=/\n\s*\d+\s*-/.exec(resto),corpo=(f?resto.slice(0,f.index):resto).trim();
  return/^<program/i.test(corpo)?corpo:"<program>"+corpo+"</program>";
 }
 return dentro;
}

/* true se a capacidade que vai responder esta marcada com entrega=sim (o chat pergunta antes como receber o resultado) */
function pedeEntrega(q){
 var caps=lerCapacidades();if(!caps.length)return false;
 var t=norm(q),m=medidores(q,t),ativos=caps.filter(function(c){return ativa(c,t,m)});
 if(ativos.length>1){var cumprem=ativos.filter(function(x){return cumpre(x.requer,m)});if(cumprem.length===1)ativos=cumprem}
 return ativos.length===1&&!!ativos[0].entrega&&cumpre(ativos[0].requer,m);
}

/* Conversa: identifica intenções combinadas e constrói uma resposta única.
   Os ficheiros de respostas completas deixam de controlar saudações e conversa básica. */
function dist(a,b){
 var m=[],i,j;for(i=0;i<=a.length;i++){m[i]=[i]}for(j=1;j<=b.length;j++)m[0][j]=j;
 for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1));
 return m[a.length][b.length];
}
/* tolera um erro de escrita em palavras longas (ex.: "obrigdo") */
function aproximada(t,palavras){
 return t.split(" ").some(function(w){return w.length>=5&&palavras.some(function(p){return Math.abs(w.length-p.length)<=1&&dist(w,p)<=1})});
}
function nomeGuardado(){try{return localStorage.getItem("lume_nome")||""}catch(e){return""}}
function guardarNome(n){try{localStorage.setItem("lume_nome",n)}catch(e){}}
var _aguardaEstado=0,_aguardaNome=0;
function lerN(){try{return parseInt(localStorage.getItem("lume_nome_n")||"0",10)||0}catch(e){return 0}}
function gravarN(v){try{localStorage.setItem("lume_nome_n",String(v))}catch(e){}}
/* "esquece o meu nome" (a resposta a "qual e o teu nome?" e tratada em dialogo.js, que reescreve para "o meu nome e X") */
function respostaNome(q){
 var t0=norm(q).replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
 if(/^(esquece|apaga|remove) (o )?(meu|teu) nome$/.test(t0)||/^esquece (o )?meu nome$/.test(t0)){try{localStorage.removeItem("lume_nome")}catch(e){}return "Pronto, já esqueci o teu nome."}
 return "";
}
/* serve de filtro ao dialogo.js: rejeita respostas que nao parecem um nome */
window.LumeNomeValido=function(x){
 var ws=norm(String(x||"")).replace(/[^a-z ]+/g,"").trim().split(/\s+/).filter(Boolean);
 if(!ws.length||ws.length>3)return false;
 var COM=/^(estou|estudo|estudar|nada|nao|por|sim|ok|repete|decide|tudo|bem|mal|agora|depois|obrigado|obrigada|vamos|quero|preciso|talvez|ajuda|ajudar|trabalho|folga|escola|casa|tenho|vou|faz|fazer|cria|calcula|desenha|explica|diz|mostra|olha|espera|calma|claro|certo|exato|exacto|pronto|entao|ainda|sempre|nunca|hoje|amanha|ontem|isso|isto|aquilo|ele|ela|voce|tu|eu|nos|eles|elas|boa|bom|bora|fixe|top|show|oi|ola|boas|ei|hey|ninguem|anonimo|porque|descansando|relaxado|to|ta)$/;
 var NOMES=/^(abel|abner|adilson|adriel|agostina|agostinho|aguiar|ailton|alexander|amilcar|amir|ana|andre|antonio|augusta|augusto|bruno|carlos|cesar|daniel|denilson|diogo|domingas|domingos|edgar|edmundo|edson|edvaldo|elder|elmer|emanuel|ester|esther|ezequiel|fabiana|fabio|felipe|fernando|filipe|flavia|flavio|francisco|gabriel|gaspar|gil|gilson|gina|gisela|graca|heber|helder|helena|henrique|herminio|hugo|ines|irene|iris|isabel|ismael|israel|ivo|ivone|jacinto|jacob|jailson|jaime|jair|jessica|joao|joaquim|joaquina|joel|jonatas|jorge|jorgina|jose|julia|juliana|julio|kiala|larissa|laura|leonardo|leonor|leticia|lidia|liliana|lina|lourenco|lucas|lucia|luciana|luis|luisa|luiz|luzia|madalena|mafalda|manoel|manuel|marco|marcos|margarida|maria|mario|marta|martinho|mateus|matheus|mauro|melissa|michael|miguel|milton|miriam|mirian|moises|mpinda|nadia|nair|natalia|natanael|nathanael|nelson|neuza|nilton|nivaldo|noel|noemia|nuno|nzinga|odete|olga|oliver|omar|oscar|patricia|paula|paulo|pedrinho|pedro|peter|pilar|priscila|rachel|rafael|raquel|raul|regina|renata|renato|ricardo|rita|roberto|rodrigo|rogerio|rosa|rosana|rosario|ruben|rui|ruth|sabrina|salvador|samir|samuel|sandra|sara|sarah|sebastiao|sergio|silvia|simao|sofia|sonia|stela|suzana|tania|teresa|thiago|tiago|tomas|tome|valentina|vanda|vasco|vera|veronica|victor|vitor|vitoria|viviane|walter|wilson|yara|zacarias|zeferino|zelia|zenaida|zoe)$/;
 if(ws.length===1&&NOMES.test(ws[0]))return true;
 return ws.every(function(w){
  if(NOMES.test(w))return true;
  if(w.length===2)return w==="de"||w==="da"||w==="do";
  return w.length>=3&&!COM.test(w)&&!/(ar|er|ir|ur|ando|endo|indo|mente|cao|oes|ado|ido)$/.test(w);
 });
};
/* O que a pessoa diz sobre si: "bem", "mal", "neutro" ou "" (t ja normalizado). */
function estadoDito(t){
 if(/\b(nao estou (muito |tao )?bem|nao me sinto bem|estou (um pouco |muito |bastante )?(mal|triste|cansado|cansada|doente|ansioso|ansiosa|nervoso|nervosa|preocupado|preocupada|desanimado|desanimada|aborrecido|aborrecida|stressado|stressada)|estou com (sono|dor|febre)|correr mal)\b/.test(t))return "mal";
 if(/\b(estou|ando|vou|fico|me sinto|sinto me)\s+((muito|tao|bastante|mesmo|tambem|la)\s+)*(bem|otimo|otima|excelente|feliz|contente|tranquilo|tranquila|fixe|bom|boa|satisfeito|satisfeita|animado|animada)\b/.test(t))return "bem";
 if(/\b(eu )?tambem\b.*\b(bem|otimo|otima|fixe)\b/.test(t)||/\bcorrer (muito )?bem\b/.test(t)||/\btudo (bem|bom|tranquilo|certo|otimo|normal) comigo\b/.test(t))return "bem";
 if(/\b(mais ou menos|assim assim|estou ocupado|estou ocupada)\b/.test(t))return "neutro";
 return "";
}
function detectarConversa(q){
 var t=norm(q);
 /* conversa so em mensagens curtas e que nao pedem nenhuma capacidade (cria, calcula, desenha...) */
 if(t.split(" ").length>10)return null;
 var med=medidores(q,t);
 if(lerCapacidades().some(function(c){return ativa(c,t,med)}))return null;
 var curta=t.replace(/[?!.,;:]+/g," ").replace(/\s+/g," ").trim();
 /* a saudacao esta no inicio da mensagem: "hoje foi um bom dia" nao e um cumprimento */
 var saudacao=/\b(oi|ola|bom dia|boa tarde|boa noite|e ai|ei|hey|hello|wey|boas|opa|eia)\b/.test(curta.split(" ").slice(0,3).join(" "));
 var perguntaEstado=/\b(como estas|como vai|como vais|tudo bem|tudo bom|tudo tranquilo|esta tudo bem)\b/.test(t)&&!/\btudo bem com /.test(t)&&(/[?]/.test(q)||/\b(como estas|como vai|como vais)\b/.test(t)||/\b(ola|oi|bom dia|boa tarde|boa noite|hey|hello)\b/.test(t));
 /* resposta a "como estas?": a pessoa diz como esta (e pode devolver a pergunta). Nao se volta a perguntar. */
 var pedeEstado=/\b(como estas|como vai|como vais)\b/.test(t);
 var devolve=/\b(e tu|e voce|e vc|e contigo|e consigo|e por ai|e desse lado|e do teu lado)\b/.test(t);
 var respEstado=estadoDito(t);
 if(!respEstado&&Date.now()-_aguardaEstado<120000){
  var bare=/^(eu )?(tambem|bem|muito bem|otimo|otima|fixe|tudo bem|tudo bom|tudo tranquilo|tudo certo|tudo|de boa|na paz|normal|mais ou menos|assim assim)( obrigad[oa])?( e tu| e voce)?$/.exec(curta);
  if(bare)respEstado=/normal|mais ou menos|assim assim/.test(bare[2])?"neutro":"bem";
 }
 if(respEstado&&!pedeEstado)perguntaEstado=false;else respEstado="";
 var agradecimento=/\b(obrigado|obrigada|agradecido|agradecida|agradeco|valeu|thanks)\b/.test(t)||aproximada(t,["obrigado","obrigada","agradeco"]);
 var despedida=/\b(adeus|ate logo|ate ja|ate amanha|xau|tchau|falou|vou embora)\b/.test(t)||aproximada(t,["adeus","tchau"]);
 var ajuda=/\b(o que sabes fazer|que sabes fazer|tu fazes o que|suas capacidades|teus recursos)\b/.test(t)||/^(ajuda|ajudas|preciso de ajuda|podes ajudar|podes ajudar me|podes me ajudar)$/.test(curta.replace(/-/g," "));
 var hora=/\b(que horas (sao|e)|horas sao|que hora e)\b/.test(t);
 var data=/\b(que dia e hoje|qual e a data|data de hoje|em que dia estamos|que dia da semana)\b/.test(t);
 var mn=/(?:o\s+)?meu\s+nome\s+(?:e|é)\s+([A-Za-zÀ-ÿ]{2,20})|chamo[\s-]+me\s+([A-Za-zÀ-ÿ]{2,20})|me\s+chamo\s+([A-Za-zÀ-ÿ]{2,20})/i.exec(q);
 var nome=mn?(mn[1]||mn[2]||mn[3]):"";
 if(nome)nome=nome.charAt(0).toUpperCase()+nome.slice(1);
 var perguntaNome=/\b(qual e o meu nome|como me chamo|sabes o meu nome|sabes quem eu sou)\b/.test(t);
 if(saudacao||perguntaEstado||respEstado||agradecimento||despedida||ajuda||hora||data||nome||perguntaNome)
  return {saudacao:saudacao,estado:perguntaEstado,respEstado:respEstado,devolve:devolve,agradecimento:agradecimento,despedida:despedida,ajuda:ajuda,hora:hora,data:data,nome:nome,perguntaNome:perguntaNome};
 return null;
}
/* frases por tipo em conversa.txt (formato: tipo | texto); se o ficheiro faltar usa o padrao */
function L(tipo,padrao){
 var r=[];
 arq("conversa.txt").split(/\r?\n/).forEach(function(l){
  if(!l.trim()||l.trim().charAt(0)==="#")return;
  var i=l.indexOf("|");if(i<1)return;
  if(l.slice(0,i).trim()===tipo&&l.slice(i+1).trim())r.push(l.slice(i+1).trim());
 });
 return r.length?r:padrao;
}
function gerarConversa(q){
 var rn=respostaNome(q);if(rn)return rn;
 var c=detectarConversa(q);if(!c)return "";
 var nomeSalvo=nomeGuardado();
 function cumprimentoHorario(){
  var hora=new Date().getHours();
  if(hora>=5&&hora<12)return "Bom dia";
  if(hora>=12&&hora<18)return "Boa tarde";
  return "Boa noite";
 }
 function maiuscula(x){return x.charAt(0).toUpperCase()+x.slice(1)}
 var partes=[];
 if(c.nome){
  guardarNome(c.nome);
  return "Prazer, "+c.nome+". Vou lembrar-me do teu nome neste dispositivo.";
 }
 if(c.perguntaNome)return nomeSalvo?"Chamas-te "+nomeSalvo+".":"Ainda não me disseste o teu nome. Escreve, por exemplo: o meu nome é Ana.";
 /* a pessoa respondeu a "como estas?": reage e segue em frente, sem voltar a perguntar */
 if(c.respEstado&&!c.despedida&&!c.ajuda&&!c.hora&&!c.data){
  _aguardaEstado=0;
  var rx=c.respEstado==="mal"?escolher(L("reage_mal",["Lamento ouvir isso"]),"rmal"):c.respEstado==="neutro"?escolher(L("reage_neutro",["Percebo"]),"rneu"):escolher(L("reage_bem",["Ainda bem","Que bom saber","Fico contente por saber"]),"rbem");
  var ini=c.saudacao?cumprimentoHorario()+(nomeSalvo?", "+nomeSalvo:"")+"! ":"";
  var dv=c.devolve?escolher(L("devolucao_resposta",["Eu também estou bem, obrigado"]),"drsp"):"";
  var segue=escolher(L("segue",["Em que posso ajudar?"]),"segue");
  var frase=[rx,dv].filter(Boolean).map(function(x){return x.replace(/[.!?]*$/,".")}).join(" ");
  return (ini+frase+" "+segue).replace(/\s+/g," ").trim();
 }
 if(c.hora||c.data){
  var agora=new Date();
  if(c.hora)partes.push("São "+agora.toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"})+".");
  if(c.data)partes.push("Hoje é "+agora.toLocaleDateString("pt-PT",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+".");
  return partes.join(" ");
 }
 if(c.despedida){
  var fim=escolher(L("despedida",["Até logo","Até à próxima","Fica bem"]),"despedida");
  return c.agradecimento?escolher(L("agradece",["Ainda bem que pude ajudar"]),"agradece")+". "+fim+".":fim+". Quando quiseres, continuamos.";
 }
 if(c.ajuda){
  var nomes=[];
  lerCapacidades().forEach(function(x){nomes.push(x.nome==="codigo"?"código":x.nome==="desenhar"?"desenhos":x.nome==="calcular"?"cálculos":x.nome==="loja"?"lojas e páginas":x.nome)});
  nomes=nomes.filter(Boolean);
  var ult=nomes.pop();
  return escolher(L("abertura_ajuda",["Posso ajudar-te com"]),"abertura")+" "+(nomes.length?nomes.join(", ")+" e ":"")+ult+". "+escolher(L("fecho_ajuda",["Podes escrever o que precisas com naturalidade."]),"fecho");
 }
 if(c.agradecimento&&!c.saudacao&&!c.estado)return escolher(L("agradece",["Ainda bem que pude ajudar"]),"agradece")+". Se precisares de mais alguma coisa, é só dizer.";
 if(c.saudacao)partes.push(cumprimentoHorario()+(nomeSalvo?", "+nomeSalvo:"")+"!");
 if(c.estado){
  partes.push(escolher(L("estado",["Estou bem"]),"estado").replace(/[.!?]?$/, "."));
  partes.push(maiuscula(escolher(L("obrigado_pergunta",["obrigado por perguntares"]),"obrig"))+".");
  partes.push(escolher(L("devolucao",["E tu, como estás?"]),"devol"));
  _aguardaEstado=Date.now();
 }else if(c.saudacao){
  var pa=escolher(L("pergunta_aberta",["Em que posso ajudar?"]),"aberta");
  if(!nomeSalvo&&lerN()<3&&norm(q).split(" ").length<=3){gravarN(lerN()+1);_aguardaNome=Date.now();try{window.lumePedirNome=true}catch(e){}partes.push("Por favor, qual é o teu nome?")}
  else{partes.push(pa);if(/est[aá]s|tudo bem|contigo/i.test(pa))_aguardaEstado=Date.now()}
 }else if(c.agradecimento){
  partes.push(escolher(L("agradece",["Ainda bem que pude ajudar"]),"agradece")+".");
 }
 return partes.join(" ").replace(/\s+/g," ").trim();
}
/* Motor de frases: combina o léxico de frases livres sem depender de respostas completas. */
function linhas(f){
 return arq(f).split(/\r?\n/).map(function(x){return x.trim()}).filter(function(x){return x&&!/^#/.test(x)});
}
var _ultimo={};
/* escolhe ao acaso, sem repetir a escolha anterior da mesma chave */
function escolher(a,k){
 if(!a.length)return "";
 var i=Math.floor(Math.random()*a.length);
 if(k&&a.length>1&&_ultimo[k]===i)i=(i+1+Math.floor(Math.random()*(a.length-1)))%a.length;
 if(k)_ultimo[k]=i;
 return a[i];
}
function gerarFrases(q){
 var conversa=gerarConversa(q);if(conversa)return conversa;
 var sujeitos=linhas("frases_sujeitos.txt"),verbos=linhas("frases_verbos.txt"),
     complementos=linhas("frases_complementos.txt"),circ=linhas("frases_circunstancias.txt"),
     estruturas=linhas("estruturas_frases.txt");
 if(!sujeitos.length||!verbos.length||!complementos.length||!estruturas.length)return "Ainda estou a organizar as minhas frases.";
 var n=1,match=norm(q).match(/\b([1-5])\b/);if(match)n=Number(match[1]);
 if(/\b(duas|dois)\b/.test(norm(q)))n=2;
 if(/\b(tres|três)\b/.test(norm(q)))n=3;
 if(/\b(quatro)\b/.test(norm(q)))n=4;
 if(/\b(cinco)\b/.test(norm(q)))n=5;
 var saidas=[],usadas={},tent=0;
 for(var i=0;i<n;i++){
  var s=escolher(sujeitos).split("|"),v=escolher(verbos).split("|");
  var plural=Math.random()<0.35, sujeito=(plural?s[1]:s[0])||s[0],verbo=(plural?v[1]:v[0])||v[0];
  var modelo=escolher(estruturas),comp=escolher(complementos),circunstancia=escolher(circ);
  var frase=modelo.replace(/\{sujeito\}/g,sujeito).replace(/\{verbo\}/g,verbo)
    .replace(/\{complemento\}/g,comp).replace(/\{circunstancia\}/g,circunstancia)
    .replace(/\s+/g," ").replace(/\s+([,.;:!?])/g,"$1").replace(/, ([A-ZÀ-Ú])(?=[a-zà-ú]|\s)/g,function(m,a){return", "+a.toLowerCase()}).trim();
  frase=frase.charAt(0).toUpperCase()+frase.slice(1);
  if(usadas[frase]){if(tent++<30)i--;continue;}usadas[frase]=true;saidas.push(frase);
 }
 return saidas.join("\n");
}
/* devolve true se tratou a pergunta (executou ou avisou); false para o bot decidir */
/* fala corrente: "tô cansado", "tá bom", "vc", "tbm", "obg" -> forma padrao, para o resto do Lume perceber */
function coloquial(q){
 var B="(?<![\\p{L}\\d])",E="(?![\\p{L}\\d])";
 function R(p,r,f){return function(x){return x.replace(new RegExp(p,f||"giu"),r)}}
 var passos=[
  R(B+"(tô|tou)"+E+"(?=\\s+\\p{L})","estou"),R(B+"to"+E+"(?=\\s+(bem|mal|cansad|com|a\\s|muito|feliz|triste|otim|ok|fixe|doente|aqui|de\\s|\\p{L}+(ndo|ado|ada|ido|ida)\\b))","estou"),
  R(B+"tá"+E,"está"),R(B+"pra"+E,"para"),R(B+"vc"+E,"você"),R(B+"(tbm|tb)"+E,"também"),
  R(B+"(obg|obgd|brigado|brigada)"+E,"obrigado"),R(B+"pq"+E,"porque"),
  R(B+"o+i+"+E,"oi"),R(B+"bom\\s+dia+"+E,"bom dia"),R(B+"boa\\s+tarde+"+E,"boa tarde"),R(B+"boa\\s+noite+"+E,"boa noite"),
  /* gerundio brasileiro -> "a" + infinitivo: "estou descansando" -> "estou a descansar" */
  function(x){return x.replace(new RegExp(B+"(estou|estás|está|estamos|estão|estava|estavas|estávamos|estavam|ando|andas|anda)\\s+(\\p{L}+?)(ando|endo|indo)"+E,"giu"),function(m,a,b,c){return a+" a "+b+({ando:"ar",endo:"er",indo:"ir"}[c.toLowerCase()])})}
 ];
 return passos.reduce(function(x,f){return f(x)},String(q));
}
var NOMES_CAP={codigo:"código",desenhar:"desenhos",calcular:"cálculos",loja:"lojas e páginas",frases:"frases"};
function raciocinio(t,ms){try{window.lumeAtualizarEtapa&&window.lumeAtualizarEtapa(t,ms)}catch(e){}}
function descreverConversa(c){
 var p=[];
 if(c.nome)p.push("o teu nome ("+c.nome+")");
 if(c.perguntaNome)p.push("uma pergunta sobre o teu nome");
 if(c.saudacao)p.push("um cumprimento");
 if(c.estado)p.push("uma pergunta sobre como estou");
 if(c.respEstado)p.push("a tua resposta sobre como estás");
 if(c.devolve)p.push("a pergunta devolvida a mim");
 if(c.agradecimento)p.push("um agradecimento");
 if(c.despedida)p.push("uma despedida");
 if(c.ajuda)p.push("um pedido para saber o que faço");
 if(c.hora)p.push("uma pergunta sobre as horas");
 if(c.data)p.push("uma pergunta sobre a data");
 if(!p.length)return "Reconheci uma conversa simples, sem pedido para nenhuma capacidade.";
 var u=p.pop();
 return "Li a mensagem e reconheci "+(p.length?p.join(", ")+" e ":"")+u+"; respondi como numa conversa, sem usar nenhuma capacidade.";
}
function descreverCapacidade(c,t,m,n){
 var ev=c.verbos.filter(function(v){return tem(t,v)});
 var eo=(c.objetos||[]).filter(function(o){return o==="numeros"?m.numeros>=1:o==="pecas"?m.pecas>=1:o==="componentes"?m.componentes>=1:tem(t,o)}).map(function(o){return o==="numeros"?m.numeros+(m.numeros===1?" número":" números"):o==="pecas"?m.pecas+(m.pecas===1?" peça":" peças"):o==="componentes"?m.componentes+(m.componentes===1?" componente":" componentes"):"«"+o+"»"});
 return "Das "+n+" capacidades que tenho, só «"+(NOMES_CAP[c.nome]||c.nome)+"» corresponde: encontrei o verbo «"+(ev[0]||"")+"»"+(eo.length?" e "+eo.join(", "):"")+".";
}
/* ===== Tutor de equacoes do 2.o grau =====
   Conduz a resolucao passo a passo, como numa aula: oferece-se para resolver em conjunto, pede os coeficientes,
   a formula do discriminante e as raizes, corrige cada resposta e so avanca quando a pessoa acerta,
   desiste ("nao sei") ou pede a solucao. Estado em memoria; "resolve tu" ou "sair" terminam. */
var _tutor=null;
window.lumeTutorAtivo=function(){return !!(_tutor&&Date.now()-_tutor.t<1800000)};
function tF(n){n=Math.round(n*1e6)/1e6;if(n===0)n=0;return String(n).replace(".",",").replace("-","−")}
function tW(n){return n<0?"("+tF(n)+")":tF(n)}
function tNum(s){
 s=String(s||"").replace(/[−–]/g,"-").replace(/\s+/g,"");
 var m=/^(-?\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)$/.exec(s);
 if(m){var d=parseFloat(m[2].replace(",","."));return d?parseFloat(m[1].replace(",","."))/d:null}
 m=/^-?\d+(?:[.,]\d+)?$/.exec(s);return m?parseFloat(s.replace(",",".")):null;
}
function tTermos(a,b,c,X){
 var out="";
 [[a,X+"²"],[b,X],[c,""]].forEach(function(t){
  var k=t[0];if(k===0)return;
  var mag=Math.abs(k),body=t[1]===""?tF(mag):(mag===1?"":tF(mag))+t[1];
  out+=out===""?(k<0?"−":"")+body:" "+(k<0?"−":"+")+" "+body;
 });
 return out||"0";
}
var _tElogio=["Exatamente!","Isso mesmo!","Muito bem!","Certo!","Boa!"],_tI=0;
function tElogio(){return _tElogio[_tI++%_tElogio.length]}
function tNorm(t){return norm(t).replace(/[^a-z0-9=,.\-+*\/² ]/g," ").replace(/\s+/g," ").trim()}
function tNumeros(t){var r=[],re=/-?\d+(?:[.,]\d+)?(?:\/\d+)?/g,m,s=String(t||"").replace(/[−–]/g,"-");while((m=re.exec(s)))r.push(tNum(m[0]));return r}
function lF(n){n=Math.round(n*1e6)/1e6;if(n===0)n=0;return String(n).replace(".","{,}")}
function lW(n){return n<0?"("+lF(n)+")":lF(n)}
function lTermos(a,b,c,X){
 var out="";
 [[a,X+"^2"],[b,X],[c,""]].forEach(function(t){
  var k=t[0];if(k===0)return;
  var mag=Math.abs(k),body=t[1]===""?lF(mag):(mag===1?"":lF(mag))+t[1];
  out+=out===""?(k<0?"-":"")+body:" "+(k<0?"-":"+")+" "+body;
 });
 return out||"0";
}
function tPasso(T,etapa){
 var e=T.q,X=e.X,a=e.a,b=e.b,c=e.c,s=lF(Math.sqrt(T.D));
 if(etapa==="coef")return "**Primeiro passo: identificar os coeficientes.**\n\nUma equação do 2.º grau escreve-se $a"+X+"^2 + b"+X+" + c = 0$: o **a** acompanha $"+X+"^2$, o **b** acompanha $"+X+"$ e o **c** é o termo sem $"+X+"$.\n\nA tua equação é:\n\n$$"+lTermos(a,b,c,X)+" = 0$$\n\nQuem são o **a**, o **b** e o **c**? Escreve assim, por exemplo: a = 3, b = −4, c = 7 (cuidado com os sinais).";
 if(etapa==="deltaf")return "**Segundo passo: o discriminante $\\Delta$ (delta).**\n\nO $\\Delta$ diz-nos quantas raízes a equação tem. Lembras-te da fórmula? Escreve-a (ou diz «não sei» e eu mostro).";
 if(etapa==="bh"){
  if(T.D===0)return "**Último passo: a fórmula de Bhaskara.**\n\nComo $\\Delta = 0$, usa-se:\n\n$$"+X+" = \\frac{-b}{2a}$$\n\nSubstituindo:\n\n$$"+X+" = \\frac{-"+lW(b)+"}{2 \\times "+lW(a)+"}$$\n\nQual é o valor de $"+X+"$?";
  return "**Último passo: a fórmula de Bhaskara.**\n\nComo $\\Delta > 0$, há duas raízes:\n\n$$"+X+" = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$$\n\nAqui $\\sqrt{\\Delta} = "+s+"$.\n\nComeça pelo sinal +:\n\n$$"+X+"_1 = \\frac{-"+lW(b)+" + "+s+"}{2 \\times "+lW(a)+"}$$\n\nQual é o valor de $"+X+"_1$?";
 }
 return "";
}
function tSolucaoCorpo(e){
 var X=e.X,a=e.a,b=e.b,c=e.c,D=b*b-4*a*c;if(Math.abs(D)<1e-9)D=0;
 window._lumeExpl="**Explicação passo a passo**\n\n1. **Coeficientes.** Numa equação $ax^2 + bx + c = 0$, o **a** acompanha $"+X+"^2$, o **b** acompanha $"+X+"$ e o **c** é o termo sem $"+X+"$. Aqui $a = "+lF(a)+"$, $b = "+lF(b)+"$ e $c = "+lF(c)+"$.\n2. **Discriminante.** $\\Delta = b^2 - 4ac = "+lF(D)+"$. O sinal de $\\Delta$ diz quantas raízes reais há: positivo, duas; zero, uma (dupla); negativo, nenhuma.\n3. **Fórmula resolvente.** "+(D<0?"Como $\\Delta$ é negativo, não existe $\\sqrt{\\Delta}$ real, por isso não há solução real.":"Aplica-se $"+X+" = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$ com $\\sqrt{\\Delta} = "+lF(Math.sqrt(D))+"$"+(D===0?", que dá uma só raiz.":": o sinal $+$ dá $"+X+"_1$ e o sinal $-$ dá $"+X+"_2$."));
 var bl=function(L){return "$$\\begin{aligned}"+L.map(function(x){return "&"+x}).join("\\\\")+"\\end{aligned}$$"};
 var L=[lTermos(a,b,c,X)+" = 0","a = "+lF(a)+",\\ b = "+lF(b)+",\\ c = "+lF(c),"\\Delta = b^2 - 4ac","\\Delta = "+lW(b)+"^2 - 4 \\times "+lW(a)+" \\times "+lW(c),"\\Delta = "+lF(b*b)+" - "+lW(4*a*c),"\\Delta = "+lF(D)];
 var o="**Equação do 2.º grau:** $"+lTermos(a,b,c,X)+" = 0$\n\n";
 if(D<0)return o+bl(L.slice(1).concat(["\\Delta \\lt 0"]))+"\n\n**Resultado:** sem solução real (o $\\Delta$ é negativo)";
 if(D===0){var x=-b/(2*a);return o+bl(L.slice(1).concat([X+" = \\frac{-b}{2a}",X+" = \\frac{-"+lW(b)+"}{2 \\times "+lW(a)+"}",X+" = "+lF(x)]))+"\n\n**Resultado:** $"+X+" = "+lF(x)+"$ (raiz dupla)"}
 var s=Math.sqrt(D),x1=(-b+s)/(2*a),x2=(-b-s)/(2*a);
 return o+bl(L.slice(1).concat([X+" = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}",X+" = \\frac{-"+lW(b)+" \\pm "+lF(s)+"}{2 \\times "+lW(a)+"}",X+"_1 = \\frac{-"+lW(b)+" + "+lF(s)+"}{2 \\times "+lW(a)+"} = "+lF(x1),X+"_2 = \\frac{-"+lW(b)+" - "+lF(s)+"}{2 \\times "+lW(a)+"} = "+lF(x2)]))+"\n\n**Resultado:** $"+X+"_1 = "+lF(x1)+"$ e $"+X+"_2 = "+lF(x2)+"$"
}
function tFim(msg){_tutor=null;return {texto:msg,fim:true,rac:"Terminei a resolução guiada."}}
function tSubst(a,b,c,r){
 var it=[[a,(Math.abs(a)===1?"":lF(Math.abs(a))+" \\times ")+lW(r)+"^2",a*r*r],[b,(Math.abs(b)===1?"":lF(Math.abs(b))+" \\times ")+lW(r),b*r],[c,lF(Math.abs(c)),c]].filter(function(t){return t[0]!==0});
 var l1="",l2="",tot=a*r*r+b*r+c,mag=Math.abs(a*r*r)+Math.abs(b*r)+Math.abs(c)+1;
 it.forEach(function(t,i){
  l1+=i===0?(t[0]<0?"-":"")+t[1]:" "+(t[0]<0?"-":"+")+" "+t[1];
  l2+=i===0?(t[2]<0?"-":"")+lF(Math.abs(t[2])):" "+(t[2]<0?"-":"+")+" "+lF(Math.abs(t[2]));
 });
 var ok=Math.abs(tot)<=1e-6*mag;
 return {tex:l1+" = "+l2+" = "+(ok?"0":lF(tot)),ok:ok};
}
function plano(s){
 var SPu="⁰¹²³⁴⁵⁶⁷⁸⁹",SBu="₀₁₂₃₄₅₆₇₈₉";
 s=String(s).replace(/\*\*/g,"").replace(/\$/g,"");
 for(var k=0;k<3;k++)s=s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,"($1)/($2)");
 s=s.replace(/\\times/g,"×").replace(/\\checkmark/g,"✓").replace(/\\pm/g,"±").replace(/\\Delta/g,"Δ").replace(/\\sqrt\{([^{}]*)\}/g,"√($1)").replace(/\\text\{([^{}]*)\}/g,"$1").replace(/\\[;,!]/g," ").replace(/\\[a-zA-Z]+/g,"");
 s=s.replace(/\^\{?(\d)\}?/g,function(_,n){return SPu.charAt(+n)}).replace(/_\{?(\d)\}?/g,function(_,n){return SBu.charAt(+n)}).replace(/[{}]/g,"").replace(/\s+/g," ").trim();
 return s}
function paraPainel(t){
 var log=[];String(t.depois||"").split(/\n\n+/).forEach(function(p){p=String(p).replace(/\*\*/g,"").replace(/\$\$/g,"$").replace(/\s+/g," ").trim();if(p&&p!=="Sobre os testes")log.push(p)});
 var et=(t.etapas||[]).slice(),fim=et.pop(),conc=et.pop();
 t.etapas=[et[0]].concat(log).concat([conc,fim]);
 return t}
function corpoComTestes(t,corpo){return (t.ok?"":"**Atenção:** os testes de verificação não bateram. Confirma esta resposta antes de a usar.\n\n")+corpo}
function tTestes(e){
 var X=e.X,a=e.a,b=e.b,c=e.c,D=b*b-4*a*c;if(Math.abs(D)<1e-9)D=0;
 if(D<0)return null;
 var s=Math.sqrt(D),r1=(-b+s)/(2*a),r2=(-b-s)/(2*a),ok=true;
 var marca=function(v){return v?" \\;\\checkmark":" \\;\\text{falhou}"};
 var t1="**Teste 1: substituir na equação**\n\n";
 (D===0?[[r1,X]]:[[r1,X+"_1"],[r2,X+"_2"]]).forEach(function(p){
  var sb=tSubst(a,b,c,p[0]);if(!sb.ok)ok=false;
  t1+="Para $"+p[1]+" = "+lF(p[0])+"$:\n\n$$"+sb.tex+marca(sb.ok)+"$$\n\n";
 });
 var S=-b/a,P=c/a,tol=1e-6*(Math.abs(S)+Math.abs(P)+1);
 var okS=Math.abs(r1+r2-S)<=tol,okP=Math.abs(r1*r2-P)<=tol;
 if(!okS||!okP)ok=false;
 var t2="**Teste 2: soma e produto das raízes**\n\nA soma das raízes tem de ser $-\\frac{b}{a} = -\\frac{"+lW(b)+"}{"+lW(a)+"} = "+lF(S)+"$, e $"+X+"_1 + "+X+"_2 = "+lF(r1)+" + "+lW(r2)+" = "+lF(r1+r2)+"$ $"+marca(okS).replace(" \\;","")+"$.\n\nO produto tem de ser $\\frac{c}{a} = \\frac{"+lF(c)+"}{"+lF(a)+"} = "+lF(P)+"$, e $"+X+"_1 \\times "+X+"_2 = "+lF(r1)+" \\times "+lW(r2)+" = "+lF(r1*r2)+"$ $"+marca(okP).replace(" \\;","")+"$.";
 var fim=ok?"Os dois testes deram o mesmo resultado que a fórmula de Bhaskara, por isso a resposta está **correta** e podes usá-la com confiança.":"Algum teste não bateu, por isso **não te aconselho a usar esta resposta**.";
 var antes="Antes de te responder, deixa-me testar o resultado por dois caminhos diferentes: substituir as raízes na equação e conferir a soma e o produto das raízes.\n\n"+(ok?"Bom, os testes passaram e deram o mesmo resultado. Vou então mostrar-te os passos.":"Hmm, os testes não deram o mesmo resultado, por isso não te aconselho a usar esta resposta. Mesmo assim, aqui estão os passos para veres onde pode estar a diferença.")+"\n\n";
 var xs=D===0?X+" = "+tF(r1):X+"₁ = "+tF(r1)+" e "+X+"₂ = "+tF(r2);
 var et=["A testar o resultado por dois caminhos","Teste 1: a substituir "+xs+" na equação","Teste 2: a conferir a soma ("+tF(S)+") e o produto ("+tF(P)+") das raízes",ok?"Os testes passaram e deram o mesmo resultado":"Os testes não bateram: não recomendo esta resposta","A preparar a resposta com os cálculos"];
 return paraPainel({ok:ok,etapas:et,antes:antes,depois:"**Sobre os testes**\n\n"+t1+t2+"\n\n"+fim});
}
var _etapasTestes=null;
function tSolucaoDe(e){
 var corpo=tSolucaoCorpo(e),t=tTestes(e);
 _etapasTestes=t?t.etapas:null;
 if(!t)return corpo;
 return corpoComTestes(t,corpo);
}
function tSolucao(T,pref){var o=tSolucaoDe(T.q);_tutor=null;return {texto:o,rac:(pref?pref+" ":"")+"Resolvi sozinho, com os mesmos passos e sem perguntas.",etapas:_etapasTestes,g:tGraf(T.q)}}
/* testes genericos (2 caminhos) para os pedidos novos: a={d,t,c,ok}, b={d,t,c,ok}; c leva matematica em md(mx(..)) */
function eqn(a,b){return Math.abs(a-b)<=1e-6*(Math.abs(b)+1)}
function TT2(a,b){
 var ok=a.ok&&b.ok;
 var et=["A testar o resultado por dois caminhos","Teste 1: "+a.t,"Teste 2: "+b.t,ok?"Os testes passaram e deram o mesmo resultado":"Os testes não bateram: não recomendo esta resposta","A preparar a resposta com os cálculos"];
 var antes="Antes de te responder, deixa-me testar o resultado por dois caminhos diferentes: "+a.d+" e "+b.d+".\n\n"+(ok?"Bom, os testes passaram e deram o mesmo resultado. Vou então mostrar-te os passos.":"Hmm, os testes não deram o mesmo resultado, por isso não te aconselho a usar esta resposta. Mesmo assim, aqui estão os passos para veres onde pode estar a diferença.")+"\n\n";
 var fim=ok?"Os dois testes deram o mesmo resultado, por isso a resposta está **correta** e podes usá-la com confiança.":"Algum teste não bateu, por isso **não te aconselho a usar esta resposta**.";
 var mk=function(i,x){return "**Teste "+i+": "+x.t+"**\n\n"+x.c+(x.ok?" $\\checkmark$":" (falhou)")};
 return paraPainel({ok:ok,etapas:et,antes:antes,depois:"**Sobre os testes**\n\n"+mk(1,a)+"\n\n"+mk(2,b)+"\n\n"+fim});
}
window.lumeParaPainel=paraPainel;
var T_ETAPA_TESTE=8000;
function comTestes(fm,corpo){
 var t=fm&&fm.tt;
 if(!t||!t.etapas||!t.etapas.length)return corpo;
 t.etapas.forEach(function(e,i){raciocinio(e,i===0?T_ETAPA_TESTE:undefined)});
 return corpoComTestes(t,corpo);
}
/* testes da equacao do 1.o grau: substituir nos dois lados e conferir a forma simplificada */
function tTestes1(l,r,c1,c0,x,X){
 try{
  var av=function(p,v){var s=0;for(var k=p.length-1;k>=0;k--)s=s*v+(p[k]||0);return s};
  var le=av(l,x),ld=av(r,x),s2=c1*x+c0;
  if(!isFinite(le)||!isFinite(ld)||!isFinite(s2))return null;
  var ok1=Math.abs(le-ld)<=1e-6*(Math.abs(le)+Math.abs(ld)+1),ok2=Math.abs(s2)<=1e-6*(Math.abs(c1*x)+Math.abs(c0)+1),ok=ok1&&ok2;
  var sg=c0<0?"-":"+";
  var t1="**Teste 1: substituir na equação**\n\nPara $"+X+" = "+lF(x)+"$, o lado esquerdo vale $"+lF(le)+"$ e o lado direito vale $"+lF(ld)+"$"+(ok1?", por isso são iguais $\\checkmark$.":", por isso **não** são iguais (falhou).");
  var t2="**Teste 2: equação simplificada**\n\nDepois de passar tudo para o mesmo lado, a equação fica $"+(c1===1?"":c1===-1?"-":lF(c1))+X+" "+sg+" "+lF(Math.abs(c0))+" = 0$. Com $"+X+" = "+lF(x)+"$:\n\n$$"+lF(c1)+" \\times "+lW(x)+" "+sg+" "+lF(Math.abs(c0))+" = "+lF(s2)+(ok2?" \\checkmark":" \\text{falhou}")+"$$";
  var fim=ok?"Os dois testes deram o mesmo resultado, por isso a resposta está **correta** e podes usá-la com confiança.":"Algum teste não bateu, por isso **não te aconselho a usar esta resposta**.";
  var antes="Antes de te responder, deixa-me testar o resultado por dois caminhos diferentes: substituir "+X+" nos dois lados da equação e conferir a equação simplificada.\n\n"+(ok?"Bom, os testes passaram e deram o mesmo resultado. Vou então mostrar-te os passos.":"Hmm, os testes não deram o mesmo resultado, por isso não te aconselho a usar esta resposta. Mesmo assim, aqui estão os passos para veres onde pode estar a diferença.")+"\n\n";
  var et=["A testar o resultado por dois caminhos","Teste 1: a substituir "+X+" = "+tF(x)+" nos dois lados da equação","Teste 2: a conferir a equação simplificada ("+(c1===1?"":c1===-1?"−":tF(c1))+X+" "+(c0<0?"−":"+")+" "+tF(Math.abs(c0))+" = 0)",ok?"Os testes passaram e deram o mesmo resultado":"Os testes não bateram: não recomendo esta resposta","A preparar a resposta com os cálculos"];
  return paraPainel({ok:ok,etapas:et,antes:antes,depois:"**Sobre os testes**\n\n"+t1+"\n\n"+t2+"\n\n"+fim});
 }catch(e){return null}
}
/* testes das contas simples: recalcular sobre a expressao e prova real com a operacao inversa */
function tTestesCalc(arv,v,D,F,W){
 var av=function(n){
  switch(n.t){
   case "n":return n.v;
   case "c":return Math.PI;
   case "g":return av(n.x);
   case "neg":return -av(n.x);
   case "p":{var a=av(n.x);if(n.op==="²")return a*a;if(n.op==="³")return a*a*a;if(n.op==="%")return a/100;throw 0}
   case "b":{var l=av(n.l),r=av(n.r);if(n.op==="+")return l+r;if(n.op==="-")return l-r;if(n.op==="*")return l*r;if(n.op==="/")return l/r;return Math.pow(l,r)}
   case "fn":{if(n.a.length!==1)throw 0;var x=av(n.a[0]);if(n.n==="sqrt")return Math.sqrt(x);if(n.n==="cbrt")return Math.cbrt(x);if(n.n==="abs")return Math.abs(x);throw 0}
  }
  throw 0;
 };
 var v1=av(arv);if(!isFinite(v1))return null;
 var ok=true,ok1=Math.abs(v1-v)<=1e-9*(Math.abs(v)+1);if(!ok1)ok=false;
 var top=arv;while(top&&top.t==="g")top=top.x;
 var t1="**Teste 1: recalcular a conta**\n\nRefiz a conta de novo, diretamente sobre a expressão "+md(mx(D(arv)))+", e deu "+md(mx(F(v1)))+(ok1?", o mesmo resultado (confere).":", diferente de "+md(mx(F(v)))+" (não confere).");
 var t2=null,txt="",nome="",inv=0,alvo=0;
 if(top.t==="b"&&"+-*/".indexOf(top.op)>=0){
  var l=av(top.l),r=av(top.r);
  if(top.op==="+"){inv=v-r;alvo=l;txt=F(v)+" − "+W(r)+" = "+F(inv);nome="Numa soma, o resultado menos uma parcela tem de dar a outra parcela."}
  else if(top.op==="-"){inv=v+r;alvo=l;txt=F(v)+" + "+W(r)+" = "+F(inv);nome="Numa subtração, o resultado mais o número que foi tirado tem de dar o número de partida."}
  else if(top.op==="*"&&r!==0){inv=v/r;alvo=l;txt=F(v)+" ÷ "+W(r)+" = "+F(inv);nome="Numa multiplicação, o resultado dividido por um fator tem de dar o outro fator."}
  else if(top.op==="/"){inv=v*r;alvo=l;txt=F(v)+" × "+W(r)+" = "+F(inv);nome="Numa divisão, o resultado vezes o divisor tem de dar o dividendo."}
 }else if(top.t==="fn"&&top.a.length===1&&(top.n==="sqrt"||top.n==="cbrt")){
  var xx=av(top.a[0]);
  if(top.n==="sqrt"){inv=v*v;alvo=xx;txt=W(v)+"² = "+F(inv);nome="Numa raiz quadrada, o resultado ao quadrado tem de dar o número que estava dentro da raiz."}
  else{inv=v*v*v;alvo=xx;txt=W(v)+"³ = "+F(inv);nome="Numa raiz cúbica, o resultado ao cubo tem de dar o número que estava dentro da raiz."}
 }else if(top.t==="p"&&(top.op==="²"||top.op==="³")){
  var xp=av(top.x);
  if(top.op==="²"){inv=Math.sqrt(v);alvo=Math.abs(xp);txt="√"+F(v)+" = "+F(inv);nome="Num quadrado, a raiz quadrada do resultado tem de dar o número de partida (sem sinal)."}
  else{inv=Math.cbrt(v);alvo=xp;txt="∛"+F(v)+" = "+F(inv);nome="Num cubo, a raiz cúbica do resultado tem de dar o número de partida."}
 }
 if(nome){
  var ok2=Math.abs(inv-alvo)<=1e-6*(Math.abs(alvo)+1);if(!ok2)ok=false;
  t2="**Teste 2: prova real**\n\n"+nome+" Aqui: "+md(mx(txt))+", e o valor esperado é "+md(mx(F(alvo)))+(ok2?" (confere).":" (não confere).");
 }
 var n=t2?2:1;
 var fim=ok?(n===2?"Os dois testes deram":"O teste deu")+" o mesmo resultado, por isso a resposta está **correta** e podes usá-la com confiança.":"Algum teste não bateu, por isso **não te aconselho a usar esta resposta**.";
 var antes="Antes de te responder, deixa-me testar o resultado"+(n===2?" por dois caminhos diferentes: recalcular a conta de novo e fazer a prova real com a operação inversa.":" recalculando a conta de novo.")+"\n\n"+(ok?"Bom, "+(n===2?"os testes passaram e deram":"o teste passou e deu")+" o mesmo resultado. Vou então mostrar-te os passos.":"Hmm, os testes não deram o mesmo resultado, por isso não te aconselho a usar esta resposta. Mesmo assim, aqui estão os passos para veres onde pode estar a diferença.")+"\n\n";
 var et=[n===2?"A testar o resultado por dois caminhos":"A testar o resultado","Teste 1: a recalcular a conta de novo"].concat(t2?["Teste 2: a fazer a prova real com a operação inversa"]:[],[ok?(n===2?"Os testes passaram e deram o mesmo resultado":"O teste passou e deu o mesmo resultado"):"Os testes não bateram: não recomendo esta resposta","A preparar a resposta com os cálculos"]);
 return paraPainel({ok:ok,etapas:et,antes:antes,depois:"**Sobre os testes**\n\n"+t1+(t2?"\n\n"+t2:"")+"\n\n"+fim});
}
/* Grafico da parabola no fim da resolucao: bloco XLang com a lib xlang-grafico (carregada do CDN pelo interpretador). */
function tGraf(q){
 var n=function(v){return String(+(+v).toFixed(6))};
 return '<script type="text/xlang"><program><import name="xlang.grafico"></import><print>{plotParabola('+n(q.a)+', '+n(q.b)+', '+n(q.c)+')}</print></program><\/script>';
}
function tutorIniciar(fx){
 var e=fx.q,D=e.b*e.b-4*e.a*e.c;if(Math.abs(D)<1e-9)D=0;
 _tutor={q:e,fx:fx,etapa:"oferta",erros:0,D:D,t:Date.now(),x1:null,x2:null};
 var eqt=tTermos(e.a,e.b,e.c,e.X).replace(/&/g,"&amp;").replace(/</g,"&lt;");
 return {texto:"",html:'<div class="ask-intro"><b>Boa!</b> Temos uma equação do 2.º grau: <span class="lume-math" data-tex="'+lx(tTermos(e.a,e.b,e.c,e.X)+" = 0").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")+'">'+eqt+' = 0</span>.<br>Como preferes resolver este exercício?</div><div class="ask-opcoes"><div class="ask-opcao" role="button" data-botql-ask="Resolver juntos, passo a passo">Resolver juntos, passo a passo</div><div class="ask-opcao" role="button" data-botql-ask="O Lume resolve sozinho">O Lume resolve sozinho</div></div>',rac:"Reconheci uma equação do 2.º grau e fiz uma sondagem: resolver juntos ou eu resolver sozinho."};
}
function tutorResponder(txt){
 var T=_tutor;if(!T)return null;
 T.t=Date.now();
 if(T.tipo==="fis"){var rf=window.LumeFisica?window.LumeFisica.responder(T,txt,{fim:function(){_tutor=null}}):null;if(!rf)_tutor=null;return rf}
 var n=tNorm(txt),e=T.q,X=e.X,a=e.a,b=e.b,c=e.c,D=T.D;
 if(/^(sair|cancelar|cancela|parar|para|esquece|esquece isso|deixa|deixa estar|chega|nao quero continuar)$/.test(n))return tFim("Combinado, ficamos por aqui. Quando quiseres, escreve outra equação.");
 if(/^(resolve tu|resolve|resolve por mim|faz tu|mostra tudo|mostra a solucao|mostra a resolucao|diz a solucao|diz a resposta|resolve tudo)$/.test(n))return tSolucao(T);
 var fmN=null;try{fmN=funcaoMatematica(txt)}catch(_){}
 if(fmN&&fmN.q){_tutor=null;return null}
 var naoSei=/^(nao sei|sei la|nao me lembro|nao lembro|ajuda|ajuda me|dica|nao faco ideia|nao consigo)$/.test(n);
 var palavras=n.split(" ").filter(Boolean).length;
 if(T.etapa==="oferta"){
  if(/^(sim|s|claro|bora|vamos|ok|pode ser|quero|vamos la|vamos sim|bora la|vamos a isso|sim vamos|sim quero|ya|yes|resolver juntos|resolver juntos,? passo a passo|juntos|passo a passo|resolvemos juntos)$/.test(n)){T.etapa="coef";return {texto:tPasso(T,"coef"),rac:"Passo 1: identificar os coeficientes a, b e c."}}
  if(/^(nao|n|agora nao|nao quero|nao obrigado|diretamente|direto|o lume resolve sozinho|lume resolve sozinho|resolve sozinho|sozinho|resolve tu sozinho)$/.test(n))return tSolucao(T);
  if(palavras>=3){_tutor=null;return null}
  return {texto:"Escolhe: **resolver juntos** ou **o Lume resolve sozinho**."};
 }
 if(T.etapa==="coef"){
  var got={},re=/\b([abc])\s*[=:]\s*(-|−)?\s*(\d+(?:[.,]\d+)?(?:\/\d+)?)/g,mm,txt2=String(txt).toLowerCase().replace(/[−–]/g,"-");
  while((mm=re.exec(txt2)))got[mm[1]]=tNum((mm[2]?"-":"")+mm[3]);
  if(Object.keys(got).length<3){var ns=tNumeros(txt2);if(ns.length===3&&palavras<=8)got={a:ns[0],b:ns[1],c:ns[2]}}
  var certo=function(){return "Os coeficientes são $a = "+lF(a)+"$, $b = "+lF(b)+"$ e $c = "+lF(c)+"$."};
  var seguir=function(pre){T.etapa="deltaf";T.erros=0;return {texto:pre+"\n\n"+tPasso(T,"deltaf"),rac:"Passo 2: o discriminante Δ."}};
  if(naoSei)return seguir(certo());
  if(Object.keys(got).length<3){
   if(palavras>=5){_tutor=null;return null}
   return {texto:"Não percebi. Escreve os três valores assim: a = 3, b = −4, c = 7."};
  }
  if(Math.abs(got.a-a)<1e-9&&Math.abs(got.b-b)<1e-9&&Math.abs(got.c-c)<1e-9)return seguir("**"+tElogio()+"** "+certo());
  T.erros++;
  var errados=["a","b","c"].filter(function(k){return Math.abs(got[k]-({a:a,b:b,c:c})[k])>1e-9});
  if(T.erros>=2)return seguir("Sem problema. "+certo());
  return {texto:"Quase. "+(errados.length===1?"Revê o **"+errados[0]+"**":"Revê o "+errados.map(function(k){return "**"+k+"**"}).join(" e o "))+": o **a** acompanha "+X+"², o **b** acompanha "+X+" e o **c** é o termo sem "+X+". Atenção ao sinal. Tenta outra vez.",rac:"Os coeficientes estavam errados; dei uma pista."};
 }
 if(T.etapa==="deltaf"){
  var f=txt.toLowerCase().replace(/[−–]/g,"-").replace(/[\s*·×.]/g,"").replace(/\^2/g,"2").replace(/²/g,"2").replace(/^(delta|δ|d|Δ)=/i,"");
  var okf=/^b2-4ac$/.test(f);
  var pref;
  if(okf)pref="**"+tElogio()+"** A fórmula é $\\Delta = b^2 - 4ac$.";
  else if(naoSei||T.erros>=1)pref="A fórmula é $\\Delta = b^2 - 4ac$.";
  else{T.erros++;return {texto:"Não é bem essa. Pensa: o Δ usa o **b** ao quadrado e subtrai quatro vezes o **a** e o **c**. Tenta outra vez ou diz «não sei».",rac:"A fórmula do Δ não estava certa; dei uma pista."}}
  var sub="Substituindo:\n\n$$\\Delta = "+lW(b)+"^2 - 4 \\times "+lW(a)+" \\times "+lW(c)+"$$\n\n$$\\Delta = "+lF(b*b)+" - "+lW(4*a*c)+" = "+lF(D)+"$$";
  if(D<0){var r={texto:pref+"\n\n"+sub+"\n\nComo o $\\Delta$ é **negativo**, não existe raiz quadrada real de $\\Delta$: a equação **não tem solução real**.\n\n**Resultado:** sem solução real",rac:"Δ negativo: sem solução real; terminei a resolução.",g:tGraf(T.q)};_tutor=null;return r}
  T.etapa="bh";T.erros=0;
  var interp=D===0?"Como o $\\Delta$ é **zero**, a equação tem uma **raiz dupla**.":"Como o $\\Delta$ é **positivo**, a equação tem **duas raízes reais diferentes**.";
  return {texto:pref+"\n\n"+sub+"\n\n"+interp+"\n\n"+tPasso(T,"bh"),rac:"Passo 3: aplicar a fórmula de Bhaskara."};
 }
 if(T.etapa==="bh"||T.etapa==="bh2"){
  var alvo=D===0?-b/(2*a):T.etapa==="bh"?(-b+Math.sqrt(D))/(2*a):(-b-Math.sqrt(D))/(2*a);
  var nome=D===0?X:T.etapa==="bh"?X+"₁":X+"₂",nomeL=D===0?X:T.etapa==="bh"?X+"_1":X+"_2";
  var ns2=tNumeros(String(txt).replace(/[x][12₁₂]?\s*=/gi," ")),v=ns2.length&&palavras<=8?ns2[ns2.length-1]:null;
  var acertou=v!==null&&Math.abs(v-alvo)<0.01;
  function avancar(pre){
   if(D===0){var r2={texto:pre+"\n\n**Resultado:** $"+X+" = "+lF(alvo)+"$ (raiz dupla)",rac:"Terminei: raiz dupla.",g:tGraf(T.q)};_tutor=null;return r2}
   if(T.etapa==="bh"){
    T.x1=alvo;T.etapa="bh2";T.erros=0;
    return {texto:pre+"\n\nAgora o **sinal −**:\n\n$$"+X+"_2 = \\frac{-"+lW(b)+" - "+lF(Math.sqrt(D))+"}{2 \\times "+lW(a)+"}$$\n\nQual é o valor de $"+X+"_2$?",rac:"Passo 3b: a segunda raiz."};
   }
   var r3={texto:pre+"\n\n**Resultado:** $"+X+"_1 = "+lF(T.x1)+"$ e $"+X+"_2 = "+lF(alvo)+"$",rac:"Terminei: duas raízes.",g:tGraf(T.q)};_tutor=null;return r3;
  }
  if(acertou)return avancar("**"+(D===0?"Acertaste em cheio!":tElogio())+"** $"+nomeL+" = "+lF(alvo)+"$.");
  if(naoSei||T.erros>=1)return avancar("Sem problema: $"+nomeL+" = "+lF(alvo)+"$.");
  if(v===null){if(palavras>=5){_tutor=null;return null}return {texto:"Escreve só o valor numérico de $"+nomeL+"$."}}
  T.erros++;
  return {texto:"Ainda não. Calcula primeiro o **numerador** $-"+lW(b)+(D===0?"":(T.etapa==="bh"?" + ":" - ")+lF(Math.sqrt(D)))+" = "+lF(-b+(D===0?0:(T.etapa==="bh"?1:-1)*Math.sqrt(D)))+"$ e o **denominador** $2 \\times "+lW(a)+" = "+lF(2*a)+"$. Depois divide. Tenta outra vez.",rac:"O valor não estava certo; mostrei o numerador e o denominador."};
 }
 _tutor=null;return null;
}
/* Contas com passos: responde em texto simples; o chat passa-o pelo formatador (lista, destaque do resultado). */
/* ===== Contas em LaTeX (KaTeX) =====
   mx(s) marca um pedaco de matematica dentro de um passo; md(s) troca as marcas por $...$.
   lx(s) converte matematica em texto (×, ÷, −, ², √, Δ, vírgula decimal...) para LaTeX. */
var MA="\u27e6",MB="\u27e7";
function mx(s){return MA+s+MB}
function lx(s){
 var SP={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9"},SB={"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9"};
 s=String(s==null?"":s).replace(/[−–]/g,"-");
 s=s.replace(/(\d),(\d)/g,"$1{,}$2");
 s=s.replace(/\(-b ([+-]) √Δ\) ÷ 2a/g,"\\frac{-b $1 \\sqrt{\\Delta}}{2a}").replace(/-b ÷ 2a/g,"\\frac{-b}{2a}");
 s=s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)?√(\([^()]*\)|\d+(?:\{,\}\d+)?|Δ|[a-z])/g,function(_,i,o){o=o.charAt(0)==="("?o.slice(1,-1):o;var ix=i?i.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,function(c){return SP[c]}):"";return "\\sqrt"+(ix?"["+ix+"]":"")+"{"+o+"}"});
 s=s.replace(/∛(\([^()]*\)|\d+(?:\{,\}\d+)?)/g,function(_,o){return "\\sqrt[3]{"+(o.charAt(0)==="("?o.slice(1,-1):o)+"}"});
 s=s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,function(m){return "^{"+m.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,function(c){return SP[c]})+"}"});
 s=s.replace(/\^(\d+)/g,"^{$1}");
 s=s.replace(/([₀₁₂₃₄₅₆₇₈₉]+)/g,function(m){return "_{"+m.replace(/[₀₁₂₃₄₅₆₇₈₉]/g,function(c){return SB[c]})+"}"});
 s=s.replace(/\b(asin|acos|atan)\(/g,function(_,n){return "\\arc"+n.slice(1)+"("});
 s=s.replace(/\b(sin|cos|tan|ln|log|exp)(?=[(_])/g,"\\$1");
 s=s.replace(/\bsen\(/g,"\\operatorname{sen}(").replace(/\b(arredondar|floor|ceil|max|min|mmc|mdc|abs|round|mediana)\(/g,"\\operatorname{$1}(");
 s=s.replace(/×/g," \\times ").replace(/÷/g," \\div ").replace(/·/g," \\cdot ").replace(/\*/g," \\times ").replace(/π/g,"\\pi ").replace(/Δ/g,"\\Delta ").replace(/°/g,"^{\\circ}").replace(/%/g,"\\%").replace(/≈/g," \\approx ");
 s=s.replace(/\brad\b/g,"\\text{ rad}").replace(/(\S) e (?=\S)/g,"$1 \\text{ e } ");
 s=s.replace(/;\s+/g,";\\ ").replace(/,\s+/g,",\\ ").replace(/\s+/g," ").trim();
 return s;
}
function md(s){return String(s==null?"":s).split(/[\u27e6\u27e7]/).map(function(p,i){return i%2?"$"+lx(p)+"$":p}).join("")}
function limparMarcas(x){return typeof x==="string"?x.replace(/[\u27e6\u27e7]/g,""):x}
/* avalia expressoes da xlang-math (sqr, pow, lcm, median...) em JavaScript, sem eval */
var FN={sqr:Math.sqrt,cbr:Math.cbrt,pow:Math.pow,sin:Math.sin,cos:Math.cos,tan:Math.tan,log:Math.log,log10:Math.log10,log2:Math.log2,hypot:Math.hypot,max:Math.max,min:Math.min,
 radians:function(d){return d*Math.PI/180},PI:function(){return Math.PI},
 round:function(x,c){var k=Math.pow(10,c||0);return Math.round(x*k)/k},
 factorial:function(n){var r=1;for(var i=2;i<=n;i++)r*=i;return r},
 gcd:function(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=b;b=a%b;a=t}return a},
 lcm:function(a,b){return a&&b?Math.abs(a*b)/FN.gcd(a,b):0},
 median:function(){var a=[].slice.call(arguments).sort(function(x,y){return x-y}),n=a.length;return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2},
 range:function(){return Math.max.apply(null,arguments)-Math.min.apply(null,arguments)},
 variance:function(){var a=[].slice.call(arguments),m=a.reduce(function(x,y){return x+y},0)/a.length;return a.reduce(function(x,y){return x+(y-m)*(y-m)},0)/a.length},
 std:function(){return Math.sqrt(FN.variance.apply(null,arguments))},
 sampleVariance:function(){var a=[].slice.call(arguments),m=a.reduce(function(x,y){return x+y},0)/a.length;return a.reduce(function(x,y){return x+(y-m)*(y-m)},0)/(a.length-1)},
 sampleStd:function(){return Math.sqrt(FN.sampleVariance.apply(null,arguments))}};
function avaliarF(src){
 var s=String(src||""),i=0;
 function ws(){while(s.charAt(i)===" ")i++}
 function prim(){ws();var c=s.charAt(i);
  if(c==="("){i++;var v=soma();ws();if(s.charAt(i)!==")")throw 0;i++;return v}
  if(c==="-"){i++;return -prim()}
  if(c==="+"){i++;return prim()}
  if(/[0-9]/.test(c)){var m=/^\d+(?:\.\d+)?/.exec(s.slice(i));i+=m[0].length;return parseFloat(m[0])}
  var n=/^[a-zA-Z_]\w*/.exec(s.slice(i));if(!n||!FN.hasOwnProperty(n[0]))throw 0;i+=n[0].length;ws();if(s.charAt(i)!=="(")throw 0;i++;
  var args=[];ws();if(s.charAt(i)!==")"){for(;;){args.push(soma());ws();if(s.charAt(i)===","){i++;continue}break}}
  ws();if(s.charAt(i)!==")")throw 0;i++;return FN[n[0]].apply(null,args)}
 function termo(){var v=prim();for(;;){ws();var c=s.charAt(i);if(c==="*"){i++;v*=prim()}else if(c==="/"){i++;v/=prim()}else return v}}
 function soma(){var v=termo();for(;;){ws();var c=s.charAt(i);if(c==="+"){i++;v+=termo()}else if(c==="-"){i++;v-=termo()}else return v}}
 try{var r=soma();ws();return i===s.length&&isFinite(r)?r:null}catch(e){return null}
}
function respostaSimples(fm){
 if(typeof fm.v==="number"&&isFinite(fm.v)&&!(fm.p&&fm.p.length))return "Li a conta como: "+md(fm.m)+"\n\n**Resultado:** $"+lx(tF(fm.v))+"$";
 if(fm.f&&fm.p===undefined){var v=avaliarF(fm.f);if(v===null)return null;var r=lx(tF(v));
  return fm.tx?"**Li o pedido como:** "+fm.m+"\n\n$$"+fm.tx+" = "+r+"$$":"O resultado de "+fm.m+" é $"+r+"$."}
 return null;
}
/* "10 mais 5", "calcula 15 vezes 4", "media de 4, 6 e 8": a mesma regra do calculo.txt, mas em LaTeX */
function contaPorPalavras(q){
 var t=norm(q),nums=(typeof window.numerosDaPergunta==="function"?window.numerosDaPergunta(q):(t.match(/-?\d+(?:[.,]\d+)?/g)||[]).map(function(x){return parseFloat(x.replace(",","."))})).filter(function(x){return isFinite(x)});
 if(nums.length<2)return null;
 var n1=nums[0],n2=nums[1],v,tex,w=function(a){return a.map(function(x,i){return i?lW(x):lF(x)})};
 if(/dividido/.test(t)){if(n2===0)return "Não dá para dividir por zero.";v=n1/n2;tex=lF(n1)+" \\div "+lW(n2)}
 else if(/vezes/.test(t)){v=nums.reduce(function(a,b){return a*b},1);tex=w(nums).join(" \\times ")}
 else if(/menos/.test(t)){v=n1-n2;tex=lF(n1)+" - "+lW(n2)}
 else if(/media/.test(t)){v=nums.reduce(function(a,b){return a+b},0)/nums.length;tex="\\frac{"+nums.map(lF).join(" + ")+"}{"+nums.length+"}"}
 else{v=nums.reduce(function(a,b){return a+b},0);tex=w(nums).join(" + ")}
 if(!isFinite(v))return null;
 return "Li a conta como: $"+tex+"$\n\n**Resultado:** $"+lF(v)+"$";
}
function textoConta(fm){
 if(fm.e&&!(fm.p&&fm.p.length))return fm.e;
 var seq=[],notas=[],res=fm.r||"";
 (fm.p||[]).forEach(function(x){if(/^(Primeiro|Depois|Por fim):/.test(x))seq.push(x);else notas.push(x)});
 if(!res&&seq.length){var u=seq[seq.length-1],g=u.match(/\u27e6[^\u27e6\u27e7]*\u27e7/g),mm=g?g[g.length-1].slice(1,-1):u,i=mm.lastIndexOf(" = ");if(i>=0)res=mx(mm.slice(i+3))}
 var linhas=[];
 seq.forEach(function(x){var m=/^(Primeiro|Depois|Por fim): ([\s\S]*)$/.exec(x),g=m[2].match(/\u27e6[^\u27e6\u27e7]*\u27e7/g);
  if(g){var gi=g.filter(function(z){return z.indexOf("=")>=0});if(gi.length)g=gi;g.forEach(function(z){var ln="&"+lx(z.slice(1,-1));if(linhas[linhas.length-1]!==ln)linhas.push(ln)})}});
 window._lumeExpl="**Explicação passo a passo**\n\n"+seq.map(function(x,i){var m=/^(Primeiro|Depois|Por fim): ([\s\S]*)$/.exec(x);return (i+1)+". "+md(m[2])}).join("\n");
 var passos=linhas.length?"$$\\begin{aligned}"+linhas.join("\\\\")+"\\end{aligned}$$":seq.map(function(x){var m=/^(Primeiro|Depois|Por fim): ([\s\S]*)$/.exec(x);return "- **"+m[1]+":** "+md(m[2])}).join("\n");
 var o="Li a conta como: "+md(fm.m)+"\n\n"+passos;
 if(res)o+="\n\n**Resultado:** "+md(res);
 if(notas.length)o+="\n\n"+notas.join(" ");
 return o;
}
/* ===== Pedidos visuais por intencao: tabelas e graficos (xlang-tabela / xlang-grafico, via CDN) =====
   Nao depende de frases: procura o substantivo (tabela, grafico...) e le os dados que vierem com ele
   (numeros soltos, linhas com colunas, pares nome-valor, uma funcao). */
function visTxt(s){return String(s==null?"":s).replace(/[<>"{}\\&`]/g," ").replace(/'/g,"’").replace(/\s+/g," ").trim()}
function visLit(s){var t=visTxt(s);return /^-?\d+(?:\.\d+)?$/.test(t)?t:"'"+t+"'"}
function visCols(l){
 l=String(l).trim();var p;
 if(/\t/.test(l))p=l.split(/\t+/);else if(/[;|]/.test(l))p=l.split(/\s*[;|]\s*/);else if(/\s{2,}/.test(l))p=l.split(/\s{2,}/);else p=[l];
 return p.map(visTxt).filter(Boolean);
}
function visLinhas(q0){
 var ls=String(q0).split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean);
 if(ls.length<3)return null;
 var dados=ls.slice(1),cab=null;
 if(!/\d/.test(dados[0])){cab=visCols(dados[0].replace(/[.:]+\s*$/,"").replace(/[.:](\s{2,})/,"$1"));dados=dados.slice(1)}
 if(!dados.length||dados.length>60)return null;
 var k=cab&&cab.length>1?cab.length:Math.max.apply(null,dados.map(function(l){return visCols(l).length}));
 var rows=dados.map(function(l){
  var c=visCols(l);
  if(c.length<2||c.length<k){
   var m=k===2&&/^(.*?)\s+(-?\d+(?:[.,]\d+)?(?:\s+[^\s\d]+)?)$/.exec(l);
   if(m)c=[visTxt(m[1]),visTxt(m[2])];
   else{var tk=l.split(/\s+/).map(visTxt);if(tk.length===k)c=tk}
  }
  while(c.length<k)c.push("");
  return c.slice(0,6);
 });
 k=Math.min(k,6);
 if(k<2)return null;
 if(!cab)cab=[];while(cab.length<k)cab.push("Coluna "+(cab.length+1));
 return {cab:cab.slice(0,k),rows:rows.map(function(r){return r.slice(0,k)})};
}
function visNums(t){
 var out=[],re=/-?\d+(?:,\d+)+|-?\d+(?:\.\d+)?/g,m;
 while((m=re.exec(String(t)))!==null){
  var x=m[0];
  if(x.indexOf(",")>=0){var ps=x.split(",");if(ps.length>=3)ps.forEach(function(v){out.push(parseFloat(v))});else out.push(parseFloat(ps[0]+"."+ps[1]))}
  else out.push(parseFloat(x));
 }
 return out.filter(function(x){return isFinite(x)&&Math.abs(x)<=1e12});
}
function visEquacao(t){
 var tk=String(t).split(/\s+/),ini=-1,fim=-1;
 function mat(x){return /^(?:f\(x\)|[xy]|[\d(+\-−*\/^.,=²³fxy)]+)$/i.test(x)}
 for(var i=0;i<tk.length;i++){
  if(!mat(tk[i])){if(ini>=0&&/[xy]/i.test(tk.slice(ini,fim+1).join("")))break;ini=-1;continue}
  if(ini<0)ini=i;fim=i;
 }
 if(ini<0)return null;
 var e=tk.slice(ini,fim+1).join("");
 return /[xy]/i.test(e)?e.replace(/[.,]+$/,""):null;
}
function visProg(corpo){return '<script type="text/xlang"><program>'+corpo+'</program><\/script>'}
function pedidoVisual(q0){
 q0=String(q0||"");if(q0.length>3000)return null;
 var t=norm(q0),tab=/\b(tabela|tabelas|quadro|grelha)\b/.test(t),gra=/\b(grafico|graficos|plot|plote|curva|parabola|histograma|diagrama)\b/.test(t);
 if(!tab&&!gra)return null;
 var imp=function(n){return '<import name="xlang.'+n+'"></import>'};
 if(tab&&!gra){
  if(/\b(verdade|periodica|nutricional|classificacao|campeonato|precos?)\b/.test(t))return null;
  if(/\b(multiplicacao|multiplicar|tabuada)\b/.test(t)){var mn=visNums(t)[0];if(mn!==undefined&&Number.isInteger(mn)&&mn>=0&&mn<=1000)return{rac:"Pediste a tabuada; montei a tabela.",html:[visProg(imp("tabela")+"<print>{tabMultiplication("+mn+", 10)}</print>")]}}
  var L=visLinhas(q0);
  if(L){
   var h="["+L.cab.map(visLit).join(", ")+"]",r="["+L.rows.map(function(x){return "["+x.map(visLit).join(", ")+"]"}).join(", ")+"]";
   return{rac:"Li as linhas e as colunas que escreveste e organizei-as numa tabela.",html:[visProg(imp("tabela")+'<array name="h" value="'+h+'"></array><array name="r" value="'+r+'"></array><print>{tabTable(h, r)}</print>')]};
  }
  var ns=visNums(t);
  if(ns.length>=2&&ns.length<=60){
   var v="["+ns.map(function(x){return String(+(+x).toFixed(8))}).join(", ")+"]",rep=ns.some(function(x,i){return ns.indexOf(x)!==i});
   var calc=/\b(media|mediana|moda|variancia|desvio|amplitude|estatistic|resumo|calcul\w*|soma|maximo|minimo)\b/.test(t),am=/amostra/.test(t);
   var rows2="["+ns.map(function(x,i){return "["+(i+1)+", "+(+(+x).toFixed(8))+"]"}).join(", ")+"]";
   var c="<array name=\"v\" value=\""+v+"\"></array><array name=\"r\" value=\""+rows2+"\"></array><print>{tabTable(['n', 'Valor'], r, 'Valores')}</print>";
   if(rep||calc)c+="<print>{tabFrequencies(v)}</print>";
   if(calc)c+="<print>{tabStats(v, "+(am?"true":"false")+")}</print>";
   return{rac:"Organizei os números numa tabela"+(calc?" e calculei as medidas estatísticas.":"."),html:[visProg(imp("tabela")+c)]};
  }
  return null;
 }
 if(gra){
  var eq=visEquacao(t);
  if(eq){
   var gr=null;try{gr=graficoFuncao("grafico de "+eq)}catch(_){}
   if(gr&&!gr.e&&gr.c){
    var n8=function(x){return String(+(+x).toFixed(8))},cc=gr.c;
    var fn=cc[2]!==0?"plotParabola("+n8(cc[2])+", "+n8(cc[1])+", "+n8(cc[0])+")":"plotLinear("+n8(cc[1])+", "+n8(cc[0])+")";
    return{rac:"Percebi que queres o gráfico da função e li a expressão que escreveste.",html:[visProg(imp("grafico")+"<print>{"+fn+"}</print>")]};
   }
   return null;
  }
  var D=null;
  var src=q0.split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean);
  if(src.length>=3){
   var pares=src.slice(1).map(function(l){var c=visCols(l);if(c.length>=2&&isFinite(parseFloat(c[1].replace(",","."))))return[c[0],parseFloat(c[1].replace(",","."))];var m=/^(.*?)\s+(-?\d+(?:[.,]\d+)?)\s*\S*$/.exec(l);return m?[visTxt(m[1]),parseFloat(m[2].replace(",","."))]:null});
   if(pares.every(Boolean)&&pares.length>=2&&pares.length<=30)D=pares;
  }
  if(D){
   var lb="["+D.map(function(p){return "'"+visTxt(p[0])+"'"}).join(", ")+"]",vl="["+D.map(function(p){return +p[1].toFixed(8)}).join(", ")+"]";
   var pie=/\b(pizza|torta|circular|setores)\b/.test(t)&&D.every(function(p){return p[1]>=0});
   return{rac:"Li os nomes e os valores que escreveste e desenhei o gráfico.",html:[visProg(imp("grafico")+'<array name="l" value="'+lb+'"></array><array name="v" value="'+vl+'"></array><print>{'+(pie?"plotPie":"plotBars")+"(l, v)}</print>")]};
  }
 }
 return null;
}
/* Nivel do modelo (Flash, Lume, X): o despachante respeita-o. Flash: so o resultado, sem raciocinio,
   sem testes, sem esbocos, sem tabelas/graficos e sem tutor. */
var _racOrig=raciocinio;
function nivelModelo(){try{return window.lumeModeloAtual?window.lumeModeloAtual():"lume"}catch(e){return "lume"}}
function soResultado(t){
 var ps=String(t||"").split(/\n\n+/),r=ps.filter(function(x){return /^\*\*Resultado/.test(x)});
 if(r.length)return r.join("\n\n");
 var f=ps.filter(function(x){return /^\*\*[a-d]\)/.test(x)});
 return f.length?f.join("\n\n"):ps[ps.length-1];
}
/* Lume X: nao concorda por agradar; corrige afirmacoes erradas */
function afirmacaoErrada(q){
 var t=norm(q).replace(/[?!.]+$/,"").replace(/\b(certo|nao e|nao)$/,"").replace(/^(sabes que|sabias que|e verdade que|e verdade|confirma)\s+/,"").trim();
 var m=/^(\d+(?:[.,]\d+)?)\s*([+\-*x\/])\s*(\d+(?:[.,]\d+)?)\s*=\s*(\d+(?:[.,]\d+)?)$/.exec(t);
 if(m){var A=parseFloat(m[1].replace(",",".")),B=parseFloat(m[3].replace(",",".")),R=parseFloat(m[4].replace(",",".")),o=m[2],v=o==="+"?A+B:o==="-"?A-B:o==="/"?(B?A/B:NaN):A*B;
  if(isFinite(v)){v=Math.round(v*1e9)/1e9;var f=function(n){return String(n).replace(".",",")};return Math.abs(v-R)<1e-9?"Correto: "+f(A)+" "+(o==="x"?"×":o)+" "+f(B)+" = "+f(R)+".":"Não está certo. "+f(A)+" "+(o==="x"?"×":o==="/"?"÷":o)+" "+f(B)+" = **"+f(v)+"**, não "+f(R)+"."}}
 var L=[[/\b(peso e (a )?mesma coisa que (a )?massa|massa e peso (sao )?(a )?mesma coisa|peso e massa sao (a )?mesma coisa)/,"Não concordo. **Massa** (kg) é a quantidade de matéria e não muda; **peso** (N) é a força da gravidade, $P = m\\cdot g$, e varia com o local."],
 [/\b(corpos?|objetos?) (mais )?pesados? caem (mais )?(rapido|depressa)/,"Não, no vazio todos os corpos caem com a mesma aceleração $g$. Só a resistência do ar faz diferença."],
 [/\b(sem forca nao ha movimento|para (haver|existir) movimento (e preciso|precisa) de forca)/,"Falso. Pela 1.ª lei de Newton, sem força resultante o corpo mantém o movimento retilíneo uniforme. A força muda o movimento, não o mantém."],
 [/\bvelocidade e aceleracao (sao )?(a )?mesma coisa\b/,"Não. Velocidade é quanto a posição varia no tempo ($v=\\Delta x/\\Delta t$); aceleração é quanto a velocidade varia ($a=\\Delta v/\\Delta t$)."],
 [/\bcalor e temperatura (sao )?(a )?mesma coisa\b/,"Não. **Temperatura** mede a agitação média das partículas; **calor** é energia em trânsito entre corpos a temperaturas diferentes."]];
 for(var i=0;i<L.length;i++)if(L[i][0].test(t))return L[i][1];
 return null;
}
var _SEG={d:["deriva x^3*e^x","deriva sen(x)*cos(x)","deriva ln(x^2+1)","deriva (2x+1)^5","deriva x^2*sen(x)"],i:["integra x*e^x","integra x*cos(x)","integra 3x^2+cos(x)","integra 2x*e^(x^2)","integra ln(x)"],e:["x^3-6x^2+11x-6=0","x^4-5x^2+4=0","2x^2-5x+3=0","x^3-1=0","x^2-7x+12=0"]};
/* Cada passo numa linha, com um so "=": separa "A = B = C" em "A = B" e "A = C" (so dentro de blocos aligned e na linha do resultado) */
function umaPorLinha(t){
 function cortar(l){
  var ps=[],d=0,ini=0,i=0;
  while(i<l.length){
   if(l.substr(i,5)==="\\left"){d++;i+=5;continue}
   if(l.substr(i,6)==="\\right"){d--;i+=6;continue}
   var c=l.charAt(i);
   if(c==="{")d++;else if(c==="}")d--;
   else if(c==="="&&d===0){ps.push(l.slice(ini,i));ini=i+1}
   i++;
  }
  ps.push(l.slice(ini));return ps;
 }
 function linha(l){
  var pre0=/^\s*&/.test(l)?"&":"",b0=l.replace(/^\s*&/,"");
  if(/\\Rightarrow/.test(b0)&&cortar(b0).length>2)return b0.split(/\\Rightarrow/).map(function(z){return linha1(pre0+z.trim())}).join("\\\\");
  return linha1(l);
 }
 function linha1(l){
  var pre=/^\s*&/.test(l)?"&":"",b=l.replace(/^\s*&/,""),ps=cortar(b);
  if(/,\\ /.test(b)&&ps.length>2)return b.split(/,\\ /).map(function(z){return pre+z.trim()}).join("\\\\");
  if(ps.length<=2||!ps[0].trim())return l;
  var lhs=ps[0].trim(),out=[];
  for(var k=1;k<ps.length;k++)out.push(pre+lhs+" = "+ps[k].trim());
  return out.join("\\\\");
 }
 t=String(t).replace(/\\begin\{aligned\}([\s\S]*?)\\end\{aligned\}/g,function(m,corpo){
  if(/\\begin\{[vp]?matrix\}/.test(corpo))return m;
  var ls=corpo.split("\\\\").map(linha).join("\\\\").split("\\\\").filter(function(z,i,a){var c=z.replace(/^\s*&/,"").trim();return c&&!/^[a-zA-Z]$/.test(c)&&(i===0||c!==a[i-1].replace(/^\s*&/,"").trim())});
  return "\\begin{aligned}"+ls.join("\\\\")+"\\end{aligned}";
 });
 t=t.replace(/\*\*Resultado:\*\*\s*\$([^$]+=[^$]*)\$\s+e\s+\$([^$]+=[^$]*)\$/g,function(m,a,b){return "**Resultado:**\n\n$"+a+"$\n\n$"+b+"$"});
 return t;
}
window.lumeUmaPorLinha=umaPorLinha;
async function tentar(q){
 if(typeof window.lumeOnReply==="function"&&!window.lumeOnReply.__u){var _o=window.lumeOnReply;window.lumeOnReply=function(x){try{if(x&&x.text)x.text=umaPorLinha(x.text)}catch(e){}return _o.apply(this,arguments)};window.lumeOnReply.__u=1}
 var FL0=false;try{FL0=nivelModelo()==="flash"}catch(_){}
 try{
  var sg=window._lumeSeg;window._lumeSeg=null;
  if(sg&&!FL0&&/^\s*(sim|quero|bora|ok|claro|pode ser|vamos|manda|outra|uma parecida|parecida)\s*[!.?]*\s*$/i.test(q)){q=sg;}
 }catch(_){}
 var e0=window._lumeExpl,r=await tentar1(q);
 try{
  if(r&&!FL0&&window._lumeExpl&&window._lumeExpl!==e0&&typeof window.lumeOnReply==="function"&&q.length<=160){
   var k=/^\s*deriv/i.test(q)?"d":/^\s*integr/i.test(q)?"i":/=/.test(q)&&!/=>/.test(q)?"e":"";
   if(k){var pl=_SEG[k].filter(function(x){return x!==q});var x=pl[Math.floor(Math.random()*pl.length)];window._lumeSeg=x;
    window.lumeOnReply({text:"Queres tentar uma parecida? Por exemplo: `"+x+"`. Diz \"sim\" e eu resolvo."})}
  }
 }catch(_){}
 return r;
}
async function tentar1(q){
 var _q0=q,NV=nivelModelo(),FL=NV==="flash",raciocinio=FL?function(){}:_racOrig;
 try{var _ma=/^\s*(?:abre|abrir|mostra|mostrar)\s+(?:o |a |os |as |me |-me )*(.{2,40}?)\s*[.!?]*\s*$/i.exec(q);if(_ma&&typeof window.lumeAbrirItem==="function"&&typeof window.lumeOnReply==="function"){var _no=window.lumeAbrirItem(_ma[1]);if(_no){raciocinio("Pediste para abrir «"+_no+"»; abri-o no ecrã.");window.lumeOnReply({text:"Abri «"+_no+"»."});return true}}}catch(_){}
 try{var _sr=comandoSemResposta(q);if(_sr&&typeof window.lumeOnReply==="function"){window.lumeOnReply({text:_sr});return true}}catch(_){}
 try{if(window._lumeEqCorr&&/^\s*(como (seria|ficaria|fica|se faz|faco|fa[cç]o)( a| o)?( resolu[cç][aã]o| certo)?|mostra( me)?( a)?( resolu[cç][aã]o| passo a passo)|(a )?resolu[cç][aã]o( certa| correta)?|passo a passo)\s*[?!.]*\s*$/i.test(q)){q=window._lumeEqCorr;window._lumeEqCorr=null}else if(!/\n|=/.test(q)&&q.length<60&&window._lumeEqCorr)window._lumeEqCorr=null}catch(_){}
 try{if(window._lumeExpl){if(/^\s*(como assim|explica(?:\s+me)?(?:\s+melhor|\s+por passos|\s+os passos|\s+isso|\s+isto)?|n[aã]o (?:percebi|entendi)(?:\s+nada)?|n[aã]o percebo|explica[- ]?me|porqu[eê]|por que|detalha|mais detalhes|passo a passo)\s*[?!.]*\s*$/i.test(q)&&typeof window.lumeOnReply==="function"){raciocinio("Vou explicar os passos do último exercício.");window.lumeOnReply({text:window._lumeExpl});return true}else window._lumeExpl=null}}catch(_){}
 try{var _sv=comandoSomatorio(q);if(_sv&&typeof window.lumeOnReply==="function"){raciocinio("Identifiquei um somatório: vou ver se é telescópico, polinomial ou geométrico e calcular com a fórmula certa.");window.lumeOnReply({text:_sv});return true}}catch(_){}
 try{var _fv=window.lumeFormulaResolver&&window.lumeFormulaResolver(q);if(_fv&&typeof window.lumeOnReply==="function"){raciocinio("Reconheci uma fórmula ensinada: substituo os valores (convertendo unidades) e isolo a incógnita."+(window._lumeFormulaNota?" Nota de quem a ensinou: "+window._lumeFormulaNota:""));window.lumeOnReply({text:_fv});return true}}catch(_){}
 try{var _ev2=comandoEqTrans(q);if(_ev2&&typeof window.lumeOnReply==="function"){raciocinio("Identifiquei uma equação exponencial, logarítmica ou trigonométrica: isolo a função e aplico a operação inversa, depois verifico na equação original.");window.lumeOnReply({text:_ev2});return true}}catch(_){}
 try{var _cv=comandoCramer(q);if(_cv&&typeof window.lumeOnReply==="function"){raciocinio("Identifiquei um sistema linear: calculo o determinante D e os determinantes de cada incógnita (regra de Cramer) e verifico nas equações.");window.lumeOnReply({text:_cv});return true}}catch(_){}
 try{var _nv=comandoInequacao(q);if(_nv&&typeof window.lumeOnReply==="function"){raciocinio("Identifiquei uma inequação: passo tudo para um lado, resolvo (com casos se houver módulo) e escrevo o conjunto-solução em intervalos.");window.lumeOnReply({text:_nv});return true}}catch(_){}
 try{var _lm=window.LumeLimites&&window.LumeLimites.resolver(q,FL);if(_lm&&typeof window.lumeOnReply==="function"){raciocinio(_lm.rac);if(!FL)window._lumeExpl=_lm.expl;window.lumeOnReply(_lm.html?{text:"",html:_lm.html}:{text:_lm.texto});return true}}catch(_){}
 try{var _lv=comandoLimite(q);if(_lv&&typeof window.lumeOnReply==="function"){raciocinio("Identifiquei um limite: vou substituir; se der indeterminação, fatorizo ou comparo graus, e confirmo pelos dois lados.");window.lumeOnReply({text:_lv});return true}}catch(_){}
 try{var _iv=comandoIntegral(q,FL);if(_iv&&typeof window.lumeOnReply==="function"){raciocinio("Vou escolher o método de integração (imediata, substituição ou por partes) e verificar derivando o resultado.");window.lumeOnReply({text:_iv});return true}}catch(_){}
 try{var _dv=comandoDerivada(q,FL);if(_dv&&typeof window.lumeOnReply==="function"){raciocinio("Vou identificar as regras de derivação e aplicá-las passo a passo.");window.lumeOnReply({text:_dv});return true}}catch(_){}
 try{var _cr=corrigirResolucao(q,FL);if(_cr&&typeof window.lumeOnReply==="function"){raciocinio("Vou ler cada passo e verificar se é equivalente ao anterior.");window.lumeOnReply({text:_cr});return true}}catch(_){}
 if(NV==="x"){var _nx=0;raciocinio=function(t,ms){_nx++;return _racOrig("["+_nx+"] "+t,ms)};
  try{if(typeof window.lumeOnReply==="function"&&q.length<=160){var _er=afirmacaoErrada(q);if(_er){raciocinio("Li uma afirmação e vou verificá-la antes de responder, sem concordar só por concordar.");raciocinio("Conferi a conta ou o conceito e a minha verificação "+(/^Correto/.test(_er)?"confirma":"contradiz")+" o que disseste.");window.lumeOnReply({text:_er});return true}}}catch(_){}
  raciocinio("Vou interpretar o pedido, procurar premissas falsas e só depois resolver.")}
 q=coloquial(q);
 if(!FL&&typeof window.lumeOnReply==="function"&&window.lumeTutorAtivo()){var rt=tutorResponder(q);if(rt){if(rt.etapas&&rt.etapas.length)rt.etapas.forEach(function(e,i){raciocinio(e,i===0?T_ETAPA_TESTE:undefined)});else if(rt.rac)raciocinio(rt.rac);window.lumeOnReply({text:rt.texto});if(rt.g)window.lumeOnReply({html:rt.g});return true}}
 var _vis=null;try{_vis=pedidoVisual(_q0)}catch(_){}
 if(_vis&&typeof window.lumeOnReply==="function"){raciocinio(_vis.rac);_vis.html.forEach(function(h){window.lumeOnReply({html:h})});return true}
 var DL=window.LumeDialogo;
 if(DL&&typeof window.lumeOnReply==="function"){
  var etp=window.lumeAtualizarEtapa,esp=function(t){etp&&etp(t);return Promise.resolve()};
  var rc=DL.recuperar&&DL.recuperar(q);
  if(rc){await esp("Perguntaste o que sei de ti; vou procurar na memória.");await esp(rc.achou?"Encontrei "+rc.n+(rc.n===1?" facto guardado: ":" factos guardados: ")+rc.rots+".":"Procurei na memória e ainda não há nada guardado sobre ti.");window.lumeOnReply({text:rc.resposta});return true}
  var mm=DL.memorizar&&DL.memorizar(q);
  if(mm){var mr=String(mm.rot||"").toLowerCase();await esp(mm.novo?(mm.antes?"Disseste um novo valor para «"+mr+"»; vou atualizar a memória.":"Disseste «"+mr+"»; vou guardá-lo na memória."):"Disseste «"+mr+"», mas isso já estava guardado.");await esp(mm.novo?(mm.antes?"Troquei «"+mm.antes+"» por «"+mm.val+"».":"Guardei «"+mm.val+"» em «"+mr+"»."):"Não mudei nada na memória.")}
  DL.ver(q);var rd=DL.resolver(q);if(rd&&rd.resposta){window.lumeOnReply({text:rd.resposta});return true}}
 if(typeof window.lumeOnReply==="function"&&window.LumeProjetoChat&&q.length<=4000){
  var prj=null;try{prj=await window.LumeProjetoChat.responder(q)}catch(_){}
  if(prj){(prj.etapas||[]).forEach(function(e){raciocinio(e)});window.lumeOnReply({text:prj.texto,html:prj.html||undefined});return true}
 }
 if(typeof window.lumeOnReply==="function"&&window.LumeCodigoChat&&q.length<=400){
  var cod=null;try{cod=window.LumeCodigoChat.responder(q)}catch(_){}
  if(cod){(cod.etapas||[]).forEach(function(e,i){raciocinio(e,i>=2?T_ETAPA_TESTE:undefined)});window.lumeOnReply({text:cod.texto});return true}
 }
 if(typeof window.lumeOnReply==="function"&&window.LumeFisica&&window.LumeFisica.cenario&&_q0.length<=900){
  var cen=null;try{cen=window.LumeFisica.cenario(_q0)}catch(_){}
  if(cen&&FL){if(cen.esboco)window.lumeOnReply({html:cen.esboco});window.lumeOnReply({text:cen.resumo||soResultado(cen.texto)});return true}
  if(cen){if(cen.esboco){raciocinio("Primeiro desenhei um esboço do enunciado, como se faz em Física, antes de resolver.");window.lumeOnReply({html:cen.esboco})}(cen.etapas||[]).forEach(function(e,i){raciocinio(e,i>=2?T_ETAPA_TESTE:undefined)});window.lumeOnReply({text:cen.texto});return true}
 }
 if(typeof window.lumeOnReply==="function"&&window.LumeFisica&&q.length<=700){
  var fis=null;try{fis=window.LumeFisica.analisar(q)}catch(_){}
  if(fis){
   var esb=window.LumeFisica.esboco?window.LumeFisica.esboco(fis):null;
   if(FL){var sfl=window.LumeFisica.solucao(fis);if(esb)window.lumeOnReply({html:esb.html});window.lumeOnReply({text:soResultado(sfl.texto)});return true}
   if(esb){raciocinio("Desenhei primeiro um esboço do enunciado, como se faz em Física.");window.lumeOnReply({html:esb.html})}
   if(/^(resolve|resolva|resolver)\b/.test(norm(q))){
    raciocinio("Li o exercício de Física, identifiquei os dados e o que se pede, e resolvi sozinho, com os mesmos passos e sem perguntas.");
    var sf=window.LumeFisica.solucao(fis);sf.etapas.forEach(function(e){raciocinio(e,T_ETAPA_TESTE)});
    window.lumeOnReply({text:sf.texto});return true}
   var of=window.LumeFisica.oferta(fis);
   _tutor={tipo:"fis",fis:fis,etapa:"oferta",erros:0,t:Date.now()};
   raciocinio(of.rac);window.lumeOnReply({text:"",html:of.html});return true;
  }
 }
 if(typeof window.lumeOnReply==="function"&&q.length<=140){var fmx=null;try{fmx=funcaoMatematica(q)}catch(_){}if(fmx&&fmx.q){if(FL){window.lumeOnReply({text:soResultado(tSolucaoDe(fmx.q))});return true}if(/^(resolve|resolva|resolver|calcula|calcule|calcular|determine|encontre|quais|qual|quanto|raizes|raiz)\b/.test(norm(q))){raciocinio("Pediste a resolução; resolvi sozinho, com os mesmos passos e sem perguntas.");window.lumeOnReply({text:tSolucaoDe(fmx.q)});window.lumeOnReply({html:tGraf(fmx.q)});return true}var ti=tutorIniciar(fmx);raciocinio(ti.rac);window.lumeOnReply({text:ti.texto,html:ti.html});return true}
  if(FL&&fmx&&!fmx.e&&fmx.p&&fmx.p.length){window.lumeOnReply({text:soResultado(textoConta(fmx))});return true}
  if(fmx&&((fmx.p&&fmx.p.length)||fmx.e)){raciocinio("Li o pedido como uma conta e fiz os passos em JavaScript; o chat formata a resposta.");window.lumeOnReply({text:comTestes(fmx,textoConta(fmx))});if(_estNums&&!fmx.e)window.lumeOnReply({html:tTab(_estNums)});return true}var rj=fmx&&!fmx.e?respostaSimples(fmx):null;if(rj&&FL){window.lumeOnReply({text:rj});return true}if(rj){raciocinio("Fiz a conta em JavaScript e escrevi o resultado em LaTeX.");window.lumeOnReply({text:comTestes(fmx,rj)});if(_estNums&&!fmx.e)window.lumeOnReply({html:tTab(_estNums)});return true}}
 if(typeof window.lumeOnReply==="function"){var cdet=detectarConversa(q);var conversa=gerarConversa(q);if(conversa){raciocinio(descreverConversa(cdet||{}));window.lumeOnReply({text:conversa});return true;}}
 var caps=lerCapacidades();if(!caps.length||typeof window.lumeOnReply!=="function")return false;
 var t=norm(q),m=medidores(q,t);
 /* decide pelo verbo e pelo objeto juntos: "gera" serve a varias capacidades, "gera um botao" so a uma */
 var ativos=caps.filter(function(c){return ativa(c,t,m)});
 /* em caso de empate, ganha a unica capacidade cujas condicoes (requer) se cumprem */
 if(ativos.length>1){var cumprem=ativos.filter(function(x){return cumpre(x.requer,m)});if(cumprem.length===1)ativos=cumprem}
 if(!ativos.length&&DL){
  /* camada de lingua (LUME/lingua/): antes do eco so para o que o eco nao sabe (posse, nome, pertenca...), depois dele para o resto */
  var LG=null;try{LG=DL.lingua&&DL.lingua(q)}catch(_){}
  if(LG&&LG.tipo==="prioridade"){raciocinio(LG.explicacao);DL.semPend&&DL.semPend();window.lumeOnReply({text:LG.resposta});return true}
  var cv=DL.conversar(q);if(cv){window.lumeOnReply({text:cv});return true}
  if(LG&&LG.tipo==="fallback"){raciocinio(LG.explicacao);DL.semPend&&DL.semPend();window.lumeOnReply({text:LG.resposta});return true}
 }
 if(ativos.length!==1){raciocinio(ativos.length?"Mais de uma capacidade corresponde ("+ativos.map(function(x){return "«"+(NOMES_CAP[x.nome]||x.nome)+"»"}).join(", ")+"); passei o pedido ao motor do bot para decidir.":"Nenhuma capacidade nativa corresponde ao pedido; passei-o ao motor do bot.");return false}
 var c=ativos[0];
 raciocinio(descreverCapacidade(c,t,m,caps.length));
 if(cumpre(c.requer,m)){
  raciocinio("O pedido tem tudo o que «"+(NOMES_CAP[c.nome]||c.nome)+"» precisa; a preparar a resposta.");
  var conversa=gerarConversa(q);if(conversa){window.lumeOnReply({text:conversa});return true;}
  if(c.nome==="frases"){window.lumeOnReply({text:gerarFrases(q)});return true;}
  var partes=c.resposta.split(",");if(partes[0].trim()==="rescalculo.txt"){var cj=contaPorPalavras(q);if(cj){raciocinio("Li a conta nas palavras e escrevi o resultado em LaTeX.");window.lumeOnReply({text:cj});return true}}var txt=entrada(partes[0].trim(),parseInt(partes[1],10)||1);
  if(!txt)return false;
  window.lumeOnReply({text:txt});
  return true;
 }
 var liga=/(^|\s)(e|com)(\s|$)|,/.test(t);
 if(c.aviso&&liga){
  raciocinio("O pedido junta várias coisas e «"+(NOMES_CAP[c.nome]||c.nome)+"» não cumpre as condições; avisei em vez de adivinhar.");
  var txt2=c.aviso.replace(/\{pecas\}/g,String(m.pecas)).replace(/\{lista\}/g,todasAsPecas().join(", "));
  window.lumeOnReply({text:txt2});
  return true;
 }
 return false;
}
/* Matematica em linguagem natural: converte o pedido numa expressao com funcoes da xlang-math
   (sqr, cbr, pow, factorial, gcd, lcm, median, mode, max, min, range, std, variance, sin, cos, tan,
   radians, log, log10, log2, round, hypot, PI). Devolve {f: expressao, m: texto} ou null.
   O chat avalia f no XLang (rescalculo.txt) e mostra "O resultado de m e ...". */
/* ===== Calculadora de expressoes =====
   Le contas como as pessoas escrevem: 2(2+3), [5-(7+5)-6], cos(30), 5^2, 5², x², √16, 2π, 3!, 6:2, "dois mais tres".
   Faz o parse com precedencia (parenteses, potencia, x e /, + e -), multiplicacao implicita, e devolve
   {f: expressao para a xlang-math, m: conta lida, p: passos, e: erro}. Trigonometria: graus por omissao. */
function calculadora(q){
 var s=String(q||"").toLowerCase().trim();
 if(!s||s.length>140)return null;
 s=s.replace(/^(?:por favor[, ]*)?(?:calcule|calcula|calcular|resolva|resolve|resolver|efetue|efectue|quanto\s+(?:[eé]|d[aá])|qual\s+(?:[eé]\s+)?o\s+resultado\s+d[eao]|qual\s+o\s+valor\s+d[eao]|valor\s+d[eao])\s*/,"");
 s=s.replace(/[?!=.\s]+$/,"").trim();
 if(!s||/^\d{1,4}[-\/.]\d{1,2}[-\/.]\d{1,4}$/.test(s))return null;
 s=s.replace(/raiz\s+c[uú]bica\s+(?:de\s+)?/g,"∛").replace(/raiz\s+quadrada\s+(?:de\s+)?/g,"√").replace(/\braiz\s+(?:de\s+)?/g,"√")
  .replace(/\b(seno|sen|cosseno|tangente)\s+(?:de\s+)?/g,function(a,w){return({seno:"sin ",sen:"sin ",cosseno:"cos ",tangente:"tan "})[w]})
  .replace(/\bao\s+quadrado\b/g,"²").replace(/\bao\s+cubo\b/g,"³").replace(/\belevado\s+(?:a|ao)\b/g,"^")
  .replace(/\bmultiplicad[oa]\s+por\b|\bvezes\b/g,"*").replace(/\bdividid[oa]\s+por\b|\bdividid[oa]\b/g,"/")
  .replace(/\bmais\b/g,"+").replace(/\bmenos\b/g,"-").replace(/\bpor\s+cento\b/g,"%");
 var NUM={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10};
 arq("numeros.txt").split(/\r?\n/).forEach(function(l){if(!l.trim()||l.trim().charAt(0)==="#")return;var p=l.split("|");if(p.length<2)return;var n=parseInt(p[0],10);if(!isFinite(n))return;p[1].split(",").forEach(function(w){w=norm(w);if(w)NUM[w]=n})});
 var FN={sin:"sin",sen:"sin",cos:"cos",tan:"tan",tg:"tan",asin:"asin",arcsin:"asin",acos:"acos",arccos:"acos",atan:"atan",arctan:"atan",sqrt:"sqrt",cbrt:"cbrt",ln:"ln",log:"log",log10:"log",log2:"log2",exp:"exp",abs:"abs",floor:"floor",ceil:"ceil",round:"round",min:"min",max:"max"};
 /* tokens */
 var tk=[],i=0,m;
 while(i<s.length){
  var c=s.charAt(i);
  if(/\s/.test(c)){i++;continue}
  if((m=/^\d+(?:[.,]\d+)?/.exec(s.slice(i)))){tk.push({k:"n",v:parseFloat(m[0].replace(",","."))});i+=m[0].length;continue}
  if((m=/^[a-zà-ú]+/.exec(s.slice(i)))){
   var w=m[0],nw=norm(w);i+=w.length;
   if(w==="log"&&(m=/^(?:10|2)(?!\d)/.exec(s.slice(i)))){w+=m[0];i+=m[0].length}
   if(w==="pi")tk.push({k:"c"});
   else if(FN[w])tk.push({k:"f",v:FN[w]});
   else if(NUM.hasOwnProperty(nw))tk.push({k:"n",v:NUM[nw]});
   else if(w==="x")tk.push({k:"o",v:"*"});
   else if(w==="graus"||w==="grau")tk.push({k:"u",v:"deg"});
   else if(w==="rad"||w==="radianos"||w==="radiano")tk.push({k:"u",v:"rad"});
   else return null;
   continue;
  }
  if(c==="*"&&s.charAt(i+1)==="*"){tk.push({k:"o",v:"^"});i+=2;continue}
  if((m=/^[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/.exec(s.slice(i)))){
   var sp=m[0],ng=sp.charAt(0)==="⁻",dg=(ng?sp.slice(1):sp).split("").map(function(h){return "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(h)}).join("");
   if(!dg||dg.indexOf("-")>=0)return null;
   i+=sp.length;
   if(!ng&&/^[√∛]/.test(s.slice(i))){tk.push({k:"f",v:"nroot",idx:parseInt(dg,10)});i++;continue}
   if(!ng&&(dg==="2"||dg==="3")){tk.push({k:"o",v:dg==="2"?"²":"³"});continue}
   tk.push({k:"o",v:"^"});if(ng)tk.push({k:"o",v:"-"});tk.push({k:"n",v:parseInt(dg,10)});continue;
  }
  var map={"×":"*","÷":"/",":":"/","−":"-","–":"-","[":"(","{":"(","]":")","}":")"};
  var o=map[c]||c;
  if(o==="π"){tk.push({k:"c"})}
  else if(o==="√"){tk.push({k:"f",v:"sqrt"})}
  else if(o==="∛"){tk.push({k:"f",v:"cbrt"})}
  else if(o==="°"){tk.push({k:"u",v:"deg"})}
  else if("+-*/^()!%²³;,".indexOf(o)>=0)tk.push({k:"o",v:o});
  else return null;
  i++;
 }
 /* multiplicacao implicita: 2(3+4), (1+2)(3+4), 2π, 3cos(30) */
 var tt=[];
 tk.forEach(function(b,j){
  var a=tt[tt.length-1];
  if(a){
   var fim=a.k==="n"||a.k==="c"||a.k==="u"||(a.k==="o"&&(a.v===")"||a.v==="!"||a.v==="%"||a.v==="²"||a.v==="³"));
   var ini=b.k==="c"||b.k==="f"||(b.k==="o"&&b.v==="(")||(b.k==="n"&&a.k==="o"&&a.v===")");
   if(fim&&ini)tt.push({k:"o",v:"*"});
  }
  tt.push(b);
 });
 tk=tt;
 if(!tk.length)return null;
 var pos=0;
 function peek(v){var t=tk[pos];return t&&t.k==="o"&&t.v===v}
 function bad(){throw {parse:1}}
 function pExpr(){var l=pTerm();while(peek("+")||peek("-")){var op=tk[pos++].v;l={t:"b",op:op,l:l,r:pTerm()}}return l}
 function pTerm(){var l=pUnary();while(peek("*")||peek("/")){var op=tk[pos++].v;l={t:"b",op:op,l:l,r:pUnary()}}return l}
 function pUnary(){if(peek("-")){pos++;return {t:"neg",x:pUnary()}}if(peek("+")){pos++;return pUnary()}return pPow()}
 function pPow(){var b=pPost();if(peek("^")){pos++;return {t:"b",op:"^",l:b,r:pUnary()}}return b}
 function pPost(){
  var x=pPrim();
  for(;;){
   var t=tk[pos];if(!t)break;
   if(t.k==="o"&&(t.v==="!"||t.v==="%"||t.v==="²"||t.v==="³")){pos++;x={t:"p",op:t.v,x:x}}
   else if(t.k==="u"){pos++;x={t:"u",u:t.v,x:x}}
   else break;
  }
  return x;
 }
 function pPrim(){
  var t=tk[pos++];if(!t)bad();
  if(t.k==="n")return {t:"n",v:t.v};
  if(t.k==="c")return {t:"c"};
  if(t.k==="o"&&t.v==="("){var e=pExpr();if(!peek(")"))bad();pos++;return {t:"g",x:e}}
  if(t.k==="f"){
   if(peek("(")){
    pos++;var args=[pExpr()];
    while(peek(";")||peek(",")){pos++;args.push(pExpr())}
    if(!peek(")"))bad();pos++;
    return {t:"fn",n:t.v,a:args,idx:t.idx};
   }
   if(peek("-")){pos++;return {t:"fn",n:t.v,a:[{t:"neg",x:pPost()}],sp:1,idx:t.idx}}
   return {t:"fn",n:t.v,a:[pPost()],sp:1,idx:t.idx};
  }
  bad();
 }
 var arv;
 try{arv=pExpr();if(pos!==tk.length)bad()}catch(e){if(e&&e.parse)return null;throw e}
 /* so conta como matematica se tiver pelo menos uma operacao */
 var ops=0;
 (function cont(n){if(!n)return;if(n.t==="b"||n.t==="fn"||(n.t==="p"&&n.op!=="%"))ops++;if(n.x)cont(n.x);if(n.l)cont(n.l);if(n.r)cont(n.r);if(n.a)n.a.forEach(cont)})(arv);
 if(!ops)return null;
 /* avaliacao com passos */
 function F(x){var r=Number(x.toFixed(6));if(r===0)r=0;return String(r).replace(".",",").replace("-","\u2212")}
 function S(n,v){return n.t==="c"?"π":F(v)}
 function SW(n,v){return n.t==="c"?"π":W(v)}
 function W(x){return x<0?"("+F(x)+")":F(x)}
 function SUP(k){return String(k).split("").map(function(d){return "⁰¹²³⁴⁵⁶⁷⁸⁹".charAt(+d)}).join("")}
 var SIM={"+":"+","-":"−","*":"×","/":"÷","^":"^"};
 var passos=[],notas=[];
 function Erro(t){this.msg=t}
 function lit(v){var t=String(v);return /e/i.test(t)?v.toFixed(12):t}
 function temPi(n){if(!n)return false;if(n.t==="c")return true;return temPi(n.x)||temPi(n.l)||temPi(n.r)||(n.a||[]).some(temPi)}
 function unid(n){return n&&n.t==="u"?n.u:null}
 function D(n){
  switch(n.t){
   case "n":return F(n.v);
   case "c":return "π";
   case "g":return "("+D(n.x)+")";
   case "neg":return "−"+D(n.x);
   case "u":return D(n.x)+(n.u==="deg"?"°":" rad");
   case "p":return D(n.x)+n.op;
   case "b":if(n.op==="^"&&n.r.t==="n"&&Number.isInteger(n.r.v)&&n.r.v>=0&&n.r.v<=99)return D(n.l)+SUP(n.r.v);return D(n.l)+" "+SIM[n.op]+" "+D(n.r);
   case "fn":{if(n.n==="nroot"){var a0=D(n.a[0]);return SUP(n.idx)+"√"+((n.a[0].t==="n"||n.a[0].t==="c"||n.a[0].t==="g")?a0:"("+a0+")")}var nm=({sqrt:"√",cbrt:"∛",sin:"sen",ln:"ln",log2:"log₂",log:"log"})[n.n]||n.n;var ar=n.a.map(D).join("; ");return (n.n==="sqrt"||n.n==="cbrt")?(n.a[0].t==="n"||n.a[0].t==="c"?nm+ar:nm+"("+ar+")"):nm+"("+ar+")"}
  }
 }
 function E(n){
  /* devolve {v, f} */
  switch(n.t){
   case "n":return {v:n.v,f:lit(n.v)};
   case "c":return {v:Math.PI,f:"PI()"};
   case "g":return E(n.x);
   case "u":return E(n.x);
   case "neg":{var a=E(n.x);return {v:-a.v,f:"(0-"+a.f+")"}}
   case "p":{
    var a=E(n.x),v,f;
    if(n.op==="!"){if(!(Number.isInteger(a.v)&&a.v>=0&&a.v<=20))throw new Erro("O fatorial só existe para inteiros de 0 a 20 (para valores maiores o resultado é demasiado grande).");v=1;for(var k=2;k<=a.v;k++)v*=k;f="factorial("+a.f+")"}
    else if(n.op==="%"){v=a.v/100;f="("+a.f+"/100)"}
    else{var e=n.op==="²"?2:3;v=Math.pow(a.v,e);f="pow("+a.f+","+e+")"}
    passos.push(F(a.v)+n.op+" = "+F(v));
    return {v:v,f:f};
   }
   case "b":{
    var l=E(n.l),r=E(n.r),v,f;
    if(n.op==="+"){v=l.v+r.v;f="("+l.f+"+"+r.f+")"}
    else if(n.op==="-"){v=l.v-r.v;f="("+l.f+"-"+r.f+")"}
    else if(n.op==="*"){v=l.v*r.v;f="("+l.f+"*"+r.f+")"}
    else if(n.op==="/"){if(r.v===0)throw new Erro("Não dá para dividir por zero.");v=l.v/r.v;f="("+l.f+"/"+r.f+")"}
    else{
     if(l.v===0&&r.v<0)throw new Erro("Não dá para dividir por zero.");
     v=Math.pow(l.v,r.v);
     if(!isFinite(v))throw new Erro("Não é possível calcular esta potência com números reais.");
     f="pow("+l.f+","+r.f+")";
    }
    if(!isFinite(v)||Math.abs(v)>=1e15)throw new Erro("O resultado é demasiado grande para mostrar.");
    if(n.op==="^"&&n.r.t==="n"&&Number.isInteger(r.v)&&r.v>=0&&r.v<=99)passos.push(SW(n.l,l.v)+SUP(r.v)+" = "+F(v));else passos.push(S(n.l,l.v)+" "+SIM[n.op]+" "+SW(n.r,r.v)+" = "+F(v));
    return {v:v,f:f};
   }
   case "fn":{
    var A=n.a.map(E),x=A[0].v,fx=A[0].f,nm=n.n,v,f,sh;
    var ang=nm==="sin"||nm==="cos"||nm==="tan";
    if(ang){
     var u=unid(n.a[0]),rad=u==="rad"||temPi(n.a[0]);
     if(!u&&!temPi(n.a[0])&&notas.indexOf("Assumi que os ângulos estão em graus. Para radianos escreve rad ou usa π.")<0)notas.push("Assumi que os ângulos estão em graus. Para radianos escreve rad ou usa π.");
     var xr=rad?x:x*Math.PI/180;
     if(nm==="tan"&&Math.abs(Math.cos(xr))<1e-12)throw new Erro("A tangente não existe para este ângulo.");
     v=Math[nm](xr);f=nm+"("+(rad?fx:"radians("+fx+")")+")";
     sh=({sin:"sen",cos:"cos",tan:"tan"})[nm]+"("+F(x)+(rad?" rad":"°")+")";
    }else if(nm==="asin"||nm==="acos"||nm==="atan"){
     if(nm!=="atan"&&Math.abs(x)>1)throw new Erro("O arco-"+(nm==="asin"?"seno":"cosseno")+" só existe para valores entre −1 e 1.");
     v=Math[nm](x)*180/Math.PI;f="degrees("+nm+"("+fx+"))";if(notas.indexOf("O resultado dos arcos (asin, acos, atan) está em graus.")<0)notas.push("O resultado dos arcos (asin, acos, atan) está em graus.");sh=nm+"("+F(x)+")";
    }else if(nm==="nroot"){
     var ix=n.idx;
     if(!(ix>=1))throw new Erro("O índice da raiz tem de ser um inteiro positivo.");
     if(ix%2===0&&x<0)throw new Erro("Não existe raiz de índice par de um número negativo.");
     v=ix===1?x:ix===3?Math.cbrt(x):(x<0?-Math.pow(-x,1/ix):Math.pow(x,1/ix));
     var rv=Math.round(v);if(Math.abs(v-rv)<1e-9&&Math.pow(rv,ix)===x)v=rv;
     f=ix===1?fx:ix===2?"sqr("+fx+")":ix===3?"cbr("+fx+")":(x<0?"(0-pow((0-"+fx+"),1/"+ix+"))":"pow("+fx+",1/"+ix+")");
     sh=SUP(ix)+"√"+W(x);
    }else if(nm==="sqrt"){
     if(x<0)throw new Erro("Não existe raiz quadrada real de um número negativo.");
     v=Math.sqrt(x);f="sqr("+fx+")";sh="√"+W(x);
    }else if(nm==="cbrt"){v=Math.cbrt(x);f="cbr("+fx+")";sh="∛"+W(x)}
    else if(nm==="ln"||nm==="log"||nm==="log2"){
     if(x<=0)throw new Erro("O logaritmo só existe para números positivos.");
     v=nm==="ln"?Math.log(x):nm==="log"?Math.log10(x):Math.log2(x);
     f=({ln:"log",log:"log10",log2:"log2"})[nm]+"("+fx+")";sh=({ln:"ln",log:"log",log2:"log₂"})[nm]+"("+F(x)+")";
    }else if(nm==="exp"){v=Math.exp(x);f="exp("+fx+")";sh="exp("+F(x)+")"}
    else if(nm==="abs"){v=Math.abs(x);f="max("+fx+",(0-"+fx+"))";sh="|"+F(x)+"|"}
    else if(nm==="floor"||nm==="ceil"){v=Math[nm](x);f=nm+"("+fx+")";sh=nm+"("+F(x)+")"}
    else if(nm==="round"){
     var d=A.length>1?A[1].v:0;if(!(Number.isInteger(d)&&d>=0&&d<=10))throw new Erro("Para arredondar, o número de casas deve ser um inteiro entre 0 e 10.");
     v=Math.round(x*Math.pow(10,d))/Math.pow(10,d);f=A.length>1?"round("+fx+","+A[1].f+")":"round("+fx+")";sh="arredondar("+F(x)+(A.length>1?"; "+d:"")+")";
    }else{
     var vs=A.map(function(y){return y.v});v=Math[nm].apply(null,vs);f=nm+"("+A.map(function(y){return y.f}).join(",")+")";sh=nm+"("+vs.map(F).join("; ")+")";
    }
    if(!isFinite(v)||Math.abs(v)>=1e15)throw new Erro("O resultado é demasiado grande para mostrar.");
    passos.push(sh+" = "+F(v)+((nm==="asin"||nm==="acos"||nm==="atan")?"°":""));
    return {v:v,f:f};
   }
  }
 }
 var m0=mx(D(arv)),res;
 try{res=E(arv)}catch(e){if(e instanceof Erro)return {f:"0",m:m0,p:[],e:e.msg};throw e}
 if(!isFinite(res.v))return {f:"0",m:m0,p:[],e:"Não consegui calcular esta conta."};
 var TT=null;try{TT=tTestesCalc(arv,res.v,D,F,W)}catch(e){TT=null}
 var P=passos;
 if(P.length<2&&!notas.length)return {f:res.f,m:m0,p:[],e:"",v:res.v,tt:TT};
 if(P.length>12)P=P.slice(0,6).concat(["..."],P.slice(-5));
 var n=P.length;
 P=P.map(function(t,k){return t==="..."?t:(k===0?"Primeiro: ":k===n-1?"Por fim: ":"Depois: ")+mx(t)});
 return {f:res.f,m:m0,p:P.concat(notas),e:"",tt:TT};
}
var LP=(function(){
 var SUPD="⁰¹²³⁴⁵⁶⁷⁸⁹";
 function add(a,b,sg){var r=[],n=Math.max(a.length,b.length);for(var k=0;k<n;k++)r.push((a[k]||0)+sg*(b[k]||0));return r}
 function mulp(a,b){var r=[];for(var i=0;i<a.length;i++)for(var j=0;j<b.length;j++)r[i+j]=(r[i+j]||0)+a[i]*b[j];if(r.length>9)throw "nl";return r}
 function grau(a){for(var k=a.length-1;k>0;k--)if(Math.abs(a[k])>1e-12)return k;return 0}
 function cte(a){return grau(a)===0}
 function poly(t,vars){
  t=t.replace(/[−–]/g,"-").replace(/×/g,"*").replace(/[÷:]/g,"/").replace(/,/g,".").replace(/[\[{]/g,"(").replace(/[\]}]/g,")");
  var tk=[],i=0,m,c;
  while(i<t.length){
   c=t.charAt(i);
   if(/\s/.test(c)){i++;continue}
   if((m=/^\d+(?:\.\d+)?/.exec(t.slice(i)))){tk.push({n:parseFloat(m[0])});i+=m[0].length;continue}
   if(/[a-z]/.test(c)){
    if(/[a-z]/.test(t.charAt(i+1))||(i>0&&/[a-z]/.test(t.charAt(i-1))))throw 0;
    vars[c]=1;tk.push({v:c});i++;continue}
   if((m=/^[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/.exec(t.slice(i)))){
    var sp=m[0],ng=sp.charAt(0)==="⁻",dg=(ng?sp.slice(1):sp).split("").map(function(h){return SUPD.indexOf(h)}).join("");
    if(!dg||dg.indexOf("-")>=0)throw 0;
    tk.push({o:"^"});if(ng)tk.push({o:"-"});tk.push({n:parseInt(dg,10)});i+=sp.length;continue}
   if("+-*/^()".indexOf(c)<0)throw 0;
   tk.push({o:c});i++;
  }
  var tt=[];
  tk.forEach(function(b){
   var a=tt[tt.length-1];
   if(a&&(a.n!==undefined||a.v||a.o===")")&&(b.n!==undefined||b.v||b.o==="("))tt.push({o:"*"});
   tt.push(b);
  });
  var p=0;
  function ok(o){return tt[p]&&tt[p].o===o}
  function atom(){
   var k=tt[p++];if(!k)throw 0;
   if(k.n!==undefined)return [k.n];
   if(k.v)return [0,1];
   if(k.o==="("){var r=soma();if(!ok(")"))throw 0;p++;return r}
   throw 0;
  }
  function pot(){
   var b=atom();
   if(ok("^")){
    p++;var e=unario();
    if(!cte(e))throw "nl";
    var n=e[0];
    if(cte(b)){var pv=Math.pow(b[0],n);if(!isFinite(pv))throw 0;return [pv]}
    if(!(Number.isInteger(n)&&n>=0&&n<=8))throw "nl";
    var r=[1];for(var k=0;k<n;k++)r=mulp(r,b);
    return r;
   }
   return b;
  }
  function unario(){
   if(ok("-")){p++;return unario().map(function(z){return -z})}
   if(ok("+")){p++;return unario()}
   return pot();
  }
  function termo(){
   var r=unario();
   while(ok("*")||ok("/")){
    var o=tt[p++].o,d=unario();
    if(o==="*")r=mulp(r,d);
    else{if(!cte(d))throw "nl";if(d[0]===0)throw "z";r=r.map(function(z){return z/d[0]})}
   }
   return r;
  }
  function soma(){
   var r=termo();
   while(ok("+")||ok("-")){
    var o=tt[p++].o,d=termo();
    r=add(r,d,o==="+"?1:-1);
   }
   return r;
  }
  var res=soma();if(p<tt.length)throw 0;return res;
 }
 return {poly:poly,add:add,grau:grau,cte:cte};
})();
/* Grafico de funcoes do 1.o e 2.o grau: y = 2x+1, f(x) = x²-4x+3, "grafico de x²". Devolve {svg,titulo,info,e} ou null. */
function graficoFuncao(q){
 try{
 // var t=String(q||"").toLowerCase().trim();
 var t=String(q||"").toLowerCase().trim().replace(/\s+(?:em|num|no)\s+(?:ficheiro|arquivo|p[aá]gina)\s*$/,"");
 if(!t||t.length>140)return null;
 if(/\b(seno|cosseno|tangente|sin|cos|tan|log|ln)\b/.test(t))return null;
 var pal=/^(?:por favor|pode|podes|desenha\w*|desenhe|faz|fa[cç]a|fazer|tra[cç]a\w*|mostra\w*|plot\w*|gr[aá]fico|fun[cç][aã]o|o|a|um|uma|de|da|do|me|para|com)\b[\s,]*/;
 var eq=t;
 while(pal.test(eq))eq=eq.replace(pal,"");
 eq=eq.replace(/[?!.\s]+$/,"").trim();
 if(!eq||eq.length>60)return null;
 var ERRO={e:"Só desenho gráficos de funções do 1.º e 2.º grau, como y = 2x+1 ou y = x²-4x+3."},P,vv={},ei=eq.indexOf("=");
 try{
  if(ei>=0){
   if(!/gr[aá]fico|plot|curva|par[aá]bola|esbo[cç]|represent|visualiz|fun[cç][aã]o|desenh|tra[cç]a/.test(t))return null;
   var le=eq.slice(0,ei).trim().replace(/^[fg]\s*\(\s*x\s*\)$/,"y"),ri=eq.slice(ei+1).trim();
   if(!le||!ri||ri.indexOf("=")>=0||!/\by\b/.test(le+" "+ri))return null;
   var lado=function(yv){var yy="("+yv+")";return LP.add(LP.poly(le.replace(/\by\b/g,yy),vv),LP.poly(ri.replace(/\by\b/g,yy),vv),-1)};
   var A0=lado(0),A1=lado(1),A2=lado(2),B=LP.add(A1,A0,-1),B0=B[0]||0;
   var dif=LP.add(A2,LP.add(A0,B,2),-1);
   if(LP.grau(B)>0||Math.abs(B0)<1e-12||dif.some(function(z){return Math.abs(z)>1e-9}))return ERRO;
   P=A0.map(function(z){return -z/B0+0});
  }else{
   if(!/gr[aá]fico|plot|curva|par[aá]bola|esbo[cç]|represent|visualiz|fun[cç][aã]o/.test(t))return null;
   P=LP.poly(eq,vv);
  }
 }catch(e){return e==="nl"?ERRO:null}
 var ks=Object.keys(vv);
 if(ks.length>1||(ks.length===1&&ks[0]!=="x"))return null;
 if(LP.grau(P)>2)return ERRO;
 function Z(v){return Math.abs(v)<1e-12?0:v}
 var c0=Z(P[0]||0),c1=Z(P[1]||0),c2=Z(P[2]||0),quad=c2!==0;
 function F(n){n=Math.round(n*1e4)/1e4;if(n===0)n=0;return String(n).replace(".",",").replace("-","−")}
 function ev(x){return (c2*x+c1)*x+c0}
 var roots=[],vx=0,vy=0,D=0;
 if(quad){
  D=c1*c1-4*c2*c0;if(Math.abs(D)<1e-9)D=0;
  vx=-c1/(2*c2);vy=ev(vx);
  if(D===0)roots=[vx];
  else if(D>0){var sq=Math.sqrt(D);roots=[(-c1-sq)/(2*c2),(-c1+sq)/(2*c2)].sort(function(a,b){return a-b})}
 }else if(c1!==0)roots=[-c0/c1];
 var marks=[],seen={};
 function marca(x,y,k){var key=Math.round(x*1e6)+","+Math.round(y*1e6);if(seen[key])return;seen[key]=1;marks.push({x:x,y:y,k:k})}
 if(quad)marca(vx,vy,"v");
 roots.forEach(function(r){marca(r,0,"r")});
 marca(0,c0,"i");
 var kx=[0].concat(roots);if(quad)kx.push(vx);
 var kmin=Math.min.apply(null,kx),kmax=Math.max.apply(null,kx);
 var half=Math.max((kmax-kmin)/2*1.5,3),mid=(kmin+kmax)/2,xmin=mid-half,xmax=mid+half;
 var N=80,k,ys=[0];
 for(k=0;k<=N;k++)ys.push(ev(xmin+(xmax-xmin)*k/N));
 marks.forEach(function(m){ys.push(m.y)});
 var ymin=Math.min.apply(null,ys),ymax=Math.max.apply(null,ys);
 if(ymax-ymin<1e-9)ymax=ymin+1;
 var pd=(ymax-ymin)*0.1;ymin-=pd;ymax+=pd;
 function passo(r){var b=r/5,e=Math.pow(10,Math.floor(Math.log10(b))),f=b/e;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*e}
 function eixo(a,b){var s=passo(b-a),r=[],n=Math.ceil(a/s-1e-9);for(;n*s<=b+1e-9;n++)r.push(Math.round(n*s*1e9)/1e9);return r}
 var W=300,H=260,ml=38,mr=14,mt=16,mb=28,pw=W-ml-mr,ph=H-mt-mb;
 function px(x){return Math.round((ml+(x-xmin)/(xmax-xmin)*pw)*100)/100}
 function py(y){return Math.round((H-mb-(y-ymin)/(ymax-ymin)*ph)*100)/100}
 function cl(v,a,b){return Math.max(a,Math.min(b,v))}
 var o='<rect x="0" y="0" width="300" height="260" fill="#fbfbf4" stroke="#c9ceb8"></rect>',tx=eixo(xmin,xmax),ty=eixo(ymin,ymax);
 tx.forEach(function(v){o+='<line x1="'+px(v)+'" y1="'+mt+'" x2="'+px(v)+'" y2="'+(H-mb)+'" stroke="#e3e6d3" stroke-width="1"></line>'});
 ty.forEach(function(v){o+='<line x1="'+ml+'" y1="'+py(v)+'" x2="'+(W-mr)+'" y2="'+py(v)+'" stroke="#e3e6d3" stroke-width="1"></line>'});
 o+='<line x1="'+ml+'" y1="'+py(0)+'" x2="'+(W-mr)+'" y2="'+py(0)+'" stroke="#666" stroke-width="1.5"></line><line x1="'+px(0)+'" y1="'+mt+'" x2="'+px(0)+'" y2="'+(H-mb)+'" stroke="#666" stroke-width="1.5"></line>';
 tx.forEach(function(v){if(v!==0)o+='<text x="'+px(v)+'" y="'+(py(0)+11)+'" font-size="8" fill="#555" text-anchor="middle">'+F(v)+'</text>'});
 ty.forEach(function(v){if(v!==0)o+='<text x="'+(px(0)-4)+'" y="'+(py(v)+3)+'" font-size="8" fill="#555" text-anchor="end">'+F(v)+'</text>'});
 o+='<text x="'+(W-mr)+'" y="'+(py(0)-4)+'" font-size="9" fill="#666" text-anchor="end">x</text><text x="'+(px(0)+5)+'" y="'+(mt+8)+'" font-size="9" fill="#666">y</text>';
 var pts=[];
 for(k=0;k<=N;k++){var xx=xmin+(xmax-xmin)*k/N;pts.push(px(xx)+","+py(ev(xx)))}
 o+='<polyline points="'+pts.join(" ")+'" fill="none" stroke="#2e6bd6" stroke-width="2.5" stroke-linejoin="round"></polyline>';
 marks.forEach(function(m){
  var mx=px(m.x),my=py(m.y),lx,ly,an,rot="("+F(m.x)+"; "+F(m.y)+")";
  if(m.k==="v"){lx=mx;ly=my+(c2>0?15:-8);an="middle"}
  else if(m.k==="r"){lx=mx;ly=my-7;an="middle"}
  else{lx=mx+6;ly=my+(m.y>=0?-6:12);an="start"}
  if(an==="start"&&lx>W-mr-52){lx=mx-6;an="end"}
  if(an==="middle")lx=cl(lx,ml+26,W-mr-26);
  ly=cl(ly,mt+9,H-4);
  o+='<circle cx="'+mx+'" cy="'+my+'" r="3.5" fill="#c0392b"></circle><text x="'+lx+'" y="'+ly+'" font-size="9" fill="#1d2410" text-anchor="'+an+'" stroke="#fbfbf4" stroke-width="3" paint-order="stroke">'+rot+'</text>';
 });
 var tit="";
 [[c2,"x²"],[c1,"x"],[c0,""]].forEach(function(p){
  var kk=p[0];if(kk===0)return;
  var mg=Math.abs(kk),b=p[1]===""?F(mg):(mg===1?"":F(mg))+p[1];
  tit+=tit===""?(kk<0?"−":"")+b:" "+(kk<0?"−":"+")+" "+b;
 });
 if(!tit)tit="0";
 var info=[];
 if(quad){
  info.push("Parábola com a concavidade voltada para "+(c2>0?"cima":"baixo")+" (a = "+F(c2)+")");
  info.push("Vértice: ("+F(vx)+"; "+F(vy)+")");
  info.push(D>0?"Raízes: x₁ = "+F(roots[0])+" e x₂ = "+F(roots[1]):D===0?"Raiz dupla: x = "+F(roots[0]):"Não corta o eixo x (Δ = "+F(D)+", negativo)");
 }else if(c1!==0){
  info.push("Reta "+(c1>0?"crescente":"decrescente")+" (declive m = "+F(c1)+")");
  info.push("Raiz: x = "+F(roots[0]));
 }else info.push("Função constante: y = "+F(c0));
 info.push("Corta o eixo y em (0; "+F(c0)+")");
 return {svg:o,titulo:"y = "+tit,info:info,e:"",c:[c0,c1,c2]};
 }catch(err){return null}
}
/* Equacoes do 1.o e 2.o grau com uma incognita: 2x+3=11, x²-5x+6=0, x^2=9, (x+1)^2=4, 3(x-1)=x+5 */
/* Corrige resolucoes com condicao/substituicao ("fazendo x²=a ... voltando a x²=a ... x=±1") */
function corrigirComSubst(ls,pede,FL){
 var G=LP.grau;
 function tira(a){return a.slice(0,G(a)+1)}
 function zero(a){for(var i=0;i<a.length;i++)if(Math.abs(a[i])>1e-12)return false;return true}
 function num(x){return String(Math.round(x*1e6)/1e6).replace(".",",")}
 function mono(a){a=tira(a);var c=a[a.length-1];if(Math.abs(c)<1e-12)return [0];return a.map(function(x){return x/c})}
 function equiv(a,b){if(zero(a)||zero(b))return zero(a)&&zero(b);a=mono(a);b=mono(b);if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-7)return false;return true}
 function sem(s){return s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase()}
 function uniq(a){return a.filter(function(x,i){return a.indexOf(x)===i})}
 function parse(s){
  s=s.replace(/^(?:\d+\s*[\).:-]|[-•*]|passo\s*\d+\s*[:.-]?|linha\s*\d+\s*[:.-]?)\s*/i,"").replace(/[.;,]+\s*$/,"").trim();
  if((s.match(/=/g)||[]).length>1){
   var pts=s.split(/\s*(?:\bou\b|\be\b|;|,)\s*/i),vv=null,rts=[],okm=pts.length>1;
   pts.forEach(function(q2){var m=/^([a-z])\s*=\s*(±|\+-|\+\/-)?\s*(.+)$/i.exec(q2.trim());if(!m){okm=false;return}
    if(vv&&vv!==m[1].toLowerCase())okm=false;vv=m[1].toLowerCase();
    try{var pz=LP.poly(m[3].toLowerCase(),{});if(G(pz)!==0)okm=false;else{rts.push(pz[0]);if(m[2])rts.push(-pz[0])}}catch(e){okm=false}});
   if(!okm)return null;
   var fm=[1];rts.forEach(function(r){var n2=[];fm.forEach(function(c,i){n2[i]=(n2[i]||0)-r*c;n2[i+1]=(n2[i+1]||0)+c});fm=n2});
   return {txt:s,seg:vv,pre:"",L:fm,R:[0],pm:null,lv:[vv],rv:[],rhs:"0",cv:rts};
  }
  if((s.match(/=/g)||[]).length!==1)return null;
  var p=s.split("="),left=p[0],rhs=p[1].trim().toLowerCase(),ok=null,i;
  for(i=0;i<left.length&&!ok;i++){
   if(i>0&&!/[\s\/:.…,]/.test(left.charAt(i-1)))continue;
   var seg=left.slice(i).trim().toLowerCase();if(!seg)continue;
   var lv={};try{var P=LP.poly(seg,lv);if(Object.keys(lv).length>1)continue;ok={pre:sem(left.slice(0,i)),L:P,lv:Object.keys(lv),seg:seg}}catch(e){}
  }
  if(!ok)return null;
  var pm=/^(?:±|\+-|\+\/-)\s*(.+)$/.exec(rhs),rv={},R,pmv=null;
  try{if(pm){var pv=LP.poly(pm[1],rv);if(G(pv)!==0)return null;pmv=pv[0];R=[pv[0]]}else R=LP.poly(rhs,rv)}catch(e){return null}
  return {txt:ok.seg+" = "+p[1].trim(),seg:ok.seg,pre:ok.pre,L:ok.L,R:R,pm:pmv,lv:ok.lv,rv:Object.keys(rv),rhs:rhs};
 }
 var items=[],ign=0;
 ls.forEach(function(l){var it=parse(l);if(it)items.push(it);else ign++});
 var DK=/\b(se|fazendo|fazemos|facamos|seja|considera\w*|chamando|chamemos|ponho|poe|pomos|substitu\w*|mudanca|vamos|sendo|suponha\w*|admitindo)\b/;
 var d=-1,w,X,P;
 items.forEach(function(it,k){
  if(d>=0||!DK.test(it.pre))return;
  if(it.lv.length===1&&/^[a-z]$/.test(it.rhs)&&it.lv[0]!==it.rhs&&!/^[a-z]$/.test(it.seg)){d=k;w=it.rhs;X=it.lv[0];P=it.L}
  else if(/^[a-z]$/.test(it.seg)&&it.rv.length===1&&it.rv[0]!==it.seg&&G(it.R)>0){d=k;w=it.seg;X=it.rv[0];P=it.R}
 });
 if(d<0||G(P)<1)return null;
 if(items.length<3&&!pede)return null;
 function divmod(a,b){var k=G(b),m=G(a),q=[],r=a.slice(),i,j;if(m<k)return {q:[0],r:a.slice()};
  for(i=m-k;i>=0;i--){var c=r[i+k]/b[k];q[i]=c;for(j=0;j<=k;j++)r[i+j]-=c*b[j]}
  return {q:q,r:r.slice(0,k)}}
 function compor(f){var g=[],cur=f.slice(),n=0;
  while(!zero(cur)&&n++<12){var o=divmod(cur,P);if(G(o.r)>0)return null;g.push(o.r[0]||0);cur=o.q}
  return g.length?g:[0]}
 function raizes(f){f=tira(f);var g=G(f);if(g===1)return [-f[0]/f[1]];
  if(g===2){var D=f[1]*f[1]-4*f[2]*f[0];if(D<0)return [];if(D<1e-12)return [-f[1]/(2*f[2])];return [(-f[1]-Math.sqrt(D))/(2*f[2]),(-f[1]+Math.sqrt(D))/(2*f[2])]}
  return null}
 function raizesX(wr){var h=P.slice();h[0]=(h[0]||0)-wr;var r=raizes(h);if(r)return r;
  var k=G(P),pz=P.slice(0,k).every(function(c){return Math.abs(c)<1e-12});
  if(!pz)return null;var c=(wr-P[0])/P[k];
  if(k%2===1)return [c<0?-Math.pow(-c,1/k):Math.pow(c,1/k)];
  if(c<-1e-12)return [];if(Math.abs(c)<1e-12)return [0];var v=Math.pow(c,1/k);return [-v,v]}
 function fmt(a,V){return a.length?a.map(function(v){return V+" = "+num(v)}).join("  ou  "):"nenhuma solução real"}
 function mesmo(a,b){if(a.length!==b.length)return false;a=a.slice().sort(function(x,y){return x-y});b=b.slice().sort(function(x,y){return x-y});for(var i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-6)return false;return true}
 var out=[],erro=-1,msg="",g0=null,prevW=null,prevT="",Wt=null,claim=null,claimT="",cond="substituição "+w+" = "+tira(P).map(function(c,i){return i}).length;
 var Ptxt=items[d].lv[0]===X&&!/^[a-z]$/.test(items[d].seg)?items[d].seg:items[d].rhs;
 for(var k2=0;k2<items.length;k2++){
  var it=items[k2],vs=uniq(it.lv.concat(it.rv)),n=out.length+1,tag="";
  if(k2===d){out.push(n+". `"+it.txt+"`  condição entendida: "+w+" representa "+Ptxt);continue}
  if(vs.length===2&&it.lv.length===1&&it.rv.length===1&&it.lv[0]===X&&it.rv[0]===w){
   var igual=G(it.L)===G(P)&&it.L.every(function(c,i){return Math.abs(c-(P[i]||0))<1e-9});
   if(!igual&&erro<0){erro=k2;msg="a substituição de volta devia ser `"+Ptxt+" = "+w+"`."}
   out.push(n+". `"+it.txt+"`"+(igual?"  certo (volta à variável original)":"  **erro**"));continue}
  if(vs.length===1&&vs[0]===X){
   var f=LP.add(it.L,it.R,-1);
   if(!g0){
    g0=compor(f);
    if(!g0){window._lumeEqCorr=it.txt;return "**Correção da resolução**\n\n`"+it.txt+"` não se escreve só com `"+Ptxt+"`: tem termos que não são potências dessa expressão. A substituição `"+Ptxt+" = "+w+"` não serve para esta equação.";}
    Wt=raizes(g0);out.push(n+". `"+it.txt+"`  (enunciado)");prevW=g0;prevT=it.txt;continue}
   if(it.cv){claim=uniq(it.cv.map(function(v){return Math.round(v*1e9)/1e9}));claimT=it.txt}
   else if(it.pm!==null&&/^[a-z]$/.test(it.seg)){claim=uniq([it.pm,-it.pm].map(function(v){return Math.round(v*1e9)/1e9}));claimT=it.txt}
   else if(/^[a-z]$/.test(it.seg)&&it.rv.length===0){claim=[it.R[0]];claimT=it.txt}
   else{
    var hk=G(f),ok2=hk===G(P)&&Wt;
    if(ok2){var kk=f[hk]/P[hk],cc=(P[0]||0)-(f[0]||0)/kk,fit=P.every(function(c,i){return Math.abs((f[i]||0)-kk*((i===0?c-cc:c)))<1e-7});ok2=fit&&Wt.some(function(x){return Math.abs(x-cc)<1e-6})}
    else ok2=false;
    if(!ok2&&erro<0){erro=k2;msg="esta equação não corresponde a nenhuma solução de "+w+" encontrada ("+(Wt?fmt(Wt,w):"?")+")."}
    out.push(n+". `"+it.txt+"`"+(ok2?"  certo":"  **erro**"));continue}
   out.push(n+". `"+it.txt+"`  (solução em "+X+")");continue}
  if(vs.length===1&&vs[0]===w){
   var fw=LP.add(it.L,it.R,-1);
   if(!g0){g0=fw;Wt=raizes(g0);prevW=fw;out.push(n+". `"+it.txt+"`  (enunciado)");continue}
   var ok3=equiv(prevW,fw);
   if(!ok3&&erro<0){erro=k2;msg=(G(prevW)===1&&G(fw)===1&&Math.abs(fw[1])>1e-12)?"a solução desta linha é "+w+" = "+num(-fw[0]/fw[1])+", mas a da linha anterior é "+w+" = "+num(-prevW[0]/prevW[1])+".":"este passo não é equivalente ao anterior."}
   out.push(n+". `"+it.txt+"`"+(ok3?"  certo":"  **erro**"));prevW=fw;continue}
  ign++;
 }
 var Xt=null;
 if(Wt){var acc=[],bad=false;Wt.forEach(function(wr){var rx=raizesX(wr);if(!rx)bad=true;else acc=acc.concat(rx)});if(!bad)Xt=uniq(acc.map(function(v){return Math.round(v*1e9)/1e9}))}
 var r="**Correção da resolução**\n\n"+out.join("\n")+"\n\n";
 var claimErr=claim&&Xt&&!mesmo(claim,Xt);
 if(erro>=0){
  r+="**Primeiro erro, linha "+(erro+1)+":** `"+items[erro].txt+"`, "+msg;
  if(Xt)r+="\n\n**Resposta certa:** "+fmt(Xt,X);
 }else if(claimErr){
  r+="**Erro na resposta final** (`"+claimT+"`): "+(claim.length<Xt.length?"faltam soluções.":"há soluções a mais ou erradas.")+"\n\n**Resposta certa:** "+fmt(Xt,X);
 }else{
  r+="Todos os passos estão corretos."+(Xt&&claim?" Resposta: "+fmt(Xt,X)+".":"");
 }
 if(erro>=0||claimErr){window._lumeEqCorr=items[0].txt}
 if(erro>=0||claimErr)r+=FL?"\n\nQueres só o resultado? Escreve `resolve "+items[0].txt+"`.":"\n\nQueres a resolução passo a passo? Escreve só a equação: `"+items[0].txt+"`.";
 if(ign)r+="\n\n_Ignorei "+ign+(ign===1?" linha":" linhas")+" sem equação._";
 return r;
}
/* Corrige a resolucao de uma equacao escrita pelo aluno (polinomial, uma incognita): verifica cada passo */
/* ===== Derivadas simbolicas com passos (regras: constante, potencia, soma, produto, quociente, cadeia, logaritmica, tabela) ===== */
var LD=(function(){
 var FNS={sen:"sin",sin:"sin",cos:"cos",tg:"tan",tan:"tan",cotg:"cot",cot:"cot",sec:"sec",cosec:"csc",csc:"csc",arcsen:"asin",asin:"asin",arcsin:"asin",arccos:"acos",acos:"acos",arctg:"atan",arctan:"atan",atan:"atan",senh:"sinh",sinh:"sinh",cosh:"cosh",tgh:"tanh",tanh:"tanh",ln:"ln",log:"log",exp:"exp",sqrt:"sqrt",raiz:"sqrt",abs:"abs"};
 var NOMES=Object.keys(FNS).sort(function(a,b){return b.length-a.length});
 var OKL="xyztuvwekn";
 function N(v){return {k:"n",v:v}}
 function V(n){return {k:"v",n:n}}
 function A(a){return {k:"+",a:a}}
 function M(a){return {k:"*",a:a}}
 function P(a,b){return {k:"^",a:a,b:b}}
 function Dv(a,b){return {k:"/",a:a,b:b}}
 function Fn(n,a){return {k:"f",n:n,a:a}}
 function neg(e){return M([N(-1),e])}
 function tok(t){
  t=t.toLowerCase().replace(/[−–]/g,"-").replace(/×|·/g,"*").replace(/÷/g,"/").replace(/(\d),(\d)/g,"$1.$2").replace(/[\[{]/g,"(").replace(/[\]}]/g,")").replace(/π/g,"pi");
  t=t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,function(m){return "^"+m.split("").map(function(h){return "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(h)}).join("")});
  var r=[],i=0,m;
  while(i<t.length){
   var c=t.charAt(i);
   if(/\s/.test(c)){i++;continue}
   if((m=/^\d+(?:\.\d+)?/.exec(t.slice(i)))){r.push({n:parseFloat(m[0]),adj:/[a-z]/.test(t.charAt(i+m[0].length))});i+=m[0].length;continue}
   if(/[a-z]/.test(c)){
    var run=/^[a-z]+/.exec(t.slice(i))[0];
    if(run==="pi"){r.push({v:"pi"});i+=2;continue}
    var parts=[],j=0,temF=false;
    while(j<run.length){var f=null;for(var k=0;k<NOMES.length;k++)if(run.substr(j,NOMES[k].length)===NOMES[k]){f=NOMES[k];break}
     if(f){parts.push({f:FNS[f]});j+=f.length;temF=true}else{parts.push({v:run.charAt(j)});j++}}
    if(run.length>=3){if(!temF)throw 0;parts.forEach(function(p){if(p.v&&OKL.indexOf(p.v)<0)throw 0})}
    parts.forEach(function(p){r.push(p)});i+=run.length;continue}
   if("+-*/^()".indexOf(c)<0)throw 0;
   r.push({o:c});i++;
  }
  return r;
 }
 function parse(t){
  var tk=tok(t),p=0;
  function ok(o){return tk[p]&&tk[p].o===o}
  function inicio(x){return x&&(x.n!==undefined||x.v||x.f||x.o==="(")}
  function soma(){var a=[termo()];while(ok("+")||ok("-")){var o=tk[p++].o,b=termo();a.push(o==="-"?neg(b):b)}return a.length===1?a[0]:A(a)}
  function termo(){var a=unario(),fs=[a],den=[];
   while(ok("*")||ok("/")||inicio(tk[p])){var o="*";if(ok("*")||ok("/"))o=tk[p++].o;var b=unario();if(o==="*")fs.push(b);else{a=fs.length===1?fs[0]:M(fs);fs=[Dv(a,b)]}}
   return fs.length===1?fs[0]:M(fs)}
  function unario(){if(ok("-")){p++;return neg(unario())}if(ok("+")){p++;return unario()}return pot()}
  function pot(){var b=atom();if(ok("^")){p++;var x;if(b.k==="v"&&b.n==="e"&&tk[p]&&tk[p].n!==undefined&&tk[p].adj&&tk[p+1]&&tk[p+1].v){x=M([N(tk[p].n),V(tk[p+1].v)]);p+=2}else x=unario();return P(b,x)}return b}
  function fator(){ /* argumento de funcao sem parenteses: produto de fatores ate um operador ou outra funcao */
   var fs=[pot()];
   while(inicio(tk[p])&&!tk[p].f&&tk[p].o!=="("){fs.push(pot())}
   return fs.length===1?fs[0]:M(fs)}
  function atom(){
   var k=tk[p++];if(!k)throw 0;
   if(k.n!==undefined)return N(k.n);
   if(k.v)return V(k.v);
   if(k.f){var ex=null;if(ok("^")&&tk[p+1]&&tk[p+1].n!==undefined){ex=tk[p+1].n;p+=2}
    var a;if(ok("(")){p++;a=soma();if(!ok(")"))throw 0;p++}else a=fator();
    var f=k.f==="sqrt"?P(a,Dv(N(1),N(2))):Fn(k.f,a);return ex!==null?P(f,N(ex)):f}
   if(k.o==="("){var r=soma();if(!ok(")"))throw 0;p++;return r}
   throw 0}
  var r=soma();if(p<tk.length)throw 0;return r;
 }
 function tem(e,x){switch(e.k){case"n":return false;case"v":return e.n===x;case"+":case"*":return e.a.some(function(z){return tem(z,x)});case"^":case"/":return tem(e.a,x)||tem(e.b,x);case"f":return tem(e.a,x)}}
 function eq(a,b){return pr(a,0)===pr(b,0)}
 /* ---------- simplificacao ---------- */
 function isN(e,v){return e.k==="n"&&(v===undefined||Math.abs(e.v-v)<1e-12)}
 function chave(e){return pr(e,0)}
 function S(e){
  switch(e.k){
   case"n":case"v":case"d":case"i":return e;
   case"f":{var a=S(e.a);
    if(e.n==="ln"&&a.k==="v"&&a.n==="e")return N(1);
    if(e.n==="ln"&&isN(a,1))return N(0);
    if(e.n==="exp"&&isN(a,0))return N(1);
    if((e.n==="sin"||e.n==="tan"||e.n==="asin"||e.n==="atan"||e.n==="sinh")&&isN(a,0))return N(0);
    if((e.n==="cos"||e.n==="cosh")&&isN(a,0))return N(1);
    return Fn(e.n,a)}
   case"/":{var a=S(e.a),b=S(e.b);
    if(isN(a,0))return N(0);
    if(isN(b,1))return a;
    if(isN(b))return S(M([N(1/b.v),a]));
    return S(M([a,P(b,N(-1))]))}
   case"^":{var a=S(e.a),b=S(e.b);
    if(isN(b,1))return a;
    if(isN(b,0))return N(1);
    if(isN(a,1))return N(1);
    if(isN(a)&&isN(b)){var v=Math.pow(a.v,b.v);if(isFinite(v)&&Number.isInteger(b.v))return N(v)}
    if(a.k==="^"&&isN(b)&&Number.isInteger(b.v))return S(P(a.a,M([a.b,b])));
    if(a.k==="*"&&isN(b)&&Number.isInteger(b.v))return S(M(a.a.map(function(z){return P(z,b)})));
    if(a.k==="f"&&a.n==="exp")return Fn("exp",S(M([a.a,b])));
    return P(a,b)}
   case"*":{
    var fs=[];
    (function pl(l){l.forEach(function(z){z=S(z);if(z.k==="*")pl(z.a);else fs.push(z)})})(e.a);
    var c=1,rest=[],i;
    for(i=0;i<fs.length;i++){if(isN(fs[i]))c*=fs[i].v;else rest.push(fs[i])}
    if(c===0)return N(0);
    /* fundir potencias da mesma base */
    var grupos=[],mapa={};
    rest.forEach(function(z){
     var base=z,ex=N(1);if(z.k==="^"){base=z.a;ex=z.b}
     var k=chave(base);
     if(mapa[k]===undefined){mapa[k]=grupos.length;grupos.push({b:base,e:[ex]})}else grupos[mapa[k]].e.push(ex)});
    var out=[];
    grupos.forEach(function(g){
     var ex=g.e.length===1?g.e[0]:S(A(g.e));
     var t=isN(ex,1)?g.b:isN(ex,0)?null:S(P(g.b,ex));
     if(t)out.push(t)});
    var fin=[];out.forEach(function(z){if(z.k==="*")z.a.forEach(function(w){fin.push(w)});else fin.push(z)});
    var cc=1;fin=fin.filter(function(z){if(isN(z)){cc*=z.v;return false}return true});c*=cc;
    if(!fin.length)return N(c);
    if(c!==1)fin.unshift(N(c));
    return fin.length===1?fin[0]:M(fin)}
   case"+":{
    var ts=[];
    (function pl(l){l.forEach(function(z){z=S(z);if(z.k==="+")pl(z.a);else ts.push(z)})})(e.a);
    var soma=0,gs=[],mp={};
    ts.forEach(function(z){
     if(isN(z)){soma+=z.v;return}
     var c=1,r=z;
     if(z.k==="*"&&isN(z.a[0])){c=z.a[0].v;r=z.a.length===2?z.a[1]:M(z.a.slice(1))}
     var k=chave(r);if(mp[k]===undefined){mp[k]=gs.length;gs.push({r:r,c:c})}else gs[mp[k]].c+=c});
    var out=[];
    gs.forEach(function(g){if(Math.abs(g.c)<1e-12)return;out.push(Math.abs(g.c-1)<1e-12?g.r:S(M([N(g.c),g.r]))) });
    if(Math.abs(soma)>1e-12)out.push(N(soma));
    if(!out.length)return N(0);
    return out.length===1?out[0]:A(out)}
  }
 }
 /* ---------- derivada com passos ---------- */
 function nomePT(f){return {lnabs:"lnabs",sin:"sen",cos:"cos",tan:"tg",cot:"cotg",sec:"sec",csc:"cosec",asin:"arcsen",acos:"arccos",atan:"arctg",sinh:"senh",cosh:"cosh",tanh:"tgh",ln:"ln",log:"log",exp:"exp"}[f]||f}
 function dtab(fn,u){
  switch(fn){
   case"sin":return Fn("cos",u);
   case"cos":return neg(Fn("sin",u));
   case"tan":return P(Fn("cos",u),N(-2));
   case"cot":return neg(P(Fn("sin",u),N(-2)));
   case"sec":return M([Fn("sec",u),Fn("tan",u)]);
   case"csc":return neg(M([Fn("csc",u),Fn("cot",u)]));
   case"asin":return P(A([N(1),neg(P(u,N(2)))]),N(-0.5));
   case"acos":return neg(P(A([N(1),neg(P(u,N(2)))]),N(-0.5)));
   case"atan":return P(A([N(1),P(u,N(2))]),N(-1));
   case"sinh":return Fn("cosh",u);
   case"cosh":return Fn("sinh",u);
   case"tanh":return P(Fn("cosh",u),N(-2));
   case"ln":case"lnabs":return P(u,N(-1));
   case"log":return P(M([u,Fn("ln",N(10))]),N(-1));
   case"exp":return Fn("exp",u);
  }
  throw 0}
 function D(e,x,st){
  function reg(t,extra){if(st.length<14)st.push({r:t,x:extra||""})}
  var s=function(z){return tx(S(z))};
  switch(e.k){
   case"n":return N(0);
   case"v":return N(e.n===x?1:0);
   case"+":{if(!tem(e,x))return N(0);if(e.a.length>1)reg("Regra da soma","derivar termo a termo");return A(e.a.map(function(z){return D(z,x,st)}))}
   case"*":{
    if(!tem(e,x))return N(0);
    var dep=e.a.filter(function(z){return tem(z,x)}),cons=e.a.filter(function(z){return !tem(z,x)});
    if(dep.length===1&&cons.length){
     if(!(cons.length===1&&isN(cons[0],-1)))reg("Regra do múltiplo constante","a constante $"+s(M(cons))+"$ fica fora da derivada");
     return M(cons.concat([D(dep[0],x,st)]))}
    if(e.a.length===2)reg("Regra do produto","$(uv)'=u'v+uv'$, com $u="+s(e.a[0])+"$ e $v="+s(e.a[1])+"$");
    else reg("Regra do produto","derivar um fator de cada vez e somar");
    return A(e.a.map(function(z,i){return M(e.a.map(function(w,j){return i===j?D(w,x,st):w}))}))}
   case"/":{
    if(!tem(e,x))return N(0);
    if(!tem(e.b,x)){reg("Divisão por constante","$"+s(e.b)+"$ não depende de $"+x+"$");return Dv(D(e.a,x,st),e.b)}
    if(!tem(e.a,x)){reg("Regra do quociente (numerador constante)","$\\left(\\frac{c}{v}\\right)'=-\\frac{c\\,v'}{v^2}$");return neg(Dv(M([e.a,D(e.b,x,st)]),P(e.b,N(2))))}
    reg("Regra do quociente","$\\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^2}$, com $u="+s(e.a)+"$ e $v="+s(e.b)+"$");
    return Dv(A([M([D(e.a,x,st),e.b]),neg(M([e.a,D(e.b,x,st)]))]),P(e.b,N(2)))}
   case"^":{
    if(!tem(e,x))return N(0);
    var bx=tem(e.a,x),ex=tem(e.b,x);
    if(bx&&!ex){
     var n=e.b,simples=e.a.k==="v";
     reg(simples?"Regra da potência":"Regra da potência com cadeia",simples?"$(x^n)'=n\\,x^{n-1}$":"$(u^n)'=n\\,u^{n-1}\\,u'$, com $u="+s(e.a)+"$");
     var d=M([n,P(e.a,A([n,N(-1)]))]);
     return simples?d:M([d,D(e.a,x,st)])}
    if(!bx&&ex){
     if(e.a.k==="v"&&e.a.n==="e"){reg("Exponencial de base e","$(e^u)'=e^u\\,u'$");return M([e,D(e.b,x,st)])}
     reg("Exponencial","$(a^u)'=a^u\\,\\ln a\\,u'$");
     return M([e,Fn("ln",e.a),D(e.b,x,st)])}
    reg("Derivação logarítmica","$(u^v)'=u^v\\left(v'\\ln u+\\dfrac{v\\,u'}{u}\\right)$, com $u="+s(e.a)+"$ e $v="+s(e.b)+"$");
    return M([e,A([M([D(e.b,x,st),Fn("ln",e.a)]),Dv(M([e.b,D(e.a,x,st)]),e.a)])])}
   case"f":{
    if(!tem(e,x))return N(0);
    var u=e.a,du=D(u,x,st),fn=e.n,d=dtab(fn,u),cs=u.k==="v";
    var gen=dtab(fn,V("u")),F0=fn==="exp"?Fn("exp",V("u")):Fn(fn,V("u"));
    reg(cs?"Derivada tabelada":"Regra da cadeia","$("+tex(F0)+")'="+tex(S(gen))+(cs?"":"\\,u'")+"$"+(cs?"":", com $u="+s(u)+"$"));
    return cs?d:M([d,du])}
  }
 }
 /* ---------- impressao em LaTeX ---------- */
 function fr(v){
  if(Number.isInteger(v))return null;
  for(var q=2;q<=1000;q++){var p=Math.round(v*q);if(Math.abs(v-p/q)<1e-10)return [p,q]}
  return null}
 function num(v){
  var f=fr(v);if(f)return (f[0]<0?"-":"")+"\\frac{"+Math.abs(f[0])+"}{"+f[1]+"}";
  var s=String(Math.round(v*1e6)/1e6).replace(".","{,}");return s}
 function par(s){return "\\left("+s+"\\right)"}
 function pr(e,m){return tex(e)}
 function tx(e){return tex(e)}
 function neg1(e){return e.k==="*"&&isN(e.a[0])&&e.a[0].v<0||isN(e)&&e.v<0}
 function tex(e){
  switch(e.k){
   case"d":return "\\left("+tex(e.a)+"\\right)'";
   case"i":return "\\int "+tex(e.a)+"\\,d"+e.x;
   case"n":return num(e.v);
   case"v":return e.n==="pi"?"\\pi":e.n;
   case"f":{if(e.n==="exp")return "e^{"+tex(e.a)+"}";if(e.n==="lnabs")return "\\ln\\left|"+tex(e.a)+"\\right|";var nm=nomePT(e.n),a=tex(e.a);return (["cos","ln","log"].indexOf(nm)>=0?"\\"+nm:"\\operatorname{"+nm+"}")+"("+a+")"}
   case"/":return "\\frac{"+tex(e.a)+"}{"+tex(e.b)+"}";
   case"^":{
    var b=e.a,x=e.b;
    if(isN(x)&&x.v<0)return "\\frac{1}{"+tex(isN(x,-1)?b:P(b,N(-x.v)))+"}";
    if(isN(x)&&Math.abs(x.v-0.5)<1e-12)return "\\sqrt{"+tex(b)+"}";
    if(b.k==="v"&&b.n==="e")return "e^{"+tex(x)+"}";
    if(b.k==="f"&&isN(x)&&Number.isInteger(x.v)&&x.v>0){var t=tex(b),i=t.indexOf("(");return t.slice(0,i)+"^{"+x.v+"}"+t.slice(i)}
    var bs=tex(b);if(b.k==="+"||b.k==="*"||b.k==="/"||b.k==="^"||b.k==="f"||(isN(b)&&(b.v<0||!Number.isInteger(b.v))))bs=par(bs);
    return bs+"^{"+tex(x)+"}"}
   case"+":{var o="";e.a.forEach(function(z,i){
     if(i===0){o+=tex(z);return}
     if(neg1(z)){var p=S(M([N(-1),z]));o+=" - "+(p.k==="+"?par(tex(p)):tex(p))}else o+=" + "+tex(z)});return o}
   case"*":{
    var c=1,fs=e.a.slice();if(isN(fs[0])){c=fs[0].v;fs=fs.slice(1)}
    var nu=[],de=[];
    fs.forEach(function(z){if(z.k==="^"&&isN(z.b)&&z.b.v<0){de.push(isN(z.b,-1)?z.a:P(z.a,N(-z.b.v)))}else nu.push(z)});
    var f=fr(Math.abs(c));if(f){c=(c<0?-1:1)*f[0];if(f[1]!==1)de.unshift(N(f[1]))}
    function prod(l,sinal){
     var o=sinal?"-":"";
     l.forEach(function(z,i){var t=tex(z);if(z.k==="+")t=par(t);
      if(i>0&&/^[\d]/.test(t))o+="\\cdot ";
      o+=t});return o}
    var sg=c<0,ac=Math.abs(c),nl=nu.slice();
    if(ac!==1||!nl.length)nl.unshift(N(ac));
    var nt=prod(nl,false);if(nu.length===1&&ac===1&&nu[0].k==="+")nt=tex(nu[0]);
    if(!de.length)return (sg?"-":"")+nt;
    var dt=de.length===1?(de[0].k==="+"?tex(de[0]):tex(de[0])):prod(de,false);
    return (sg?"-":"")+"\\frac{"+(nu.length||ac!==1?nt:"1")+"}{"+dt+"}"}
  }
 }
 function Dn(z){return {k:"d",a:z}}
 function mapD(e,fn){
  switch(e.k){case"n":case"v":return e;case"d":return fn(e.a);
   case"+":case"*":return {k:e.k,a:e.a.map(function(z){return mapD(z,fn)})};
   case"^":case"/":return {k:e.k,a:mapD(e.a,fn),b:mapD(e.b,fn)};
   case"f":return Fn(e.n,mapD(e.a,fn))}}
 function temD(e){switch(e.k){case"d":return true;case"n":case"v":return false;case"+":case"*":return e.a.some(temD);case"^":case"/":return temD(e.a)||temD(e.b);case"f":return temD(e.a)}}
 function d1(u,x){
  var dd=function(z){return !tem(z,x)?N(0):(z.k==="v"?N(1):Dn(z))};
  if(!tem(u,x))return N(0);
  switch(u.k){
   case"v":return N(1);
   case"+":return A(u.a.map(dd));
   case"*":{
    var dep=u.a.filter(function(z){return tem(z,x)}),cons=u.a.filter(function(z){return !tem(z,x)});
    if(cons.length)return M(cons.concat([dd(dep.length===1?dep[0]:M(dep))]));
    return A(u.a.map(function(z,i){return M(u.a.map(function(w,j){return i===j?dd(w):w}))}))}
   case"/":
    if(!tem(u.b,x))return Dv(dd(u.a),u.b);
    if(!tem(u.a,x))return Dv(M([N(-1),u.a,dd(u.b)]),P(u.b,N(2)));
    return Dv(A([M([dd(u.a),u.b]),M([N(-1),u.a,dd(u.b)])]),P(u.b,N(2)));
   case"^":{
    var bx=tem(u.a,x),ex=tem(u.b,x),pw=function(b,n){return n.k==="n"&&n.v===1?b:P(b,n)};
    if(bx&&!ex){var n1=u.b.k==="n"?N(u.b.v-1):A([u.b,N(-1)]),core=M([u.b,pw(u.a,n1)]);return u.a.k==="v"?core:M([core,dd(u.a)])}
    if(!bx&&ex){var base=u.a.k==="v"&&u.a.n==="e"?[u]:[u,Fn("ln",u.a)];return M(base.concat([dd(u.b)]))}
    return M([u,A([M([dd(u.b),Fn("ln",u.a)]),Dv(M([u.b,dd(u.a)]),u.a)])])}
   case"f":{var g=dtab(u.n,u.a);return u.a.k==="v"?g:M([g,dd(u.a)])}
  }}
 function linhasDeriv(e,x,ordem){
  var L=[],cur=e,pl=["","'","''","'''"],nm=function(k){return "f"+pl[k]+"("+x+")"};
  L.push(nm(0)+"&="+tex(e));
  for(var o=1;o<=ordem;o++){
   var c=Dn(cur);L.push(nm(o)+"&="+tex(c));
   var g=0;
   while(temD(c)&&g++<10){c=mapD(c,function(a){return d1(a,x)});L.push(nm(o)+"&="+tex(c))}
   var fin=S(c);if(tex(fin)!==tex(c))L.push(nm(o)+"&="+tex(fin));
   cur=fin}
  return L}
 /* ---------- avaliacao numerica (para verificar) ---------- */
 var EV={abs:Math.abs,sin:Math.sin,cos:Math.cos,tan:Math.tan,cot:function(x){return 1/Math.tan(x)},sec:function(x){return 1/Math.cos(x)},csc:function(x){return 1/Math.sin(x)},asin:Math.asin,acos:Math.acos,atan:Math.atan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,ln:Math.log,lnabs:function(x){return Math.log(Math.abs(x))},log:Math.log10,exp:Math.exp};
 function ev(e,env){
  switch(e.k){
   case"n":return e.v;
   case"v":return e.n==="e"?Math.E:e.n==="pi"?Math.PI:env[e.n]!==undefined?env[e.n]:1.3;
   case"+":return e.a.reduce(function(s,z){return s+ev(z,env)},0);
   case"*":return e.a.reduce(function(s,z){return s*ev(z,env)},1);
   case"/":return ev(e.a,env)/ev(e.b,env);
   case"^":return Math.pow(ev(e.a,env),ev(e.b,env));
   case"f":return EV[e.n](ev(e.a,env));
  }
 }
 function vars(e,o){o=o||{};if(e.k==="v"&&e.n!=="e"&&e.n!=="pi")o[e.n]=1;else if(e.a)(Array.isArray(e.a)?e.a:[e.a]).forEach(function(z){vars(z,o)});if(e.b)vars(e.b,o);return o}
 /* devolve {orig,res,passos,x} ou null */
 function derivar(txt,x,ordem){
  var e=parse(txt),vs=Object.keys(vars(e));
  if(!x)x=vs.indexOf("x")>=0?"x":vs[0];
  if(!x||!tem(e,x)&&vs.length===0)return null;
  var st=[],cur=e,res=[],ult=null;
  for(var o=0;o<(ordem||1);o++){
   var d=S(D(cur,x,o===0?st:[]));res.push(d);cur=d}
  /* verificacao numerica contra diferencas finitas da expressao original (so 1.a ordem) */
  var bom=0,tot=0;
  for(var i=0;i<8;i++){
   var env={};vs.forEach(function(v){env[v]=0.4+Math.random()*1.6});
   var h=1e-5,e1=Object.assign({},env),e2=Object.assign({},env);e1[x]=env[x]+h;e2[x]=env[x]-h;
   var num=(ev(e,e1)-ev(e,e2))/(2*h),val=ev(res[0],env);
   if(isFinite(num)&&isFinite(val)){tot++;if(Math.abs(num-val)<=1e-4*(1+Math.abs(num)))bom++}}
  if(tot<3||bom<tot)return null;
  return {orig:e,res:res,passos:st,x:x,vs:vs,tex:tex,S:S,ev:ev};
 }
 /* ---------- integrais ---------- */
 function sameK(a,b){return tex(S(a))===tex(S(b))}
 function isPoly(e,x){switch(e.k){case"n":return true;case"v":return e.n===x;case"+":case"*":return e.a.every(function(z){return isPoly(z,x)});case"^":return isPoly(e.a,x)&&e.b.k==="n"&&Number.isInteger(e.b.v)&&e.b.v>=0;case"/":return isPoly(e.a,x)&&e.b.k==="n"&&e.b.v!==0;default:return false}}
 function coefs(e,x){
  if(!isPoly(e,x))return null;
  var n=6,A2=[],b=[],i,j,env={};
  for(i=0;i<n;i++){env[x]=i;var row=[];for(j=0;j<n;j++)row.push(Math.pow(i,j));A2.push(row);b.push(ev(e,env))}
  for(i=0;i<n;i++){var p=i;for(j=i+1;j<n;j++)if(Math.abs(A2[j][i])>Math.abs(A2[p][i]))p=j;var t=A2[i];A2[i]=A2[p];A2[p]=t;t=b[i];b[i]=b[p];b[p]=t;
   for(j=i+1;j<n;j++){var f=A2[j][i]/A2[i][i];for(var k=i;k<n;k++)A2[j][k]-=f*A2[i][k];b[j]-=f*b[i]}}
  var c=[];for(i=n-1;i>=0;i--){var s=b[i];for(j=i+1;j<n;j++)s-=A2[i][j]*c[j];c[i]=s/A2[i][i]}
  c=c.map(function(v){return Math.abs(v-Math.round(v*1e6)/1e6)<1e-8?Math.round(v*1e6)/1e6:v});
  env[x]=7.3;var s2=0;for(i=n-1;i>=0;i--)s2=s2*7.3+c[i];if(Math.abs(s2-ev(e,env))>1e-6*(1+Math.abs(s2)))return null;
  while(c.length>1&&Math.abs(c[c.length-1])<1e-12)c.pop();
  return c}
 function lin(e,x){var c=coefs(e,x);return c&&c.length===2&&Math.abs(c[1])>1e-12?{a:c[1],b:c[0]}:null}
 function subst(e,uK,rep){
  if(e.k!=="n"&&e.k!=="v"&&tex(S(e))===uK)return rep;
  switch(e.k){case"n":case"v":return e;
   case"+":case"*":return {k:e.k,a:e.a.map(function(z){return subst(z,uK,rep)})};
   case"^":case"/":return {k:e.k,a:subst(e.a,uK,rep),b:subst(e.b,uK,rep)};
   case"f":return Fn(e.n,subst(e.a,uK,rep))}}
 function substV(e,nm,rep){switch(e.k){case"n":return e;case"v":return e.n===nm?rep:e;
   case"+":case"*":return {k:e.k,a:e.a.map(function(z){return substV(z,nm,rep)})};
   case"^":case"/":return {k:e.k,a:substV(e.a,nm,rep),b:substV(e.b,nm,rep)};
   case"f":return Fn(e.n,substV(e.a,nm,rep))}}
 function subtrees(e,o){if(e.k==="n"||e.k==="v")return o;o.push(e);if(e.k==="+"||e.k==="*")e.a.forEach(function(z){subtrees(z,o)});else if(e.k==="^"||e.k==="/"){subtrees(e.a,o);subtrees(e.b,o)}else if(e.k==="f")subtrees(e.a,o);return o}
 function expandE(e){
  switch(e.k){case"n":case"v":return e;
   case"+":return A(e.a.map(expandE));
   case"f":return Fn(e.n,expandE(e.a));
   case"/":return Dv(expandE(e.a),expandE(e.b));
   case"^":{var b=expandE(e.a);if(b.k==="+"&&e.b.k==="n"&&Number.isInteger(e.b.v)&&e.b.v>=2&&e.b.v<=6){var r=b;for(var i=1;i<e.b.v;i++)r=expandE(M([r,b]));return r}return P(b,e.b)}
   case"*":{var fs=e.a.map(expandE),r=[fs[0]];
    for(var i=1;i<fs.length;i++){var nx=[];(r[0].k==="+"?r[0].a:[r[0]]).forEach(function(p){(fs[i].k==="+"?fs[i].a:[fs[i]]).forEach(function(q){nx.push(M([p,q]))})});r=[nx.length===1?nx[0]:A(nx)]}
    return r[0]}}}
 function rk(e,x){ /* ordem LIATE */
  if(e.k==="f"){if(e.n==="ln"||e.n==="log")return 1;if(e.n==="asin"||e.n==="acos"||e.n==="atan")return 2;if(e.n==="exp")return 5;return 4}
  if(e.k==="^"){if(e.a.k==="v"&&e.a.n==="e")return 5;if(!tem(e.a,x)&&tem(e.b,x))return 5;if(e.a.k==="f")return rk(e.a,x);return 3}
  return 3}
 function nm(f){return nomePT(f)}
 var NI=0;
 function I(e,x,st,d){
  if(d>5||++NI>400)return null;
  e=S(e);
  function reg(t,xx){if(st.length<16)st.push({r:t,x:xx||""})}
  var s=function(z){return "$"+tex(S(z))+"$"};
  if(!tem(e,x)){reg("Integral de uma constante","$\\int c\\,dx=cx$");return S(M([e,V(x)]))}
  if(e.k==="+"){reg("Linearidade","integrar termo a termo");var r=[];for(var i=0;i<e.a.length;i++){var z=I(e.a[i],x,st,d+1);if(!z)return null;r.push(z)}return A(r)}
  if(e.k==="*"){
   var dep=e.a.filter(function(z){return tem(z,x)}),cons=e.a.filter(function(z){return !tem(z,x)});
   if(cons.length&&dep.length===1){reg("Constante fora do integral","$\\int c\\,f\\,dx=c\\int f\\,dx$, com $c="+tex(S(M(cons)))+"$");var z=I(dep[0],x,st,d+1);return z?M(cons.concat([z])):null}
  }
  var r=tabela(e,x,st,d,reg);if(r)return r;
  r=porSubst(e,x,st,d,reg);if(r)return r;
  r=porPartes(e,x,st,d,reg);if(r)return r;
  var ex=S(expandE(e));if(tex(ex)!==tex(e)){var st2=[],z2=I(ex,x,st2,d+1);if(z2){reg("Desenvolver","multiplicar para obter uma soma de termos simples: $"+tex(ex).replace(/u\d+_/g,"u")+"$");st2.forEach(function(p){st.push(p)});return z2}}
  return null}
 function tabela(e,x,st,d,reg){
  var l;
  if(e.k==="v"&&e.n===x){reg("Integral imediata","$\\int x\\,dx=\\frac{x^2}{2}$");return S(M([N(0.5),P(V(x),N(2))]))}
  if(e.k==="^"){
   var b=e.a,n=e.b;
   if(n.k==="n"&&(l=lin(b,x))){
    if(Math.abs(n.v+1)<1e-12){reg("Integral imediata","$\\int \\frac{1}{u}\\,du=\\ln|u|$"+(Math.abs(l.a-1)<1e-12?"":", dividindo por $"+tex(N(l.a))+"$ (derivada de $"+tex(S(b))+"$)"));return S(M([N(1/l.a),Fn("lnabs",b)]))}
    reg("Integral imediata (potência)","$\\int u^n\\,du=\\frac{u^{n+1}}{n+1}$"+(Math.abs(l.a-1)<1e-12&&b.k==="v"?"":", com $u="+tex(S(b))+"$ e dividindo por "+tex(N(l.a))));
    return S(M([N(1/(l.a*(n.v+1))),P(b,N(n.v+1))]))}
   if(!tem(b,x)&&(l=lin(n,x))){
    if(b.k==="v"&&b.n==="e"){reg("Integral imediata (exponencial)","$\\int e^u\\,du=e^u$");return S(M([N(1/l.a),e]))}
    reg("Integral imediata (exponencial)","$\\int a^u\\,du=\\frac{a^u}{\\ln a}$");return S(M([N(1/l.a),P(b,n),P(Fn("ln",b),N(-1))]))}
   if(b.k==="f"&&n.k==="n"&&(l=lin(b.a,x))){
    var u=b.a,f=b.n,k=n.v;
    if(k===2&&f==="sin"){reg("Identidade trigonométrica","$\\operatorname{sen}^2u=\\frac{1-\\cos 2u}{2}$");return S(M([N(1/l.a),A([M([N(0.5),u]),M([N(-0.25),Fn("sin",M([N(2),u]))])])]))}
    if(k===2&&f==="cos"){reg("Identidade trigonométrica","$\\cos^2u=\\frac{1+\\cos 2u}{2}$");return S(M([N(1/l.a),A([M([N(0.5),u]),M([N(0.25),Fn("sin",M([N(2),u]))])])]))}
    if(k===2&&f==="tan"){reg("Identidade trigonométrica","$\\operatorname{tg}^2u=\\sec^2u-1$");return S(M([N(1/l.a),A([Fn("tan",u),neg(u)])]))}
    if(k===-2&&f==="cos"){reg("Integral imediata","$\\int \\sec^2u\\,du=\\operatorname{tg}u$");return S(M([N(1/l.a),Fn("tan",u)]))}
    if(k===-2&&f==="sin"){reg("Integral imediata","$\\int \\operatorname{cosec}^2u\\,du=-\\operatorname{cotg}u$");return S(M([N(-1/l.a),Fn("cot",u)]))}
    if((f==="sin"||f==="cos")&&Number.isInteger(k)&&k>=3&&k<=8){
     reg("Fórmula de redução","$\\int \\operatorname{"+(f==="sin"?"sen":"cos")+"^n}u\\,du="+(f==="sin"?"-":"")+"\\frac{"+(f==="sin"?"\\cos u\\,\\operatorname{sen}^{n-1}u":"\\operatorname{sen}u\\,\\cos^{n-1}u")+"}{n}+\\frac{n-1}{n}\\int "+(f==="sin"?"\\operatorname{sen}":"\\cos")+"^{n-2}u\\,du$");
     var rest=I(P(Fn(f,u),N(k-2)),x,[],d+1);if(!rest)return null;
     var t1=f==="sin"?neg(M([Fn("cos",u),P(Fn("sin",u),N(k-1))])):M([Fn("sin",u),P(Fn("cos",u),N(k-1))]);
     return S(M([N(1/l.a),A([M([N(1/k),t1]),M([N((k-1)/k),M([N(l.a),rest])])])]))}
   }
  }
  if(e.k==="f"&&(l=lin(e.a,x))){
   var u=e.a,a1=l.a,sc=function(z){return S(M([N(1/a1),z]))},why=function(t,f2){reg("Integral imediata",f2+(Math.abs(a1-1)<1e-12?"":", dividindo por $"+tex(N(a1))+"$"))};
   switch(e.n){
    case"sin":why(0,"$\\int \\operatorname{sen}u\\,du=-\\cos u$");return sc(neg(Fn("cos",u)));
    case"cos":why(0,"$\\int \\cos u\\,du=\\operatorname{sen}u$");return sc(Fn("sin",u));
    case"tan":why(0,"$\\int \\operatorname{tg}u\\,du=-\\ln|\\cos u|$");return sc(neg(Fn("lnabs",Fn("cos",u))));
    case"cot":why(0,"$\\int \\operatorname{cotg}u\\,du=\\ln|\\operatorname{sen}u|$");return sc(Fn("lnabs",Fn("sin",u)));
    case"sec":why(0,"$\\int \\sec u\\,du=\\ln|\\sec u+\\operatorname{tg}u|$");return sc(Fn("lnabs",A([Fn("sec",u),Fn("tan",u)])));
    case"csc":why(0,"$\\int \\operatorname{cosec}u\\,du=-\\ln|\\operatorname{cosec}u+\\operatorname{cotg}u|$");return sc(neg(Fn("lnabs",A([Fn("csc",u),Fn("cot",u)]))));
    case"sinh":why(0,"$\\int \\operatorname{senh}u\\,du=\\cosh u$");return sc(Fn("cosh",u));
    case"cosh":why(0,"$\\int \\cosh u\\,du=\\operatorname{senh}u$");return sc(Fn("sinh",u));
    case"tanh":why(0,"$\\int \\operatorname{tgh}u\\,du=\\ln\\cosh u$");return sc(Fn("ln",Fn("cosh",u)));
    case"exp":why(0,"$\\int e^u\\,du=e^u$");return sc(Fn("exp",u));
    case"ln":why(0,"$\\int \\ln u\\,du=u\\ln u-u$");return sc(A([M([u,Fn("ln",u)]),neg(u)]));
    case"atan":why(0,"$\\int \\operatorname{arctg}u\\,du=u\\operatorname{arctg}u-\\tfrac12\\ln(1+u^2)$");return sc(A([M([u,Fn("atan",u)]),M([N(-0.5),Fn("ln",A([N(1),P(u,N(2))]))])]));
    case"asin":why(0,"$\\int \\operatorname{arcsen}u\\,du=u\\operatorname{arcsen}u+\\sqrt{1-u^2}$");return sc(A([M([u,Fn("asin",u)]),P(A([N(1),neg(P(u,N(2)))]),N(0.5))]));
    case"acos":why(0,"$\\int \\operatorname{arccos}u\\,du=u\\operatorname{arccos}u-\\sqrt{1-u^2}$");return sc(A([M([u,Fn("acos",u)]),neg(P(A([N(1),neg(P(u,N(2)))]),N(0.5)))]));
   }
  }
  /* e^(ax) * sen(bx) ou cos(bx): por partes duas vezes (integral ciclico) */
  if(e.k==="*"&&e.a.length===2){
   var ef=null,tf=null;e.a.forEach(function(z){if(z.k==="f"&&(z.n==="sin"||z.n==="cos"))tf=z;else if(z.k==="^"&&z.a.k==="v"&&z.a.n==="e")ef=z;else if(z.k==="f"&&z.n==="exp")ef=P(V("e"),z.a)});
   if(ef&&tf){var la=lin(ef.b,x),lb=lin(tf.a,x);
    if(la&&lb&&Math.abs(la.b)<1e-12&&Math.abs(lb.b)<1e-12){var aa=la.a,bb=lb.a,dd=aa*aa+bb*bb;
     reg("Por partes duas vezes (integral cíclico)","Ao integrar por partes duas vezes, o integral original reaparece; passa-se para o 1.º membro e resolve-se: $\\int e^{ax}\\operatorname{sen}bx\\,dx=\\frac{e^{ax}(a\\operatorname{sen}bx-b\\cos bx)}{a^2+b^2}$");
     var rr=tf.n==="sin"?A([M([N(aa),Fn("sin",tf.a)]),M([N(-bb),Fn("cos",tf.a)])]):A([M([N(aa),Fn("cos",tf.a)]),M([N(bb),Fn("sin",tf.a)])]);
     return S(M([N(1/dd),ef,rr]))}}}
  /* racionais com denominador do 2.o grau: (px+q)/(ax²+bx+c) */
  var num=null,den=null;
  if(e.k==="^"&&e.b.k==="n"&&e.b.v===-1){num=[1];den=coefs(e.a,x)}
  else if(e.k==="*"){var neg1f=e.a.filter(function(z){return z.k==="^"&&z.b.k==="n"&&Number.isInteger(z.b.v)&&z.b.v<0&&tem(z.a,x)&&isPoly(z.a,x)}),oth=e.a.filter(function(z){return neg1f.indexOf(z)<0});
   if(neg1f.length&&oth.every(function(z){return isPoly(z,x)})){
    var dd=[1];neg1f.forEach(function(z){var cz=coefs(z.a,x);for(var q3=0;q3<-z.b.v;q3++){var nx2=[];for(var i3=0;i3<dd.length;i3++)for(var j3=0;j3<cz.length;j3++)nx2[i3+j3]=(nx2[i3+j3]||0)+dd[i3]*cz[j3];dd=nx2}});
    den=dd;num=oth.length?coefs(oth.length===1?oth[0]:M(oth),x):[1]}}
  if(den&&den.length===3&&num&&num.length<=2){
   var qa=den[2],qb=den[1],qc=den[0],p=num.length===2?num[1]:0,q=num[0],D0=qb*qb-4*qa*qc,Qx=A([M([N(qa),P(V(x),N(2))]),M([N(qb),V(x)]),N(qc)]);
   var parts=[];
   var resto=q-p*qb/(2*qa);
   if(Math.abs(p)>1e-12){reg("Derivada do denominador no numerador","$\\int \\frac{Q'}{Q}dx=\\ln|Q|$: separar $"+tex(S(M([A([M([N(p),V(x)]),N(q)])])))+"$ em parte de $Q'$ mais resto");parts.push(M([N(p/(2*qa)),Fn("lnabs",Qx)]))}
   if(Math.abs(resto)>1e-12){
    if(Math.abs(D0)<1e-9){reg("Quadrado perfeito","$\\int \\frac{dx}{(x-r)^2}=-\\frac{1}{x-r}$");parts.push(M([N(resto),N(-2/(qa*2)),P(A([V(x),N(qb/(2*qa))]),N(-1))]))}
    else if(D0>0){var sq=Math.sqrt(D0),r1=(-qb+sq)/(2*qa),r2=(-qb-sq)/(2*qa);
     reg("Frações parciais","$\\frac{1}{Q}=\\frac{1}{a(r_1-r_2)}\\left(\\frac{1}{x-r_1}-\\frac{1}{x-r_2}\\right)$, com $r_1="+tex(N(r1))+"$ e $r_2="+tex(N(r2))+"$");
     parts.push(M([N(resto/(qa*(r1-r2))),A([Fn("lnabs",A([V(x),N(-r1)])),neg(Fn("lnabs",A([V(x),N(-r2)])))])]))}
    else{var kk=qc-qb*qb/(4*qa),c1=Math.sqrt(qa*kk);
     reg("Completar o quadrado","$Q=a\\left(x+\\tfrac{b}{2a}\\right)^2+k$ e $\\int\\frac{dx}{u^2+1}=\\operatorname{arctg}u$");
     parts.push(M([N(resto/c1),Fn("atan",M([N(Math.sqrt(qa/kk)),A([V(x),N(qb/(2*qa))])]))]))}
   }
   if(parts.length)return S(A(parts));
  }
  /* 1/raiz(a² − x²) */
  if(e.k==="^"&&e.b.k==="n"&&Math.abs(e.b.v+0.5)<1e-12){var c3=coefs(e.a,x);
   if(c3&&c3.length===3&&Math.abs(c3[1])<1e-12&&c3[2]<0&&c3[0]>0){reg("Integral imediata","$\\int\\frac{dx}{\\sqrt{a^2-x^2}}=\\operatorname{arcsen}\\frac{x}{a}$");return S(Fn("asin",M([N(1/Math.sqrt(c3[0])),V(x)])))}}
  return null}
 function porSubst(e,x,st,d,reg){
  if(d>3)return null;
  var nv="u"+d+"_";
  var cand=[],vistos={};
  subtrees(e,[]).forEach(function(z){z=S(z);if(z.k==="v"||z.k==="n")return;var k=tex(z);if(vistos[k])return;vistos[k]=1;
   if(z.k==="*"&&z.a.length===2&&isN(z.a[0])&&z.a[1].k==="v")return;cand.push(z)});
  for(var i=0;i<cand.length;i++){
   var u=cand[i],du=S(D(u,x,[]));if(isN(du,0)||!tem(du,x)&&false)continue;
   var w=S(M([e,P(du,N(-1))])),uK=tex(u),w2=subst(w,uK,V(nv));
   var lu=lin(u,x);
   if(tem(w2,x)&&lu)w2=S(substV(w2,x,M([N(1/lu.a),A([V(nv),N(-lu.b)])])));
   if(tem(w2,x))continue;
   var st2=[],F=I(w2,nv,st2,d+1);
   if(F){
    var R=S(substV(F,nv,u));if(!verificaPrim(e,R,x,Object.keys(vars(e))))continue;reg("Substituição","$u="+tex(u)+"$, $du="+tex(du)+"\\,d"+x+"$; o integral fica $\\int "+tex(S(w2)).replace(/u\d+_/g,"u")+"\\,du$");st2.forEach(function(p){st.push(p)});LASTM={t:"s",u:u,du:du,w:w2,Fu:F};return R}}
  return null}
 function porPartes(e,x,st,d,reg){
  if(d>3)return null;
  var fs=e.k==="*"?e.a.filter(function(z){return tem(z,x)}):[e];
  if(fs.length===1&&!(fs[0].k==="f"&&(fs[0].n==="ln"||fs[0].n==="log"||fs[0].n==="atan"||fs[0].n==="asin"||fs[0].n==="acos")))return null;
  var cons=e.k==="*"?e.a.filter(function(z){return !tem(z,x)}):[];
  var best=0;fs.forEach(function(z,i){if(rk(z,x)<rk(fs[best],x))best=i});
  var u=fs[best],dvl=fs.filter(function(z,i){return i!==best}),dv=dvl.length?(dvl.length===1?dvl[0]:M(dvl)):N(1);
  if(cons.length)dv=M(cons.concat([dv]));
  var st2=[],v=I(dv,x,st2,d+1);if(!v)return null;
  var du=S(D(u,x,[])),rest=I(S(M([v,du])),x,st2,d+1);if(!rest)return null;
  reg("Integração por partes","$\\int u\\,dv=uv-\\int v\\,du$, com $u="+tex(u)+"$ e $dv="+tex(S(dv))+"\\,dx$, logo $v="+tex(S(v))+"$ e $du="+tex(du)+"\\,dx$");
  st2.forEach(function(p){st.push(p)});
  LASTM={t:"p",u:u,dv:S(dv),v:S(v),du:du};
  return S(A([M([u,v]),neg(rest)]))}
 /* verificacao numerica: F' == f */
 function verificaPrim(f,F,x,vs){
  var bom=0,tot=0;
  for(var i=0;i<10;i++){var env={};vs.forEach(function(v){env[v]=0.35+Math.random()*1.7});
   var h=1e-5,e1=Object.assign({},env),e2=Object.assign({},env);e1[x]=env[x]+h;e2[x]=env[x]-h;
   var nd=(ev(F,e1)-ev(F,e2))/(2*h),val=ev(f,env);
   if(isFinite(nd)&&isFinite(val)){tot++;if(Math.abs(nd-val)<=2e-4*(1+Math.abs(val)))bom++}}
  return tot>=3&&bom===tot}
 function simpson(f,x,a,b){var n=2000,h=(b-a)/n,s=0,env={};env[x]=a;s+=ev(f,env);env[x]=b;s+=ev(f,env);
  for(var i=1;i<n;i++){env[x]=a+i*h;var v=ev(f,env);if(!isFinite(v))return NaN;s+=(i%2?4:2)*v}return s*h/3}
 /* devolve {orig,F,passos,x,aprox} */
 function integrar(txt,x,lim){
  NI=0;
  var e=parse(txt),vs=Object.keys(vars(e));
  if(!x)x=vs.indexOf("x")>=0?"x":vs[0];
  if(!x)return null;
  if(vs.some(function(v){return v!==x}))return null;
  var st=[],F=null;
  try{F=I(e,x,st,0)}catch(err){F=null}
  if(F)F=S(F);
  if(F&&!verificaPrim(e,F,x,vs))F=null;
  if(!F&&!lim)return null;
  var r={orig:e,F:F,passos:F?st:[],x:x};
  if(lim){
   /* propriedade da simetria: f(x) + f(a+b-x) constante => I = k(b-a)/2 */
   try{
    var sa=lim[0],sb=lim[1],gg=substV(e,x,A([N(sa+sb),neg(V(x))])),kk=null,oks=true,en={};
    for(var si=1;si<10&&oks;si++){var xv=sa+(sb-sa)*si/10;en[x]=xv;var f1=ev(e,en);var f2=ev(gg,en),sm=f1+f2;
     if(!isFinite(sm)){oks=false;break}if(kk===null)kk=sm;else if(Math.abs(sm-kk)>1e-9*(1+Math.abs(kk)))oks=false}
    if(oks&&kk!==null&&Math.abs(kk)>1e-12)r.sim={g:S(gg),k:kk,raw:gg};
   }catch(_s){}
   var a=lim[0],b=lim[1],env={};
   if(F){env[x]=b;var vb=ev(F,env);env[x]=a;var va=ev(F,env);
    var ap=simpson(e,x,a,b);
    if(isFinite(vb)&&isFinite(va)&&(!isFinite(ap)||Math.abs(ap-(vb-va))<1e-4*(1+Math.abs(ap)))){r.val=vb-va;r.va=va;r.vb=vb}
    else if(isFinite(ap)){r.val=ap;r.aprox=true;r.F=null;r.passos=[]}else return null}
   else{var ap2=simpson(e,x,a,b);if(!isFinite(ap2))return null;r.val=ap2;r.aprox=true}
   r.lim=lim}
  return r}
 var LASTM=null;
 function In(z,x){return {k:"i",a:z,x:x}}
 function mapI(e,fn){switch(e.k){case"n":case"v":case"raw":return e;case"i":return fn(e);
   case"+":case"*":return {k:e.k,a:e.a.map(function(z){return mapI(z,fn)})};
   case"^":case"/":return {k:e.k,a:mapI(e.a,fn),b:mapI(e.b,fn)};
   case"f":return Fn(e.n,mapI(e.a,fn))}}
 function temI(e){switch(e.k){case"i":return true;case"n":case"v":case"raw":return false;case"+":case"*":return e.a.some(temI);case"^":case"/":return temI(e.a)||temI(e.b);case"f":return temI(e.a)}}
 function i1(n,ex){
  var u=S(n.a),x=n.x,dep,cons;
  if(!tem(u,x))return S(M([u,V(x)]));
  if(u.k==="+")return A(u.a.map(function(z){return In(z,x)}));
  if(u.k==="*"){dep=u.a.filter(function(z){return tem(z,x)});cons=u.a.filter(function(z){return !tem(z,x)});
   if(cons.length&&dep.length===1)return M(cons.concat([In(dep[0],x)]))}
  LASTM=null;NI=0;
  var F=tabela(u,x,[],0,function(){});if(F)return F;
  var G=null;try{G=I(u,x,[],0)}catch(e){G=null}
  if(G&&LASTM){
   var m=LASTM;
   if(m.t==="p"){ex.push("u&="+tex(m.u)+",\\quad dv="+tex(m.dv)+"\\,d"+x);ex.push("du&="+tex(m.du)+"\\,d"+x+",\\quad v="+tex(m.v));
    return A([M([m.u,m.v]),M([N(-1),In(S(M([m.v,m.du])),x)])])}
   if(m.t==="s"){ex.push("u&="+tex(m.u)+",\\quad du="+tex(m.du)+"\\,d"+x);
    return {k:"sub",w:m.w,Fu:m.Fu,G:G,u:m.u}}
  }
  var xx=S(expandE(u));if(tex(xx)!==tex(u))return In(xx,x);
  return G||u}
 function linhasInt(e,x,lim){
  var L=[],ex=[],c=In(e,x),g=0;
  L.push(tex(c));
  while(temI(c)&&g++<12){
   ex=[];
   c=mapI(c,function(n){return i1(n,ex)});
   ex.forEach(function(t){L.push(t)});
   if(c.k==="sub"){L.push("&=\\int "+tex(S(c.w)).replace(/u\d+_/g,"u")+"\\,du");L.push("&="+tex(S(c.Fu)).replace(/u\d+_/g,"u"));c=S(c.G)}
   L.push("&="+tex(c))}
  var fin=S(c);if(tex(fin)!==tex(c))L.push("&="+tex(fin));
  return {L:L,F:fin}}
 return {derivar:derivar,integrar:integrar,tex:tex,S:S,linhas:linhasDeriv,linhasI:linhasInt,subV:substV,parse:parse,ev:ev,vars:vars};
})();
window.lumeLD=LD;

function comandoDerivada(q,FL){
 try{
  q=String(q||"").trim();if(!q||q.length>160)return null;
  var n=q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
  if(!/\b(deriv\w*|diferenci\w*)\b|\bd\/d[a-z]\b/.test(n))return null;
  if(/\b(o que e|que e|como se|para que serve|regras? d|formul|explica|significa|defini[cç]|exemplos? de)\b/.test(n)&&!/[=\d^\/*()+]/.test(n.replace(/d\/d[a-z]/,"")))return null;
  var ordem=/\b(segunda derivada|2\.?a derivada|derivada de segunda ordem)\b/.test(n)||/\b[fy]''/.test(n)?2:/\b(terceira derivada|3\.?a derivada)\b/.test(n)?3:1;
  var m=/(?:deriv\w*|diferenci\w*|d\/d([a-z]))\s*(.*)$/i.exec(q),expr=m?m[2]:"",x=m&&m[1]?m[1].toLowerCase():"";
  var antes=m?q.slice(0,m.index):"";
  var lim=function(s){return s.replace(/^[\s:,;]+|[\s?!.,;:]+$/g,"")};
  expr=lim(expr);
  if(!expr||/^(de|da|do)?$/i.test(expr)){expr=lim(antes.replace(/\b(calcula|calcule|determina|determine|acha|ache|faz|faca|qual [eé]|a|o)\b/ig,""))}
  var mo=/\bem ordem (?:a|à)\s*([a-z])\b/i.exec(expr);if(mo){x=mo[1].toLowerCase();expr=lim(expr.replace(mo[0],""))}
  var pa=null,mp=/(?:\b(?:no ponto|em|para|quando)\s*)?\b([a-z])\s*=\s*(-?\d+(?:[.,]\d+)?)\s*$/i.exec(expr);
  if(mp&&/\b(no ponto|em|para|quando)\b/i.test(expr.slice(Math.max(0,mp.index-12),mp.index+3)+" "+expr.slice(mp.index))){pa={v:mp[1].toLowerCase(),n:parseFloat(mp[2].replace(",","."))};expr=lim(expr.slice(0,mp.index).replace(/\b(no ponto|em|para|quando)\s*$/i,""))}
  expr=lim(expr.replace(/^(?:(?:de|da|do|d[ao]s?)\s+)?(?:fun[cç][aã]o\s+)?/i,"").replace(/^(?:f|y|g|h)\s*(?:\(\s*[a-z]\s*\))?\s*=\s*/i,""));
  if(!expr||expr.length>80||/=/.test(expr))return null;
  var r=LD.derivar(expr,x||"",ordem);if(!r)return null;
  var X=r.x,fx="f("+X+")",T=LD.tex,pr=function(k){return k===1?"'":k===2?"''":"'''"};
  var o="**Derivada de** $"+fx+" = "+T(r.orig)+"$"+(X!=="x"?" (em ordem a $"+X+"$)":"")+"\n\n";
  var vistos={},ls0=[];r.passos.forEach(function(p){var k=p.r+p.x;if(vistos[k])return;vistos[k]=1;ls0.push("- **"+p.r+":** "+(p.x||""))});
  if(!FL&&ls0.length)o+=ls0.join("\n")+"\n\n";
  window._lumeExpl="**Explicação passo a passo**\n\nA derivada calcula-se aplicando regras, uma de cada vez, ao que ainda está por derivar. Regras usadas:\n\n"+ls0.join("\n")+"\n\nCada linha do cálculo aplica a regra à parte que ainda tinha o símbolo de derivada (′); no fim simplifica-se o resultado.";
  o+="$$\\begin{aligned}"+LD.linhas(r.orig,X,ordem).join("\\\\")+"\\end{aligned}$$\n\n";
  o+="**Resultado:** $f"+pr(r.res.length)+"("+X+") = "+T(r.res[r.res.length-1])+"$";
  if(pa&&pa.v===X){
   var env={};env[X]=pa.n;var val=r.ev(r.res[r.res.length-1],env);
   var fr2=function(v){if(!isFinite(v))return null;if(Math.abs(v-Math.round(v))<1e-9)return String(Math.round(v));for(var q2=2;q2<=200;q2++){var p2=Math.round(v*q2);if(Math.abs(v-p2/q2)<1e-9)return (p2<0?"-":"")+"\\frac{"+Math.abs(p2)+"}{"+q2+"}"}return String(Math.round(v*1e4)/1e4).replace(".","{,}")};
   var vt=fr2(val);o+="\n\n"+(vt!==null?"Em $"+X+" = "+String(pa.n).replace(".","{,}")+"$: $f"+pr(r.res.length)+"("+String(pa.n).replace(".","{,}")+") = "+vt+"$.":"Em $"+X+" = "+pa.n+"$ a derivada não está definida.");
  }
  return o;
 }catch(e){return null}
}


/* ---------- somatorios ---------- */
function comandoSomatorio(q){
 try{
  q=String(q||"").trim();if(!q||q.length>200)return null;
  var n=q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/∑/g," somatorio ").replace(/,/g,".");
  if(!/\b(soma|somatorio|sigma)\b/.test(n))return null;
  var v="n",a,b,resto;
  var m=/\b([a-z])\s*=\s*(-?\d+)\s*(?:ate|a|ao|\.\.|->)\s*(-?\d+)/.exec(n);
  if(m){v=m[1];a=+m[2];b=+m[3];resto=n.replace(m[0],"|")}
  else{m=/\bde\s+(-?\d+)\s+(?:ate|a)\s+(-?\d+)/.exec(n);if(!m)return null;a=+m[1];b=+m[2];resto=n.replace(m[0],"|");
   var mv=/\b(?:soma|somatorio|sigma)\s*(?:de|da|do)?\s*([a-z])\s*\|/.exec(resto);if(mv){v=mv[1]}}
  if(!isFinite(a)||!isFinite(b)||b<a||b-a>200000)return null;
  var ex=resto.split("|");var antes=ex[0],depois=ex[1]||"";
  var e=depois.replace(/^\s*(?:de|da|do)\s+/,"").replace(/\b(calcula|calcule|determina|determine|qual (?:e|o valor)|o valor)\b/g,"").trim();
  if(!e){e=antes.replace(/\b(calcula|calcule|determina|determine|qual|e|o|a|valor|soma|somatorio|sigma|de|da|do|dos|das|numeros?|inteiros?|naturais|primeiros?)\b/g,"").trim()}
  if(/^(n|[a-z])?$/.test(e)||/^(numeros?|inteiros?|naturais)$/.test(e))e=v;
  e=e.replace(/\s+/g,"").replace(/^[=:]+/,"").replace(/\bln\(/g,"ln(");
  if(!e||e.length>80||/[^a-z0-9+\-*\/^().]/.test(e))return null;
  var ast=LD.parse(e),vs=Object.keys(LD.vars(ast));
  if(vs.some(function(z){return z!==v}))return null;
  var f=function(x){var o={};o[v]=x;return LD.ev(ast,o)};
  function nf(x){if(!isFinite(x))return String(x);var r=Math.round(x*1e6)/1e6;return String(Number.isInteger(r)?r:r).replace(".",",")}
  function tn(x){return String(Math.round(x*1e6)/1e6)}
  var sig="\\sum_{"+v+"="+a+"}^{"+b+"}",tx=LD.tex(ast),L=[],res=null,rac="";
  var N=b-a+1,soma=0,k;for(k=a;k<=b;k++)soma+=f(k);
  if(!isFinite(soma))return null;
  /* 1) telescopica: log((n+p)/(n+q)) com p = q + 1 */
  var mt=new RegExp("^(log|ln)\\(\\(?"+v+"([+-]\\d+)?\\)?\\/\\(?"+v+"([+-]\\d+)?\\)?\\)$").exec(e);
  if(mt){
   var p=+(mt[2]||0),qq=+(mt[3]||0),Lg=mt[1]==="ln"?"\\ln":"\\log";
   if(p-qq===1){
    var top=b+p,bot=a+qq,val=f(a)*0;
    var vv=(mt[1]==="ln"?Math.log(top/bot):Math.log10(top/bot));
    function s2(c){return c>0?"+"+c:c<0?String(c):""}
    L=["S = "+sig+" "+Lg+"\\frac{"+v+s2(p)+"}{"+v+s2(qq)+"}",
     "S = "+sig+" \\left["+Lg+"("+v+s2(p)+") - "+Lg+"("+v+s2(qq)+")\\right]",
     "S = "+Lg+"("+b+s2(p)+") - "+Lg+"("+a+s2(qq)+")",
     "S = "+Lg+"\\frac{"+top+"}{"+bot+"}"];
    var sim=top%bot===0?top/bot:null;
    if(sim!==null)L.push("S = "+Lg+" "+sim);
    L.push("S \\approx "+nf(vv));
    rac="Soma telescópica: cada termo é a diferença de dois logaritmos e os termos do meio cancelam-se, ficando só o último e o primeiro.";
    return "**Somatório** $"+sig+" "+tx+"$\n\n**Propriedade:** o logaritmo de um quociente é a diferença de logaritmos, e a soma fica telescópica (os termos intermédios cancelam-se).\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $S \\approx "+nf(vv)+"$";
   }
  }
  /* 2) polinomio de grau <= 3 em n */
  var p0=f(0),p1=f(1),p2=f(2),p3=f(3),c3=(p3-3*p2+3*p1-p0)/6,c2=(p2-2*p1+p0)/2-3*c3,c1=p1-p0-c3-c2,c0=p0,pol=true;
  [4,5,6,-1].forEach(function(z){if(Math.abs((((c3*z+c2)*z+c1)*z+c0)-f(z))>1e-7*(1+Math.abs(f(z))))pol=false});
  if(pol&&[c0,c1,c2,c3].every(isFinite)){
   var F=function(Nn){return c3*Math.pow(Nn*(Nn+1)/2,2)+c2*Nn*(Nn+1)*(2*Nn+1)/6+c1*Nn*(Nn+1)/2+c0*Nn};
   var partes=[];
   if(c3)partes.push((c3===1?"":tn(c3))+"\\left[\\frac{N(N+1)}{2}\\right]^2");
   if(c2)partes.push((c2===1?"":tn(c2)+"\\,")+"\\frac{N(N+1)(2N+1)}{6}");
   if(c1)partes.push((c1===1?"":tn(c1)+"\\,")+"\\frac{N(N+1)}{2}");
   if(c0)partes.push(tn(c0)+"N");
   if(!partes.length)partes=["0"];
   var Fb=F(b),Fa=F(a-1);
   L=["S = "+sig+" "+tx];
   if(a!==1)L.push("S = F("+b+") - F("+(a-1)+")");
   L.push("F(N) = "+partes.join(" + ").replace(/\+ -/g,"- "));
   L.push("F("+b+") = "+nf(Fb));
   if(a!==1){L.push("F("+(a-1)+") = "+nf(Fa));L.push("S = "+nf(Fb)+" - "+nf(Fa))}
   L.push("S = "+nf(Fb-Fa));
   return "**Somatório** $"+sig+" "+tx+"$\n\n**Propriedade:** soma de potências, $\\sum_{k=1}^{N}k=\\frac{N(N+1)}{2}$, $\\sum_{k=1}^{N}k^2=\\frac{N(N+1)(2N+1)}{6}$, $\\sum_{k=1}^{N}k^3=\\left[\\frac{N(N+1)}{2}\\right]^2$.\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $S = "+nf(Fb-Fa)+"$";
  }
  /* 3) geometrica: c * r^n */
  var mg=/^(?:(\d+(?:\.\d+)?)\*)?(\d+(?:\.\d+)?)\^[a-z]$/.exec(e);
  if(mg&&+mg[2]!==1){
   var cc=+(mg[1]||1),r=+mg[2],mm=b-a+1,S=cc*Math.pow(r,a)*(Math.pow(r,mm)-1)/(r-1);
   L=["S = "+sig+" "+tx,"S = "+(cc===1?"":tn(cc)+"\\cdot ")+tn(r)+"^{"+a+"}\\cdot\\frac{"+tn(r)+"^{"+mm+"}-1}{"+tn(r)+"-1}","S = "+nf(S)];
   return "**Somatório** $"+sig+" "+tx+"$\n\n**Propriedade:** progressão geométrica, $S = a_1\\,\\frac{r^{N}-1}{r-1}$, com $a_1$ o primeiro termo, $r$ a razão e $N$ o número de termos.\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $S = "+nf(S)+"$";
  }
  /* 4) termo a termo */
  if(N>5000)return null;
  L=["S = "+sig+" "+tx,"S = "+(N<=6?Array.from({length:N},function(_,i){return nf(f(a+i))}).join(" + "):nf(f(a))+" + "+nf(f(a+1))+" + \\cdots + "+nf(f(b))),"S = "+nf(soma)];
  return "**Somatório** $"+sig+" "+tx+"$\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $S = "+nf(soma)+"$";
 }catch(_){return null}
}

/* ---------- limites ---------- */
function comandoLimite(q){
 try{
  q=String(q||"").trim();if(!q||q.length>160)return null;
  var n=q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/,/g,".").replace(/∞/g,"inf").replace(/infinito/g,"inf").replace(/\bsen\(/g,"sin(").replace(/\btg\(/g,"tan(");
  if(!/\b(limite|lim)\b/.test(n))return null;
  if(/\b(o que e|que e|como se|para que serve|explica|significa|defini[cç]|regras?)\b/.test(n)&&!/[=\d^\/*()+]/.test(n))return null;
  n=n.replace(/\b(calcula|calcule|determina|determine|qual (?:e|o valor) d[oa]|o valor d[oa])\b/g,"").trim();
  var v,aT,ex,m=/\b(?:limite|lim)\s*(?:de|da|do)?\s*(.+?)\s*,?\s*(?:quando|com)?\s*\b([a-z])\s*(?:->|→|tende\s+(?:para|a)|tendendo\s+(?:para|a))\s*([+-]?\s*(?:inf|\d+(?:\.\d+)?)[+-]?)\s*$/.exec(n);
  if(m){ex=m[1];v=m[2];aT=m[3]}
  else{m=/\b(?:limite|lim)\s*(?:_|\{)?\s*\(?\s*([a-z])\s*(?:->|→|tende\s+(?:para|a))\s*([+-]?\s*(?:inf|\d+(?:\.\d+)?)[+-]?)\s*\}?\)?\s*(?:de\s+)?(.+)$/.exec(n);if(!m)return null;v=m[1];aT=m[2];ex=m[3]}
  aT=aT.replace(/\s+/g,"");ex=ex.replace(/\s+/g,"").replace(/^[=:]+/,"").replace(/\bquando$/,"");
  if(!ex||ex.length>80||/[^a-z0-9+\-*\/^().]/.test(ex))return null;
  var lado=0;if(/^[+-]?\d+(?:\.\d+)?[+-]$/.test(aT)){lado=aT.slice(-1)==="+"?1:-1;aT=aT.slice(0,-1)}
  var inf=/inf$/.test(aT),sgn=aT.charAt(0)==="-"?-1:1,a=inf?sgn*Infinity:parseFloat(aT);
  if(!inf&&!isFinite(a))return null;
  var ast=LD.parse(ex),vs=Object.keys(LD.vars(ast));if(vs.some(function(z){return z!==v}))return null;
  var f=function(x){var o={};o[v]=x;return LD.ev(ast,o)};
  function nf(x){var r=Math.round(x*1e6)/1e6;return String(r).replace(".",",")}
  var tx=LD.tex(ast),at=inf?(sgn<0?"-\\infty":"+\\infty"):nf(a)+(lado>0?"^{+}":lado<0?"^{-}":""),lim="\\lim_{"+v+"\\to "+at+"}";
  var L=[],res,rtx,expl="";
  function pol(maxd){ /* coeficientes inteiros do polinomio, ou null */
   var xs=[],ys=[];for(var i=0;i<=maxd+2;i++){xs.push(i-2);ys.push(f(i-2))}
   if(ys.some(function(y){return !isFinite(y)}))return null;
   var N=maxd+1,A=[];for(i=0;i<N;i++){var row=[];for(var j=0;j<N;j++)row.push(Math.pow(xs[i],j));row.push(ys[i]);A.push(row)}
   for(i=0;i<N;i++){var pv=i;for(j=i+1;j<N;j++)if(Math.abs(A[j][i])>Math.abs(A[pv][i]))pv=j;var t=A[i];A[i]=A[pv];A[pv]=t;if(Math.abs(A[i][i])<1e-12)return null;
    for(j=0;j<N;j++)if(j!==i){var fa=A[j][i]/A[i][i];for(var k=i;k<=N;k++)A[j][k]-=fa*A[i][k]}}
   var c=A.map(function(r,ii){return r[N]/r[ii]});
   for(i=N;i<xs.length;i++){var s=0;for(j=0;j<N;j++)s+=c[j]*Math.pow(xs[i],j);if(Math.abs(s-ys[i])>1e-7*(1+Math.abs(ys[i])))return null}
   if(c.some(function(z){return Math.abs(z-Math.round(z))>1e-7}))return null;
   c=c.map(Math.round);while(c.length>1&&c[c.length-1]===0)c.pop();return c;
  }
  function pt(c){var o="";for(var k=c.length-1;k>=0;k--){var z=c[k];if(!z)continue;var m=Math.abs(z),b=k===0?String(m):(m===1?"":String(m))+v+(k>1?"^{"+k+"}":"");o+=o===""?(z<0?"-":"")+b:(z<0?" - ":" + ")+b}return o||"0"}
  function ev1(c,x){var s=0;for(var k=c.length-1;k>=0;k--)s=s*x+c[k];return s}
  function div(c,r){var out=[],cur=c.slice(),g=cur.length-1;for(var k=g;k>=1;k--){out[k-1]=cur[k];cur[k-1]+=cur[k]*r}return out}
  /* fracao polinomial? */
  var mf=/^(.+)\/(.+)$/.exec(ex.replace(/^\((.*)\)$/,"$1")),pn=null,pd=null,fm=null;
  var partes=null;
  (function(){var d=0;for(var i=0;i<ex.length;i++){var ch=ex.charAt(i);if(ch==="(")d++;else if(ch===")")d--;else if(ch==="/"&&d===0){partes=[ex.slice(0,i),ex.slice(i+1)];break}}})();
  if(partes){
   try{var an=LD.parse(partes[0]),ad=LD.parse(partes[1]);
    var fn1=function(x){var o={};o[v]=x;return LD.ev(an,o)},fd1=function(x){var o={};o[v]=x;return LD.ev(ad,o)};
    var save=f;f=fn1;pn=pol(6);f=fd1;pd=pol(6);f=save;
   }catch(_e){pn=pd=null}
  }
  var dir=lado||0;
  if(!inf){
   var fa=f(a);
   if(isFinite(fa)&&!isNaN(fa)){
    L=["L = "+lim+" "+tx,"L = "+LD.tex(LD.subV(ast,v,{k:"n",v:a})),"L = "+nf(fa)];res=nf(fa);
    expl="Substituição direta: a função é contínua em "+nf(a)+".";
    return fmtLim(L,res,"**Método:** substituição direta, porque a função é contínua em $"+v+" = "+nf(a)+"$.");
   }
   if(pn&&pd&&Math.abs(ev1(pn,a))<1e-9&&Math.abs(ev1(pd,a))<1e-9){
    var cn=pn,cd=pd,fatores=0;
    L=["L = "+lim+" "+tx,"L = \\frac{0}{0}\\quad\\text{indeterminação}"];
    var fx="\\left("+v+(a<0?" + "+nf(-a):a>0?" - "+nf(a):"")+"\\right)";
    if(a===0)fx=v;
    while(cn.length>1&&cd.length>1&&Math.abs(ev1(cn,a))<1e-9&&Math.abs(ev1(cd,a))<1e-9&&fatores<4){cn=div(cn,a);cd=div(cd,a);fatores++}
    var qf=function(c){return c.length===1&&c[0]===1?"":"\\left("+pt(c)+"\\right)"};L.push("L = "+lim+" \\frac{"+fx+qf(cn)+"}{"+fx+qf(cd)+"}");
    L.push("L = "+lim+" \\frac{"+pt(cn)+"}{"+pt(cd)+"}");
    var nn=ev1(cn,a),dd=ev1(cd,a);
    if(Math.abs(dd)>1e-9){L.push("L = \\frac{"+nf(nn)+"}{"+nf(dd)+"}");L.push("L = "+nf(nn/dd));
     return fmtLim(L,nf(nn/dd),"**Método:** a substituição dá $\\frac{0}{0}$. Fatorizamos o numerador e o denominador com o fator $("+v+" - "+nf(a)+")$ e cancelamos.")}
   }
  }
  if(inf&&pn&&pd){
   var gn=pn.length-1,gd=pd.length-1,g=Math.max(gn,gd);
   function dv(c){var o=[];for(var k=c.length-1;k>=0;k--){if(!c[k])continue;var m=Math.abs(c[k]),e=k-g,t=(e===0?String(m):(e<0?"\\frac{"+m+"}{"+v+(-e>1?"^{"+(-e)+"}":"")+"}":(m===1?"":String(m))+v+(e>1?"^{"+e+"}":"")));if(e===0)t=String(m);o.push((o.length?(c[k]<0?" - ":" + "):(c[k]<0?"-":""))+t)}return o.join("")}
   L=["L = "+lim+" "+tx,"L = "+lim+" \\frac{"+dv(pn)+"}{"+dv(pd)+"}"];
   var ln=pn[gn],ld=pd[gd],r;
   if(gn===gd){r=nf(ln/ld);L.push("L = \\frac{"+nf(ln)+"}{"+nf(ld)+"}");L.push("L = "+r);
    return fmtLim(L,r,"**Método:** dividir o numerador e o denominador pela maior potência de $"+v+"$ ($"+v+"^{"+g+"}$); os termos com $\\frac{1}{"+v+"^k}$ tendem para 0.")}
   if(gn<gd){L.push("L = 0");return fmtLim(L,"0","**Método:** o denominador tem grau maior; dividindo pela maior potência, o numerador tende para 0.")}
   var sg=(ln/ld)*Math.pow(sgn,gn-gd)>0?"+\\infty":"-\\infty";L.push("L = "+sg);
   return fmtLim(L,sg,"**Método:** o numerador tem grau maior que o denominador, e o sinal é o do quociente dos coeficientes dominantes (com o sinal de $"+v+"$).")
  }
  /* numerico: aproximacoes pelos dois lados */
  var hs=[1e-2,1e-4,1e-6],ar=[],al=[];
  if(inf){hs=[1e2,1e4,1e6];hs.forEach(function(h){ar.push(f(sgn*h))})}
  else{hs.forEach(function(h){if(lado>=0)ar.push(f(a+h));if(lado<=0)al.push(f(a-h))})}
  var uR=ar.length?ar[ar.length-1]:null,uL=al.length?al[al.length-1]:null,val;
  function conv(x,y){return Math.abs(x-y)<1e-3*(1+Math.abs(x))}
  var seqs=[ar,al].filter(function(z){return z.length});
  for(var si=0;si<seqs.length;si++)if(seqs[si].some(function(z){return !isFinite(z)}))return null;
  var okR=!ar.length||conv(ar[ar.length-1],ar[ar.length-2]),okL=!al.length||conv(al[al.length-1],al[al.length-2]);
  if(!(okR&&okL)){
   var big=function(z){return Math.abs(z)>1e5};
   var vals=[uR,uL].filter(function(z){return z!==null});
   if(vals.every(big)&&vals.every(function(z){return z>0===vals[0]>0})){var inf2=vals[0]>0?"+\\infty":"-\\infty";return fmtLim(["L = "+lim+" "+tx,"L = "+inf2],inf2,"**Método:** o valor da função cresce sem limite quando $"+v+"\\to "+at+"$.")}
   if(vals.length===2&&vals.every(big)){var sI=function(z){return z>0?"+\\infty":"-\\infty"};return fmtLim(["L = "+lim+" "+tx,"L^{+} = "+sI(uR),"L^{-} = "+sI(uL)],"\\text{não existe}","**Método:** os limites laterais são infinitos com sinais diferentes, logo o limite não existe.")}
   return null;
  }
  if(uR!==null&&uL!==null&&!conv(uR,uL))return fmtLim(["L = "+lim+" "+tx,"L^{+} = "+nf(uR),"L^{-} = "+nf(uL)],"\\text{não existe}","**Método:** os limites laterais são diferentes, logo o limite não existe.");
  val=uR!==null?uR:uL;
  var rr=Math.abs(val-Math.round(val))<1e-4?nf(Math.round(val)):nf(val);
  var pts=(uR!==null?ar:al).map(function(z,i){return "f("+(inf?(sgn<0?"-":"")+hs[i]:nf(a+(uR!==null?hs[i]:-hs[i])))+") = "+nf(z)});
  L=["L = "+lim+" "+tx].concat(pts.map(function(z){return z.replace(/\\/g,"\\\\")}).map(function(z){return z}),["L \\approx "+rr]);
  return fmtLim(L,"\\approx "+rr,"**Método:** aproximação numérica, calculando a função cada vez mais perto de $"+v+" = "+at+"$.");
  function fmtLim(L,r,met){return "**Limite** $"+lim+" "+tx+"$\n\n"+met+"\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $L"+(/^\\approx/.test(r)?" "+r:" = "+r)+"$"}
 }catch(_){return null}
}

/* ---------- inequacoes (polinomiais ate grau 2, com um modulo) ---------- */
function comandoInequacao(q){
 try{
  q=String(q||"").trim();if(!q||q.length>120)return null;
  var n=q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/≥/g,">=").replace(/≤/g,"<=").replace(/=>/g,">=").replace(/=</g,"<=").replace(/,/g,".").replace(/[−–]/g,"-").replace(/×/g,"*").replace(/²/g,"^2");
  n=n.replace(/^(?:por favor[, ]*)?(?:resolva|resolve|resolver|determine|determina|calcule|calcula|inequacao|inequacoes|qual (?:e )?o conjunto[- ]solucao de|conjunto[- ]solucao de)\s*:?\s*/,"").replace(/\s+/g,"");
  var mo=/^(.+?)(>=|<=|>|<)(.+)$/.exec(n);if(!mo)return null;
  if(/[<>=]/.test(mo[3]))return null;
  var Ls=mo[1],op=mo[2],Rs=mo[3];
  if(/[^a-z0-9+\-*\/^().|]/.test(Ls+Rs))return null;
  var vs=(Ls+Rs).replace(/abs|sqrt|sin|cos|tan|log|ln|exp/g,"").match(/[a-z]/g);if(!vs)return null;
  var v=vs[0];if(vs.some(function(z){return z!==v}))return null;
  function nb(t){var o=t.replace(/\|([^|]+)\|/g,"abs($1)");return o}
  Ls=nb(Ls);Rs=nb(Rs);
  /* modulo: argumento do primeiro abs( ... ) */
  var tot=Ls+"@"+Rs,ia=tot.indexOf("abs(");
  var nAbs=(tot.match(/abs\(/g)||[]).length;
  var arg=null,pre=null;
  if(ia>=0&&nAbs===1){var d=0,k;for(k=ia+3;k<tot.length;k++){if(tot.charAt(k)==="(")d++;else if(tot.charAt(k)===")"){d--;if(!d)break}}arg=tot.slice(ia+4,k)}
  function mk(rep){var t=ia>=0&&nAbs===1?tot.slice(0,ia)+rep+tot.slice(k+1):tot;var pp=t.split("@");return "("+pp[0]+")-("+pp[1]+")"}
  function fit(str){
   var ast=LD.parse(str),vv=Object.keys(LD.vars(ast));if(vv.some(function(z){return z!==v}))return null;
   var g=function(x){var o={};o[v]=x;return LD.ev(ast,o)},y={};[-2,-1,0,1,2,3].forEach(function(x){y[x]=g(x)});
   if(Object.keys(y).some(function(k){return !isFinite(y[k])}))return null;
   var c0=y[0],c1=(y[1]-y[-1])/2,c2=(y[1]+y[-1]-2*y[0])/2;
   [2,3,-2].forEach(function(x){if(Math.abs(c2*x*x+c1*x+c0-y[x])>1e-7*(1+Math.abs(y[x])))c2=NaN});
   return isNaN(c2)?null:[c0,c1,c2];
  }
  function nf(x){var r=Math.round(x*1e6)/1e6;for(var d=1;d<=12;d++){var nn=r*d;if(Math.abs(nn-Math.round(nn))<1e-6){var a=Math.round(nn);return d===1?String(a):(a<0?"-":"")+"\\frac{"+Math.abs(a)+"}{"+d+"}"}}return String(r).replace(".",",")}
  function pt(c){var o="";for(var k2=2;k2>=0;k2--){var z=c[k2];if(Math.abs(z)<1e-12)continue;var m=Math.abs(z),b=k2===0?nf(m):(Math.abs(m-1)<1e-12?"":nf(m))+v+(k2>1?"^{2}":"");o+=o===""?(z<0?"-":"")+b:(z<0?" - ":" + ")+b}return o||"0"}
  var TOP={">=":"\\ge","<=":"\\le",">":">","<":"<"};
  var INV={">=":"<=","<=":">=",">":"<","<":">"};
  var inclu=op===">="||op==="<=",pos=op===">="||op===">";
  /* conjunto = lista de intervalos [lo,hi,loFechado,hiFechado] */
  function resolver(c){
   var a=c[2],b=c[1],cc=c[0],rts=[];
   if(Math.abs(a)>1e-12){var D=b*b-4*a*cc;if(Math.abs(D)<1e-12)D=0;if(D>=0){var sD=Math.sqrt(D);rts=D===0?[-b/(2*a)]:[(-b-sD)/(2*a),(-b+sD)/(2*a)].sort(function(x,y){return x-y})}}
   else if(Math.abs(b)>1e-12)rts=[-cc/b];
   var pts=[-Infinity].concat(rts,[Infinity]),out=[];
   for(var i=0;i<pts.length-1;i++){
    var lo=pts[i],hi=pts[i+1],mid=isFinite(lo)&&isFinite(hi)?(lo+hi)/2:isFinite(lo)?lo+1:isFinite(hi)?hi-1:0,val=(a*mid+b)*mid+cc;
    if(pos?val>0:val<0)out.push([lo,hi,isFinite(lo)&&inclu,isFinite(hi)&&inclu]);
   }
   rts.forEach(function(r){if(inclu&&!out.some(function(iv){return (iv[0]<=r&&r<=iv[1])}))out.push([r,r,true,true])});
   return uniao(out);
  }
  function uniao(L){
   L=L.slice().sort(function(x,y){return x[0]-y[0]||(y[2]?1:0)-(x[2]?1:0)});var o=[];
   L.forEach(function(iv){var u=o[o.length-1];if(u&&(iv[0]<u[1]||(iv[0]===u[1]&&(iv[2]||u[3])))){if(iv[1]>u[1]||(iv[1]===u[1]&&iv[3])){u[1]=iv[1];u[3]=iv[3]}}else o.push(iv.slice())});return o;
  }
  function inter(A,B2){var o=[];A.forEach(function(x){B2.forEach(function(y){var lo=Math.max(x[0],y[0]),hi=Math.min(x[1],y[1]);
   var lc=x[0]>y[0]?x[2]:x[0]<y[0]?y[2]:x[2]&&y[2],hc=x[1]<y[1]?x[3]:x[1]>y[1]?y[3]:x[3]&&y[3];
   if(lo<hi||(lo===hi&&lc&&hc))o.push([lo,hi,lc,hc])})});return uniao(o)}
  function numT(x){return nf(x)}
  function fmtI(L){if(!L.length)return "\\emptyset";return L.map(function(iv){
   if(iv[0]===iv[1])return "\\{"+numT(iv[0])+"\\}";
   return (iv[2]?"[":"]")+(isFinite(iv[0])?numT(iv[0]):"-\\infty")+", "+(isFinite(iv[1])?numT(iv[1]):"+\\infty")+(iv[3]?"]":"[")}).join(" \\cup ")}
  function descr(L){ /* x >= 2, etc. quando for um so intervalo semi-infinito */
   if(L.length!==1)return null;var iv=L[0];
   if(!isFinite(iv[0])&&isFinite(iv[1]))return v+(iv[3]?" \\le ":" < ")+numT(iv[1]);
   if(isFinite(iv[0])&&!isFinite(iv[1]))return v+(iv[2]?" \\ge ":" > ")+numT(iv[0]);
   return null}
  var L=[],res,vt=v;
  var txL=LD.tex(LD.parse(Ls.replace(/abs\(/g,"abs(")));
  function tx(str){var t=LD.tex(LD.parse(str)),key="\\operatorname{abs}(",i=t.indexOf(key);
   while(i>=0){var d=0,j=i+key.length-1;for(;j<t.length;j++){if(t.charAt(j)==="(")d++;else if(t.charAt(j)===")"){d--;if(!d)break}}
    t=t.slice(0,i)+"\\left|"+t.slice(i+key.length,j)+"\\right|"+t.slice(j+1);i=t.indexOf(key)}return t}
  var enun=tx(Ls)+" "+TOP[op]+" "+tx(Rs);
  function passoLinear(c,opx){ /* devolve linhas para resolver c0+c1 x (op) 0 */
   var o=[];var b=c[1],cc=c[0],opt=TOP[opx];
   o.push(pt(c)+" "+opt+" 0");
   if(Math.abs(c[2])<1e-12&&Math.abs(b)>1e-12){
    var rhs=-cc,mv=Math.abs(b)<1e-12?0:1;
    if(Math.abs(cc)>1e-12){o.push(pt([0,b,0])+" "+opt+" "+nf(rhs))}
    var val=rhs/b,fl=b<0,ox=fl?INV[opx]:opx;
    if(Math.abs(b-1)>1e-12)o.push(v+" "+TOP[ox]+" "+nf(val));
   }
   return o}

  /* varios modulos: parte-se o eixo nas raizes de cada argumento */
  if(nAbs>=2){
   if(nAbs>3||tot.replace(/abs\(/,"").indexOf("abs(")<0)return null;
   var abs=[],pz=0,ix;
   while((ix=tot.indexOf("abs(",pz))>=0){var dd=0,jj;for(jj=ix+3;jj<tot.length;jj++){if(tot.charAt(jj)==="(")dd++;else if(tot.charAt(jj)===")"){dd--;if(!dd)break}}
    var ar=tot.slice(ix+4,jj);if(ar.indexOf("abs(")>=0)return null;abs.push({i:ix,f:jj,a:ar});pz=jj+1}
   var us=abs.map(function(z){return fit("("+z.a+")")});
   if(us.some(function(u2){return !u2||Math.abs(u2[2])>1e-12||Math.abs(u2[1])<1e-12}))return null;
   var rs=us.map(function(u2){return -u2[0]/u2[1]}).filter(function(r,i2,a2){return a2.indexOf(r)===i2}).sort(function(x,y){return x-y});
   var bounds=[-Infinity].concat(rs,[Infinity]),LM=[enun,"\\text{Pontos onde cada módulo muda de sinal: } "+abs.map(function(z,i2){return "\\left|"+pt(us[i2])+"\\right| \\Rightarrow "+v+" \\in \\{"+nf(-us[i2][0]/us[i2][1])+"\\}"}).join(",\\ ")],uniaoTot=[];
   function strCaso(sg){var t=tot,off=0;abs.forEach(function(z,i2){var rep=sg[i2]>0?"("+z.a+")":"(-("+z.a+"))";t=t.slice(0,z.i+off)+rep+t.slice(z.f+1+off);off+=rep.length-(z.f+1-z.i)});var pp=t.split("@");return "("+pp[0]+")-("+pp[1]+")"}
   for(var bi=0;bi<bounds.length-1;bi++){
    var lo=bounds[bi],hi=bounds[bi+1],mid=isFinite(lo)&&isFinite(hi)?(lo+hi)/2:isFinite(lo)?lo+1:isFinite(hi)?hi-1:0;
    var sg=us.map(function(u2){return u2[1]*mid+u2[0]>=0?1:-1}),cc=fit(strCaso(sg));if(!cc)return null;
    var iv=[[lo,hi,isFinite(lo),isFinite(hi)]],sl=inter(resolver(cc),iv);uniaoTot=uniaoTot.concat(sl);
    LM.push("\\text{Caso "+(bi+1)+": } "+v+" \\in "+fmtI(iv));
    LM.push(abs.map(function(z,i2){return "\\left|"+pt(us[i2])+"\\right| = "+(sg[i2]>0?pt(us[i2]):"-\\left("+pt(us[i2])+"\\right)")}).join(",\\ "));
    LM.push(pt(cc)+" "+TOP[op]+" 0");
    LM.push("S_"+(bi+1)+" = "+fmtI(sl));
   }
   var fin2=uniao(uniaoTot);LM.push("S = "+fmtI(fin2));
   return "**Inequação com módulos** $"+enun+"$\n\n**Definição:** $|u| = u$ se $u \\ge 0$ e $|u| = -u$ se $u < 0$. Os módulos mudam de sinal nas raízes dos argumentos; resolve-se em cada intervalo e unem-se as soluções.\n\n$$\\begin{aligned}&"+LM.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $S = "+fmtI(fin2)+"$";
  }
  /* fracionaria: N/D op k  =>  P/D op 0, quadro de sinais */
  (function(){
   if(nAbs!==0)return;
   function topDiv(t){var d=0;for(var i=0;i<t.length;i++){var ch=t.charAt(i);if(ch==="(")d++;else if(ch===")")d--;else if(ch==="/"&&d===0)return i}return -1}
   var iL=topDiv(Ls),iR=topDiv(Rs);if((iL<0)===(iR<0))return;
   var fr=iL>=0?Ls:Rs,ot=iL>=0?Rs:Ls,ii=iL>=0?iL:iR,Ns=fr.slice(0,ii),Ds=fr.slice(ii+1);
   var cD=fit("("+Ds+")"),cN=fit("("+Ns+")");if(!cD||!cN)return;
   var Pst=(iL>=0?"(":"(-1)*(")+"("+Ns+")-("+ot+")*("+Ds+"))",cP=fit(Pst);if(!cP)return;
   function raizes(c){var a=c[2],b=c[1],c0=c[0];if(Math.abs(a)>1e-12){var D=b*b-4*a*c0;if(Math.abs(D)<1e-12)D=0;if(D<0)return [];if(D===0)return [-b/(2*a)];var sq=Math.sqrt(D);return [(-b-sq)/(2*a),(-b+sq)/(2*a)].sort(function(x,y){return x-y})}return Math.abs(b)>1e-12?[-c0/b]:[]}
   var rP=raizes(cP),rD=raizes(cD),all=rP.concat(rD).filter(function(r,i2,a2){return a2.indexOf(r)===i2}).sort(function(x,y){return x-y});
   var bd=[-Infinity].concat(all,[Infinity]),res2=[],LF=[enun,pt(cP)+" "];
   LF=[enun,"\\frac{"+pt(cP)+"}{"+pt(cD)+"} "+TOP[op]+" 0"];
   LF.push("\\text{Zeros do numerador: } "+(rP.length?v+" \\in \\{"+rP.map(nf).join(", ")+"\\}":"\\text{nenhum}"));
   LF.push("\\text{Zeros do denominador (excluídos): } "+(rD.length?v+" \\in \\{"+rD.map(nf).join(", ")+"\\}":"\\text{nenhum}"));
   function sinal(z){return z>0?"+":"-"}
   for(var bi=0;bi<bd.length-1;bi++){
    var lo=bd[bi],hi=bd[bi+1],mid=isFinite(lo)&&isFinite(hi)?(lo+hi)/2:isFinite(lo)?lo+1:isFinite(hi)?hi-1:0;
    var pv=(cP[2]*mid+cP[1])*mid+cP[0],dv=(cD[2]*mid+cD[1])*mid+cD[0],qv=pv/dv;
    LF.push(v+" \\in "+fmtI([[lo,hi,false,false]])+":\\ N\\,("+sinal(pv)+"),\\ D\\,("+sinal(dv)+"),\\ \\frac{N}{D}\\,("+sinal(qv)+")");
    if(pos?qv>0:qv<0)res2.push([lo,hi,false,false]);
   }
   if(inclu)rP.forEach(function(r){if(rD.indexOf(r)<0)res2.push([r,r,true,true])});
   var sf=uniao(res2.map(function(iv){return iv.slice()}));
   /* fecha os extremos que sao zeros do numerador */
   if(inclu)sf.forEach(function(iv){rP.forEach(function(r){if(rD.indexOf(r)<0){if(iv[0]===r)iv[2]=true;if(iv[1]===r)iv[3]=true}})});
   LF.push("S = "+fmtI(sf));
   window.__ineqFr="**Inequação fracionária** $"+enun+"$\n\n**Método:** passar tudo para um lado, estudar o sinal do numerador e do denominador num quadro de sinais; os zeros do denominador ficam sempre de fora.\n\n$$\\begin{aligned}&"+LF.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $S = "+fmtI(sf)+"$";
  })();
  if(window.__ineqFr){var rf=window.__ineqFr;window.__ineqFr=null;return rf}
  var solT;
  if(arg===null){
   var c=fit(mk(""));if(!c)return null;
   var sol=resolver(c);
   L=[enun];if(pt(c)+" "+TOP[op]+" 0"!==enun)L.push(pt(c)+" "+TOP[op]+" 0");
   if(Math.abs(c[2])>1e-12){var D2=c[1]*c[1]-4*c[2]*c[0];L.push("\\Delta = b^2 - 4ac");L.push("\\Delta = "+nf(D2));
    if(D2>=0){var sq=Math.sqrt(D2);L.push(v+"_1 = "+nf((-c[1]-sq)/(2*c[2])));L.push(v+"_2 = "+nf((-c[1]+sq)/(2*c[2])))}}
   else if(Math.abs(c[1])>1e-12){var rr=-c[0]/c[1];if(Math.abs(c[0])>1e-12)L.push(pt([0,c[1],0])+" "+TOP[op]+" "+nf(-c[0]));if(Math.abs(c[1]-1)>1e-12||c[1]<0)L.push(v+" "+TOP[c[1]<0?INV[op]:op]+" "+nf(rr))}
   var dd=descr(sol);L.push("S = "+fmtI(sol));
   var met=Math.abs(c[2])>1e-12?"Estudo do sinal da função quadrática: as raízes dividem o eixo em intervalos e o sinal de $a$ diz onde ela é positiva ou negativa.":"Isolamos a incógnita; ao multiplicar ou dividir por um número negativo, o sentido da desigualdade inverte-se.";
   return "**Inequação** $"+enun+"$\n\n"+met+"\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $S = "+fmtI(sol)+"$";
  }
  /* com modulo: u = arg deve ser linear */
  var u=fit("("+arg+")");if(!u||Math.abs(u[2])>1e-12||Math.abs(u[1])<1e-12)return null;
  var uT=pt(u),raiz=-u[0]/u[1];
  var ca=fit(mk("("+arg+")")),cb=fit(mk("(-("+arg+"))"));if(!ca||!cb)return null;
  var c1set=u[1]>0?[[raiz,Infinity,true,false]]:[[-Infinity,raiz,false,true]];
  var c2set=u[1]>0?[[-Infinity,raiz,false,false]]:[[raiz,Infinity,false,false]];
  var s1=inter(resolver(ca),c1set),s2=inter(resolver(cb),c2set),fin=uniao(s1.concat(s2));
  function cond(ge){var o=ge?(u[1]>0?"\\ge":"\\le"):(u[1]>0?"<":">");return v+" "+o+" "+nf(raiz)}
  function enun2(ge){return tx(mk(ge?"("+arg+")":"(-("+arg+"))").replace(/^\((.*)\)-\((.*)\)$/,"$1")+"@")}
  function ladoCaso(sg){var ph=v==="k"?"j":"k",pp=(tot.slice(0,ia)+ph+tot.slice(k+1)).split("@"),rx=new RegExp("(^|[^a-zA-Z\\\\])"+ph+"(?![a-zA-Z])","g"),rep=sg>0?uT:"-\\left("+uT+"\\right)";
   function um(z){return tx(z).replace(rx,function(m,a){return a+rep})}
   return um(pp[0])+" "+TOP[op]+" "+um(pp[1])}
  var Lc=[
   enun,
   "\\text{Caso 1: } "+uT+" \\ge 0 \\Rightarrow "+cond(true),
   "\\left|"+uT+"\\right| = "+uT,
   ladoCaso(1)];
  Lc=Lc.concat(passoLinear(ca,op).slice(0),[
   "S_1 = \\left("+cond(true)+"\\right) \\cap \\left("+(descr(resolver(ca))||fmtI(resolver(ca)))+"\\right)",
   "S_1 = "+fmtI(s1),
   "\\text{Caso 2: } "+uT+" < 0 \\Rightarrow "+cond(false),
   "\\left|"+uT+"\\right| = -\\left("+uT+"\\right)",
   ladoCaso(-1)]);
  Lc=Lc.concat(passoLinear(cb,op),[
   "S_2 = \\left("+cond(false)+"\\right) \\cap \\left("+(descr(resolver(cb))||fmtI(resolver(cb)))+"\\right)",
   "S_2 = "+fmtI(s2),
   "S = S_1 \\cup S_2",
   "S = "+fmtI(fin)]);
  return "**Inequação com módulo** $"+enun+"$\n\n**Definição:** $|u| = u$ se $u \\ge 0$ e $|u| = -u$ se $u < 0$. Resolve-se cada caso e une-se as soluções.\n\n$$\\begin{aligned}&"+Lc.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $S = "+fmtI(fin)+"$";
 }catch(_){return null}
}

/* ---------- sistemas lineares 3x3 e regra de Cramer (2x2 com "cramer") ---------- */
function comandoCramer(q){
 try{
  q=String(q||"").trim();if(!q||q.length>200)return null;
  var o=q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[−–]/g,"-").replace(/,(?=\d)/g,".");
  var cr=/cramer|determinante/.test(o);
  o=o.replace(/\b(?:pelo|usando|com|por|utilizando|atraves d[oa]|regra de|metodo d[aeo]s?)\s+(?:o\s+)?(?:metodo\s+)?(?:de\s+|da\s+|do\s+)?(?:cramer|determinantes?|gauss|substituicao|adicao)\b/g," ").replace(/^(?:por favor[, ]*)?(?:resolve|resolva|resolver|calcula|calcule|determina|determine)?\s*(?:o\s+)?(?:sistema)?\s*(?:de equacoes)?\s*(?:linear)?\s*:?\s*/,"").replace(/\s*(?:pelo|usando|por)\s+.*$/,"");
  var nEq=(o.match(/=/g)||[]).length;if(nEq<2||nEq>3)return null;
  if(nEq===2&&!cr)return null;
  var parts=o.split(/\s*(?:;|\n|&|\be\b|,)\s*/).filter(function(z){return z.trim()});
  if(parts.length!==nEq||parts.some(function(z){return (z.match(/=/g)||[]).length!==1}))return null;
  function lin(side,cf,sg){var t=side.replace(/\s+/g,"").replace(/[×*]/g,"");if(!t)return false;var rx=/^([+-]?)(\d+(?:\.\d+)?)?([a-z])?/,pos=0;
   while(pos<t.length){var mm=rx.exec(t.slice(pos));if(!mm||!mm[0].length||(!mm[2]&&!mm[3]))return false;var sgn=(mm[1]==="-"?-1:1)*sg,num=mm[2]!==undefined?parseFloat(mm[2]):1,k=mm[3]||"#";cf[k]=(cf[k]||0)+sgn*num;pos+=mm[0].length}return true}
  var cfs=parts.map(function(z){var c={},ld=z.split("=");return lin(ld[0],c,1)&&lin(ld[1],c,-1)?c:null});
  if(cfs.some(function(c){return !c}))return null;
  var vs={};cfs.forEach(function(c){Object.keys(c).forEach(function(k){if(k!=="#")vs[k]=1})});
  var vn=Object.keys(vs).sort();if(vn.length!==nEq)return null;
  if(cfs.filter(function(c){return Object.keys(c).filter(function(k){return k!=="#"}).length>=2}).length<2)return null;
  var M=cfs.map(function(c){return vn.map(function(k){return c[k]||0})}),R=cfs.map(function(c){return -(c["#"]||0)});
  function nf(x){var r=Math.round(x*1e6)/1e6;if(r===0)r=0;for(var d=2;d<=12;d++){var nn=r*d;if(Math.abs(nn-Math.round(nn))<1e-6&&Math.abs(r-Math.round(r))>1e-6){var a=Math.round(nn);return (a<0?"-":"")+"\\frac{"+Math.abs(a)+"}{"+d+"}"}}return String(r).replace(".",",")}
  function det(m){return m.length===2?m[0][0]*m[1][1]-m[0][1]*m[1][0]:m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0])}
  function mat(m){return "\\begin{vmatrix}"+m.map(function(r){return r.map(nf).join(" & ")}).join(" \\\\ ")+"\\end{vmatrix}"}
  function eqT(row,r){var o2="";row.forEach(function(k,i){if(!k)return;var m=Math.abs(k),b=(m===1?"":nf(m))+vn[i];o2+=o2===""?(k<0?"-":"")+b:(k<0?" - ":" + ")+b});return (o2||"0")+" = "+nf(r)}
  function sub(j){return M.map(function(r,i){var c=r.slice();c[j]=R[i];return c})}
  var D=det(M),L=[],ec=M.map(function(r,i){return "("+(i+1)+")\\ "+eqT(r,R[i])});
  L=ec.slice();
  L.push("D = "+mat(M));
  L.push("D = "+nf(D));
  if(Math.abs(D)<1e-9){
   return "**Sistema "+nEq+"×"+nEq+" (regra de Cramer)**\n\n**Método:** calcula-se o determinante $D$ da matriz dos coeficientes. Se $D \\ne 0$, o sistema tem solução única.\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $D = 0$, o sistema não tem solução única (é impossível ou indeterminado).";
  }
  var sol=[];
  vn.forEach(function(k,j){var Dj=det(sub(j));L.push("D_{"+k+"} = "+mat(sub(j)));L.push("D_{"+k+"} = "+nf(Dj));L.push(k+" = \\frac{D_{"+k+"}}{D}");L.push(k+" = "+nf(Dj/D));sol.push(k+" = "+nf(Dj/D))});
  var vals=vn.map(function(k,j){return det(sub(j))/D});
  M.forEach(function(r,i){var lhs=r.map(function(c,j){return c?"("+nf(c)+")\\cdot("+nf(vals[j])+")":null}).filter(Boolean).join(" + ");L.push(lhs+" = "+nf(r.reduce(function(a,c,j){return a+c*vals[j]},0)))});
  return "**Sistema "+nEq+"×"+nEq+" (regra de Cramer)**\n\n**Método:** $D$ é o determinante da matriz dos coeficientes; $D_x$, $D_y$, ... obtêm-se trocando a coluna da incógnita pelos termos independentes, e cada incógnita é $\\frac{D_i}{D}$. Verifica-se substituindo nas equações.\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:**\n\n"+sol.map(function(z){return "$"+z+"$"}).join("\n\n");
 }catch(_){return null}
}

/* ---------- equacoes exponenciais, logaritmicas e trigonometricas (incognita so de um lado, ou soma de logaritmos) ---------- */
function comandoEqTrans(q){
 try{
  q=String(q||"").trim();if(!q||q.length>120)return null;
  var o=q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[−–]/g,"-").replace(/×/g,"*").replace(/,/g,".").replace(/\bsen\(/g,"sin(").replace(/\btg\(/g,"tan(");
  o=o.replace(/^(?:por favor[, ]*)?(?:resolva|resolve|resolver|determine|determina|calcule|calcula|equacao)\s*:?\s*/,"").replace(/\s+/g,"");
  if((o.match(/=/g)||[]).length!==1||/[<>]/.test(o))return null;
  /* logN(...) -> (ln(...)/ln(N)) */
  var bm=/log_?(\d+(?:\.\d+)?)\(/;
  function balanced(t,i){var d=0,j=i;for(;j<t.length;j++){if(t.charAt(j)==="(")d++;else if(t.charAt(j)===")"){d--;if(!d)break}}return j}
  var guard=0,m2;
  while((m2=bm.exec(o))&&guard++<6){var a0=m2.index+m2[0].length-1,j=balanced(o,a0);o=o.slice(0,m2.index)+"(ln"+o.slice(a0,j+1)+"/ln("+m2[1]+"))"+o.slice(j+1)}
  if(!/(sin|cos|tan|log|ln|exp)\(|\^\(?[a-z0-9+\-*.]*[a-z]|\d\^[a-z]/.test(o))return null;
  if(/[^a-z0-9+\-*\/^().=]/.test(o))return null;
  var sides=o.split("="),vs=(o.replace(/sin|cos|tan|log|ln|exp|sqrt/g,"").match(/[a-z]/g)||[]);if(!vs.length)return null;
  var v=vs[0];if(vs.some(function(z){return z!==v}))return null;
  var LS=sides[0],RS=sides[1],tx=function(nd){return LD.tex(nd)};
  var AL=LD.parse(LS),AR=LD.parse(RS);
  var hasX=function(nd){return !!LD.vars(nd)[v]};
  function num(nd){var e0={};return LD.ev(nd,e0)}
  function F(x){var r=Math.round(x*1e6)/1e6;if(r===0)r=0;for(var d=2;d<=12;d++){var nn=r*d;if(Math.abs(nn-Math.round(nn))<1e-6&&Math.abs(r-Math.round(r))>1e-6){var a=Math.round(nn);return (a<0?"-":"")+"\\frac{"+Math.abs(a)+"}{"+d+"}"}}return String(r).replace(".",",")}
  function Fr(x){return String(Math.round(x*1e6)/1e6).replace(".",",")}
  var node,c;
  if(hasX(AL)&&!hasX(AR)){node=AL;c=num(AR)}else if(!hasX(AL)&&hasX(AR)){node=AR;c=num(AL)}else return null;
  if(!isFinite(c))return null;
  function tx2(nd){if(nd.k==="/"&&nd.a.k==="f"&&nd.a.n==="ln"&&hasX(nd.a.a)&&nd.b.k==="f"&&nd.b.n==="ln"&&!hasX(nd.b.a))return "\\log_{"+F(num(nd.b.a))+"}\\left("+tx(nd.a.a)+"\\right)";return tx(nd)}
  var L=[tx2(AL)+" = "+tx2(AR)],trig=null,logs=false,lastLine=L[0];
  function push(nd,cv){var ln=tx(nd)+" = "+F(cv);if(ln!==lastLine){L.push(ln);lastLine=ln}}
  /* soma de logaritmos de mesma base */
  function logTerm(nd){ /* devolve {u:no, s:+-1} se for ln(u)/ln(N) ou ln(u) */
   var sg=1;if(nd.k==="*"&&nd.a.length===2&&nd.a[0].k==="n"&&Math.abs(nd.a[0].v)===1){sg=nd.a[0].v;nd=nd.a[1]}
   if(nd.k==="f"&&(nd.n==="ln"||nd.n==="log")&&hasX(nd.a))return {u:nd.a,s:sg,b:nd.n==="ln"?Math.E:10};
   if(nd.k==="/"&&nd.a.k==="f"&&nd.a.n==="ln"&&hasX(nd.a.a)&&!hasX(nd.b)&&nd.b.k==="f"&&nd.b.n==="ln")return {u:nd.a.a,s:sg,b:num(nd.b.a)};
   return null}
  if(node.k==="+"){
   var xs=node.a.filter(hasX),ks=node.a.filter(function(z){return !hasX(z)}),cs=ks.reduce(function(a,z){return a+num(z)},0);
   var lt=xs.map(logTerm);
   if(xs.length>=2&&lt.every(function(z){return z})&&lt.every(function(z){return Math.abs(z.b-lt[0].b)<1e-9})){
    var B=lt[0].b,Bn=Math.abs(B-Math.E)<1e-9?"\\ln":(Math.abs(B-10)<1e-9?"\\log":"\\log_{"+F(B)+"}"),cc=c-cs;
    var Us=lt.filter(function(z){return z.s>0}).map(function(z){return z.u}),Ds=lt.filter(function(z){return z.s<0}).map(function(z){return z.u});
    var pr=function(arr){return arr.map(function(z){return "\\left("+tx(z)+"\\right)"}).join("")};
    var sumT=lt.map(function(z,i){return (i?(z.s<0?" - ":" + "):(z.s<0?"-":""))+Bn+"\\left("+tx(z.u)+"\\right)"}).join("");
    L=[sumT+" = "+F(cc)];
    L.push(Bn+"\\left("+(Ds.length?"\\frac{"+pr(Us)+"}{"+pr(Ds)+"}":pr(Us))+"\\right) = "+F(cc));
    var Bc=Math.pow(B,cc);
    L.push((Ds.length?"\\frac{"+pr(Us)+"}{"+pr(Ds)+"}":pr(Us))+" = "+F(Bc));
    var strU=Us.map(function(z){return "("+LD_s(z)+")"}).join("*"),strD=Ds.map(function(z){return "("+LD_s(z)+")"}).join("*");
    function LD_s(z){return tex2str(z)}
    function tex2str(z){ /* nó -> texto avaliavel */
     if(z.k==="n")return "("+z.v+")";if(z.k==="v")return z.n;
     if(z.k==="+")return "("+z.a.map(tex2str).join("+")+")";if(z.k==="*")return "("+z.a.map(tex2str).join("*")+")";
     if(z.k==="/")return "("+tex2str(z.a)+"/"+tex2str(z.b)+")";if(z.k==="^")return "("+tex2str(z.a)+"^"+tex2str(z.b)+")";
     if(z.k==="f")return z.n+"("+tex2str(z.a)+")";return "0"}
    var pstr="("+(strU||"1")+")-("+Bc+")*("+(strD||"1")+")",pa=LD.parse(pstr),g=function(x){var e1={};e1[v]=x;return LD.ev(pa,e1)};
    var c0=g(0),c1=(g(1)-g(-1))/2,c2=(g(1)+g(-1)-2*c0)/2;
    if(Math.abs(g(2)-(c2*4+c1*2+c0))>1e-7||Math.abs(g(3)-(c2*9+c1*3+c0))>1e-7)return null;
    var pol=function(){var t="",ks2=[[c2,v+"^{2}"],[c1,v],[c0,""]];ks2.forEach(function(p){if(Math.abs(p[0])<1e-12)return;var mg=Math.abs(p[0]),b=p[1]===""?F(mg):(Math.abs(mg-1)<1e-12?"":F(mg))+p[1];t+=t===""?(p[0]<0?"-":"")+b:(p[0]<0?" - ":" + ")+b});return t||"0"}();
    L.push(pol+" = 0");
    var rts=[];
    if(Math.abs(c2)>1e-12){var Dl=c1*c1-4*c2*c0;L.push("\\Delta = "+F(Dl));if(Dl>=-1e-12){var sq=Math.sqrt(Math.max(Dl,0));rts=Dl<1e-12?[-c1/(2*c2)]:[(-c1-sq)/(2*c2),(-c1+sq)/(2*c2)].sort(function(a,b){return a-b});rts.forEach(function(r,i){L.push(v+"_{"+(i+1)+"} = "+F(r))})}}
    else if(Math.abs(c1)>1e-12){rts=[-c0/c1];L.push(v+" = "+F(rts[0]))}
    var ok=[],rej=[];
    rts.forEach(function(r){var dom=lt.every(function(z){var e1={};e1[v]=r;return LD.ev(z.u,e1)>1e-12});(dom?ok:rej).push(r)});
    rej.forEach(function(r){L.push("\\text{Rejeitada: } "+v+" = "+F(r)+"\\text{, porque algum logaritmo ficaria com argumento} \\le 0")});
    L.push("S = \\{"+ok.map(F).join(", ")+"\\}");
    return "**Equação logarítmica** $"+tx(AL)+" = "+tx(AR)+"$\n\n**Propriedade:** a soma de logaritmos da mesma base é o logaritmo do produto (e a diferença, do quociente). Depois iguala-se o argumento a $b^{c}$ e confirma-se o domínio: os argumentos têm de ser positivos.\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** "+(ok.length?ok.map(function(r){return "$"+v+" = "+F(r)+"$"}).join(" ou "):"sem solução real");
   }
  }
  /* descascar */
  var steps=0;
  while(steps++<8){
   if(node.k==="v"){L.push(v+" = "+F(c));break}
   if(node.k==="+"){var xs2=node.a.filter(hasX);if(xs2.length!==1)return null;var sm=node.a.filter(function(z){return !hasX(z)}).reduce(function(a,z){return a+num(z)},0);node=xs2[0];c=c-sm;push(node,c);continue}
   if(node.k==="*"){var xf=node.a.filter(hasX);if(xf.length!==1)return null;var kf=node.a.filter(function(z){return !hasX(z)}).reduce(function(a,z){return a*num(z)},1);if(Math.abs(kf)<1e-12)return null;node=xf[0];c=c/kf;push(node,c);continue}
   if(node.k==="/"&&node.a.k==="f"&&node.a.n==="ln"&&hasX(node.a.a)&&node.b.k==="f"&&node.b.n==="ln"&&!hasX(node.b.a)){var NB=num(node.b.a);if(NB<=0||Math.abs(NB-1)<1e-12)return null;L.push(tx(node.a.a)+" = "+F(NB)+"^{"+F(c)+"}");lastLine="";c=Math.pow(NB,c);if(Math.abs(c-Math.round(c))<1e-9)c=Math.round(c);node=node.a.a;logs=true;push(node,c);continue}
   if(node.k==="/"){if(hasX(node.a)&&!hasX(node.b)){var kb=num(node.b);node=node.a;c=c*kb;push(node,c);continue}if(!hasX(node.a)&&hasX(node.b)){var ka=num(node.a);if(Math.abs(c)<1e-12)return null;node=node.b;c=ka/c;push(node,c);continue}return null}
   if(node.k==="^"){
    if(!hasX(node.a)&&hasX(node.b)){var ba=num(node.a);if(ba<=0||Math.abs(ba-1)<1e-12||c<=0)return null;var ex=Math.log(c)/Math.log(ba),exr=Math.round(ex);
     var ln1=tx(node.b)+" = \\log_{"+F(ba)+"}"+F(c);
     if(Math.abs(ex-exr)<1e-9){L.push(ln1);ex=exr}else{L.push(ln1)}
     node=node.b;c=ex;logs=true;push(node,c);continue}
    if(hasX(node.a)&&!hasX(node.b)&&Math.abs(num(node.b)-0.5)<1e-12){if(c<0)return null;node=node.a;c=c*c;L.push(tx(node)+" = "+F(c)+"\\quad\\text{(elevar ao quadrado)}");lastLine="";logs=true;continue}
    return null}
   if(node.k==="f"){
    if(node.n==="ln"||node.n==="log"){var bs=node.n==="ln"?Math.E:10,nm=node.n==="ln"?"e":"10";L.push(tx(node.a)+" = "+nm+"^{"+F(c)+"}");c=Math.pow(bs,c);node=node.a;logs=true;if(Math.abs(c-Math.round(c))<1e-9)c=Math.round(c);push(node,c);continue}
    if(node.n==="exp"){if(c<=0)return null;node=node.a;c=Math.log(c);L.push(tx(node)+" = \\ln "+F(Math.exp(c)));logs=true;continue}
    if(node.n==="sin"||node.n==="cos"||node.n==="tan"){trig={f:node.n,u:node.a,c:c};break}
    return null}
   return null;
  }
  if(trig){
   var fnT={sin:"\\sin",cos:"\\cos",tan:"\\tan"}[trig.f],cT=trig.c;
   if(trig.f!=="tan"&&Math.abs(cT)>1+1e-12)return fmtT(L,"Sem solução real",trig.f==="sin"?"O seno":"O cosseno");
   var th=trig.f==="sin"?Math.asin(cT):trig.f==="cos"?Math.acos(cT):Math.atan(cT);
   function pi(r){ /* multiplo racional de pi */ for(var d=1;d<=12;d++){var nn=r/Math.PI*d;if(Math.abs(nn-Math.round(nn))<1e-9){var a=Math.round(nn);if(a===0)return {t:"0",ok:true,r:0};var sg=a<0?"-":"";a=Math.abs(a);return {t:sg+(d===1?(a===1?"":a):"\\frac{"+(a===1?"":a)+"\\pi}{"+d+"}").toString().replace(/^(-?)(\d*)$/,"$1$2")+(d===1?"\\pi":""),ok:true,r:r}}}return {t:Fr(r),ok:false,r:r}}
   var ang;
   if(trig.f==="sin")ang=[th,Math.PI-th];else if(trig.f==="cos")ang=[th,-th];else ang=[th];
   var per=trig.f==="tan"?"k\\pi":"2k\\pi",uT=tx(trig.u);
   var fam=ang.map(function(a){var P=pi(a);return {a:a,t:P.t}});
   var uniq=[];fam.forEach(function(f){if(!uniq.some(function(g){return Math.abs(g.a-f.a)<1e-9}))uniq.push(f)});
   uniq.forEach(function(f){L.push(uT+" = "+f.t+(f.t==="0"?"":"")+" + "+per)});
   /* u linear: p x + q */
   var up=function(x){var e2={};e2[v]=x;return LD.ev(trig.u,e2)},q0=up(0),p1=up(1)-q0,out=[];
   if(Math.abs(up(2)-(2*p1+q0))>1e-9||Math.abs(p1)<1e-12)return null;
   var fin=uniq.map(function(f){return {a:(f.a-q0)/p1,per:(trig.f==="tan"?Math.PI:2*Math.PI)/p1}});
   if(!(Math.abs(p1-1)<1e-12&&Math.abs(q0)<1e-12)){
    uniq.forEach(function(f,i){var P=pi(fin[i].a),K=pi(fin[i].per);L.push(v+" = "+P.t+" + "+(K.t==="0"?"0":K.t.replace(/^1\\pi$/,"\\pi"))+"\\,k")})}
   L.push("k \\in \\mathbb{Z}");
   /* solucoes em [0, 2pi[ */
   var inT=[];fin.forEach(function(f){for(var kk=-12;kk<=12;kk++){var xv2=f.a+kk*f.per;if(xv2>=-1e-12&&xv2<2*Math.PI-1e-9)inT.push(xv2)}});
   inT.sort(function(a,b){return a-b});var inU=[];inT.forEach(function(x){if(!inU.length||Math.abs(x-inU[inU.length-1])>1e-9)inU.push(x)});
   var xvT=inU.map(function(x){return pi(x).t});
   L.push("S_{[0,2\\pi[} = \\{"+xvT.join(", ")+"\\}");
   return "**Equação trigonométrica** $"+tx(AL)+" = "+tx(AR)+"$\n\n**Método:** isolar a função trigonométrica e usar a solução geral: $\\sin u = c \\Rightarrow u = \\alpha + 2k\\pi$ ou $u = \\pi - \\alpha + 2k\\pi$; $\\cos u = c \\Rightarrow u = \\pm\\alpha + 2k\\pi$; $\\tan u = c \\Rightarrow u = \\alpha + k\\pi$.\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** "+fin.map(function(f){return "$"+v+" = "+pi(f.a).t+" + "+(pi(f.per).t.replace(/^1\\pi$/,"\\pi"))+"\\,k$"}).join(" ou ")+", com $k \\in \\mathbb{Z}$"
  }
  if(node.k!=="v")return null;
  /* verificacao numerica na equacao original */
  var e3={};e3[v]=c;var chk=LD.ev(AL,e3)-LD.ev(AR,e3);if(!isFinite(chk)||Math.abs(chk)>1e-6*(1+Math.abs(c)))return "**Resultado:** $"+v+" = "+F(c)+"$ não verifica a equação (solução rejeitada)";
  return "**Equação "+(logs?"exponencial/logarítmica":"")+"** $"+tx(AL)+" = "+tx(AR)+"$\n\n**Método:** isolar a incógnita aplicando a operação inversa de cada passo (potência com logaritmo, logaritmo com potência).\n\n$$\\begin{aligned}&"+L.join("\\\\")+"\\end{aligned}$$\n\n**Resultado:** $"+v+" = "+F(c)+"$";
  function fmtT(L2,t){return "**Resultado:** "+t+" (o valor pedido está fora de $[-1,1]$)."}
 }catch(_){if(window.__DBG)console.log("EQERR",_);return null}
}
function comandoIntegral(q,FL){
 try{
  q=String(q||"").trim();if(!q||q.length>200)return null;
  var n=q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  if(!/\b(integra\w*|integral|integrais|primitiv\w*|antiderivad\w*)\b|∫/.test(n))return null;
  if(/\b(o que e|que e|como se|para que serve|regras? d|formul|explica|significa|defini[cç]|exemplos? de|tabela)\b/.test(n)&&!/[=\d^\/*()+∫]/.test(n))return null;
  var SB={"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9","⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9"};
  var t=q,lim=null,NUM="(-?\\d+(?:[.,]\\d+)?|-?pi|-?π)";
  var pv=function(s){s=s.replace(",",".").replace("π","pi");var neg=s.charAt(0)==="-";if(neg)s=s.slice(1);var v=s==="pi"?Math.PI:parseFloat(s);return neg?-v:v};
  var mu=/∫\s*([₀-₉\-]+)\s*([⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/.exec(t);
  if(mu&&mu[2]){lim=[parseFloat(mu[1].replace(/[₀-₉]/g,function(c){return SB[c]})),parseFloat(mu[2].replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,function(c){return SB[c]}))];t=t.replace(mu[0],"∫")}
  else{
   var ma=/∫\s*_?\{?\s*(-?[\d.]+|-?pi)\s*\}?\s*\^\{?\s*(-?[\d.]+|-?pi)\s*\}?/i.exec(t);
   if(ma){lim=[pv(ma[1].toLowerCase()),pv(ma[2].toLowerCase())];t=t.replace(ma[0],"∫")}
  }
  if(!lim){
   var re=new RegExp("(?:\\b(?:de|desde|entre|limites?)\\s+)"+NUM+"\\s+(?:a|ate|até|e|ao|à|até\\s+a)\\s+"+NUM+"(?![\\w.])","i"),mm=re.exec(t);
   if(mm){lim=[pv(mm[1].toLowerCase()),pv(mm[2].toLowerCase())];t=t.replace(mm[0]," ")}
  }
  var ms=/(?:integra\w*|integral|integrais|primitiv\w*|antiderivad\w*|∫)\s*(.*)$/i.exec(t);
  var expr=ms?ms[1]:"";
  var lm=function(s){return s.replace(/^[\s:,;]+|[\s?!.,;:]+$/g,"")};
  expr=lm(expr);
  if(!expr)expr=lm(t.slice(0,ms?ms.index:0).replace(/\b(calcula|calcule|determina|determine|acha|ache|faz|faca|qual [eé]|a|o)\b/ig,""));
  expr=lm(expr.replace(/^(?:(?:definid[ao]s?|indefinid[ao]s?)\s+)?(?:(?:de|da|do|d[ao]s?)\s+)?(?:fun[cç][aã]o\s+)?/i,"").replace(/^(?:f|y|g|h)\s*(?:\(\s*[a-z]\s*\))?\s*=\s*/i,""));
  var x="",md=/\s*d([a-z])\s*$/.exec(expr);
  if(md&&expr.length>2){x=md[1];expr=lm(expr.slice(0,md.index))}
  expr=lm(expr.replace(/\b(entre|de)\s*$/i,""));
  if(!expr||expr.length>80||/=/.test(expr))return null;
  var r=LD.integrar(expr,x,lim);if(!r)return null;
  var X=r.x,T=LD.tex,dx="\\,d"+X;
  var fmt=function(v){if(!isFinite(v))return null;if(Math.abs(v-Math.round(v))<1e-9)return String(Math.round(v));for(var q2=2;q2<=500;q2++){var p2=Math.round(v*q2);if(Math.abs(v-p2/q2)<1e-9)return (p2<0?"-":"")+"\\frac{"+Math.abs(p2)+"}{"+q2+"}"}return String(Math.round(v*1e6)/1e6).replace(".","{,}")};
  var L=lim?lim.map(function(v){return Math.abs(v-Math.PI)<1e-9?"\\pi":Math.abs(v+Math.PI)<1e-9?"-\\pi":fmt(v)}):null;
  var o="**Integral"+(lim?" definido":"")+"** $\\int"+(lim?"_{"+L[0]+"}^{"+L[1]+"}":"")+" "+T(r.orig)+dx+"$\n\n";
  if(!FL&&r.passos.length){var vi={},ls=[];r.passos.forEach(function(p){var k=p.r+p.x;if(vi[k])return;vi[k]=1;ls.push("- **"+p.r+":** "+p.x)});o+=ls.join("\n")+"\n\n"}
  var li=null;try{li=LD.linhasI(r.orig,X)}catch(_){li=null}
  if(r.passos.length){var vi2={},ls2=[];r.passos.forEach(function(p){var k=p.r+p.x;if(vi2[k])return;vi2[k]=1;ls2.push("- **"+p.r+":** "+p.x)});window._lumeExpl="**Explicação passo a passo**\n\nO integral resolve-se por métodos, aplicados por ordem. Métodos usados:\n\n"+ls2.join("\n")+"\n\nNo fim confirma-se a primitiva derivando-a: tem de dar a função inicial."}
  var blk=function(ls){return "$$\\begin{aligned}&"+ls.join("\\\\")+"\\end{aligned}$$\n\n"};
  if(!lim){if(li){var l2=li.L.slice();l2[l2.length-1]+=" + C";o+=blk(l2)}o+="**Resultado:** $\\int "+T(r.orig)+dx+" = "+T(r.F)+" + C$";return o}
  if(r.aprox&&r.sim){
   var kv=r.sim.k,iv=kv*(lim[1]-lim[0])/2,ig="\\int_{"+L[0]+"}^{"+L[1]+"}",kf=fmt(kv),ivf=fmt(iv);
   if(kf!==null&&ivf!==null){
    var ls4=["I = "+ig+" "+T(r.orig)+dx,"I = "+ig+" "+T(r.sim.raw)+dx,
     "2I = "+ig+" \\left["+T(r.orig)+" + "+T(r.sim.raw)+"\\right]"+dx,"2I = "+ig+" "+kf+dx,"2I = "+kf+"\\,("+L[1]+" - "+L[0]+")","I = "+ivf];
    window._lumeExpl="**Propriedade usada**\n\nPara $\\int_a^b f(x)\\,dx$, a substituição $x \\to a+b-x$ dá o mesmo integral. Somando os dois, se $f(x)+f(a+b-x)$ for constante $k$, então $2I = k(b-a)$.";
    return o+"**Propriedade:** $\\displaystyle\\int_a^b f(x)\\,dx = \\int_a^b f(a+b-x)\\,dx$ (substituição $x \\to a+b-x$)\n\n"+blk(ls4)+"**Resultado:** $I = "+ivf+"$"}
  }
  if(r.aprox){var ap=fmt(r.val);o+="Não encontrei uma primitiva elementar, por isso calculei por aproximação numérica (Simpson).\n\n**Resultado:** $\\approx "+String(Math.round(r.val*1e6)/1e6).replace(".","{,}")+"$";return o}
  var vv=fmt(r.val);
  if(li){var l3=li.L.slice(),Fx=T(r.F),pb=T(LD.subV(r.F,X,{k:"n",v:lim[1]})),pa=T(LD.subV(r.F,X,{k:"n",v:lim[0]}));
   l3.push("&=\\left["+Fx+"\\right]_{"+L[0]+"}^{"+L[1]+"}");l3.push("&=\\left("+pb+"\\right)-\\left("+pa+"\\right)");if(vv!==null)l3.push("&="+vv);o+=blk(l3)}
  o+="**Resultado:** $"+(vv!==null?vv:"\\text{indefinido}")+"$"+(vv&&!/^-?\d+$|frac/.test(vv)?"":"");
  return o;
 }catch(e){return null}
}

/* Motor numerico geral: expressoes com varias variaveis e funcoes (x^x, xlnx, F=m*a...) para verificar condicoes e passos */
var LG=(function(){
 var FN={sqrt:Math.sqrt,asin:Math.asin,acos:Math.acos,atan:Math.atan,sin:Math.sin,cos:Math.cos,tan:Math.tan,log:Math.log10,ln:Math.log,exp:Math.exp,abs:Math.abs};
 var FNS=Object.keys(FN).sort(function(a,b){return b.length-a.length});
 function tok(t){
  t=t.toLowerCase().replace(/[−–]/g,"-").replace(/×|·/g,"*").replace(/÷/g,"/").replace(/(\d),(\d)/g,"$1.$2").replace(/[\[{]/g,"(").replace(/[\]}]/g,")");
  t=t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,function(m){return "^"+m.split("").map(function(h){return "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(h)}).join("")});
  var r=[],i=0,m;
  while(i<t.length){
   var c=t.charAt(i);
   if(/\s/.test(c)){i++;continue}
   if((m=/^\d+(?:\.\d+)?/.exec(t.slice(i)))){r.push({n:parseFloat(m[0])});i+=m[0].length;continue}
   if(/[a-z]/.test(c)){
    var run=/^[a-z]+/.exec(t.slice(i))[0],parts=[],j=0,temF=false;
    while(j<run.length){var f=null;for(var k=0;k<FNS.length;k++)if(run.substr(j,FNS[k].length)===FNS[k]){f=FNS[k];break}
     if(f){parts.push({f:f});j+=f.length;temF=true}else{parts.push({v:run.charAt(j)});j++}}
    if(run.length>=3&&!temF)throw 0;
    parts.forEach(function(p){r.push(p)});i+=run.length;continue}
   if("+-*/^()".indexOf(c)<0)throw 0;
   r.push({o:c});i++;
  }
  return r;
 }
 function parse(t){
  var tk=tok(t),p=0,vars={};
  function ok(o){return tk[p]&&tk[p].o===o}
  function inicio(x){return x&&(x.n!==undefined||x.v||x.f||x.o==="(")}
  function soma(){var a=termo();while(ok("+")||ok("-")){var o=tk[p++].o,b=termo();a=(function(a,b,o){return function(e){return o==="+"?a(e)+b(e):a(e)-b(e)}})(a,b,o)}return a}
  function termo(){var a=unario();
   while(ok("*")||ok("/")||inicio(tk[p])){var o="*";if(ok("*")||ok("/"))o=tk[p++].o;var b=unario();a=(function(a,b,o){return function(e){return o==="*"?a(e)*b(e):a(e)/b(e)}})(a,b,o)}
   return a}
  function unario(){if(ok("-")){p++;var a=unario();return function(e){return -a(e)}}if(ok("+")){p++;return unario()}return pot()}
  function pot(){var b=atom();if(ok("^")){p++;var x=unario();return function(e){return Math.pow(b(e),x(e))}}return b}
  function atom(){
   var k=tk[p++];if(!k)throw 0;
   if(k.n!==undefined)return function(){return k.n};
   if(k.v){vars[k.v]=1;return function(e){return e[k.v]}}
   if(k.f){var a;if(ok("(")){p++;a=soma();if(!ok(")"))throw 0;p++}else a=pot();var fn=FN[k.f];return function(e){return fn(a(e))}}
   if(k.o==="("){var r=soma();if(!ok(")"))throw 0;p++;return r}
   throw 0}
  var f=soma();if(p<tk.length)throw 0;
  return {f:f,vars:Object.keys(vars)};
 }
 return {parse:parse};
})();
function corrigirGeral(q,FL){
 try{
  var raw=String(q||"");if(raw.length>1500||(raw.match(/=/g)||[]).length<2)return null;
  var ls=raw.replace(/\r/g,"").replace(/<=>|=>|<->|->|[⇒⟹→⇔↔]/g,"\n").split(/\n+/).map(function(x){return x.trim()}).filter(Boolean);
  var STOP=/^(?:se|fazendo|fazemos|facamos|façamos|seja|considera\w*|chamando|chamemos|ponho|põe|poe|pomos|substitu\w*|sendo|suponha\w*|admitindo|vamos(?:\s+fazer)?|analis\w*|verific\w*|corrig\w*|confer\w*|avali\w*|revis\w*|ajud\w*|v[eê]|resolu[cç][aã]o|exerc[ií]cio|nest[ea]|ness[ea]|est[ea]|ess[ea]|isso|isto|voltando|onde errei|tá certo|ta certo|está certo|esta certo|[:\/\-…]|\.{2,})\s*/i;
  var itens=[],ign=0,regras=[];
  ls.forEach(function(l){
   var s=l.replace(/^(?:\d+\s*[\).:-]|[-•*]|passo\s*\d+\s*[:.-]?|linha\s*\d+\s*[:.-]?)\s*/i,"").replace(/[.;,]+\s*$/,"").trim(),pre="",m2;
   if((s.match(/=/g)||[]).length!==1){if(s.indexOf("=")>=0)ign++;return}
   var antes;do{antes=s;m2=STOP.exec(s);if(m2&&m2[0]){pre+=" "+m2[0];s=s.slice(m2[0].length)}}while(s!==antes&&s);
   var lado=s.split("="),A,B;
   if(/^[a-z]\s+\S/.test(lado[0])&&/(voltando|volta)/i.test(pre))lado[0]=lado[0].replace(/^[a-z]\s+/,"");
   try{A=LG.parse(lado[0]);B=LG.parse(lado[1])}catch(e){ign++;return}
   itens.push({txt:s.trim(),pre:pre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,""),A:A,B:B,L:lado[0].trim(),R:lado[1].trim()});
  });
  var pede=/\b(corrig|verific|confer|analis|avali|revis|errei|ajud)/i.test(raw)||/\b(certo|errado)\s*\?/i.test(raw);
  if(itens.length<2||(itens.length<3&&!pede))return null;
  var DK=/\b(se|fazendo|fazemos|facamos|seja|considera\w*|chamando|chamemos|ponho|poe|pomos|substitu\w*|sendo|suponha\w*|admitindo|vamos)\b/;
  var ND=itens.filter(function(it){return !DK.test(it.pre)}).length;
  if(ND<1)return null;
  function rnd(){return 0.7+Math.random()*1.9}
  function amostra(regs,vs){var e={};vs.forEach(function(v){e[v]=rnd()});regs.forEach(function(r){e[r.w]=r.expr.f(e)});return e}
  function livres(its,regs){var s={};its.forEach(function(it){it.A.vars.concat(it.B.vars).forEach(function(v){s[v]=1})});regs.forEach(function(r){r.expr.vars.concat([r.w]).forEach(function(v){s[v]=1})});var asg={};regs.forEach(function(r){asg[r.w]=1});return Object.keys(s).filter(function(v){return !asg[v]})}
  function num(x){return String(Math.round(x*1e4)/1e4).replace(".",",")}
  function pr(a,b){if(!isFinite(a)||!isFinite(b))return null;return Math.abs(a-b)<=1e-7*(1+Math.abs(a)+Math.abs(b))}
  function equiv(p,c,regs){
   var vs=livres([p,c],regs),k=null,n=0,i;
   for(i=0;i<12;i++){var e=amostra(regs,vs),dp=p.A.f(e)-p.B.f(e),dc=c.A.f(e)-c.B.f(e);
    if(!isFinite(dp)||!isFinite(dc))continue;n++;
    if(Math.abs(dp)<1e-9&&Math.abs(dc)<1e-9)continue;
    if(Math.abs(dp)<1e-9||Math.abs(dc)<1e-9)return false;
    var r=dc/dp;if(k===null)k=r;else if(Math.abs(r-k)>1e-6*(1+Math.abs(k)))return false}
   return n>=3}
  var out=[],erro=-1,msg="",prev=null,primeiro=null,tem=false;
  for(var i=0;i<itens.length;i++){
   var it=itens[i],n=out.length+1;
   if(DK.test(it.pre)){
    var Ls=/^[a-z]$/.test(it.L),Rs=/^[a-z]$/.test(it.R);
    var w=null,ex=null;
    if(Rs&&it.A.vars.indexOf(it.R)<0){w=it.R;ex=it.A}else if(Ls&&it.B.vars.indexOf(it.L)<0){w=it.L;ex=it.B}
    if(w){regras.push({w:w,expr:ex});out.push(n+". `"+it.txt+"`  condição entendida: "+w+" passa a valer "+(w===it.R?it.L:it.R));continue}
    var vs2=livres([it],regras),bad=null,e2;
    for(var z=0;z<8&&!bad;z++){e2=amostra(regras,vs2);var a=it.A.f(e2),b=it.B.f(e2);if(isFinite(a)&&isFinite(b)&&pr(a,b)===false)bad={e:e2,a:a,b:b}}
    if(bad){
     var ps=vs2.map(function(v){return v+" = "+num(bad.e[v])}).join(", ");
     var dica="";try{var ok2=true;for(var z2=0;z2<6;z2++){var e3=amostra(regras,vs2),a3=it.A.f(e3),b3=Math.exp(it.B.f(e3));if(isFinite(a3)&&isFinite(b3)&&pr(a3,b3)===false)ok2=false}if(ok2)dica=" Talvez quisesses `"+it.L+" = e^("+it.R+")`."}catch(_){}
     out.push(n+". `"+it.txt+"`  **condição falsa**");
     if(erro<0){erro=i;msg="`"+it.L+" = "+it.R+"` não é uma igualdade verdadeira. Com "+(ps||"valores quaisquer")+": o primeiro lado dá "+num(bad.a)+" e o segundo dá "+num(bad.b)+"."+dica}
    }else out.push(n+". `"+it.txt+"`  condição entendida (identidade verdadeira)");
    continue}
   if(!prev){prev=it;primeiro=it;out.push(n+". `"+it.txt+"`  (enunciado)");continue}
   var oke=equiv(prev,it,regras);
   if(!oke&&erro<0){erro=i;msg="este passo não decorre do anterior"+(regras.length?" nem com as condições dadas":"")+": testei valores diferentes e as equações não dão o mesmo resultado."}
   out.push(n+". `"+it.txt+"`"+(oke?"  certo":"  **erro**"));prev=it;
  }
  var r="**Correção da resolução**\n\n"+out.join("\n")+"\n\n";
  if(erro>=0)r+="**Primeiro erro, linha "+(erro+1)+":** "+msg;
  else r+="Todos os passos estão corretos"+(regras.length?" com as condições dadas":"")+".";
  if(erro>=0&&primeiro)window._lumeEqCorr=primeiro.txt;
  if(ign)r+="\n\n_Ignorei "+ign+(ign===1?" linha":" linhas")+" sem equação._";
  return r;
 }catch(e){return null}
}
function corrigirResolucao(q,FL){var r=corrigirResolucao0(q,FL);if(r)return r;return corrigirGeral(q,FL)}
function corrigirResolucao0(q,FL){
 try{
  var raw=String(q||"");if(raw.length>1500)return null;
  var pede=/\b(corrig[ei]\w*|verific[ao]\w*|confer[ei]\w*|analis[ae]\w*|avali[ae]\w*|revis[ao]\w*|v[eê] se (est[aá]|fiz|isto|isso)|errei|ajud[ao]\w*[^\n]{0,25}\b(exerc[ií]cio|resolu[cç][aã]o|conta|equa[cç][aã]o|problema))\b|\b(est[aá]|ficou|fiz)\s+(certo|bem|correto|errado|mal)|\b(certo|correto|bem|errado)\s*\?|\b(onde|em que (passo|linha))\s+(errei|errou|est[aá] o erro|me enganei)|\bsera que (est[aá]|fiz)/i.test(raw)||/^\s*(corrige|corrigir|verifica|verifique|confere|analisa|analise|avalia|ajuda|ajude|v[eê])\b/i.test(raw);
  var t=raw.replace(/\r/g,"").replace(/<=>|=>|<->|->|[⇒⟹→⇔↔]/g,"\n");
  var ls=t.split(/\n+/).map(function(x){return x.trim()}).filter(Boolean);
  if(/\n/.test(t)&&/\b(se|fazendo|fazemos|fa[cç]amos|seja|considera\w*|chamando|chamemos|p[oõ]e|ponho|substitu\w*|mudan[cç]a|vamos|sendo|suponha\w*|admitindo)\b/i.test(t)){var _cs=corrigirComSubst(ls,pede,FL);if(_cs)return _cs}
  var eqs=[],vars={},ignorou=0,G0=LP.grau;
  for(var i=0;i<ls.length;i++){
   var s0=ls[i].replace(/^(?:\d+\s*[\).:-]|[-•*]|passo\s*\d+\s*[:.-]?|linha\s*\d+\s*[:.-]?)\s*/i,"").replace(/^(?:resolve|resolva|resolver|calcula|calcule|corrige|corrigir|verifica|verifique|confere|analisa|analise|avalia|ajuda|ajude|v[eê]|exerc[ií]cio|problema|enunciado|a minha resolu[cç][aã]o|resolu[cç][aã]o)\b(?:[^=\n]*:|[^=\n]*?\s)\s*(?=[^=]*=)/i,"").trim();
   var mo=/^([a-z])\s*=\s*([^=]+?)\s*(?:\bou\b|\be\b|;|,)\s*\1\s*=\s*([^=]+?)\s*[.;]*$/i.exec(s0);
   if(mo){
    try{var v1=LP.poly(mo[2].toLowerCase(),{}),v2=LP.poly(mo[3].toLowerCase(),{});
     if(G0(v1)===0&&G0(v2)===0){vars[mo[1].toLowerCase()]=1;var pr=[v1[0]*v2[0],-(v1[0]+v2[0]),1];eqs.push({txt:s0.replace(/[.;]+$/,""),L:pr,R:[0],f:pr});continue}}catch(e){}
    ignorou++;continue}
   var pmm=/^([a-z])\s*=\s*(?:±|\+-|\+\/-)\s*([^=]+?)[.;]*$/i.exec(s0);
   if(pmm){try{var pv0=LP.poly(pmm[2].toLowerCase(),{});if(G0(pv0)===0){vars[pmm[1].toLowerCase()]=1;var pr0=[-pv0[0]*pv0[0],0,1];eqs.push({txt:s0.replace(/[.;]+$/,""),L:pr0,R:[0],f:pr0});continue}}catch(e){}ignorou++;continue}
   if((s0.match(/=/g)||[]).length!==1){ignorou++;continue}
   var lados=s0.toLowerCase().replace(/[.;]+$/,"").split("=");
   if(!lados[0].trim()||!lados[1].trim()){ignorou++;continue}
   var L,R;
   try{L=LP.poly(lados[0],vars);R=LP.poly(lados[1],vars)}catch(e){ignorou++;continue}
   if(Object.keys(vars).length>1)return null;
   eqs.push({txt:s0.replace(/[.;]+$/,""),L:L,R:R,f:LP.add(L,R,-1)});
  }
  var V=Object.keys(vars)[0];
  if(!V||eqs.length<2||(eqs.length<3&&!pede))return null;
  var G=LP.grau;
  function tira(a){return a.slice(0,G(a)+1)}
  function mono(a){a=tira(a);var c=a[a.length-1];if(Math.abs(c)<1e-12)return [0];return a.map(function(x){return x/c})}
  function igual(a,b){if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-7)return false;return true}
  function nulo(a){return G(a)===0&&Math.abs(a[0])<1e-12}
  function equiv(a,b){if(nulo(a)||nulo(b))return nulo(a)&&nulo(b);return igual(mono(a),mono(b))}
  function num(x){return String(Math.round(x*1e6)/1e6).replace(".",",")}
  function nome(j){return j===0?"termo independente":"termo em "+V+(j===1?"":j===2?"²":j===3?"³":"^"+j)}
  function diag(p,c){
   var g0=diagG(p,c);if(/^mudaste/.test(g0))return g0;
   if(G(p.f)===1&&G(c.f)===1&&Math.abs(c.f[1])>1e-12){
    var vp=-p.f[0]/p.f[1],vc=-c.f[0]/c.f[1];
    return "a solução desta linha é "+V+" = "+num(vc)+", mas a da linha anterior é "+V+" = "+num(vp)+".";
   }
   if(G(p.f)===2&&G(c.f)===1&&Math.abs(c.f[1])>1e-12){
    var A2=p.f[2],B2=p.f[1],C2=p.f[0],D2=B2*B2-4*A2*C2,vc2=-c.f[0]/c.f[1];
    if(D2>=0){var r1=(-B2-Math.sqrt(D2))/(2*A2),r2=(-B2+Math.sqrt(D2))/(2*A2);
     if(Math.abs(vc2-r1)<1e-7||Math.abs(vc2-r2)<1e-7){var out2=Math.abs(vc2-r1)<1e-7?r2:r1;return V+" = "+num(vc2)+" é uma solução, mas falta "+V+" = "+num(out2)+": a equação do 2.º grau tem duas soluções."}}
   }
   return g0;
  }
  function diagG(p,c){
   var n=Math.max(p.f.length,c.f.length),a=[],b=[],i;for(i=0;i<n;i++){a.push(p.f[i]||0);b.push(c.f[i]||0)}
   var ks=[1,-1];for(i=0;i<n;i++)if(Math.abs(a[i])>1e-12&&Math.abs(b[i])>1e-12)ks.push(b[i]/a[i]);
   var best=null;
   ks.forEach(function(k){var r=[];for(var j=0;j<n;j++)if(Math.abs(b[j]-k*a[j])>1e-7)r.push(j);if(!best||r.length<best.r.length)best={k:k,r:r}});
   if(!best||best.r.length===0)return "este passo não é equivalente ao anterior.";
   if(best.r.length===1){
    var j=best.r[0],esp=best.k*a[j],got=b[j],d=got-esp;
    if(best.k===1){
     var cand=[p.L[j]||0,p.R[j]||0];
     for(var q2=0;q2<2;q2++)if(Math.abs(cand[q2])>1e-12&&Math.abs(Math.abs(d)-2*Math.abs(cand[q2]))<1e-7)
      return "mudaste o "+nome(j)+" ("+num(Math.abs(cand[q2]))+") de lado sem trocar o sinal.";
    }
    if(Math.abs(esp+got)<1e-7&&Math.abs(got)>1e-12)return "erro de sinal no "+nome(j)+": devia ficar "+num(esp)+" e ficou "+num(got)+" (com tudo passado para um lado).";
    return "conta errada no "+nome(j)+": devia dar "+num(esp)+" e deu "+num(got)+" (com tudo passado para um lado).";
   }
   return "vários termos mudaram de forma incoerente; refaz este passo com calma.";
  }
  var out=[],erro=-1,msg="";
  for(var i2=0;i2<eqs.length;i2++){
   var ok=true;
   if(i2>0&&!equiv(eqs[i2-1].f,eqs[i2].f)){ok=false;if(erro<0){erro=i2;msg=diag(eqs[i2-1],eqs[i2])}}
   out.push((i2+1)+". `"+eqs[i2].txt+"`"+(i2===0?"  (enunciado)":ok?"  certo":"  **erro**"));
  }
  if(erro>=0)for(var i3=erro+1;i3<eqs.length;i3++){
   var bate=equiv(eqs[0].f,eqs[i3].f);
   out[i3]=out[i3].replace(/  (certo|\*\*erro\*\*)$/,"")+(bate?"  volta a ser equivalente ao enunciado":"  não equivalente ao enunciado");
  }
  var f0=tira(eqs[0].f),sol=[];
  if(G(f0)===1)sol=[-f0[0]/f0[1]];
  else if(G(f0)===2){var A=f0[2],B=f0[1],C=f0[0],D=B*B-4*A*C;if(D>0)sol=[(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)];else if(Math.abs(D)<1e-12)sol=[-B/(2*A)]}
  var rs=sol.length?sol.map(function(v){return V+" = "+num(v)}).join("  ou  "):"";
  var r="**Correção da resolução**\n\n"+out.join("\n")+"\n\n";
  if(erro>=0){
   window._lumeEqCorr=eqs[0].txt;
   r+="**Primeiro erro, linha "+(erro+1)+":** de `"+eqs[erro-1].txt+"` para `"+eqs[erro].txt+"`, "+msg;
   if(rs)r+="\n\n**Resposta certa:** "+rs;
   r+=FL?"\n\nQueres só o resultado? Escreve `resolve "+eqs[0].txt+"`.":"\n\nQueres a resolução passo a passo? Escreve só a equação: `"+eqs[0].txt+"`.";
  }else{
   var u=eqs[eqs.length-1],g=G(tira(u.f)),fin="";
   if(g===1){var v=-u.f[0]/u.f[1],o0=eqs[0].f,val=0;for(var k=o0.length-1;k>=0;k--)val=val*v+o0[k];fin=Math.abs(val)<1e-7?"Substituindo "+V+" = "+num(v)+" na equação original dá os dois lados iguais: confere.":"Atenção: com "+V+" = "+num(v)+" a equação original não se verifica."}
   r+="Todos os passos estão corretos."+(fin?" "+fin:"")+(rs&&g!==1?" Resposta: "+rs+".":"");
  }
  if(ignorou&&!(ignorou===1&&pede&&!/=/.test(ls[0]||"")))r+="\n\n_Ignorei "+ignorou+(ignorou===1?" linha":" linhas")+" sem equação._";
  return r;
 }catch(e){return null}
}
/* Registo local das perguntas a que o Lume nao soube responder (so neste aparelho; ver com "mostra as perguntas sem resposta" depois de desbloquear) */
window.lumeRegistarSemResposta=function(q){
 try{
  q=String(q||"").trim().replace(/\s+/g," ");
  if(q.length<4||q.length>200||q.indexOf("```")>=0)return;
  var k=norm(q).replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
  if(!k||/^(ok|sim|nao|obrigado|obrigada|tchau|adeus)$/.test(k))return;
  var L=JSON.parse(localStorage.getItem("lume_sem_resposta")||"[]"),f=false;
  for(var i=0;i<L.length;i++)if(L[i].k===k){L[i].n++;L[i].t=Date.now();f=true;break}
  if(!f)L.push({k:k,q:q,n:1,t:Date.now()});
  if(L.length>300){L.sort(function(a,b){return b.n-a.n||b.t-a.t});L=L.slice(0,300)}
  localStorage.setItem("lume_sem_resposta",JSON.stringify(L));
 }catch(e){}
};
function comandoSemResposta(q){
 var t=norm(q).replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim(),lib="";
 try{lib=localStorage.getItem("lume_lib")||""}catch(e){}
 if(!lib)return null;
 if(/^(limpa|apaga|limpar) (as )?perguntas sem resposta$/.test(t)){try{localStorage.removeItem("lume_sem_resposta")}catch(e){}return "Lista de perguntas sem resposta apagada."}
 if(!/^(mostra|mostrar|ver|lista|listar|exporta|exportar) (as )?perguntas sem resposta$/.test(t))return null;
 var L=[];try{L=JSON.parse(localStorage.getItem("lume_sem_resposta")||"[]")}catch(e){}
 if(!L.length)return "Ainda não há perguntas sem resposta registadas neste aparelho.";
 L.sort(function(a,b){return b.n-a.n||b.t-a.t});
 var top=L.slice(0,30);
 return "**Perguntas sem resposta** ("+L.length+" no total, as 30 mais frequentes)\n\n"+top.map(function(x,i){return (i+1)+". ("+x.n+"x) "+x.q}).join("\n")+"\n\nPara copiar para os casos de treino:\n\n```\n"+top.map(function(x){return x.q+" | "}).join("\n")+"\n```";
}
function equacao(q){
 try{
 var s=String(q||"").toLowerCase().trim();
 if(!s||s.length>100)return null;
 s=s.replace(/^(?:por favor[, ]*)?(?:calcule|calcula|resolva|resolve|resolver|qual\s+(?:[eé]\s+)?o\s+valor\s+de)\s*/,"").replace(/[?!.\s]+$/,"");
 var lados=s.split("=");
 if(lados.length!==2||!lados[0].trim()||!lados[1].trim())return null;
 if(/\d\s+[a-z]\s+\d/.test(s))return null;
 var vars={};
 var add=LP.add,grau=LP.grau;
 function poly(t){return LP.poly(t,vars)}
 var m0=mx((lados[0].trim()+" = "+lados[1].trim()).replace(/[\[{]/g,"(").replace(/[\]}]/g,")"));
 function ER(t){return {f:"0",m:m0,p:[],e:t}}
 var l,r;
 try{l=poly(lados[0]);r=poly(lados[1])}
 catch(e){
  if(e==="nl")return ER("Só resolvo equações polinomiais até ao 8.º grau com uma incógnita.");
  if(e==="z")return ER("Não dá para dividir por zero.");
  return null;
 }
 var nv=Object.keys(vars);
 if(!nv.length)return null;
 if(nv.length>1)return ER("Só resolvo equações com uma incógnita.");
 var X=nv[0],P=add(l,r,-1),g=grau(P);
 function Z(v){return Math.abs(v)<1e-12?0:v}
 var c0=Z(P[0]||0),c1=Z(P[1]||0),c2=Z(P[2]||0);
 function F(n){n=Math.round(n*1e6)/1e6;if(n===0)n=0;return String(n).replace(".",",").replace("-","−")}
 if(grau(P)>2){
  /* equacoes de grau 3 a 8: evidencia, binomio, bi-quadrada, raizes racionais (Ruffini) e aproximacao */
  var SUPD2="⁰¹²³⁴⁵⁶⁷⁸⁹";
  var sup=function(k){return String(k).split("").map(function(h){return SUPD2.charAt(+h)}).join("")};
  var pt=function(a){var o="";for(var k=a.length-1;k>=0;k--){var c=Z(a[k]||0);if(c===0)continue;var mg=Math.abs(c),pw=k===0?"":X+(k===1?"":sup(k)),bd=k===0?F(mg):(mg===1?"":F(mg))+pw;o+=o===""?(c<0?"−":"")+bd:" "+(c<0?"−":"+")+" "+bd}return o||"0"};
  var Q=P.slice(0,grau(P)+1).map(Z),L3=["Passar tudo para o mesmo lado: "+mx(pt(Q)+" = 0")],rts=[];
  var ev=function(a,x){var s=0;for(var k=a.length-1;k>=0;k--)s=s*x+a[k];return s};
  var quad=function(a){var g=grau(a);if(g===1){rts.push(-a[0]/a[1]);return}if(g===2){var D=a[1]*a[1]-4*a[2]*a[0];if(Math.abs(D)<1e-9)D=0;if(D<0){L3.push("O fator "+mx(pt(a))+" tem "+mx("Δ = "+F(D))+", negativo: não dá raízes reais");return}if(D===0)rts.push(-a[1]/(2*a[2]));else{rts.push((-a[1]-Math.sqrt(D))/(2*a[2]));rts.push((-a[1]+Math.sqrt(D))/(2*a[2]))}L3.push("Fórmula resolvente em "+mx(pt(a))+": "+mx("Δ = "+F(D)))}};
  var k0=0;while(k0<Q.length&&Q[k0]===0)k0++;
  if(k0>0){Q=Q.slice(k0);rts.push(0);L3.push("Pôr "+mx(X+(k0>1?sup(k0):""))+" em evidência: "+mx(X+(k0>1?sup(k0):"")+"("+pt(Q)+") = 0")+", logo "+mx(X+" = 0")+" é solução")}
  var n3=grau(Q),meio=Q.slice(1,n3).every(function(c){return c===0});
  if(n3<=2)quad(Q);
  else if(meio){
   var cc=-Q[0]/Q[n3];L3.push("Isolar a potência: "+mx(X+sup(n3)+" = "+F(cc)));
   if(n3%2===1){var rv=cc<0?-Math.pow(-cc,1/n3):Math.pow(cc,1/n3);rts.push(rv);L3.push("Raiz de índice "+n3+": "+mx(X+" = "+F(rv)))}
   else if(cc<-1e-12)L3.push("Uma potência par nunca é negativa: sem solução real");
   else if(Math.abs(cc)<1e-12)rts.push(0);
   else{var rv2=Math.pow(cc,1/n3);rts.push(-rv2);rts.push(rv2);L3.push("Raiz de índice "+n3+" (duas soluções, por ser par): "+mx(X+" = ± "+F(rv2)))}
  }else if(n3===4&&Q[1]===0&&Q[3]===0){
   L3.push("Equação bi-quadrada. Fazendo "+mx(X+"² = t")+": "+mx(Q[4]===1?"t² "+pt([0,Q[2]]).replace(X,"t")+" "+(Q[0]<0?"−":"+")+" "+F(Math.abs(Q[0]))+" = 0":F(Q[4])+"t² "+(Q[2]<0?"−":"+")+" "+F(Math.abs(Q[2]))+"t "+(Q[0]<0?"−":"+")+" "+F(Math.abs(Q[0]))+" = 0"));
   var Dt=Q[2]*Q[2]-4*Q[4]*Q[0],ts=[];
   if(Dt>=-1e-9){Dt=Math.max(Dt,0);ts=Dt===0?[-Q[2]/(2*Q[4])]:[(-Q[2]-Math.sqrt(Dt))/(2*Q[4]),(-Q[2]+Math.sqrt(Dt))/(2*Q[4])]}
   L3.push("Resolvendo em t: "+(ts.length?ts.map(function(t){return mx("t = "+F(t))}).join(" e "):"sem solução real"));
   ts.forEach(function(t){if(t<-1e-12)L3.push("Voltando a "+mx(X+"² = "+F(t))+": impossível (quadrado negativo)");else if(Math.abs(t)<1e-12){rts.push(0);L3.push("Voltando a "+mx(X+"² = 0")+": "+mx(X+" = 0"))}else{var sr=Math.sqrt(t);rts.push(-sr);rts.push(sr);L3.push("Voltando a "+mx(X+"² = "+F(t))+": "+mx(X+" = ± "+F(sr)))}});
  }else{
   var ent=Q.slice(),mult=1;for(var tt2=0;tt2<8&&ent.some(function(c){return Math.abs(c-Math.round(c))>1e-9});tt2++){ent=ent.map(function(c){return c*10});mult*=10}
   var okI=ent.every(function(c){return Math.abs(c-Math.round(c))<1e-9&&Math.abs(c)<1e9});
   if(okI){
    ent=ent.map(Math.round);
    var divs=function(m){m=Math.abs(m);var r=[];for(var i=1;i*i<=m&&i<=100000;i++)if(m%i===0){r.push(i);if(i*i!==m)r.push(m/i)}return r};
    var cur=ent.slice(),guard=0;
    while(grau(cur)>2&&guard++<8){
     var a0=cur[0],an=cur[grau(cur)],achou=null;
     if(a0===0){achou=0}else{
      var pd=divs(a0),qd=divs(an),cand=[];
      pd.forEach(function(p){qd.forEach(function(q){cand.push(p/q);cand.push(-p/q)})});
      cand.sort(function(x,y){return Math.abs(x)-Math.abs(y)});
      for(var ci=0;ci<cand.length;ci++)if(Math.abs(ev(cur,cand[ci]))<1e-7){achou=cand[ci];break}
     }
     if(achou===null)break;
     var g2=grau(cur),qt=[],rem=cur[g2];for(var kk=g2-1;kk>=0;kk--){qt[kk]=rem;rem=cur[kk]+rem*achou}
     rts.push(achou);cur=qt;
     L3.push("Testando divisores do termo independente: "+mx(X+" = "+F(achou))+" é raiz. Dividindo por "+mx("("+X+(achou<0?" + ":" − ")+F(Math.abs(achou))+")")+" fica "+mx(pt(cur)+" = 0"));
    }
    if(grau(cur)<=2)quad(cur);
    else{
     L3.push("O resto "+mx(pt(cur)+" = 0")+" não tem raízes racionais: valores aproximados");
     var R0=1+Math.max.apply(null,cur.slice(0,-1).map(function(c){return Math.abs(c/cur[cur.length-1])})),pas=4000,xa=-R0,fa=ev(cur,xa);
     for(var s2=1;s2<=pas;s2++){var xb=-R0+2*R0*s2/pas,fb=ev(cur,xb);if(fa===0)rts.push(xa);else if(fa*fb<0){var lo=xa,hi=xb;for(var it=0;it<80;it++){var md=(lo+hi)/2;if(ev(cur,lo)*ev(cur,md)<=0)hi=md;else lo=md}rts.push((lo+hi)/2)}xa=xb;fa=fb}
    }
   }else return ER("Só resolvo equações do 3.º grau ou superior com coeficientes decimais simples.");
  }
  var ur=[];rts.sort(function(x,y){return x-y}).forEach(function(v){if(!ur.length||Math.abs(v-ur[ur.length-1])>1e-6)ur.push(v)});
  var rs3=ur.length?ur.map(function(v){return mx(X+" = "+F(v))}).join("; "):"sem solução real";
  L3.push(ur.length?"Soluções reais: "+rs3:"A equação não tem solução real");
  return {f:ur.length?String(Math.round(ur[0]*1e9)/1e9):"0",m:m0,p:passos(L3),e:"",r:ur.length?rs3:"sem solução real"};
 }
 function W(n){return n<0?"("+F(n)+")":F(n)}
 function termos(a,b,c){
  var out="";
  [[a,X+"²"],[b,X],[c,""]].forEach(function(t){
   var k=t[0];if(k===0)return;
   var mag=Math.abs(k),body=t[1]===""?F(mag):(mag===1?"":F(mag))+t[1];
   out+=out===""?(k<0?"−":"")+body:" "+(k<0?"−":"+")+" "+body;
  });
  return out||"0";
 }
 function passos(L){var n=L.length;return L.map(function(t,k){return (k===0?"Primeiro: ":k===n-1?"Por fim: ":"Depois: ")+t})}
 function arred(v){return String(Math.round(v*1e9)/1e9)}
 if(c2!==0){
  var a=c2,b=c1,c=c0,D=b*b-4*a*c;if(Math.abs(D)<1e-9)D=0;
  var dTxt="Discriminante: "+mx("Δ = b² − 4·a·c = "+W(b)+"² − 4 × "+W(a)+" × "+W(c)+" = "+F(D));
  var L=["Passar tudo para o mesmo lado: "+mx(termos(a,b,c)+" = 0"),"Coeficientes: "+mx("a = "+F(a)+", b = "+F(b)+", c = "+F(c)),dTxt],x1,res;
  if(D<0){L.push("Como "+mx("Δ")+" é negativo, não existe raiz quadrada real de "+mx("Δ")+": a equação não tem solução real");return {f:"0",m:m0,p:passos(L),e:"",r:"sem solução real",q:{a:a,b:b,c:c,X:X}}}
  if(D===0){
   x1=-b/(2*a);L.push(mx(X+" = −b ÷ 2a = "+F(x1)));res=mx(X+" = "+F(x1))+" (raiz dupla)";
  }else{
   var sq=Math.sqrt(D);x1=(-b+sq)/(2*a);var x2=(-b-sq)/(2*a);
   L.push(mx("√Δ = "+F(sq)));L.push(mx(X+"₁ = (−b + √Δ) ÷ 2a = "+F(x1)));L.push(mx(X+"₂ = (−b − √Δ) ÷ 2a = "+F(x2)));
   res=mx(X+"₁ = "+F(x1))+" e "+mx(X+"₂ = "+F(x2));
  }
  return {f:arred(x1),m:m0,p:passos(L),e:"",r:res,q:{a:a,b:b,c:c,X:X}};
 }
 if(c1===0)return ER(c0===0?"Esta equação é verdadeira para qualquer valor de "+X+" (infinitas soluções).":"Esta equação não tem solução.");
 var A=c1,B=-c0,x=B/A,coef=(A===1?"":A===-1?"−":F(A))+X;
 var jt=function(ts){var o="";ts.forEach(function(t){var k=Z(t[0]);if(k===0)return;var mg=Math.abs(k),b=t[1]===""?F(mg):(mg===1?"":F(mg))+t[1];o+=o===""?(k<0?"−":"")+b:" "+(k<0?"−":"+")+" "+b});return o||"0"};
 var esq=jt([[l[1]||0,X],[-(r[1]||0),X]]),dir=jt([[r[0]||0,""],[-(l[0]||0),""]]),simp=coef+" = "+F(B);
 var L2=["Juntar os termos: "+mx(esq+" = "+dir)];
 if(simp!==esq+" = "+dir)L2.push("Simplificar: "+mx(simp));
 if(A!==1){L2.push("Dividir os dois lados por "+mx(F(A))+": "+mx(X+" = "+F(B)+" ÷ "+F(A)));L2.push(mx(X+" = "+F(x)))}
 return {f:arred(x),m:m0,p:passos(L2),e:"",r:mx(X+" = "+F(x)),tt:tTestes1(l,r,c1,c0,x,X)};
 }catch(err){return null}
}
/* Expressoes com uma letra e sem "=": 2x²+4x+8, 3x+5, (x+1)^2, e "2x²+4x+8 com x = 3".
   Sem valor para a letra, simplifica e descreve (grau, raizes); com valor, substitui e calcula, mostrando os termos. */
/* ===== Expressoes algebricas com fracoes (funcoes racionais) =====
   "1/x + 3", "x/2 + x/3", "2/(x-1) - 3/x", "(x²-9)/(x-3)", e "... com x = 2".
   Coeficientes racionais exactos; mmc dos denominadores, soma dos numeradores, simplificacao pelo mdc dos polinomios. */
var RF=(function(){
 function gi(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=b;b=a%b;a=t}return a}
 function Fr(n,d){if(d===undefined)d=1;if(d===0)throw "z";if(d<0){n=-n;d=-d}var g=gi(n,d)||1;if(Math.abs(n)>1e12||d>1e12)throw "g";return {n:n/g,d:d/g}}
 function fa(a,b){return Fr(a.n*b.d+b.n*a.d,a.d*b.d)}
 function fm(a,b){return Fr(a.n*b.n,a.d*b.d)}
 function fv(a,b){return Fr(a.n*b.d,a.d*b.n)}
 var Z0=Fr(0),U1=Fr(1);
 function tr(a){a=a.slice();while(a.length>1&&a[a.length-1].n===0)a.pop();return a.length?a:[Z0]}
 function nulo(a){return a.length===1&&a[0].n===0}
 function gr(a){return a.length-1}
 function pa(a,b,sg){var r=[],n=Math.max(a.length,b.length);for(var k=0;k<n;k++)r.push(fa(a[k]||Z0,fm(b[k]||Z0,Fr(sg))));return tr(r)}
 function pm(a,b){var r=[];for(var i=0;i<a.length;i++)for(var j=0;j<b.length;j++)r[i+j]=fa(r[i+j]||Z0,fm(a[i],b[j]));if(r.length>12)throw "g";return tr(r)}
 function pd(a,b){var q=[],r=a.slice(),lb=b[b.length-1];if(nulo(b))throw "z";for(var k=r.length-b.length;k>=0;k--){var c=fv(r[k+b.length-1]||Z0,lb);q[k]=c;for(var j=0;j<b.length;j++)r[k+j]=fa(r[k+j]||Z0,fm(fm(c,b[j]),Fr(-1)))}return {q:tr(q.length?q:[Z0]),r:tr(r.slice(0,Math.max(b.length-1,1)))}}
 function mdc(a,b){while(!nulo(b)){var r=pd(a,b).r;a=b;b=r}return a}
 function ints(a){var L=1;a.forEach(function(c){L=L/gi(L,c.d)*c.d});var v=a.map(function(c){return c.n*(L/c.d)});return {v:v,L:L}}
 /* forma inteira e primitiva (coeficiente principal positivo); devolve {p, k} com a = k * p */
 function prim(a){var t=ints(a),g=0;t.v.forEach(function(x){g=gi(g,x)});g=g||1;var s=a[a.length-1].n<0?-1:1;return {p:t.v.map(function(x){return Fr(s*x/g)}),k:Fr(s*g,t.L)}}
 function norm(n,d){
  if(nulo(n))return {n:[Z0],d:[U1]};
  var g=mdc(n,d);if(gr(g)>0){n=pd(n,g).q;d=pd(d,g).q}
  var pn=prim(n),pd2=prim(d),k=fv(pn.k,pd2.k);
  return {n:pm(pn.p,[Fr(k.n)]),d:pm(pd2.p,[Fr(k.d)])};
 }
 function rf(n,d){return norm(n,d)}
 function ra(a,b,sg){return rf(pa(pm(a.n,b.d),pm(b.n,a.d),sg),pm(a.d,b.d))}
 function rm(a,b){return rf(pm(a.n,b.n),pm(a.d,b.d))}
 function rd(a,b){if(nulo(b.n))throw "z";return rf(pm(a.n,b.d),pm(a.d,b.n))}
 function rp(a,k){var r={n:[U1],d:[U1]},b=k<0?{n:a.d,d:a.n}:a;if(k<0&&nulo(a.n))throw "z";for(var i=0;i<Math.abs(k);i++)r=rm(r,b);return r}
 function ev(P,x){var s=Z0;for(var k=P.length-1;k>=0;k--)s=fa(fm(s,x),P[k]);return s}
 function evf(P,x){var s=0;for(var k=P.length-1;k>=0;k--)s=s*x+P[k].n/P[k].d;return s}
 return {Fr:Fr,fa:fa,fm:fm,fv:fv,Z0:Z0,U1:U1,tr:tr,nulo:nulo,gr:gr,pa:pa,pm:pm,pd:pd,mdc:mdc,prim:prim,rf:rf,ra:ra,rm:rm,rd:rd,rp:rp,ev:ev,evf:evf,gi:gi,ints:ints}
})();
function racional(q){
 try{
 var s=String(q||"").toLowerCase().trim();
 if(!s||s.length>100)return null;
 s=s.replace(/^(?:por favor[, ]*)?(?:calcule|calcula|calcular|simplifique|simplifica|simplificar|resolva|resolve|resolver|efetue|efectue|reduza|reduz|reduzir|qual\s+(?:[eé]\s+)?o\s+valor\s+de|quanto\s+(?:[eé]|vale|d[aá]))\s*/,"").replace(/[?!.\s]+$/,"");
 var val=null,mv=/^(.*?)[,\s]*(?:com|para|quando|se|sendo|onde|e\s+se)?\s*\b([a-df-z])\s*(?:=|vale|for|igual\s+a)\s*(-|−)?\s*(\d+(?:[.,]\d+)?)$/.exec(s);
 if(mv&&mv[1].trim()){s=mv[1].trim();val=(mv[3]?-1:1)*parseFloat(mv[4].replace(",","."))}
 if(s.indexOf("=")>=0||!/[\/÷]/.test(s)||!/[a-df-z]/.test(s))return null;
 if(!/^[0-9a-df-z+\-−–*×/÷^().,\s²³⁴⁵⁶⁷⁸⁹]+$/.test(s))return null;
 if(/\d\s+[a-z]\s+\d/.test(s))return null;
 var t=s.replace(/[−–]/g,"-").replace(/×/g,"*").replace(/÷/g,"/").replace(/,/g,".");
 var SUPD="⁰¹²³⁴⁵⁶⁷⁸⁹",tk=[],i=0,m,c,vr=null;
 while(i<t.length){
  c=t.charAt(i);
  if(/\s/.test(c)){i++;continue}
  if((m=/^\d+(?:\.\d+)?/.exec(t.slice(i)))){var dc=m[0].split(".");tk.push({n:RF.Fr(parseInt(dc[0]+(dc[1]||""),10),Math.pow(10,(dc[1]||"").length))});i+=m[0].length;continue}
  if(/[a-z]/.test(c)){if(/[a-z]/.test(t.charAt(i+1))||(i>0&&/[a-z]/.test(t.charAt(i-1))))return null;if(vr&&vr!==c)return null;vr=c;tk.push({v:1});i++;continue}
  if((m=/^[⁰¹²³⁴⁵⁶⁷⁸⁹]+/.exec(t.slice(i)))){tk.push({o:"^"});tk.push({n:RF.Fr(parseInt(m[0].split("").map(function(h){return SUPD.indexOf(h)}).join(""),10)),e:1});i+=m[0].length;continue}
  tk.push({o:c});i++;
 }
 if(!vr)return null;
 var X=vr,tt=[];
 tk.forEach(function(b){var a=tt[tt.length-1];if(a&&(a.n!==undefined||a.v||a.o===")")&&(b.n!==undefined&&!b.e||b.v||b.o==="("))tt.push({o:"*"});tt.push(b)});
 var p=0;function ok(o){return tt[p]&&tt[p].o===o}
 function atom(){var k=tt[p++];if(!k)throw 0;if(k.n!==undefined)return {t:"n",v:k.n};if(k.v)return {t:"x"};if(k.o==="("){var r=soma();if(!ok(")"))throw 0;p++;return r}throw 0}
 function pot(){var b=atom();if(ok("^")){p++;var sg=1;if(ok("-")){p++;sg=-1}var k=tt[p++];if(!k||k.n===undefined||k.n.d!==1||k.n.n>8)throw 0;return {t:"^",a:b,k:sg*k.n.n}}return b}
 function un(){if(ok("-")){p++;return {t:"neg",a:un()}}if(ok("+")){p++;return un()}return pot()}
 function termo(){var r=un();while(ok("*")||ok("/")){var o=tt[p++].o;r={t:o,a:r,b:un()}}return r}
 var tops=null;
 function soma(top){var l=[{sg:1,nd:termo()}];while(ok("+")||ok("-")){var o=tt[p++].o;l.push({sg:o==="+"?1:-1,nd:termo()})}if(top)tops=l;var r=l[0].nd;for(var j=1;j<l.length;j++)r={t:l[j].sg>0?"+":"-",a:r,b:l[j].nd};return r}
 var ast=soma(true);if(p<tt.length)return null;
 var ONE=RF.rf([RF.U1],[RF.U1]);
 function E(n){
  switch(n.t){
   case "n":return RF.rf([n.v],[RF.U1]);
   case "x":return RF.rf([RF.Z0,RF.U1],[RF.U1]);
   case "neg":return RF.rm(E(n.a),RF.rf([RF.Fr(-1)],[RF.U1]));
   case "+":return RF.ra(E(n.a),E(n.b),1);
   case "-":return RF.ra(E(n.a),E(n.b),-1);
   case "*":return RF.rm(E(n.a),E(n.b));
   case "/":return RF.rd(E(n.a),E(n.b));
   case "^":return RF.rp(E(n.a),n.k);
  }
 }
 function EF(n,x){
  switch(n.t){
   case "n":return n.v.n/n.v.d;case "x":return x;case "neg":return -EF(n.a,x);
   case "+":return EF(n.a,x)+EF(n.b,x);case "-":return EF(n.a,x)-EF(n.b,x);
   case "*":return EF(n.a,x)*EF(n.b,x);case "/":return EF(n.a,x)/EF(n.b,x);case "^":return Math.pow(EF(n.a,x),n.k);
  }
 }
 var R=E(ast),terms=tops.map(function(o){return {sg:o.sg,r:E(o.nd),nd:o.nd}});
 /* formatacao */
 function F(n){return String(n).replace("-","−")}
 function pw(k){return k===0?"":k===1?X:X+"^{"+k+"}"}
 function pT(P){var o="",g=RF.gr(P);for(var k=g;k>=0;k--){var c=P[k];if(c.n===0&&g>0)continue;var nn=c.n,mag=Math.abs(nn),body=k===0?String(mag):(mag===1?"":String(mag))+pw(k);o+=o===""?(nn<0?"-":"")+body:" "+(nn<0?"-":"+")+" "+body}return o||"0"}
 function nt(P){var n=0;for(var k=0;k<P.length;k++)if(P[k].n!==0)n++;return n}
 function par(P){return nt(P)>1||(RF.gr(P)===0&&P[0].n<0)?"("+pT(P)+")":pT(P)}
 function fT(N,D){return RF.gr(D)===0&&D[0].n===1?pT(N):"\\frac{"+pT(N)+"}{"+pT(D)+"}"}
 function rT(r){return fT(r.n,r.d)}
 var L=[],Rstr=null,nome=function(){return mx(X)};
 var hasDen=false;terms.forEach(function(t){if(t.r.d.length>1||t.r.d[0].n!==1)hasDen=true});
 function den1(r){return r.d.length===1&&r.d[0].n===1}
 var varDen=terms.some(function(t){return t.r.d.length>1});
 /* condicoes de existencia: raizes racionais de denominadores lineares */
 function conds(ds){var out=[];function add(rt){var tx=rt.d===1?String(rt.n):"\\frac{"+rt.n+"}{"+rt.d+"}",z=X+" \\neq "+tx;if(out.indexOf(z)<0)out.push(z)}
  ds.forEach(function(D){
   if(RF.gr(D)===1)add(RF.fv(RF.fm(D[0],RF.Fr(-1)),D[1]));
   else if(RF.gr(D)===2){var A=D[2],B=D[1],C=D[0],dl=RF.fa(RF.fm(B,B),RF.fm(RF.Fr(-4),RF.fm(A,C))),sq=Math.sqrt(dl.n/dl.d);
    if(dl.n>=0&&Number.isInteger(dl.n)&&dl.d===1&&Number.isInteger(sq)){var tw=RF.fm(RF.Fr(2),A);add(RF.fv(RF.fa(RF.fm(B,RF.Fr(-1)),RF.Fr(sq)),tw));if(sq!==0)add(RF.fv(RF.fa(RF.fm(B,RF.Fr(-1)),RF.Fr(-sq)),tw))}}
  });return out}
 var orig=terms.map(function(t,k){return (k===0?(t.sg<0?"-":""):(t.sg<0?" - ":" + "))+(t.r.n.length>1&&k>0&&den1(t.r)&&false?"":rT(t.r))}).join("");
 var Dres=terms.filter(function(t){return !den1(t.r)}).map(function(t){return t.r.d});
 var nTermosDen=Dres.length;
 if(terms.length===1){
  var nd=terms[0].nd;if(nd.t!=="/")return null;
  var an=E(nd.a),bn=E(nd.b),rawN=RF.pm(an.n,bn.d),rawD=RF.pm(an.d,bn.n),g=RF.mdc(rawN,rawD);
  if(RF.gr(g)<1)return null;
  var gp=RF.prim(g).p;
  var cs=conds([bn.n]);
  orig=fT(rawN,rawD);
  if(cs.length)L.push("Condição para a expressão existir (o denominador não pode ser zero): "+mx(cs.join(",\\ ")));
  L.push("Há um fator comum no numerador e no denominador: "+mx(par(gp)));
  L.push("Dividir o numerador e o denominador por "+mx(par(gp))+": "+mx(fT(rawN,rawD)+" = "+fT(R.n,R.d)));
 }else{
  if(!hasDen)return null;
  var cs2=conds(Dres);
  if(cs2.length)L.push("Condições para a expressão existir (os denominadores não podem ser zero): "+mx(cs2.join(",\\ ")));
  /* mmc: parte numerica e parte polinomial */
  var dist=[];Dres.forEach(function(D){var pp=RF.prim(D).p;if(RF.gr(pp)===0)return;if(!dist.some(function(z){return RF.gr(z)===RF.gr(pp)&&z.every(function(c,k){return c.n===pp[k].n&&c.d===pp[k].d})}))dist.push(pp)});
  var Lp=[RF.U1],coprimos=true;
  dist.forEach(function(pp){var g2=RF.mdc(Lp,pp);if(RF.gr(g2)>0)coprimos=false;Lp=RF.prim(RF.pd(RF.pm(Lp,pp),g2).q).p});
  var Lc=1;Dres.forEach(function(D){var c=RF.prim(D).k;Lc=Lc/RF.gi(Lc,c.n)*c.n});
  var Lfull=RF.pm(Lp,[RF.Fr(Lc)]);
  var Lstr=coprimos&&dist.length>0?[Lc>1?String(Lc):""].concat(dist.map(function(pp){return dist.length>1||Lc>1?par(pp):pT(pp)})).filter(Boolean).join(""):pT(Lfull);
  if(Dres.length>=2||dist.length>1||Lc>1){
   if(Dres.length>=2||RF.gr(Lp)>0&&terms.length>1||Lc>1)L.push("Denominador comum: o mmc dos denominadores é "+mx(Lstr));
  }
  var Nsum=[RF.Z0],partes=[];
  terms.forEach(function(t){
   var mult=RF.pd(Lfull,t.r.d).q,numer=RF.pm(t.r.n,mult);
   Nsum=RF.pa(Nsum,numer,t.sg);
   partes.push((partes.length===0?(t.sg<0?"-":""):(t.sg<0?" - ":" + "))+(RF.gr(mult)===0&&mult[0].n===1?"\\frac{"+pT(t.r.n)+"}{"+Lstr+"}":"\\frac{"+(RF.gr(t.r.n)===0&&t.r.n[0].n===1?par(mult):par(t.r.n)+" \\times "+par(mult))+"}{"+Lstr+"}"));
  });
  L.push("Escrever cada termo com esse denominador: "+mx(partes.join("")));
  L.push("Juntar numa só fração e desenvolver o numerador: "+mx("\\frac{"+pT(Nsum)+"}{"+Lstr+"}"));
  var nz=RF.nulo(Nsum),ratio=RF.rf(Nsum,Lfull);
  var igualP=function(A,B){return A.length===B.length&&A.every(function(c,k){return c.n===B[k].n&&c.d===B[k].d})};
  var semSimp=nz||(igualP(ratio.n,Nsum)&&igualP(ratio.d,Lfull));
  if(!semSimp)L.push("Simplificar, dividindo o numerador e o denominador pelo fator comum"+(RF.gr(RF.mdc(Nsum,Lfull))>0?" "+mx(par(RF.prim(RF.mdc(Nsum,Lfull)).p)):"")+": "+mx("\\frac{"+pT(Nsum)+"}{"+Lstr+"} = "+rT(R)));
  else Rstr=nz?"0":"\\frac{"+pT(Nsum)+"}{"+Lstr+"}";
 }
 if(val!==null){
  var vx=val===Math.round(val)?RF.Fr(Math.round(val)):RF.Fr(Math.round(val*1000),1000);
  var Dv=RF.ev(R.d,vx);if(Dv.n===0)return {f:"0",m:mx(orig)+" com "+mx(X+" = "+F(val)),p:[],e:"Com "+X+" = "+F(val).replace(".",",")+" o denominador fica zero, por isso a expressão não está definida."};
  var Nv=RF.ev(R.n,vx),res=RF.fv(Nv,Dv);
  var vt=vx.d===1?(vx.n<0?"("+vx.n+")":String(vx.n)):"\\frac{"+vx.n+"}{"+vx.d+"}";
  var sbs=function(P){var o=[],g=RF.gr(P);for(var k=g;k>=0;k--){var c=P[k];if(c.n===0&&g>0)continue;var mag=Math.abs(c.n),b=k===0?String(mag):(mag===1?"":String(mag)+" \\times ")+(k===1?vt:vt+"^{"+k+"}");o.push((o.length===0?(c.n<0?"-":""):(c.n<0?"- ":"+ "))+b)}return o.join(" ")||"0"};
  L.push("Substituir "+mx(X)+" por "+mx(vt)+": "+(RF.gr(R.d)===0&&R.d[0].n===1?mx(sbs(R.n)):mx("\\frac{"+sbs(R.n)+"}{"+sbs(R.d)+"}")));
  var rs=res.d===1?String(res.n):"\\frac{"+res.n+"}{"+res.d+"}";
  L.push("Calcular: "+mx(((RF.gr(R.d)===0&&R.d[0].n===1)||Nv.d>1||Dv.d>1||(Nv.n===res.n&&Dv.n===res.d)?"":"\\frac{"+Nv.n+"}{"+Dv.n+"} = ")+rs+(res.d===1?"":" \\approx "+String(Math.round(res.n/res.d*1e4)/1e4).replace(".","{,}"))));
  var vf=res.n/res.d;
  var okv=Math.abs(terms.reduce(function(a,t){return a+t.sg*EF(t.nd,val)},0)-vf)<1e-6*(Math.abs(vf)+1);
  var nL=L.length;
  return {f:String(Math.round(vf*1e9)/1e9),m:mx(orig)+" com "+mx(X+" = "+F(val)),p:L.map(function(x,k){return (k===0?"Primeiro: ":k===nL-1?"Por fim: ":"Depois: ")+x}),e:"",r:mx(rs),tt:TT2({d:"calcular a expressão original com "+X+" = "+F(val),t:"expressão original",ok:okv,c:"A expressão original, com "+md(mx(X+" = "+F(val)))+", dá "+md(mx(String(Math.round(terms.reduce(function(a,t){return a+t.sg*EF(t.nd,val)},0)*1e4)/1e4).replace(".","{,}")))+", igual a "+md(mx(String(Math.round(vf*1e4)/1e4).replace(".","{,}")))+"."},{d:"recalcular com outro caminho",t:"valor exato",ok:Math.abs(Dv.n)>0,c:"O valor exato é a fração "+md(mx(rs))+"."})};
 }
 /* testes: dois pontos diferentes, evitando os polos */
 var pts=[2,3,-2,5,7,-3,4,6],usados=[];
 pts.forEach(function(x){if(usados.length<2&&RF.ev(R.d,RF.Fr(x)).n!==0&&terms.every(function(t){return RF.ev(t.r.d,RF.Fr(x)).n!==0&&isFinite(EF(t.nd,x))}))usados.push(x)});
 function tst(x,k){var a=terms.reduce(function(s2,t){return s2+t.sg*EF(t.nd,x)},0),b=RF.evf(R.n,x)/RF.evf(R.d,x),f4=function(z){return String(Math.round(z*1e4)/1e4).replace(".","{,}")};return {d:"substituir "+X+" por "+F(x)+" na expressão original e no resultado",t:"substituir "+X+" = "+F(x),ok:Math.abs(a-b)<=1e-6*(Math.abs(a)+1),c:"Com "+md(mx(X+" = "+F(x)))+", a expressão original dá "+md(mx(f4(a)))+" e o resultado dá "+md(mx(f4(b)))+"."}}
 var TT=usados.length===2?TT2(tst(usados[0]),tst(usados[1])):undefined;
 L.push("Resultado simplificado.");
 L.pop();
 var nn2=L.length;if(!nn2)return null;
 return {f:"0",m:mx(orig),p:L.map(function(x,k){return (k===0?"Primeiro: ":k===nn2-1?"Por fim: ":"Depois: ")+x}),e:"",r:mx(Rstr||rT(R)),tt:TT};
 }catch(err){return null}
}
var _algUltima=null;
function expressaoAlgebrica(q){
 try{
 var s=String(q||"").toLowerCase().trim();
 if(!s||s.length>100)return null;
 s=s.replace(/^(?:por favor[, ]*)?(?:calcule|calcula|calcular|simplifique|simplifica|simplificar|resolva|resolve|resolver|expanda|expande|desenvolva|desenvolve|qual\s+(?:[eé]\s+)?o\s+valor\s+de|quanto\s+(?:[eé]|vale|d[aá]))\s*/,"").replace(/[?!.\s]+$/,"");
 var val=null,m=/^(.*?)[,\s]*(?:com|para|quando|se|sendo|onde|e\s+se)?\s*\b([a-df-z])\s*(?:=|vale|for|igual\s+a)\s*(-|−)?\s*(\d+(?:[.,]\d+)?)$/.exec(s),X0=null;
 if(m&&m[1].trim()){s=m[1].trim();X0=m[2];val=parseFloat(m[4].replace(",","."))*(m[3]?-1:1)}
 if(s.indexOf("=")>=0||s.length<2||!/\d/.test(s))return null;
 if(!/^[0-9a-df-z+\-−–*×/÷:^().,\s²³⁴⁵⁶⁷⁸⁹\[\]{}]+$/.test(s))return null;
 if(!/[a-df-z]/.test(s.replace(/\d\s*x\s*\d/g,"#")))return null;
 if(/\d\s+[a-z]\s+\d/.test(s))return null;
 var vars={},P;
 try{P=LP.poly(s,vars)}catch(e){return null}
 var nv=Object.keys(vars);if(nv.length!==1)return null;
 var X=nv[0];if(X0&&X0!==X)return null;
 var g=LP.grau(P);
 function Z(v){return Math.abs(v)<1e-12?0:v}
 function F(n){n=Math.round(n*1e6)/1e6;if(n===0)n=0;return String(n).replace(".",",").replace("-","−")}
 function W(n){return n<0?"("+F(n)+")":F(n)}
 var SUP="⁰¹²³⁴⁵⁶⁷⁸⁹";
 function pot(k){return k===0?"":k===1?X:X+(k<10?SUP.charAt(k):"^"+k)}
 function termos(){
  var out="";
  for(var k=g;k>=0;k--){
   var c=Z(P[k]||0);if(c===0&&!(k===0&&out===""))continue;
   var mag=Math.abs(c),body=k===0?F(mag):(mag===1?"":F(mag))+pot(k);
   out+=out===""?(c<0?"−":"")+body:" "+(c<0?"−":"+")+" "+body;
  }
  return out;
 }
 function passos(L){var n=L.length;return L.map(function(x,k){return (k===0?"Primeiro: ":k===n-1?"Por fim: ":"Depois: ")+x})}
 var orig=s.replace(/\*/g,"×").replace(/-/g,"−").replace(/\^2/g,"²").replace(/\^3/g,"³").replace(/\s+/g," ");
 var simp=termos(),L=[];
 if(g===0&&val===null)return null;
 function igual(a,b){return a.replace(/[\s×]/g,"")===b.replace(/[\s×]/g,"")}
 if(val===null){
  if(g>2){
   L.push("Isto é uma expressão com a letra "+mx(X)+", por isso não tem um único valor.");
   if(!igual(orig,simp))L.push("Forma simplificada: "+mx(simp));
   L.push("Polinómio do "+g+".º grau: só resolvo raízes do 1.º e 2.º grau.");
   _algUltima={s:s,t:Date.now()};
   return {f:"0",m:mx(orig),p:passos(L),e:"",r:mx(simp)};
  }
  /* sem "=": a pessoa quer as raizes, por isso resolve-se "expressao = 0" */
  var eq=equacao(s+" = 0");
  _algUltima={s:s,t:Date.now()};
  if(!eq||eq.e)return eq;
  var pre="Não há \"=\" nem valor para "+mx(X)+": assumi que queres as raízes, ou seja, "+mx(simp+" = 0");
  if(!igual(orig,simp))pre="Simplificar: "+mx(simp)+". "+pre;
  eq.p=eq.p.map(function(x){return x.replace(/^(Primeiro|Depois|Por fim): /,"")});
  eq.p=eq.p.filter(function(x){return !/^Passar tudo para o mesmo lado/.test(x)});
  eq.p=passos([pre].concat(eq.p).concat(["Para o valor da expressão com um "+mx(X)+" concreto, diz por exemplo "+mx(X+" = 3")+"."]));
  return eq;
 }
 if(!igual(orig,simp))L.push("Forma simplificada: "+mx(simp));
 var xs=W(val),sub="",ts=[],tv=[],tot=0;
 for(var k=g;k>=0;k--){
  var c=Z(P[k]||0);if(c===0&&!(k===0&&ts.length===0))continue;
  var pv=Math.pow(val,k),v=c*pv;tot+=v;
  var base=k===0?F(Math.abs(c)):(Math.abs(c)===1?"":F(Math.abs(c))+" × ")+(k===1?xs:xs+(k<10?SUP.charAt(k):"^"+k));
  ts.push((ts.length===0?(c<0?"−":""):(c<0?"− ":"+ "))+base);
  tv.push(v);
 }
 sub=ts.join(" ");
 L.push("Substituir "+mx(X)+" por "+mx(F(val))+": "+mx(sub));
 if(g>0)L.push("Calcular cada termo: "+mx(tv.map(F).join("; ")));
 L.push("Somar: "+mx(tv.map(function(v,i){return i===0?F(v):v<0?"− "+F(-v):"+ "+F(v)}).join(" ")+" = "+F(tot)));
 return {f:String(Math.round(tot*1e9)/1e9),m:mx(simp)+" com "+mx(X+" = "+F(val)),p:passos(L),e:"",r:mx(F(tot))};
 }catch(err){return null}
}
/* ===== Fracoes com passos =====
   "1/2 + 1/3", "3/4 × 2/5", "(1/2 + 1/3) ÷ 5/6", "simplifica 12/18", "3/4 de 20".
   Aritmetica exacta com inteiros: mmc para somar e subtrair, produto cruzado, inverso para dividir e simplificacao final. */
function fracoes(q){
 try{
 var o=String(q||"").toLowerCase().trim();
 if(!o||o.length>120)return null;
 var s=o.replace(/^(?:por favor[, ]*)?(?:calcula|calcule|calcular|resolve|resolva|resolver|simplifica|simplifique|simplificar|reduz|reduza|reduzir|efetue|efectue|quanto\s+[eé]|qual\s+[eé]\s+o\s+resultado\s+d[ea])\s*/,"").replace(/^(?:a\s+)?(?:fra[cç][aã]o|fra[cç][oõ]es|express[aã]o)\s+(?:de\s+)?/,"").replace(/[?!.=\s]+$/,"");
 var pedeSimp=/\b(simplif\w*|reduz\w*)\b/.test(o)||/fra[cç][aã]o/.test(o);
 s=s.replace(/(\d+\/\d+)\s+de\s+(\d+)/g,"$1 × $2").replace(/\bmais\b/g,"+").replace(/\bmenos\b/g,"-").replace(/\b(?:vezes|multiplicado\s+por)\b/g,"×").replace(/\b(?:dividido\s+por|a\s+dividir\s+por|dividido)\b/g,"÷");
 s=s.replace(/[−–]/g,"-").replace(/\s+\/\s+/g," ÷ ").replace(/(?<=[\d)])\s*[x*]\s*(?=[\d(])/g,"×").replace(/(?<=[\d)])\s*:\s*(?=[\d(])/g,"÷");
 if(!/^[\d\s+\-×÷\/()]+$/.test(s))return null;
 if(!/\d+\/\d+/.test(s))return null;
 var tk=s.match(/\d+\/\d+|\d+|[+\-×÷()]/g);if(!tk||tk.join("").replace(/\s/g,"")!==s.replace(/\s/g,""))return null;
 var L=[],ER=function(t){return {f:"0",m:mx(s),p:[],e:t}};
 function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=b;b=a%b;a=t}return a||1}
 function R(n,d){if(d===0)throw "z";if(d<0){n=-n;d=-d}return {n:n,d:d}}
 function grande(r){if(Math.abs(r.n)>1e12||r.d>1e12)throw "g"}
 function fr(r){return r.d===1?String(r.n):(r.n<0?"-":"")+"\\frac{"+Math.abs(r.n)+"}{"+r.d+"}"}
 function frp(r){return r.n<0?"("+fr(r)+")":fr(r)}
 function simp(r,rot){var g=gcd(r.n,r.d);if(g>1){var n=R(r.n/g,r.d/g);L.push("Simplificar "+mx(fr(r))+", dividindo o numerador e o denominador por "+mx(g)+": "+mx(fr(r)+" = "+fr(n)));return n}return r}
 var p=0;
 function atom(){
  var t=tk[p++];if(t===undefined)throw 0;
  if(t==="("){var v=soma();if(tk[p++]!==")")throw 0;return {r:v.r,l:"\\left("+v.l+"\\right)"}}
  if(t==="-"){var a=atom();return {r:R(-a.r.n,a.r.d),l:"-"+a.l}}
  var m=/^(\d+)\/(\d+)$/.exec(t);
  if(m)return {r:R(parseInt(m[1],10),parseInt(m[2],10)),l:"\\frac{"+m[1]+"}{"+m[2]+"}"};
  if(/^\d+$/.test(t))return {r:R(parseInt(t,10),1),l:t};
  throw 0;
 }
 function termo(){
  var a=atom();
  while(tk[p]==="×"||tk[p]==="÷"){
   var op=tk[p++],b=atom(),r;
   if(op==="×"){
    r=R(a.r.n*b.r.n,a.r.d*b.r.d);grande(r);
    L.push("Multiplicar os numeradores entre si e os denominadores entre si: "+mx(frp(a.r)+" \\times "+frp(b.r)+" = \\frac{"+a.r.n+" \\times "+b.r.n+"}{"+a.r.d+" \\times "+b.r.d+"} = "+fr(r)));
   }else{
    if(b.r.n===0)throw "z";
    var inv=R(b.r.d,b.r.n);r=R(a.r.n*inv.n,a.r.d*inv.d);grande(r);
    L.push("Dividir é multiplicar pelo inverso da segunda fração ("+mx(fr(b.r)+" \\to "+fr(inv))+"): "+mx(frp(a.r)+" \\div "+frp(b.r)+" = "+frp(a.r)+" \\times "+frp(inv)+" = "+fr(r)));
   }
   r=simp(r);a={r:r,l:a.l+(op==="×"?" \\times ":" \\div ")+b.l};
  }
  return a;
 }
 function soma(){
  var a=termo();
  while(tk[p]==="+"||tk[p]==="-"){
   var op=tk[p++],b=termo(),r,sg=op==="+"?1:-1,sy=op==="+"?" + ":" - ";
   if(a.r.d===b.r.d){
    r=R(a.r.n+sg*b.r.n,a.r.d);
    L.push("Os denominadores são iguais ("+mx(a.r.d)+"), por isso "+(sg>0?"somam":"subtraem")+"-se só os numeradores: "+mx(frp(a.r)+sy+frp(b.r)+" = \\frac{"+a.r.n+sy+(b.r.n<0?"("+b.r.n+")":b.r.n)+"}{"+a.r.d+"} = "+fr(r)));
   }else{
    var mm=a.r.d/gcd(a.r.d,b.r.d)*b.r.d;grande({n:mm,d:1});
    var na=a.r.n*(mm/a.r.d),nb=b.r.n*(mm/b.r.d);
    L.push("Denominadores diferentes: o mmc de "+mx(a.r.d)+" e "+mx(b.r.d)+" é "+mx(mm));
    L.push("Converter para o denominador "+mx(mm)+": "+mx(frp(a.r)+" = \\frac{"+a.r.n+" \\times "+(mm/a.r.d)+"}{"+mm+"} = "+fr(R(na,mm))+"\\quad e \\quad "+frp(b.r)+" = \\frac{"+b.r.n+" \\times "+(mm/b.r.d)+"}{"+mm+"} = "+fr(R(nb,mm))));
    r=R(na+sg*nb,mm);
    L.push((sg>0?"Somar":"Subtrair")+" os numeradores: "+mx(fr(R(na,mm))+sy+frp(R(nb,mm))+" = \\frac{"+na+sy+(nb<0?"("+nb+")":nb)+"}{"+mm+"} = "+fr(r)));
   }
   grande(r);r=simp(r);a={r:r,l:a.l+sy+b.l};
  }
  return a;
 }
 var v;
 try{
  if(tk.length===1&&/\//.test(tk[0])){
   if(!pedeSimp)return null;
   var mt=/^(\d+)\/(\d+)$/.exec(tk[0]),n0=parseInt(mt[1],10),d0=parseInt(mt[2],10);
   if(d0===0)return ER("Não dá para dividir por zero: o denominador não pode ser 0.");
   var g0=gcd(n0,d0),r0=R(n0/g0,d0/g0);
   L.push("Procurar o mdc de "+mx(n0)+" e "+mx(d0)+": "+mx("\\operatorname{mdc}("+n0+",\\ "+d0+") = "+g0));
   L.push(g0>1?"Dividir o numerador e o denominador por "+mx(g0)+": "+mx("\\frac{"+n0+" \\div "+g0+"}{"+d0+" \\div "+g0+"} = "+fr(r0)):"O mdc é "+mx(1)+", por isso a fração já está na forma mais simples");
   v={r:r0,l:"\\frac{"+n0+"}{"+d0+"}"};
  }else{
   v=soma();if(p<tk.length)return null;
  }
 }catch(e){
  if(e==="z")return ER("Não dá para dividir por zero.");
  if(e==="g")return ER("Os números ficaram demasiado grandes para eu mostrar os passos.");
  return null;
 }
 var r=v.r,val=r.n/r.d;
 function Fd(x){x=Math.round(x*1e4)/1e4;return String(x).replace(".","{,}")}
 var tail=r.d===1?"":(Math.abs(r.n)>r.d?" = "+(r.n<0?"-":"")+Math.floor(Math.abs(r.n)/r.d)+"\\frac{"+(Math.abs(r.n)%r.d)+"}{"+r.d+"}":"")+" \\approx "+Fd(val);
 if(r.d!==1&&Math.abs(r.n)%r.d===0)tail=" \\approx "+Fd(val);
 if(r.d!==1&&Math.abs(r.n)>r.d)L.push("Escrever como número misto e em decimal: "+mx(fr(r)+tail));
 else if(r.d!==1)L.push("Em decimal: "+mx(fr(r)+" \\approx "+Fd(val)));
 if(!L.length)return null;
 var n=L.length;
 var _q2=0,_fd=function(x){return String(Math.round(x*1e4)/1e4).replace(".","{,}")};
 function _ea(){var t=tk[_q2++];if(t==="("){var v2=_es();_q2++;return v2}if(t==="-")return -_ea();var mm=/^(\d+)\/(\d+)$/.exec(t);if(mm)return +mm[1]/+mm[2];return +t}
 function _et(){var a=_ea();while(tk[_q2]==="×"||tk[_q2]==="÷"){var o=tk[_q2++],b=_ea();a=o==="×"?a*b:a/b}return a}
 function _es(){var a=_et();while(tk[_q2]==="+"||tk[_q2]==="-"){var o=tk[_q2++],b=_et();a=o==="+"?a+b:a-b}return a}
 var _dv=_es(),_g2=gcd(r.n,r.d),_o1=eqn(_dv,val),_o2=_g2===1;
 var _tt=TT2({d:"fazer a conta toda em decimais",t:"conta em decimais",ok:_o1,c:"Fazendo a conta toda em decimais dá "+md(mx(_fd(_dv)))+" e a fração do resultado, "+md(mx(fr(r)))+", também vale "+md(mx(_fd(val)))+(_o1?"":" (não confere)")+"."},
  {d:"ver se a fração final está simplificada",t:"fração irredutível",ok:_o2,c:"O máximo divisor comum de "+md(mx(Math.abs(r.n)))+" e "+md(mx(r.d))+" é "+md(mx(_g2))+(_o2?", por isso já não se pode simplificar mais.":", por isso ainda se podia simplificar.")});
 return {tt:_tt,f:String(Math.round(val*1e9)/1e9),m:mx(v.l),p:L.map(function(t,k){return (k===0?"Primeiro: ":k===n-1?"Por fim: ":"Depois: ")+t}),e:"",r:mx(fr(r)+(r.d===1?"":tail))};
 }catch(err){return null}
}
/* ===== Sistemas de duas equacoes com duas incognitas =====
   "x + y = 10 e x - y = 2", "sistema: 2x+3y=12; x-y=1", "... pelo metodo da substituicao".
   Por omissao usa o metodo da adicao (eliminar uma incognita); com "substituicao" isola e substitui. */
function sistema(q){
 try{
 var o=String(q||"").toLowerCase().trim();
 if(!o||o.length>140||(o.match(/=/g)||[]).length!==2)return null;
 var subst=/substitui/.test(o);
 var s=o.replace(/\b(?:pelo|usando|com|por|utilizando|atrav[eé]s\s+d[oa])\s+(?:o\s+)?m[eé]todo\s+(?:da|de|do)\s+[^\s;,]+/g," ").replace(/^(?:por favor[, ]*)?(?:resolve|resolva|resolver|calcula|calcule|determina|determine|encontra|encontre)?\s*(?:o\s+)?(?:sistema(?:\s+de\s+equa[cç][aã]o|\s+de\s+equa[cç][oõ]es)?)?\s*[:\-]?\s*/,"").replace(/[?!.\s]+$/,"");
 var cnt=function(t){return (t.match(/=/g)||[]).length},eqs=null,re=/\s*(?:;|\n|&|\be\b|,)\s*/g,m;
 while((m=re.exec(s))){var a=s.slice(0,m.index),b=s.slice(m.index+m[0].length);if(cnt(a)===1&&cnt(b)===1){eqs=[a,b];break}if(!m[0].length)re.lastIndex++}
 if(!eqs)return null;
 function lin(side,cf,sg){
  var t=side.replace(/\s+/g,"").replace(/[−–]/g,"-").replace(/,/g,".").replace(/[×*]/g,"");
  if(!t)return false;
  var rx=/^([+-]?)(\d+(?:\.\d+)?)?([a-z])?/,pos=0;
  while(pos<t.length){
   var mm=rx.exec(t.slice(pos));if(!mm||!mm[0].length||(!mm[2]&&!mm[3]))return false;
   var sgn=(mm[1]==="-"?-1:1)*sg,num=mm[2]!==undefined?parseFloat(mm[2]):1,k=mm[3]||"#";
   cf[k]=(cf[k]||0)+sgn*num;pos+=mm[0].length;
  }
  return true;
 }
 var cfs=[{},{}];
 for(var i=0;i<2;i++){var ld=eqs[i].split("=");if(!lin(ld[0],cfs[i],1)||!lin(ld[1],cfs[i],-1))return null}
 var vs={};cfs.forEach(function(c){Object.keys(c).forEach(function(k){if(k!=="#")vs[k]=1})});
 var vn=Object.keys(vs).sort();
 var m0=mx(eqs.map(function(e){return e.trim().replace(/-/g,"−")}).join(" ; "));
 var ER=function(t){return {f:"0",m:m0,p:[],e:t}};
 if(vn.length>2)return ER("Só resolvo sistemas de duas equações com duas incógnitas.");
 if(vn.length<2)return null;
 var X=vn[0],Y=vn[1];
 function Z(v){return Math.abs(v)<1e-12?0:v}
 var a1=Z(cfs[0][X]||0),b1=Z(cfs[0][Y]||0),c1=-(cfs[0]["#"]||0),a2=Z(cfs[1][X]||0),b2=Z(cfs[1][Y]||0),c2=-(cfs[1]["#"]||0);
 c1=Z(c1);c2=Z(c2);
 function F(n){n=Math.round(n*1e6)/1e6;if(n===0)n=0;return String(n).replace(".",",").replace("-","−")}
 function W(n){return n<0?"("+F(n)+")":F(n)}
 function eqt(a,b,c){
  var out="";
  [[a,X],[b,Y]].forEach(function(t){var k=t[0];if(k===0)return;var mag=Math.abs(k),body=(mag===1?"":F(mag))+t[1];out+=out===""?(k<0?"−":"")+body:" "+(k<0?"−":"+")+" "+body});
  return (out||"0")+" = "+F(c);
 }
 var D=a1*b2-a2*b1;
 if(Math.abs(D)<1e-12){
  var prop=Math.abs(a1*c2-a2*c1)<1e-9&&Math.abs(b1*c2-b2*c1)<1e-9;
  return ER(prop?"As duas equações dizem o mesmo (uma é múltipla da outra): o sistema é indeterminado, tem infinitas soluções.":"As equações são incompatíveis (mesmos coeficientes de "+X+" e "+Y+" mas resultados diferentes): o sistema é impossível, não tem solução.");
 }
 var xv=(c1*b2-c2*b1)/D,yv=(a1*c2-a2*c1)/D;
 var L=["Escrever o sistema: "+mx("(1)\\ "+eqt(a1,b1,c1))+" e "+mx("(2)\\ "+eqt(a2,b2,c2))];
 function tx1(k,v){return k===1?W(v):k===-1?"-"+W(v):F(k)+" \\times "+W(v)}
 function tyc(k){return k===1?"":F(k)}
 function ver(){L.push("Verificar na equação (2): "+mx(tx1(a2,xv)+(b2<0?" - "+(Math.abs(b2)===1?"":F(-b2)+" \\times ")+W(yv):" + "+(b2===1?"":F(b2)+" \\times ")+W(yv))+" = "+F(a2*xv+b2*yv))+(Math.abs(a2*xv+b2*yv-c2)<1e-6?", igual ao segundo membro: confere":""))}
 var algum0=(a1===0||b1===0||a2===0||b2===0);
 if(subst||algum0){
  /* isolar uma incognita: prefere equacao com coeficiente ±1 ou com um zero */
  var cand=[[0,X],[0,Y],[1,X],[1,Y]].filter(function(c){var k=c[0]?(c[1]===X?a2:b2):(c[1]===X?a1:b1);return k!==0});
  cand.sort(function(p,q2){function sc(c){var k=Math.abs(c[0]?(c[1]===X?a2:b2):(c[1]===X?a1:b1)),oth=c[0]?(c[1]===X?b2:a2):(c[1]===X?b1:a1);return (oth===0?-2:0)+(k===1?-1:0)}return sc(p)-sc(q2)});
  var e1=cand[0][0],V=cand[0][1],U=V===X?Y:X;
  var A=[[a1,b1,c1],[a2,b2,c2]][e1],B=[[a1,b1,c1],[a2,b2,c2]][1-e1];
  var kv=V===X?A[0]:A[1],ku=V===X?A[1]:A[0],pp=A[2]/kv,qq=-ku/kv;
  function lintxt(p0,q0,U0){var t="";if(p0!==0)t=F(p0);if(q0!==0){var mag=Math.abs(q0),body=(mag===1?"":F(mag))+U0;t+=t===""?(q0<0?"−":"")+body:" "+(q0<0?"−":"+")+" "+body}return t||"0"}
  L.push("Isolar "+mx(V)+" na equação ("+(e1+1)+"): "+mx(V+" = "+lintxt(pp,qq,U)));
  var kb=V===X?B[0]:B[1],kub=V===X?B[1]:B[0],tot=kub+kb*qq,rhs=B[2]-kb*pp;
  var uc=function(k){return k===1?"":k===-1?"−":F(k)};
  if(qq===0){
   L.push("Substituir "+mx(V+" = "+F(pp))+" na equação ("+(2-e1)+"): "+mx((kb===0?"":(kb===1?"":kb===-1?"−":F(kb)+" \\times ")+W(pp)+" ")+(kub<0?"− "+(kub===-1?"":F(-kub)):(kb===0?"":"+ ")+(kub===1?"":F(kub)))+U+" = "+F(B[2])));
   var rhs0=B[2]-kb*pp;
   if(kub!==1)L.push(mx(U+" = "+F(rhs0)+" \\div "+W(kub)+" = "+F(rhs0/kub)));
   else L.push(mx(U+" = "+F(rhs0)));
   var uv0=rhs0/kub,vv0=pp;
   xv=V===X?vv0:uv0;yv=V===X?uv0:vv0;ver();
  }else{
  L.push("Substituir "+mx(V)+" na equação ("+(2-e1)+"): "+mx((kb===1?"":kb===-1?"−":F(kb))+"\\left("+lintxt(pp,qq,U)+"\\right) "+(kub<0?"− "+(kub===-1?"":F(-kub)):"+ "+(kub===1?"":F(kub)))+U+" = "+F(B[2])));
  L.push("Desenvolver e agrupar: "+mx(uc(tot)+U+" = "+F(rhs)));
  var uv=rhs/tot;
  if(tot!==1)L.push(mx(U+" = "+F(rhs)+" \\div "+W(tot)+" = "+F(uv)));
  var vv=pp+qq*uv;
  L.push("Voltar à expressão de "+mx(V)+": "+mx(V+" = "+(pp!==0?F(pp)+(qq<0?" - ":" + "):(qq<0?"-":""))+(Math.abs(qq)===1?"":F(Math.abs(qq))+" \\times ")+W(uv)+" = "+F(vv)));
  xv=V===X?vv:uv;yv=V===X?uv:vv;ver();
  }
 }else{
  var g=1;if([a1,b1,a2,b2].every(Number.isInteger)){var gg=function(x,y){x=Math.abs(x);y=Math.abs(y);while(y){var t=y;y=x%y;x=t}return x};var l=Math.abs(b1*b2)/gg(b1,b2);g=l}else g=Math.abs(b1*b2);
  var m1=g/Math.abs(b1),m2=g/Math.abs(b2),mesmo=(b1>0)===(b2>0);
  L.push(m1===1&&m2===1?"Os coeficientes de "+mx(Y)+" são "+(mesmo?"iguais":"simétricos")+", por isso já se pode eliminar "+mx(Y):"Para eliminar "+mx(Y)+": "+[m1!==1?"multiplicar (1) por "+mx(F(m1)):"",m2!==1?"multiplicar (2) por "+mx(F(m2)):""].filter(Boolean).join(" e ")+": "+mx("(1)\\ "+eqt(a1*m1,b1*m1,c1*m1))+" e "+mx("(2)\\ "+eqt(a2*m2,b2*m2,c2*m2)));
  var Ax=mesmo?a1*m1-a2*m2:a1*m1+a2*m2,Cx=mesmo?c1*m1-c2*m2:c1*m1+c2*m2;
  L.push((mesmo?"Subtrair":"Somar")+" as duas equações (os termos em "+mx(Y)+" cancelam): "+mx((Ax===1?"":Ax===-1?"−":F(Ax))+X+" = "+F(Cx)));
  L.push(mx(X+" = "+F(Cx)+" \\div "+W(Ax)+" = "+F(xv)));
  L.push("Substituir "+mx(X+" = "+F(xv))+" na equação (1): "+mx(tx1(a1,xv)+(b1<0?" - "+tyc(-b1)+Y:" + "+tyc(b1)+Y).replace(" + 0"+Y,"")+" = "+F(c1)+" \\Rightarrow "+(Math.abs(b1)===1?"":(b1===-1?"":"")+F(b1))+Y+" = "+F(c1-a1*xv))+(Math.abs(b1)===1&&b1>0?"":", logo "+mx(Y+" = "+F(yv))));
  ver();
 }
 var n=L.length;
 var _l1=a1*xv+b1*yv,_l2=a2*xv+b2*yv,_s1=eqn(_l1,c1)&&eqn(_l2,c2),_x2,_y2;
 if(a1!==0){_y2=(c2-a2*c1/a1)/(b2-a2*b1/a1);_x2=(c1-b1*_y2)/a1}else{_y2=c1/b1;_x2=(c2-b2*_y2)/a2}
 var _s2=eqn(_x2,xv)&&eqn(_y2,yv);
 var _lh=function(a,b){var o=[];if(a!==0)o.push(W(a)+" \\times "+W(xv));if(b!==0)o.push(W(b)+" \\times "+W(yv));return o.join(" + ")||"0"};
 var _tt=TT2({d:"substituir "+X+" e "+Y+" nas duas equações",t:"substituir nas duas equações",ok:_s1,c:"Com "+md(mx(X+" = "+F(xv)+",\\ "+Y+" = "+F(yv)))+": na equação (1), "+md(mx(_lh(a1,b1)+" = "+F(_l1)))+" (esperado "+md(mx(F(c1)))+"); na equação (2), "+md(mx(_lh(a2,b2)+" = "+F(_l2)))+" (esperado "+md(mx(F(c2)))+")."},
  {d:"resolver outra vez por outro caminho (isolar uma incógnita e substituir)",t:"resolver por outro caminho",ok:_s2,c:"Isolando uma incógnita e substituindo na outra equação, obtém-se "+md(mx(X+" = "+F(_x2)+",\\ "+Y+" = "+F(_y2)))+(_s2?", igual à solução encontrada.":", diferente da solução encontrada.")});
 return {tt:_tt,f:String(Math.round(xv*1e9)/1e9),m:m0,p:L.map(function(t,k){return (k===0?"Primeiro: ":k===n-1?"Por fim: ":"Depois: ")+t}),e:"",r:mx(X+" = "+F(xv))+" e "+mx(Y+" = "+F(yv))};
 }catch(err){return null}
}
/* ===== Estatistica com passos: media, variancia e desvio padrao ===== */
function estatistica(tipo,nums,am){
 try{
 var n=nums.length;if(n<2||n>12)return null;
 function F(x){x=Math.round(x*1e4)/1e4;if(x===0)x=0;return String(x).replace(".",",").replace("-","−")}
 function W(x){return x<0?"("+F(x)+")":F(x)}
 var soma=nums.reduce(function(a,b){return a+b},0),mu=soma/n,L=[],arred=false;
 function chk(x){if(Math.abs(Math.round(x*1e4)/1e4-x)>1e-12)arred=true;return x}
 L.push("Somar os valores: "+mx(nums.map(function(x,i){return i?(x<0?"− "+F(-x):"+ "+F(x)):F(x)}).join(" ")+" = "+F(soma)));
 L.push("Dividir pela quantidade de valores ("+mx(n)+"): "+mx("\\bar{x} = "+F(soma)+" \\div "+n+" = "+F(chk(mu))));
 var _ss=nums.reduce(function(a,b){return a+b/n},0),_sd=nums.reduce(function(a,b){return a+(b-mu)},0);
 var _ttm=TT2({d:"recalcular a média dividindo cada valor por "+n,t:"recalcular a média",ok:eqn(_ss,mu),c:"Somando cada valor dividido por "+md(mx(n))+" obtém-se "+md(mx(F(_ss)))+", igual à média "+md(mx(F(mu)))+"."},
  {d:"ver se a soma dos desvios é zero",t:"soma dos desvios",ok:Math.abs(_sd)<1e-6*(Math.abs(soma)+1),c:"A soma dos desvios em relação à média tem de ser zero; aqui dá "+md(mx(F(Math.abs(_sd)<1e-9?0:_sd)))+"."});
 if(tipo==="media")return {tt:_ttm,f:String(mu),m:"média de "+mx(nums.map(F).join(", ")),p:L.map(function(t,k){return (k===0?"Primeiro: ":k===L.length-1?"Por fim: ":"Depois: ")+t}),e:"",r:mx("\\bar{x} = "+F(mu))};
 var ds=nums.map(function(x){return x-mu}),qs=ds.map(function(d){return d*d}),sq=qs.reduce(function(a,b){return a+b},0);
 L.push("Calcular o desvio de cada valor em relação à média ("+mx("x_i - \\bar{x}")+"): "+mx(nums.map(function(x,i){return F(x)+" - "+W(chk(mu))+" = "+F(chk(ds[i]))}).join(";\\ ")));
 L.push("Elevar cada desvio ao quadrado: "+mx(ds.map(function(d,i){return W(chk(d))+"^{2} = "+F(chk(qs[i]))}).join(";\\ ")));
 L.push("Somar os quadrados: "+mx(qs.map(function(x,i){return i?"+ "+F(x):F(x)}).join(" ")+" = "+F(chk(sq))));
 var den=am?n-1:n,vr=sq/den,sym=am?"s":"\\sigma";
 L.push("Variância"+(am?" amostral (divide por "+mx("n - 1")+")":" (divide por "+mx("n")+")")+": "+mx(sym+"^{2} = "+F(sq)+" \\div "+den+" = "+F(chk(vr))));
 var _q1=nums.reduce(function(a,b){return a+b*b},0),_alt=am?(_q1-n*mu*mu)/(n-1):_q1/n-mu*mu,_sdv=Math.sqrt(vr);
 var _ttv=TT2({d:"usar a fórmula alternativa da variância (média dos quadrados menos o quadrado da média)",t:"fórmula alternativa",ok:eqn(_alt,vr),c:"Pela fórmula alternativa, a variância dá "+md(mx(F(_alt)))+", igual a "+md(mx(F(vr)))+"."},
  {d:"conferir que a raiz quadrada da variância ao quadrado volta à variância",t:"raiz e quadrado",ok:eqn(_sdv*_sdv,vr)&&vr>=0,c:"A raiz quadrada de "+md(mx(F(vr)))+" é "+md(mx(F(_sdv)))+" e, elevada ao quadrado, dá "+md(mx(F(_sdv*_sdv)))+"."});
 if(tipo==="variancia"){var n1=L.length;return {tt:_ttv,f:String(vr),m:"variância"+(am?" amostral":"")+" de "+mx(nums.map(F).join(", ")),p:L.map(function(t,k){return (k===0?"Primeiro: ":k===n1-1?"Por fim: ":"Depois: ")+t}),e:"",r:mx(sym+"^{2} = "+F(vr))+(arred?" (valores arredondados a 4 casas decimais)":"")}}
 var sd=Math.sqrt(vr);
 L.push("O desvio padrão é a raiz quadrada da variância: "+mx(sym+" = \\sqrt{"+F(chk(vr))+"} = "+F(chk(sd))));
 var n2=L.length;
 return {tt:_ttv,f:String(sd),m:"desvio padrão"+(am?" amostral":"")+" de "+mx(nums.map(F).join(", ")),p:L.map(function(t,k){return (k===0?"Primeiro: ":k===n2-1?"Por fim: ":"Depois: ")+t}),e:"",r:mx(sym+" = "+F(sd))+(arred?" (valores arredondados a 4 casas decimais)":"")};
 }catch(err){return null}
}
/* ===== Geometria, unidades, regra de tres e juros, com passos ===== */
function aplicadas(q){
 try{
 var t=norm(q).replace(/[?!.]+$/,"");
 if(!t||t.length>160)return null;
 var ns=(t.match(/\d+(?:[.,]\d+)?/g)||[]).map(function(x){return parseFloat(x.replace(",","."))});
 if(!ns.length||ns.length>4)return null;
 function F(n){n=Math.round(n*1e4)/1e4;if(n===0)n=0;return String(n).replace(".",",").replace("-","−")}
 function out(m,L,r,f,tt){var n=L.length;return {tt:tt,f:String(f),m:m,p:L.map(function(s,k){return (k===0?"Primeiro: ":k===n-1?"Por fim: ":"Depois: ")+s}),e:"",r:r}}
 var m;
 /* ---- juros ---- */
 if(/\bjuros?\b|\bmontante\b/.test(t)&&ns.length>=3){
  var C=ns[0],i=ns[1],n=ns[2],comp=/composto/.test(t);
  if(C>0&&i>=0&&n>0&&n<=600){
   var L=[];
   L.push("Dados: capital "+mx("C = "+F(C))+", taxa "+mx("i = "+F(i)+"% = "+F(i/100))+", tempo "+mx("t = "+F(n)));
   var J,M;
   if(comp){
    M=C*Math.pow(1+i/100,n);J=M-C;
    L.push("Juros compostos: o montante é "+mx("M = C(1 + i)^{t}"));
    L.push("Substituir: "+mx("M = "+F(C)+" \\times (1 + "+F(i/100)+")^{"+F(n)+"} = "+F(C)+" \\times "+F(Math.pow(1+i/100,n))+" = "+F(M)));
    L.push("Os juros são o montante menos o capital: "+mx("J = "+F(M)+" - "+F(C)+" = "+F(J)));
   }else{
    J=C*i/100*n;M=C+J;
    L.push("Juros simples: "+mx("J = C \\times i \\times t"));
    L.push("Substituir: "+mx("J = "+F(C)+" \\times "+F(i/100)+" \\times "+F(n)+" = "+F(J)));
    L.push("O montante é o capital mais os juros: "+mx("M = "+F(C)+" + "+F(J)+" = "+F(M)));
   }
   L.push("A taxa e o tempo têm de estar na mesma unidade (por exemplo, % ao ano e anos).");
   var tj=TT2({d:"conferir que o montante é o capital mais os juros",t:"montante = capital + juros",ok:eqn(C+J,M),c:"Somando "+md(mx(F(C)+" + "+F(J)))+" obtém-se "+md(mx(F(C+J)))+", igual ao montante "+md(mx(F(M)))+"."},
   comp?{d:"descobrir o tempo a partir do montante com logaritmos",t:"tempo a partir do montante",ok:i>0?eqn(Math.log(M/C)/Math.log(1+i/100),n):true,c:"Pelos logaritmos, "+md(mx("t = \\frac{\\ln(M/C)}{\\ln(1 + i)} = "+F(i>0?Math.log(M/C)/Math.log(1+i/100):n)))+", igual ao tempo dado."}
   :{d:"descobrir a taxa a partir dos juros",t:"taxa a partir dos juros",ok:eqn(J/(C*n)*100,i),c:"Pela fórmula inversa, "+md(mx("i = \\frac{J}{C \\times t} = \\frac{"+F(J)+"}{"+F(C)+" \\times "+F(n)+"} = "+F(J/(C*n)*100)+"%"))+", igual à taxa dada."});
   return out("juros "+(comp?"compostos":"simples"),L,mx("J = "+F(J))+" e "+mx("M = "+F(M)),Math.round(M*100)/100,tj);
  }
 }
 /* ---- regra de tres ---- */
 if((/regra de tres/.test(t)||(/^se\b/.test(t)&&/\bquant[oa]s?\b/.test(t)))&&ns.length===3){
  var inv=/inversa|inversamente|trabalhadores|operarios|pedreiros|pessoas|maquinas|torneiras|velocidade/.test(t);
  var A=ns[0],B=ns[1],Cc=ns[2];
  if(A>0&&B>0&&Cc>0){
   var x=inv?A*B/Cc:B*Cc/A,L=[];
   L.push("Organizar os dados: "+mx("\\begin{array}{c|c} "+F(A)+" & "+F(B)+" \\\\ "+F(Cc)+" & x \\end{array}"));
   if(inv){
    L.push("As grandezas são **inversamente** proporcionais (uma sobe, a outra desce), por isso multiplicam-se os valores da mesma linha: "+mx(F(A)+" \\times "+F(B)+" = "+F(Cc)+" \\times x"));
    L.push("Isolar "+mx("x")+": "+mx("x = \\frac{"+F(A)+" \\times "+F(B)+"}{"+F(Cc)+"} = \\frac{"+F(A*B)+"}{"+F(Cc)+"} = "+F(x)));
   }else{
    L.push("As grandezas são **diretamente** proporcionais, por isso as razões são iguais: "+mx("\\frac{"+F(A)+"}{"+F(Cc)+"} = \\frac{"+F(B)+"}{x}"));
    L.push("Multiplicar em cruz: "+mx(F(A)+" \\times x = "+F(B)+" \\times "+F(Cc)));
    L.push("Isolar "+mx("x")+": "+mx("x = \\frac{"+F(B)+" \\times "+F(Cc)+"}{"+F(A)+"} = \\frac{"+F(B*Cc)+"}{"+F(A)+"} = "+F(x)));
   }
   var o1=inv?eqn(A*B,Cc*x):eqn(A/Cc,B/x),x2=inv?B*(A/Cc):B*(Cc/A);
   var tr=TT2({d:"substituir "+"x"+" na proporção",t:"substituir na proporção",ok:o1,c:inv?"Com "+md(mx("x = "+F(x)))+": "+md(mx(F(A)+" \\times "+F(B)+" = "+F(A*B)+"\\text{ e }"+F(Cc)+" \\times "+F(x)+" = "+F(Cc*x)))+".":"Com "+md(mx("x = "+F(x)))+": "+md(mx("\\frac{"+F(A)+"}{"+F(Cc)+"} = "+F(A/Cc)+"\\text{ e }\\frac{"+F(B)+"}{"+F(x)+"} = "+F(B/x)))+"."},
    {d:"calcular com o fator de variação",t:"fator de variação",ok:eqn(x2,x),c:"O fator é "+md(mx(inv?F(A/Cc):F(Cc/A)))+" e "+md(mx(F(B)+" \\times "+F(inv?A/Cc:Cc/A)+" = "+F(x2)))+", igual a "+md(mx("x"))+"."});
   return out("regra de três",L,mx("x = "+F(x)),Math.round(x*1e6)/1e6,tr);
  }
 }
 /* ---- unidades ---- */
 var U={m:{mm:.001,cm:.01,dm:.1,m:1,km:1000},g:{mg:.001,g:1,kg:1000,t:1e6},l:{ml:.001,cl:.01,l:1},s:{s:1,min:60,h:3600,d:86400,sem:604800}};
 var AL={milimetro:"mm",milimetros:"mm",centimetro:"cm",centimetros:"cm",decimetro:"dm",decimetros:"dm",metro:"m",metros:"m",quilometro:"km",quilometros:"km",kilometro:"km",kilometros:"km",miligrama:"mg",miligramas:"mg",grama:"g",gramas:"g",quilo:"kg",quilos:"kg",quilograma:"kg",quilogramas:"kg",kilo:"kg",kilos:"kg",tonelada:"t",toneladas:"t",mililitro:"ml",mililitros:"ml",centilitro:"cl",centilitros:"cl",litro:"l",litros:"l",segundo:"s",segundos:"s",minuto:"min",minutos:"min",hora:"h",horas:"h",dia:"d",dias:"d",semana:"sem",semanas:"sem",celsius:"C",fahrenheit:"F",kelvin:"K",c:"C",f:"F",k:"K"};
 function ua(s){if(AL[s])return AL[s];return null}
 if((m=/(-?\d+(?:[.,]\d+)?)\s*(?:graus?\s+)?([a-z]+)\s+(?:em|para|pra|a)\s+(?:graus?\s+)?([a-z]+)\b/.exec(t))){
  var v=parseFloat(m[1].replace(",",".")),u1=ua(m[2])||(U.m[m[2]]||U.g[m[2]]||U.l[m[2]]||U.s[m[2]]?m[2]:null),u2=ua(m[3])||(U.m[m[3]]||U.g[m[3]]||U.l[m[3]]||U.s[m[3]]?m[3]:null);
  if(u1&&u2&&u1!==u2){
   var T1={C:1,F:1,K:1};
   if(T1[u1]&&T1[u2]){
    var L=[],c=v,nome={C:"°C",F:"°F",K:"K"};
    if(u1==="F"){c=(v-32)*5/9;L.push("Passar para Celsius: "+mx("C = (F - 32) \\times \\frac{5}{9} = ("+F(v)+" - 32) \\times \\frac{5}{9} = "+F(c)))}
    else if(u1==="K"){c=v-273.15;L.push("Passar para Celsius: "+mx("C = K - 273{,}15 = "+F(v)+" - 273{,}15 = "+F(c)))}
    var res=c;
    if(u2==="F"){res=c*9/5+32;L.push("Passar de Celsius para Fahrenheit: "+mx("F = C \\times \\frac{9}{5} + 32 = "+F(c)+" \\times \\frac{9}{5} + 32 = "+F(res)))}
    else if(u2==="K"){res=c+273.15;L.push("Passar de Celsius para Kelvin: "+mx("K = C + 273{,}15 = "+F(c)+" + 273{,}15 = "+F(res)))}
    if(!L.length)return null;
    var kv=function(val,u){return u==="C"?val+273.15:u==="F"?(val-32)*5/9+273.15:val},tk1=kv(v,u1),tk2=kv(res,u2);
    var back=u1==="C"?(u2==="F"?(res-32)*5/9:res-273.15):u1==="F"?(u2==="C"?res*9/5+32:(res-273.15)*9/5+32):(u2==="C"?res+273.15:(res-32)*5/9+273.15);
    var tt1=TT2({d:"voltar à unidade de partida",t:"conversão inversa",ok:eqn(back,v),c:"Fazendo o caminho de volta, "+md(mx(F(res)+"\\ "+nome[u2]))+" dá "+md(mx(F(back)+"\\ "+nome[u1]))+", igual ao valor dado."},
     {d:"comparar as duas temperaturas em Kelvin",t:"comparar em Kelvin",ok:eqn(tk1,tk2),c:"Em Kelvin, a temperatura de partida é "+md(mx(F(tk1)))+" e a de chegada é "+md(mx(F(tk2)))+"."});
    return out("converter "+F(v)+" "+nome[u1]+" para "+nome[u2],L,mx(F(v)+"\\ "+({C:"^{\\circ}C",F:"^{\\circ}F",K:"K"})[u1]+" = "+F(res)+"\\ "+({C:"^{\\circ}C",F:"^{\\circ}F",K:"K"})[u2]),Math.round(res*1e6)/1e6,tt1);
   }
   var cat=null;["m","g","l","s"].forEach(function(k){if(U[k][u1]&&U[k][u2])cat=k});
   if(cat){
    var f1=U[cat][u1],f2=U[cat][u2],r=f1/f2,res=v*r,L=[];
    var tu=function(x){return "\\text{ "+x+"}"};
    if(r>=1)L.push("Relação entre as unidades: "+mx("1"+tu(u1)+" = "+F(Math.round(r*1e9)/1e9)+tu(u2)));
    else L.push("Relação entre as unidades: "+mx("1"+tu(u2)+" = "+F(Math.round(1/r*1e9)/1e9)+tu(u1)));
    L.push(r>=1?"Multiplicar pelo fator: "+mx(F(v)+" \\times "+F(Math.round(r*1e9)/1e9)+" = "+F(res)):"Dividir pelo fator: "+mx(F(v)+" \\div "+F(Math.round(1/r*1e9)/1e9)+" = "+F(res)));
    var tu2=TT2({d:"converter de volta para "+u1,t:"conversão inversa",ok:eqn(res*f2/f1,v),c:"Convertendo "+md(mx(F(res)+tu(u2)))+" de volta, obtém-se "+md(mx(F(res*f2/f1)+tu(u1)))+", igual ao valor dado."},
     {d:"comparar as duas quantidades na unidade base",t:"comparar na unidade base",ok:eqn(v*f1,res*f2),c:"Na unidade base, "+md(mx(F(v)+tu(u1)))+" vale "+md(mx(F(v*f1)))+" e "+md(mx(F(res)+tu(u2)))+" vale "+md(mx(F(res*f2)))+"."});
    return out("converter "+F(v)+" "+u1+" para "+u2,L,mx(F(v)+tu(u1)+" = "+F(res)+tu(u2)),Math.round(res*1e9)/1e9,tu2);
   }
  }
 }
 /* ---- geometria ---- */
 if(/\b(area|perimetro|volume|circunferencia)\b/.test(t)){
  var gr=/volume/.test(t)?"V":/perimetro|circunferencia/.test(t)?"P":"A";
  var P=Math.PI;
  function rr(a){return F(a)}
  var G=[
   ["cubo",{V:[1,"V = a^{3}",function(a){return "V = "+F(a[0])+"^{3}"},function(a){return a[0]*a[0]*a[0]}],A:[1,"A = 6a^{2}",function(a){return "A = 6 \\times "+F(a[0])+"^{2}"},function(a){return 6*a[0]*a[0]}]},"do cubo"],
   ["paralelepipedo|bloco|caixa",{V:[3,"V = c \\times l \\times h",function(a){return "V = "+a.map(F).join(" \\times ")},function(a){return a[0]*a[1]*a[2]}],A:[3,"A = 2(cl + ch + lh)",function(a){return "A = 2("+F(a[0])+"\\times"+F(a[1])+" + "+F(a[0])+"\\times"+F(a[2])+" + "+F(a[1])+"\\times"+F(a[2])+")"},function(a){return 2*(a[0]*a[1]+a[0]*a[2]+a[1]*a[2])}]},"do paralelepípedo"],
   ["cilindro",{V:[2,"V = \\pi r^{2} h",function(a){return "V = \\pi \\times "+F(a[0])+"^{2} \\times "+F(a[1])},function(a){return P*a[0]*a[0]*a[1]},1],A:[2,"A = 2\\pi r(r + h)",function(a){return "A = 2 \\times \\pi \\times "+F(a[0])+" \\times ("+F(a[0])+" + "+F(a[1])+")"},function(a){return 2*P*a[0]*(a[0]+a[1])},1]},"do cilindro"],
   ["esfera",{V:[1,"V = \\frac{4}{3}\\pi r^{3}",function(a){return "V = \\frac{4}{3} \\times \\pi \\times "+F(a[0])+"^{3}"},function(a){return 4/3*P*Math.pow(a[0],3)},1],A:[1,"A = 4\\pi r^{2}",function(a){return "A = 4 \\times \\pi \\times "+F(a[0])+"^{2}"},function(a){return 4*P*a[0]*a[0]},1]},"da esfera"],
   ["cone",{V:[2,"V = \\frac{\\pi r^{2} h}{3}",function(a){return "V = \\frac{\\pi \\times "+F(a[0])+"^{2} \\times "+F(a[1])+"}{3}"},function(a){return P*a[0]*a[0]*a[1]/3},1]},"do cone"],
   ["quadrado",{A:[1,"A = l^{2}",function(a){return "A = "+F(a[0])+"^{2}"},function(a){return a[0]*a[0]}],P:[1,"P = 4l",function(a){return "P = 4 \\times "+F(a[0])},function(a){return 4*a[0]}]},"do quadrado"],
   ["retangulo",{A:[2,"A = b \\times h",function(a){return "A = "+F(a[0])+" \\times "+F(a[1])},function(a){return a[0]*a[1]}],P:[2,"P = 2(b + h)",function(a){return "P = 2 \\times ("+F(a[0])+" + "+F(a[1])+")"},function(a){return 2*(a[0]+a[1])}]},"do retângulo"],
   ["triangulo",{A:[2,"A = \\frac{b \\times h}{2}",function(a){return "A = \\frac{"+F(a[0])+" \\times "+F(a[1])+"}{2}"},function(a){return a[0]*a[1]/2}],P:[3,"P = a + b + c",function(a){return "P = "+a.map(F).join(" + ")},function(a){return a[0]+a[1]+a[2]}]},"do triângulo"],
   ["trapezio",{A:[3,"A = \\frac{(B + b) \\times h}{2}",function(a){return "A = \\frac{("+F(a[0])+" + "+F(a[1])+") \\times "+F(a[2])+"}{2}"},function(a){return (a[0]+a[1])*a[2]/2}]},"do trapézio"],
   ["losango",{A:[2,"A = \\frac{D \\times d}{2}",function(a){return "A = \\frac{"+F(a[0])+" \\times "+F(a[1])+"}{2}"},function(a){return a[0]*a[1]/2}]},"do losango"],
   ["paralelogramo",{A:[2,"A = b \\times h",function(a){return "A = "+F(a[0])+" \\times "+F(a[1])},function(a){return a[0]*a[1]}]},"do paralelogramo"],
   ["circulo|circunferencia|disco",{A:[1,"A = \\pi r^{2}",function(a){return "A = \\pi \\times "+F(a[0])+"^{2}"},function(a){return P*a[0]*a[0]},1],P:[1,"P = 2\\pi r",function(a){return "P = 2 \\times \\pi \\times "+F(a[0])},function(a){return 2*P*a[0]},1]},"do círculo"]
  ];
  for(var gi=0;gi<G.length;gi++){
   if(!new RegExp("\\b("+G[gi][0]+")\\b").test(t))continue;
   var e=G[gi][1][gr];if(!e)return null;
   var a=ns.slice(),L=[],dia=/diametro/.test(t)&&e[0]===1&&gi>=3&&/esfera|circulo|circunferencia|disco/.test(G[gi][0]);
   var nm=gr==="A"?"área":gr==="P"?"perímetro":"volume";
   if(a.length<e[0])return null;
   a=a.slice(0,e[0]);
   if(dia){L.push("O diâmetro é "+mx("d = "+F(a[0]))+", por isso o raio é "+mx("r = \\frac{d}{2} = \\frac{"+F(a[0])+"}{2} = "+F(a[0]/2)));a=[a[0]/2]}
   L.push("Fórmula do "+nm+" "+G[gi][2]+": "+mx(e[1]));
   L.push("Substituir os valores: "+mx(e[2](a)));
   var val=e[3](a),un=(t.match(/\b(mm|cm|dm|km|m)\b/)||[])[1],ex=gr==="V"?3:gr==="A"?2:1;
   var us=un?"\\text{ "+un+"}"+(ex>1?"^{"+ex+"}":""):"";
   L.push("Calcular: "+mx(e[2](a).split("=")[0]+"= "+(e[4]?F(val):F(val))+us));
   if(e[4])L[L.length-1]="Calcular (com "+mx("\\pi \\approx 3{,}14159")+"): "+mx(e[2](a).split("=")[0]+"\\approx "+F(Math.round(val*100)/100)+us);
   var nmf=G[gi][0].split("|")[0],a0=ns[0],bk;
   var IV={"cubo":{V:function(){return Math.cbrt(val)},A:function(){return Math.sqrt(val/6)}},"paralelepipedo":{V:function(){return val/(a[1]*a[2])},A:function(){return (val/2-a[1]*a[2])/(a[1]+a[2])}},"cilindro":{V:function(){return Math.sqrt(val/(P*a[1]))},A:function(){return (-a[1]+Math.sqrt(a[1]*a[1]+2*val/P))/2}},"esfera":{V:function(){return Math.cbrt(3*val/(4*P))},A:function(){return Math.sqrt(val/(4*P))}},"cone":{V:function(){return Math.sqrt(3*val/(P*a[1]))}},"quadrado":{A:function(){return Math.sqrt(val)},P:function(){return val/4}},"retangulo":{A:function(){return val/a[1]},P:function(){return val/2-a[1]}},"triangulo":{A:function(){return 2*val/a[1]},P:function(){return val-a[1]-a[2]}},"trapezio":{A:function(){return 2*val/a[2]-a[1]}},"losango":{A:function(){return 2*val/a[1]}},"paralelogramo":{A:function(){return val/a[1]}},"circulo":{A:function(){return Math.sqrt(val/P)},P:function(){return val/(2*P)}}};
   bk=IV[nmf]&&IV[nmf][gr]?IV[nmf][gr]():a[0];
   var shown=Math.round(val*100)/100;
   var tg=TT2({d:"usar a fórmula ao contrário para voltar ao valor de partida",t:"fórmula inversa",ok:eqn(bk,a[0]),c:"Com a fórmula ao contrário, a partir de "+md(mx(F(val)))+" recupera-se o primeiro dado, "+md(mx(F(bk)))+", igual a "+md(mx(F(a[0])))+"."},
    {d:"ver se o resultado faz sentido e se o arredondamento é razoável",t:"resultado possível",ok:val>0&&isFinite(val)&&Math.abs(shown-val)<=0.005+1e-9,c:"O resultado "+md(mx(F(val)))+" é positivo, como tem de ser para um(a) "+nm+", e o valor mostrado, "+md(mx(F(shown)))+", difere do exato por menos de "+md(mx("0{,}005"))+"."});
   return out(nm+" "+G[gi][2],L,mx(e[2](a).split("=")[0]+(e[4]?"\\approx ":"= ")+F(e[4]?Math.round(val*100)/100:val)+us),Math.round(val*1e6)/1e6,tg);
  }
 }
 return null;
 }catch(err){return null}
}
/* Tabelas da xlang-tabela para pedidos de estatistica: resumo sempre, frequencias se houver valores repetidos. */
var _estNums=null;
function tTab(e){
 var v="["+e.nums.map(function(x){return String(+(+x).toFixed(8))}).join(", ")+"]";
 var rep=e.nums.some(function(x,i){return e.nums.indexOf(x)!==i});
 return '<script type="text/xlang"><program><import name="xlang.tabela"></import><array name="v" value="'+v+'"></array>'+(rep?"<print>{tabFrequencies(v)}</print>":"")+"<print>{tabStats(v, "+(e.am?"true":"false")+")}</print></program><\/script>";
}
function funcaoMatematica(q){
 _estNums=null;
  var _mp=_algUltima&&Date.now()-_algUltima.t<900000&&/^(?:e\s+)?(?:se\s+|para\s+|com\s+|quando\s+)?([a-df-z])\s*(?:=|vale|for|igual\s+a)\s*(-|−)?\s*(\d+(?:[.,]\d+)?)\s*[?!.]*$/.exec(String(q||"").toLowerCase().trim());
  if(_mp){var _r=expressaoAlgebrica(_algUltima.s+" com "+_mp[1]+" = "+(_mp[2]?"-":"")+_mp[3]);if(_r)return _r}
  var _s=sistema(q);if(_s)return _s;
  var _rc=racional(q);if(_rc)return _rc;
  var _q=equacao(q);if(_q)return _q;
  var _a=expressaoAlgebrica(q);if(_a)return _a;
  var _fr=fracoes(q);if(_fr)return _fr;
  var _ap=aplicadas(q);if(_ap)return _ap;
  var _c=calculadora(q);if(_c)return _c;
 var t=norm(q).replace(/[?!.]+$/,"");
 if(/\b(frase|frases|desenh\w*|cri\w+|ger\w+|site|loja|codigo)\b/.test(t))return null;
 var N="(\\d+(?:[.,]\\d+)?)";
 function v(x){return parseFloat(String(x).replace(",","."))}
 function fmt(x){return String(x).replace(".",",")}
 function juntar(a){return a.length>1?a.slice(0,-1).map(fmt).join(", ")+" e "+fmt(a[a.length-1]):fmt(a[0])}
 function tf(x){return fmt(x).replace(",","{,}")}
 function R(f,m,tx){return {f:f,m:m,tx:tx}}
 var m;
 /* percentagens */
 if((m=new RegExp("desconto de "+N+"\\s*(?:%|por cento)\\s*(?:em|sobre|de|num|no|na)\\s*"+N).exec(t)))return R(fmt(v(m[2])).replace(",",".")+"*(100-"+v(m[1])+")/100","desconto de "+fmt(v(m[1]))+"% em "+fmt(v(m[2])));
 if((m=new RegExp("aumento de "+N+"\\s*(?:%|por cento)\\s*(?:em|sobre|de|num|no|na)\\s*"+N).exec(t)))return R(v(m[2])+"*(100+"+v(m[1])+")/100","aumento de "+fmt(v(m[1]))+"% em "+fmt(v(m[2])));
 if((m=new RegExp(N+"\\s*(?:%|por cento)\\s*de\\s*"+N).exec(t)))return R(v(m[1])+"*"+v(m[2])+"/100",fmt(v(m[1]))+"% de "+fmt(v(m[2])),tf(v(m[1]))+"\\% \\times "+tf(v(m[2])));
 var nums=(typeof window.numerosDaPergunta==="function"?window.numerosDaPergunta(q):(t.match(/-?\d+(?:[.,]\d+)?/g)||[]).map(v)).filter(function(x){return isFinite(x)&&Math.abs(x)<=1e12});
 if(/\b(valor de pi|quanto vale pi|numero pi)\b/.test(t))return R("PI()","pi");
 if(!nums.length)return null;
 var x=nums[0];
 /* raizes */
 if(/raiz cubica/.test(t))return R("cbr("+x+")","raiz cúbica de "+fmt(x),"\\sqrt[3]{"+tf(x)+"}");
 if(/\braiz\b/.test(t)&&x>=0)return R("sqr("+x+")","raiz quadrada de "+fmt(x),"\\sqrt{"+tf(x)+"}");
 /* teoria dos numeros */
 if(/fatorial/.test(t)&&Number.isInteger(x)&&x>=0&&x<=20)return R("factorial("+x+")","fatorial de "+fmt(x),tf(x)+"!");
 var ints=nums.every(function(y){return Number.isInteger(y)&&y>0});
 if(/\b(mmc|minimo multiplo comum)\b/.test(t)&&nums.length>=2&&ints)return R(nums.slice(1).reduce(function(a,b){return "lcm("+a+","+b+")"},String(nums[0])),"mmc de "+juntar(nums),"\\operatorname{mmc}("+nums.map(tf).join(",\\ ")+")");
 if(/\b(mdc|maximo divisor comum)\b/.test(t)&&nums.length>=2&&ints)return R(nums.slice(1).reduce(function(a,b){return "gcd("+a+","+b+")"},String(nums[0])),"mdc de "+juntar(nums),"\\operatorname{mdc}("+nums.map(tf).join(",\\ ")+")");
 /* potencias */
 if((m=new RegExp(N+"\\s*ao\\s*(quadrado|cubo)").exec(t))){var b0=v(m[1]),e0=m[2]==="cubo"?3:2;if(isFinite(Math.pow(b0,e0)))return R("pow("+b0+","+e0+")",fmt(b0)+" ao "+m[2],tf(b0)+"^{"+e0+"}")}
 if((m=new RegExp(N+"\\s*(?:elevado\\s+(?:a|ao)|\\^)\\s*"+N).exec(t))){var b1=v(m[1]),e1=v(m[2]);if(Math.abs(Math.pow(b1,e1))<1e15)return R("pow("+b1+","+e1+")",fmt(b1)+" elevado a "+fmt(e1),tf(b1)+"^{"+tf(e1)+"}")}
 /* trigonometria */
 if((m=/\b(seno|sen|cosseno|cos|tangente|tan)\b/.exec(t))){
  var fn=/^s/.test(m[1])?"sin":/^c/.test(m[1])?"cos":"tan",graus=/graus|°/.test(t)||/°/.test(q);
  if(fn==="tan"&&graus&&x%180===90)return null;
  return R(fn+"("+(graus?"radians("+x+")":x)+")",({sin:"seno",cos:"cosseno",tan:"tangente"})[fn]+" de "+fmt(x)+(graus?" graus":""),"\\"+fn+"("+tf(x)+(graus?"^{\\circ}":"")+")");
 }
 /* logaritmos */
 if(/\b(logaritmo|log|ln)\b/.test(t)&&x>0){
  if(/natural|\bln\b/.test(t))return R("log("+x+")","logaritmo natural de "+fmt(x),"\\ln("+tf(x)+")");
  var base=/base\s*2\b/.test(t)?2:10,xb=nums[0];
  if(/base/.test(t)&&nums.length>=2){base=nums[nums.length-1];xb=nums[0];if(base!==2&&base!==10)return null}
  if(xb>0)return R((base===2?"log2(":"log10(")+xb+")","logaritmo de "+fmt(xb)+" na base "+base,"\\log_{"+base+"}("+tf(xb)+")");
 }
 if(/hipotenusa|pitagoras/.test(t)&&nums.length>=2)return R("hypot("+nums[0]+","+nums[1]+")","hipotenusa de catetos "+juntar(nums.slice(0,2)),"\\sqrt{"+tf(nums[0])+"^{2} + "+tf(nums[1])+"^{2}}");
 /* arredondamento */
 if(/arredond/.test(t)){
  var c=nums.length>1&&/casa/.test(t)&&Number.isInteger(nums[1])&&nums[1]>=0&&nums[1]<=10?nums[1]:null;
  return R(c===null?"round("+x+")":"round("+x+","+c+")","arredondar "+fmt(x)+(c===null?"":" a "+c+" casas"));
 }
 /* estatistica (precisa de 2 ou mais numeros) */
 if(nums.length>=2){
  var am=/amostral/.test(t),lst=nums.join(","),rot=juntar(nums);
  _estNums={nums:nums,am:am};
  if(/\bmedia\s+(?:aritmetica\s+)?(?:de|dos|das|entre)\b|^(?:calcula|calcule|qual\s+e)\s+(?:a\s+)?media\b/.test(t)&&!/ponderada/.test(t)){var _e0=estatistica("media",nums);if(_e0)return _e0}
  if(/\bmediana\b/.test(t))return R("median("+lst+")","mediana de "+rot,"\\operatorname{mediana}("+nums.map(tf).join(",\\ ")+")");
  if(/\bmoda de\b/.test(t))return R("mode("+lst+")","moda de "+rot);
  if(/\b(maior|maximo)\b/.test(t))return R("max("+lst+")","maior de "+rot,"\\max("+nums.map(tf).join(",\\ ")+")");
  if(/\b(menor|minimo)\b/.test(t))return R("min("+lst+")","menor de "+rot,"\\min("+nums.map(tf).join(",\\ ")+")");
  if(/amplitude/.test(t))return R("range("+lst+")","amplitude de "+rot);
  if(/desvio padrao/.test(t)){var _e1=estatistica("desvio",nums,am);if(_e1)return _e1}
  if(/variancia/.test(t)){var _e2=estatistica("variancia",nums,am);if(_e2)return _e2}
  if(/desvio padrao/.test(t))return R((am?"sampleStd(":"std(")+lst+")","desvio padrão"+(am?" amostral":"")+" de "+rot);
  if(/variancia/.test(t))return R((am?"sampleVariance(":"variance(")+lst+")","variância"+(am?" amostral":"")+" de "+rot);
 }
 return null;
}
window.lumeFuncaoMatematica=function(q){var r=funcaoMatematica(q);if(!r)return r;var c=Object.assign({},r);c.m=limparMarcas(c.m);c.r=limparMarcas(c.r);if(c.p)c.p=c.p.map(limparMarcas);return c};
window.LumeDespachante={tentar:tentar,pedeEntrega:pedeEntrega,ler:lerCapacidades,medidores:function(q){return medidores(q,norm(q))}};
})();
