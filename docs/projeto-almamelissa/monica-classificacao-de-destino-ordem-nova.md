# Classificação de destino: ordem nova (24/11/2026, 18:45)

Substitui a ordem descrita em `claude/monica-classificacao-de-destino.md` (receita > histórico > canal > fila geral).

## Decisão do Ricardo

"o historico soh deve ser usado se for para repetir uma formula... a monica, na triagem deve questionar que formula quer repetir... e entao vai olhar o historico pra ver quem atendeu ela pelas ultimas vezes... mas ainda precisamos afinar essa conducao."

Antes, no mesmo dia: ortopedistas são atendidos pelo João ("o destino deve ser feito a ele, ele atende esse canal"); o prescritor Marcelo K. Murata é exclusivo da Luana Macelino.

## Ordem em vigor (nó `Define atendente` do `BATERIA - Sandbox Monica`)

1. **Receita**: prescritor lido na receita, ou citado por escrito pelo cliente, que esteja na planilha `Prescritores x Atendentes`.
2. **Canal**: especialidade ou parceria da planilha `Canais x Atendentes`, lida no documento ou citada. Especialidade de uma palavra casa pela raiz (Ortopedistas → ortopedia, ortopedista).
3. **Histórico**: só quando o cliente quer **repetir uma fórmula**. Vale o vendedor do **último atendimento** (não mais o mais frequente). O fluxo detecta repetição por anexo lido como orçamento, produto da Medicinal ou acompanhamento de pedido, ou por palavras na mensagem (repetir, refazer, novamente, de novo, mesma fórmula, igual ao último, pedido anterior e parecidas).
4. **Fila geral**: pedido novo sem prescritor da planilha e sem canal próprio.

Acompanhamento de pedido já feito ("ficou pronto?", "não chegou") também usa o último atendimento, mas pelo marcador emitido pelo agente; na classificação gravada essas conversas aparecem como fila geral. Ponto a afinar.

## Fase vendedor

Confirmada quando: regra receita; ou regra canal com documento em mãos; ou regra histórico com pedido em mãos. Repetição só por texto fica em triagem: a Monica pergunta qual fórmula o cliente quer repetir e, depois da resposta, o agente faz a passagem para o vendedor do último atendimento (instrução dada na linha `[ULTIMO ATENDIMENTO]` da mensagem; depende do modelo e da memória da conversa).

## Efeito esperado

A maior parte das conversas de 24/11 tinha sido decidida pelo histórico. Com a ordem nova, receita de prescritor fora da planilha e sem especialidade com canal passa a cair na fila geral, e a Monica fala em "equipe responsável".

## Teste

Simulação local com 7 casos (cópia do código em `define_atendente_v196.js`): Murata → Luana por receita; receita de ortopedia → João por canal, fase vendedor; receita sem sinal → fila geral; "quero repetir minha fórmula" → histórico, último atendimento, fase triagem; rótulo de produto da Medicinal → histórico, fase vendedor. Versão publicada do Sandbox: `04787402-11c9-4df5-90b7-4d7f842cd973`. Conversas reais não avaliadas foram refeitas às 18:46.

## A afinar (dito pelo Ricardo)

- A condução da repetição: a pergunta "qual fórmula quer repetir" e a passagem depois da resposta ainda não foram testadas em conversa de vários turnos.
- A regra de repetição está no aviso gerado pelo fluxo; quando estabilizar, levar para a seção 0 do prompt (etapa C).
