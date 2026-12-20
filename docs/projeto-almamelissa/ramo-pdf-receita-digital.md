# Ramo de PDF — receita digital

Montado em 23–24/09/2026. Fecha um buraco que eu mesmo abri: desde o começo das
baterias, a seleção de amostra filtrava `.jpg`, `.jpeg` e `.png`, e **PDF ficou
fora de todos os testes**. O Ricardo notou.

## Quanto ficava de fora, e por que era o pior lugar para cortar

Dos 52.799 anexos desde agosto, **5.195 são PDF** — cerca de 10%. E é a fatia
mais rica: PDF, neste fluxo, é quase sempre **receita digital**, com texto
nativo, prescritor e CRM legíveis sem OCR.

Evidência que reforçava a suspeita antes do teste: na amostra de 50, os **três
únicos casos da lista da gerência ainda não testados — R06, R15 e R36 — são
todos PDF**. Não é coincidência; é o formato que médico usa para emitir receita.

## Resultado

Três PDFs injetados pelo fluxo real, com gabarito conhecido:

| Caso | Prescritor lido | CRM lido | Rota | Esperado | |
|---|---|---|---|---|---|
| R15 | Raphael Moura Andrade Michelato | CRM 33336-SC | **Nicole** | Nicole | ✓ |
| R36 | Ubirajara **Cunha de** Aguiar | CRM 34114-PR | **Guilherme** | Guilherme | ✓ |
| R06 | — | — | — | escaneado | esperado |

O R36 é o caso mais informativo: três grafias diferentes da mesma pessoa — o PDF
traz o nome por extenso, a lista da gerência diz "Dr. Ubirajara Aguiar" e o ERP
abrevia para "UBIRAJARA C. AGUIAR". A rota saiu certa mesmo assim, e o **CRM
bateu exato**, incluindo UF.

**Acerto de rota acumulado: 4 de 4.** Marcador limpo em todos.

Extração estruturada no R36: 4 itens, **18 componentes** separados com ativo,
valor e unidade em campos próprios. O esquema 2.0 se sustenta em documento real.

## Desenho

```
Anexo em Binario → E PDF?
   ├─ sim → Extrai Texto PDF → Prepara Texto PDF → Modelo PDF ─┐
   └─ nao → Analyze image ──────────────────────────────────────┤
                                                    Normaliza Visao
                                                          ↓
                                              Monta Mensagem da Imagem
                                                          ↓
                                                  Anexa Prescritor
```

Três decisões:

**Os dois caminhos convergem no `Normaliza Visao`.** Ele passou a entender também
o formato do `chat/completions` (`choices[0].message.content`). Tudo a jusante —
mensagem, prescritor, roteamento, marcador — não sabe nem precisa saber se a
origem foi imagem ou PDF. Nenhum nó existente mudou.

**A decisão é pelo conteúdo, não pelo tipo declarado.** O `E PDF?` olha o mime
calculado pelo `Anexo em Binario`, não o campo `Tipo` que a Moby envia — que
ainda não sabemos como vem para PDF.

**PDF escaneado não trava nem some.** Sem camada de texto, o `Prepara Texto PDF`
manda um marcador explícito ao modelo, que devolve o esquema vazio com
`legivel: false` e o motivo em `extracao.avisos`. O cliente recebe a resposta
normal; o caso fica registrado como escaneado.

## O que isso muda de prioridade

**A coluna `crm` vazia na planilha *Prescritores x Atendentes* virou o gargalo
principal.** Os dois PDFs legíveis entregaram CRM com UF, exatos. Com a coluna
preenchida, o roteamento casa por CRM em vez de por nome — some a tolerância a
"Neto", "Filho", Artur/Arthur, e some o falso positivo do Rafael Costa Curta
registrado em `claude/prescritores-crm-resultado.md`.

Comparação direta de cobertura de prescritor:

| Fonte | Extrai prescritor |
|---|---|
| Imagem (150 casos, lote 4) | 10% — e 100% quando é receita |
| PDF com camada de texto | 100% (2 de 2), com CRM e UF |

## Pendências

- **Rasterizar PDF escaneado.** 1 em 3 nesta amostra minúscula. Medir a
  proporção real antes de decidir o investimento.
- **Confirmar como a Moby classifica PDF** no campo `Tipo` do anexo. O desenho
  atual não depende disso, mas convém saber.
- **Amostra maior de PDF.** Os três casos provam o caminho, não a taxa.
