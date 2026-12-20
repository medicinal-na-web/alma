# Enriquecimento dos 76 prescritores com a chave CRM

21/09/2026. Decisão confirmada com o Ricardo: a chave de roteamento é **`PFCRM + NRCRM + UF`** — as três partes juntas.

Planilha de saída: **Prescritores - CRM sugerido** (`1W7cqIs7jSJapPYhKkbAGMQheu5rP8fwNP02nMrJreVA`), pasta *Roteamento Agente IA*.
Workflow: `TMP - CRM Prescritores` (`yv4IPm7L7tox5ETO`).

---

## Por que a chave é composta

`FC04000` tem **11 valores distintos de `PFCRM`** — é o conselho, não o CRM:

| PFCRM | registros |
|---|---|
| 1 | 17.918 (73%) |
| 9 | 2.964 |
| 2 | 1.154 |
| 4 | 959 |
| 6 | 563 |
| 7 | 412 |
| A | 297 |
| B | 184 |
| 3 | 148 |
| 5 | 28 |
| 8 | 18 |

Total ~24,6 mil prescritores cadastrados; **5.284 prescreveram nos últimos 12 meses**.

A prova de que o prefixo importa: **Karine Zanoli aparece três vezes com o mesmo número 20569** — `1-20569-PR`, `5-20569-PR` e `6-20569-PR`. Sem o prefixo seriam a mesma linha.

---

## Resultado do casamento por nome

76 linhas da lista da gerência contra os 5.284 ativos, com normalização (sem acento, sem título, sem sufixo Filho/Neto/Junior, ordem livre dos sobrenomes, iniciais descartadas).

| status | qtd |
|---|---|
| único | 59 |
| ambíguo | 10 |
| não encontrado | 7 |

## Um falso positivo que precisa de correção manual

**`Dr. Rafael Costa Curta` casou com `HUGO RAFAEL DA COSTA BENALIA` (1-35184-PR), score 0,67.** Marcado como "único" porque não havia concorrente, mas **não é a mesma pessoa**. Não aceitar.

Isso mostra o limite do score: 0,67 com dois tokens genéricos ("RAFAEL", "COSTA") não é evidência suficiente. Regra prática: score abaixo de 0,80 exige conferência humana mesmo quando único.

## Cadastros marcados "NÃO USAR" no ERP

- `Dr. Arthur Novaes` → **`ARTHUR S NOVAES**NÃO USAR`** (1-42398-PR)
- `Dra. Karine Zanoli` → `KARINE ZANOLI- NAO USAR` (1-20569-PR) e `KARINE ZANOLI - NAO USAR` (5-20569-PR); o válido parece ser **6-20569-PR**

A farmácia sinaliza cadastros mortos no próprio nome. Vale um filtro: ignorar linhas cujo `NOMEMED` contenha "NAO USAR".

## Erros de grafia detectados

Na **lista da gerência**:

- `Conrado Tapedino Giusti` → no ERP é **TEPEDINO**
- `Fernanda Artoni Perdão` → no ERP é **PEDRÃO**

No **ERP**:

- `HELOISE FERNADES ORSINI` (falta o N)
- Acentos corrompidos: `GON�ALVES`, `PEDR�O`, `DAL-PR�`, `N�O USAR` — mesmo defeito de migração já visto em `FC0M200`

## Os 10 ambíguos

| prescritor | candidatos |
|---|---|
| Dra. Nathalia Dal-Pra | 1-35414-PR · 1-185797-SP |
| Dra. Orlana Bravo Fontolan Pedro | 1-11976-MS (DINIZ FONTOLAN) · 1-45851-PR (FONTOLAN) |
| Dra. Katia Moreira | 1-**999999**-PR · 4-453-PR — o 999999 é placeholder |
| Dra. Luiza Boskovitz | 1-58170-PR (COSTA BOSKOVITZ) · 1-232906-PR |
| Dr. Robson Dal Bem | 1-215702-PB · 1-21572-PR (DAL BEM PIRES) |
| Dra. Karine Zanoli | 1 / 5 / 6-20569-PR (dois "não usar") |
| Dr. Victor Hugo Duarte | 4 candidatos; o provável é **1-34438-PR VITOR HUGO DUARTE** (Vitor sem H) |
| Dra. Karen | 3 candidatos — nome incompleto na origem |
| Dra. Liria Daldoso | 1-51335-PR · 1-220906-PR (DALDOSO SILVA) |
| Dr. Matheus Amaral | 1-43183-PR · 1-43483-PR (JUAN B. DO AMARAL) |

## Os 7 não encontrados

Taynara Stevanato · Juliana Carmona · Viviane Kelly Lopes Bertoncello · Marcela Giroldo · Jacqueline Potratz · Imad Shehaded · Priscilla Cintra

Não prescreveram nos últimos 12 meses, ou o nome na lista difere demais do cadastro. Vale reexecutar sem o filtro de data antes de concluir que não existem.

---

## Próximo passo

A gerência revisa os 10 ambíguos, os 7 ausentes e o falso positivo do Rafael Costa Curta. Confirmados, os CRMs vão para as colunas `crm` e `uf_crm` da planilha *Prescritores x Atendentes*, e o roteamento passa a casar por chave exata em vez de nome.
