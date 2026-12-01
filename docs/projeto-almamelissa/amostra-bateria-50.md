# Amostra da bateria — 50 receitas reais

Montada em 21/09/2026. Planilha **Bateria Monica - Amostra Receitas** (`1qB4Fc0CbkNbmUW9vgU_o-iEWaZl9DCmCrAHo6mugy7A`), pasta *Roteamento Agente IA* no Drive.

Gerada pelo workflow `TMP - Amostra Receitas` (`k5GrUNZyvQbzlZrH`), que limpa a planilha e regrava a cada execução — dá para refazer a amostra quando quiser.

## Como foi selecionada

800 pedidos da réplica com `DTPRESCR >= 2026-08-01` e CRM preenchido → 3.140 anexos no banco de imagens → **699 pedidos com pelo menos um jpeg/png/pdf** (87% de cobertura) → ordenados por data decrescente, **máximo 2 por CRM** → 50 casos, **49 prescritores distintos**.

Período coberto: 14/08 a 12/09/2026.

## Colunas

`caso` · `idpedido` · `nrorc` · `cdfil` · `id_anexo` · `arquivo` · `ext` · `qtd_anexos` · `dtcad` · `crm` · `nrcrm` · `ufcrm` · `prescritor` · `wamid` · **`atendente_esperado`** · `resposta_agente` · `rota_agente` · `avaliacao` · `observacao`

As quatro últimas ficam em branco para preencher durante os testes.

## Gabarito de roteamento

10 dos 50 caem na lista nominal da gerência; os outros 40 vão para a regra de canal. A proporção testa os dois caminhos.

| caso | prescritor (ERP) | linha da lista | atendente |
|---|---|---|---|
| R02 | JOSE TROTE NETO | Dr. José Trote | Maria Carolina |
| R06 | ARTUR SANTOS NOVAES | Dr. Arthur Novaes | Ariadine |
| R08 | GIOVANNA CRISTINA SPAGNUOLO BRUNELLO | Dra. Giovanna Spagnuolo | Luana |
| R10 | NEUSA MARLI PRESA | Dra. Neusa Marli Presa | Maria Carolina |
| R14 | AMANDA CASSIA RIBEIRO FERNANDES | Dra. Amanda Cassia Ribeiro Fernandes | Ariadine |
| R15 | RAPHAEL MOURA ANDRADE MICHELATO | Dr. Raphael Moura Andrade Michelato | Nicole |
| R23 | VALDOMIRO GARBUGIO FILHO | Dr. Valdomiro Garbugio | Ariadine |
| R25 | DENISE MATIAS DE CAMPOS | Dra. Denise Matias de Campos | Ariadine |
| R36 | UBIRAJARA C. AGUIAR | Dr. Ubirajara Aguiar | Guilherme |
| R43 | ELIZABETE DE LOURDES DALLAGO | Dra. Elizabete Dallago | Guilherme |

Quatro deles (R02, R06, R23, R36, R43) só casam com tolerância a abreviação, sufixo "Filho"/"Neto" ou grafia (Artur/Arthur) — são exatamente o teste do match tolerante. Cinco casam por nome completo.

## Casos-limite que a amostra pegou de graça

- **R09** — prescritor `MEDICO`, CRM 1-PR. Cadastro genérico do ERP. A Monica não pode tratar isso como prescritor válido.
- **R44** — `ILI� VIDAL BASSO`. Acento corrompido, mesmo defeito de migração já visto em `FC0M200`.
- **R13** (22775057-RJ) e **R35** (52929093-RJ) — CRMs do RJ com 8 dígitos, formato diferente do padrão.
- **R03** — pedido com **434 anexos**; **R07** com 90, **R43** com 43. Volumes atípicos, vale entender antes de usá-los.
- **PFCRM varia** (1, 6, 9). Provavelmente distingue o conselho (CRM, CRO, CRN, CRMV…). **Confirmar com o Diogenes** — muda a leitura do "CRM" e portanto o roteamento.
- **UFs fora do PR**: DF, MS, RJ, SC, MT, AL, SP. A lista da gerência não tem UF preenchida.

## Pendência imediata

A coluna `crm` da planilha *Prescritores x Atendentes* segue vazia. Com `FC04000` dá para preenchê-la e trocar o match por nome (frágil) pelo match por CRM (exato).
