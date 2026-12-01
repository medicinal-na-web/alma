# Bateria de anexos sequenciais — resultado

**Data:** 29/09/2026, ~16h
**Alvo:** a correção do `HOMOLOGACAO - Debounce Imagens` publicada às 15:07
**Veredito: 23 injeções, 23 imagens analisadas. Zero perda, zero duplicação, todos os 11 casos como esperado.**
**Atualização: confirmado em produção com 2 clientes reais (ver seção 6).**

---

## 1. Aparato

| peça | id | o que é |
|---|---|---|
| `BATERIA - Injeta Anexo Sequencial` | `GoAIU97dWVnvuBdp` | webhook `POST /webhook/bateria-anexo-seq` → Code monta o payload → chama o sub-workflow |
| `BATERIA - Debounce Imagens (copia da versao publicada)` | `rjyK90Zm1wPbIyJi` | clone byte a byte do `activeVersion` do sub-workflow |

**Ambos ficaram desativados ao fim**, para não disparar por acidente — o projeto já tem
histórico de injetor esquecido ligado.

### Por que clone e não o sub-workflow de produção

O `HOMOLOGACAO - Debounce Imagens` e o workflow pai pertencem ao **Diogenes**; o injetor
criado nesta sessão pertence ao **Ricardo**. A política do sub-workflow é
`callerPolicy: workflowsFromSameOwner`, então a chamada foi recusada com *"the sub-workflow
cannot be called by this workflow"*.

Havia duas saídas: afrouxar a política de um workflow de outra pessoa, ou clonar. Clonei —
a partir de `activeVersion`, que é exatamente o que executa, com **uma única diferença**:
o nó `Envia Mensagem Imagem Prescrição Não Qualificada` foi desligado no clone, para que
nenhuma mensagem saísse para número nenhum. Em produção ele segue ligado (conferido ao fim).

### Massa

`media_id` reais de 28 e 29/09, reaproveitados das próprias execuções — **mídia antiga ainda
resolve na META**, testado antes (JPEG de 159 KB devolvido sem erro). Sete imagens e um PDF.
Telefones sintéticos `55000000010x`, inválidos de propósito.

Disparo pelo navegador com `setTimeout`, porque o container não alcança o n8n. A linha do
tempo saiu fiel ao planejado: 0, 1, 3, 5, 10, 12, 26, 35 e 40 segundos.

---

## 2. Resultado por caso

| caso | injeções | intervalos | grupos | analisadas | esperado | ✓ |
|---|---|---|---|---|---|---|
| C01 1 anexo (regressão) | 1 | — | 1 | 1 | 1 grupo, 1 análise | ✓ |
| C02 rajada | 2 | 0,5s | 1 | **2** | 1 grupo, 2 análises | ✓ |
| C03 | 2 | 5s | 1 | **2** | 1 grupo, 2 análises | ✓ |
| C04 | 2 | 12s | 1 | **2** | 1 grupo, 2 análises | ✓ |
| C05 | 2 | 26s | 1 | **2** | 1 grupo, 2 análises | ✓ |
| C06 fora da janela | 2 | 40s | **2** | 2 | 2 grupos separados | ✓ |
| C07 três anexos | 3 | 5s, 5s | 1 | **3** | 1 grupo, 3 análises | ✓ |
| C08 retardatário | 3 | 0s, 0,3s, +35s | **2** | **3** | grupo de 2 + grupo de 1 | ✓ |
| C09 PDF + imagem | 2 | 3s | 1 | **2** | 1 grupo, 2 análises | ✓ |
| C10a / C10b simultâneos | 2 + 2 | 1s | 1 + 1 | 2 + 2 | grupos isolados | ✓ |

**Totais:** 23 injeções · 13 grupos processados · 10 execuções abortadas sem linhas ·
**23 imagens analisadas**.

As 10 abortadas são o comportamento correto: a reivindicação atômica devolveu zero linhas e
o ramo morreu sozinho, sem `Verifica Ultima Imagem`.

---

## 3. O que cada caso prova

**C02 a C05** — o defeito principal está corrigido. Antes, qualquer grupo com 2 imagens
analisava **uma**. Agora analisa as duas, em intervalos de meio segundo a 26 segundos.

**C06** — a janela de 30s tem borda: 40 segundos separa, como deve. O agrupamento não é
infinito.

**C07** — escala além de dois: três anexos, três análises, um resultado.

**C08 é o caso que não existia antes.** Dois anexos juntos, o grupo fecha e começa a análise,
e um terceiro chega 35 segundos depois. Resultado: grupo de 2 + grupo de 1, três imagens
analisadas, nada perdido e nada analisado duas vezes. No padrão antigo — ler, comparar, e só
depois apagar — esse retardatário ou era apagado sem análise pelo vencedor, ou reanalisava o
grupo inteiro e respondia de novo. É o que a instrução única `DELETE ... RETURNING` resolve.

**C09** — PDF e imagem entram no mesmo grupo. Como PDF é 22% dos anexos, isso importa.

**C10a/b** — dois clientes ao mesmo tempo não se contaminam: a chave
`phone_id + phone_client` isola de verdade sob concorrência.

---

## 4. Duas observações honestas

**As duas execuções que ficaram em `waiting` não são defeito — são efeito do meu clone.**
`324923` e `324929` classificaram como `subtipo 1.1` (receita sem assinatura) e desceram o
ramo de não qualificada. Como desliguei o nó de envio, o fluxo seguiu para o nó seguinte,
`Aguarda 5 Minutos`, e ficou lá. Em produção, com o envio ligado, esse ramo se comporta
normalmente. De quebra, confirma que o caminho da receita sem assinatura continua vivo depois
da mudança.

**Apareceu um buraco que não era o alvo:** uma das imagens voltou com `tipo: 99`
("não se enquadra nas categorias"). O `Retorna Tipo Analisado` só trata 1 a 4 e **não tem
saída de fallback** — o fluxo termina ali, sem rótulo e sem nada para a Monica. Vale tratar,
mas é outro assunto.

---

## 5. Método que vale repetir

A bateria só foi possível porque `media_id` antigo ainda resolve. Isso significa que **dá
para replay de casos reais** — inclusive os pares de anexo duplo que passaram no dia — sem
depender de alguém mandar mensagem na hora. O injetor e o clone ficam prontos, desativados;
reativar os dois e disparar leva um minuto.

---

## 6. Confirmação em produção (conferido na noite de 29/09)

Versão publicada conferida: `versionId === activeVersionId` (`2a2d3029…`), `Wait = 30`,
`Analyze an image` com `executeOnce = false`, `Pega Imagens` com `alwaysOutputData = false`,
`Consolida Analises` presente.

Execuções reais do sub-workflow desde a publicação (15:07): **6**. Duas eram de anexo duplo:

| cliente | execuções | intervalo | grupo | analisadas | saída |
|---|---|---|---|---|---|
| …0167 | `326176` (vencedora) + `326179` (abortada, 0 linhas) | 0,6s | 1 | **2 de 2** | `Pedido de orçamento` |
| …9915 | `326205` (vencedora) + `326208` (abortada, 0 linhas) | 2,6s | 1 | **2 de 2** | `Pedido de orçamento` |

Contagem por nó nas vencedoras: `Pega Imagens 2 → Download Midia 2 → Analyze an image 2 →
Consolida Analises 1 → rótulo`. É exatamente o que falhava antes (`Analyze → 1`).

Os dois casos eram fotos de frasco de manipulado (recompra), `assinatura_presente: false`,
`subtipo: null` — **não** caíram no ramo de não qualificada, o que é o certo para frasco.
A `observacao` consolidada junta as duas análises e anota "2 anexos do mesmo assunto".

As outras 4 execuções pós-publicação eram de anexo único (2 PDFs, imagens), todas `success`,
uma delas pelo ramo de legenda (`Caption`). Nenhuma regressão.

**Ainda não visto em produção:** grupo com intervalo longo (5–30s), 3+ anexos, grupo misto
(receita + comprovante). Estão cobertos só pela bateria.

### Nota sobre a sessão do n8n

Na primeira tentativa a sessão caiu segundos após o login (401 em `/rest/login` e no
recarregar). Na segunda, 8 sondagens seguidas deram 200 e a sessão se manteve. Causa não
identificada; o sintoma "a sessão expira sozinha" continua registrado.
