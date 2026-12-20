# Supabase self-hosted via MCP — setup completo

Registro do que foi necessário para conectar o Supabase self-hosted (community, Docker) da rede interna ao Claude.
Data: 15/08/2026 · Máquina: MacBook-Neo-de-Ricardo

---

## Panorama

| Item | Valor |
|---|---|
| Servidor Supabase self-hosted | `192.168.0.202:8000` |
| Endpoint MCP | `http://192.168.0.202:8000/mcp` |
| Versão do MCP server | `supabase 0.7.0` |
| Servidor Firebird (relacionado) | `192.168.0.207:3050` |
| Mac na LAN local | `192.168.1.29` (rede **diferente** do servidor) |
| Mac quando na VPN | `10.2.237.5` — interface `utun8`, gateway `10.2.237.1` |
| Admin do servidor | Diogenes |

**Ponto central:** o Mac e o servidor estão em sub-redes distintas (`192.168.1.x` vs `192.168.0.x`). Só existe rota **com a VPN conectada**. Sem VPN, tudo falha com timeout.

---

## Por que conector personalizado NÃO funciona

Conectores personalizados do Claude são discados a partir dos servidores da Anthropic, na nuvem. Eles não têm rota nenhuma para um IP privado da rede interna. O sandbox onde as sessões do Cowork rodam também não.

O caminho correto é registrar como **MCP local no app Claude desktop** — o app roda no Mac, que (com VPN) alcança o servidor, e as ferramentas chegam nas sessões pela ponte do dispositivo, aparecendo como `mcp__remote-devices__supabase-local__*`. Mesmo mecanismo já usado pelo `mcp-firebird`.

---

## Os quatro elos da corrente

Se algo parar de funcionar, verifique nesta ordem — cada elo depende do anterior.

### 1. VPN conectada

```sh
route get 192.168.0.202     # deve mostrar interface utun8
nc -vz 192.168.0.202 8000   # deve retornar "succeeded"
```

Para descobrir o IP atual na VPN (`ipconfig getifaddr` NÃO funciona em interface utun — é ponto-a-ponto, sem broadcast):

```sh
ifconfig utun8 | grep "inet "
# inet 10.2.237.5 --> 10.2.237.1
```

### 2. Rota /mcp liberada no Kong

Por padrão o Supabase self-hosted **bloqueia todas as conexões** ao `/mcp`. No servidor, em `./volumes/api/kong.yml`, seção `- name: mcp`:

- comentar o bloco `request-termination`
- descomentar tudo a partir de `- name: cors`, incluindo o `deny: []`
- adicionar a faixa da VPN no `allow` (faixa, não IP solto — o endereço muda a cada reconexão)

```yaml
      - name: cors
      - name: ip-restriction
        config:
          allow:
            - 127.0.0.1
            - ::1
            - 10.2.237.0/24
          deny: []
```

Indentação precisa ficar intacta (YAML). Depois: `docker compose restart kong`.

Se o stack usar Envoy, o arquivo é `./volumes/api/envoy/lds.template.yaml`, bloco `rbac`.

**Teste do elo 2:**

```sh
curl http://192.168.0.202:8000/mcp -X POST \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "MCP-Protocol-Version: 2025-06-18" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{"elicitation":{}},"clientInfo":{"name":"test","version":"1.0.0"}}}'
```

- JSON com `serverInfo` → OK
- `403 Access is forbidden` → IP da allow list errado
- `404` → rota `/mcp` não existe nessa versão do stack; precisa atualizar
- timeout → problema de rota/VPN (elo 1)

### 3. Senha do supabase_read_only_user

**Bug conhecido e aberto do self-hosted** ([supabase/supabase#39961](https://github.com/supabase/supabase/issues/39961)). O MCP executa consultas por um usuário Postgres somente-leitura que fica sem senha na instalação Docker — ou com senha antiga, se o `POSTGRES_PASSWORD` do `.env` foi trocado após a inicialização do banco.

Sintoma: a conexão MCP funciona, mas qualquer consulta retorna
`password authentication failed for user "supabase_read_only_user"`.

Correção, no servidor (senha = valor de `POSTGRES_PASSWORD` do `.env`):

```sh
docker exec -it supabase-db psql -U postgres \
  -c "ALTER USER supabase_read_only_user WITH PASSWORD 'SENHA';"
```

Se o role não existir:

```sh
docker exec -it supabase-db psql -U postgres \
  -c "CREATE USER supabase_read_only_user WITH PASSWORD 'SENHA'; GRANT pg_read_all_data TO supabase_read_only_user;"
```

Não precisa reiniciar nada — a próxima consulta já usa a senha nova.

### 4. Entrada no config do Claude desktop

`~/Library/Application Support/Claude/claude_desktop_config.json`, dentro de `"mcpServers"`:

```json
"supabase-local": {
  "command": "npx",
  "args": [
    "-y",
    "mcp-remote",
    "http://192.168.0.202:8000/mcp",
    "--allow-http"
  ]
}
```

O `--allow-http` é obrigatório (URL não é HTTPS).

Validar antes de reiniciar — vírgula fora do lugar faz o app ignorar o arquivo inteiro e derruba também o `mcp-firebird`:

```sh
python3 -m json.tool ~/Library/Application\ Support/Claude/claude_desktop_config.json > /dev/null && echo OK
```

Depois **⌘Q e reabrir** o app (fechar a janela não basta), com a VPN já conectada.

Diagnóstico manual, se não aparecer:

```sh
npx -y mcp-remote http://192.168.0.202:8000/mcp --allow-http
tail -50 ~/Library/Logs/Claude/mcp-server-supabase-local.log
```

---

## Limitação conhecida em uso

`list_tables`, `list_extensions` e demais ferramentas de introspecção **dão timeout aos 60s**. A consulta do pg-meta é pesada e o caminho VPN → Kong → pg-meta é lento demais.

**Contorno:** usar `execute_sql` com SQL direto. Funciona normalmente. Exemplo para listar tabelas:

```sql
select table_schema, table_name
from information_schema.tables
where table_schema not in ('pg_catalog','information_schema')
order by table_schema, table_name
```

---

## Estado do banco em 15/08/2026

Schema `public`:

- `fc03000`
- `fc0m200`
- `n8n_sync_control`
- `teste`

Schemas de sistema presentes e íntegros: `auth`, `storage`, `realtime`, `_realtime`, `vault`, `supabase_functions`, `net`, `extensions`.

Os nomes `fc03000` / `fc0m200` sugerem espelhamento de tabelas do Firebird (`192.168.0.207`), com `n8n_sync_control` controlando um pipeline de sincronização via n8n.

---

## Segurança

O MCP self-hosted **não tem autenticação OAuth**. Uma vez liberado no Kong, qualquer um que alcance aquele IP:porta usa as ferramentas. Manter restrito à VPN/LAN e **nunca** expor essa porta para a internet.

---

## Referências

- [Enabling MCP Server Access — Supabase Docs](https://supabase.com/docs/guides/self-hosting/enable-mcp)
- [Issue #39961 — supabase_read_only_user auth failed](https://github.com/supabase/supabase/issues/39961)
- [Issue #18836 — senhas de roles não definidas em instância Docker nova](https://github.com/supabase/supabase/issues/18836)
