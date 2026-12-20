# Monica, prompt 1.9.5: fases triagem e vendedor

Registro de 24/11/2026. Regras oficiais dadas pelo Ricardo durante a avaliação no painel da triagem (mensagens no chat e correções escritas na caixa de correção). Substitui o registro da 1.9.2.

## As regras, como o Ricardo as deu

1. "sem antes saber qual o prescritor para essa solicitacao, nao pode indicar a NICOLE como vendedora... deve solicitar o envio da receita ou do pedido (caso seja uma formula repetida)... o agente se comportará como Monika durante a triagem do atendimento e como o vendedor apos a identificacao."
2. Depois da identificação, "ela diz que eh a propria vendedora... o vendedor vai acompanhar a evolucao de cada conversa e podera assumir o controle da conversa quando desejar".
3. Fórmula digitada, sem receita: "sempre perguntar se existe algum prescritor para tal formulacao. se nao tiver, segue fluxo pro canal geral de atendimento.. nunca barrar por nao ter o prescritor... caso nao tenha a receita, avise o cliente que as informacoes digitadas por ele (ativo e dosagem) serao utilizadas para conferencia farmaceutica".
4. Acompanhamento de pedido sem documento: "triagem diz que irá encaminhar a mensagem para o vendedor responsavel (para isso, consultar sim ultimo atendimento)".
5. Apresentação: "Aqui é a Monica, responsável pela triagem do seu atendimento... assim que eu identificar sua solicitacao, irei encaminhar voce para o vendedor mais preparado para atender voce."
6. Na passagem, dizer o motivo: prescritor com canal exclusivo de atendimento, ou especialidade com canal específico.
7. "Jamais falar que vai responder ainda hoje... falar que vai responder o mais rapido possivel."
8. Entrega informada pelo cliente: avisar que é oficializada no link (retirada em loja, motoboy ou Correios), dizer que já está anotado; "nunca desmerecer a informacao adicional dada pelo cliente".
9. Planilhas: ortopedistas são do vendedor João; o prescritor Marcelo K. Murata é exclusivo da Luana Macelino.

## Como ficou

**Fase triagem.** "Aqui é a Monica, responsável pela triagem do seu atendimento na Medicinal. Assim que eu identificar sua solicitação, encaminho você para o vendedor mais preparado para te atender." Não cita vendedor. Pede a receita ou o pedido anterior. Fórmula digitada: etapa A2 (pergunta pelo prescritor e pela foto da receita; sem eles, avisa da conferência farmacêutica e segue pelo atendimento geral).

**Passagem.** Dois parágrafos na mesma resposta. No primeiro, a Monica diz que recebeu a receita, quem é o vendedor e por quê. No segundo, o agente já fala como o vendedor ("Sou a Nicole e serei responsável pelo seu atendimento...").

**Fase vendedor.** O agente fala como o próprio vendedor, em primeira pessoa, sem citar a Monica. Mensagens da farmácia no histórico são tratadas como dele. Salvaguarda incluída por mim: se o cliente perguntar com sinceridade se fala com robô, IA ou pessoa, o agente não nega; diz que é a assistente virtual da equipe do vendedor.

**Sem promessa de horário**, e informação espontânea do cliente sempre reconhecida.

## Onde está no fluxo `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`)

- Nó `Instrucoes de conducao`: seção 0 com 18.902 caracteres. Cópia local `secao0_v195.txt`. Mudanças em relação à 1.9: subseção 0.0, exceções em 0.2, regra de horário, etapas A, A2 (nova), B, C e J, e apresentação em 0.7.
- Nó `Define atendente` (cópia `define_atendente_v195.js`, mais o ajuste de raiz de especialidade):
  - `fase = vendedor` quando há atendente definido **e** (regra `receita` **ou** anexo lido como receita, fórmula em papel, orçamento, produto da Medicinal ou acompanhamento de pedido). Senão `triagem`.
  - Reconhece prescritor da planilha **citado por escrito** pelo cliente (nome completo, ou primeiro e último nome juntos) e trata como regra `receita`.
  - Linhas escritas na mensagem para o agente: `[FASE]`, `[VENDEDOR RESPONSAVEL]`, `[MOTIVO]`, `[ATENDENTE RESPONSAVEL]`, `[ULTIMO ATENDIMENTO]` (vendedor do orçamento mais recente, usado no acompanhamento).
  - Canal por especialidade de uma palavra casa pela raiz: "Ortopedistas" casa com ortopedia, ortopedista, ortopédico.
- `Historico do cliente` troca o caractere inválido do nome "JOÃO" vindo do ERP.
- Versão publicada: `9a4eda52-0db1-4517-a2c6-9a055a9dc0af`.

## Teste em conversas reais (24/11, 18:29, 12 conversas, 0 erros)

- Receita, vendedor por histórico: "Aqui é a Monica, responsável pela triagem... Recebi sua receita e identifiquei que a Nicole já acompanha seus pedidos, por isso encaminhei você para ela. / Olá, tudo bem? Sou a Nicole e serei responsável pelo seu atendimento. Estou verificando seu pedido e envio seu orçamento o mais rápido possível."
- Só texto "Fazer um orçamento": pede receita ou pedido anterior, sem citar vendedor.
- "meu pedido nao chegou": "Já encaminhei sua mensagem para o vendedor responsável pelo seu pedido, que retorna o mais rápido possível."
- "Será para entrega, tá": "Anotado, será para entrega! Essa opção é confirmada no link de pagamento, onde você escolhe entre retirada na loja, motoboy ou Correios."
- Receita sem vendedor identificado: "já encaminhei para a equipe responsável".

## Planilhas

- `Canais x Atendentes` já tinha "Ortopedistas → Joao"; faltava o fluxo reconhecer "ortopedia" (corrigido pela raiz).
- `Prescritores x Atendentes`: incluída a linha "Dr. Marcelo Murata → Luana" (observação: Marcelo K. Murata, exclusivo da Luana Macelino). Gravei sem o "K." para casar tanto com "Marcelo K. Murata" quanto com o nome por extenso.

## Pendências

1. **Ordem das regras.** Hoje: receita (prescritor na planilha) > histórico > canal de especialidade. Quando o cliente tem histórico com um vendedor e a receita é de uma especialidade com canal próprio (por exemplo, ortopedia), o histórico ainda vence. Perguntado ao Ricardo se a especialidade deve vencer o histórico.
2. Conversa de vários turnos ainda não testada (a fase vendedor nos turnos seguintes depende da memória da conversa).
3. "O vendedor pode assumir quando quiser": o comportamento de o agente se calar quando o vendedor escreve é do fluxo, não do prompt, e continua na lista de lacunas de produção (`claude/monica-fluxo-atual-e-lacunas-producao.md`).
4. A regra do acompanhamento também está escrita no aviso gerado pelo `Define atendente`; manter os dois textos iguais.
