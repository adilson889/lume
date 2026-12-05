/* Dados da camada de lingua do Lume (portugues). So dados, sem logica.
   Para ensinar o Lume uma palavra nova, acrescenta uma linha aqui; o codigo (lingua.js) nao muda. */
(function(root){
var D={};

/* ---------- verbos ---------- */
/* Irregulares: [eu, tu, ele, nos, eles] em cada tempo. pres = presente, pret = preterito perfeito, imp = imperfeito */
D.irregulares={
 ser:{pres:["sou","és","é","somos","são"],pret:["fui","foste","foi","fomos","foram"],imp:["era","eras","era","éramos","eram"]},
 estar:{pres:["estou","estás","está","estamos","estão"],pret:["estive","estiveste","esteve","estivemos","estiveram"],imp:["estava","estavas","estava","estávamos","estavam"]},
 ter:{pres:["tenho","tens","tem","temos","têm"],pret:["tive","tiveste","teve","tivemos","tiveram"],imp:["tinha","tinhas","tinha","tínhamos","tinham"]},
 ir:{pres:["vou","vais","vai","vamos","vão"],pret:["fui","foste","foi","fomos","foram"],imp:["ia","ias","ia","íamos","iam"]},
 fazer:{pres:["faço","fazes","faz","fazemos","fazem"],pret:["fiz","fizeste","fez","fizemos","fizeram"],imp:["fazia","fazias","fazia","fazíamos","faziam"]},
 poder:{pres:["posso","podes","pode","podemos","podem"],pret:["pude","pudeste","pôde","pudemos","puderam"],imp:["podia","podias","podia","podíamos","podiam"]},
 querer:{pres:["quero","queres","quer","queremos","querem"],pret:["quis","quiseste","quis","quisemos","quiseram"],imp:["queria","querias","queria","queríamos","queriam"]},
 saber:{pres:["sei","sabes","sabe","sabemos","sabem"],pret:["soube","soubeste","soube","soubemos","souberam"],imp:["sabia","sabias","sabia","sabíamos","sabiam"]},
 dizer:{pres:["digo","dizes","diz","dizemos","dizem"],pret:["disse","disseste","disse","dissemos","disseram"],imp:["dizia","dizias","dizia","dizíamos","diziam"]},
 ver:{pres:["vejo","vês","vê","vemos","veem"],pret:["vi","viste","viu","vimos","viram"],imp:["via","vias","via","víamos","viam"]},
 dar:{pres:["dou","dás","dá","damos","dão"],pret:["dei","deste","deu","demos","deram"],imp:["dava","davas","dava","dávamos","davam"]},
 vir:{pres:["venho","vens","vem","vimos","vêm"],pret:["vim","vieste","veio","viemos","vieram"],imp:["vinha","vinhas","vinha","vínhamos","vinham"]},
 ler:{pres:["leio","lês","lê","lemos","leem"],pret:["li","leste","leu","lemos","leram"],imp:["lia","lias","lia","líamos","liam"]},
 trazer:{pres:["trago","trazes","traz","trazemos","trazem"],pret:["trouxe","trouxeste","trouxe","trouxemos","trouxeram"],imp:["trazia","trazias","trazia","trazíamos","traziam"]}
};
/* Regulares: o codigo conjuga pelo fim (-ar, -er, -ir). */
D.regulares={
 ar:["falar","gostar","morar","trabalhar","estudar","precisar","chamar","ajudar","comprar","esperar","andar","usar","pensar","achar","ganhar","jogar","passar","cantar","dançar","tentar","começar","acabar","terminar","chegar","levar","deixar","encontrar","procurar","ensinar","programar","desenhar","criar","mostrar","explicar","cozinhar","viajar","adorar","amar","lembrar","sonhar","ficar","formar","praticar","treinar","arranjar","mudar","pagar","tirar","trocar","telefonar","ligar","mandar","preparar","participar","organizar","cuidar","visitar","votar","jantar","almoçar","casar","namorar","nascer"],
 er:["aprender","resolver","perder","entender","compreender","viver","escolher","responder","conhecer","crescer","parecer","escrever","correr","comer","beber","vender","esquecer","morrer","receber","prometer","merecer","temer","depender","sofrer","oferecer"],
 ir:["abrir","partir","decidir","sentir","dormir","pedir","sair","ouvir","cumprir","fugir","existir","subir","assistir","dividir","construir","vestir","servir","seguir","discutir","insistir"]
};
/* Excecoes dos regulares: "tempo.indice" troca uma forma; "tempo" troca as cinco */
D.overrides={
 perder:{"pres.0":"perco"},conhecer:{"pres.0":"conheço"},crescer:{"pres.0":"cresço"},parecer:{"pres.0":"pareço"},esquecer:{"pres.0":"esqueço"},merecer:{"pres.0":"mereço"},oferecer:{"pres.0":"ofereço"},nascer:{"pres.0":"nasço"},
 sentir:{"pres.0":"sinto"},dormir:{"pres.0":"durmo"},pedir:{"pres.0":"peço"},ouvir:{"pres.0":"ouço"},vestir:{"pres.0":"visto"},servir:{"pres.0":"sirvo"},seguir:{"pres.0":"sigo"},
 fugir:{"pres":["fujo","foges","foge","fugimos","fogem"]},
 sair:{"pres":["saio","sais","sai","saímos","saem"],"pret":["saí","saíste","saiu","saímos","saíram"]}
};
/* Significado do verbo (o que a frase "quer dizer") */
D.sem={ter:"posse",ser:"identidade",estar:"estado",ficar:"estado",morar:"local",viver:"local",gostar:"gosto",adorar:"gosto",amar:"gosto",querer:"desejo",precisar:"necessidade",chamar:"nome",perder:"perda",ganhar:"ganho",comprar:"compra",trabalhar:"trabalho",estudar:"estudo",ir:"movimento",fazer:"acao",achar:"opiniao",pensar:"opiniao",nascer:"nascimento"};

/* ---------- classes fechadas ---------- */
D.pronomes={eu:{p:"eu"},tu:{p:"tu"},voce:{p:"tu"},ele:{p:"ele",g:"m"},ela:{p:"ela",g:"f"},eles:{p:"eles",g:"m",num:"p"},elas:{p:"elas",g:"f",num:"p"}};
D.det={o:["m","s"],a:["f","s"],os:["m","p"],as:["f","p"],um:["m","s",1],uma:["f","s",1],uns:["m","p",1],umas:["f","p",1]};
D.dem={este:1,esta:1,esse:1,essa:1,aquele:1,aquela:1,estes:1,estas:1,esses:1,essas:1,isto:1,isso:1,aquilo:1};
/* dono: eu = o utilizador; lume = quem fala com ele (teu/tua/seu/sua) */
D.poss={meu:"eu",minha:"eu",meus:"eu",minhas:"eu",teu:"lume",tua:"lume",teus:"lume",tuas:"lume",seu:"lume",sua:"lume",seus:"lume",suas:"lume"};
D.quant={muito:"muitos",muitos:"muitos",muita:"muitos",muitas:"muitos",pouco:"poucos",poucos:"poucos",pouca:"poucos",poucas:"poucos",varios:"varios",varias:"varios",alguns:"alguns",algumas:"alguns",todos:"todos",todas:"todos",nenhum:0,nenhuma:0};
D.qtxt={muitos:["muitos","muitas"],poucos:["poucos","poucas"],varios:["vários","várias"],alguns:["alguns","algumas"],todos:["todos","todas"]};
D.numeros={dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,vinte:20};
D.preps=["de","do","da","dos","das","em","no","na","nos","nas","a","ao","aos","para","pra","com","por","pelo","pela","ate","sobre","sem","entre","contigo","comigo"];
D.conj=["e","ou","mas","que","se","porque"];
D.neg=["nao","nunca","nem"];
D.clitico=["me","te","se","lhe"];
D.advTempo=["hoje","ontem","agora","amanha","sempre","ja","ainda"];
D.interrog={quem:"quem",qual:"qual",quais:"qual",quando:"quando",onde:"onde",como:"como",quanto:"quantidade",quantos:"quantidade",quantas:"quantidade",porque:"porque",que:"o_que"};

/* ---------- substantivos: m/f = formas, pl/fpl = plurais irregulares, c = classe ---------- */
D.substantivos=[
 {m:"amigo",f:"amiga",c:"relacao"},{m:"irmão",f:"irmã",pl:"irmãos",c:"relacao"},{m:"pai",pl:"pais",c:"relacao"},{f:"mãe",c:"relacao"},
 {m:"filho",f:"filha",c:"relacao"},{m:"tio",f:"tia",c:"relacao"},{m:"primo",f:"prima",c:"relacao"},{m:"avô",f:"avó",c:"relacao",pl:"avôs",fpl:"avós"},
 {m:"neto",f:"neta",c:"relacao"},{m:"sobrinho",f:"sobrinha",c:"relacao"},{m:"namorado",f:"namorada",c:"relacao"},{m:"noivo",f:"noiva",c:"relacao"},
 {m:"marido",c:"relacao"},{f:"esposa",c:"relacao"},{m:"colega",f:"colega",c:"relacao"},{m:"vizinho",f:"vizinha",c:"relacao"},{m:"cunhado",f:"cunhada",c:"relacao"},
 {m:"professor",f:"professora",c:"profissao"},{m:"estudante",f:"estudante",c:"profissao"},{m:"aluno",f:"aluna",c:"profissao"},{m:"médico",f:"médica",c:"profissao"},
 {m:"enfermeiro",f:"enfermeira",c:"profissao"},{m:"engenheiro",f:"engenheira",c:"profissao"},{m:"advogado",f:"advogada",c:"profissao"},
 {m:"motorista",f:"motorista",c:"profissao"},{m:"vendedor",f:"vendedora",c:"profissao"},{m:"programador",f:"programadora",c:"profissao"},
 {m:"cozinheiro",f:"cozinheira",c:"profissao"},{m:"pedreiro",f:"pedreira",c:"profissao"},{m:"comerciante",f:"comerciante",c:"profissao"},
 {m:"livro",c:"coisa"},{m:"telemóvel",c:"coisa"},{m:"carro",c:"coisa"},{f:"casa",c:"coisa"},{m:"computador",c:"coisa"},{m:"caderno",c:"coisa"},{f:"mochila",c:"coisa"},
 {f:"bicicleta",c:"coisa"},{f:"mota",c:"coisa"},{m:"emprego",c:"coisa"},{m:"trabalho",c:"coisa"},{m:"exame",c:"coisa"},{m:"teste",c:"coisa"},{f:"aula",c:"coisa"},
 {f:"escola",c:"coisa"},{f:"cantina",c:"coisa"},{f:"loja",c:"coisa"},{m:"filme",c:"coisa"},{m:"jogo",c:"coisa"},{f:"comida",c:"coisa"},{m:"dinheiro",pl:"dinheiros",c:"coisa"},
 {f:"música",c:"atividade"},{m:"futebol",c:"atividade"},{f:"matemática",c:"atividade"},{f:"física",c:"atividade"},{f:"programação",c:"atividade"},
 {m:"ano",c:"tempo"},{m:"dia",c:"tempo"},{f:"ajuda",c:"coisa"}
];
/* ---------- adjetivos / estados: pol = pos/neg, cat = tipo, sens = tema sensivel (nao se guarda sem permissao) ---------- */
D.adjetivos=[
 {m:"cansado",f:"cansada",pol:"neg",cat:"fisico"},{m:"triste",pol:"neg",cat:"emocao"},{m:"feliz",pol:"pos",cat:"emocao"},{m:"contente",pol:"pos",cat:"emocao"},
 {m:"doente",pol:"neg",cat:"saude",sens:1},{m:"ocupado",f:"ocupada",pol:"neu",cat:"estado"},{m:"zangado",f:"zangada",pol:"neg",cat:"emocao"},
 {m:"nervoso",f:"nervosa",pol:"neg",cat:"emocao"},{m:"preocupado",f:"preocupada",pol:"neg",cat:"emocao"},{m:"sozinho",f:"sozinha",pol:"neg",cat:"emocao"},
 {m:"animado",f:"animada",pol:"pos",cat:"emocao"},{m:"ansioso",f:"ansiosa",pol:"neg",cat:"emocao"},{m:"velho",f:"velha",pol:"neu",cat:"idade"},
 {m:"novo",f:"nova",pol:"neu",cat:"idade"},{m:"bem",pol:"pos",cat:"estado",inv:1},{m:"mal",pol:"neg",cat:"estado",inv:1},{m:"bom",f:"boa",pol:"pos",cat:"estado"},
 {m:"alto",f:"alta",pol:"neu",cat:"corpo"},{m:"baixo",f:"baixa",pol:"neu",cat:"corpo"},{m:"orgulhoso",f:"orgulhosa",pol:"pos",cat:"emocao"}
];
D.comEstados={fome:"Já comeste hoje?",sono:"Descansar um pouco pode ajudar.",frio:"Se puderes, agasalha-te.",calor:"Se puderes, bebe água.",sede:"Se puderes, bebe água.",medo:"Queres contar-me o que te assusta?",pressa:"Queres que eu seja breve?",vergonha:"Queres falar sobre isso?"};

/* ---------- respostas (variam de forma estavel; {campos} preenchidos pelo codigo) ---------- */
D.resp={
 posse_relacao_sing:["Tens {np}. Como se chama?"],
 posse_relacao_plur:["Tens {np}. Há algum com quem falas mais?","Então tens {np}. Queres falar de algum deles?"],
 posse_coisa:["Tens {np}. Conta-me mais, se quiseres.","Então tens {np}. Para que o usas mais?"],
 posse_neg:["Não tens {np}. Queres falar sobre isso?"],
 idade:["Tens {n} anos. Obrigado por me contares."],
 profissao:["És {np}. Gostas do que fazes?"],
 nome_outro:["{Np} chama-se {nome}. Há quanto tempo se conhecem?"],
 local:["Moras {prep} {nome}. Gostas de viver aí?"],
 gosto:["Gostas de {obj}. Conta-me mais."],
 gosto_neg:["Não gostas de {obj}. Há alguma razão em especial?"],
 desejo:["Queres {obj}. Se quiseres, diz-me por onde começar."],
 necessidade:["Precisas de {obj}. Queres que eu veja se posso ajudar?"],
 estado_neg:["{verbo} {adj}{quando}. Queres contar o que aconteceu?"],
 estado_pos:["{verbo} {adj}{quando}. Ainda bem!"],
 estado_neu:["{verbo} {adj}{quando}. Diz-me mais, estou a ouvir."],
 estado_fisico:["Estás com {x}. {dica}"],
 estado_adj_fisico:["{verbo} {adj}{quando}. Descansar um pouco pode ajudar."],
 saude_outro:["Lamento saber que {np} {verbo} {adj}. Se quiseres falar sobre isso, estou aqui."],
 perda:["{verbo} {np}{quando}. Queres que te ajude a pensar onde pode estar?"],
 ganho:["{verbo} {np}{quando}! Parabéns."],
 pertence:["{np} é {dono}. Quem é essa pessoa para ti?"],
 ident_relacao:["{ele} é {np}{nome}. Como se chama?"],
 nome_fixado:["{Np} chama-se {nome}."],
 ident_relacao_nomeada:["{sujeito} é {np}. Há quanto tempo se conhecem?"],
 ident_relacao_nome:["{ele} é {np}{nome}."],
 estado_outro_neg:["{Np} {verbo} {adj}{quando}. Queres falar sobre isso?"],
 estado_outro_pos:["{Np} {verbo} {adj}{quando}. Ainda bem!"],
 estado_outro_neu:["{Np} {verbo} {adj}{quando}. Diz-me mais."],
 esta_em:["Estás {prep} {local}. Em que posso ajudar-te?"],
 trabalho_eu:["Trabalhas {prep} {local}. Gostas de trabalhar aí?"],
 trabalho_outro:["{Np} trabalha {prep} {local}."],
 convite:["Podes perguntar. Estou a ouvir."],
 bot_idade:["Não tenho idade como as pessoas, sou um programa. E tu, quantos anos tens?"],
 comparativo:["Percebi: {a} é mais {adj} do que {b}."],
 pergunta_quantidade_sim:["Disseste-me que tens {np}."],
 pergunta_quantidade_zero:["Disseste-me que não tens {np}."],
 pergunta_quantidade_nao:["Ainda não me disseste quantos {np} tens."],
 pergunta_nome_sim:["{Np} chama-se {nome}."],
 pergunta_nome_nao:["Ainda não me disseste como se chama {np}."],
 pergunta_nome_sement:["Ainda não me falaste de nenhum {tipo}."],
 irresolvido:["Quem é «{ele}»? Ainda não me falaste de ninguém."],
 bot_posse:["Sou um programa, por isso não tenho {np} como tu. Estou aqui para conversar e ajudar."],
 bot_estado:["Estou a funcionar bem, obrigado por perguntares. E tu, como estás?"],
 bot_acao:["Sou um programa e só existo quando conversamos, por isso não fiz nada de especial. E tu, o que fizeste?"],
 bot_gosto:["Sou um programa, por isso não tenho gostos como tu, mas posso falar sobre isso se quiseres."],
 ecoada_posse:["Eu sou um programa, por isso não tenho {np} como tu."],
 previsao:["Não consigo prever isso, mas posso ajudar-te a preparar-te. Por onde queres começar?"],
 reacao_pos:["Ainda bem. Queres contar mais?"],
 reacao_neg:["Lamento ouvir isso. Queres falar sobre isso?"],
 vocativo:["Estou aqui. Em que posso ajudar?"]
};
/* ATOS DE FALA: o que o Lume pode dizer a seguir. Cada alternativa e um no de frase (dados); o realizador
   escreve-o com a concordancia do foco (a pessoa ou coisa de que se fala). A ordem e a prioridade: o Lume
   usa a primeira que nao tenha usado nas ultimas respostas. */
var QUERER_FALAR={forma:"Pergunta",v:{lema:"querer",pess:"2s"},compl:["falar mais",{forma:"Pron",prep:"de"}]};
var COMO_E={forma:"Pergunta",v:{lema:"ser",pess:"obj"},fronte:["Como"],suj:{foco:true},inv:true};
D.atos={
 marcas:["","Então","Ora,"],
 seguir:{
  relacao_unico:[
   {id:"nome",espera:"nome",no:{forma:"Pergunta",v:{lema:"chamar",pess:"obj",refl:"se"},fronte:["Como"]}},
   {id:"como_e",espera:"descricao",no:COMO_E},
   {id:"falar_mais",espera:"convite",no:QUERER_FALAR}],
  relacao_vago:[
   {id:"como_e",espera:"descricao",no:COMO_E},
   {id:"falar_mais",espera:"convite",no:QUERER_FALAR}],
  coisa:[
   {id:"como_e",espera:"descricao",no:COMO_E},
   {id:"gostar",espera:"gosto",no:{forma:"Pergunta",v:{lema:"gostar",pess:"2s"},compl:[{forma:"Pron",prep:"de"}]}},
   {id:"falar_mais",espera:"convite",no:QUERER_FALAR}]
 }
};
/* seguimentos simples (segunda frase): varias alternativas, sem repetir a das ultimas respostas */
D.seg={
 /* texto simples, ou {t:texto, e:"o que espera como resposta"} */
 estado_neg:[{t:"Queres contar o que aconteceu?",e:"convite"},{t:"Queres falar sobre isso?",e:"convite"},"Estou aqui, se quiseres desabafar."],
 estado_pos:["Ainda bem!","Que bom saber isso.","Queres contar o que aconteceu de bom?"],
 estado_neu:["Diz-me mais, estou a ouvir.","Queres contar mais?"],
 estado_adj_fisico:["Descansar um pouco pode ajudar.","Se puderes, descansa um pouco."],
 estado_outro_neg:[{t:"Queres falar sobre isso?",e:"convite"},"Se quiseres, conta-me o que se passou."],
 estado_outro_pos:["Ainda bem!","Que bom saber isso."],
 estado_outro_neu:["Diz-me mais."],
 conhecem:[{t:"Há quanto tempo se conhecem?",e:"duracao"},"Como se conheceram?"],
 /* respostas ao fio da conversa */
 fio_convite_sim:["Diz lá, estou a ouvir.","Força, conta-me."],
 fio_convite_nao:["Tudo bem. Quando quiseres, estou aqui.","Está bem, sem pressa."]
};
/* fio da conversa: frases de recurso se o realizador recusar */
D.resp.fio_gosto_sim=["Fico a saber que gostas disso."];
D.resp.fio_gosto_nao=["Fico a saber que não gostas disso."];
D.resp.fio_descricao=["Fico a saber que {np} {verbo} {desc}."];
D.resp.fio_duracao=["Fico a saber que se conhecem {dur}."];
root.LumeLinguaDados=D;
if(typeof module!=="undefined"&&module.exports)module.exports=D;
})(typeof window!=="undefined"?window:globalThis);
