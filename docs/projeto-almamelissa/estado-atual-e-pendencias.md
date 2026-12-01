# Estado atual e pendências — porta de entrada

Atualizado: 29/09/2026 · Documento de orientação; os detalhes estão nos docs citados

## A pergunta original está respondida

*"Qual IA lê melhor receita — Gemini ou Claude ou algo mais específico?"*

**Nenhuma lê melhor.** Medido em 107 casos pareados por `imagem_id`: empate exato na leitura de
receita (12×12 com uma discordância para cada lado). No teste dirigido aos casos que uma troca
de modelo poderia consertar, o ganho foi de **7 casos em 799 — menos de 1%**.

**O gargalo é a captura da foto, não o modelo.** ~70% dos problemas de leitura são imagem
torta, escura ou cortada. Ver `teste-dirigido-24-casos.md` e
`gemini-performance-o-que-ainda-nao-sabemos.md`.

## Bloqueadores (dependem do Ricardo)

| # | O quê | Por quê | Doc |
|---|---|---|---|
| 1 | **Fechar o FlameRobin** na máquina onde está aberto | Transação aberta desde 27/09 15:34 segura o OAT do ERP em 8.819 enquanto o banco passou de 1.081.861. Trava o garbage collection e degrada **todo o ERP** | `firebird-oat-travado-flamerobin.md` |
| 2 | **Login no n8n** | A sessão expira sozinha; sem ela não consigo tocar em nada | — |
| 3 | **Conferir a execução `323272`** | Ficou pendurada desde 02:30 com zero casos. Se ainda estiver, o n8n precisa de restart — de madrugada, porque a Monica de produção está ativa | `firebird-cancelamento-envenena-pool.md` |

**Não rodar** o `delete from MON$ATTACHMENTS` do doc antigo: as conexões ociosas são dos
serviços do próprio FCerta, não do n8n. Derrubaria o ERP.

## Pronto e validado em produção

- Nó de visão em **`gemini-3.8-flash`** com `maxOutputTokens: 32000` — `finishReason: STOP`
  em 23 de 23
- **Retry em 7 nós** (antes 2). `Grava Resultado` sem retry perdia linha em silêncio
- **Normalização da escala de confiança** — validada ao vivo: modelo devolveu 95, planilha
  recebeu 0,95
- **`Modelo PDF`** migrado para a credencial nova da OpenAI
- Nenhum nó do caminho ativo usa mais a conta antiga

## Feito, falta validar

- **Classe `print_acompanhamento_pedido`** adicionada ao `Prompt Imagem` (4.790 → 5.436 chars),
  com regra de desempate e captura do número do pedido em `numero_impresso`.
  **Teste das 9 imagens não rodou** — travou no Firebird. São 4 minutos quando destravar.
  Ver `classe-faltante-acompanhamento-pedido.md`

## Projetado, não implementado

- **Join da legenda real** (item 3). Coluna do texto identificada: `FC0M200.MENSAGEMDESCRWEB`.
  Âncora temporal obrigatória porque `IDPEDIDO` é thread longa. Atalho útil: mensagem de canal
  10 com 9 bytes é o marcador `**Anexo**`. O MCP `mcp-firebird` alcança a tabela direto, sem
  passar pelo n8n. Ver `legenda-real-desenho-do-join.md`

## Dívidas anteriores, ainda abertas

| Item | Tamanho | Observação |
|---|---|---|
| Planilha de prescritores com **10,8% de cobertura** | teto de **todo** o roteamento | maior alavanca da lista |
| Guarda do `encaminhar` quando `n_itens = 0` | 4 casos escapavam | M566, M697, M752, M795 |
| 44 casos sem classe nenhuma | 5,5% | investigar |
| `campos_ilegiveis` vazio em 799/799 | — | o modelo nunca relata a própria incerteza |
| Tool de prescritores injeta 76 linhas (~3k tokens) em **toda** chamada do agente | custo | filtrar |
| `executionTimeout = -1` | risco | definir 600 s evita travamento eterno |
| **19 workflows injetores** apontando para o mesmo webhook | risco | execução manual acidental dispara bateria inteira |
| Limpeza de linhas de teste | `rodada-10` e `rodada-6` | — |

## Duas correções de método que valem para sempre

1. **`imagem_id` é a única chave entre rodadas.** O rótulo `caso` é reatribuído a cada bateria —
   confirmado três vezes. Parear por `caso` compara imagens diferentes.
2. **Conferir `finishReason` numa amostra antes de qualquer lote longo.** `MAX_TOKENS` não gera
   erro em lugar nenhum: o workflow termina em `success` e a planilha enche de lixo.

## O que eu recomendo como próximo passo

Não é nenhum dos itens acima. É a **planilha de prescritores**: 10,8% de cobertura é o teto de
todo o roteamento, e nenhuma melhoria de modelo, prompt ou taxonomia passa por cima disso.
Ampliar aquela base rende mais que tudo que foi feito nos últimos dois dias somado.
