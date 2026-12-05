# Memória do Lume

Este documento descreve como o Lume lembra e esquece, o que já está feito e o que falta. A memória do Lume vive em JavaScript (`LUME/dialogo.js`) e é independente do `Context()` do BotQL. Se um dia o BotQL oferecer uma solução nativa, esta implementação pode ser substituída por ela.

## Princípios

- Só se guarda o que o utilizador diz. Nada é inferido.
- A memória é por dispositivo e navegador (`localStorage` e `sessionStorage`). Sem login, não há forma de a ligar a uma pessoa em vez de a um dispositivo.
- A memória de conversa é curta e acaba com a sessão. A persistente guarda poucos factos, e o utilizador pode vê-los, esquecê-los ou limpá-los.
- Cada tipo de memória tem o seu próprio armazenamento, para não se misturarem.

## Estado atual

### Memória de conversa (sessão)

Guardada em `sessionStorage`, chave `lume_dialogo_v1`, no objeto `S` de `dialogo.js`.

| Campo | Para que serve |
|---|---|
| `n` | contador de turnos |
| `pend` | pergunta que o Lume fez e ainda espera resposta (nome, estado, ajuda, confirmar, números, livre) |
| `ultimoPedido` | último pedido que corresponde a uma capacidade do despachante |
| `ultimaPergunta` | última pergunta feita pelo Lume |
| `ultimaResposta` | última resposta do Lume, sem HTML, até 1500 caracteres |
| `humor` | média móvel do sentimento das mensagens |
| `ultimoEstado` | último estado emocional dito pelo utilizador |
| `hist` | histórico curto: até 6 turnos, cada um com `n`, `p` (pedido, 200 caracteres) e `r` (resposta, 300 caracteres) |

### Continuidade

Feita em `reescrever()`:

- «de novo», «outra vez» e «repete» repetem o último pedido.
- «mais curto», «mais simples», «mais longo» e «mais detalhado» juntam-se ao último pedido.
- Respostas curtas completam a pergunta pendente durante 3 turnos. Exemplo: «uma casa com árvore» passa a «desenha uma casa com árvore».
- «repete» repete a última resposta (`conversar()`).
- «e em Python?», «e no Java?», «e com X?» (frase que começa por «e» e uma preposição) juntam-se à pergunta ou pedido do turno anterior, se tiver pelo menos 3 palavras. Seguimentos encadeados usam sempre a pergunta original (`S.seg`).

### Memória persistente

Guardada em `localStorage`, chave `lume_memoria_v1`. As regras estão em `LUME/bot/memoria.txt`, uma por linha, no formato `chave | rótulo | padrão`. O grupo 1 do padrão é o valor guardado e a mesma chave substitui o valor antigo.

Chaves atuais: `nome`, `local`, `gosto`, `nota`. O nome é copiado também para `lume_nome`, usado nos cumprimentos.

Operações disponíveis em `window.LumeDialogo`: `memorizar`, `recuperar` («o que sabes de mim»), `memoriaTexto`, `lista`, `esquecer`, `limpar`, `historico`.

### Ligação

`despachante.js` chama `recuperar`, `memorizar`, `ver`, `resolver` e `conversar`. `index.html` e `mobile.html` chamam `reescrever` antes de despachar e `registar` em cada resposta.

## Lacunas

- Não há tema guardado por capacidade nem por assunto do conhecimento. Só funcionam seguimentos do tipo «e em Python?».
- «Mais curto» junta-se ao pedido anterior, mas não encurta a resposta anterior.
- A expressão de «mais curto» é fixa e só funciona se o pedido anterior for de uma capacidade do despachante.
- A memória persistente não expira. O campo `t` (data) é guardado mas não é usado.
- As regras de `memoria.txt` só apanham a frase inteira (`^...$`). «Moro em Luanda e gosto de futebol» não guarda nada.
- Não há aprendizagem de preferências durante a conversa.

## Plano

1. Histórico curto de turnos. Feito: campo `hist` e função `historico()`. Ainda não é usado por nenhuma regra.
2. Perguntas de seguimento. Feito para «e em/no/na/com/para X». Falta guardar o tema do último turno (capacidade ou tema do conhecimento) para outros seguimentos.
3. «Mais curto» e «mais longo» a atuarem sobre a última resposta, usando `hist`.
4. Expiração na memória persistente, por chave (por exemplo, `nota` expira e `nome` não). Exige uma coluna nova em `memoria.txt` e ajuste do leitor em `regrasMemoria()`.
5. Regras de `memoria.txt` que apanhem factos dentro de frases mais longas. Feito em parte pela camada de língua (ver «Factos» no fim): ela separa as cláusulas e guarda cada facto.
6. Preferências aprendidas na conversa, só depois de os passos anteriores estarem estáveis.

Cada passo vira casos novos em `LUME/treino/casos.txt`.

## Factos (camada de língua)

`LUME/lingua/` analisa a frase (verbo, quem faz, a quem pertence, quanto) e guarda **factos** em `lume_factos_v1` (localStorage). Vale o mesmo princípio da memória: só se guarda o que a pessoa diz, e nada é inferido.

- **Onde corre:** em `despachante.js`, só quando nenhuma capacidade correspondeu. Antes do eco do `conversar` apenas para posse, nome, pertença, relação e comparação (o eco não sabe isto). Depois do eco para terceiros («a minha irmã está triste»), perdas, ganhos e trabalho. Pedidos, contas, conhecimento e frases dirigidas ao Lume passam sempre ao resto do Lume.
- **Estado:** entidades (pessoas e coisas de que a pessoa falou, com dono) e factos (`tem`, `chama_se`, `pertence_a`...). «Ele» e «ela» resolvem-se pela última pessoa mencionada.
- **Perguntas sobre o que já foi dito:** «Quantos amigos eu tenho?» e «Como se chama o meu irmão?» respondem a partir dos factos. Se não sabe, diz que ainda não lhe disseram.
- **Privacidade:** o que é sensível (saúde de alguém) só existe com a página aberta e nunca vai para o `localStorage`.
- **Ver e esquecer:** `lista()` inclui os factos (`f:<id>`), por isso as Definições mostram-nos. `esquecer("f:<id>")` tira o facto e o nome que ele deu a uma pessoa. `limpar()` apaga tudo. «O que sabes de mim?» também os lista.
- **Perguntas do Lume:** quando a lib pergunta «Como se chama?», a resposta seguinte (só o nome) fica ligada a essa pessoa. A pergunta não cria `pend` (`semPend`), para o `resolver` não a usar a completar pedidos antigos.
- **Como escreve:** as respostas começam a ser calculadas por `LUME/lingua/gerar.js` (nós de frase → texto por regras, com verificador). Se o verificador recusar, usa a frase antiga de `dados.js`.
- **Fio da conversa:** o que o Lume pergunta pode ficar à espera de resposta (`E.espera`: nome, descrição, sim/não, duração), só para a mensagem seguinte e só na sessão. A resposta é guardada como facto («o meu carro é vermelho», «gosto da minha casa»).
- **O que já disse:** `E.dito` guarda as últimas respostas (abertura e seguimento) só durante a sessão, para não repetir. Não vai para o `localStorage`.
- **Limites:** só percebe o que está em `LUME/lingua/dados.js` (cerca de 150 verbos e 70 substantivos). Se não percebe a frase toda, não responde e deixa passar. Ver `LUME/lingua/README.md`.
