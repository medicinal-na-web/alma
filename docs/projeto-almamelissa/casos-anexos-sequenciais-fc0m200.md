# 20 casos reais de anexos sequenciais — FC0M200 × banco de imagens

**Data:** 30/09/2026 (madrugada)
**Fonte:** `FC0M200` na réplica `ALTERDB.IB` (MCP `mcp-firebird`, leitura) + `FCIMAGEM0M000` no
banco de imagens `alterim.ib` (via n8n, credencial *Banco Imagens Homologa*, workflow
`TMP - Cobertura Banco Imagens` `p7e4VxudY5e4LRM5`, inativo, só leitura)
**Objetivo:** massa para testar o fluxo de anexos múltiplos antes de levar para os injetores.

---

## 1. Definição de "anexos sequenciais"

Um **turno do cliente** = mensagens de canal 10 da mesma conversa (`IDPEDIDO`) entre duas mensagens
da farmácia (canal ≠ 10). Implementação: soma acumulada de mensagens não-cliente por `IDPEDIDO`
ordenada por `ID` (`GRP`); o turno é o par `IDPEDIDO + GRP`.

**Caso = turno com 2 ou mais `**Anexo**`** (canal 10, `octet_length(MENSAGEMDESCRWEB) = 9`),
ou seja, o cliente mandou mais de um anexo **antes de qualquer resposta** da farmácia.

## 2. Tamanho do fenômeno (01 a 12/09)

| faixa | critério (1º ao último anexo) | turnos |
|---|---|---|
| A | até 5s | 289 |
| B | 6 a 30s | 379 |
| C | 31 a 180s | 354 |
| D | 3+ anexos em até 180s | 256 |
| E | mais de 180s (controle, fora da janela) | 362 |
| **total** | | **1.640 em 12 dias (~137/dia)** |

Nos 8 dias seguintes (22 a 30/09) foram 967 — mesmo ritmo. Atenção: esses totais **incluem
sequências de áudio** (ver seção 3); a parte só de imagem/PDF é menor e não foi medida.

Para comparar: o debounce de imagens da Monica viu 41 execuções em 4 dias (25–28/09). A diferença
de escala indica que o `FC0M200` cobre bem mais tráfego do que passa hoje pela Monica — **não
verificado** de que canal/número vem cada conversa.

## 3. Achados de dados

**`**Anexo**` inclui áudio.** Boa parte das sequências são `.ogg` (áudios seguidos). O marcador não
distingue tipo — só o banco de imagens diz. Casos com áudio foram **excluídos** da massa (áudio vai
por outro ramo do fluxo).

**O banco de imagens parou em 13/09.** `max(DTCAD) = 13/09/2026`, o mesmo valor visto em 22/09.
Não é só atraso: **a cópia não está sendo atualizada**. Por isso a massa é de 01 a 12/09. Vale
confirmar com o Diogenes.

**Casamento mensagem ↔ imagem:** por `IDPEDIDO` + horário (`DTCAD` + `HRALT`), janela de −5s a
+30s do turno. A imagem é gravada **~7s depois** da mensagem no `FC0M200`, de forma consistente.
Dos 76 candidatos checados, **cerca de metade** tinha exatamente o mesmo número de imagens que de
marcadores; nos demais falta imagem no banco. Só entraram casos com casamento exato.

## 4. Os 20 casos

Intervalos medidos pelo horário das **imagens** (é o que o injetor vai reproduzir).
`textos` = mensagens de texto do cliente no mesmo turno.

| caso | faixa | IDPEDIDO | turno | anexos | textos | data | hora | imagens (ID:tipo:tamanho:+segundos) |
|---|---|---|---|---|---|---|---|---|
| S01 | A | 1117873 | 0 | 2 | 1 | 04/09 | 17:57 | 1465238:jpeg:89k:+0 · 1465239:jpeg:95k:+2 |
| S02 | A | 1124415 | 2 | 2 | 0 | 08/09 | 15:22 | 1467161:jpeg:92k:+0 · 1467163:jpeg:113k:+2 |
| S03 | A | 1123861 | 1 | 2 | 0 | 05/09 | 13:05 | 1465989:jpeg:60k:+0 · 1465990:jpeg:66k:+2 |
| S04 | A | 1124560 | 2 | 2 | 3 | 08/09 | 17:55 | 1467568:pdf:630k:+0 · 1467569:pdf:630k:+2 |
| S05 | B | 1123538 | 3 | 2 | 1 | 04/09 | 16:41 | 1465008:jpeg:59k:+0 · 1465009:jpeg:77k:+6 |
| S06 | B | 1121764 | 5 | 2 | 0 | 03/09 | 13:16 | 1462910:jpeg:45k:+0 · 1462912:jpeg:56k:+21 |
| S07 | B | 1124138 | 1 | 2 | 2 | 08/09 | 11:42 | 1466466:jpeg:70k:+0 · 1466467:jpeg:74k:+13 |
| S08 | B | 1121665 | 5 | 2 | 2 | 01/09 | 21:03 | 1460789:jpeg:62k:+0 · 1460790:jpeg:56k:+23 |
| S09 | C | 1125734 | 1 | 2 | 4 | 10/09 | 14:37 | 1470782:pdf:1502k:+0 · 1470785:pdf:1502k:+68 ⚠ |
| S10 | C | 1120069 | 1 | 2 | 3 | 03/09 | 12:16 | 1462709:pdf:20k:+0 · 1462711:pdf:52k:+36 |
| S11 | C | 1121289 | 7 | 2 | 1 | 02/09 | 09:57 | 1460858:jpeg:49k:+0 · 1460859:jpeg:71k:+48 |
| S12 | C | 1093538 | 3 | 2 | 1 | 08/09 | 19:48 | 1467904:jpeg:69k:+0 · 1467911:jpeg:78k:+93 |
| S13 | C | 1123676 | 1 | 2 | 4 | 04/09 | 19:20 | 1465427:jpeg:62k:+0 · 1465434:jpeg:55k:+127 |
| S14 | D | 1124903 | 1 | 4 | 3 | 09/09 | 12:08 | 1468403:jpeg:54k:+0 · 1468404:jpeg:118k:+0 · 1468405:jpeg:68k:+2 · 1468407:jpeg:24k:+59 |
| S15 | D | 1117009 | 0 | 3 | 1 | 02/09 | 16:22 | 1461664:jpeg:137k:+0 · 1461666:jpeg:95k:+23 · 1461667:jpeg:95k:+26 |
| S16 | D | 1126479 | 1 | 3 | 1 | 11/09 | 16:26 | 1472866:jpeg:65k:+0 · 1472868:jpeg:56k:+0 · 1472869:jpeg:51k:+2 |
| S17 | D | 1124184 | 1 | 4 | 2 | 08/09 | 12:28 | 1466580:pdf:36k:+0 · 1466581:pdf:34k:+0 · 1466582:pdf:31k:+2 · 1466583:pdf:32k:+4 |
| S18 | D | 1122146 | 2 | 3 | 1 | 02/09 | 14:08 | 1461372:jpeg:97k:+0 · 1461373:jpeg:88k:+4 · 1461377:jpeg:103k:+23 |
| S19 | E | 1124692 | 1 | 2 | 1 | 08/09 | 19:58 | 1467939:jpeg:88k:+0 · 1467958:jpeg:74k:+488 |
| S20 | E | 1126710 | 1 | 3 | 4 | 11/09 | 20:39 | 1473608:pdf:187k:+0 · 1473609:pdf:270k:+2 · 1473679:jpeg:197k:+1125 |

**Composição:** 48 anexos · 36 imagens + 12 PDFs · 6 casos com 3–4 anexos · 5 casos com PDF ·
17 com texto do cliente no mesmo turno.

⚠ **S09:** os dois PDFs têm **exatamente o mesmo tamanho em bytes** (1.538.267) — quase certamente o
mesmo arquivo enviado duas vezes, 68s depois. Comportamento real que vale observar: o fluxo analisa
o mesmo documento duas vezes. (S04 parecia igual pelo tamanho arredondado, mas os bytes diferem:
644.808 × 645.514.)

### O que cada caso testa com a janela atual de 30s

| casos | esperado |
|---|---|
| S01–S08 (A, B) | 1 grupo, todas analisadas |
| S09–S13 (C, 36s a 127s) | **fragmenta** com 30s — mede o custo de 30s vs 180s |
| S15–S18 (D) | 1 grupo, 3–4 análises |
| S14 (D) | **fragmenta**: 3 anexos juntos + o 4º em +59s |
| S19–S20 (E) | 2 grupos, legitimamente; S20 = PDF+PDF juntos e JPEG 19 min depois |

## 5. Próxima decisão — como injetar

O fluxo vivo da Monica baixa o anexo pela **META** a partir de um `media_id`. Estas imagens existem
**só como bytes** no banco de imagens — não têm `media_id` válido para o token da Monica.

Caminhos:

1. **Subir cada arquivo para a META** (`POST /{phone-number-id}/media`) e usar o `media_id`
   devolvido no payload injetado. O fluxo testado fica **idêntico ao de produção**, sem nó novo.
   Custa uma chamada por anexo; a META guarda a mídia enviada por tempo limitado (conferir o prazo).
2. Variante do injetor que passa o arquivo como data URI / binário — exige mexer no clone do
   debounce (`Pega Link Media` / `Download Midia`), então testa um fluxo diferente do real.

Recomendação: **opção 1**, mas é decisão a confirmar antes: são receitas reais de paciente, e o
upload as coloca na conta META do número da Monica. Não verificado se esses arquivos vieram
originalmente por essa mesma conta.

## 6. Pendência pedida pelo Ricardo

Planilha coletora registrar os casos de 2+ anexos antes da resposta da agente, para acompanhamento.
Critério do registro = definição da seção 1, aplicada ao fluxo vivo (no debounce: grupo com
`anexos ≥ 2`, ou grupos do mesmo cliente separados por menos de 180s).
