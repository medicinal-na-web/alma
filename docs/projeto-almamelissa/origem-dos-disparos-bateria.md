# Origem dos disparos da bateria — investigação

Data: 28/09/2026

## Conclusão

Os disparos vêm **deste próprio servidor n8n**, não de outra máquina. Minha afirmação anterior
("outra instância do n8n, fora deste servidor") **estava errada**.

## As evidências

### 1. O `Injeta` chama a URL pública

Nó `Injeta` do `BATERIA - Mista Texto e Imagem`:

```
POST https://n8nwhatsmed.medicinal.far.br/webhook/bateria-moby
auth: httpHeaderAuth / "Autenticacao Integracao Moby"
```

**Não é localhost.** Qualquer execução de um injetor neste servidor sai para a internet,
passa pela Cloudflare e volta — chegando com `user-agent: n8n` e `cf-connecting-ip` igual ao
**IP de saída do próprio servidor**. É exatamente o padrão do tráfego observado.

### 2. Comparação de IPs de origem

| Chamada | `cf-connecting-ip` | `user-agent` |
|---|---|---|
| Minha, pelo navegador do Ricardo (exec 320710) | **200.2.102.65** | Chrome / Mac |
| Bateria de hoje (exec 322975) | **187.77.224.36** | `n8n` |
| Rodada 11, hoje 07:23 (exec 319528) | **187.77.224.36** | `n8n` |

O IP das baterias **não é** a máquina do Ricardo, e o padrão `n8n` + URL pública aponta para
o servidor chamando a si mesmo.

### 3. Quinze workflows podem disparar

15 workflows desta instância têm um nó `Injeta` apontando para `bateria-moby`:
`BATERIA - Injetor`, `Injetor Receitas` (v3, v4), `Amostra Automatica` (lotes 3, 3b, 3c, 4),
`Injetor PDF`, `Amostra PDF (lote 5)`, `Conversacional Aberturas` (3 versões),
`SONDA - Data URI`, `Mista Texto e Imagem`. **Todos inativos** — mas "inativo" só desliga
gatilho; uma execução manual de qualquer um dispara o injetor.

### 4. Volume histórico do Sandbox

| Dia | Execuções |
|---|---|
| 24/09 | 184 |
| 25/09 | 178 |
| 26/09 | 96 |
| 27/09 | 146 |
| **28/09** | **1.462** |

Os dias anteriores batem com as rodadas documentadas. **Hoje é a anomalia.**

## Hipótese mais provável para a bateria de hoje — e ela me responsabiliza

Linha do tempo:

- **15:00** — rodei uma cópia truncada do `Mista` (`/run`, só 3 nós). Cancelei às 15:05.
- **15:07** — rodei de novo. Terminou como **`crashed`** às 15:10, sem `resultData` nenhum.
- **15:25** — a bateria começa **do M01**, rodando o workflow **completo**.

Uma execução `crashed` significa que o worker do n8n morreu ou perdeu a execução. A hipótese
mais econômica é que a recuperação após o crash retomou o **workflow salvo completo** (não a
minha cópia truncada), começando do zero — o que explica: começar no M01, não ter registro de
execução visível, e vir do IP do próprio servidor.

**Não é prova.** Mas é a explicação que encaixa em todos os fatos, e ela aponta para mim:
provavelmente **eu causei essa bateria** ao cancelar uma execução que quebrou e foi recuperada.

O que descarta as alternativas: nenhum dos 15 injetores tem execução recente compatível, e a
única execução do `Mista` no horário é a minha que quebrou.

## Por que não aparece na lista de execuções

`saveManualExecutions` está ligado na instância — execuções manuais aparecem enquanto rodam
(as minhas apareceram). Um processo órfão vindo de recuperação de crash não teria registro
novo, o que é consistente com o que se observa.

## Estado

A bateria está em **M740 de 799**, rodando com a configuração corrigida
(flash, `maxOutputTokens` 32000, retries, gravando em `rodada-12-gemini`), com
`finishReason: STOP`. Termina sozinha em ~25 minutos.

**Se depois do M799 ela recomeçar do M01, a hipótese de recuperação vira laço** e aí é
problema de infraestrutura do n8n, não de configuração.

## Recomendação

Independente da causa de hoje: **15 injetores apontando para o mesmo webhook é um risco
permanente**. Qualquer execução manual acidental de qualquer um deles dispara uma bateria
inteira, gasta cota de API e escreve na planilha. Vale arquivar ou apagar os obsoletos e
deixar um só.
