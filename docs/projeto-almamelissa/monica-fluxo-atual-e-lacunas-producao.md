# Monica — fluxo atual e o que falta para produção (24/11/2026)

Ricardo quer colocar a Monica em produção o mais rápido possível e pediu para entender o fluxo em detalhe. Mapeamento feito lendo os fluxos no n8n WHATSMED.

## Os três fluxos que existem

| Fluxo | Id | Papel |
|---|---|---|
| `BATERIA - Sandbox Monica` | `uMTn0Fw9ZqLY2O4Z` | Onde a Monica é treinada. Prompt 1.9 com modo condução. Não envia nada: grava em planilha ou devolve à ponte (modo sombra). |
| `HOMOLOGACAO - Integracao Mensageria Moby` | `zQnNgEA9njeNXo9o` | Mesmo esqueleto, com envio de verdade pela API de mensageria da Fagron em **homologação** (`fate-mensageria-externa-api-stg`), remetente fixo `554491127450`. Prompt antigo ("Aqui é a Medicinal"), visão GPT-4o, sem PDF. Webhook `/webhook/moby`. |
| `Webhook Moby - Producao` | `GGlYLed9O0iIgjVC` | Recebe os eventos reais (`/webhook/mobyprod`). Só registra contato. Não pode ser alterado. |

`HOMOLOGACAO - PRINCIPAL - Atendimento Monica 3.0` (`HGkrtUyVkTkYEpxx`) é outro produto: canal de rastreio via Meta/Chatwoot, não o atendimento Moby.

## Passo a passo (Sandbox, igual à homologação Moby salvo onde indicado)

1. **Entrada.** O Moby chama o webhook a cada mensagem, do cliente e da farmácia. Campos: `De`, `Para`, `Texto`, `Anexos`, `MensagemEnviada`, `Filial`, `CanalParticularidade`, `ClienteNome`, `AcompanhamentoId`.
2. **Encerramento.** Evento com `De = 55INTEGRACAO`, `MensagemEnviada = true`, sem texto e sem `AcompanhamentoId`, `Filial = 1`: apaga o registro de "conversa com humano" e a memória. Número de teste fixo no código (`554491127450`) e tabela de memória `n8n_moby_chat_histories` (o Sandbox usa `n8n_bateria_chat_histories`).
3. **Filial e sentido.** Só segue se `Filial` for diferente de 1. Com `CanalParticularidade` preenchido é mensagem de cliente; sem, é da farmácia.
4. **Atendente já respondeu?** Consulta `conversas_whatsapp_moby` pela chave número×cliente. Se existe registro, o fluxo para e a Monica não responde.
5. **Mensagem da farmácia** (`MensagemEnviada = true`): busca no Firebird (`FC0M000`, atendimento aberto pelo telefone; credencial de homologação) e grava em `conversas_whatsapp_moby`. É isso que desliga a Monica até o encerramento.
6. **Tipo da mensagem do cliente.**
   - Texto sem anexo: subfluxo "Múltiplas Mensagens" (junta mensagens seguidas).
   - Áudio (`Anexos[0].Tipo = Audio`): subfluxo de transcrição.
   - Imagem (`Anexos[0].Tipo = Imagem`): baixa o arquivo; se for PDF extrai o texto e manda ao GPT-4o; senão manda ao Gemini 3.8 Flash. O resultado vira um `[EVENTO DO SISTEMA]` com classe, legenda do cliente e prescritor.
   - Qualquer outro tipo (o Moby manda PDF como `Arquivo`, vídeo como `Video`): não casa com nenhum ramo e a mensagem some sem resposta.
   - Só o primeiro anexo é lido.
7. **Agente.** GPT 5.5; instruções (prompt 1.9 + nó `Instrucoes de conducao`); memória Postgres por `De_Para`; duas planilhas Google como ferramenta (prescritores e canais → atendente responsável).
8. **Extrai Rota.** Tira os marcadores `[[...]]` do texto, valida a rota e separa ação, setor, intenção e nota.
9. **Saída.** Sandbox: planilha ou resposta à ponte. Homologação: token Phusion e POST na mensageria Fagron de homologação.
10. **Transferência para atendente.** Nós `FC - ...` existem, soltos, apontando para `api-stg.pharmaphusion.com.br` com atendente "PREENCHER".

## O que falta para produção

1. **Envio real.** Não há envio em produção. Precisa da API de mensageria de produção, credencial e remetente certo por número (há testes anteriores em "Site Medicinal - Teste envio Fagron producao").
2. **Entrada real.** Os eventos de produção chegam em `mobyprod`, que não pode ser alterado. Precisa definir como a Monica recebe em tempo real: segundo destino no Moby, ou um nó a mais no fluxo de produção (exige liberar a alteração). A ponte por histórico tem atraso de minutos e não serve para atender.
3. **Regra de desligar conflita com o modo condução.** Hoje a primeira mensagem de qualquer atendente desliga a Monica até o encerramento. No modo condução ela precisa continuar depois que a Nicole manda o orçamento ou o link.
4. **Memória sem as falas da Nicole.** A memória guarda só cliente e Monica. Em produção ela não saberia que o orçamento foi enviado. Na bateria isso foi resolvido reescrevendo a memória com a conversa real; em produção as mensagens da farmácia precisam ser gravadas na memória.
5. **Aviso à Nicole no ponto de entrega.** A nota `ENTREGA: ...` existe, mas não chega a ninguém. Transferência do atendimento está desligada e em homologação.
6. **PDF e vídeo.** Não entram no fluxo (tipo `Arquivo`). Só o primeiro anexo é lido.
7. **Mensagem duplicada.** O Moby entrega cada mensagem duas vezes (cópia `Produto: moby60`); o fluxo da Monica não filtra, então responderia em dobro.
8. **Dados fixos de teste.** Número `554491127450`, Firebird de homologação, tabela de memória.
9. **Gatilhos de tempo.** As instruções falam em agir após 6 min, 29 min e 4 h de silêncio; o fluxo só reage quando chega mensagem. Não há relógio.
10. **Operação.** Botão de desligar geral, alerta de erro, limite de gasto, registro do que foi enviado, horário de funcionamento.

## Decisões pendentes do Ricardo

- Piloto: qual número e quais clientes (sugestão: só atendimentos da Nicole, um número).
- Como a Monica recebe as mensagens de produção (item 2).
- Quando a Monica se cala e quando volta (item 3).
- Como a Nicole é avisada (item 5).
