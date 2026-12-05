# Camada de língua do Lume

Parte a frase em português (quem faz o quê, a quem pertence, quanto), guarda **factos** e responde a partir deles.
JS puro, sem rede, sem `localStorage`: quem a usa (o `dialogo.js`) guarda o estado. Serve os três níveis (Flash, Lume, X), porque é pequena e funciona offline.

## Ficheiros
- `gerar.js`: o **realizador** de frases. Recebe nós de frase (verbo, sujeito, complementos) e escreve o texto por regras (conjugação, concordância de número e género, pronomes clíticos, ordem das palavras, pontuação), como o gerador de código faz com os nós de um programa. Tem um verificador; se recusar o texto, usa-se a frase antiga de `dados.js`.
- `dados.js`: só dados (verbos, pronomes, possessivos, quantificadores, substantivos, estados, respostas). Para ensinar uma palavra nova, acrescenta uma linha aqui.
- `lingua.js`: o código (`window.LumeLingua`, e `module.exports` no Node).
- `../tests/lingua.js` + `../tests/lingua_casos.txt`: casos de teste da análise e das respostas. `node LUME/tests/lingua.js` (`-v` mostra as respostas).
- `../tests/gerar.js`: casos do realizador (concordância, clíticos, verificador). `node LUME/tests/gerar.js`.

## Uso
```js
var estado = LumeLingua.novoEstado();            // ou o que foi guardado antes
var r = LumeLingua.processar("Tenho um irmão", estado);
r.resposta   // "Tens um irmão. Como se chama?"  (ou null)
r.delegar    // quando resposta é null: motivo ("comando", "conhecimento", "pedido", "identidade_bot", "sem_verbo"...)
r.factos     // factos novos desta frase
r.estado     // o estado atualizado (entidades + factos)
```
Se `resposta` é `null`, o Lume segue o caminho normal (capacidades, motor do bot). A lib **não inventa**: só responde quando percebeu.

## Como está ligada ao Lume
- `despachante.js` chama `LumeDialogo.lingua(q)` quando nenhuma capacidade correspondeu: **antes** do eco (`conversar`) para posse, nome, pertença, relação e comparação, e **depois** dele para terceiros, perdas, ganhos e trabalho.
- `dialogo.js` guarda o estado em `lume_factos_v1`. Factos com `sensivel:true` (saúde de alguém) ficam só na sessão.
- `lista()`/`esquecer("f:<id>")`/`limpar()`/`recuperar()` do `dialogo.js` já incluem os factos (as Definições mostram-nos).
- Casos de teste: `LUME/tests/lingua_casos.txt` (a lib) e `LUME/treino/casos.txt` (ponta a ponta, secção «camada de lingua»).

## O que percebe hoje
Posse (ter), identidade (ser), estado (estar/ficar, «com fome»), local (morar), gosto, desejo, necessidade, nome (chamar-se), perda/ganho, trabalho, idade, pertença («é do João»), comparação («mais velho que eu»), pessoa e número, negação, quantidade (muitos, dois, 0), «ele/ela» pela última pessoa mencionada, e perguntas sobre o que a pessoa já disse («Quantos amigos eu tenho?», «Como se chama o meu irmão?»).

## Limites conhecidos
- Só conhece os verbos e substantivos que estão em `dados.js` (≈150 verbos, ≈70 substantivos). Verbos desconhecidos → `delegar`.
- Não resolve frases longas com várias ideias nem ironia. Tempos: presente, pretérito perfeito e imperfeito (sem futuro simples nem condicional).
- Uma só entidade por tipo e dono (ex.: «o meu irmão»); se houver dois irmãos com nomes diferentes, guarda os dois nomes na mesma entidade.
- Não sabe coisas do mundo («qual é a capital de...»): isso fica para o conhecimento do Lume.

## Gerador de frases (realizador)
Em vez de preencher uma frase fixa, a resposta é calculada: a camada decide **o que dizer** (reconhecer o facto, perguntar o que falta) e o realizador escreve **como se diz**.
- «Tenho duas amigas» → «Tens duas amigas. Como se chamam?» (com um só, «Como se chama?»). O verbo concorda com o sujeito, sem uma frase guardada para cada caso.
- «Os meus irmãos chamam-se Paulo e Ana» → «Os teus irmãos chamam-se Paulo e Ana.»
- «Quantas amigas eu tenho?» → «Ainda não me disseste quantas amigas tens.» (género certo).
- Já escritas pelo realizador: posse, quantidade, nome, estado e o nome pedido a seguir a «Como se chama?». O resto continua nas frases de `dados.js` até ganhar regras.
- Interruptor: `LumeLinguaGerar.ativo=false` volta às frases antigas.
- **Atos de fala** (`D.atos` em `dados.js`): depois de reconhecer o facto, o Lume escolhe o que dizer a seguir (perguntar o nome, «Como é…?», convidar a falar mais, «Gostas dele?»). Cada ato é um nó de frase, e o realizador concorda-o com o **foco** (a pessoa ou coisa de que se fala): «Como é o teu irmão?» / «Como **são** os teus irmãos?», «Queres falar mais **dele**/**dela**/**deles**/**delas**?» (contração de + pronome).
- **Memória do que já disse** (`E.dito`, só na sessão): não repete a abertura («Então», «Ora,») nem o seguimento das últimas 2 respostas. Numa conversa nova começa sempre pela primeira alternativa.
- **Fio da conversa:** quando o Lume pergunta algo, fica à espera de um tipo de resposta (`espera`: nome, descrição, sim/não, duração) e entende a mensagem seguinte *à luz da pergunta*. «Como é o teu carro?» → «é vermelho» → «Fico a saber que o teu carro é vermelho.» (guarda o facto). «Gostas dela?» → «gosto muito» / «não gosto». «Queres falar mais dele?» → «sim» → «Diz lá, estou a ouvir.» «Há quanto tempo se conhecem?» → «há 5 anos» / «desde pequenos». A espera só vale para a mensagem imediatamente a seguir; se a resposta não se percebe («não sei») ou é outra frase («Tenho uma casa»), segue pelo caminho normal.
- Para ensinar um ato novo: acrescenta uma alternativa em `D.atos.seguir.<situação>` (ou uma frase em `D.seg`); não é preciso mexer no código.
- Fica por fazer: mais situações com atos (local, gosto, perda, trabalho), respostas mais ricas («é mais velho que eu» a «Como é?»), e perguntar quando a resposta é ambígua.
