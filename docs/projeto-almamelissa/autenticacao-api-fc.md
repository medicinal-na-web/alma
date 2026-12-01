# Autenticação na API do Fórmula Certa — o que falta exatamente

21/09/2026. Substitui a pendência 1 de `claude/api-formula-certa-moby.md` ("obter credenciais de client credentials"), que estava mal formulada.

---

## O teste

Workflow `TMP - Auth FC` (`zhRvmhZDHRK3Z7gB`) no n8nwhatsmed: Start → `Pega Token` (o nó do Diogenes, `SELECT get_api_token('pharmaphusion')`) → GET em `https://api-stg.pharmaphusion.com.br/global/api/usuarioStatus/ListaUsuariosOnline` com `Authorization: Bearer <token>`.

Resposta:

```
HTTP 401 Unauthorized
www-authenticate: Bearer error="invalid_token",
  error_description="The audience 'fate_mensageria_externa' is invalid"
```

## O que isso significa

O token **não é inválido**. É um JWT legítimo, emitido pelo mesmo `sso-stg.pharmaphusion.com.br`, com assinatura aceita. A API de atendimentos rejeita por **audience**: o token foi emitido para `fate_mensageria_externa` (a Moby) e não carrega a audience da API do Fórmula Certa.

Três conclusões:

1. **Já existe um fluxo client_credentials funcionando** entre o n8n e o SSO da Fagron. Não é preciso criar nada do zero.
2. **Não é preciso novo client, nem novo secret, nem usuário de serviço, nem RPA.** O n8n já tem uma credencial válida.
3. O que falta é **um ajuste de configuração no client existente**: incluir a audience/scope da API de atendimentos nos escopos permitidos.

Em IdentityServer, é acrescentar o `ApiScope` da API de atendimentos ao `AllowedScopes` do client que a função `get_api_token` usa. Mudança de uma linha.

O `/.well-known/openid-configuration` confirma que o servidor suporta `client_credentials`, `password`, `authorization_code`, `refresh_token`, `implicit` e `device_code`. `scopes_supported` lista apenas `openid`, `profile`, `offline_access` — as audiences de API não aparecem no discovery, então o nome exato da audience de atendimentos precisa vir da Fagron.

## O pedido correto

> No client que a função `get_api_token('pharmaphusion')` usa, incluir a audience/scope da API de atendimentos do Fórmula Certa (`api-stg.pharmaphusion.com.br`) nos escopos permitidos — hoje o token sai só com `fate_mensageria_externa`. Homologação, tenant `ddf73a58-36fb-4cac-a6c6-58d41bbde7cd`.

Escopo mínimo de uso: `atendimentoSearch/listar` (leitura), `usuarioStatus/ListaUsuariosOnline` (leitura), `atendimento/transfereAtendimento` (escrita).

Como o SSO e as APIs são da Fagron, provavelmente é uma solicitação que o Diogenes escala para lá.

## Ressalva de projeto

Errar o destinatário é reversível — o vendedor redireciona. O que **não** é reversível do mesmo jeito é transferir um atendimento que já está na mão de um humano: quebra a conversa na frente do cliente.

A transferência automática fica **atrás da guarda-humano que já existe no workflow** (`Verifica Filial e Sentido Cliente/Agente Humano` → `Busca Conversa Humano Andamento`). Condições para disparar: rota definida, mensagem é receita, nenhum humano no ciclo.
