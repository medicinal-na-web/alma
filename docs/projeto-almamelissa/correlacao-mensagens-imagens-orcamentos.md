# Correlação mensagens × imagens × orçamentos (Firebird / Fórmula Certa)

**Data:** 02/10/2026 · revisado após observações do Diogenes
**Fontes:** `ALTERDB.IB` (MCP `mcp-firebird`) e banco de imagens `alterim.ib` (via n8n)

## A chave que liga imagem e mensagem: o wamid, via FC0M220

| tabela | o que é | campo de ligação |
|---|---|---|
| `FCIMAGEM0M000` (banco de imagens) | o arquivo | `IDENTIFICADOR` = wamid (id da mensagem no WhatsApp) |
| **`FC0M220`** (ALTERDB) | **fila de mensagens recebidas**, JSON original do provedor | `MENSAGEMORIGINAL` → `"MensagemProvedorId": "wamid…"` · também `IDPEDIDO`, `TEMANEXO`, `DATARECEBIDO`, `TEXTO` |
| `FC0M200` | mensagem gravada no atendimento | `IDPEDIDO` + horário (sem wamid: `IDANEXO` e `MESSAGEHASH` vazios) |

**Validado:** 4 de 4 imagens de 11/09 (casos S16 e S20) têm o mesmo wamid em `FC0M220`, com
`TEMANEXO = 1`, mesmo `IDPEDIDO` e mesmo segundo do `**Anexo**` no `FC0M200`.

Caminho completo:
```
FCIMAGEM0M000.IDENTIFICADOR  =  FC0M220.MensagemProvedorId (dentro de MENSAGEMORIGINAL)
FC0M220.IDPEDIDO + DATARECEBIDO  ≈  FC0M200.IDPEDIDO + DTMSG/HRMSG (mesmo segundo)
```
`FCIMAGEM0M000.IDANEXOWEB` = 0 — não serve.

**Limites:**
- `FC0M220` guarda **~3 semanas** (hoje: de 11/09 em diante; ~17 mil mensagens/dia, ~1.600 com anexo).
- `FC0M220` → `FC0M200` ainda é por `IDPEDIDO` + segundo (`NRMSG` = 0). Rajada no mesmo segundo
  desempata pela ordem de `ID`.
- O banco de imagens parou em 13/09; a sobreposição com `FC0M220` é só 11–13/09.
- Anexos enviados pela farmácia aparecem em `FC0M220` com `MensagemProvedorId = null`.
- O driver do MCP mostra `DATARECEBIDO` com +1 h em relação ao `HRMSG`; é exibição, o segundo bate.

## Atendimento e orçamentos

- `FC0M000.ID` = `IDPEDIDO` (o atendimento). Nasce com a mensagem de sistema
  "Um novo atendimento canal WhatsApp foi iniciado".
- **`FC0M000.NRPEDIDO`** = número do pedido, **um por atendimento** (ex.: 1117873 → 10658748).
- Orçamento: `FC0M100.IDPEDIDO` → **`NRORC` + `CDFILO`** → ERP (`FC15000`/`FC15100`).
- **Correção:** o `IDPEDIDO` **não dura meses na maioria**. Amostra de ~2.000 atendimentos:
  vida média de 3–4 dias (máx. ~50); 54% com 1 orçamento, 39% sem orçamento, 5% com 2+.
  Só se prolonga quando o atendimento não é encerrado (observação do Diogenes) — ex.: 1117873,
  status 2, 34 dias, 2 orçamentos. Significado dos códigos de `IDSTATUSPEDIDO` ainda a confirmar.

## Consequências

- Para baterias: **dá para casar imagem ↔ mensagem exata pelo wamid**, sem janela de horário — enquanto
  a mensagem estiver nas ~3 semanas do `FC0M220`. O `FC0M220` também traz `TEXTO` (legenda real).
- Para o novo fluxo da Monica: uma demanda corresponde, na prática, a um atendimento (`IDPEDIDO`)
  aberto; a tabela auxiliar guarda `IDPEDIDO`, `NRPEDIDO` e, quando houver, `NRORC`.
