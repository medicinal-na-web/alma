# Webhook Moby - Producao — leitura e coletor de mensagens

**Atualizado:** 21/11/2026 · **Fonte:** n8n WHATSMED (versão publicada, execuções reais) e banco `whatsapp_chats`

## Restrições definidas pelo Ricardo (21/11)

- O `Webhook Moby - Producao` **não pode ser alterado**.
- **Ainda não se pode responder aos clientes.** Qualquer teste da Monica sobre a produção é só registro.
- Guarda das mensagens: **90 dias**.

## O fluxo de produção

| | |
|---|---|
| workflow | `Webhook Moby - Producao` (`GGlYLed9O0iIgjVC`) |
| instância | https://n8nwhatsmed.medicinal.far.br |
| webhook | `POST /webhook/mobyprod`, sem autenticação |
| versão | rascunho e publicado diferem só na posição de um nó; lógica idêntica |

`Webhook → Filtra Phusion → Grava Cliente x Numero`. Grava apenas o vínculo cliente × número em `public.cliente_numero_entrada` (via `registra_contato_moby`). **O texto da mensagem não é gravado pelo fluxo.**

**Correção:** o histórico de execuções só tinha eventos desde ~07h30 de 21/11. As ~11 mil execuções vistas eram todas desse dia, não desde 05/11. Ritmo medido: ~3.000 execuções por hora num sábado de manhã.

## Formato do evento

Campos: `Canal`, `Tenant`, `Filial`, `De`, `Para`, `Texto`, `Time` (epoch s), `Sequency`, `Localizacao`, `MensagemEnviada`, e conforme o caso `AcompanhamentoId` (wamid), `UserId`, `ClienteNome`, `Produto`, `CanalParticularidade`, `Anexos`, `MensagemCitada`, `Reacao`.

- **Cada mensagem chega em duas cópias.** A `Produto: moby60` traz um lado como `55INTEGRACAO` e é descartada pelo filtro. A outra passa.
- Mensagem de cliente vem com `Produto: phusion`. Mensagem de atendente vem **sem** `Produto` na maioria (477 de 589) e como `phusion` no resto.
- **Anexos:** `Anexos` é uma lista de `{Tipo, Url, Thumbnail?}`. Tipos vistos: `Imagem`, `Audio`, `Arquivo`. A legenda vem em `Texto` no mesmo evento.

## Qualidade, contra a leitura antiga (FC0M200)

| ponto | antes | agora |
|---|---|---|
| acentuação | U+FFFD, irrecuperável | íntegra (0 quebrados em 1.016) |
| direção | inferida por `cdfunop` | explícita em `MensagemEnviada` |
| atraso | espelho parado | ~1 s |

## Coletor (criado em 21/11)

| peça | id / nome |
|---|---|
| fluxo | `ALMA - Coletor de mensagens Moby (somente leitura do historico)` (`QafFUJp5u0u6ESDm`), **publicado** |
| tabela | `public.moby_mensagens` (banco `whatsapp_chats`, credencial `Postgres N8N Producao`) |
| estado | `public.moby_coletor_estado` (linha única) |
| credencial | `n8n API` criada pelo Ricardo, usada só no nó `Busca pagina do historico` |

Como funciona:

- A cada 5 min lê o histórico de execuções do fluxo de produção pela API pública do n8n (`/api/v1/executions?workflowId=…&includeData=true&limit=250`), no máximo 12 páginas por rodada.
- Aplica o mesmo filtro da produção e grava com `ON CONFLICT (execucao_id) DO NOTHING`.
- Desce do topo até o que já foi coletado (`topo_id`). Se não terminar em 12 páginas, guarda o cursor e a rodada seguinte continua.
- Execução ainda aberta na hora da leitura fica para a rodada seguinte.
- Limpeza diária às 03h17 de linhas com `enviado_em` há mais de 90 dias.
- `saveDataSuccessExecution: none` e timeout de 240 s.

Colunas de `moby_mensagens`: `execucao_id` (PK), `recebido_em`, `enviado_em`, `sentido` (`cliente`/`atendente`), `fone_cliente`, `chave_cliente` (`normaliza_fone_br`), `numero_empresa`, `nome_cliente`, `texto`, `acompanhamento_id`, `canal`, `produto`, `filial`, `bruto` (evento completo), `gravado_em`.

### Primeira rodada (manual, 12h17)

12 páginas em 10 s. 1.016 mensagens de 3.000 execuções: 427 de cliente, 589 de atendente, 306 clientes distintos, 5 números da farmácia. 125 com anexo (91 imagens, 21 áudios, 13 arquivos), 52 delas com legenda. Nenhum `acompanhamento_id` repetido.

## Pendências

1. **Monica Sombra**: cópia do `BATERIA - Sandbox Monica` sem a transferência do Phusion de homologação, com memória e tabelas próprias, gravando a resposta em tabela. Ler de `moby_mensagens`, começar por texto e por amostra.
2. **Url dos anexos**: verificar se o link é público, por quanto tempo vale e se precisa de autenticação.
3. **Webhook de produção sem autenticação**: o cabeçalho `x-auth-api` chega com valor de exemplo e não é validado. Fora do nosso alcance enquanto o fluxo não puder ser alterado.
4. **Acesso à tabela**: hoje qualquer usuário do banco `whatsapp_chats` lê as mensagens.
5. Fluxos auxiliares inativos a arquivar: `ALMA - Explorador Postgres` (`g2wC36kfSokVfFJG`) e `ALMA - Cria tabelas do coletor Moby` (`kOREoWMNoSoO0vVI`).
