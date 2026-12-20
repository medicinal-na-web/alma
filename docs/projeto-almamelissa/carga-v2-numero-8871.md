# Carga v2 — número da farmácia final 8871

**Data:** 23/11/2026 · **Situação:** carga feita, sem custo de modelo. Monica ainda não acionada sobre estes lotes (ponte pausada, saldo da OpenAI zerado).

## Decisões do Ricardo (23/11)

- O trabalho passa a se concentrar **só no número `554491468871`** (final 8871).
- Objetivo: **treinar a Monica para responder como se fosse a Nicole**.
- Primeiro carregar e lotear as conversas desse número; depois enviar à Monica.

Por que esse número: é onde a Nicole se concentra (28 das 37 apresentações dela em 2,5 dias). Não é exclusivo: Matheus aparece quase tanto quanto ela, e Júnior, Carol e outros também.

## O que foi criado

Regras de `regras-de-lotes-e-ciclos-v2.md`, implementadas em SQL no banco `whatsapp_chats`:

| objeto | papel |
|---|---|
| `moby_v2_msgs(numero, desde)` | classifica cada mensagem (cliente, humano, marco_retomada, marco_pesquisa, marco_encerramento), atribui ciclo e lote |
| `moby_v2_carga(numero)` | recarrega as duas tabelas abaixo para o número; pode ser chamada de novo a qualquer momento |
| `conv_ciclos` | um registro por ciclo: origem, fim, etapas alcançadas, atendentes identificados, `tem_nicole`, `descartado` |
| `conv_linha` | linha do tempo de cada ciclo: `rod`, `resp`, `marco`, `pos_pesquisa`, com texto, tempos de reação, `trivial`, `possivel_aprovacao`, `fechado_por` |

Ajustes em relação ao documento de regras, feitos ao ver os dados:

- **Saudação não é trivial**, nem no meio do ciclo ("boa tarde" depois de horas costuma abrir pedido novo). Trivial ficou só agradecimento, despedida e reação.
- **Texto com "?" nunca é trivial nem aprovação** ("?" sozinho é o cliente cobrando resposta).
- Identificação de atendente pela frase de apresentação ("sou a consultora Nicole", "Aqui é o Júnior").

Erro corrigido durante a carga: na primeira versão, mensagem de cliente sem nenhuma mensagem da farmácia antes ficava fora dos lotes (406 mensagens). Corrigido antes de qualquer uso; os números abaixo são da versão corrigida.

## Resultado da carga (21/11 09h34 a 23/11 18h26)

### Ciclos

| | |
|---|---|
| ciclos | 456 |
| descartados (sem fala de cliente) | 193 |
| **válidos** | **263**, de 229 clientes |
| origem: cliente / retomada / contato ativo | 184 / 46 / 33 |
| fim: pesquisa / silêncio / encerramento / ainda aberto | 71 / 56 / 4 / 132 |
| com orçamento enviado | 135 (51%) |
| com pedido confirmado ou aprovado | 13 |
| lotes por ciclo (mediana / p90) | 5 / 11 |

### Lotes

| | |
|---|---|
| lotes de cliente (rod) | 831 |
| fechados por humano / tempo / fim de ciclo | 660 / 117 / 53 |
| triviais | 34 |
| possível aprovação | 22 |
| com anexo | 243 |
| **elegíveis para a Monica** | **796** |
| lotes de atendente (resp) | 693, com 1,64 mensagem em média |
| primeira reação do atendente (mediana / p90) | 19 min / 94 min |
| resposta completa (mediana / p90) | 23 min / 111 min |

### Marcos

pesquisa 198 · aguardando aprovação 92 · pedindo informação 17 · oferta de valor 15 · retomada genérica 14 · pedido aprovado 12 · pedido recebido 10 · encerramento 5 · prescrição recebida 3. Respostas de cliente à pesquisa: 29.

### Atendente identificado

Só 78 dos 263 ciclos válidos (30%) têm atendente identificado pela apresentação: Nicole 28, Matheus 21, Júnior 8, Carol 7, Thaís 4, Ariadine 4, outros 6.

Nos ciclos da Nicole há 103 lotes de cliente elegíveis.

## Custo estimado para acionar a Monica

A US$ 0,019 por lote: os 796 lotes elegíveis ≈ US$ 15; só os 103 dos ciclos da Nicole ≈ US$ 2.

## Limites

- Base de 2,5 dias com um domingo. 132 ciclos ainda abertos.
- 70% dos ciclos sem atendente identificado. Para atribuir todos, cruzar com o código de operador do ERP (`cdfunop`) ou acumular mais dias.
- A ponte (`neDxHFDpVBiW49bm`) ainda lê a regra v1 (`moby_lotes`). Precisa ser adaptada para ler `conv_linha` antes de religar.
- `conv_ciclos` e `conv_linha` são retrato do momento da carga; não se atualizam sozinhas.

## Próximos passos

1. Perfil de atendimento da Nicole a partir das respostas reais dela (tom, estrutura, respostas prontas, como conduz até o orçamento). Não gasta crédito da OpenAI.
2. Adaptar a ponte para `conv_linha`, com fila que tenta de novo e freio de falhas.
3. Rodar a Monica primeiro nos ciclos da Nicole e comparar.
