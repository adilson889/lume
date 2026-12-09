# Aviso de visitas no Discord

Dois avisos, no teu canal do Discord:
- **mobile.html** (a app e o Lume no telemovel): basta entrar, uma vez por sessao. Ex.: `Nova visita · AO · app Android · /mobile.html · 390px · pt-PT`
- **index.html** (o site): nao avisa ao entrar; avisa quando alguem clica em **Baixar** na janela "Lume para Android". Ex.: `Clicou em Baixar app · AO · navegador · /index.html · 1280px · pt-PT`

## Como funciona
1. `LUME/visita.js` faz um pedido a `/api/visita` quando alguem entra no `mobile.html` (uma vez por sessao) ou clica em Baixar no `index.html`. So no site oficial (`chat-lume.vercel.app`).
2. `api/visita.js` (funcao da Vercel) valida o pedido e envia a linha para o Discord. O endereco do webhook fica so no servidor.
3. Nao e guardado nada: nem IP, nem nomes, nem mensagens. O pais vem da Vercel. A cidade so aparece se puseres `VISITA_CIDADE=1`.

## Preparar (uma vez)
1. No Discord: o teu canal > Editar canal > Integracoes > Webhooks > Novo webhook > Copiar URL.
2. Na Vercel: o projeto > Settings > Environment Variables > nome `DISCORD_WEBHOOK_URL`, valor o URL copiado (Production) > guardar.
3. Faz um novo deploy (Deployments > ... > Redeploy). Sem isto a variavel nao e lida.
4. Abre o site num telemovel: deves ver a linha no Discord.

Nao partilhes o URL do webhook (nem no chat, nem no GitHub). Se vazar, apaga o webhook no Discord e cria outro.

## Nao te avisar das tuas visitas
No navegador do teu telemovel, na consola, ou numa pagina de teste: `localStorage.setItem("lume_dono","1")`.

## Limites
- So conta quem abre o site oficial. O GitHub Pages de teste, o localhost e as previews da Vercel nao contam.
- Quem usar o `curl` pode tentar enviar avisos falsos. Ha limites (20 s por pessoa e por tipo de aviso, 40 por minuto) para nao inundar o canal. Se abusarem, apaga o webhook e cria outro.
- Se for muito movimento, o Discord limita os webhooks (cerca de 5 pedidos a cada 2 s).

## Privacidade
Convem dizer aos utilizadores, numa linha: "Contamos visitas de forma anonima (pais e tipo de aparelho), sem nomes nem conversas."
Em Angola ha lei de protecao de dados (acho que e a Lei 22/11, confirma). Evita guardar dados pessoais sem necessidade.

## Teste
`node LUME/tests/visita.test.js`
