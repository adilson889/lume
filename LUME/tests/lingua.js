/* Corre os casos de tests/lingua_casos.txt: node LUME/tests/lingua.js */
var fs=require("fs"),path=require("path");
var L=require(path.join(__dirname,"..","lingua","lingua.js"));
var linhas=fs.readFileSync(path.join(__dirname,"lingua_casos.txt"),"utf8").split(/\r?\n/);
var E=null,grupo="",total=0,falhas=0,detalhes=process.argv.indexOf("-v")>=0;
function campo(cl,k){
 if(k==="o.tipo")return cl.o&&(cl.o.tipo||(cl.os&&cl.os[0]&&cl.os[0].tipo));
 if(k==="q")return cl.os&&cl.os[0]?cl.os[0].q:undefined;
 if(k==="neg"||k==="sens")return cl[k]?"1":"0";
 return cl[k];
}
linhas.forEach(function(l){
 if(!l.trim()||l.charAt(0)==="#")return;
 if(l.indexOf("--- ")===0){grupo=l.slice(4);E=L.novoEstado();return;}
 if(/^(isoladas|comandos|pedidos|novas)/.test(grupo))E=L.novoEstado();
 var p=l.split("|"),frase=p[0].trim(),ver=(p[1]||"").split(";").map(function(x){return x.trim()}).filter(Boolean);
 var r=L.processar(frase,E,{agora:1700000000000}),cl=r.clausulas[0]||{},erros=[];
 ver.forEach(function(v){
  if(v==="resp=nenhuma"){if(r.resposta)erros.push("devia delegar mas respondeu: "+r.resposta);return;}
  var m=v.match(/^resp~(.*)$/);
  if(m){if(!r.resposta||r.resposta.toLowerCase().indexOf(m[1].toLowerCase())<0)erros.push("resposta sem «"+m[1]+"»: "+(r.resposta||"(delegou: "+r.delegar+")"));return;}
  var kv=v.split("=");var got=campo(cl,kv[0]);
  if(String(got)!==kv[1])erros.push(kv[0]+": esperado "+kv[1]+", obtido "+got);
 });
 total++;if(erros.length)falhas++;
 if(erros.length||detalhes)console.log((erros.length?"FALHA":"ok   ")+" ["+grupo+"] "+frase+(detalhes?"\n        -> "+(r.resposta||"(delegar: "+r.delegar+")"):"")+(erros.length?"\n        "+erros.join("\n        "):""));
});
console.log("\n"+(total-falhas)+"/"+total+" casos passam");
process.exit(falhas?1:0);
