# PCP da requisição — situação do pedido para a Monica

Levantado e ligado ao fluxo de teste em 26/11/2026. Só leitura no Fórmula Certa; nada é enviado a clientes. Objetivo (pedido do Ricardo): quando o cliente perguntar se o medicamento ficou pronto, a Monica responde com a situação de cada fórmula ("cada dígito" = série da requisição, `SERIER` 0, 1, 2…).

## Regras definidas pelo Ricardo (26/11)

1. **Pronta** = o dígito tem saída (operação 02) da etapa **ROTULO_CONF** (código 05). Saída da ROTULO_COL (código 19) **não vale**. A regra é por dígito: um pode estar pronto e os outros não.
2. **Quais pedidos entram:** o **último pedido** do telefone, entre as requisições compradas nos **últimos 30 dias**. Implementado como: todas as requisições do telefone com a `DTCAD` mais recente (um pedido grande pode gerar mais de um número de requisição no mesmo dia).
3. **Data prometida com erro de digitação** (ex.: 228899 com 26/11/2027) não é repetida ao cliente. Critério: só vale `DTRET` entre `DTCAD` e `DTCAD + 30 dias` (o número 30 aguarda confirmação). Data já vencida também não é citada.

## Como funciona (no ar)

**1. Cópia do PCP** — fluxo `ALMA - Dados de destino da Monica` (`Gs4YmtKlS5LVhkSb`), versão publicada `ec8e4685-947b-406c-a369-a5894f2d4702`, ramo novo:

`A cada 5 minutos (PCP)` → `Telefones para o PCP` (Postgres: clientes que escreveram nos últimos 20 min em `moby_mensagens` + conversas pendentes de `triagem_conversas`, até 40) → `Monta consulta PCP` (Code; só dígitos entram no SQL; testa o número com e sem o nono dígito) → `Le PCP dos telefones (somente leitura)` (Firebird PRODUCAO) → `Monta situacao do pedido` (Code) → `Grava situacao do pedido` (Postgres, `public.pcp_pedido`).

Tabela `public.pcp_pedido`: `chave_cliente` (PK, `normaliza_fone_br`), `consultado_em`, `tem_pedido`, `pedido_em`, `requisicoes`, `n_digitos`, `n_prontos`, `digitos` (jsonb: req, digito, pronta), `prometido_para`, `prometido_valido`.

Primeira rodada: 24 telefones em 1,4 s no total; 8 com pedido nos 30 dias, 5 deles com tudo pronto.

**2. Uso pela Monica** — `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`): `Prazo fora do horario` → `Situacao do pedido (PCP)` (Postgres, lê `pcp_pedido` pelo telefone, só linhas consultadas nas últimas 6 h) → `Aviso da situacao do pedido` (Code) → `Atendimento do piloto?`. O Sandbox **não** consulta o Firebird.

O aviso `[SITUACAO DO PEDIDO]` entra na mensagem do agente com: hora da consulta, data do pedido, quantas fórmulas prontas / em produção e a previsão (quando válida e não vencida). Instruções do aviso: usar **somente** se o cliente perguntar se ficou pronto ou pedir o andamento; falar em "fórmulas", nunca em dígito, requisição, etapa ou setor; pronta = produção terminou, não afirmar que saiu para entrega nem prometer horário de retirada; se for outro pedido, encaminhar ao vendedor. Campo novo devolvido: `pcp_situacao` (`pronto`, `parcial`, `em_producao` ou vazio).

## Testes (26/11, mensagens simuladas, sem envio)

- Pedido de 26/11 com 2 fórmulas em produção e previsão 01/12: "Consultei aqui: seu pedido ainda não ficou pronto. As fórmulas seguem em produção, com previsão registrada para 01/12."
- Pedido de 12/11 com 1 fórmula pronta: "Verifiquei que suas fórmulas estão prontas." e passou para a equipe confirmar os próximos passos. (Disse "fórmulas" no plural sendo uma só.)
- Caso parcial (parte pronta) não apareceu nos telefones do teste; coberto só no código.

Para simular uma mensagem no Sandbox em modo manual, o corpo precisa de: `De, Para, Texto, Time, Filial` (≠ 1), `CanalParticularidade` (lista não vazia), `Anexos: []`, `MensagemEnviada: false`, `Sombra: true`, `AvaliaTudo: true`.

## Consulta (gerada pelo fluxo)

```sql
SELECT DISTINCT a.NRDDDFAXWEB AS DDD, a.NRFAXWEB AS FONE, r.NRRQU, r.SERIER, r.DTCAD, r.DTRET,
  (SELECT COUNT(*) FROM FC12500 m
    WHERE m.CDFIL = r.CDFIL AND m.NRRQU = r.NRRQU AND m.SERIER = r.SERIER
      AND m.CDETAPA = '05' AND m.CDOPERA = '02') AS PRONTA
FROM FC0M000 a
JOIN FC0M100 w ON w.IDPEDIDO = a.ID
JOIN FC12100 r ON r.CDFILO = w.CDFILO AND r.NRORC = w.NRORC AND r.SERIEO = w.SERIEO
WHERE ((a.NRDDDFAXWEB = '74' AND a.NRFAXWEB IN ('9XXXXXXXX', 'XXXXXXXX')) OR ...)
  AND r.DTCAD + 0 >= CURRENT_DATE - 30
```

`DTCAD + 0` impede o otimizador de começar pela data; a entrada é sempre o índice do telefone. Não usar a "etapa atual" (última entrada) para decidir: há dígitos com saída da ROTULO_CONF cuja última entrada continua sendo ROTULO_CONF.

## Tabelas do ERP

| tabela | o que guarda |
|---|---|
| `FC12540` | cadastro das etapas: `CDETAPA`, `DESCRICAO`, `POSICAO`, `FINALIZA`, `TPPCP` |
| `FC12500` | movimentos: `CDFIL, NRRQU, SERIER, DATA, HORA, CDETAPA, CDOPERA` (01 entrada, 02 saída), `CDETAPAANT` |
| `FC12100` | item da requisição: `NRRQU, SERIER`, liga ao orçamento por `CDFILO+NRORC+SERIEO`; `DTCAD`, `DTRET` |

Escala (por `POSICAO`): 10 ATENDIMENTO · 11 FICHA_IMP · 20 FICHA_CONF · 21 B.O. · 30 I_PESA · 31 I_HOMO · 32 I_MANI · 33 I_SACHE · 34 I_DIFE · 35 I_CONF · 40 E_MANI · 41 ROTULO_COL · 50 ROTULO_CONF · 60 L1 · 61 L2 · 62 L3 · 63 LC · 64 GL · 65 EM CANCEL · 70 RET BALCAO · 80 RET BOY · 90 SEDEX.

## Limites e pendências

- A cópia cobre quem escreveu nos últimos 20 minutos; a triagem responde conversas com 5 minutos ou mais, então normalmente a situação já está lá. Se não estiver, a Monica responde como antes (encaminha ao vendedor).
- Telefone com mais de um cadastro de cliente: a consulta junta os pedidos de todos os cadastros daquele número e fica com o mais recente.
- Falta definir: o que dizer depois de pronta (retirada, motoboy, envio; significado de L1, L2, L3, LC, GL); B.O. e EM CANCEL (hoje contam como "em produção"); confirmar os 30 dias da data prometida.
- Levar a regra para a seção 0 do prompt quando ela for revisada.
- Uma consulta ao catálogo do Firebird com `LIST()` não respondeu em 140 s pelo MCP (26/11); não repetir.
