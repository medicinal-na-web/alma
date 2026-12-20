# Vínculo atendimento × atendente pelo ERP (CDFUNRE)

**Data:** 23/11/2026 · **Fonte:** Firebird de produção (leitura, via MCP e via n8n) e banco `whatsapp_chats`

## O caminho

O atendente de um atendimento sai do **orçamento**, não da tabela de atendimento:

```
FC0M000.ID                     atendimento (telefone do cliente em NRDDDFAXWEB + NRFAXWEB)
   = FC0M100.IDPEDIDO          item do atendimento, com CDFILO + NRORC + SERIEO
   → FC15100 (CDFIL, NRORC, SERIEO)   orçamento
   → FC15100.CDFUNRE           funcionário que fez o orçamento
   → FC08000.CDFUN / NOMEFUN   nome
```

Indicação do Ricardo: o campo é o `CDFUNRE`.

## O que NÃO serve (verificado)

| tabela.campo | por quê |
|---|---|
| `FC0M000.CDFUNOP` | −1 em 84% dos atendimentos recentes; só dois nomes aparecem |
| `FC0M200.CDFUNOP` | sempre nulo |
| `FC0M020.IDFUNCIONARIO` | tabela parou de ser alimentada em 07/2023 |
| `FC0M300.CDFUNOP` | só existe quando alguém grava observação |

A API de atendimentos do Phusion também traz `atendenteNome`, mas o endereço de produção não é conhecido e o acesso do n8n é da mensageria (ver `autenticacao-api-fc.md`). Não foi necessário.

## Nicole

Vendedora: **Nicole Betiati da Silva, `CDFUN 5033`**. (Há também Nicole dos Santos Cazange, 5206, e Nicoly Luiz Mangueira, 5235; não são a consultora.)

## Carga

| peça | |
|---|---|
| fluxo | `ALMA - Carga atendimento x atendente do ERP (somente leitura no Firebird)` (`Gs4YmtKlS5LVhkSb`), gatilho manual |
| tabela | `public.fc_atendimento_atendente` (idpedido, cdfunre, nome, itens, datas, ddd, fone, chave_cliente) |
| colunas novas | `conv_ciclos.cdfunre`, `conv_ciclos.atendente_erp` |

Recorte da consulta: itens de orçamento com `DTALT >= 19/11/2026`. Resultado: 1.295 linhas, 1.241 atendimentos, todos com telefone; 86 da Nicole (85 clientes).

Ligação com os ciclos: mesmo cliente (`chave_cliente`, telefone normalizado) e itens de orçamento datados dentro do ciclo, com um dia de folga. Havendo mais de um funcionário, vale o que tem mais itens.

**Atenção:** `moby_v2_carga` apaga e recria `conv_ciclos`; o `UPDATE` que preenche `cdfunre` precisa rodar depois de cada carga. Falta embutir isso na função.

## Resultado no número final 8871 (21 a 23/11)

| | |
|---|---|
| ciclos válidos | 263 |
| com atendente pelo ERP | 155 |
| com orçamento enviado | 136, dos quais 114 com atendente pelo ERP |

Por atendente (ciclos): Nicole Betiati 38 · Matheus Franco 19 · Ariadine 14 · Luana 13 · Maria Carolina 11 · João Valerio 10 · Arilton Junior 9 · Maria Amélia 9 · Angel 8 · outros.

### Conferência com a identificação pelo texto

| | ciclos |
|---|---|
| Nicole pelo ERP | 38 |
| Nicole pela apresentação no texto | 28 |
| nas duas | 27 |
| só no texto | 1 (sem orçamento no ERP) |
| só no ERP | 11 (ninguém se apresentou) |
| conflito (texto diz Nicole, ERP diz outro) | 0 |

Os dois métodos concordam. Conjunto final da Nicole no 8871: **39 ciclos, 135 lotes de cliente elegíveis para a Monica, 121 lotes de resposta dela**.

### Onde estão os clientes da Nicole

Clientes com orçamento dela no ERP e mensagem na nossa base, por número da farmácia: final 8871: 46 · 4719: 18 · 4547: 7 · 2303: 4 · 4552: 1. Cerca de 40% dos clientes dela falam por outros números.

## Limites

- Só há vínculo quando existe **orçamento**. Ciclo sem orçamento (dúvida, status, entrega) fica sem atendente pelo ERP; ali só a apresentação no texto ajuda.
- `CDFUNRE` é quem fez o orçamento. Se o atendimento passou por duas pessoas, aparece quem orçou.
- A carga do ERP é um retrato; precisa ser refeita para pegar dias novos.
- Uma consulta de metadados ao Firebird pelo MCP do computador do Ricardo não respondeu em 80 s e foi refeita de forma mais simples; as demais responderam normalmente.
