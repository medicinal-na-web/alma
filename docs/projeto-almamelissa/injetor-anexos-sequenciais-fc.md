# Injetor de anexos sequenciais reais (FC) — montagem

**Data:** 30/09/2026, manhã
**Massa:** os 20 casos de `casos-anexos-sequenciais-fc0m200.md` (48 anexos, sem áudio)

## Peças

| peça | id | estado |
|---|---|---|
| `BATERIA - Injeta Anexos Sequenciais FC (20 casos reais)` | `6TMU2070Kuwo3nFj` | manual; `SO = ['S01']` para teste de fumaça |
| `BATERIA - Replay Monica (copia do PRINCIPAL, sem envio)` | `o6M5zxIJbonTQOnS` | ativo durante o teste |
| `BATERIA - Debounce Imagens (copia da versao publicada)` | `rjyK90Zm1wPbIyJi` | ativo durante o teste |
| planilha coletora, aba **`anexos-multiplos`** | doc `1dBXWVoMqGRedppjM5qr3HgsBiE1CnChm5nCoDICG0Yw`, gid `279949384` | criada |

## Mesma regra dos injetores anteriores

Bytes do banco de imagens (`FCIMAGEM0M000`, credencial *Banco Imagens Homologa*) em pedaços de
32.000 caracteres de `BASE64_ENCODE`, remontados no n8n e enviados como **data URI** no payload.
Nada é hospedado fora; o arquivo vai do Firebird para a execução do n8n e dali para o Gemini.

Cadeia do injetor:
`Start → Casos → Tamanho → Chunks → Pedaco → Junta e Agenda → Loop → Espera(delta) → Injeta ↻`

- payload no formato META, `image.id` / `document.id` = data URI;
- telefone sintético `5500000003NN` (S01 → `550000000301`), nome `Replay SNN`;
- intervalos reais entre anexos; casos em sequência com **75 s** entre um e outro;
- casos E (> 180 s) comprimidos para **200 s** (continuam fora da janela);
- textos do cliente no mesmo turno **não** são injetados (o debounce de texto é do Diogenes e está
  desligado no clone) — fica para a etapa seguinte, junto com áudio.

## Adaptações nos clones

**Debounce (clone):** depois de `Pega Imagens`, o IF `É Replay (data URI)?` desvia para
`Converte Data URI` (gera o binário `data` com o mime certo) e segue direto para `Analyze an image`.
Mídia normal continua pelo caminho original (`Pega Link Media` → `Download Midia`).
A coluna `whatsapp_debounce_imagens.media_id` é `text`, então o data URI cabe.

**Registro na planilha — o mecanismo pedido:**

| linha | onde | quando | campos principais |
|---|---|---|---|
| `grupo` | debounce, depois de `Consolida Analises` | todo grupo fechado | caso, fone, exec_id, **anexos**, **analisadas**, tipos, tipo_final, subtipo, assinatura, confiança, observação |
| `resposta` | Replay Monica, depois da agente | toda resposta | caso, fone, exec_id, mensagem que a agente recebeu, resposta |

Os nós de registro ficam **acima** do ramo do rótulo no canvas, para o n8n executá-los antes e o
sub-workflow continuar devolvendo o rótulo (ordem v1 segue a posição). `onError: continue` nos dois.

**Como ler a aba:** `anexos ≥ 2` = múltiplo agrupado; mais de uma linha `grupo` do mesmo `fone` em
menos de 180 s = **fragmentado**; mais de uma linha `resposta` para o mesmo caso = cliente recebeu
resposta duplicada.

O Replay Monica recebeu o `systemMessage` atual do PRINCIPAL (com o texto novo do caso
"imagem incompleta").

## Estado do teste de fumaça (S01)

Disparado às 08h22 (BRT), execução `327615`. **Ficou parada na extração do banco de imagens** —
nenhum disparo chegou ao Replay em 7+ minutos. É o sintoma já documentado em
`firebird-n8n-vazamento-conexoes.md` / `firebird-cancelamento-envenena-pool.md`.
**Não foi cancelada**, seguindo a regra de não cancelar execução que toca o Firebird. O workflow
tem `executionTimeout = 3600`.

Na madrugada, as mesmas consultas no mesmo banco rodaram em segundos (execuções `327395`,
`327412`, `327451`). A diferença de horário (ERP em uso) é a principal suspeita.

## Para rodar a bateria completa

1. Confirmar que o Firebird de imagens responde (consulta leve em segundos).
2. Trocar `SO = ['S01']` por `SO = []` no nó `Casos`.
3. Ativar os dois clones, executar o injetor (~40 min), desativar os clones.
4. De preferência **fora do horário de atendimento** (ver fila de execução em
   `replay-monica-anexos-reais.md`).
