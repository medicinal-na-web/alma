-- So SELECT. Rodam no fluxo manual do n8n "ALMA - Robo repeticao: conferir requisicao" (2Yqgg1AT0SO6suki), na replica.

-- 1) ANTES: gera a linha da fila.csv (uma por requisicao e serie; o mesmo pedido pode ter varias).
--    QSP = como esta na requisicao original. S so quando um unico componente, o ultimo, tem Q.S.P.: a tela pergunta uma vez, sobre ele.
--    '?' = cabecalho e componentes nao combinam: o robo recusa.
--    O robo so aceita ITENS_CONTROLADOS = 0, ITENS_SEM_CADASTRO = 0 e CLIENTE = CLIENTE_PEDIDO.
--    Olha o produto (CDPRO) e o principal (CDPRIN): so pelo CDPRO, sinonimo de controlado passava.
--    Olha todos os itens da requisicao, inclusive o que compoe capsulas e bases (TPCMP 'R').
SELECT r.NRRQU AS REQUISICAO, r.SERIER AS SERIE, r.CDCLI AS CLIENTE,
  (SELECT FIRST 1 m.CDCLIWEB FROM FC0M000 m WHERE m.NRPEDIDO = :pedido AND m.CDFILPEDIDO = 31) AS CLIENTE_PEDIDO,
  (SELECT COUNT(*) FROM FC12110 i LEFT JOIN FC03000 p ON p.CDPRO = i.CDPRO LEFT JOIN FC03000 q ON q.CDPRO = i.CDPRIN
    WHERE i.CDFIL = r.CDFIL AND i.NRRQU = r.NRRQU AND i.SERIER = r.SERIER
      AND (TRIM(COALESCE(p.PORTA, '')) <> '' OR p.INDSNGPC = 'S' OR TRIM(COALESCE(q.PORTA, '')) <> '' OR q.INDSNGPC = 'S'
        OR TRIM(COALESCE(i.PORTA, '')) <> '' OR COALESCE(i.QTREALPSICO, 0) > 0)) AS ITENS_CONTROLADOS,
  (SELECT COUNT(*) FROM FC12110 i LEFT JOIN FC03000 p ON p.CDPRO = i.CDPRO LEFT JOIN FC03000 q ON q.CDPRO = i.CDPRIN
    WHERE i.CDFIL = r.CDFIL AND i.NRRQU = r.NRRQU AND i.SERIER = r.SERIER AND p.CDPRO IS NULL AND q.CDPRO IS NULL) AS ITENS_SEM_CADASTRO,
  CASE
    WHEN r.INDQSP = 'N' AND NOT EXISTS (SELECT 1 FROM FC12110 i WHERE i.CDFIL = r.CDFIL AND i.NRRQU = r.NRRQU AND i.SERIER = r.SERIER AND i.TPCMP = 'C' AND i.INDQSP = 'S') THEN 'N'
    WHEN r.INDQSP = 'S' AND (SELECT COUNT(*) FROM FC12110 i WHERE i.CDFIL = r.CDFIL AND i.NRRQU = r.NRRQU AND i.SERIER = r.SERIER AND i.TPCMP = 'C' AND i.INDQSP = 'S') = 1
      AND (SELECT FIRST 1 i.INDQSP FROM FC12110 i WHERE i.CDFIL = r.CDFIL AND i.NRRQU = r.NRRQU AND i.SERIER = r.SERIER AND i.TPCMP = 'C' ORDER BY i.ITEMID DESC) = 'S' THEN 'S'
    ELSE '?' END AS QSP
FROM FC12100 r WHERE r.CDFIL = 1 AND r.NRRQU = :requisicao AND r.SERIER = :serie;

-- 2) DEPOIS: o orcamento novo tem os mesmos componentes e doses da requisicao, e entrou no pedido?
--    Certo = FALTANDO 0, SOBRANDO 0, NO_PEDIDO 1, QSP_IGUAL 1. Rodar para cada orcamento do pedido.
SELECT
  (SELECT COUNT(*) FROM FC12110 i WHERE i.CDFIL = 1 AND i.NRRQU = :requisicao AND i.SERIER = :serie AND i.TPCMP = 'C' AND NOT EXISTS (
     SELECT 1 FROM FC15110 o WHERE o.CDFIL = 1 AND o.NRORC = :orcamento AND o.SERIEO = '0' AND o.TPCMP = 'C' AND o.CDPRO = i.CDPRO AND o.QUANT = i.QUANT AND o.UNIDA = i.UNIDA AND COALESCE(o.INDQSP, 'N') = COALESCE(i.INDQSP, 'N'))) AS FALTANDO,
  (SELECT COUNT(*) FROM FC15110 o WHERE o.CDFIL = 1 AND o.NRORC = :orcamento AND o.SERIEO = '0' AND o.TPCMP = 'C' AND NOT EXISTS (
     SELECT 1 FROM FC12110 i WHERE i.CDFIL = 1 AND i.NRRQU = :requisicao AND i.SERIER = :serie AND i.TPCMP = 'C' AND i.CDPRO = o.CDPRO AND i.QUANT = o.QUANT AND i.UNIDA = o.UNIDA AND COALESCE(i.INDQSP, 'N') = COALESCE(o.INDQSP, 'N'))) AS SOBRANDO,
  (SELECT COUNT(*) FROM FC0M000 m JOIN FC0M100 x ON x.IDPEDIDO = m.ID WHERE m.NRPEDIDO = :pedido AND m.CDFILPEDIDO = 31 AND x.NRORC = :orcamento) AS NO_PEDIDO,
  (SELECT COUNT(*) FROM FC12100 r JOIN FC15100 o ON o.CDFIL = r.CDFIL AND o.NRORC = :orcamento AND o.SERIEO = '0' WHERE r.CDFIL = 1 AND r.NRRQU = :requisicao AND r.SERIER = :serie AND r.INDQSP = o.INDQSP) AS QSP_IGUAL
FROM RDB$DATABASE;
