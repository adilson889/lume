/* Testes do realizador de frases: node LUME/tests/gerar.js */
var path=require("path");
var L=require(path.join(__dirname,"..","lingua","lingua.js")),G=require(path.join(__dirname,"..","lingua","gerar.js"));
var falhas=0,total=0;
function eq(nome,no,esperado){
 total++;var r=G.realizar(no);
 if(r!==esperado){falhas++;console.log("FALHA "+nome+"\n   esperado: "+esperado+"\n   obtido:   "+r);}
}
function V(l,pess,extra){var v={lema:l,tempo:"pres",pess:pess},k;if(extra)for(k in extra)v[k]=extra[k];return v;}
function F(v,compl,extra){var f={forma:"Frase",v:v,compl:compl||[]},k;if(extra)for(k in extra)f[k]=extra[k];return f;}
function P(v,compl,extra){var f=F(v,compl,extra);f.forma="Pergunta";return f;}
var irmao1={tipo:"irmao",gen:"m",num:"s",q:1,indef:true,cls:"relacao",disp:"irmão"};
var irmaos={tipo:"irmao",gen:"m",num:"p",def:true,dono:"eu",cls:"relacao",disp:"irmão"};
var irmao={tipo:"irmao",gen:"m",num:"s",def:true,dono:"eu",cls:"relacao",disp:"irmão"};
var amigas={tipo:"amigo",gen:"f",num:"p",cls:"relacao",disp:"amigo"};
eq("conjugacao e objeto",F(V("ter","2s"),[{forma:"SNs",lista:[irmao1]}]),"Tens um irmão.");
eq("negacao",F(V("ter","2s",{neg:true}),[{forma:"SNs",lista:[amigas]}]),"Não tens amigas.");
eq("pergunta singular",P(V("chamar","3s",{refl:"se"}),[],{fronte:["como"]}),"Como se chama?");
eq("pergunta plural (concordancia)",P(V("chamar","3p",{refl:"se"}),[],{fronte:["como"]}),"Como se chamam?");
eq("sujeito e enclise singular",F(V("chamar","auto",{refl:"se"}),[{forma:"Lit",texto:"Paulo"}],{suj:{np:irmao}}),"O teu irmão chama-se Paulo.");
eq("verbo concorda com o sujeito plural",F(V("chamar","auto",{refl:"se"}),[{forma:"Lit",texto:"Paulo e Ana"}],{suj:{np:irmaos}}),"Os teus irmãos chamam-se Paulo e Ana.");
eq("enclise do pronome",F(V("dizer","2s",{tempo:"pret"}),[{forma:"Sub",conj:"que",frase:F(V("ter","2s"),[{forma:"SNs",lista:[amigas]}])}],{cl:"me"}),"Disseste-me que tens amigas.");
eq("proclise com negacao e adverbio, genero em quantas",F(V("dizer","2s",{tempo:"pret",neg:true}),[{forma:"Sub",fronte:["quantas",{forma:"SN",np:amigas}],frase:F(V("ter","2s"),[])}],{cl:"me",adv:"Ainda"}),"Ainda não me disseste quantas amigas tens.");
eq("sujeito depois do verbo (singular)",F(V("dizer","2s",{tempo:"pret",neg:true}),[{forma:"Sub",fronte:["como"],frase:F(V("chamar","auto",{refl:"se"}),[],{suj:{np:irmao},inv:true})}],{cl:"me",adv:"Ainda"}),"Ainda não me disseste como se chama o teu irmão.");
eq("sujeito depois do verbo (plural)",F(V("dizer","2s",{tempo:"pret",neg:true}),[{forma:"Sub",fronte:["como"],frase:F(V("chamar","auto",{refl:"se"}),[],{suj:{np:irmaos},inv:true})}],{cl:"me",adv:"Ainda"}),"Ainda não me disseste como se chamam os teus irmãos.");
eq("pretérito de ficar",F(V("ficar","2s",{tempo:"pret"}),["triste","hoje"]),"Ficaste triste hoje.");
eq("texto com duas partes",{forma:"Texto",partes:[F(V("estar","2s"),["cansado"]),{forma:"Literal",texto:"Descansar um pouco pode ajudar."}]},"Estás cansado. Descansar um pouco pode ajudar.");
/* foco, pronome com contracao, abertura do discurso */
function foco(gen,num){return {tipo:"irmao",gen:gen,num:num,def:true,dono:"eu",cls:"relacao",disp:"irmão"};}
function eqf(nome,no,fo,esperado){total++;var r=G.realizar(no,{foco:fo});if(r!==esperado){falhas++;console.log("FALHA "+nome+"\n   esperado: "+esperado+"\n   obtido:   "+r);}}
var GOSTAR=P(V("gostar","2s"),[{forma:"Pron",prep:"de"}]);
eqf("pronome dele",GOSTAR,foco("m","s"),"Gostas dele?");
eqf("pronome dela",GOSTAR,foco("f","s"),"Gostas dela?");
eqf("pronome deles",GOSTAR,foco("m","p"),"Gostas deles?");
eqf("pronome delas",GOSTAR,foco("f","p"),"Gostas delas?");
var COMOE=P(V("ser","obj"),[],{fronte:["Como"],suj:{foco:true},inv:true});
eqf("Como e (singular)",COMOE,foco("m","s"),"Como é o teu irmão?");
eqf("Como sao (plural)",COMOE,foco("m","p"),"Como são os teus irmãos?");
eqf("verbo pelo foco",P(V("chamar","obj",{refl:"se"}),[],{fronte:["Como"]}),foco("f","p"),"Como se chamam?");
eqf("verbo ter 3.a pessoa concorda com o foco",P(V("ter","obj"),["quantos anos"],{}),foco("m","s"),"Tem quantos anos?");
eqf("verbo ter 3.a pessoa plural",P(V("ter","obj"),["quantos anos"],{}),foco("m","p"),"Têm quantos anos?");
eqf("abertura Entao",F(V("ter","2s"),[{forma:"SNs",lista:[irmao1]}],{marca:"Então"}),null,"Então tens um irmão.");
eqf("abertura Ora com virgula",F(V("ter","2s"),[{forma:"SNs",lista:[irmao1]}],{marca:"Ora,"}),null,"Ora, tens um irmão.");
eqf("sem foco quando o no precisa -> recusa",GOSTAR,null,null);
/* o verificador e a rede de seguranca */
eq("verbo desconhecido -> recusa",F(V("xpto","2s"),["a"]),null);
eq("campo vazio -> recusa",F(V("ter","2s"),[{forma:"Lit",texto:undefined}]),null);
eq("literal em falta -> recusa",{forma:"Texto",partes:[F(V("ter","2s"),["um carro"]),{forma:"Literal",texto:null}]},null);
eq("no desconhecido -> recusa",F(V("ter","2s"),[{forma:"Coisa"}]),null);
total++;G.ativo=false;if(G.realizar(F(V("ter","2s"),["um carro"]))!==null){falhas++;console.log("FALHA desligado devia devolver null");}G.ativo=true;
total++;if(G.verificar("tens  dois")||G.verificar("tens dois")||G.verificar("Tens dois .")||!G.verificar("Tens dois.")){falhas++;console.log("FALHA verificador");}
console.log("\n"+(total-falhas)+"/"+total+" casos do realizador passam");
process.exit(falhas?1:0);
