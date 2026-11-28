# Integração Recompra → Mônica

Estado: **desenho**. Nada disso está ligado. Repositório da recompra: `medicinal-na-web/recompra`.

## O que a recompra faz

- Supabase formulaCerta. Tabelas: `recompra_produto` (painel), `recompra_ciclo` (uma linha por fórmula retirada, com data do lembrete), `recompra_envio`, `recompra_resposta`, `recompra_optout`, `recompra_acesso`.
- n8n principal: `RECOMPRA - Carga diaria FC para formulaCerta` (FC12100/FC12110 + cliente).
- n8n WhatsMed:
  - `RECOMPRA - Disparo dos lembretes (Moby 8401-4552)` (`ou9sSIqik8Xf6ZNz`), simulado;
  - `RECOMPRA - Respostas aos botoes (Moby 8401-4552)` (`v225ys2ShJR0X7oN`), inativo: lê `moby_mensagens` do 554484014552 e chama `recompra_registra_respostas` (classes `quer_repetir`, `optout`, `outra`; marca também quando a equipe respondeu).
- Portal: `https://n8nbmmed.medicinal.far.br/webhook/recompra`.
- Template (a aprovar, categoria Marketing): `recompra_lembrete`, variáveis `{{1}}` primeiro nome e `{{2}}` produto, botões "Quero repetir" e "Não quero lembretes".

## Contrato proposto (só para "Quero repetir")

O fluxo de respostas da recompra chama `POST /webhook/bateria-moby` com o evento da Moby da resposta do cliente, mais:

```json
{
  "MensagemEnviada": false, "Filial": 2, "CanalParticularidade": ["whatsapp"], "Anexos": [],
  "Sombra": true, "AvaliaTudo": true,
  "HistoricoConversa": [{ "quem": "farmacia", "quando": "DD/MM HH:MM", "texto": "<texto do lembrete enviado>" }],
  "Recompra": {
    "produto": "Minoxidil oral", "cdfil": 1, "nrrqu": 123456, "serier": "0",
    "dt_retirada": "2026-10-01", "volume": 90, "cdfunre": 0, "vendedor_nome": "<nome curto>"
  }
}
```

"Não quero lembretes" **nunca** chega à Mônica.

## Mudanças necessárias no Sandbox (seção 10 a do ALMA.md)

1. `Define atendente`: se `Recompra` existe → `atendente_regra = "historico"`, `atendente_detalhe = "recompra"`, `repeticao = true`, `fase = "vendedor"`. Vendedor que não atende mais → fila geral em triagem.
2. Nome curto do vendedor: vem em `vendedor_nome` (a recompra resolve) ou o Sandbox resolve por `cdfunre`.
3. Aviso `[RECOMPRA]` com produto, retirada e volume: não pedir print nem perguntar qual fórmula; confirmar a repetição e seguir como o vendedor.

## Pendências

| Pendência | Dono |
|---|---|
| Guardar `cdfunre` (e nome curto) em `recompra_ciclo` | recompra |
| Confirmar como a Moby entrega o clique do botão | primeiro envio real |
| Triagem da ALMA ignorar o 4552 com lembrete recente (evita resposta dupla e memória cruzada) | ALMA |
| Regra `Recompra` no `Define atendente` + aviso `[RECOMPRA]` | ALMA |
| Decidir se o 4552 entra no piloto | Ricardo |
| Fluxo de envio real (endpoint de produção, token, blocos com atraso, guarda-humano) | ALMA, depois de autorizado |
