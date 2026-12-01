# Legenda real em vez de sintética — desenho do join

Data: 29/09/2026 · Item 3 · **Desenho pronto, aplicação bloqueada pelo Firebird**

## O problema

O nó `Junta` do `BATERIA - Mista` carrega uma **lista fixa de legendas** e a rotaciona sobre
imagens reais. Resultado: telas de acompanhamento de pedido chegam acompanhadas de
*"Podem orçar essa receita?"*. Toda métrica de coerência texto↔imagem mede uma situação
fabricada.

Agrava: a instrução de visão diz explicitamente
*"Quando legenda e imagem discordarem, prevaleça a legenda para a intenção"*.
Ou seja, **a legenda sintética não só polui a medição, ela dirige a classificação**.

## Por que não existe caminho direto

`FC0M200.IDANEXO` é **sempre nula** (documentado em `fc0m200-origem-e-turnos.md`). O anexo é
identificado apenas pelo texto literal `**Anexo**`. Não há chave mensagem→imagem.

## O espelho Postgres não serve mais

`setup-supabase-self-hosted-mcp.md` (15/08) registrava `fc0m200` e `fc03000` no schema
`public` do Supabase self-hosted. **Verificado hoje: essas tabelas não existem mais.** O
`public` agora tem as tabelas `apoio_*` (prescritores/ciclos). O espelho deixou de ser opção —
já era desatualizado (máx. `dtmsg` 20/06/2026) e agora sumiu.

**O join tem que ser no Firebird ao vivo.**

## Armadilha: `IDPEDIDO` não é uma conversa

`agente-ia-escopo-e-estudos.md` já registra: *"o ciclo 733964 foi criado em 21/10/2024 e ainda
recebia mensagens em 05/03/2025. Média de 20 mensagens por ciclo."*

**`IDPEDIDO` é uma thread longa, não uma conversa.** Juntar imagem → `IDPEDIDO` → mensagens
devolve ~20 mensagens espalhadas por meses. Pegar "a legenda" exige âncora temporal.

## Desenho do join

A âncora é a **data da imagem**: `FCIMAGEM0M000.DTCAD` (já usada no filtro da bateria,
`a.DTCAD >= '2026-08-01'`).

1. **Ancorar:** na conversa `IDPEDIDO`, achar a mensagem de canal 10 com texto `**Anexo**`
   cujo instante seja o mais próximo de `DTCAD` da imagem. Essa é a mensagem que *é* o anexo.
2. **Coletar a legenda:** as mensagens de **canal 10** da mesma conversa, imediatamente antes e
   depois da âncora, dentro da mesma rajada.
3. **Janela da rajada:** usar **180 s**, que é o corte já medido em
   `fc0m200-origem-e-turnos.md` (90,6% dos turnos de abertura cabem em 3 min; quando o cliente
   desiste e volta, o intervalo salta para horas — duas ordens de grandeza acima).
4. **Ordenar por `ID`**, nunca por `DTMSG + HRMSG` (empatam).
5. **Sem legenda:** se não houver mensagem de canal 10 na janela, a legenda é vazia — e isso é
   um caso legítimo e frequente que a bateria hoje nunca exercita.

## Contaminações a filtrar (já documentadas)

Antes de usar o texto como legenda do cliente, excluir:

- **"Confirmação de Pagamento"** — mensagem automática gravada no canal 10 como se fosse fala
  do cliente (5 em 20 conversas da amostra qualitativa);
- **reply com citação** — o WhatsApp grava o texto da farmácia inteiro no canal 10
  ("Segue o orçamento solicitado.", "Já possui cadastro com a gente?").

Sem esses filtros, a "legenda real" vai trazer fala da farmácia como se fosse do cliente.

## Mudança no workflow

No `Junta`, trocar a lista fixa por um lookup: a consulta de mensagens passa a ser feita junto
com a seleção da amostra (ou em nó Firebird próprio, **um item por vez** — regra do
`firebird-n8n-vazamento-conexoes.md`), e o `Junta` casa `imagem_id → legenda` em vez de
rotacionar o array.

**Manter a lista sintética como modo alternativo.** Ela continua útil para exercitar
deliberadamente o conflito legenda×imagem — só não pode ser o padrão quando se quer medir
comportamento real.

## O que muda nas conclusões anteriores

Os "conflitos legenda × imagem" da `bateria-rodada-8-resultado.md` foram **fabricados**. O
agente sabe tratar dois assuntos quando texto e imagem discordam — isso continua valendo como
capacidade. A **frequência real** desse conflito nunca foi medida, e só será depois deste join.

## Bloqueio

O Firebird está travado desde 02:30 (execução `323272` pendurada há 9+ min, zero casos).
Ver `firebird-cancelamento-envenena-pool.md`. Nada disso pode ser implementado nem testado
antes de reiniciar o n8n e recuperar o pool.
