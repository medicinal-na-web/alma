# Monica Sombra — ciclo completo humano × agente, por lotes

**Data:** 21/11/2026 · **Situação:** no ar por lotes desde 13h08. Ponte publicada.

Depende do coletor descrito em `webhook-moby-producao-leitura.md`.

## Objetivo (definido pelo Ricardo em 21/11)

Comparar o padrão de atendimento de um ciclo inteiro: o que o atendente humano fez e o que a agente virtual faria, lado a lado, lote a lote.

## Lotes

A conversa é cortada em lotes alternados:

```
rod1   mensagens do cliente
resp1  mensagens do atendente
rod2   mensagens do cliente
resp2  mensagens do atendente
...
```

- Um lote reúne as mensagens seguidas de um mesmo lado.
- Fecha quando **o outro lado fala** ou quando passam **5 minutos** desde a primeira mensagem do lote. Se o mesmo lado continua depois dos 5 minutos, abre lote novo do mesmo tipo (pode haver rod1, rod2 sem resp no meio).
- A numeração (rod1, rod2…, resp1, resp2…) recomeça a cada **sessão**. Sessão nova = 12h sem mensagem de nenhum lado. **12h é provisório.**
- **A Monica é acionada a cada lote `rod` fechado**, com o lote inteiro como entrada.

Leitura adotada para "limite de 5 min": janela fixa de 5 minutos contada do início da sequência, não 5 minutos de silêncio. Trocar é uma constante na função.

Implementação: função `public.moby_lotes(p_desde timestamptz)`, calculada sobre `moby_mensagens`. Não há tabela de lotes; o lote é identificado pelo `execucao_id` da sua primeira mensagem (`lote_id`). Campo `fechado_por`: `humano`, `cliente`, `tempo` ou nulo (aberto).

## Desenho

```
Webhook Moby - Producao (intocado)
   │ histórico de execuções
   ▼
ALMA - Coletor de mensagens Moby ──► public.moby_mensagens ──► moby_lotes()
                                                                   │
ALMA - Ponte Moby para Monica Sombra ◄─────────────────────────────┘
   │  1. grava o lote como pendente em monica_sombra
   │  2. refaz a memória da sessão com os lotes reais anteriores
   │  3. POST /webhook/bateria-moby  (lote + Sombra: true)
   ▼
BATERIA - Sandbox Monica ──► resposta volta à ponte ──► public.monica_sombra
```

| peça | id |
|---|---|
| ponte | `ALMA - Ponte Moby para Monica Sombra (nao envia nada)` (`neDxHFDpVBiW49bm`), **publicada**, a cada 3 min |
| agente | `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`), publicado |
| respostas | `public.monica_sombra` (uma linha por lote rod; `execucao_id` = `lote_id`) |
| comparação | visão `public.monica_sombra_ciclo` |
| eventos | `public.monica_sombra_eventos` |

Nenhum fluxo tem nó de WhatsApp, Chatwoot ou gravação de ocorrência. Nada é enviado ao cliente.

## Memória real

Antes de cada chamada, a ponte apaga a memória da sessão em `n8n_bateria_chat_histories` e regrava com os lotes reais anteriores (até 20): lote `rod` como fala do cliente, lote `resp` como fala da farmácia. Assim cada resposta responde à pergunta "dada a conversa real até aqui, o que a Monica diria agora?". As respostas não enviadas da própria Monica não contaminam os lotes seguintes.

Consequência: a Monica enxerga as falas do atendente como se fossem dela.

## Regra do humano

Decisão anterior do Ricardo: registrar o desligamento do agente quando o humano responde. Com o desenho por lotes, a Monica **continua respondendo** a todos os lotes rod, e o desligamento fica registrado de duas formas:

- evento `agente_desligado_humano` em `monica_sombra_eventos` na primeira resposta de atendente da sessão (resp1);
- coluna `estado_agente` em `monica_sombra`: `ligado` nos lotes antes do resp1, `desligado_humano` depois.

Filtrar por `estado_agente = 'ligado'` dá o que valeria na operação real com a regra ligada.

## Anexos

O lote vai com o texto concatenado e o **primeiro** anexo do tipo Imagem ou Áudio. Imagem segue o ramo de visão do Sandbox (Gemini), com o texto do lote como legenda. Lote só com `Arquivo` (PDF) e sem texto fica como `pulada_anexo`. Os links de `Anexos[].Url` abriram sem autenticação no teste.

## Parâmetros da ponte

- Todos os clientes, sem amostragem.
- Lotes rod fechados das últimas 24h ainda não processados, do mais antigo para o mais novo.
- 12 lotes por rodada, 3 chamadas simultâneas, um lote por cliente por rodada.
- **Teto de 1.500 lotes por dia** (controle de gasto na OpenAI).
- Não processa enquanto o coletor estiver no meio de uma recuperação de histórico.
- Lote que falha fica como `erro` e não é reenviado sozinho.

## Alterações no Sandbox (21/11)

Versão original: `0a6969d1-6c25-4b02-81b1-67f549e67205`. Publicada agora: `9d2d64d1-134e-480f-8ae7-80ed261eb14b`.

1. Nós `E sombra?` e `Resposta Sombra` depois de `Extrai Rota`: evento com `Sombra: true` não vai para a planilha de baterias; a resposta volta a quem chamou. Baterias seguem para `Grava Resultado` como antes.
2. `Prepara Payload Multiplas Mensagens` e `Prepapra Payload Midia Audio` montam o JSON com `JSON.stringify` (texto real tem aspas e quebras de linha).
3. MCP ligado no workflow.

## Medidas de 21/11 (09h34–12h59, sábado)

| | |
|---|---|
| mensagens coletadas | 3.473 |
| lotes | 2.324 (839 rod, 1.485 resp) |
| sessões | 885 |
| mensagens por lote rod | 1,77 |
| rod fechados por resposta humana | 668 |
| rod fechados por tempo (5 min sem resposta) | 167 |
| rod com anexo | 184 |
| resp sem resposta do cliente depois | 882 |

Muitas sessões começam por mensagem do atendente (rod1 já com histórico): há contato ativo da farmácia, não só resposta.

## Primeiro lote de teste (13h05)

12 lotes, 12 respondidos, 37 s. Imagens lidas. Padrão visto: a Monica reconhece a intenção e **encaminha** (farmacêutico, atendente, financeiro), enquanto o atendente **resolve** na resposta (informa disponibilidade, pede dosagem, passa o Pix e a data). Em "Obrigada" ela escolheu `aguardar` e não respondeu.

## Bloqueios resolvidos no dia

Chave vencida e depois falta de crédito na credencial `OpenAI_atendimentomedicinal.net`; Ricardo renovou e recarregou.

## Limitações e pendências

- A visão `monica_sombra_ciclo` levou ~10 s com 2,3 mil lotes; vai ficar lenta com o volume. Materializar os lotes em tabela se virar rotina.
- Só o primeiro anexo do lote é enviado.
- Áudio: caminho montado, ainda sem exemplo conferido.
- `Modelo PDF` usa a mesma credencial da OpenAI; PDF hoje não tem caminho no Sandbox via Moby.
- Histórico do n8n cobre poucas horas: se o coletor parar mais que isso, perde mensagens.
- Acompanhar o gasto na OpenAI: prompt + lista de prescritores ≈ 10 mil tokens de entrada por lote.
- Próxima análise: por intenção, comparar ação da Monica × resposta do atendente e tempo até o humano.
