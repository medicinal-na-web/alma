# Análise de aberturas de conversa — base para o agente de IA

Levantamento estatístico de como se iniciam os atendimentos, para fundamentar a instrução de trabalho do agente de IA que atuará junto ao atendimento humano.

Data: 15/08/2026 · Fonte: `public.fc0m200` (Supabase self-hosted, 192.168.0.202)

---

## Fonte e recorte

| | |
|---|---|
| Tabela de mensagens | `public.fc0m200` — 11.022.898 linhas |
| Período total | `dtmsg` de 18/09/2020 a 20/06/2026 |
| **Janela analisada** | **21/06/2025 a 20/06/2026** (12 meses) |
| Ciclos na janela | 186.553 · destes, 1.142 já vinham de antes (excluídos) |
| Base de análise | **185.411 ciclos iniciados na janela** |

### Regras de leitura da tabela

- **Ciclo de conversa = `idpedido`.** O campo `idpedidoweb` tem apenas 127 valores distintos em 11 milhões de linhas — não serve como agrupador.
- **Direção da mensagem = `cdfunop`.** Nulo → cliente; preenchido → atendente. Confirmado por `idcanalcriacao` (10 = entrada WhatsApp, 1 = saída CRM).
- **Ordenação = `dtmsg` + `hrmsg`.** O campo `ordem_crm` está quase todo nulo; `creationtime` só vai até 03/2025.

### Tabelas derivadas criadas

- `public.ia_ciclo_abertura` — 186.553 linhas. Primeira mensagem de cada ciclo + métricas do ciclo.
- `public.ia_ciclo_intencao` — 182.231 linhas. As 5 primeiras falas reais do cliente, concatenadas por ` >> `, com marcadores de sistema removidos.

Ambas são descartáveis e reconstrutíveis. Nada da `fc0m200` foi alterado.

---

## Ressalvas de qualidade de dados

**1. Acentuação perdida (crítico).** O texto de `mensagemdescrweb` tem os acentos substituídos pelo codepoint 65533 (caractere de substituição Unicode). Não é corrupção recuperável — o byte original não está mais lá. Correção só na origem: o n8n precisa ler o Firebird como WIN1252 antes de gravar em UTF-8. Toda busca textual precisa usar `_` no lugar do acento (`or_amento` casa com `orçamento` e `orcamento`).

**2. Mensagens de atendente com `cdfunop` nulo.** Textos claramente da farmácia (`"Segue o orçamento solicitado... ORC:0001-..."`) aparecem no fluxo do cliente. São mensagens que entram pela integração de WhatsApp sem código de operador. Para o agente em produção isso é sério — ele pode ler a própria fala da farmácia como se fosse do cliente. Usar `idcanalcriacao = 10` como critério auxiliar.

**3. Sincronização parada.** Último `dtmsg` é 20/06/2026; a análise foi feita em 15/08/2026. Verificar o n8n.

---

## Resultado 1 — quem abre a conversa

| Origem | Ciclos | % | Msgs por ciclo |
|---|---|---|---|
| Cliente | 182.422 | **98,4%** | 20,0 |
| Atendente | 2.989 | 1,6% | 11,9 |

Praticamente toda conversa nasce do cliente. Os 1,6% de prospecção ativa geram ciclos 40% mais curtos.

## Resultado 2 — a primeira mensagem é ruído

| Texto da primeira mensagem | Ciclos | % |
|---|---|---|
| `Um novo atendimento canal WhatsApp foi iniciado.` | 149.019 | **80,4%** |
| `Um novo atendimento canal Balcão foi iniciado.` | 4.172 | 2,3% |
| Outros marcadores (Loja, Email, Site, Clínica, EN/ES) | ~500 | 0,3% |

**84% dos ciclos abrem com um marcador gerado pelo CRM**, não com fala humana. Como subproduto, isso dá o mix de canais: WhatsApp domina, Balcão é segundo distante.

Entre as aberturas humanas restantes, o topo é: `Bom dia` (3.900), `Boa tarde` (3.023), `**Anexo**` (2.063), `Olá` (780), `Oi` (570), `Mensagem em branco.` (399), `Conteúdo não compatível com o sistema.` (354).

**Implicação de projeto:** a mensagem de abertura não carrega intenção. Um agente que classifique a conversa pela primeira mensagem classifica ruído. A intenção emerge na 2ª a 4ª fala do cliente, às vezes só depois de o atendente perguntar.

## Resultado 3 — distribuição por horário

Pico entre 9h e 11h (topo às 10h, com 22.376 aberturas). Operação humana das 7h às 18h.

**7,1% das aberturas caem fora da faixa 7h–19h** — cerca de 13 mil conversas por ano chegando sem atendente, incluindo ~500 de madrugada. Alvo natural e independente para o agente de IA.

## Resultado 4 — temas presentes nas primeiras falas

Base: 182.231 ciclos. Contagem **não exclusiva** — um ciclo típico soma orçamento + anexo + entrega + pagamento.

| Tema | Ciclos | % |
|---|---|---|
| Orçamento / cotação | 98.881 | **54,3%** |
| Receita ou anexo | 95.191 | **52,2%** |
| Dúvida técnica *(superestimado — ver nota)* | 40.674 | 22,3% |
| Pagamento *(superestimado — ver nota)* | 32.450 | 17,8% |
| Entrega e logística | 27.901 | 15,3% |
| Negociação de preço | 13.023 | 7,1% |
| Status e prazo | 11.628 | 6,4% |
| Recompra | 7.276 | 4,0% |
| Disponibilidade de produto | 4.313 | 2,4% |
| Problema / reclamação | 3.978 | 2,2% |

**Nota sobre superestimação:** os padrões de "dúvida técnica" (`%capsula%`, `%manipul%`) capturam também o texto padrão dos orçamentos colados na conversa (`FORMULA MANIPULADA - CAPSULA: 60CAP`). O mesmo vale para "pagamento" com os termos genéricos `%pagar%` e `%pagamento%`. Ambos precisam de definição mais estrita antes de virar base de decisão.

---

## Os nove padrões de abertura (leitura qualitativa de 120 ciclos)

1. **Orçamento com receita anexada** — o caso dominante. Cumprimento, anexo (PDF/foto), pedido de orçar. Frequentemente múltiplos anexos ou itens parciais ("orçar os itens 1 e 3").
2. **Orçamento de item nomeado, sem receita** — o cliente digita o que quer: *"Vitamina D 5.000ui em cápsula de óleo de coco, 60 unidades"*. Recorrência ou indicação.
3. **Recompra** — *"preciso repetir essa fórmula"*, *"igual foi feito da última vez"*. Costuma vir com âncora de preço: *"da última vez fizemos por 96,00"*.
4. **Negociação** — *"consegue melhorar no Pix?"*, *"ficou caro"*, *"consegui mais barato"*. Raramente abre, mas aparece cedo. É onde o ciclo é ganho ou perdido.
5. **Status e prazo** — *"já está pronta?"*, *"fiz o pedido dia 16/06 e não recebi"*.
6. **Entrega e logística** — endereço, CEP, taxa, horário, quem retira, envio para outro estado.
7. **Pagamento** — link, Pix, parcelamento, comprovante. Subgrupo recorrente de atrito: *"o link expirou"*, *"não consegui pagar"*, *"o cartão não passa online"*.
8. **Dúvida técnica** — posologia, forma farmacêutica, viabilidade de manipulação.
9. **Disponibilidade** — *"vocês vendem maca peruana?"*. Pergunta de catálogo, sem receita.

---

## Situação e próximos passos

Concluído: mapeamento da fonte, extração das aberturas, agrupamento por tema com frequências.

Pendente:

- Refinar os padrões de "dúvida técnica" e "pagamento" e medir a cobertura (quantos ciclos não casam com nenhum tema).
- Validar a taxonomia contra amostra cega.
- Definir os pontos de intervenção do agente e medi-los na base: silêncio do atendente, cliente repetindo pergunta, orçamento enviado sem resposta, chegada fora do horário.
- Escrever a instrução de trabalho a partir dos grupos validados.

---

## Consultas de referência

Listar tabelas (o `list_tables` do MCP estoura o timeout de 60s):

```sql
select table_schema, table_name
from information_schema.tables
where table_schema not in ('pg_catalog','information_schema')
order by 1,2;
```

Reconstruir as tabelas derivadas: ver `claude/setup-supabase-self-hosted-mcp.md` para o caminho de execução. Agregações sobre a `fc0m200` inteira precisam rodar no SQL Editor do Studio ou via `docker exec` — pelo MCP, só recortes por `dtmsg` ou consultas nas tabelas derivadas.
