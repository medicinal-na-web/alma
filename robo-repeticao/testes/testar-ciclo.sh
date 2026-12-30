#!/bin/bash
# Testa a ordem e as paradas do ciclo.ps1 com etapas de mentira (nao toca em tela). Precisa de pwsh. Uso: testar-ciclo.sh <caminho do pwsh>
P=${1:-pwsh}; cd "$(dirname "$0")/.."; falhas=0
caso() { # nome "opcoes" resposta etapaQueFalha codigo deveTer naoDeveTer [linha extra do registro] [preco] [linha que nao grava] [detalhe da 2a]
  local d=$(mktemp -d); cp ciclo.ps1 $d/
  printf 'pedido;requisicao;serie\n10000001;100001;0\n10000001;100002;1\n10000002;5;0\n' >$d/fila.csv
  printf 'quando;pedido;requisicao;serie;situacao;orcamento;preco;detalhe\n' >$d/registro.csv; [ -n "$8" ] && echo "$8" >>$d/registro.csv
  for e in crm robo enviar liberar; do
    echo "Write-Host \"CHAMOU $e \$args\"; Add-Content \$PSScriptRoot/ordem.txt $e" >$d/$e.ps1
    [ $e = robo ] && cat >>$d/$e.ps1 <<X
if (\$args[0] -eq 'gravar') { \$o = 500; foreach (\$l in 'q;10000001;100001;0;GRAVADO;501;${9:-R\$1.180,50};', 'q;10000001;100002;1;GRAVADO;502;R\$12,00;${11:-x}') { if (\$l -notmatch '${10:-nenhuma}') { Add-Content \$PSScriptRoot/registro.csv \$l } } }
X
    if [ "$4" = $e ]; then echo 'exit 1'; elif [ "$4" = recusa ] && [ $e = enviar ]; then echo 'exit 3'; else echo 'exit 0'; fi >>$d/$e.ps1
  done
  echo "$3" | $P -NoProfile -File $d/ciclo.ps1 $2 >$d/saida.txt 2>&1; local rc=$?; touch $d/ordem.txt
  echo "ordem:$(tr '\n' ' ' <$d/ordem.txt)" >>$d/saida.txt
  if [ $rc = $5 ] && grep -qE -- "$6" $d/saida.txt && ! grep -qE -- "$7" $d/saida.txt; then echo "ok    $1"; else echo "FALHA $1 (rc=$rc)"; cat $d/saida.txt; falhas=1; fi; rm -rf $d; }
T='-Telefone 44999999999'
caso ensaio '10000001' '' - 0 'ordem:crm robo liberar $' 'gravar -Pedido|PAREI'
caso ensaiolibera '10000001' '' - 0 'CHAMOU liberar 10000001 -Ensaio' 'PAREI'
caso gravarlibera "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' - 0 'CHAMOU liberar 10000001 *$' 'liberar 10000001 -Ensaio'
caso tudo "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' - 0 'ordem:crm robo enviar liberar $' 'PAREI'
caso naoentregue "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' recusa 1 'ordem:crm robo enviar liberar $' 'Ciclo completo'
caso avisarecusa "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' recusa 1 'nao entregou a mensagem' 'Ciclo completo'
caso envioparou "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' enviar 1 'ordem:crm robo enviar $' 'nao entregou a mensagem|Ciclo completo'
caso parametros "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' - 0 'enviar 10000001 -Orcamentos 501,502 -Total 1.192,50 -Telefone 44999999999 -Enviar' 'PAREI'
caso soma-anteriores "10000001 $T -Gravar" 'GRAVAR' - 0 'Orcamentos 499,501,502 -Total 1.372,50' 'PAREI|-Enviar' 'q;10000001;99;0;GRAVADO;499;R$180,00;'
caso soutropedido "10000001 $T -Gravar" 'GRAVAR' - 0 'Orcamentos 501,502 ' 'PAREI' 'q;10000002;99;0;GRAVADO;499;R$180,00;'
caso sogravar "10000001 $T -Gravar" 'GRAVAR' - 0 'ordem:crm robo enviar $' 'PAREI|-Enviar'
caso semconfirmar "10000001 $T -Gravar -Enviar" 'GRAVAR' - 1 'ordem: *$' 'CHAMOU'
caso semtelefone '10000001 -Gravar' 'GRAVAR' - 1 'Falta o -Telefone' 'CHAMOU'
caso enviarsozinho "10000001 $T -Enviar" 'GRAVAR E ENVIAR' - 1 'so vale junto' 'CHAMOU'
caso foradafila '10000009' '' - 1 'nao tem o pedido' 'CHAMOU'
caso jagravada "10000001 $T -Gravar" 'GRAVAR' - 1 'Nao repito' 'CHAMOU' 'q;10000001;100002;1;GRAVADO;499;R$180,00;'
caso paradanomeio "10000001 $T -Gravar" 'GRAVAR' - 1 'Nao repito' 'CHAMOU' 'q;10000001;100002;1;GRAVANDO;;;'
caso falhacrm "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' crm 1 'ordem:crm $' 'Pode ter gravado'
caso falharobo "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' robo 1 'ordem:crm robo $' 'CHAMOU enviar'
caso falhaenvio "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' enviar 1 'ordem:crm robo enviar $' 'CHAMOU liberar'
caso faltaregistro "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' - 1 'Sem registro de gravacao: 100002-1' 'CHAMOU enviar' '' '' 100002
caso precoruim "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' - 1 'ilegivel' 'CHAMOU enviar' '' '?'
caso precofora "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' - 4 'ordem:crm robo liberar $' 'CHAMOU enviar|PAREI' '' '' '' 'x | PRECO: fora da faixa: antes 1'
caso precomotivo "10000001 $T -Gravar -Enviar" 'GRAVAR E ENVIAR' - 4 'NAO ENVIEI. 100002-1 PRECO: fora da faixa: antes 1\. ' 'CHAMOU enviar' '' '' '' 'x | PRECO: fora da faixa: antes 1 | y'
caso canceladafora "10000001 $T -Gravar" 'GRAVAR' - 0 'Orcamentos 501,502 -Total 1.192,50' 'PAREI' $'q;10000001;99;0;GRAVADO;499;R$180,00;\nq;10000001;;;CANCELADO;499;;'
exit $falhas
