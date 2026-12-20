# n8n/ — cópias versionadas da Mônica

A fonte da verdade continua sendo o n8n WhatsMed. Estes arquivos são cópias fiéis da **versão publicada** para ter histórico e revisão no Git.

## Origem desta exportação (20/12/2026)

- Fluxo: `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`)
- Versão publicada (live): `58c79675-8740-4560-8d37-001e8f5ac036`, de 26/11/2026 ("Situacao do pedido pelo PCP"). O rascunho era a mesma versão; não havia alteração pendente.
- Leitura feita só com consulta ao n8n; nada foi alterado lá.

| Arquivo | Onde está no n8n | Observação |
|---|---|---|
| `prompt_v1.9.md` | nó `Monica V3.0 - GPT 5.5` → `options.systemMessage` | No n8n o campo é uma expressão: o valor começa com `=`, que foi retirado aqui. A linha `{{ $('Instrucoes de conducao').first().json.secao0 }}` é onde a seção 0 entra. |
| `secao0_v1.9.6.md` | nó `Instrucoes de conducao` → campo `secao0` | 22.969 caracteres, igual ao registrado no ALMA.md. |
| `define_atendente.js` | nó `Define atendente` → `jsCode` | Sem número de versão no código; vale a versão do fluxo acima. Lista `PILOTO = ['nicole']`. |

O texto de entrada do agente (`text`) é só `={{ $json.mensagem }}`.

## Como atualizar

1. Ler a versão publicada no n8n (não o rascunho).
2. Substituir o arquivo, com a versão no nome quando o texto tiver versão própria.
3. Atualizar a tabela acima e explicar o motivo no commit.
