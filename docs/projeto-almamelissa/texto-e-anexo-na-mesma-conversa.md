# Texto e anexo na mesma conversa — o que quebra e o que foi corrigido

Levantado em 24/09/2026, a partir de uma pergunta do Ricardo: as baterias validam
a imagem, mas **o texto que acompanha a mensagem estava sendo avaliado?**

Resposta: não. O injetor manda `Texto: ""` de propósito para cair no ramo de
imagem. Tudo que medimos até aqui — intenção, prescritor, rota — veio só do
anexo. A investigação a partir daí revelou defeitos no fluxo, não no teste.

## Três formas de texto e anexo chegarem juntos

| Cenário | Como chega | Situação |
|---|---|---|
| **Legenda** — digitada ao anexar | 1 webhook, `Texto` e `Anexos` juntos | **corrigido em 24/09** |
| Texto, depois imagem | 2 webhooks | em aberto |
| Imagem, depois texto | 2 webhooks | em aberto |

## O defeito da legenda — corrigido

As regras do switch `Tipos Mensagem` eram avaliadas nesta ordem:

```
Texto   → body.Texto.length > 0
Audio   → Anexos[0].Tipo == "Audio"
Imagem  → Anexos[0].Tipo == "Imagem"
```

O n8n para na primeira que casa. Uma mensagem com legenda **caía na saída Texto e
o anexo nunca era lido** — a foto da receita simplesmente se perdia. E no
caminho inverso, quando só havia imagem, `body.Texto` não chegava à Monica em
lugar nenhum.

**Correção aplicada:** a saída Texto passou a exigir texto preenchido **e**
nenhum anexo. Mensagem com legenda agora cai no ramo do anexo.

**E a legenda entra na extração, não só no payload.** O nó `Prompt Imagem` monta
o prompt com a legenda anexada, e o modelo decide a intenção com ela em mãos:

> A legenda é a evidência mais forte da intenção — o cliente diz em palavras o
> que a imagem não diz. Quando legenda e imagem discordarem, prevalece a
> legenda, e a divergência vai para `extracao.avisos`.

Vale para imagem e PDF. O campo `legenda_cliente` entrou no esquema 2.2, copiado
literalmente, para seguir no payload rumo ao nó de orçamento.

## O agregador de múltiplas mensagens — em aberto

`BATERIA - Multiplas Mensagens` (`xMioMHPi90S7e7NK`), clone de
`HOMOLOGACAO - Tratamento Multiplas Mensagens`.

**Onde fica:** só no ramo **Texto**. É chamado pela saída Texto do switch. O ramo
de imagem vai direto para a análise e **não passa por ele**.

**Regra:** grava a mensagem no Postgres, **espera 8 segundos**, e verifica se
ainda é a última. Se chegou outra no intervalo, esta se cala; a última recolhe
todas, concatena num campo só (`Agrega Linhas Unico Campo`) e responde por
todas. Depois apaga o histórico.

**Com anexo:** o payload que entra no agregador leva apenas `mensagem_texto`.
**O anexo não entra no vocabulário dele.**

Consequência nos dois cenários em aberto:

- **Texto, depois imagem** — o texto entra no agregador e espera 8s. A imagem cai
  no ramo de imagem, que não espera nem consulta o agregador. Os dois caminham em
  paralelo e provavelmente geram duas respostas, ou uma atropela a outra.
- **Imagem, depois texto** — a imagem responde na hora; o texto abre agregação
  própria. Mesma dessincronização.

**A raiz é a mesma:** o agregador foi desenhado para texto picado, e anexo não
existe no modelo dele. Não é ajuste de regra — **a agregação deveria ser por
conversa, não por tipo de mensagem**. É trabalho de desenho, não de correção.

## Pendências

1. **Confirmar com o Diogenes** se a Moby entrega a legenda no campo `Texto` do
   mesmo payload que traz `Anexos`. A correção assume que sim; é o comportamento
   natural do WhatsApp, mas não vimos um payload real com os dois preenchidos.
2. **Bateria com legenda** — medir se o texto melhora a classificação de intenção.
   Nenhuma bateria testou a combinação até hoje: a de texto mandou texto sem
   anexo, a de imagem mandou anexo sem texto.
3. **Redesenhar a agregação por conversa**, contemplando anexos.
