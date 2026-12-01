# Camada de língua do Lume (v0.1, ainda não ligada ao Lume)

Parte a frase em português (quem faz o quê, a quem pertence, quanto), guarda **factos** e responde a partir deles.
JS puro, sem rede, sem `localStorage`: quem a usa guarda o estado. Serve os três níveis (Flash, Lume, X), porque é pequena e funciona offline.

## Ficheiros
- `dados.js`: só dados (verbos, pronomes, possessivos, quantificadores, substantivos, estados, respostas). Para ensinar uma palavra nova, acrescenta uma linha aqui.
- `lingua.js`: o código (`window.LumeLingua`, e `module.exports` no Node).
- `../tests/lingua.js` + `../tests/lingua_casos.txt`: casos de teste. `node LUME/tests/lingua.js` (`-v` mostra as respostas).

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

## Como encaixar (por fazer, ver `MEMORIA.md`)
1. Chamar `LumeLingua.processar` **depois** das capacidades do despachante e do `pend` (respostas curtas a perguntas pendentes) e **antes** do motor BotQL.
2. Guardar o estado numa chave própria (`lume_factos_v1`). Factos com `sensivel:true` (ex.: saúde de alguém) não se guardam sem permissão da pessoa.
3. `memorizar()` continua a escrever `lume_memoria_v1` e `lume_nome` (compatibilidade com os cumprimentos).
4. `LumeLingua.resumo(estado)` dá as frases para «o que sabes de mim»; esquecer = remover factos/entidades do estado.

## O que percebe hoje
Posse (ter), identidade (ser), estado (estar/ficar, «com fome»), local (morar), gosto, desejo, necessidade, nome (chamar-se), perda/ganho, trabalho, idade, pertença («é do João»), comparação («mais velho que eu»), pessoa e número, negação, quantidade (muitos, dois, 0), «ele/ela» pela última pessoa mencionada, e perguntas sobre o que a pessoa já disse («Quantos amigos eu tenho?», «Como se chama o meu irmão?»).

## Limites conhecidos
- Só conhece os verbos e substantivos que estão em `dados.js` (≈150 verbos, ≈70 substantivos). Verbos desconhecidos → `delegar`.
- Não resolve frases longas com várias ideias nem ironia. Tempos: presente, pretérito perfeito e imperfeito (sem futuro simples nem condicional).
- Uma só entidade por tipo e dono (ex.: «o meu irmão»); se houver dois irmãos com nomes diferentes, guarda os dois nomes na mesma entidade.
- Não sabe coisas do mundo («qual é a capital de...»): isso fica para o conhecimento do Lume.
