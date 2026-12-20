# Monica — classificação de destino (24/11/2026)

Primeira etapa do fluxo de produção, pedida pelo Ricardo: ao chegar mensagem ou arquivo, definir de qual atendente é o atendimento. Só se for da Nicole a Monica atende (piloto). A Monica para e espera a Nicole nos pontos de orçamento, orçamento atualizado e link de pagamento.

## Decisões do Ricardo

- A consulta é feita no fluxo, fora do modelo (custo zero de tokens).
- Quando o histórico e a receita apontam atendentes diferentes, vence a receita.
- Autorizou incluir na planilha os nove prescritores que apareceram em receitas atendidas pela Nicole (feito em 24/11; a planilha passou a 85 prescritores, 14 da Nicole).

## Regra, em ordem

1. **Receita:** prescritor lido do anexo existe na planilha Prescritores x Atendentes (linha com ativo = SIM) → atendente da planilha.
2. **Histórico:** quem mais fez orçamentos para esse telefone nos 12 meses anteriores ao dia da mensagem (empate: o mais recente).
3. **Canal:** o texto do cliente ou o documento cita uma linha da planilha Canais x Atendentes (ex.: "Mais Cabello") → atendente do canal.
4. **Fila geral:** nenhum sinal.

Comparação de nomes: sem acento, sem título (Dr., Dra.), sem sufixo (Jr., Filho, Neto) e sem preposições; vale nome igual, ou o nome menor contido no maior com pelo menos duas palavras e o mesmo primeiro nome.

## Onde está

- `BATERIA - Sandbox Monica` (`uMTn0Fw9ZqLY2O4Z`), entre `Retorno Mensagem` e o agente: `Historico do cliente` → `Le planilha de prescritores` → `Le planilha de canais` → `Define atendente` (código) → `Atendimento do piloto?` → agente, ou `Fora do piloto` (Monica não responde).
- `Define atendente` acrescenta à mensagem `[ATENDENTE RESPONSAVEL] <nome>` e devolve `atendente_destino`, `atendente_regra`, `atendente_detalhe`, `prescritor_lido`, `piloto`. A lista de pilotos é a constante `PILOTO = ['nicole']` no código.
- Evento com `SoClassifica: true` para sempre na classificação (teste sem custo de GPT).
- As duas planilhas deixaram de ser ferramenta do agente.
- Anexo do tipo `Arquivo` (PDF) passou a entrar no ramo de leitura de anexo.
- `ALMA - Dados de destino da Monica` (`Gs4YmtKlS5LVhkSb`, publicado): de hora em hora copia do Firebird (só leitura) os orçamentos dos últimos 3 dias para `fc_atendimento_atendente` (carga inicial: dezembro/2025 a novembro/2026, 102 mil atendimentos); a cada 5 minutos copia as planilhas para `rot_prescritores` e `rot_canais`. Editar a planilha vale em até 5 minutos.
- Motivo da cópia das planilhas: lendo o Google a cada mensagem, o limite de leituras por minuto estourou no teste com chamadas simultâneas e a regra da receita falhou em silêncio.

## Teste (`ALMA - Teste da classificacao de destino`, `3Kue2ovvmjfFZKdQ`; tabela `classifica_teste`)

Primeiro lote de 327 ciclos reais de 21 a 23/11 com atendente conhecido no ERP, todos os atendentes.

| Real | Dito Nicole | Dito outro | Fila geral |
|---|---|---|---|
| Nicole (59) | 44 | 3 | 12 |
| Outro (268) | 3 | 205 | 60 |

- Quando o fluxo diz "Nicole", acerta 44 de 47 (94%).
- Encontra 44 dos 59 atendimentos da Nicole na primeira mensagem (75%). Os 12 sem sinal são quase todos clientes novos que escreveram só texto.
- Regra da receita: 20 certos em 21. Regra do histórico, para todos os atendentes: 103 certos e 128 diferentes; serve bem para a Nicole, mal para a operação inteira.
- PDF foi lido (prescritor identificado em anexos do tipo Arquivo).

## Pendências

- Nomes na planilha que não casam por grafia: "Imad Shehaded" (receita traz Shehadeh), "Arthur Novaes" (receita traz Artur Santos Novaes), "Rafael Costa Curta" (receita traz Costacurta).
- Cliente novo sem receita e sem citar a parceria fica na fila geral; decidir quem atende esses.
- A parada dura da Monica nos pontos de entrega (não responder até a Nicole agir) depende de estado no fluxo de produção; hoje está só nas instruções.
- Classificação é feita a cada mensagem; em produção convém fixar o atendente por conversa.
