# Integração Fórmula Certa / Moby — API de atendimento

Engenharia reversa feita em 21/09/2026 sobre o ambiente de **homologação**. Complementa `claude/agente-ia-escopo-e-estudos.md`.

**Conclusão:** atribuir atendimento por API é viável de ponta a ponta, sem depender do Firebird.

---

## Ambientes e endereços

| Componente | Endereço |
|---|---|
| UI Fórmula Certa (homologação) | `https://cdne-phusionui-stg.formulacerta.app.br/v3#/atendimento` |
| Backend Fórmula Certa (homologação) | `https://api-stg.pharmaphusion.com.br` |
| SSO / OAuth2 | `https://sso-stg.pharmaphusion.com.br/connect/token` |
| Mensageria Moby (homologação) | `https://fate-mensageria-externa-api-stg.fagrontechnologies.com.br` |
| n8n | `https://n8nwhatsmed.medicinal.far.br` |
| Workflow do agente | `zQnNgEA9njeNXo9o` — "HOMOLOGACAO - Integracao Mensageria Moby" |

Tenant de homologação: `ddf73a58-36fb-4cac-a6c6-58d41bbde7cd`

---

## A API da mensageria NÃO atribui atendimento

Superfície completa do Swagger da Moby: apenas `POST /api/Mensagem/enviar` e o CRUD de `WebhookConfiguracao`. O `MensagemRequest` aceita `para`, `de`, `texto`, `provedor`, `tipoMensagem`, `produto`, `mediaUrl`, `template`, `dadosTemplate`, `localizacao` — **nenhum campo de atendente, setor ou fila**.

A mensageria é transporte. A atribuição mora no Fórmula Certa.

---

## A cadeia completa para atribuir

Quatro chamadas, todas autenticadas pelo SSO:

**1. Webhook entrega o contexto** — `Tenant`, `Filial`, `Para` (telefone do cliente).

**2. Resolver o atendimento**

```
POST https://api-stg.pharmaphusion.com.br/atendimentos/api/atendimentoSearch/listar
```

Corpo observado: `campoOrdenacao`, `dataInicial`, `dataFinal`, `atendenteIds[]`, `statusIds[]`.

Devolve o `atendimentoId` — confirmado indiretamente: a UI passa esse id na chamada seguinte, e só pode tê-lo obtido daqui.

**3. Escolher o destino**

```
GET https://api-stg.pharmaphusion.com.br/global/api/usuarioStatus/ListaUsuariosOnline
```

Retorna todos os atendentes com badge de online/offline. Apesar do nome, **não filtra por online** — transferir para alguém offline é permitido.

**4. Transferir**

```
PUT https://api-stg.pharmaphusion.com.br/atendimentos/api/atendimento/transfereAtendimento/{atendimentoId}

{
  "atendenteId":   "<guid do atendente>",
  "atendenteNome": "<nome do atendente>",
  "tenantId":      "<guid do tenant>"
}
```

O `{atendimentoId}` é um **ObjectId do Mongo** (ex.: `6aad9ee324227fb095b33ea4`) — não é o `idpedido` do Firebird.

Testado de verdade: atendimento transferido de Administrador para Integração Medicinal e revertido em seguida.

---

## Outros endpoints úteis

**Mensagens de um atendimento**

```
GET /atendimentos/api/mensagem
  ?clienteId= &campoOrdenacao= &ordenacaoAscendente=
  &tamanhoPagina= &paginaAtual= &marcarComoLida=
  &tenantId= &atendimentoId=
```

**Busca por telefone** — resolve sozinho o problema do nono dígito

```
GET /atendimentos/api/mensagem/VerificaJanelaConversacao
  ?filialId= &telefoneCliente= &telefoneClienteSemNonoDigito=
  &telefoneFarmacia= &tenantId=
```

**Perfil do cliente**

```
GET /clientes/api/cliente/obterDadosParaPerfil/{clienteId},{tenantId}
```

**Tempo real** — `POST /atendimentos/api/mensagemWebSocket/negotiate`, padrão Azure SignalR. Explica por que a transferência não apareceu na captura HTTP inicial. Abre a alternativa de o agente assinar o fluxo ao vivo em vez de depender de webhook.

**Outros observados:** `configuracaoFiltroAtendimento/{guid},{filialId}`, `FunilVendasConfiguracao/{filialId}`, `FunilVendasColuna/{filialId}`, `configuracaoMensagemPadronizada/listaTodosAtivos/{filialId},{tenantId}`.

---

## Duas limitações de projeto

**A transferência é para pessoa, não para setor.** O diálogo da UI só oferece atendentes individuais. O "encaminhar ao farmacêutico" do desenho do agente vira "encaminhar ao atendente X". O mapa setor → pessoa fica do lado do agente.

**O Swagger está quebrado.** `api-stg.pharmaphusion.com.br/atendimentos/swagger/v1/swagger.json` retorna erro de geração por colisão de `schemaId` entre `MensagemInterativa.Secao` e `ConfiguracaoMensagemPadronizadaLista+Secao`. Bug de build — vale reportar ao time do Fórmula Certa. Sem ele, toda integração depende de engenharia reversa como esta.

---

## Payloads do webhook (n8n)

Dois formatos distintos chegam no mesmo endpoint `POST /webhook/moby`, autenticados por header (`x-auth-moby-med`).

### Mensagem

```json
{
  "Canal": "WhatsApp",
  "Tenant": "ddf73a58-36fb-4cac-a6c6-58d41bbde7cd",
  "Filial": 1,
  "ClienteNome": "Ricardo Alberton",
  "De": "55INTEGRACAO",
  "Para": "4484014544",
  "Produto": "moby60",
  "Time": 1789993562,
  "Sequency": 0,
  "Localizacao": {},
  "MensagemEnviada": true
}
```

### Status de entrega

```json
{
  "AcompanhamentoId": "6aadae5d4c0a0cb507fe01f8",
  "Status": 5,
  "Descricao": "Sent",
  "DataRecebimento": "2026-09-18T21:34:25.033509Z",
  "Produto": "phusion",
  "Tenant": "ddf73a58-36fb-4cac-a6c6-58d41bbde7cd"
}
```

Nenhum dos dois traz o `atendimentoId` — por isso o passo 2 da cadeia é necessário.

---

## A ponte com o Firebird (para análise, não para operação)

O `AcompanhamentoId` do webhook é o elo com a base local. A `FC0M240` guarda esses mesmos ObjectIds em `ID_ACOMPANHAMENTO` (verificado: valores como `67c85156d45c6453febd25e8`):

```
AcompanhamentoId  →  FC0M240.ID_ACOMPANHAMENTO
                  →  FC0M240.IDMSG
                  →  FC0M200.ID
                  →  FC0M200.IDPEDIDO   (o ciclo de conversa)
                  →  FC0M000.ID         (o atendimento no ERP)
```

Útil para cruzar conversa com desfecho na análise histórica. **Não é necessário para transferir** — a rota via API resolve sozinha.

Hipótese ainda não verificada: `FC0M000.REGISTROPEDIDO` é `VARCHAR(36)` e comporta um ObjectId — pode guardar o id da nuvem, o que daria um atalho. Requer consulta ao Firebird.

---

## Arquitetura do agente já em produção (n8n)

Workflow "HOMOLOGACAO - Integracao Mensageria Moby":

- **Entrada:** Webhook POST → switch `Tipos Mensagem` (Texto / Áudio / Imagem)
- **Áudio** → subworkflow `MOBY - Tratamento Audio` (`R12axwOi5LjGj8Zf`)
- **Imagem** → `Analyze Image` → `Monta Mensagem da Imagem`
- **Agregação** → subworkflow `Tratamento Multiplas Mensagens` (`zxc61JBdY9zJvAhx`) — resolve o cliente que manda mensagens picadas
- **Agente:** `Monica V3.0 - GPT 5.5`, com `Postgres Chat Memory` e tool `Pega Token`
- **Guarda-humano:** switch `Verifica Filial e Sentido Cliente/Agente Humano` → `Busca Conversa Humano Andamento` → `Grava Conversa Tabela Auxiliar` → `Verifica Encerramento` → `Apaga Conversa em Andamento` / `Apaga Chat Histories`
- **Saída:** POST para `fate-mensageria-externa-api-stg.../api/Mensagem/enviar`

A lógica de "se há humano atendendo, o agente se cala" **já existe** — é a fronteira que a instrução de trabalho precisa respeitar, não reinventar.

---

## Pendências

1. Obter credenciais de client credentials no SSO para o n8n autenticar sem depender da sessão da UI.
2. Confirmar o formato exato da resposta do `listar` (nomes dos campos) para montar o nó no n8n.
3. Definir o mapa setor → atendente, já que a transferência é nominal.
4. Reportar o Swagger quebrado ao time do Fórmula Certa.
5. Avaliar se vale trocar o webhook pelo WebSocket para reduzir latência.
