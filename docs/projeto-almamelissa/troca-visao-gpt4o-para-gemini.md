# Troca do nó de visão: gpt-4o → Gemini

Data: 28/09/2026 · Workflow `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`)

## Status: migração de contas concluída e testada

| Nó | Credencial | Testado |
|---|---|---|
| `Analisa Imagem Gemini` | **`Gemini_atendimentomedicinal.net`** | ✅ 7 execuções sem erro |
| `OpenAI Chat Model` (agente) | **`OpenAI_atendimentomedicinal.net`** | ✅ 11,5 s, 45 campos |
| `Modelo PDF` | **`OpenAI_atendimentomedicinal.net`** | ✅ caso M798, 9,4 s, sem erro |
| `Analyze image` (gpt-4o) | `OpenAI N8N WhatsMed` | desconectado — só reserva para reverter |

Nenhum nó do Sandbox usa mais a conta antiga no caminho ativo.

## Configuração do nó de visão

`resource: image` · `operation: analyze` · `modelId: models/gemini-3.1-pro-preview` ·
`inputType: binary` · `binaryPropertyName: data` · `text: ={{ $json.prompt }}` ·
`simplify: true` · `maxOutputTokens: 4000` · 5 retries / 5 s / `continueRegularOutput`
Fio: `Prompt Imagem → Analisa Imagem Gemini → Normaliza Visao`

**Ressalva:** `gemini-3.1-pro-preview` é modelo *preview* — pode ser despriorizado ou
descontinuado sem aviso durante um lote longo. A alternativa estável é `gemini-pro-latest`,
mas é alias e migra sozinho, o que quebra a comparabilidade entre rodadas.

## Normalização da confiança — FEITA

### O problema medido

Três chamadas do **mesmo modelo**, na **mesma imagem**, com o **mesmo prompt**:

| Rodada | `n_itens` | `leitura_status` | `confianca` | `intencao` |
|---|---|---|---|---|
| 1 | 1 | `ok` | **95** | `entrega_logistica` |
| 2 | 0 | `falha` | **0.9** | `orcamento_com_receita` |
| 3 | 0 | `falha` | **0.9** | `orcamento_com_receita` |

A escala oscila **dentro do próprio modelo**. Não é gpt-4o vs Gemini.

### O que o `Corrige Confianca` realmente faz

Ao contrário do que eu supus antes, ele não devolve só `content`: devolve
`content, _confianca, _confianca_origem, _legivel, _qualidade`. A lógica dele decide pela
**presença** da confiança (`_confianca_origem: "modelo"` quando o modelo emitiu), não pela
magnitude — por isso normalizar no fim do laço é seguro e não interfere na decisão dele.

### A correção

Linha inserida antes de `out.push({ json: j })` (o nó foi de 53 para 55 linhas):

```js
try { var _n = Number(j._confianca);
  if (isFinite(_n) && _n > 1) {
    var _t = String(j.content || '').trim().replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '');
    var _o = JSON.parse(_t);
    _o.confianca = _n / 100;
    j.content = JSON.stringify(_o);
    j._confianca = _n / 100;
  } } catch (e) {}
```

Atômica: se o `content` não parsear, nada muda (nem `_confianca`, nem `content`).

### Validação

**Teste unitário, 7 casos:** 95 → 0.95 · 0.9 → 0.9 (intacto) · 100 → 1 · 1 → 1 ·
85 com ``` fence → 0.85 · content inválido → nada muda · sem `_confianca` → nada muda.

**Teste com o payload REAL** da execução 320649 (a que deu 95), aplicando a linha exata que
está no nó: `_confianca` 95 → 0.95, `confianca` embutida 95 → 0.95, **os 14 campos do JSON
preservados** (`classe`, `legivel`, `itens` intactos).

**3 execuções ao vivo depois da correção:** 0.8, 0.9, 0.85 — passaram sem alteração,
sem regressão. O caminho `> 1` não foi exercitado ao vivo (é raro: ~1 em 10), mas foi
provado com o payload real.

**Limite conhecido:** se o `content` vier malformado *e* a confiança vier > 1, a linha não
corrige nada (comportamento atômico proposital). Caminho raro e preferível a corromper o JSON.

## Consequência para a rodada pareada

Se o mesmo modelo oscila entre `n_itens` 1 e 0 na mesma imagem, **uma diferença de ~3% entre
modelos pode ser ruído**. Lembrando que o teto da troca já era ~3% (só 24 dos 799 casos da
rodada 11 eram "imagem boa, modelo errou"). A rodada pareada precisa de critério de
significância ou de repetição de um subconjunto — contagem simples não decide.

## Causa raiz do bloqueio (resolvida)

AI Studio → Uso, projeto `n8n Monika`: *"Sua conta de faturamento tem um saldo pendente."*
O gráfico de erros mostrava os três códigos vistos no n8n (404, 429, 503) sobre 163
requisições, sucesso ~0%. Após o pagamento, voltou a responder.

- Conta de faturamento: `018A21-751362-EB076A`
- Link: `https://console.cloud.google.com/billing/018A21-751362-EB076A`
- A aba **Faturamento** do AI Studio não carrega (spinner infinito) e o botão "Pagar" do banner
  é intermitente. O caminho confiável é o console do Cloud.

### Hipótese que eu levantei e estava errada

Suspeitei de chave desatualizada no n8n porque o `updatedAt` da credencial não mudou.
**Errado** — a chave certa já estava lá. Os dados de uso do projeto provaram isso.

## Mudanças de código validadas

1. **`Normaliza Visao`** — linha 10 passou a incluir `'candidates', 'parts'`.
   O Gemini devolve `candidates[0].content.parts[0].text`. Validado em 7 execuções.
2. **`Analisa Imagem Gemini`** — encaixe direto: lê `binary/data`, exatamente o que
   `Anexo em Binario` já produz. Nenhuma conversão.
3. **`Corrige Confianca`** — normalização de escala (acima).

## Pendências

1. **Limpar as ~28 linhas de teste** na aba `rodada-10` (casos M797/M798/M799/M800, 28/09).
2. **Publish manual** do Sandbox (o diálogo não abre por automação).
3. Rodada pareada: **os mesmos 800 IDs da rodada 11**, fixados no `Filtra` do `BATERIA - Mista`.
4. Definir critério de significância — ver a seção de não-determinismo.
5. Guarda do `encaminhar` quando `n_itens = 0` (4 casos ainda escapam: M566, M697, M752, M795).
6. Ampliar a planilha de prescritores — 10,8% de cobertura é o teto de todo o roteamento.

## Nota de método: testar o rascunho sem publicar

`PATCH /rest/workflows/<id>` grava o rascunho; o webhook de produção serve a versão publicada.
`POST /rest/workflows/<id>/run` com `triggerToStartFrom` arma o **webhook de teste**
(responde `{"waitingForWebhook":true}`); um POST em `/webhook-test/bateria-moby` executa então
o rascunho de ponta a ponta. O webhook exige o header `x-auth-moby-med`, replicável de uma
execução anterior. Para ver o erro cru de um nó, remover `onError: continueRegularOutput` e
`retryOnFail`.

Para testar o ramo PDF é preciso um payload de PDF: buscar nas execuções antigas uma que tenha
`Modelo PDF` no `runData` e replicar o `body` do `Webhook POST` (caso M798 = exec 319526).

**Lição:** o erro do n8n ("This model is currently experiencing high demand") era enganoso e
custou duas rodadas de diagnóstico. A resposta estava no painel de uso do provedor.
