# ALMA / Mônica — documento de passagem

Gerado em 28/11/2026 a partir da conversa de trabalho no claude.ai (projeto "AlmaMelissa"), dos documentos do projeto e da leitura dos fluxos no n8n nessa data. Quem ler este arquivo não tem acesso àquela conversa.

Convenções:

- **PRODUÇÃO** = roda sobre clientes reais. **TESTE** = sombra/sandbox, nada chega ao cliente. **IDEIA** = não construído.
- "a confirmar" = não foi verificado; a lista completa está na última seção.
- Este arquivo não traz segredos nem dados de clientes. Credenciais aparecem só pelo nome que têm no n8n.

---

## 1. Objetivo

**ALMA** é o nome do conjunto de fluxos de apoio (prefixo `ALMA -` no n8n) que leem as mensagens reais do WhatsApp da Medicinal Farmácia de Manipulação, preparam dados e alimentam a agente em modo de teste. **Mônica** (nos fluxos, "Monica") é a agente de IA de atendimento por WhatsApp.

Problema que resolvem: o primeiro atendimento é lento (primeira reação humana com mediana de 19 min e p90 de 94 min numa amostra de 2,5 dias) e a distribuição das conversas entre vendedores é manual. A Mônica deve fazer a triagem (entender o pedido, identificar o vendedor certo) e depois conduzir a conversa como se fosse o próprio vendedor até os pontos que exigem ação humana (enviar orçamento, enviar link de pagamento).

Estado em 28/11/2026:

- **Nada é enviado a clientes pela Mônica do atendimento Moby.** Restrição do Ricardo (21/11): "esse fluxo nao pode ser alterado e nao podemos repsonder aos clientes ainda".
- A Mônica roda só em **sombra**: para cada conversa nova, o fluxo de triagem pede a resposta ao Sandbox e grava em tabela. O Ricardo avalia num painel e escreve correções, que viram revisão do prompt.
- **Piloto pretendido:** atendimentos da vendedora Nicole Betiati da Silva (CDFUN 5033 no ERP). No código, a lista `PILOTO` do nó `Define atendente` contém só a Nicole (a confirmar lendo o nó). Em sombra, com `AvaliaTudo`, a Mônica responde a todas as conversas, de qualquer vendedor.
- Existe um fluxo antigo de homologação que envia de verdade, mas só pelo número de homologação (seção 2).

O estado acima mudou depois de 28/11. Visto no n8n em 20/12/2026 (só leitura), junto com as seções 7 e 8:

- **Existe Mônica que envia ao cliente:** `ALMA - Monica em producao (ENVIA ao cliente)` (`a8cSaRYDngfmo9W9`, decisão de 03/12) está **ativo**, mas só envia quando o interruptor `monica_config.modo` está em `teste` ou `producao`. O último registro (14/12) é "interruptor desligado"; o valor atual não foi lido em 20/12.
- `ALMA - Execucao em producao da triagem` (botão do painel, 02/12), `ALMA - Numero do atendimento de cada conversa` e `ALMA - Link de pagamento TESTE` estão **inativos**.
- A triagem em sombra, o coletor, os dados de destino e o painel da Mônica em produção seguem ativos.

---

## 2. Mapa dos fluxos no n8n

Todos os fluxos abaixo estão na instância **n8n WhatsMed** (`https://n8nwhatsmed.medicinal.far.br`). Não encontrei fluxo da ALMA/Mônica em outra instância. Existem outras instâncias da empresa (`n8nbmmed.medicinal.far.br`, usada por outras frentes, e `n8nintemed.medicinal.far.br`), fora do escopo deste trabalho.

Regra do n8n que já causou confusão: editar um fluxo altera o **rascunho**; só vale depois de **publicar**.

### 2.1 Fluxos principais

| Fluxo (nome exato) | Id | Ativo | Gatilho | O que faz | Lê | Grava | Envia ao cliente? |
|---|---|---|---|---|---|---|---|
| `Webhook Moby - Producao` | `GGlYLed9O0iIgjVC` | sim | webhook `POST /webhook/mobyprod` | PRODUÇÃO. Recebe todos os eventos reais da Mensageria Moby. `Webhook → Filtra Phusion → Grava Cliente x Numero`. **Não pode ser alterado.** | evento da Moby | `public.cliente_numero_entrada` (via função `registra_contato_moby`); não grava o texto | não |
| `ALMA - Coletor de mensagens Moby (somente leitura do historico)` | `QafFUJp5u0u6ESDm` | sim | agenda: a cada 5 min; limpeza diária 03h17 | TESTE. Lê o **histórico de execuções** do fluxo de produção pela API pública do n8n e copia cada mensagem. Não toca no fluxo de produção | API do n8n (credencial `n8n API`) | `public.moby_mensagens`, `public.moby_coletor_estado` | não |
| `ALMA - Triagem das novas conversas (nao envia nada)` | `3Kue2ovvmjfFZKdQ` | sim | agenda `A cada 3 minutos`; manual `Painel`; webhook `Avaliacao` (`/webhook/triagem-avaliacao`, credencial `Autenticacao Integracao Moby`) | TESTE. Seleciona conversas novas, chama o Sandbox em sombra, grava destino e resposta. `Painel` devolve os dados do painel. `Avaliacao` grava marca/correção e "refazer" | `moby_mensagens`, `fc_atendimento_atendente`, `rot_prescritores`, `rot_canais` | `triagem_conversas`; apaga sessões em `n8n_bateria_chat_histories` ao refazer | não |
| `BATERIA - Sandbox Monica` | `uMTn0Fw9ZqLY2O4Z` | sim | webhook `POST /webhook/bateria-moby` (credencial `Autenticacao Integracao Moby`); `GET` no mesmo caminho | TESTE. **É a Mônica atual.** Lê anexo, define atendente, monta avisos, chama o agente, extrai marcadores e devolve a resposta a quem chamou | corpo do evento; `fc_atendimento_atendente`; `rot_prescritores`; `rot_canais`; `pcp_pedido`; `conversas_whatsapp_moby` | `n8n_bateria_chat_histories` (memória); planilha de baterias quando não é sombra | **não** (não tem nó de envio) |
| `ALMA - Dados de destino da Monica (historico do ERP e planilhas)` | `Gs4YmtKlS5LVhkSb` | sim | 3 agendas: `De hora em hora`, `A cada 5 minutos`, `A cada 5 minutos (PCP)`; `Gatilho manual` | TESTE (só leitura no ERP). Copia para o Postgres o que a Mônica consulta | Firebird (`Firebird PRODUCAO`); 2 planilhas Google; `moby_mensagens`; `triagem_conversas` | `fc_atendimento_atendente`, `rot_prescritores`, `rot_canais`, `pcp_pedido` | não |
| `ALMA - Ponte Moby para Monica Sombra (nao envia nada)` | `neDxHFDpVBiW49bm` | **não** (pausada desde 23/11) | agenda a cada 3 min | TESTE, substituído pela triagem. Entregava ao Sandbox cada lote de cliente, com a conversa real como memória | `moby_mensagens` via `moby_lotes()` | `monica_sombra`, `monica_sombra_eventos` | não |
| `HOMOLOGACAO - Integracao Mensageria Moby` | `zQnNgEA9njeNXo9o` | sim | webhook `POST /webhook/moby` (credencial `Autenticacao Integracao Moby`) | HOMOLOGAÇÃO. Mesmo esqueleto do Sandbox, com **prompt antigo** ("Aqui é a Medicinal", marcador só `[[ROTA]]`), visão GPT-4o, sem PDF | evento da Moby de homologação; Firebird `Firebird MOBY HOMOLOGA`; `conversas_whatsapp_moby` | `n8n_moby_chat_histories`, `conversas_whatsapp_moby` | **sim, em homologação**: `POST .../api/Mensagem/enviar` no host `fate-mensageria-externa-api-stg.fagrontechnologies.com.br`, remetente fixo `554491127450` |
| `HOMOLOGACAO - PRINCIPAL - Atendimento Monica 3.0` | `HGkrtUyVkTkYEpxx` | sim | webhook `POST /webhook/whatsconn` (API da Meta) + `GET` de verificação | **Outro produto**: canal de rastreio/entrega pela API oficial da Meta, com transbordo para o Chatwoot. Prompt próprio ("Mônica, assistente virtual", categorias A a E) | webhook da Meta; `conversas_whatsapp_chatwoot` | memória Postgres; ocorrências; log no Nextcloud Talk | **sim**: nó WhatsApp do n8n (credencial `WhatsApp Rastreio`) e Chatwoot. Se este fluxo atende clientes reais hoje: a confirmar |

Atenção de segurança no `HOMOLOGACAO - PRINCIPAL`: há um token de verificação da Meta escrito dentro de um nó Code (`Verifica Token`) e um token de sala nos nós do Nextcloud. Não foram copiados aqui; convém movê-los para credenciais.

### 2.2 Subfluxos e auxiliares

| Fluxo | Id | Ativo | Papel |
|---|---|---|---|
| `HOMOLOGACAO - Tratamento Multiplas Mensagens` | `zxc61JBdY9zJvAhx` | sim | junta mensagens de texto picadas. Chamado pela homologação Moby e pelo PRINCIPAL. O Sandbox chama o id `xMioMHPi90S7e7NK` (rótulo em cache aponta para este fluxo; provavelmente uma cópia de bateria, a confirmar) |
| `HOMOLOGACAO - MOBY - Tratamento Audio` | `R12axwOi5LjGj8Zf` | sim | transcrição de áudio na homologação Moby |
| `BATERIA - Tratamento Audio` | `9el2zlWEZY8I31Ng` | sim | transcrição de áudio chamada pelo Sandbox |
| `HOMOLOGACAO - Tratamento Audio` | `ViIlI8PicS4J5PWJ` | sim | áudio do PRINCIPAL (Meta) |
| `HOMOLOGACAO - Tratamento Imagem` | `TZsk6WjS3vKrV1Jc` | sim | imagem do PRINCIPAL (a confirmar quem chama) |
| `Tratamento Retorno Mensagens MOBY` | `J94gYsZKdfDLfdpI` | sim | não analisado (a confirmar) |
| `HOMOLOGACAO - Verifica Status e Duplicidade (POSTGRES)` | `aHaR63qyDv5zuYyr` | a confirmar | chamado pelo PRINCIPAL |
| `HOMOLOGACAO - Debounce Imagens` / `Polling Chatwoot ID` / `Criacao Primeiro Chat` / `Envio Mensagem Agente Chatwoot` / `Envio Imagem Chatwoot` | `1A1gI7x1bYARg4Kj` / `KBbxJQmqVXiYjoBp` / `k9zhEokiV6V2B5hH` / `8gKJDAfPOKZER19S` / `BkHA19PIrNpbcfbU` | a confirmar | subfluxos do PRINCIPAL (Chatwoot) |
| `ALMA - Cria tabelas do coletor e da sombra (uma vez, inativo)` | `kOREoWMNoSoO0vVI` | não | criação inicial de tabelas |
| `ALMA - Explorador Postgres (somente leitura, inativo)` | `g2wC36kfSokVfFJG` | não | consultas de leitura manuais |
| `ALMA - Analise do comportamento dos vendedores (so leitura, nao envia nada)` | `12KA6GFaZZfJi27X` | não | gatilho manual; nós `Parte 1 - conversas` e `Parte 2 - pos-orcamento`, com métricas agregadas por vendedor (`moby_mensagens` × `fc_atendimento_atendente`). Atenção: `fc_atendimento_atendente.primeiro_item` só tem a data (00h); case por data. Resultado em [docs/analise-comportamento-vendedores-2026-12-05.md](docs/analise-comportamento-vendedores-2026-12-05.md) |
| `BATERIA - Replay Monica (copia do PRINCIPAL, sem envio)` | `o6M5zxIJbonTQOnS` | não | baterias antigas |
| `Site Medicinal - Teste envio Fagron producao ...` (vários) | `lmJXpIWOtuFZFZVr`, `GoOaVcDsJaVT4GkJ`, `ZN3q5oLKqSqNMkMH` e outros | não | testes manuais de login e envio pela Mensageria de **produção** (de outra frente). São a única referência do endpoint de produção |
| `RECOMPRA - Disparo dos lembretes (Moby 8401-4552)` | `ou9sSIqik8Xf6ZNz` | não | modo `simulado`; URL de envio vazia. Ver seção 10 |
| `RECOMPRA - Respostas aos botoes (Moby 8401-4552)` | `v225ys2ShJR0X7oN` | não | lê `moby_mensagens` do número 554484014552. Ver seção 10 |
| `RECOMPRA - Explorador numeros Moby (somente leitura)` | `spJHt0Ml4YuABWYX` | não | lista os números da empresa em `moby_mensagens` |

### 2.3 Caminho dentro do `BATERIA - Sandbox Monica` (versão publicada `58c79675-8740-4560-8d37-001e8f5ac036`, 26/11)

```
Webhook POST
 ├─ Verifica Encerramento → Apaga Conversa em Andamento → Apaga Chat Histories
 └─ Verifica Filial e Sentido Cliente/Agente Humano
      → Ajusta Pesquisa Cliente|Agente → Busca Conversa Humano Andamento → Verifica a Existencia → Switch
           ├─ (MensagemEnviada = true) Seleciona Ultima Conversa Andamento [Firebird homologação] → Grava Conversa Tabela Auxiliar
           └─ (MensagemEnviada = false) Tipos Mensagem
                ├─ Texto  → Tratamento Multiplas Mensagens ─┐
                ├─ Audio  → Tratamento Audio ───────────────┤
                └─ Imagem/Arquivo → Anexo em Binario → E PDF?
                       ├─ PDF: Extrai Texto PDF → Modelo PDF (OpenAI) ─┐
                       └─ imagem: Prompt Imagem → Analisa Imagem Gemini ┴→ Normaliza Visao → Corrige Confianca
                                                   → Monta Mensagem da Imagem → Anexa Prescritor ─┤
                                                                                                 ▼
 Retorno Mensagem → Historico do cliente → Le planilha de prescritores → Le planilha de canais
   → Define atendente → Conversa anterior → Prazo fora do horario
   → Situacao do pedido (PCP) → Aviso da situacao do pedido → Atendimento do piloto?
        ├─ sim: Instrucoes de conducao → Monica V3.0 - GPT 5.5 → Extrai Rota → E sombra?
        │                                                         ├─ sim: Resposta Sombra (devolve a quem chamou)
        │                                                         └─ não: Grava Resultado (planilha de baterias)
        └─ não: Fora do piloto
```

Modelos e credenciais: agente `gpt-5.5` (`OpenAI_atendimentomedicinal.net`); visão `Gemini_atendimentomedicinal.net`; PDF via OpenAI; memória `Postgres N8N Producao`. Nós soltos, sem ligação: `Analyze image`, `FC - ...` (transferência de atendimento, apontando para a API de homologação do Fórmula Certa), `Roteamento - Prescritores`, `Roteamento - Canais`.

Guarda-humano herdada (vale também na homologação): se existe registro em `conversas_whatsapp_moby` para o par cliente×número, o fluxo para e o agente não responde. O registro é criado quando a farmácia manda mensagem e apagado no evento de encerramento. No Sandbox isso consulta o Firebird de **homologação**; efeito prático sobre a sombra: a confirmar.

---

## 3. Dados

### 3.1 Postgres — banco `whatsapp_chats`, credencial `Postgres N8N Producao`

| Tabela / objeto | Para que serve | Origem |
|---|---|---|
| `moby_mensagens` | toda mensagem real (cliente e farmácia): `execucao_id` (PK), `enviado_em`, `sentido` (`cliente`/`atendente`), `fone_cliente`, `chave_cliente`, `numero_empresa`, `nome_cliente`, `texto`, `produto`, `filial`, `bruto` (evento completo). Guarda de 90 dias | coletor |
| `moby_coletor_estado` | linha única com o cursor do coletor | coletor |
| `triagem_conversas` | uma linha por conversa nova: evento enviado, `situacao` (`pendente`, `classificado`, `erro`, `sem_conteudo`), destino, regra, `monica_resposta`, `monica_acao`, `monica_nota`, `avaliada`, `correcao` | triagem |
| `n8n_bateria_chat_histories` | memória do agente no Sandbox, chave `De_Para` | Sandbox |
| `n8n_moby_chat_histories` | memória do agente na homologação Moby | homologação |
| `conversas_whatsapp_moby` | guarda-humano: `id`, `phone_client` (`De_Para`) | Sandbox e homologação |
| `conversas_whatsapp_chatwoot` | conversas do canal Meta/Chatwoot | PRINCIPAL |
| `fc_atendimento_atendente` | atendimento × funcionário que fez o orçamento (`cdfunre`, `nome`, datas, `chave_cliente`). Dá o "último atendimento" | Firebird **produção**, de hora em hora |
| `rot_prescritores` | cópia da planilha Prescritores x Atendentes | planilha, a cada 5 min |
| `rot_canais` | cópia da planilha Canais x Atendentes | planilha, a cada 5 min |
| `pcp_pedido` | situação de produção do último pedido por telefone: `chave_cliente` (PK), `consultado_em`, `tem_pedido`, `pedido_em`, `requisicoes`, `n_digitos`, `n_prontos`, `digitos` (jsonb), `prometido_para`, `prometido_valido` | Firebird **produção**, a cada 5 min, só telefones que escreveram nos últimos 20 min |
| `cliente_numero_entrada` | vínculo cliente × número | fluxo de produção |
| `monica_sombra`, `monica_sombra_eventos`, visão `monica_sombra_ciclo` | sombra antiga por lotes (parada desde 23/11) | ponte |
| `conv_ciclos`, `conv_linha` | retrato de ciclos e lotes do número final 8871 (carga de 23/11; não se atualiza) | funções `moby_v2_msgs`, `moby_v2_carga` |
| funções | `normaliza_fone_br(text)` (chave do cliente, resolve nono dígito), `moby_lotes(timestamptz)`, `registra_contato_moby`, `get_api_token(text)` | — |

Há ainda uma Data Table do n8n (`site_medicinal_fagron_login_prod`) com os dados de login de produção da Mensageria, usada só pelos testes "Site Medicinal". Conteúdo não lido.

### 3.2 Supabase "FormulaCerta" (credencial `Supabase FormulaCerta`)

Tabelas `recompra_*` e funções `recompra_fila`, `recompra_registra_envio`, `recompra_registra_respostas`. Pertencem à frente de recompra; não foram lidas neste trabalho.

### 3.3 Firebird (ERP Fórmula Certa)

| Credencial n8n | Uso |
|---|---|
| `Firebird PRODUCAO` | leituras do fluxo `ALMA - Dados de destino` (histórico de orçamentos e PCP) |
| `Firebird MOBY HOMOLOGA` | guarda-humano no Sandbox e na homologação |
| `Firebird account 2` | réplica de produção (`ALTERDB.IB`), usada em baterias antigas |

Cadeias validadas:

- atendente do atendimento: `FC0M000.ID` → `FC0M100.IDPEDIDO` (`CDFILO, NRORC, SERIEO`) → `FC15100` → `CDFUNRE` → `FC08000.NOMEFUN`;
- produção: `FC0M000` (telefone em `NRDDDFAXWEB`+`NRFAXWEB`) → `FC0M100` → `FC12100` (`NRRQU, SERIER, DTCAD, DTRET`) → `FC12500` (movimentos do PCP) → `FC12540` (etapas).
- **mensagem do WhatsApp → atendimento → pedido** (validado em 02/10, ver [`docs/projeto-almamelissa/correlacao-mensagens-imagens-orcamentos.md`](docs/projeto-almamelissa/correlacao-mensagens-imagens-orcamentos.md)): `AcompanhamentoId` do evento Moby (o `wamid…`) = `MensagemProvedorId` dentro de `FC0M220.MENSAGEMORIGINAL` → `FC0M220.IDPEDIDO` = `FC0M000.ID` (o atendimento, que nasce com "Um novo atendimento canal WhatsApp foi iniciado") → `FC0M000.NRPEDIDO` (número do pedido, um por atendimento) → `FC0M100.IDPEDIDO` → `NRORC`. O `FC0M220` guarda só cerca de 3 semanas e o wamid fica dentro de um texto JSON, sem índice: ler por faixa de `ID` recente, em fluxo agendado. Atendimento dura em média 3 a 4 dias; 39% sem orçamento. Ainda não implementado: é o caminho para agrupar as conversas do painel por pedido (pedido do Ricardo, 28/11).

Cuidados: o nó Firebird já travou em execuções disparadas por **webhook**; em execuções agendadas funciona. Por isso tudo que a Mônica precisa do ERP é copiado para o Postgres por fluxo agendado, e o Sandbox lê só o Postgres. Consultas sem índice já degradaram o ERP; usar sempre os índices.

### 3.4 Planilhas Google (credencial `Google Sheets account`)

| Planilha | Para que serve |
|---|---|
| `Prescritores x Atendentes` | prescritor → vendedor exclusivo. Colunas: prescritor, crm, uf_crm, canal, atendente, ativo, observacao |
| `Canais x Atendentes` | especialidade ou parceria → vendedor. Colunas: canal, tipo, atendente, ativo, observacao. Em 26/11: Dermatologia→Matheus; Ginecologia→Luana; Pediatria, Urologia, Gastro, Reumato, Kit Colonoscopia→Ariadine; Mais Cabello→Nicole; Nutricionistas→Junior; Ortopedistas→Joao; Regiao 67→Camila |
| planilha de baterias | resultado das baterias antigas do Sandbox (nó `Grava Resultado`) |

Os ids das planilhas estão nos nós `Planilha de prescritores` e `Planilha de canais` do fluxo `Gs4YmtKlS5LVhkSb`. O Ricardo ajusta essas planilhas sempre que troca o vendedor de um canal; o efeito chega à Mônica em até 5 minutos.

---

## 4. A Mônica

### 4.1 Prompt

- **Onde fica:** no `BATERIA - Sandbox Monica`. O prompt de sistema está no nó `Monica V3.0 - GPT 5.5` ("Instrução de trabalho — Agente de IA no atendimento", **versão 1.9**, cerca de 27,6 mil caracteres). A **seção 0** fica separada, no nó `Instrucoes de conducao` (campo `secao0`, **versão 1.9.6**, 22.969 caracteres). Não há cópia versionada fora do n8n; a fonte da verdade é o n8n.
- **Seções do prompt 1.9:** 1 Identidade e escopo · 2 Como ler o ciclo · 3 Classificação de intenção (3.1 dose implausível) · 4 Gatilhos de tempo A a E · 5 O que resolver, encaminhar, conduzir · 6 Fronteiras absolutas · 7 Tom e forma · 8 Formato de saída · 9 Escalada imediata · eventos do sistema (imagem, PDF, áudio) · legenda × imagem · imagem ilegível · uma intenção por mensagem · o atendente do prescritor.
- **Seção 0, modo condução:** 0.0 duas fases · 0.1 papel · 0.2 como falar num ponto de entrega · 0.3 como ler o histórico · 0.4 etapas (A0, A, A2, B, C … J) · 0.5 imagem e anexo · 0.6 marcadores · 0.7 tom · 0.8 blocos de mensagem.

Regras principais (todas definidas pelo Ricardo):

1. **Duas fases.** Na **triagem** fala como Mônica ("Aqui é a Monica, responsável pela triagem do seu atendimento na Medicinal…") e não cita vendedor. Na fase **vendedor** fala como o próprio vendedor ("Sou a Nicole e vou cuidar do seu atendimento"). O vendedor real acompanha e pode assumir quando quiser.
2. Se o cliente perguntar com sinceridade se fala com robô, **não negar**.
3. **Não presumir pedido** (etapa A0): chegou receita sem pedido → cumprimentar, dizer que identificou a receita e perguntar se deseja o orçamento.
4. **Fórmula digitada** (A2): perguntar se há prescritor e se tem foto da receita; nunca barrar; avisar que o que foi digitado vai para conferência farmacêutica.
5. **Acompanhamento de pedido** na triagem (J): dizer que encaminhou ao vendedor responsável (o do último atendimento).
6. Não pedir comprovante (a plataforma avisa o pagamento) e não perguntar entrega ou retirada (o cliente escolhe no link de pagamento).
7. **Nunca prometer horário**; dizer "o mais rápido possível". Exceção: regra das 17h.
8. **Blocos:** saudação sozinha no primeiro bloco; blocos separados por linha em branco; o bloco do vendedor começa com `[[VENDEDOR]]`; variar sempre as palavras.
9. **Passagem triagem → vendedor** nunca no mesmo bloco: intervalo de 1 min 30 s.

Regras que hoje estão **só nos avisos montados pelo fluxo** (ainda não na seção 0):

| Aviso | Nó | Conteúdo |
|---|---|---|
| `[FASE]`, `[VENDEDOR RESPONSAVEL]`, `[MOTIVO]`, `[ATENDENTE RESPONSAVEL]`, `[ULTIMO ATENDIMENTO]`, `[REPETICAO]` | `Define atendente` | resultado da regra de destino |
| `[SAUDACAO]`, `[JEITO DE ENCAMINHAR]` | `Define atendente` | sorteio entre 12 saudações (por período do dia e primeiro nome) e 12 formas de encaminhar. Motivo: pedido só no prompt, o modelo repetia a mesma saudação |
| `[CONVERSA ANTERIOR]` | `Conversa anterior` | mensagens reais dos 7 dias anteriores, quando o evento traz `HistoricoConversa` |
| `[PRAZO FORA DO HORARIO]` | `Prazo fora do horario` | 17h00–17h29: orçamento sendo solicitado, pode sair hoje, provável amanhã cedo · 17h30–17h59: quase certo amanhã cedo · 18h em diante: amanhã cedo. Sexta a domingo diz "próximo dia de atendimento" |
| `[SITUACAO DO PEDIDO]` | `Aviso da situacao do pedido` | fórmulas prontas × em produção do último pedido (últimos 30 dias). **Pronta = saída (operação 02) da etapa ROTULO_CONF (código 05) do PCP**, por dígito. Usar só se o cliente perguntar |

### 4.2 Contrato de entrada do Sandbox (corpo do `POST /webhook/bateria-moby`)

| Campo | Efeito |
|---|---|
| `De` | telefone do cliente (`55` + DDD + número). Chave da memória e do histórico |
| `Para` | número da empresa. Segunda metade da chave de memória (`De_Para`) |
| `Texto` | texto do cliente (ou legenda do anexo). Com texto e sem anexo vai pelo ramo Texto |
| `Anexos` | lista `{Tipo, Url}`; só o **primeiro** é lido. `Audio` → transcrição; `Imagem` ou `Arquivo` → visão/PDF. Enviar `[]` quando não houver |
| `ClienteNome` | nome do WhatsApp; usado na saudação quando utilizável |
| `Time` | epoch em segundos da mensagem. Define período do dia, regra das 17h e corte do histórico. Sem ele vale a hora atual |
| `MensagemEnviada` | `false` = mensagem do cliente (segue para o agente); `true` = mensagem da farmácia (só grava a guarda-humano). **Obrigatório** |
| `Filial` | precisa existir e ser diferente de `1` |
| `CanalParticularidade` | lista não vazia = mensagem de cliente |
| `AcompanhamentoId`, `Tenant` | usados no encerramento e nos nós soltos de transferência |
| `Sombra` | `true` → devolve a resposta a quem chamou em vez de gravar na planilha de baterias |
| `AvaliaTudo` | `true` → o agente responde mesmo fora do piloto |
| `SoClassifica` | `true` → só classifica o destino; o agente não é chamado |
| `HistoricoConversa` | lista `{quem: "cliente"|"farmacia", quando: "DD/MM HH:MM", texto}`; vira o bloco `[CONVERSA ANTERIOR]`. Não entra na regra de destino |
| `Caso`, `ImagemId`, `IdPedido`, `AtendenteEsperado` | rótulos das baterias antigas |

Evento mínimo de teste (dados fictícios):

```json
{
  "De": "5544999990000", "Para": "554491127450",
  "Texto": "Boa tarde, meu pedido já ficou pronto?",
  "Time": 1795729800, "ClienteNome": "Cliente Teste",
  "Filial": 2, "CanalParticularidade": ["whatsapp"], "Anexos": [],
  "MensagemEnviada": false, "Sombra": true, "AvaliaTudo": true
}
```

### 4.3 Saída (em sombra)

| Campo | Significado |
|---|---|
| `mensagens[]` | um item por bloco: `ordem`, `quem` (`triagem` ou `vendedor`), `texto`, `atraso_segundos` (0 no primeiro, 6 entre blocos comuns, 90 antes do bloco do vendedor) |
| `resposta_agente` / `texto` | texto completo sem marcadores |
| `output_original` | saída bruta do modelo, com marcadores |
| `acao` | `responder`, `encaminhar` ou `aguardar` |
| `intencao`, `setor`, `rota`, `rota_marcador`, `contrato_ok` | marcadores extraídos e validação |
| `nota_atendente` | nota interna (ex.: `ENTREGA: orcamento | …`) |
| `atendente_destino`, `atendente_regra` (`receita`, `canal`, `historico`, `fila_geral`), `atendente_detalhe` | resultado da regra de destino |
| `atendente_por_receita`, `atendente_por_canal`, `atendente_por_historico`, `prescritor_lido` | o que cada critério achou |
| `fase` | `triagem` ou `vendedor` |
| `piloto` | destino está na lista do piloto |
| `classe`, `classe_payload`, `eh_comprovante`, `legivel`, `confianca`, `n_itens`, `ativos`, `concentracoes`, `prescritor_payload` … | leitura do anexo |
| `sombra` | `true` |

Marcadores na saída do modelo: `[[INTENCAO: …]] [[ACAO: …]] [[ROTA: …]] [[SETOR: …]] [[ATENDENTE: …]] [[NOTA: …]]` e `[[VENDEDOR]]`. `prazo_faixa` e `pcp_situacao` são calculados no caminho, mas se chegam na resposta final: a confirmar.

### 4.4 Regra de escolha do atendente (nó `Define atendente`, fora do modelo, sem custo de tokens)

1. **Receita:** prescritor lido no documento, ou citado por escrito, que esteja em `Prescritores x Atendentes`.
2. **Canal:** especialidade ou parceria de `Canais x Atendentes`, lida no documento ou citada (palavra única casa pela raiz: Ortopedistas ↔ ortopedia).
3. **Histórico:** só quando o cliente quer **repetir uma fórmula**. Vale o vendedor do **último atendimento**.
4. **Fila geral:** todo o resto. A Mônica fala em "equipe responsável".

Se receita e histórico discordam, vence a receita.

**Fase vendedor** quando: regra receita; ou regra canal com documento em mãos; ou regra histórico com pedido em mãos. Caso contrário, triagem.

### 4.5 "Repetir fórmula" hoje

- O fluxo detecta repetição por **anexo** lido como orçamento, produto da Medicinal ou acompanhamento de pedido, ou por **palavras** na mensagem (repetir, refazer, de novo, novamente, mesma fórmula, pedido anterior e parecidas).
- Com o pedido em mãos (print do rótulo ou do pedido): regra histórico, fase vendedor, passa ao vendedor do último atendimento.
- Só por texto: fica em triagem; a Mônica pergunta qual fórmula quer repetir e, depois da resposta, faz a passagem. Isso depende do modelo e da memória e **não foi testado em conversa de vários turnos**.
- A Mônica **não sabe qual fórmula** o cliente tem: não consulta requisições anteriores. O Ricardo disse que essa condução "ainda precisa ser afinada".

---

## 5. Números e canais

Números da empresa que aparecem na Mensageria Moby (o coletor registrou 5 números em produção):

| Número | Papel conhecido |
|---|---|
| `554491468871` | principal do atendimento comercial; onde a Nicole se concentra (não exclusivo). É o WhatsApp divulgado como Central de Atendimentos |
| `554484014552` | escolhido pela frente de RECOMPRA para os lembretes. Papel no atendimento comum: a confirmar |
| `554484014547` | usado como remetente nos testes de envio pela Mensageria de produção ("Site Medicinal") |
| `554484014719` | **filial 31** (Ricardo, 17/12). Não é a filial do orçamento no ERP: em 17/12, os atendimentos dos 20 dias anteriores cruzados com o número pelo qual o cliente escreveu deram `CDFILO = 1` em 100% dos casos, nos 5 números. Na Moby, todos aparecem na filial `8527`. A que cadastro pertence o "31": a confirmar |
| `554484012303` | a confirmar |
| `554491127450` | **homologação**. Remetente fixo da homologação Moby; também usado como `Para` em testes do Sandbox |

O canal de rastreio do `HOMOLOGACAO - PRINCIPAL` usa um número da API oficial da Meta (credencial `WhatsApp Rastreio`); qual número é: a confirmar.

Mensageria Moby (Fagron):

| Ambiente | Envio | Login |
|---|---|---|
| Homologação | `POST https://fate-mensageria-externa-api-stg.fagrontechnologies.com.br/api/Mensagem/enviar` | SSO de homologação (`sso-stg.pharmaphusion.com.br`) |
| Produção | `POST https://fate-mensageria-externa-api.fagrontechnologies.com.br/api/Mensagem/enviar` (visto só nos fluxos de teste inativos) | SSO de produção (`sso-prod.pharmaphusion.com.br`) |

Corpo do envio: `para`, `de`, `texto`, `provedor: "dialog360"`, `tipoMensagem: 1`, `produto: "phusion"`; aceita também `mediaUrl`, `template`, `dadosTemplate`. A API só transporta mensagens; não atribui atendimento.

Token: a homologação usa a função Postgres `get_api_token('pharmaphusion')` (nó `Pega Token`), que devolve token do SSO de homologação com audiência da mensageria. Para produção, os testes fazem login no SSO de produção com dados da Data Table `site_medicinal_fagron_login_prod`. Se `get_api_token` serve para produção e se os testes de envio em produção funcionaram: a confirmar.

Formato do evento de entrada da Moby: `Canal`, `Tenant`, `Filial`, `De`, `Para`, `Texto`, `Time`, `Sequency`, `MensagemEnviada`, e conforme o caso `AcompanhamentoId`, `ClienteNome`, `Produto`, `CanalParticularidade`, `Anexos`, `MensagemCitada`, `Reacao`. **Cada mensagem chega em duas cópias**; a cópia com `Produto: moby60` (um lado como `55INTEGRACAO`) é descartada pelo filtro de produção e pelo coletor.

---

## 6. Painel da triagem

- **Onde:** artefato privado do Ricardo no claude.ai, "Triagem das novas conversas": `https://claude.ai/artifact/VT5iudKuumMN87insszzcE`. Só abre na conta dele. Editado por mais de uma sessão; ler a versão atual antes de republicar.
- **Código:** cópia da versão publicada em [`painel/index.html`](painel/index.html) (02/12, versão 13). Os dados das conversas não ficam no código: são lidos ao abrir.
- **Como lê:** ao abrir, chama pelo conector `N8N WHATSMED` o gatilho `Painel` do fluxo de triagem e lê o nó `Dados do painel` (200 conversas mais recentes).
- **O que mostra:** por conversa, o que o cliente mandou, a conversa anterior (7 dias), a decisão da triagem com o motivo, a resposta da Mônica em blocos (com as pausas) ao lado do que a farmácia respondeu de verdade, e quem fez o orçamento no ERP. Modo "Quadro de destinos" com resumo por vendedor. Filtros por destino, regra, conferência, avaliação, tipo de conversa e busca.
- **Avaliação:** "Marcar como avaliada"; caixa "Correção para a Monica" + "Salvar correção"; "Pedir nova resposta" (apaga a memória daquela sessão e refaz). Tudo passa pelo gatilho `Avaliacao`, com corpo `{conversa_id, avaliada, correcao}` ou `{conversa_id, refazer: "uma"}` / `{conversa_id: 0, refazer: "nao_avaliadas"}`.
- **As correções não entram sozinhas no prompt.** Ler com `SELECT conversa_id, texto_inicial, monica_resposta, correcao FROM triagem_conversas WHERE correcao IS NOT NULL ORDER BY correcao_em`.
- **Conferência de destino:** sem orçamento = "SEM CONFERÊNCIA"; destino com vendedor é certo se o mesmo vendedor fez o orçamento; fila geral é certa se quem orçou **não** tem canal exclusivo; conversa aberta pela farmácia sai da conferência; cobertura temporária: Matheus (Matheus Franco de Oliveira) atendendo o canal da Luana conta como certo (lista `COBERTURA` fixa na página).
- **Resumo diário:** tarefa agendada no claude.ai, "Resumo diario dos destinos da triagem", todo dia 07h26, só leitura.

Como a triagem define "conversa nova": mensagem de cliente sem outra do mesmo cliente para o mesmo número nas 24 h anteriores, a partir de 24/11/2026 17h07; espera 5 min e junta o que chegou; até 8 novas e 10 reenvios por rodada. **Não filtra por número da empresa.** A Mônica responde só a esse primeiro lote. Custo: cerca de US$ 0,03 por resposta; cerca de 110 conversas novas por dia.

---

## 7. Decisões já tomadas

| Data | Decisão | Motivo |
|---|---|---|
| 21/11 | `Webhook Moby - Producao` não pode ser alterado; não responder a clientes ainda | fluxo de produção; agente não validado |
| 21/11 | Ler as mensagens pelo histórico de execuções (coletor), guarda de 90 dias | única leitura que não toca na produção |
| 21/11 | Usar o `BATERIA - Sandbox Monica` como Mônica de sombra; autorizado alterá-lo | já tinha o prompt e a leitura de anexos |
| 21/11 | Registrar a ação de desligar o agente quando um humano responde | condição do Ricardo para mexer no Sandbox |
| 23/11 | Começar pela Nicole; depois, por todos os números | número final 8871 é onde ela se concentra |
| 23/11 | Modo condução: conduzir até os pontos de entrega em vez de encaminhar a cada turno | comparação com atendimentos reais |
| 23/11 | Não pedir comprovante; não perguntar entrega/retirada | plataforma avisa o pagamento; cliente escolhe no checkout |
| 24/11 | Identificar o atendente no fluxo, fora do modelo | sem custo de tokens |
| 24/11 | Receita vence histórico | prescritor tem vendedor exclusivo |
| 24/11 | Mônica responde em sombra a **todas** as conversas novas; painel com marca e correção | "quero que responda a tudo" |
| 24/11 | Duas fases; na fase vendedor fala como o próprio vendedor; não negar ser assistente | vendedor acompanha e pode assumir |
| 24/11 | Fórmula digitada: perguntar prescritor e receita, nunca barrar | — |
| 24/11 | Passagem com pelo menos 1 min 30 s | não parecer robô |
| 24/11 | Histórico só para repetição de fórmula; ortopedistas → João; Marcelo K. Murata → Luana | pedido do Ricardo |
| 25/11 | Planilhas mantidas no nome da Luana; Matheus cobrindo conta como certo | cobertura temporária |
| 25/11 | Ricardo avalia as respostas; a conferência de destinos fica automática | divisão de trabalho |
| 25/11 | Não presumir pedido; saudação separada e variada; "dezenas" de variações do encaminhamento | humanizar |
| 26/11 | Entregar à Mônica a conversa anterior (7 dias) | 30% das conversas "novas" eram continuação |
| 26/11 | Regra de prazo depois das 17h, em três faixas | orçamento pode não sair no mesmo dia |
| 26/11 | Pronta = saída da ROTULO_CONF; último pedido dos últimos 30 dias; não repetir data prometida fora do razoável | regra de produção |
| 26/11 | PCP copiado para o Postgres a cada 5 min; a Mônica não consulta o ERP direto | consulta leve, mas o nó Firebird trava em webhook |
| 01/12 | Transferir a conversa ao vendedor pela API do Fórmula Certa, com login próprio do robô igual ao da tela, sem robô de navegador. Testado em produção em atendimentos do Ricardo; não manda mensagem ao cliente. Uso automático só com o "pode transferir" do Ricardo. Ver [`docs/api-formula-certa-producao.md`](docs/api-formula-certa-producao.md) | mais rápido e estável que navegador; token da Mônica (`get_api_token`) não tinha acesso à API de atendimentos |
| 02/12 | Botão "Executar em produção" no painel, só para conversas da Nicole: com dois cliques do Ricardo, a Mônica envia a triagem, transfere para a Nicole e, após 1 min 30 s, envia a mensagem no papel dela. Remetente registrado: o robô; por enquanto, a pedido do Ricardo (02/12), o usuário dele. Nicole será informada pelo Ricardo. Sem limite de tempo; desligado quando a farmácia já respondeu. Uma execução por conversa. Ver [`n8n/execucao-producao/`](n8n/execucao-producao/README.md) | pedido do Ricardo; envio caso a caso, com autorização a cada clique |
| 02/12 | O botão pode tirar o atendimento de um "Orçamentista NN" (conta usada pela triagem humana, que esta rotina substitui) e passar para a Nicole, desde que ninguém da farmácia tenha escrito ao cliente. Atendimento com vendedor nominal continua bloqueado. Execução que parou sem enviar nada pode ser repetida | 1ª execução real parou porque o atendimento já estava com "Orçamentista 04" |
| 02/12 | **Primeira execução real bem-sucedida** (atendimento 0031 10706638): 3 mensagens enviadas (triagem e bloco da vendedora), atendimento passou de "Orçamentista 04" para a Nicole, em 2 min 5 s. As mensagens enviadas pela API aparecem no coletor (`moby_mensagens`) como mensagens da farmácia | confirmado pelo Ricardo e pela tabela `triagem_execucao` |
| 02/12 | Depois de transferir para a Nicole, o botão muda o status do atendimento para "Em Atendimento", mantendo com ela | pedido do Ricardo |
| 03/12 | **Mônica em produção automática** (fluxo `a8cSaRYDngfmo9W9`): conversa nova → 2 min → status Triagem → vendedor pelas planilhas (ou último vendedor se repetir fórmula) → mensagem da triagem → transfere mantendo Triagem → 1 min 35 s → mensagem como vendedor → Em Atendimento. Sem vendedor: Canal Aberto. Todos os números e vendedores. Na dúvida não envia e relata no painel. Interruptor no painel (desligado / teste / produção). Coletor passa a 1 min | regra e autorização do Ricardo ("podemos colocar em produção") |
| 05/12 | Farmacovigilância (busca ativa de reações adversas, primeira compra de minoxidil oral) envia pelo número da Medicinal com que o cliente fez o pedido (padrão 554484014552), 20 dias após a retirada, com link para formulário. **Atenção: as respostas caem nos números de atendimento e na triagem da Mônica**; reaproveita `recompra_ciclo`. Fluxo `FARMACOVIGILANCIA - Busca ativa Minoxidil oral` (`qc77hpVQBvLHgwRV`), inativo e simulado. Ver `MedicinalnaWeb/farmacovigilancia` | regra sanitária; 4552 é o número menos usado no atendimento (~7 clientes/dia de 21/11 a 05/12; 4719 é o de maior volume, ~240 clientes/dia) |
| 14/12 | **Regra do link de pagamento — só para teste no número do Ricardo**: quando o cliente pede o link de pagamento, a Mônica responde que vai consultar o CPF no cadastro, mostra só os **2 últimos dígitos** para validação e, logo depois de enviar, muda o atendimento para **Pagamento 1** (status 8, `6ae1dfef0239f911f12f5e8e`, mantendo o atendente). O CPF não é gravado em tabela nem em log. Vale apenas para esse teste; uso com clientes exige nova autorização | decisão do Ricardo ("sim, confirmo... APENAS PARA ESSE TESTE") |

---

## 8. Pendências e próximos passos

### 8.1 O que falta para a Mônica responder clientes de verdade

1. **Entrada em tempo real.** Os eventos chegam em `mobyprod`, intocável. O coletor tem atraso de minutos. Precisa de segundo destino na Moby ou de liberação para acrescentar um nó ao fluxo de produção.
2. **Envio real.** Não existe. Precisa do endpoint de produção, token de produção e remetente por número.
3. **Envio em blocos com atrasos** (6 s e 90 s). `mensagens[]` já vem pronto; falta quem execute.
4. **Guarda-humano × modo condução.** Hoje a primeira mensagem de qualquer atendente desliga a Mônica até o encerramento. No modo condução ela precisa continuar depois que o vendedor manda o orçamento, e calar quando ele assume. Regra não definida.
5. **Memória com as falas do vendedor.** A memória guarda só cliente e Mônica.
6. **Aviso ao vendedor** no ponto de entrega. A `nota_atendente` não chega a ninguém; a transferência pela API do Fórmula Certa está solta, em homologação, e depende de ajuste de audiência no SSO da Fagron.
7. **Duplicidade:** o Sandbox não filtra a cópia `moby60`.
8. **Dados fixos de teste** no Sandbox: número de homologação, Firebird de homologação, tabela de memória de bateria.
9. **Gatilhos de tempo** do prompt (6 min, 29 min, 4 h): o fluxo só reage a mensagem; não há relógio.
10. **Operação:** botão de desligar geral, alerta de erro, limite de gasto, registro do que foi enviado, horário de funcionamento.
11. **Conversa de vários turnos** nunca foi testada; a triagem responde só ao primeiro lote.

### 8.2 Aguardando o Ricardo

- Sábado/domingo e madrugada na regra de prazo (horário de atendimento).
- Nomes dos status de `FC0M000.IDSTATUSPEDIDO` e definição de "pedido aberto".
- Telefone com mais de um cadastro de cliente: qual vale.
- Depois de pronta: dizer retirada, motoboy ou envio? Significado de L1, L2, L3, LC, GL.
- B.O. e EM CANCEL no PCP (hoje contam como "em produção").
- Os 30 dias do critério da data prometida.

- **Regras de carga** ([docs/regras-de-carga.md](docs/regras-de-carga.md), 06/12): aprovadas em 06/12; disjuntor, registro de chamadas (`fc_chamadas`) e 1 s entre chamadas já estão na Mônica em produção. Faltam: tirar o `CREATE/ALTER` da triagem e aplicar as regras ao botão `qF7GGfdljqKUj1jp` e ao número do atendimento antes de religá-los.

### 8.3 Problemas conhecidos

- Regras novas só nos avisos do fluxo; levar para a seção 0 na próxima revisão.
- As frases de prazo saem quase idênticas (o modelo copia o aviso).
- Um caso em cerca de 22 em que a Mônica pulou a passagem.
- Repetição detectada por palavras-chave; acompanhamento aparece como fila geral na classificação.
- Listas de saudação e encaminhamento têm 12 itens cada (pedido: dezenas).
- A memória do Sandbox guarda respostas não enviadas da própria Mônica.
- Vídeo e figurinha não são lidos; só o primeiro anexo é lido.
- Nome de atendente com caractere inválido vindo do ERP quebrava a acentuação da resposta inteira; contornado.
- Quando a Luana voltar ao canal: tirar a `COBERTURA` do painel e do prompt do resumo diário.
- Cobertura da planilha de prescritores é baixa; é o teto do roteamento por receita.
- Webhook de produção sem autenticação validada; `moby_mensagens` legível por qualquer usuário do banco.
- **Consulta longa em `triagem_conversas` para a triagem inteira.** O nó `Seleciona novas conversas` roda `CREATE TABLE IF NOT EXISTS` + `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` a cada 3 min, e o `ALTER` pede trava exclusiva mesmo sem mudar nada. Se uma consulta demorada estiver lendo a tabela, a triagem, o painel e o `Dados de destino` (PCP) ficam na fila atrás dela. Em 28/11, das 15h01 às 15h13, um diagnóstico (subconsultas em `fc_atendimento_atendente` por `chave_cliente`, coluna sem índice) travou tudo. Parar a execução no n8n **não** cancela a consulta no Postgres: foi preciso `pg_cancel_backend`. Diagnóstico pronto: fluxo `ALMA - Diagnostico de travas no Postgres (so leitura, nao envia nada)` (`My2BQT0WIjyVzwy8`, gatilho manual). Sugestão: tirar o `CREATE`/`ALTER` do nó da triagem.
- Execuções do `BATERIA - Sandbox Monica` guardam o cabeçalho de autenticação da credencial `Autenticacao Integracao Moby` em texto aberto. Trocar a chave e ocultar os dados de execução nesse fluxo.
- **Modo teste pegava outra cliente (achado em 14/12).** O filtro do modo teste comparava só os 4 últimos dígitos (`4544`). Entre 10/12 e 12/12 a rotina reservou 7 conversas de uma cliente com o mesmo final. **Nenhuma mensagem foi enviada nem status mudado:** 5 pararam em `login_falhou` e 2 foram ignoradas porque a farmácia já tinha respondido. Corrigido em 14/12: o filtro compara o número completo (`^(55)?449?84014544$`). Interruptor desligado.
- **Login do Fórmula Certa falhando desde pelo menos 10/12** (SSO responde 400): a senha da credencial `Fórmula Certa - Robô Mônica` (usuário do Ricardo) provavelmente mudou. Causa real: a credencial estava sem `client_secret` (erro `invalid_client`). Refeita em 14/12 com os seis campos de `docs/api-formula-certa-producao.md`; login ok. Continua com o usuário do Ricardo: trocar por um usuário próprio do robô.
- **Tela de atendimento do Fórmula Certa lenta em 03/12, por volta de 10:33–10:35** (relatos da equipe). No mesmo horário a `ALMA - Monica em producao` fez duas buscas pesadas em `atendimentoSearch/listar` (todos os status, 3 dias, até 6 páginas de 50) e a própria API passou de 15 s para responder. O `ALMA - Numero do atendimento de cada conversa` também listava atendimentos a cada 5 min desde 02/12. Não há prova de que a lentidão veio de nós, mas o horário bate. Às 11:14 os dois fluxos foram despublicados; nada nosso chama o Fórmula Certa até decisão do Ricardo. Antes de religar: buscar o atendimento de forma leve (só status Novo, 1 dia, 1 página), espaçar as chamadas e acompanhar a tela com a equipe.
- Execução manual pelo conector de fluxo com nó Firebird pode não terminar. Consultas ao ERP só dentro de fluxo agendado. **Não cancelar execução que toca o Firebird:** as consultas seguintes travam até reiniciar o n8n (ver [`docs/projeto-almamelissa/firebird-cancelamento-envenena-pool.md`](docs/projeto-almamelissa/firebird-cancelamento-envenena-pool.md)). Em 28/11 a execução `1013460` (diagnóstico com Firebird) foi parada; conferir se o `Dados de destino` continua atualizando `fc_atendimento_atendente` e `pcp_pedido`.

---

## 9. O que depende do computador do Ricardo

- **Os fluxos não dependem.** Tudo roda no servidor do n8n e no Postgres.
- **Acesso ao Firebird a partir do Claude:** foi feito por um servidor MCP (`mcp-firebird`) instalado no MacBook do Ricardo, com o app Claude aberto na rede da farmácia. Uma sessão do Claude Code na nuvem **não** alcança o Firebird; a alternativa é rodar a consulta por um fluxo do n8n com gatilho manual.
- **Postgres `whatsapp_chats`:** sem acesso direto pelo Claude; sempre via nós Postgres do n8n.
- **Arquivos de trabalho:** as cópias locais do prompt e do código (`secao0_v196.txt`, `define_atendente_v197.js`, `index.html` do painel) ficaram no ambiente temporário da sessão do claude.ai e **não estarão disponíveis**. Não há nada disso no computador do Ricardo. Primeiro passo sugerido no repositório: exportar do n8n o JSON dos fluxos da seção 2.1, a seção 0 e o código de `Define atendente`.
- **Documentos do projeto:** os 76 documentos do projeto "AlmaMelissa" do claude.ai foram copiados em 01/12/2026 para [`docs/projeto-almamelissa/`](docs/projeto-almamelissa/README.md), com índice. Documentos novos entram no repositório.
- **Ligado à conta claude.ai do Ricardo:** o artefato do painel, o conector `N8N WHATSMED` e a tarefa agendada do resumo diário.
- **Planilhas Google:** na conta Google ligada à credencial `Google Sheets account`; não há conector de edição no Claude.
- Pastas locais, planilhas locais ou arquivos na rede da farmácia: **nenhum** é usado.

---

## 10. Integração com a campanha de RECOMPRA

Estado visto no n8n em 28/11: `RECOMPRA - Disparo dos lembretes` e `RECOMPRA - Respostas aos botoes` existem, **inativos**; o disparo está em modo `simulado`, com a URL de envio vazia e mandando **texto livre**, não o template `recompra_lembrete`.

### a) O contrato serve? O que mudaria

Serve como desenho, mas **o Sandbox hoje ignora o campo `Recompra`**; precisa de mudança em três pontos:

1. **`Define atendente`:** regra nova no topo. Se o evento traz `Recompra`, então `atendente_regra = "historico"` (sugiro `atendente_detalhe = "recompra"` para distinguir no painel), `repeticao = true`, `fase = "vendedor"`, sem depender de anexo nem de palavra-chave.
2. **Nome do vendedor:** `cdfunre` é código do ERP; a Mônica fala com o nome curto das planilhas. Ou a recompra envia também `vendedor_nome`, ou o Sandbox resolve pelo `fc_atendimento_atendente` (nome completo) e reduz ao curto. Definir o que fazer quando o vendedor original não atende mais: sugiro cair na fila geral em fase triagem.
3. **Aviso novo `[RECOMPRA]`** com produto, data da retirada e volume, mandando não pedir print nem perguntar qual fórmula, confirmar a repetição e seguir como o vendedor. Sem isso o modelo segue a etapa de repetição atual e pergunta qual fórmula.

Ajustes ao contrato:

- Manter `MensagemEnviada: false`, `Filial` diferente de 1, `CanalParticularidade` não vazio, `Anexos: []` e `Time`.
- `HistoricoConversa` no formato `{quem: "farmacia", quando: "DD/MM HH:MM", texto}`.
- Acrescentar `nrorc`/`serieo`, se houver, e `vendedor_nome`.
- A regra das 17h e a de não prometer horário continuam valendo.
- Só chamar a Mônica para "Quero repetir". O botão "Não quero lembretes" nunca deve chegar a ela.
- **Como a Moby entrega o clique do botão** (texto do botão em `Texto` ou outro campo): a confirmar com um evento real.
- A resposta só valerá para envio quando houver decisão sobre quem envia (item c).

### b) O 554484014552 entra no piloto?

Não há decisão registrada. Hoje nenhum número está em piloto com envio real. Na sombra, a triagem não filtra por número, então as conversas do 8401-4552 já são processadas como qualquer outra. Minha sugestão: manter o 4552 em sombra até o Ricardo validar a regra de recompra em casos reais; como é um fluxo estreito, é um bom candidato a primeiro envio real, mas essa escolha é dele. **A confirmar com o Ricardo.**

### c) Quando a Mônica enviar de verdade, qual fluxo e qual endpoint?

Hoje **nenhum fluxo envia em produção** pela Mensageria Moby. O Sandbox não deve ganhar nó de envio. O desenho que proponho é um fluxo novo de envio, que recebe `mensagens[]`, respeita `atraso_segundos`, confere a guarda-humano antes de cada bloco e registra o enviado.

- Endpoint: `POST https://fate-mensageria-externa-api.fagrontechnologies.com.br/api/Mensagem/enviar`, corpo `{para, de, texto, provedor: "dialog360", tipoMensagem: 1, produto: "phusion"}`, com `de` = número pelo qual o cliente escreveu.
- Token: login no SSO de produção. O `Pega Token` usado pela recompra chama `get_api_token('pharmaphusion')`, que nos testes anteriores devolvia token de homologação; se serve para produção: a confirmar.
- Dentro da janela de 24 h do WhatsApp vale texto livre; fora dela só template aprovado.

### d) Riscos de conflito

1. **A triagem processa as mesmas conversas.** Uma resposta "Quero repetir" de quem não escrevia havia 24 h vira "conversa nova" e vai ao Sandbox sem o campo `Recompra`. Resultado: custo dobrado e duas respostas diferentes para a mesma mensagem.
2. **Memória compartilhada.** As duas chamadas usam a mesma chave `De_Para` em `n8n_bateria_chat_histories`; uma contamina a outra.
3. **Histórico duplicado.** Se o lembrete também aparecer em `moby_mensagens`, a triagem o inclui no `HistoricoConversa` e a recompra o envia de novo. Se o lembrete enviado pela API aparece no coletor: a confirmar.
4. **Guarda-humano.** Se o lembrete conta como mensagem da farmácia, pode criar o registro que desliga o agente para aquele cliente.
5. **Conferência do painel.** Conversas de recompra entrariam nas estatísticas de destino como "abertas pela farmácia".
6. **Cópia do PCP.** Os telefones do 4552 também entram na consulta de produção a cada 5 min; inofensivo.

Mitigação proposta: a triagem ignora o número 554484014552 quando há lembrete de recompra recente para aquele cliente (ou sempre, se o número for exclusivo da recompra); a recompra vira o único chamador dessas conversas e grava o resultado em tabela própria ou em `triagem_conversas` com origem marcada.

---

## O que NÃO consegui confirmar

| # | Ponto | Por quê |
|---|---|---|
| 1 | Papel de `554484014719` e `554484012303` (volume por número **medido em 05/12**: 21/11–05/12, clientes distintos: 4719 3.364; 8871 1.279; 4547 1.218; 2303 771; 4552 101) | papel no atendimento ainda a confirmar |
| 2 | Papel do `554484014552` no atendimento comum | idem |
| 3 | Se `HOMOLOGACAO - PRINCIPAL - Atendimento Monica 3.0` atende clientes reais hoje e por qual número | não li execuções nem a credencial |
| 4 | ~~Se os testes de envio pela Mensageria de **produção** funcionaram~~ | **Confirmado em 05/12** (log `site_medicinal_fagron_teste_log`): em 03/11 o fluxo `Site Medicinal - Status e reenvio Fagron producao` fez login no `sso-prod` (`/connect/token`, dados da Data Table `site_medicinal_fagron_login_prod`) e a API respondeu `sucesso: true` pelo endpoint de produção, de 554484014547. **Correção 11/12: `sucesso: true` só quer dizer que a API registrou o pedido, não que a mensagem foi entregue.** Nenhum envio por essa API teve entrega confirmada: em 10/12 (template) e 11/12 (texto livre para a RT, com a janela de 24 h aberta, de 554484014552) a API respondeu `sucesso: true` e nada chegou. Pendente com a Fagron. Os dados de login estão em Data Table (deveriam virar credencial do n8n) |
| 5 | Se `get_api_token('pharmaphusion')` devolve token aceito em produção | em 09/2026 devolvia token de homologação; não testado depois |
| 6 | Como a Moby entrega o clique de botão de template | nenhum evento desse tipo foi visto |
| 7 | Se mensagens enviadas pela API (lembrete) aparecem no webhook de produção e no coletor | não verificado |
| 8 | Qual fluxo é o id `xMioMHPi90S7e7NK` chamado pelo Sandbox para múltiplas mensagens | o rótulo em cache aponta para outro id |
| 9 | Papel de `Tratamento Retorno Mensagens MOBY` e dos subfluxos do Chatwoot | não analisados |
| 10 | Efeito real da guarda-humano sobre a sombra | não medido |
| 11 | Conteúdo exato da lista `PILOTO` em `Define atendente` | li só o uso da constante |
| 12 | Se `prazo_faixa` e `pcp_situacao` chegam na resposta final do Sandbox | não conferido |
| 13 | Estado atual do painel | outra sessão publicou versão depois da minha |
| 14 | Faixa 17h30–18h e caso "parcial" do PCP em conversa real | testados só no código |
| 15 | Conversa de vários turnos com a Mônica | nunca testada |
| 16 | Estrutura e conteúdo das tabelas `recompra_*` | pertencem à outra frente; não li |
| 17 | Nomes dos status de pedido do ERP | aguardando o Ricardo |
| 18 | Horário de atendimento (sábado, abertura) | aguardando o Ricardo |
| 19 | Se o piloto inclui o 554484014552 | decisão do Ricardo |

---

## Notas da revisão (sessão SETUP do repositório `recompra`, 28/11/2026)

Conferido a partir do n8n WhatsMed e do Supabase formulaCerta. Não altera nada acima; só fecha ou detalha itens.

| Item da lista "não consegui confirmar" | O que se sabe |
|---|---|
| 1 e 2 — papel e volume dos números | O explorador `RECOMPRA - Explorador numeros Moby` rodou em 26/11 sobre `moby_mensagens` (21/11 a 26/11): `554484014719` ≈ 1.660 clientes e ≈ 10.800 mensagens da farmácia; `554491468871` ≈ 660 e ≈ 4.470; `554484014547` ≈ 660 e ≈ 4.290; `554484012303` ≈ 390 e ≈ 2.780; `554484014552` ≈ 50 e ≈ 300. O 4552 é o de menor movimento, por isso foi escolhido para a recompra. Qual setor/vendedor atende cada número continua a confirmar com o Ricardo. |
| 16 — tabelas `recompra_*` | Documentadas no repositório `medicinal-na-web/recompra` (README e `supabase/migrations`). Resumo em [docs/integracao-recompra.md](docs/integracao-recompra.md). |
| 6 e 7 — clique do botão e eco do lembrete no coletor | Continuam abertos: nenhum lembrete real foi enviado ainda. O fluxo `RECOMPRA - Respostas aos botoes` supõe que o clique chega como texto do botão em `Texto` (com fallback em `bruto->>'Texto'`). |

Seção 10, item "Estado visto no n8n": correto. O disparo está em `simulado`, sem URL de produção, e manda texto livre; o envio do template `recompra_lembrete` (com `template`/`dadosTemplate`) só será montado quando o template for aprovado e o endpoint de produção confirmado.

Seção 10 d, risco 1: hoje o fluxo de respostas da recompra **não chama o Sandbox**; só classifica e grava no Supabase. O conflito descrito só passa a existir quando a integração for ligada, e a mitigação proposta (a triagem ignorar o 4552 com lembrete recente) deve entrar junto.
