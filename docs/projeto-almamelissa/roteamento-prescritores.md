# Roteamento de receitas por prescritor

Complemento da *Instrução de trabalho — Agente de IA no atendimento*. Trata de **para quem** vai a receita, não de **o que** se responde ao cliente.

Status: implantado em homologação em 21/09/2026, no workflow `HOMOLOGACAO - Integracao Mensageria Moby` (n8n, id `zQnNgEA9njeNXo9o`).

---

## 1. Onde mora a tabela

As tabelas ficam no Google Drive, na pasta **Roteamento Agente IA**, para que a gerência atualize sem depender de deploy.

| Planilha | ID | gid da aba | Linhas |
|---|---|---|---|
| Prescritores x Atendentes | `1Ul4KHBCGVmlfmRPJxtU-CPBm4YB7jP-ivMqfMEQ3cpg` | `1936766208` | 76 |
| Canais x Atendentes | `1l2wF1_4te73aswzQ8raDSPM5W1i2cLCZ95hvZTM6EFA` | `1229013304` | 11 |

**Colunas de Prescritores:** `prescritor`, `crm`, `uf_crm`, `canal`, `atendente`, `ativo`, `observacao`.

Atenção ao gid: a primeira aba destas planilhas **não** é `gid=0`. Apontar para `0` faz o nó falhar com *"Sheet with ID 0 not found"*.

---

## 2. Como o agente consulta

Dois nós `googleSheetsTool` ligados à porta Tool do agente `Monica V3.0 - GPT 5.5`:

- **Roteamento - Prescritores**
- **Roteamento - Canais**

Ambos usam a credencial n8n **Google Sheets account** (`googleSheetsOAuth2Api`, id `sqkRvZBSVC6f04a1`), OAuth2 do cliente **NBN_Credenciais** no projeto Google Cloud `fresh-lens-475513-b0`. Sheets API e Drive API ativadas; redirect URI `https://n8nwhatsmed.medicinal.far.br/rest/oauth2-credential/callback`.

Leitura validada em 21/09/2026: 76 linhas retornadas.

---

## 3. Ordem de decisão

1. **Nome do prescritor identificado na receita** → consulta *Prescritores*. Match tolerante: ignora acentos, títulos (Dr, Dra), abreviações e ordem dos sobrenomes. Só considera linhas com `ativo = SIM`.
2. **Prescritor em mais de uma linha** → desempate pela coluna `canal`, usando o canal de origem da mensagem.
3. **Prescritor ausente ou nome ilegível** → consulta *Canais* e usa o atendente do canal de origem.
4. **Nenhuma das duas resolve** → não escolhe ninguém; segue o escalonamento padrão e deixa a fila distribuir.

### Regras firmes

- Match duvidoso equivale a sem match: cai para a regra do canal. Nunca deduzir por semelhança fraca.
- Nunca revelar ao cliente para quem vai o atendimento, nem citar nome de atendente ou prescritor na resposta.
- Nunca perguntar ao cliente quem foi o prescritor para poder rotear. O nome sai da receita ou não sai.
- O roteamento não altera a resposta ao cliente — continua valendo o compromisso datado.
- As tabelas são fonte da verdade e mudam sem aviso: consultar a cada receita, nunca reaproveitar resultado anterior.

---

## 4. Como a decisão sai do agente — marcador `[[ROTA:]]`

Decisão de 21/09/2026: o agente **declara** o destino no fim da própria resposta, e o fluxo remove antes de enviar.

**No prompt** (seção `# MARCADOR DE ROTA`): toda resposta termina com uma última linha sozinha, `[[ROTA: nome do atendente]]`, com o nome copiado exatamente da coluna `atendente`. Quando não há receita, a mensagem não é sobre receita, ou o roteamento não resolve: `[[ROTA: -]]`. Colchetes duplos são proibidos em qualquer outro ponto da resposta.

**No fluxo**, nó Code **`Extrai Rota`**, inserido entre `Monica V3.0 - GPT 5.5` e `Pega Token`:

- casa `/\[\[\s*ROTA\s*:\s*([^\]]*?)\s*\]\]/i` e devolve `rota` (`null` quando `-`);
- devolve `texto` já limpo de **qualquer** par de colchetes duplos, não só do marcador;
- preserva o bruto em `output_original` para auditoria na execução.

**Dupla trava contra vazamento:** `Retorno Mensagem Cliente` passou a referenciar `$('Extrai Rota').item.json.texto` (antes lia `output` direto do agente) e aplica **de novo** o `.replace(/\[\[[^\]]*\]\]/g, "")` na própria expressão. Se o nó Code falhar ou for removido, a expressão ainda remove o marcador.

---

## 5. Pendências conhecidas

| # | Ambiguidade | Situação |
|---|---|---|
| 1 | **Dra. Glaucia Peron** aparece duas vezes (canal `moby` e canal loja) | resolvida pela regra 2, mas a linha precisa de confirmação da gerência |
| 2 | Precedência **nominal vs. canal** quando os dois divergem | adotado: nominal ganha. Confirmar |
| 3 | Sobreposição **Dermatologia × Mais Cabello** | em aberto |
| 4 | "Região 67" da Camila — é CRM/MS ou DDD 67? | em aberto |
| 5 | Roteamento quando **não há receita** | hoje cai na regra de canal. Confirmar se é o desejado |
| 6 | Coluna **CRM** vazia na maior parte das linhas | o CRM é chave mais confiável que o nome vindo de OCR; preencher |

---

## 6. Limitação atual

O agente **identifica** o destinatário e o declara no marcador, mas ainda não executa a transferência: os nós `FC - Config Transferência`, `FC - Buscar Atendimento`, `FC - Extrai atendimentoId` e `FC - Transferir Atendimento` existem no workflow mas não estão ligados ao campo `rota`.

A API de transferência já foi validada de ponta a ponta:

```
PUT https://api-stg.pharmaphusion.com.br/atendimentos/api/atendimento/transfereAtendimento/{atendimentoId}
{ "atendenteId": "...", "atendenteNome": "...", "tenantId": "..." }
```

Próximo passo: mapear `rota` (nome do atendente) → `atendenteId` e ligar `Extrai Rota` na cadeia FC.
