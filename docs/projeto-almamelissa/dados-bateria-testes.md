# Dados para a bateria de testes da Monica

Levantamento de 21/09/2026, atualizado em 22/09. Define de onde saem as receitas reais dos testes e como se chega ao gabarito.

---

## 1. Banco de imagens — `FCIMAGEM0M000`

Credencial n8n (n8nwhatsmed): **Banco Imagens Homologa** (`xE3wFonfNZQY7mWD`, firebirdApi).
Servidor **192.168.0.234**, banco `y:\Banco\alterim.ib`, usuário sysdba.
Cópia dos anexos de produção hospedada em servidor de homologação. Liberada pelo Diogenes para uso sem risco.

| métrica | valor |
|---|---|
| anexos | 1.466.483 |
| pedidos distintos | 536.739 |
| anexos por pedido | 2,73 |
| período | 05/03/2025 → 13/09/2026 |

### Defasagem em relação à produção — atenção ao montar amostra

Observação do Ricardo em 22/09: **este banco não acompanha a produção.** O último
anexo é de 13/09, ou seja, cerca de **9 dias de atraso**. Não é cópia viva.

Consequência prática, e ela inverte o método: **não parta de pedidos recentes do
ALTERDB procurando a imagem** — para tudo do último punhado de dias a imagem
simplesmente não existe aqui, e a busca volta vazia sem que nada esteja errado.
Parta do que **existe** no banco de imagens e busque o pedido correspondente. Foi
assim que a amostra de 21/09 chegou a 87% de cobertura, e é por isso que ela
termina em 12/09.

O teto real de qualquer amostra é o que há neste banco, não o volume de receitas
que a farmácia processou.

### Ponto de infraestrutura a confirmar

O caminho `y:\Banco\alterim.ib` usa letra de unidade. **Se `Y:` for unidade de
rede mapeada, é problema de raiz:** o Firebird não suporta banco em
compartilhamento de rede, e o sintoma típico é exatamente o que vimos em 22/09 —
consulta avulsa rápida, várias seguidas lendo BLOB degradando de forma
imprevisível. Confirmar com o Diogenes se `Y:` é disco local da 192.168.0.234 ou
mapeamento para outra máquina. Ver `claude/firebird-n8n-vazamento-conexoes.md`.

**Colunas:** `ID`, `IDPEDIDO`, `IDANEXOWEB`, `DTCAD`, `FLAGENV`, `IDTIPOANEXOWEB`, `CONTEUDOARQWEB` (BLOB), `CONTEUDOTEXTOWEB` (nome do arquivo), `DTALT`, `HRALT`, `IDENTIFICADOR`.

**`IDENTIFICADOR` guarda o wamid** — o id da mensagem no WhatsApp (`wamid.HBgMNTU0NDk5MTUyNjA2...`). É a amarra entre o anexo e a mensagem exata do cliente, e portanto com o ciclo em `FC0M200`. O trecho após `HBgM` decodifica o telefone.

**`IDTIPOANEXOWEB`:**

- `2` → 1.399.676 (95,4%) — formato atual, **é o que se usa**
- `3` → 66.807 (4,6%) — legado; nomes começam com `JSON-`, último ID em 1,20M contra 1,47M do tipo 2

**Composição do tipo 2 desde 01/08/2026** (52.799 anexos): JPEG 20.621 · PNG 19.285 · **OGG 7.662** · PDF 5.195 · DOCX 28 · DOC 5 · outros 3.

Os 14% de `.ogg` são áudios de clientes — dá para testar também o caminho de áudio, não só o de imagem.

---

## 2. Réplica de produção — `ALTERDB.IB`

Criada pelo Diogenes em 20/09/2026. Servidor `192.168.0.201`, banco `/banco/ALTERDB.IB`, porta 3050. Credencial n8n em n8nwhatsmed: **`Firebird account 2`** (`BrnA2ouShEoKKoDQ`) — nome default, vale renomear para `Firebird REPLICA PRODUCAO`.

**Não confundir com o banco de imagens.** São dois servidores distintos: réplica do ERP em `.201`, banco de imagens em `.234`. Reiniciar um não afeta o outro — erro que já custou tempo em 22/09.

Tabelas não replicadas (sem índice primário, erro de estrutura da Fagron): FC0M550, FC0M570, FC0MH00, FC0MJ00, FC0MK00, FC12A00, FC55110, FC99E30, FC99E40, FC99K00, FC99K10, FC99K20, FC99L01, FC99M00, FSE0000, HEALTHSERVICE_CONFIG, RP_CARGA_CONVENIO, RP_REPOSITORIO, RP_REPOSITORIO_CAMPOS. **Nenhuma nos afeta.**

Existe também um host n8n separado, `n8nintemed.medicinal.far.br`, onde o Diogenes cadastrou a credencial original — **não resolve pelo navegador** (falha de DNS), por isso a credencial foi recriada no n8nwhatsmed.

---

## 3. A cadeia completa — validada de ponta a ponta

```
FCIMAGEM0M000.IDPEDIDO
  → FC0M000.ID                      (86 col.)  pedido web
  → FC0M100.IDPEDIDO                (27 col.)  itens web  → NRORC, CDFILO
  → FC15100.(CDFIL + NRORC)         (92 col.)  itens ERP  → PFCRM, UFCRM, NRCRM
  → FC04000.(PFCRM+UFCRM+NRCRM)     (39 col.)  médicos    → NOMEMED
  → FC0M200.IDPEDIDO                           mensagens do ciclo
```

**`FC0M000`:** `NRPEDIDO`, `CDFILPEDIDO`, `IDCLIENTEWEB`, **`CLIENTEID`** (GUID — o mesmo `clienteId` da API Fórmula Certa), `NRDDDFAXWEB`+`NRFAXWEB` (telefone, confere com o wamid), `DTCRIACAOWEB`, `STATUSPAGO`, `DTPAGAMENTO`, `ORDEM_CRM`, **`IDCANALCRIACAOWEB`** e `IDCANAL_ATUAL` (`10` = cliente, `1` = atendente — mesma convenção do FC0M200).

**`FC0M100`:** os nomes corretos são **`NRORC`** e **`NRPRESCRICAO`** (não `NMORC`/`NMPRESCRICAO`). Também `DESCRICAOWEB`, `QUANT`, `UNIDA`, `CDFILO`, `SERIEO`, `CDPRO`, `VRTOT`. **`NRPRESCRICAO` vem nulo** — não serve de gabarito.

**`FC15000`** (cabeçalho do orçamento no ERP): `CDFIL`, `NRORC`, `CDCLI`, `NOMEPA` (paciente), `CDCON`, **`CDFUN`** (atendente que fez o orçamento), `CDCAPTACAO`.

**`FC15100`** (itens do orçamento no ERP) — **é aqui que mora o prescritor**: `PFCRM`, `UFCRM`, `NRCRM`, `DTPRESCR`, `DTVENCPRESCR`, `HRPRESCR`, `CDPRESCRICAOWEB`, `VOLUME`, `UNIVOL`, `CDFUNRE`, `CDFUNDG`.

**`FC04000`** (cadastro de médicos): chave `PFCRM + UFCRM + NRCRM`, nome em **`NOMEMED`**. Também `CRMOF`, `REGISTROMEDICO`, `CDREG`, `CDGRU`.

---

## 4. O gabarito existe — cobertura 100%

Prova com os dois pedidos vindos do banco de imagens:

| NRORC | CDFIL | PFCRM | UFCRM | NRCRM | NOMEMED |
|---|---|---|---|---|---|
| 205857 | 1 | 1 | PR | 14843 | JOSE PEDRO L. SILVA |
| 206986 | 1 | 1 | DF | 27820 | KENEDY EXPEDITO ROCHA PINHO |

**Cobertura:** de 6.977 itens com `DTPRESCR >= 2026-08-01`, **6.977 têm CRM preenchido — 100%**.

Consequência: a bateria pode ser **totalmente automática**, inclusive no roteamento. Não é preciso OCR prévio nem conferência humana para montar o gabarito.

### O CRM resolve ambiguidades de nome

Busca por `GLAUCIA` / `PERON` em `FC04000` devolve cinco pessoas distintas:

| PFCRM | UFCRM | NRCRM | NOMEMED |
|---|---|---|---|
| 1 | PR | 18296 | **GLAUCIA FERNANDA PERON BANNACH** |
| 1 | PR | 20221 | GLAUCIA C.F. RIBEIRO |
| 1 | PR | 6808 | GLAUCIA HELENA SELEME |
| 1 | PR | 18768 | GLAUCIA RODRIGUES CARDOSO |
| 1 | PR | 13320 | LEANDRO PERON DE OLIVEIRA |

A "Dra. Glaucia Peron" da lista da gerência é **CRM 18296-PR**. Confirma que o CRM é chave muito mais segura que o nome vindo de OCR.

---

## 5. Artefato

Workflow `TMP - Amostra Receitas` (`k5GrUNZyvQbzlZrH`) no n8nwhatsmed, projeto Personal — consultas de sondagem contra os dois bancos. Descartável.
