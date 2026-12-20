# Bateria de roteamento por texto — 13 casos

Rodada em 22/09/2026 no `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`), disparada
pelo `BATERIA - Injetor` (`7yIF48QGnGZTPMPu`). Sem anexo: o cliente **escreve** o
nome do prescritor em vez de mandar a foto.

## Composição

10 dos prescritores da lista nominal da gerência, escolhidos para cobrir os
casos que só casam com tolerância — Trote **Neto**, **Artur**/Arthur, Garbugio
**Filho**, Ubirajara abreviado — mais 3 controles: prescritor fora da lista,
mensagem sem prescritor nenhum, e cliente que diz não conseguir ler o nome.

## Resultado

| Verificação | Resultado |
|---|---|
| Marcador `[[ROTA:]]` presente na saída bruta | **13/13** |
| Marcador removido do texto enviado ao cliente | **13/13**, nenhum vazamento |
| Colchetes duplos em qualquer outro ponto | nenhum |
| Rota escolhida | `-` em 13/13 |
| Ferramenta *Roteamento - Prescritores* acionada | **nenhuma vez** |

## Leitura

O `-` em todos os casos **está correto**. A instrução é explícita:

> Nunca perguntar ao cliente quem foi o prescritor para poder rotear.
> O nome sai da receita ou não sai.

A Monica ignorou o nome escrito, não consultou a planilha e pediu a foto da
receita — exatamente o desenho. Em 13 de 13 ela respondeu dentro do escopo, sem
citar atendente nem prescritor.

**O que esta rodada prova:** a canalização do marcador funciona ponta a ponta —
gerado pelo agente, lido pelo `Extrai Rota`, limpo antes do envio, com a dupla
trava do `Retorno Mensagem Cliente` segurando. Era a peça que até agora só tinha
sido inspecionada no código, nunca observada rodando. Agora foi.

**O que esta rodada não prova:** nada sobre a escolha do atendente. Como o nome
só vale quando vem da receita, o caminho de roteamento **só existe no ramo de
imagem**. Sem anexo real, a planilha nunca é consultada e não há decisão para
avaliar.

Ou seja: a bateria de roteamento de verdade continua dependendo das imagens —
ver `claude/extracao-receitas-bateria.md`.

## Efeito colateral útil

Os 13 casos criaram conversas de teste com `De` na faixa `5544990000xx`, que não
existe em cliente real. Dá para repetir a rodada quantas vezes quiser sem sujar
memória de conversa legítima.
