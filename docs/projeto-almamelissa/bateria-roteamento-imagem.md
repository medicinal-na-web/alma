# Bateria de roteamento com receita real — 10 casos

Rodada em 22–23/09/2026. É a bateria que faltava: cliente manda a **imagem**, a
Monica lê, decide o atendente e declara no marcador `[[ROTA:]]`.

## Como funciona

Duas peças. O **`BATERIA - Injetor Receitas v3`** (`nlyq5InIFj2RvF9j`) faz o
papel do cliente: busca a imagem real no banco de imagens, remonta o base64 em
fatias de 32.000 e embute a foto na própria mensagem como **data URI**, no mesmo
formato que a Moby entrega. O **`BATERIA - Sandbox Monica`**
(`uMTn0Fw9ZqLY2O4Z`) é a Monica, clone de produção sem saída — nenhum cliente
recebe nada, e os telefones são da faixa inexistente `55449900xxxx`.

Cadeia por caso:

```
Firebird (BLOB em fatias) → base64 → data URI → webhook do sandbox
  → Anexo em Binario → Analyze image (GPT-4o) → Normaliza Visao
  → Monta Mensagem da Imagem → Anexa Prescritor
  → Monica → planilha Prescritores → [[ROTA: nome]] → marcador removido
```

O gabarito não é opinião: cada imagem tem `IDPEDIDO`, e a cadeia
`FC0M000 → FC0M100 → FC15100 → FC04000` dá o CRM e o nome oficial do prescritor
no ERP. A correção é automática.

## Resultado

| Métrica | Resultado |
|---|---|
| Imagem remontada íntegra | **10/10** |
| JSON da visão completo | **10/10** |
| Marcador `[[ROTA:]]` fora do texto ao cliente | **10/10** |
| Prescritor extraído da imagem | **2/10** |
| Rota correta quando houve prescritor | **2/2** |

Os dois acertos: **R02 → Maria Carolina** (Jose Trote **Neto**, exige tolerância
a sufixo) e **R14 → Ariadine**. Precisão de 100% nos casos em que o dado chegou.

## O achado que importa

Nos oito casos sem rota, **a visão não falhou**. Todos vieram com
`legivel: true`, confiança 0,90 a 0,95, ativos e concentrações corretos, e o R10
trouxe até o nome da paciente. O campo `prescritor` veio vazio porque **a imagem
não tem prescritor**: são prints de produto da própria Medicinal, rótulos e
fórmulas manuscritas em papel.

Classes observadas: 9 `print_produto_medicinal`, 1 `formula_papel`, **zero
`receita_medica`**.

> A instrução da Monica diz *"o nome sai da receita ou não sai"*. Mas o que o
> cliente manda, na prática, raramente é uma receita com carimbo e assinatura.
> Nesta amostra: 2 em 10. **Roteamento por nome lido na imagem tem cobertura
> estruturalmente baixa** — não por defeito do modelo nem do fluxo.

### O caminho alternativo, com os dados já validados

Rotear **pelo pedido**, não pela foto. O anexo carrega `IDPEDIDO`; a cadeia do
ERP dá o prescritor com **100% de cobertura de CRM** (6.977 de 6.977 itens desde
01/08, ver `claude/dados-bateria-testes.md`), contra 20% da leitura de imagem. O
`IDENTIFICADOR` guarda o wamid, que amarra a mensagem ao pedido.

Duas ressalvas antes de seguir por aí:

1. Exige consultar o Firebird durante o atendimento, e o node vaza conexão —
   ver `claude/firebird-n8n-vazamento-conexoes.md`. Precisa ser resolvido antes.
2. É mudança de desenho, não ajuste de parâmetro. Decisão do Ricardo.

## Defeitos encontrados e corrigidos no caminho

**1. Data URI não passa pelo `Analyze image`.** O campo `imageUrls` aceita várias
URLs separadas por vírgula, então parte a string no `;base64,` e manda duas URLs
inválidas. Erro: *Bad request - please check your parameters*.
**Correção:** nó **`Anexo em Binario`** converte o data URI (ou baixa a URL real)
e entrega binário; o `Analyze image` passou a `inputType: base64`, campo `data`.
Isso é melhor que o desenho anterior, em que quem baixava a imagem era a OpenAI
— agora funciona também com URL privada ou que expira.

**2. A saída da visão mudou de formato.** Com entrada binária o nó devolve o
objeto bruto da API (`content[0].text`, envolto em cerca ```json), e o
`Monta Mensagem da Imagem` procurava em `$json.content` / `$json.text`.
Resultado: `classe: indefinido` mesmo com JSON perfeito.
**Correção:** nó **`Normaliza Visao`**, que acha o texto em qualquer formato,
tira a cerca e devolve em `content`. O Code original ficou intacto.

**3. O prescritor era extraído e não chegava ao agente.** Ficava só no campo
`classificacao`; a `mensagem` que a Monica lê não o mencionava. Ela não tinha o
que consultar e caía direto na regra de canal.
**Correção:** nó **`Anexa Prescritor`**, que acrescenta à mensagem
`[PRESCRITOR IDENTIFICADO NA IMAGEM] nome … | registro …` mais a instrução de
consultar a planilha e de nunca citar nada disso ao cliente.

**4. Resposta da visão truncada.** `maxTokens` estava no default (300). Imagens
com vários ativos estouravam o limite e a resposta parava no meio — e como
`prescritor` vem **depois** de `itens` no esquema, nunca era emitido. Quatro dos
dez casos morriam aí.
**Correção:** `maxTokens: 2000`. Depois disso, 10/10 JSONs íntegros.

> Melhoria defensiva ainda pendente: mover `prescritor` para o **início** do
> esquema JSON na instrução do `Analyze image`, para que um eventual corte não
> leve o campo junto.

## O que esta bateria não cobre

- **Áudio** — 14% dos anexos são `.ogg`; sub-workflow clonado, nunca exercitado.
- **PDF** — excluído de propósito, para todos caírem no ramo de imagem.
- **Ciclo de conversa** — cada caso é uma mensagem isolada.
- **A transferência real** — a Monica *declara* o destino; os nós que chamam a
  API da Fórmula Certa existem e **não estão ligados** ao campo `rota`.
- **Tom e conteúdo da resposta** — medidos na bateria de 16 casos.
