# Que IA colocar em cada nó (28/09/2026)

## O que está configurado hoje

| nó | modelo | preço entrada/saída por M |
|---|---|---|
| Agente (`OpenAI Chat Model`) | **gpt-5.5** | $5 / $30 |
| `Analyze image` | **gpt-4o** | $2,50 / $10 |
| `Modelo PDF` (HTTP) | **gpt-4o** | $2,50 / $10 |

O modelo mais caro faz o trabalho mais fácil; o mais antigo faz o mais difícil.

## Quanto uma troca de modelo de visão pode render — medido

Dos 799 casos do lote, **79 tiveram problema de leitura**. A composição importa:

| situação | n | trocar de modelo resolve? |
|---|---|---|
| sem classe, `qualidade_imagem` vazia | 44 | provavelmente não — o modelo nem processou |
| qualidade auto-declarada `ruim` | 11 | não — é a foto |
| **qualidade `boa` e ainda assim falhou** | **24** | **sim, é aqui** |

**O teto de ganho é ~3% dos casos (24 de 799).** Setenta por cento do problema é
captura, não modelo.

Nas receitas especificamente: **96 de 98 com leitura `ok`**. Componentes sem
concentração: 23 de 585 (4%). Itens sem quantidade: 25 de 174 (14%).

### Um achado que não é sobre modelo

**`campos_ilegiveis` veio vazio em 799 de 799.** O esquema tem um campo para o
modelo declarar o que não conseguiu ler, e o `gpt-4o` nunca o preenche. Isso é
pior que errar: é errar sem avisar. Pode ser limitação do modelo ou do prompt —
e é barato testar, porque não depende de trocar de fornecedor.

## O que a pesquisa diz sobre leitura de manuscrito (setembro/2026)

Em benchmark de manuscrito geral (IAM Handwriting Database), a diferença entre os
três é pequena: GPT-5 ~1,22% de erro por caractere, Claude Opus 4.7 ~1,31%,
Gemini 3 ~1,44%. Perfis diferentes:

- **GPT** — melhor acurácia bruta, usa contexto para resolver caractere ambíguo
- **Claude** — mais forte em documento longo de várias páginas e em raciocinar
  sobre o que transcreveu
- **Gemini** — mais barato (~$8 por mil páginas), multilíngue, devolve *bounding
  box* por palavra

**Mas a mesma fonte classifica "doctor's notes" como categoria de 10 a 20% de
erro esperado — para todos eles.** Receita manuscrita é o pior caso do OCR
moderno, e nenhum dos três resolve isso.

## Sobre "uma IA mais específica"

Existem APIs dedicadas a receita médica (Klippa, Veryfi, Koncile, Matil) e
modelos acadêmicos para prescrição manuscrita. **Ressalva importante:** são
construídas para receita de medicamento industrializado, com esquema fixo
(medicamento, dose, posologia).

O caso da Medicinal é **fórmula magistral**: `componentes[].ativo` com
`concentracao_valor` e `concentracao_unidade`, veículo, forma farmacêutica, QSP.
Um extrator genérico de receita não devolve essa estrutura. Especializado, aqui,
não quer dizer mais adequado.

## Recomendação, em ordem

1. **Antes de trocar qualquer modelo: olhar os 44 sem classe.** São 5,5% do lote
   e a maior fatia perdida. Se forem arquivos corrompidos, prints de tela ou
   fotos inutilizáveis, nenhum modelo resolve e a conversa vira outra.
2. **Testar `campos_ilegiveis` no prompt atual.** Se der para fazer o modelo
   declarar o que não leu, ganha-se confiabilidade sem trocar nada.
3. **`gpt-4o` → `gpt-6-sol` na visão.** Custa menos ($2 contra $2,50) e é dois
   ciclos mais novo. Troca que melhora e barateia ao mesmo tempo.
4. **Só então comparar fornecedores**, com os 24 casos de "imagem boa e falhou"
   como banco de teste. É amostra pequena, mas é exatamente a população em
   disputa.

## Custo de integração, que não aparece no preço por token

O `Analyze image` é um nó **nativo da OpenAI**. Trocar para Gemini ou Claude ali
não é mudar um campo: exige nó `HTTP Request` com o formato de cada fornecedor —
o caminho que o `Modelo PDF` já usa. Some isso à conta antes de decidir.

## Fontes

- [Pricing | OpenAI API](https://developers.openai.com/api/docs/pricing)
- [Best Handwriting OCR 2026: GPT, Claude, Gemini | CodeSOTA](https://www.codesota.com/ocr/best-for-handwriting)
- [Medical Prescription OCR | Klippa](https://www.klippa.com/en/ocr/medical-documents/medical-prescription/)
