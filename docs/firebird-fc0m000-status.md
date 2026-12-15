# Status do atendimento no Firebird (FC0M000)

Verificação de 15/12/2026, ~22:57, horário calmo. Fluxo `ALMA - Explorador Firebird FC0M000 (somente leitura, manual)` (`kmi9xF3kCvJaz5vU`): leitura da estrutura, dos índices, dos 4 últimos atendimentos do número de teste do Ricardo e da distribuição de status dos últimos 3.000 atendimentos. Cada consulta levou menos de 1 s.

## O que a FC0M000 traz

- **Uma linha por atendimento** (ciclo de conversa). `NRPEDIDO` é o número do atendimento da tela (10713289, 10706542) e `CDFILPEDIDO` = 31 é o prefixo "0031" que a API devolve em `numeroAtendimento`.
- **`IDSTATUSPEDIDO`** é o status do atendimento e acompanha a nuvem:

| IDSTATUSPEDIDO | Nos últimos 3.000 | Leitura provável |
|---|---|---|
| 1 | 47, **todos criados ontem ou hoje** | **Novo** (a API devolveu 46 com status Novo em 1 dia, no mesmo horário) |
| 2 | 291 | Em Atendimento (o `listar` usa `status: 2` para Em Atendimento) |
| 4 | 1.701 | provavelmente Finalizado |
| 64 | 154 | **Pagamento 1** (atendimento 10713289 do Ricardo, posto em Pagamento 1 pela Mônica em 14/12) |
| 20, 21, 37, 55, 56, 57, 58, 62, 63, 68 | 1 a 253 | status personalizados (Triagem, Canal Aberto e outros); a confirmar |

  Deve existir uma tabela de nomes de status entre as `FC0M010`–`FC0M050`; não verificado.
- `IDSTATUSPEDIDOWEB` (1, 3, 6, 9) é outro campo, sem relação clara com a tela.
- Datas: `DTMODIFICACAO` (hora local) e `DTAULTATUALIZACAOWEB` (UTC) marcam o mesmo instante, a última alteração vinda da nuvem. O atendimento 10713289 tem última alteração às 20:42:43 de 14/12, cerca de 1 minuto depois da mudança para Pagamento 1 feita pela Mônica. Indica sincronização em segundos ou poucos minutos; atraso exato não medido.
- Telefone do cliente: `NRDDDFAXWEB` + `NRFAXWEB` (com ou sem o 9).

## Índices

`PK_FC0M000 (ID)`, `IX_FC0M000_NRDDDFAXWEB_NRFAXWEB (NRDDDFAXWEB, NRFAXWEB, IDSTATUSPEDIDO)`, `IX_TEMP_ATEND (IDCANALCRIACAOWEB, IDSTATUSPEDIDO)`, `IX_FC0M000_NRPEDIDO`, `IX_FC0M000_REGISTROPEDIDO`, `IX_FC0M000_DTCRIACAOWEB`, `IX_FC0M000_DTALT_HRALT`, `IX_FC0M000_IDPEDIDOWEB`, `IX_FC0M000_CDCLIWEB`, `IX_FC0M000_CDFILCX_NRCPMCX`.

- **Telefone + status** tem índice: "atendimento Novo deste telefone" é uma busca indexada.
- **Status sozinho** não é a primeira coluna de nenhum índice; para "todos os Novos" usar `ID > MAX(ID) - N` (chave primária) ou `DTCRIACAOWEB` (índice) mais o filtro de status.

## O que a FC0M000 não traz

- **O identificador da nuvem** (`atendimentoId`, 24 caracteres hexadecimais, ex.: `6b0f48bb…`). `REGISTROPEDIDO` é um GUID (36 caracteres), não esse id: a hipótese anterior não se confirmou.
- Recebedor e telefone da nuvem (`recebedorId`, `telefoneId`), necessários para enviar mensagem e mudar status.

## Consequência para a Mônica

O ERP sabe dizer **qual atendimento está Novo** e o **número** dele, mas não os ids que a API exige para agir. Mesmo lendo do Firebird, cada conversa ainda precisa de **1 chamada à API** pela busca leve por número do atendimento (0,4 s, ver `regras-de-carga.md`).

Comparação (por minuto com conversa nova):
- Hoje: 1 `listar` status Novo, 1 dia (0,6 s, 44 KB) para todas as conversas daquele minuto.
- Pelo ERP: 1 consulta no Firebird + 1 `listar` por número para cada conversa (0,4 s, 1,6 KB cada).

O ganho na API é pequeno e a carga passa a cair também no Firebird, que atende balcão e PCP. O ERP é útil como **conferência** (status e número do atendimento sem tocar a API) e para relatórios.
