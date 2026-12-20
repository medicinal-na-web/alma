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
- **Sem `client_secret` o SSO responde `invalid_client`** (visto de 10/12 a 14/12, quando a credencial estava sem esse campo). Em 14/12 a credencial foi refeita com os seis campos acima e o login voltou.
- No nó HTTP do n8n, o Custom Auth só entra no corpo com `contentType: json` + cabeçalho `Content-Type: application/x-www-form-urlencoded`. Com `contentType: form-urlencoded` os campos da credencial não são enviados (erro `invalid_request`).
- O token vale 7 dias (`expires_in` 604800) e traz as audiências `fate_formulacerta` e `fate_mobypharma`. É o escopo que faltava ao token de `get_api_token('pharmaphusion')` (só `fate_mensageria_externa`); não é preciso pedir nada à Fagron.
- O token não pode ficar no histórico de execuções: fluxos que fazem login devem ter `saveDataSuccessExecution`, `saveDataErrorExecution` e `saveManualExecutions` desligados, ou não passar o token adiante em itens salvos.

## Chamadas à API

Todas com `Authorization: Bearer <token>` e cabeçalho **`tenant: 82b13fb5-e712-4279-bd9b-6a631ded4a9a`** (o mesmo `Tenant` do evento Moby). Filial do atendimento WhatsApp: **8527** (o `Filial` do evento Moby).

| Chamada | Para quê | Situação |
|---|---|---|
| `GET /permissoes/api/usuario/operadoresAtivosParaAtendimento?filialId=8527&tenantId=<tenant>` | **todos os vendedores** que aparecem na janela "Transferir", online ou não: `{resultado: [{id, nome, filialId}]}` | testado: 44 operadores |
| `GET /global/api/usuarioStatus/ListaUsuariosOnline` | só quem está online agora | testado: vazio fora do horário (a tela também recebe vazio) |
| `POST /atendimentos/api/atendimentoSearch/listar` | achar o atendimento (`atendimentoId`, ObjectId) | testado: 359 abertos em 01/12, ver abaixo |
| `PUT /atendimentos/api/atendimento/transfereAtendimento/{atendimentoId}` com `{atendenteId, atendenteNome, tenantId}` | transferir | **testado em produção em 01/12** (ver abaixo); uso automático só com o "pode transferir" do Ricardo |

### `atendimentoSearch/listar`

Corpo (JSON), como a tela manda:

```json
{ "atendenteIds": [], "campoOrdenacao": "dataAtualizacao", "canalIds": [8, 10, 6],
  "dataInicial": "<ISO UTC>", "dataFinal": "<ISO UTC>", "filialOrigemIds": [8527],
  "naoLidos": false, "numeroAtendimento": "", "ordenacaoAscendente": false,
  "statusIds": ["68916486e125ccdbeb12f06b", "68916486e125ccdbeb12f06c", "68916486e125ccdbeb12f06d", "…"],
  "tamanhoPagina": 50, "tenantId": "82b13fb5-e712-4279-bd9b-6a631ded4a9a",
  "tipoFiltroPeriodo": 1, "tipoStatusEnumIds": [4, 5, 10, 2, 11, 8, 1, 6] }
```

- Com `statusIds: []` volta vazio; os três ids acima bastaram (a tela manda mais, cortados na captura). A resposta traz `cursor` para a próxima página.
- Cada atendimento traz: `id` (o `atendimentoId` da transferência), `atendenteId`, `atendenteNome` (vendedor atual), `telefoneCliente`, `dddCliente`, `ddiCliente`, `nomeCliente`, `clienteId`, `numero`, `numeroAtendimento`, `status`, `statusAtendimentoId`, `dataCriacao`, `dataAtualizacao`, `canalEntradaId`, `filialId`, `recebedorId`, `mensagensNaoRespondidas`, `quantidadeTotalPedidos`, `valorTotalPedidos`, `tags`.
- Ligação com a conversa da triagem: DDD + telefone do cliente. O campo `numeroAtendimento` pode ser o número do pedido que o Ricardo quer usar para agrupar o painel (comparar com `FC0M000.NRPEDIDO`).
- O resumo dos testes guarda só nomes de campos e contagens; nada de cliente.

O `id` de `operadoresAtivosParaAtendimento` é o `atendenteId` da transferência (a confirmar no primeiro teste em homologação). Os nomes vêm como na tela ("Nicole Betiati", "Luana Macelino"); a ligação com o nome das planilhas e do ERP usa a mesma comparação do painel (`mesmoVend`).

## Teste de transferência em produção (01/12/2026)

Fluxo `ALMA - Teste de transferencia de UM atendimento (nao envia nada)` (`GGYIxMjagNXYSjhw`, gatilho manual, `executar=false` por padrão, sem histórico de execução). Autorizado pelo Ricardo, num atendimento dele mesmo (WhatsApp pessoal, final 4544):

| Passo | Resultado |
|---|---|
| Achar o atendimento pelo final do telefone | 1 atendimento, aberto em 19/09 e reaproveitado na mensagem nova; `numeroAtendimento` 003110671318 |
| Ricardo Alberton → Administrador | `PUT transfereAtendimento` 200, `{resultado: true, sucesso: true}`; a busca seguinte mostrou Administrador |
| Administrador → Giliarde Carvalho (pedido do Ricardo) | 200, confirmado pela busca |
| Atendimento **novo** nº 10706542 ("Teste", situação "Novo", sem responsável) → Giliarde Carvalho | achado pelo filtro `numeroAtendimento: "10706542"`; 200, confirmado pela busca |

Aprendizados:

- O `id` de `operadoresAtivosParaAtendimento` é o `atendenteId` da transferência (confirmado).
- O cliente pode ter **mais de um atendimento aberto**: o antigo (nº 10671318, de 19/09, ainda aberto) e o novo aberto pela mensagem (nº 10706542). A primeira busca por telefone pegou o antigo porque o código da situação "Novo" não estava na lista. Na rotina, escolher o atendimento pela situação "Novo" ou pelo mais recente, nunca só pelo telefone.
- `numeroAtendimento` = filial (0031) + número no formato do pedido do ERP (`NRPEDIDO`, ex.: 10671318). Serve para agrupar o painel por atendimento.
- Códigos de situação vistos (`status:final do statusAtendimentoId`): **`1:069` = Novo (sem responsável)**, `4:06b`, `3:070`, `6:06e`, `11:072`, `7:06f`. Mandar os ids `68916486e125ccdbeb12f060` a `…07f` cobre todos; ids que não existem são ignorados. Com `statusIds: []` a busca pode travar.
- O filtro `numeroAtendimento` aceita o número da tela sem o `0031-`.
- Na tela, a mudança pode só aparecer depois de recarregar (F5).
- A credencial ainda era a do Ricardo: as transferências do teste aparecem como feitas por ele.
- **A transferência não manda mensagem ao cliente** (conferido pelo Ricardo no WhatsApp dele, 01/12). Na tela, o atendimento apareceu com o Giliarde depois de recarregar.

## Enviar mensagem pelo atendimento (capturado da tela em 02/12/2026)

`POST /atendimentos/api/mensagem`, mesmo login e cabeçalho `tenant`. Corpo que a tela envia (valores de exemplo fictícios):

```json
{
  "Remetente": { "id": "<id do número da farmácia>", "identificador": "5544XXXXXXXX", "provedorDescricao": "dialog360" },
  "assunto": "",
  "atendenteId": "<id de quem envia>", "atendenteNome": "<nome de quem envia>",
  "atendimentoId": "<id do atendimento>",
  "clienteId": 0, "clienteNome": "<nome>", "dddCliente": "44", "ddiCliente": "55",
  "telefoneCliente": "9XXXXXXXX", "telefoneId": 0,
  "filialId": 8527, "origem": 2, "statusAtendimentoSugeridoId": null,
  "tenantId": "82b13fb5-e712-4279-bd9b-6a631ded4a9a",
  "texto": "<mensagem>", "tipoMensagem": 0
}
```

- Quase tudo vem do próprio atendimento devolvido pelo `atendimentoSearch/listar` (`id`, `clienteId`, `nomeCliente`, `dddCliente`, `ddiCliente`, `telefoneCliente`, `telefoneId`, `filialId`).
- `Remetente` é o número da farmácia por onde o cliente escreveu (`identificador`) e o id interno dele. A conferir: se `Remetente.id` é o `recebedorId` do atendimento.
- `atendenteId`/`atendenteNome` marcam no histórico quem enviou. Decisão pendente do Ricardo: robô ou o vendedor.
- Enviar por aqui deixa a mensagem no histórico do atendimento, visível para o vendedor. A API da Mensageria Moby não faz isso.
- **Envio a cliente só com autorização do Ricardo** (regra 1 do `CLAUDE.md`).

## Mudar o status do atendimento (capturado da tela em 02/12/2026)

`PUT /atendimentos/api/atendimento/atualizarStatus/{atendimentoId}`, mesmo login e cabeçalho `tenant`. Corpo:

```json
{ "status": 11, "statusAtendimentoId": "68916486e125ccdbeb12f072", "manterAtendente": true,
  "tenantId": "82b13fb5-e712-4279-bd9b-6a631ded4a9a", "usuarioId": "<id de quem muda>", "usuarioNome": "<nome de quem muda>" }
```

- O status vai como par número + id (o mesmo par que a busca devolve em `status` e `statusAtendimentoId`).
- `manterAtendente: true` muda o status sem tirar o atendimento do vendedor.
- Pares encontrados em 1.000 atendimentos (02/12): `1` = `…f069` (Novo, 31), `2` = `…f06a` (**Em Atendimento**, confirmado na tela pelo Ricardo, 221), `3` = `…f070` (494), `4` = `…f06b` (191), `6` = `…f06e` (19), `7` = `…f06f` (1), `11` = `…f072` (Em revisão atendimento, confirmado pelo Ricardo, 43).
- **Status `8` = `6b11641e382ec691732a7258` (Triagem)**, criado pela farmácia em 03/12 para as conversas que passam pela triagem da Mônica. O código está fora da faixa `…f060`–`…f07f`: as buscas precisam incluí-lo explicitamente, senão esses atendimentos não aparecem. Incluído nos fluxos de execução e de número do atendimento em 03/12. Nomes de 3, 4, 6 e 7: a confirmar com a lista da tela.
- **Status `8` = `6b116b27382ec691732a7a56` (Canal Aberto)**, usado pela Mônica quando não há vendedor.
- **Status `8` = `6ae1dfef0239f911f12f5e8e` (Pagamento 1)**, capturado da tela em 14/12 (`manterAtendente: true`). Na tela aparece como etiqueta verde no cartão, mas é um status. Será usado na regra do link de pagamento (Mônica confirma os últimos dígitos do CPF e muda para Pagamento 1).
- Ainda não usado em fluxo; mudança de status em produção só com decisão do Ricardo sobre qual status e quando.

## Próximos passos

1. Trocar a credencial pelo usuário do robô.
2. Paginar o `listar` (cursor) ou filtrar por `numeroAtendimento` para achar o atendimento de cada conversa.
3. Fluxo em sombra: para cada conversa classificada pela triagem, registrar atendimento, vendedor de destino e `atendenteId`, sem transferir.
4. Transferência real só com autorização, começando pelo piloto da Nicole.
