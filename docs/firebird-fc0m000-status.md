# Status do atendimento no Firebird (FC0M000)

Verificação de 15/12/2026, ~22:57, horário calmo. Fluxo `ALMA - Explorador Firebird FC0M000 (somente leitura, manual)` (`kmi9xF3kCvJaz5vU`): leitura da estrutura, dos índices, dos 4 últimos atendimentos do número de teste do Ricardo e da distribuição de status dos últimos 3.000 atendimentos. Cada consulta levou menos de 1 s.

## O que a FC0M000 traz

- **Uma linha por atendimento** (ciclo de conversa). `NRPEDIDO` é o número do atendimento da tela (10713289, 10706542) e `CDFILPEDIDO` = 31 é o prefixo "0031" que a API devolve em `numeroAtendimento`.
- **`IDSTATUSPEDIDO`** é o status do atendimento e acompanha a nuvem:

| IDSTATUSPEDIDO | Nome (FC0M400) | Nos últimos 3.000 |
|---|---|---|
| 1 | Novo | 47, todos criados ontem ou hoje (a API devolveu 46 no mesmo horário) |
| 2 | Em Atendimento | 291 |
| 4 | Finalizado | 1.701 |
| 20 | VENDAS APROVADAS (nível 2, etiqueta) | presente |
| 21 | SEDEX - ENTREGA (nível 2, etiqueta) | presente |
| 37 | PESQUISA (nível 2, etiqueta) | presente |
| 55 | Aguardando Confirmação | presente |
| 56 | Pago | presente |
| 57 | Em Revisão Atendimento | presente |
| 58 | Encerrado | presente |
| 62 | Em negociação | presente |
| 63 | Kit colonoscopia | presente |
| 64 | Pagamento 1 | 154 (inclui o 10713289 do Ricardo, posto em Pagamento 1 pela Mônica em 14/12) |
| 68 | Canal Aberto | presente |

Contagens individuais de 20 a 68 (exceto 64) ficaram entre 1 e 253; não foram separadas por status.

### Cadastro de status: `FC0M400`

Colunas `ID`, `DESCRICAO`, `NIVEL`, `COR`, `CORFONTE`, `IDSTATUS`, `TEMPOMAXIMO`, `DTMODIFICACAO`. Consulta de 15/12/2026 (`SELECT ... FROM FC0M400`, 49 linhas, 0,3 s). `NIVEL` 1 = status; `NIVEL` 2 = etiqueta/subnível (auxiliares por atendente, escalas `E_SEG_MANHA`…, campanhas).

Status de nível 1 relevantes para a Mônica:

| ID | Nome | Par da API (status / statusAtendimentoId) |
|---|---|---|
| -2 | Abandono BOT | — |
| -1 | Atendimento BOT | — |
| 0 | Spam | — |
| 1 | Novo | 1 / `68916486e125ccdbeb12f069` |
| 2 | Em Atendimento | 2 / `68916486e125ccdbeb12f06a` |
| 3 | Liberado para Produção | — |
| 4 | Finalizado | — |
| 5 | Cancelado | — |
| 23 | AGUARDANDO INTERAÇÃO HUMANA | — |
| 55 | Aguardando Confirmação | — |
| 56 | Pago | — |
| 57 | Em Revisão Atendimento | — |
| 58 | Encerrado | — |
| 62 | Em negociação | — |
| 63 | Kit colonoscopia | — |
| 64 | Pagamento 1 | 8 / `6ae1dfef0239f911f12f5e8e` |
| 65 | Pagamento 2 | — |
| 66 | Pagamento 3 | — |
| 67 | Triagem | 8 / `6b11641e382ec691732a7258` |
| 68 | Canal Aberto | 8 / `6b116b27382ec691732a7a56` |

Observações:
- Na API, os status personalizados usam `status: 8` e se distinguem pelo `statusAtendimentoId`; no ERP cada um tem um `ID` próprio. Para consultar o ERP, usar o `ID` da tabela acima.
- **Triagem (67) não apareceu nos últimos 3.000**: a Mônica em produção ainda não deixou nenhum atendimento parado em Triagem (ela passa para Em Atendimento ou Canal Aberto em seguida).
- Os textos com acento vêm do Firebird em outra codificação (WIN1252); foram corrigidos à mão acima.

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
