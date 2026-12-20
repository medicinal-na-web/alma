# O node Firebird do n8n — vazamento de conexões e a regra de uso

Descoberto em 22/09/2026, depurando por que a extração das receitas passou de
4 segundos para travar. **Revisado em 23/09** com dados de mais três lotes: a
gravidade é menor do que a primeira versão deste documento afirmava, e o defeito
principal é outro.

## O sintoma

Às 10:08 o workflow `BATERIA - Extrai Receitas` rodou os 10 casos em **4
segundos** — 10 consultas de tamanho + 50 de pedaço. Às 14:30 o **mesmo
workflow, sem nenhuma alteração**, não terminava. Reduzido a 1 caso (5
consultas), passava de 1 minuto.

O que descartamos, medindo uma consulta de cada vez:

| Teste | Resultado |
|---|---|
| `octet_length(CONTEUDOARQWEB)` | imediato |
| `octet_length(BASE64_ENCODE(CONTEUDOARQWEB))` | imediato |

Consulta avulsa é rápida; o nó que faz cinco seguidas trava.

## A regra que resolve — descoberta em 23/09

**O node Firebird só se comporta de duas maneiras: uma consulta única, ou dentro
de um `Loop Over Items` com lote 1.** Qualquer outro arranjo — um nó Firebird
recebendo vários itens de entrada — degrada até travar.

Isso explica todos os travamentos observados, e foi confirmado três vezes:

| Arranjo | Resultado |
|---|---|
| `Pedaco` recebendo 50 itens direto | trava |
| `Pedaco` dentro de Loop lote 1 | 25 imagens em ~45s |
| `Tamanho` recebendo 54 itens direto | trava (>8 min) |
| `Tamanho` como consulta única com `IN (...)` | segundos |

É a primeira coisa a verificar quando algo com Firebird arrasta.

## O vazamento de conexões — real, mas limitado

Cada execução deixa uma conexão ociosa (`MON$STATE = 0`) para trás no banco.
A primeira versão deste documento concluiu que o acúmulo era por execução e
portanto inviabilizava uso recorrente. **Os dados de 23/09 não sustentam isso:**
depois de ~30 execuções de bateria, havia 11 conexões, não 30. O node parece
reaproveitar um pool, e o vazamento é limitado, não linear.

O que continua verdadeiro: conexões ociosas mantêm transação aberta, o `OAT`
fica preso, o Garbage Collector para de limpar versões de registro e a leitura
degrada. Medimos 108 transações vivas para ~11 conexões, com o `OAT` congelado
por mais de quatro horas.

**Limiar prático observado: a partir de ~11 conexões a lentidão aparece.**
Conferir entre lotes e limpar quando passar disso.

## Outra causa de lentidão, sem relação com o node

Consulta de seleção com predicado sobre BLOB no `where`:

```sql
-- ruim: abre o BLOB de toda linha da faixa so para medir
where octet_length(CONTEUDOARQWEB) between 30000 and 300000
```

Isso obriga o Firebird a materializar dezenas de milhares de blobs antes de
escolher qualquer coisa — levou mais de 2 minutos para devolver 3 ids. A saída é
filtrar por colunas baratas (data, tipo, nome do arquivo), trazer um excedente de
candidatos, e aplicar o corte de tamanho depois, em JavaScript.

## O que isso reinterpreta

A conclusão registrada em `claude/extracao-receitas-bateria.md` — de que **"o
node Firebird trava em execução de produção porque o worker não alcança o
banco"** — está **errada**. As execuções de webhook que penduraram por horas em
10:09–10:15 eram o mesmo problema de múltiplos itens, não isolamento de rede. A
pista que me enganou foi um webhook trivial responder em 127 ms: ele não tocava
no Firebird.

## Consequência para o produto

O `BATERIA - Sandbox Monica` — e portanto o fluxo de produção de onde foi clonado
— tem um nó Firebird chamado **`Seleciona Ultima Conversa Andamento`**. Em
produção ele recebe um item por mensagem, que é o arranjo seguro. Ainda assim
vale confirmar que nunca recebe múltiplos itens, e monitorar a contagem de
conexões no banco que ele consulta.

## Como limpar

Reiniciar o serviço do Firebird zera tudo. Alternativa cirúrgica, como SYSDBA,
derrubando só conexões ociosas antigas do n8n — nunca Cache Writer nem Garbage
Collector, nunca a conexão em uso:

```sql
select count(*) as CONEXOES from MON$ATTACHMENTS;

delete from MON$ATTACHMENTS
 where MON$STATE = 0 and MON$USER = 'SYSDBA'
   and MON$TIMESTAMP < dateadd(-10 minute to current_timestamp);
```

Conferir se o `OAT` voltou a andar — rodar duas vezes com alguns segundos de
intervalo; se o `OAT` não se move enquanto `PROXIMA` avança, há conexão presa:

```sql
select cast(d.MON$OLDEST_ACTIVE as integer) as OAT,
       cast(d.MON$NEXT_TRANSACTION as integer) as PROXIMA,
       (select count(*) from MON$TRANSACTIONS) as TRX_ABERTAS
  from MON$DATABASE d;
```

## Pendência de infraestrutura

O banco de imagens fica em `192.168.0.234`, caminho `y:\Banco\alterim.ib`. **Se
`Y:` for unidade de rede mapeada, é problema de raiz** — o Firebird não suporta
banco em compartilhamento de rede. Confirmar com o Diogenes.
