# Anexos sequenciais — comportamento real e correção aplicada

**Data:** 29/09/2026
**Fonte:** n8n, leitura dos workflows e das 41 execuções reais de `HOMOLOGACAO - Debounce Imagens` (25 a 28/09)
**Situação:** diagnóstico fechado, correção aplicada e testada em 29/09

---

## 0. Correção de rota: qual fluxo está vivo

Esta é a primeira coisa a acertar, porque muda a leitura de tudo.

| workflow | id | webhook | execuções |
|---|---|---|---|
| **HOMOLOGACAO - PRINCIPAL - Atendimento Monica 3.0** | `HGkrtUyVkTkYEpxx` | `whatsconn` (META Cloud API) | **milhares/dia — é o que roda** |
| HOMOLOGACAO - Integracao Mensageria Moby | `zQnNgEA9njeNXo9o` | `moby` | **zero** |

O tráfego real entra pelo **PRINCIPAL**, via API oficial da META. O workflow Moby está
ativo mas nunca foi executado. Todo o trabalho de bateria (Sandbox, Gemini, esquema 2.2,
`Corrige Confianca`, ramo PDF) foi feito sobre a linhagem **Moby/Sandbox** — que **não é a
que atende cliente hoje**. As correções documentadas como "aplicadas" (o switch de legenda,
por exemplo) estão no Sandbox e **não** no fluxo vivo.

---

## 1. O caminho do anexo no fluxo vivo

```
Webhook (META) → Verifica Status Mensagens → Dados Gerais
 → Verifica Existencia Conversa em Andamento → Define Fluxo se Houver Conversa em Andamento
 → Atendimentos IA  (switch por tipo_mensagem)
      >0 button   → Dados Botao
      >1 text     → Dados Texto → Tratamento Multiplas Mensagens (debounce 8s)
      >2 document → Dados Imagem ou Documento ─┐
      >3 image    → Dados Imagem ou Documento ─┴→ Debounce Imagens (sub-workflow)
      >4 audio    → Dados Audio
 → Retorno Mensagens em Texto → Monica V3.0 - GPT 5.5
```

Existe um agregador de anexos próprio — `HOMOLOGACAO - Debounce Imagens`
(`1A1gI7x1bYARg4Kj`), separado do agregador de texto. Imagem e PDF caem no mesmo ramo.

---

## 2. Medição — 41 execuções reais (25 a 28/09)

| métrica | valor |
|---|---|
| execuções | 41 |
| grupos formados | 39 |
| abortadas pelo debounce (não era a última) | 2 |
| clientes distintos | 33 |
| tipo `image` / `document` | 32 / 9 (**PDF é 22% dos anexos**) |
| envios com legenda | 7 |
| grupos com 2+ imagens | 2 |
| grupos em que 2+ imagens foram analisadas | **0** |

### Clientes que mandaram mais de um anexo

| cliente | envios | intervalos | resultado |
|---|---|---|---|
| …5566 | 2 | 0s | agrupou — **1 de 2 analisada** |
| …3602 | 2 | 1s | agrupou — **1 de 2 analisada** |
| …2878 | 3 | 5s, 5s | **fragmentou em 3 grupos** |
| …5832 | 2 | 12s | **fragmentou em 2** |
| …9038 | 2 | 26s | **fragmentou em 2** |
| …6292 | 2 | 2h07 | conversas legitimamente distintas |
| …1086 | 2 | 6h26 | conversas legitimamente distintas |

**Cinco casos reais de anexo sequencial. Nenhum foi tratado inteiro.**

---

## 3. Os defeitos encontrados

### 3.1 A janela era de 2 segundos
`Wait amount = 2`. Pegava só a rajada de seleção múltipla do WhatsApp (chega em menos de 1s).
Cliente que fotografa a página 1, olha, fotografa a página 2 leva 5 a 30 segundos — e caía fora.

### 3.2 `Analyze an image` tinha `executeOnce = true`
O defeito grave. O debounce recolhia todas as imagens, baixava todas, e o nó de visão
analisava **exatamente uma**. Medido: `Pega Imagens → 2`, `Download Midia → 2`,
`Analyze an image → 1` (execuções `322127` e `321063`).

### 3.3 Corrida entre reivindicar e apagar
O padrão era: grava → espera → lê o último → compara → **mais tarde** apaga. Entre o
`Pega Imagens` e o `Apaga Debounce Imagens` passavam os segundos de download e análise.
Anexo que chegasse nessa janela ou era apagado sem ser analisado, ou abria um segundo grupo
que reanalisava tudo e respondia de novo.

### 3.4 Falso "prescrição não qualificada"
Consequência de 3.1 + 3.2: página 1 sem assinatura + página 2 com assinatura → o fluxo
analisava só a página 1, marcava `subtipo 1.1` e **mandava ao cliente** a mensagem de receita
não qualificada, por um `whatsApp` node no meio do fluxo. Receita válida, recusada.

### ~~3.5 `Concatena Captions` não concatena~~ — ERRADO, retratado
Afirmei isso e estava errado. O nó usa `$('Pega Imagens').all()` e **agrega todas as legendas
corretamente**; o `executeOnce = true` ali é o comportamento certo, para emitir um item só.
Foi mantido como estava.

---

## 4. O que a Monica recebe

Em `322127` o cliente mandou duas fotos de receita. A extração devolveu
`{"tipo":1,"subtipo":null,"assinatura_presente":true,...}` e o que seguiu para a agente foi
a string `Pedido de orçamento`. Três palavras. Sem itens, sem prescritor, sem posologia.

O pipeline vivo classifica o anexo em cinco baldes — `Pedido de orçamento`,
`Comprovante de Pagamento`, `Problema com embalagem`, `Problema Entrega/Rastreio`, ou a
legenda do cliente — e entrega o rótulo. O esquema de 14 campos validado nas baterias
**existe apenas na linhagem Sandbox**.

Taxonomia: `tipo` 1 = orçamento/receita · 2 = rastreio · 3 = comprovante · 4 = problema na
entrega. `subtipo 1.1` = receita sem assinatura.

---

## 5. Correção aplicada em 29/09

Backup antes de qualquer alteração: **`BACKUP 29-09 - HOMOLOGACAO - Debounce Imagens`**
(`Qhee6swV3DwxbMmj`, inativo). Restaurar = copiar `nodes` e `connections` de volta.

| # | mudança | nó |
|---|---|---|
| 1 | `executeOnce` desligado — passa a analisar **todas** as imagens do grupo | `Analyze an image` |
| 2 | janela **2s → 30s** | `Wait` |
| 3 | `select` trocado por reivindicação atômica | `Pega Imagens` |
| 4 | removidos (o SQL do item 3 faz o trabalho dos três) | `Pesquisa Imagens Gravadas`, `Verifica Ultima Imagem`, `Apaga Debounce Imagens` |
| 5 | passa a ler `$json` em vez de `$('Analyze an image').item`, com `onError: continueRegularOutput` | `Retorno Transcricao` |
| 6 | **nó novo**: reduz N análises a um resultado | `Consolida Analises` |
| 7 | referências remapeadas de `Retorno Transcricao` para `Consolida Analises` | `Verifica se tem Captions`, `Retorna Tipo Analisado`, `Verifica subtipo falta assinatura` |
| 8 | mensagem final passa a carregar o complemento | os 4 nós de rótulo |

### A reivindicação atômica

```sql
WITH removidas AS (
  DELETE FROM whatsapp_debounce_imagens
   WHERE phone_id = $1 AND phone_client = $2
   RETURNING *
)
SELECT * FROM removidas ORDER BY created_at
```

Uma instrução que lê e remove ao mesmo tempo. Só uma execução consegue linhas; as demais
recebem zero e o ramo morre sozinho — é isso que substitui o `Verifica Ultima Imagem`.
**`alwaysOutputData` precisa ficar desligado**: com ele ligado, zero linhas ainda emitem um
item vazio e a trava não funciona (descoberto no teste).

O `ORDER BY created_at` dentro do CTE preserva a ordem das páginas, que o `DELETE ... RETURNING`
sozinho não garante.

Efeito colateral do desenho: a janela deixa de ser **rolante** (reiniciava a cada anexo) e
passa a ser **fixa** a partir do primeiro anexo. Na prática é melhor — a espera do cliente
fica limitada a 30s em vez de poder se estender indefinidamente.

### A regra de consolidação (`Consolida Analises`)

- agrupa as N análises por `tipo`;
- **receita/orçamento (tipo 1) sempre manda** quando está no lote — é o evento comercial.
  Sem ela, vence o tipo com mais anexos; empate, o menor número;
- `assinatura_presente` = **basta uma página assinada**;
- `subtipo 1.1` só sobrevive se **nenhuma** página do grupo estiver assinada — é o conserto
  do defeito 3.4;
- `confianca` = a menor do grupo;
- tipos minoritários viram um complemento no fim da mensagem
  (`"...O cliente enviou também: 1 anexo(s) de comprovante de pagamento."`);
- lote vazio ou análise ilegível cai em `tipo 1, confianca baixa`, sem travar o fluxo.

---

## 6. Testes

SQL validado em workflow descartável, contra a tabela real, com chaves de mentira: insere 2
linhas → reivindica → devolve **2 na ordem certa** → reivindica de novo → **0 itens e o ramo
para**. Nenhuma linha de cliente foi tocada; o workflow de teste foi apagado.

Lógica validada com cópia dos nós reais e entradas fixadas (sem chamar WhatsApp nem Gemini):

| caso | entrada | consolidado | mensagem |
|---|---|---|---|
| A | 1 receita assinada | tipo 1, subtipo null | `Pedido de orçamento` — **idêntico a hoje** |
| B | 1 receita sem assinatura | tipo 1, **subtipo 1.1** | vai para *não qualificada* — preservado |
| C | pág. 1 sem + pág. 2 com assinatura | tipo 1, subtipo **null** | `Pedido de orçamento` — **defeito 3.4 corrigido** |
| D | receita + comprovante | tipo 1 + complemento | `Pedido de orçamento O cliente enviou também: 1 anexo(s) de comprovante de pagamento.` |
| E | 2 comprovantes, sem receita | tipo 3 | `Comprovante de Pagamento` |

Mais 9 casos unitários da regra de consolidação rodados fora do n8n, incluindo item quebrado
no meio do lote e lote inteiro ilegível.

---

## 7. O que observar e o que ficou em aberto

**Observar:** o custo visível é que **todo** anexo agora espera 30s antes da resposta — e
37 dos 39 grupos medidos têm um anexo só. É um campo (`Wait.amount`) se o Ricardo preferir 15s,
que ainda pegaria 4 dos 5 casos reais. O baseline humano é de horas, então 30s é folga.

**Verificar na primeira execução real com 2+ anexos:** que `Analyze an image` devolva N itens
e que o sub-workflow continue retornando o rótulo (havia duas folhas concorrendo; uma delas,
`Apaga Debounce Imagens`, foi removida).

**Achado de segurança, não tratado:** o nó `Grava Imagens no Postgres` tem um **token de acesso
da META em texto puro** dentro da string SQL, salvo no workflow. Deveria virar credencial.

**Correção de documentação:** `n8n-publicacao-e-api.md` diz que `/run` aceita um `workflowData`
arbitrário. Para um workflow **salvo**, não aceita — ele executa a versão salva. É preciso
`PATCH` antes de rodar.

**Segue em aberto:** o esquema rico (itens, prescritor, posologia) não existe no fluxo vivo;
`executionTimeout` continua em `-1`.
