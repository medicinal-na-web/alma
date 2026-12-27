#!/bin/bash
# Testa a ordem e as paradas do escolher.ps1 com etapas de mentira (nao toca em tela). Precisa de pwsh. Uso: testar-escolher.sh <caminho do pwsh>
P=${1:-pwsh}; cd "$(dirname "$0")/.."; falhas=0
caso() { # nome "opcoes" resposta etapaQueFalha codigo deveTer naoDeveTer [linha que o robo registra]
  local d=$(mktemp -d); cp escolher.ps1 $d/; printf 'quando;pedido;requisicao;serie;situacao;orcamento;preco;detalhe\n' >$d/registro.csv
  for e in crm robo enviar liberar; do
    echo "Write-Host \"CHAMOU $e \$args\"" >$d/$e.ps1; [ $e = robo ] && echo "if (\$args -contains '-Valendo') { Add-Content \$PSScriptRoot/registro.csv '${8:-q;10000001;;;ESCOLHA;502;1.180,50;x}' }" >>$d/$e.ps1
    echo "exit $([ "$4" = $e ] && echo 1 || echo 0)" >>$d/$e.ps1
  done
  echo "$3" | $P -NoProfile -File $d/escolher.ps1 $2 >$d/saida.txt 2>&1; local rc=$?; echo "ordem:$(grep -oP '^CHAMOU \K\w+' $d/saida.txt | tr '\n' ' ')" >>$d/saida.txt
  if [ $rc = $5 ] && grep -qE -- "$6" $d/saida.txt && ! grep -qE -- "$7" $d/saida.txt; then echo "ok    $1"; else echo "FALHA $1 (rc=$rc)"; cat $d/saida.txt; falhas=1; fi; rm -rf $d; }
B='10000001 -Cancelar 00501,00503 -Ficam 00502'; T='-Telefone 44999999999'
caso ensaio "$B" '' - 0 'ordem:crm robo liberar $' 'Valendo|PAREI'
caso argumentos "$B" '' - 0 'robo escolher -Pedido 10000001 -Cancelar 00501,00503 -Ficam 00502' 'PAREI'
caso cancela "$B $T -Valendo" CANCELAR - 0 'enviar 10000001 -Orcamentos 502 -Total 1.180,50 -Telefone 44999999999$' 'liberar|PAREI'
caso tudo "$B $T -Valendo -Enviar" 'CANCELAR E ENVIAR' - 0 'ordem:crm robo enviar liberar $' 'PAREI'
caso semconfirmar "$B $T -Valendo -Enviar" CANCELAR - 1 'Desisti' 'CHAMOU'
caso enviarsozinho "$B $T -Enviar" 'CANCELAR E ENVIAR' - 1 'so vale junto' 'CHAMOU'
caso semtelefone "$B -Valendo" CANCELAR - 1 'Falta o -Telefone' 'CHAMOU'
caso falharobo "$B $T -Valendo -Enviar" 'CANCELAR E ENVIAR' robo 1 'pode ja estar cancelado' 'CHAMOU enviar'
caso falhacrm "$B" '' crm 1 'ordem:crm $' 'pode ja estar'
caso semtotal "$B $T -Valendo -Enviar" 'CANCELAR E ENVIAR' - 1 'Nao achei o total' 'CHAMOU enviar' 'q;10000001;;;ESCOLHA;502;?;x'
exit $falhas
