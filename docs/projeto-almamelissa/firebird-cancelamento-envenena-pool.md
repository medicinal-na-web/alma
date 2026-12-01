# Firebird: cancelar uma consulta envenena as seguintes

Data: 29/09/2026 · Complementa `claude/firebird-n8n-vazamento-conexoes.md`

## O padrão, observado três vezes

| # | Evento | Resultado |
|---|---|---|
| 1 | 28/09 15:00 — consulta cancelada | — |
| | 28/09 15:07 — consulta seguinte | **`crashed`**, sem `resultData` |
| 2 | 29/09 02:2x — consulta ao catálogo (`RDB$RELATION_FIELDS`) cancelada | — |
| | 29/09 02:30 — consulta seguinte | **pendurada > 4 min** |
| 3 | 29/09 02:00 — sem cancelamento antes | **respondeu em 24 s** |

**Depois de um cancelamento, a próxima consulta trava.** Sem cancelamento, a mesma consulta
roda em segundos. A consulta de controle é exatamente a mesma nos dois casos:
`select … from FCIMAGEM0M000 where a.ID in (9 ids)`.

## Por que isso é grave

`executionTimeout = -1` na instância — **não há timeout**. Uma execução pendurada fica
pendurada para sempre, segurando a conexão, e o único jeito de encerrar é cancelar — que é
justamente o que envenena a próxima.

É um ciclo: trava → cancela → próxima trava.

## Recomendações

1. **Não cancelar execuções que tocam o Firebird.** Se travar, é melhor deixar e tratar a
   conexão na origem.
2. **Definir `executionTimeout`** (ex.: 600 s) para que execuções penduradas morram sozinhas
   em vez de acumular.
3. **Reiniciar o n8n** é o caminho conhecido para limpar o pool depois que ele degrada.
4. **Antes de qualquer bateria**, rodar uma consulta leve de sanidade e medir o tempo. Se
   `select first 1` demorar mais que alguns segundos, o pool já está degradado e não adianta
   disparar o lote.

## Ganho que vale manter

Trocar a faixa ampla do SQL (`a.ID < 1474204`, que varre 4.000 blobs com `octet_length`) por
uma **lista explícita de IDs** (`a.ID in (...)`) levou a consulta de 5+ minutos para **24
segundos**. Para testes dirigidos, sempre usar lista de IDs.
