# Aviso de visitas no Discord

Tres avisos, no teu canal do Discord:
- **Entrar** (tanto no link normal, `index.html`, como na app, `mobile.html`): basta entrar, uma vez por sessao. Ex.: `Nova visita · AO · app Android · /mobile.html · 390px · pt-PT` ou `Nova visita · AO · navegador · / · 1280px · pt-PT`
- **Enviar mensagem** (site e app): quando alguem toca no botao de enviar do chat, no maximo um aviso a cada 20 segundos por pessoa. Ex.: `Enviou mensagem · AO · app Android · /mobile.html · 390px · pt-PT`. O texto da mensagem nunca sai do telemovel.
- **Baixar** (so no site): avisa quando alguem clica em **Baixar** na janela "Lume para Android". Ex.: `Clicou em Baixar app · AO · navegador · /index.html · 1280px · pt-PT`

## Como funciona
1. `LUME/visita.js` faz um pedido a `/api/visita` quando alguem entra no site ou na app (uma vez por sessao) ou clica em Baixar no `index.html`. So no site oficial (`chat-lume.vercel.app`).
2. `api/visita.js` (funcao da Vercel) valida o pedido e envia a linha para o Discord. O endereco do webhook fica so no servidor.
3. Nao e guardado nada: nem IP, nem nomes, nem mensagens. O pais vem da Vercel. A cidade so aparece se puseres `VISITA_CIDADE=1`.

## Preparar (uma vez)
1. No Discord: o teu canal > Editar canal > Integracoes > Webhooks > Novo webhook > Copiar URL.
2. Na Vercel: o projeto > Settings > Environment Variables > nome `DISCORD_WEBHOOK_URL`, valor o URL copiado (Production) > guardar.
3. Faz um novo deploy (Deployments > ... > Redeploy). Sem isto a variavel nao e lida.
4. Abre o site num telemovel: deves ver a linha no Discord.

Nao partilhes o URL do webhook (nem no chat, nem no GitHub). Se vazar, apaga o webhook no Discord e cria outro.

## Se nao aparece nada no Discord
1. Abre `https://chat-lume.vercel.app/api/visita` no navegador. Se aparecer `{"funcao":"ok","webhook":"configurado"}`, a funcao esta no ar e o webhook chegou. Se aparecer "em falta", a variavel nao chegou a este deploy: confirma o nome exato `DISCORD_WEBHOOK_URL`, que esta marcada para **Production**, e faz **Redeploy**.
2. Abre `https://chat-lume.vercel.app/api/visita?testar=1`: manda uma mensagem de teste ao Discord e diz o que o Discord respondeu (204 = enviado; 404 = o webhook foi apagado ou o URL esta errado; 401 = URL incompleto).
3. Se o teste chega mas as visitas nao: o aviso de entrada so sai uma vez por sessao (fecha o separador e abre de novo, ou usa um separador anonimo). Abre o site duas vezes se o service worker ainda tiver a versao antiga.

## As tuas visitas
Avisa sempre, inclusive quando es tu a entrar (so nao avisa em localhost, previews e automatismos). Nao ha marca de dono.

## Limites
- So conta quem abre o site oficial. O GitHub Pages de teste, o localhost e as previews da Vercel nao contam.
- Quem usar o `curl` pode tentar enviar avisos falsos. Ha limites (20 s por pessoa e por tipo de aviso, 40 por minuto) para nao inundar o canal. Se abusarem, apaga o webhook e cria outro.
- Se for muito movimento, o Discord limita os webhooks (cerca de 5 pedidos a cada 2 s).

## Privacidade
Convem dizer aos utilizadores, numa linha: "Contamos visitas de forma anonima (pais e tipo de aparelho), sem nomes nem conversas."
Em Angola ha lei de protecao de dados (acho que e a Lei 22/11, confirma). Evita guardar dados pessoais sem necessidade.

## Teste
`node LUME/tests/visita.test.js`

## Se os avisos nao chegam
1. Abre `https://chat-lume.vercel.app/LUME/visita.js` e procura `lumeAvisarMensagem`. Se nao aparecer, o telemovel ainda tem a versao antiga (fecha o app/separador e abre duas vezes, ou usa um separador anonimo).
2. Entra no site, manda uma mensagem, e logo a seguir abre `https://chat-lume.vercel.app/api/visita?ver=1`. O campo `estado` mostra quantos pedidos chegaram (`recebidos`), quantos foram para o Discord (`enviados`) e porque outros foram recusados (`ignorados`: `origem`, `robo`, `limite`, `webhook`, `discord_...`). Se `recebidos` for 0, o pedido nem chega ao servidor.
