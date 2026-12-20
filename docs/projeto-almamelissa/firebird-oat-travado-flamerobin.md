# Firebird: transação travada há 35 horas segurando o OAT do ERP

Data: 29/09/2026, ~02:50 · Banco `C:\BANCO\ALTERDB.IB` (ERP de produção)

## O achado

```
OAT (transação ativa mais antiga):   8.819
Próxima transação:               1.081.861
Diferença:                       1.073.042
```

O OAT está parado em **8.819** enquanto o banco já avançou para mais de **1 milhão** de
transações. A transação 8.819 está aberta desde **27/09 às 15:34:59** — cerca de **35 horas**.

## De quem é

```
TRX 8819 → attachment 581 → C:\Program Files\FlameRobin\flamerobin.exe
                             conectado desde 27/09 15:33:31
```

**Alguém deixou o FlameRobin aberto com uma transação não commitada.**

## Por que importa

Com o OAT preso, o Firebird **não consegue fazer garbage collection**. As versões antigas de
cada registro se acumulam, as cadeias de versão crescem, o arquivo do banco incha e **toda
leitura fica progressivamente mais lenta — para todo mundo no ERP**, não só para a bateria.

Isso é candidato forte a causa de fundo da lentidão do Firebird que vimos o dia inteiro.

## Correção

**Fechar o FlameRobin** na máquina onde ele está aberto (ou dar commit/rollback na transação
pendente ali). Não precisa reiniciar serviço nenhum.

Depois, conferir se o OAT andou:

```sql
select cast(d.MON$OLDEST_ACTIVE as integer) as OAT,
       cast(d.MON$NEXT_TRANSACTION as integer) as PROXIMA
  from MON$DATABASE d;
```

Rodar duas vezes com alguns segundos de intervalo. Se o OAT passar a acompanhar a PRÓXIMA,
resolveu.

## CORREÇÃO IMPORTANTE ao procedimento antigo

O `firebird-n8n-vazamento-conexoes.md` recomenda:

```sql
delete from MON$ATTACHMENTS
 where MON$STATE = 0 and MON$USER = 'SYSDBA'
   and MON$TIMESTAMP < dateadd(-10 minute to current_timestamp);
```

**NÃO rodar isso neste banco.** As 18 conexões atuais são:

| Processo | Conexões | Estado |
|---|---|---|
| `C:\FCerta\FCServer\FCServer.exe` | 5 | ociosas desde 27/09 |
| `C:\FCerta\FCRedesSociaisService.exe` | 11 | ociosas desde 27/09 |
| `C:\Program Files\FlameRobin\flamerobin.exe` | 1 | **a culpada** |
| `FCertaSyncService.exe` + `node` | 2 | ativas |

**Todas são SYSDBA e quase todas estão ociosas há dois dias — mas pertencem aos serviços do
próprio FCerta.** O delete derrubaria o servidor do ERP e o serviço de redes sociais. A receita
antiga presumia que as conexões ociosas eram do n8n; não são.

**Alvo correto: só o attachment do FlameRobin (581).** E mesmo esse, melhor fechar o programa
do que matar pelo banco.

## Como rodar SQL (correção de instrução minha)

Colar SQL no terminal **zsh** não funciona — o shell tenta interpretar `count(*)` como comando
e devolve `parse error near 'count(*)'`. SQL precisa ir para um cliente de banco:

- FlameRobin / IBExpert (interface),
- `isql` do Firebird (linha de comando, mas dentro do prompt do isql),
- ou o **MCP `mcp-firebird`**, que já está configurado e foi o que usei para este diagnóstico.

## Desbloqueio para o item 3

O MCP `mcp-firebird` alcança `ALTERDB.IB` direto, **sem passar pelo n8n**. E este banco tem
`FC0M000`, `FC0M100`, `FC0M200` e `FC0M240`.

A coluna do texto da mensagem é **`MENSAGEMDESCRWEB`**.

Confirmado na prática (conversa 1125444): 40 mensagens espalhadas de **09/09 a 11/09** —
prova de que `IDPEDIDO` é thread longa e a âncora temporal é obrigatória.

Detalhe útil: mensagens de canal 10 com `octet_length = 9` são o marcador `**Anexo**`
(9 caracteres). Serve de âncora barata.

**Ressalva:** as imagens ficam em outro banco (`alterim.ib`), então `DTCAD` não está aqui.
Para ancorar por tempo é preciso trazer a data da imagem do outro banco, ou casar pela ordem
dos marcadores `**Anexo**` dentro da conversa.
