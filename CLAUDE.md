# CLAUDE.md — ALMA / Mônica

Leia primeiro o [ALMA.md](ALMA.md): é o documento de passagem com fluxos, dados, regras da Mônica, decisões e pendências. Este arquivo traz só as regras de trabalho.

## Regras invioláveis

1. **Nada é enviado a clientes sem autorização explícita do Ricardo naquela conversa.** A Mônica roda em sombra. Não ligar envio, não ativar fluxo que envie, não trocar `Sombra`/`modo` sem o "pode enviar" dele.
2. **`Webhook Moby - Producao` (`GGlYLed9O0iIgjVC`) não pode ser alterado.**
3. **Firebird: só SELECT**, sempre usando índices. Consultas ao ERP rodam em fluxo n8n com gatilho manual ou agendado (o nó Firebird trava em execução por webhook). Esta sessão na nuvem não alcança o Firebird diretamente.
4. **Nunca gravar segredos** (tokens, senhas, chaves, headers de autenticação) no repositório nem em nós Code. Cite credenciais pelo nome no n8n.
5. **Nunca gravar dados de clientes** (nomes, telefones, conversas) no repositório, em relatórios ou em respostas. Em exemplos, use dados fictícios; em contagens, só agregados.
6. **No n8n, editar altera o rascunho; só vale depois de publicar.** Antes de alterar um fluxo, leia a versão publicada; depois, publique e confira.

## Como trabalhar

- Fonte da verdade da Mônica é o n8n (`BATERIA - Sandbox Monica`, `uMTn0Fw9ZqLY2O4Z`). Toda mudança de prompt, seção 0, `Define atendente` ou avisos deve ser **exportada para este repositório** (pasta `n8n/`) no mesmo dia, com a versão no nome e o motivo no commit.
- Decisões novas entram na tabela "Decisões já tomadas" do `ALMA.md`, com data e motivo. Pendências resolvidas saem da seção 8.
- Correções do painel (`triagem_conversas.correcao`) só viram prompt quando o Ricardo pedir a revisão.
- Fluxos novos: prefixo `ALMA -`, descrição dizendo se envia ou não envia, gatilho manual/inativo até validação.
- Postgres `whatsapp_chats` só é acessível por nós Postgres do n8n (credencial `Postgres N8N Producao`).

## Frentes relacionadas

- **Recompra** (`medicinal-na-web/recompra`): lembretes de recompra pelo número 554484014552 e a integração "Quero repetir" → Mônica. Ver [docs/integracao-recompra.md](docs/integracao-recompra.md). Mudanças que afetem as duas frentes devem ser registradas nos dois repositórios.

## Primeiros passos sugeridos

1. Exportar do n8n o JSON dos fluxos da seção 2.1 do `ALMA.md`, a seção 0 (v1.9.6), o prompt (v1.9) e o código de `Define atendente` para `n8n/`.
2. Resolver os itens da lista "O que NÃO consegui confirmar" que não dependem do Ricardo.
