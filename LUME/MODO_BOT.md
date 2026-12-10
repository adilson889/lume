# Modo bot: cada bot com a sua configuracao

Um bot aberto por `?id=` (ou `?bot=`) usa o mesmo motor do Lume, mas so o que o dono ligou.
A configuracao e um ficheiro `lume.config` ou `lume.config.txt` (JSON; o editor cria-o pelo painel "Inteligencia Lume") dentro dos ficheiros do proprio bot, por isso
nao e preciso mexer na API.

```
{
  "ordem": "bot-primeiro",
  "usar_lume": true,
  "fallback_se": ["nao sei", "nao percebi"],
  "cor": "#8B0000"
}
```

- `usar_lume` (por omissao `false`): se `false`, o bot responde so com as suas regras.
- `ordem`: `bot-primeiro` (por omissao) ou `lume-primeiro`.
- `fallback_se`: frases do bot (sem acentos, em minusculas) que contam como "nao sei"; nesse caso o Lume tenta.
  Sem esta lista, o Lume so entra quando o bot nao responde nada.
- `cor`: cor do tema do bot.

Com `usar_lume`, os ficheiros de dados do Lume (LUME/bot/) ficam por baixo dos do bot para o despachante;
os ficheiros do bot ganham sempre. O Lume normal (sem `?id=`) nao tem `lume.config` e fica igual.
Codigo: LUME/modobot.js. Teste manual: abrir `index.html?id=<bot>`.

Por fazer: ligar/desligar capacidades uma a uma (matematica, programacao, pesquisa...). O despachante
tem muitas capacidades fixas no codigo, por isso isso precisa de ser feito por partes.
