# API do Fórmula Certa em produção — login do robô e leitura

Levantado em 01/12/2026 com o Ricardo, pelo DevTools do navegador e por testes no n8n (fluxo `ALMA - Teste de leitura da API do Formula Certa (nao transfere nada)`, `ByhidIfWFCTgVJFy`, gatilho manual, sem histórico de execução; o resumo de cada teste vai para a data table `ALMA teste API Formula Certa`). Complementa [`projeto-almamelissa/api-formula-certa-moby.md`](projeto-almamelissa/api-formula-certa-moby.md), que foi feito em homologação.

Objetivo: a Mônica transferir a conversa para o vendedor certo pela mesma API que a tela usa (botão "Transferir"), sem robô de navegador.

## Endereços

| Uso | Homologação | Produção |
|---|---|---|
| Login (SSO) | `https://sso-stg.pharmaphusion.com.br/connect/token` | `https://sso-prod.pharmaphusion.com.br/connect/token` |
| API | `https://api-stg.pharmaphusion.com.br` | `https://api-prod-01.pharmaphusion.com.br` |
| Tela | `cdne-phusionui-stg.formulacerta.app.br` | `www.formulacerta.app.br` |

## Login (o mesmo da tela)

`POST /connect/token`, corpo `application/x-www-form-urlencoded`:

| Campo | Valor |
|---|---|
| `grant_type` | `password` |
| `client_id` | `phusion_spa` |
| `client_secret` | segredo do cliente da tela (só na credencial do n8n) |
| `scope` | `fate_formulacerta offline_access` |
| `username`, `password` | usuário do robô (só na credencial do n8n) |
| `gmt` | `180` |
| `id_acesso_unico` | GUID enviado pela tela; o login funciona sem ele |

- Credencial no n8n: **`Fórmula Certa - Robô Mônica`** (tipo Custom Auth, campo `body`). **Em 01/12 ela ainda estava com o usuário do Ricardo**; trocar pelo usuário próprio do robô antes de qualquer transferência.
- No nó HTTP do n8n, o Custom Auth só entra no corpo com `contentType: json` + cabeçalho `Content-Type: application/x-www-form-urlencoded`. Com `contentType: form-urlencoded` os campos da credencial não são enviados (erro `invalid_request`).
- O token vale 7 dias (`expires_in` 604800) e traz as audiências `fate_formulacerta` e `fate_mobypharma`. É o escopo que faltava ao token de `get_api_token('pharmaphusion')` (só `fate_mensageria_externa`); não é preciso pedir nada à Fagron.
- O token não pode ficar no histórico de execuções: fluxos que fazem login devem ter `saveDataSuccessExecution`, `saveDataErrorExecution` e `saveManualExecutions` desligados, ou não passar o token adiante em itens salvos.

## Chamadas à API

Todas com `Authorization: Bearer <token>` e cabeçalho **`tenant: 82b13fb5-e712-4279-bd9b-6a631ded4a9a`** (o mesmo `Tenant` do evento Moby). Filial do atendimento WhatsApp: **8527** (o `Filial` do evento Moby).

| Chamada | Para quê | Situação |
|---|---|---|
| `GET /permissoes/api/usuario/operadoresAtivosParaAtendimento?filialId=8527&tenantId=<tenant>` | **todos os vendedores** que aparecem na janela "Transferir", online ou não: `{resultado: [{id, nome, filialId}]}` | testado: 44 operadores |
| `GET /global/api/usuarioStatus/ListaUsuariosOnline` | só quem está online agora | testado: vazio fora do horário (a tela também recebe vazio) |
| `POST /atendimentos/api/atendimentoSearch/listar` | achar o atendimento (`atendimentoId`, ObjectId) | falta capturar o corpo da tela |
| `PUT /atendimentos/api/atendimento/transfereAtendimento/{atendimentoId}` com `{atendenteId, atendenteNome, tenantId}` | transferir | testado só em homologação (21/09); **não ligar em produção sem o "pode transferir" do Ricardo** |

O `id` de `operadoresAtivosParaAtendimento` é o `atendenteId` da transferência (a confirmar no primeiro teste em homologação). Os nomes vêm como na tela ("Nicole Betiati", "Luana Macelino"); a ligação com o nome das planilhas e do ERP usa a mesma comparação do painel (`mesmoVend`).

## Próximos passos

1. Trocar a credencial pelo usuário do robô.
2. Capturar o corpo do `atendimentoSearch/listar` e achar o atendimento pelo telefone.
3. Fluxo em sombra: para cada conversa classificada pela triagem, registrar atendimento, vendedor de destino e `atendenteId`, sem transferir.
4. Transferência real só com autorização, começando pelo piloto da Nicole.
