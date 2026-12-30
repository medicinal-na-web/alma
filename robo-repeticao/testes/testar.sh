#!/bin/bash
# Testa o robo contra telas de mentira. Precisa de mono-mcs, wine com wine-mono e um DISPLAY. Uso: testar.sh "comando do wine" [so os casos que casam com a regex]
W=${1:-wine}; SO=${2:-.}; cd "$(dirname "$0")"; T=$(mktemp -d); falhas=0
mcs -langversion:5 -target:winexe -r:System.Windows.Forms -r:System.Drawing -out:$T/Falso.exe Falso.cs || exit 1
mcs -langversion:5 -out:$T/Roda.exe Roda.cs ../Robo.cs || exit 1
mcs -langversion:5 -main:Junto -r:System.Windows.Forms -r:System.Drawing -out:$T/Junto.exe Junto.cs Falso.cs Roda.cs ../Robo.cs || exit 1
caso() { # nome cenario modo controlados clientePedido codigoEsperado deveTer(regex) naoDeveTer(regex) [registro.csv] [capsulas,potes,original ou -] [serie:qsp,...  C no fim = controlada] [desconto/precoantes/precopago]
  [[ $1 =~ $SO ]] || return
  local d=$T/$1; mkdir -p $d; [ -n "$9" ] && cp "$9" $d/registro.csv
  local prog=Roda.exe; if [[ $3 == escolh* || $3 == aprov* ]]; then prog="Junto.exe $2 Z:$d/tela.log"; else $W $T/Falso.exe $2 "Z:$d/tela.log" </dev/null >/dev/null 2>&1 & sleep 3; fi
  timeout 150 $W $T/$prog "Z:$d" $3 $4 $5 ${10:--} ${11:-${12:+0:N}} ${12} </dev/null >$d/saida.txt 2>/dev/null; local rc=$?
  touch $d/tela.log $d/registro.csv; cat $d/saida.txt $d/tela.log $d/registro.csv >$d/tudo
  if [ $rc = $6 ] && grep -qE "$7" $d/tudo && ! grep -qE "$8" $d/tudo; then echo "ok    $1"; else echo "FALHA $1 (rc=$rc)"; cat $d/tudo; falhas=1; fi
  $W taskkill /F /IM Falso.exe >/dev/null 2>&1; sleep 1; }
timeout 60 $W $T/Roda.exe "Z:$T" inspeciona 0 53 >/dev/null 2>&1 # aquece o wine: o primeiro programa demora a abrir
caso gravar normal gravar 0 53 0 'Gravado o orcamento 246199, R\$180,00' 'ENCAMINHOU|PAREI|contem=[^9]'
printf "x;10717815;224449;0;GRAVADO;1;1;\n" >$T/ja.csv
caso repetir normal gravar 0 53 1 'Nao repito' 'req=|GRAVOU' $T/ja.csv
caso ensaiodepois normal ensaio 0 53 0 'orc=Fechou' 'GRAVOU|PAREI' $T/ja.csv
caso ensaio normal ensaio 0 53 0 'orc=Fechou' 'GRAVOU|ENCAMINHOU|PAREI'
caso orcaberta orcaberta ensaio 0 53 0 'fechou a que sobrou' 'PAREI|GRAVOU'
caso outraatencao outraatencao ensaio 0 53 1 'nao conheco ao cancelar' 'Atenção=Sim|GRAVOU'
caso ia ia gravar 0 53 0 'Atenção=Sim' 'PAREI'
caso outrapergunta outrapergunta gravar 0 53 1 'nao conheco: "Aviso' 'Aviso=Sim|GRAVOU'
caso reaproveita reaproveita ensaio 0 53 0 'av2' 'GRAVOU|PAREI'
caso controlado normal gravar 1 53 1 'controlado' 'req=|GRAVOU'
caso cliente-do-pedido normal gravar 0 99 1 'nao e o cliente do pedido' 'req=|GRAVOU'
caso outropedido outropedido gravar 0 53 1 'O pedido aberto nao e' 'req=|GRAVOU'
caso datavelha datavelha gravar 0 53 1 'data final do filtro' 'req=|GRAVOU'
caso outrocliente outrocliente gravar 0 53 1 'codigo do cliente 53' 'func=|GRAVOU'
caso naorepetida naorepetida gravar 0 53 1 'Form. Repetida' 'func=|GRAVOU'
caso desconhecida desconhecida gravar 0 53 1 'nao conheco: "Intera' 'Interações graves=|GRAVOU'
caso outraconfirmacao outraconfirmacao gravar 0 53 1 'nao e "Dados corretos' 'Confirmação=|GRAVOU'
caso travada travada gravar 0 53 1 'nao andou' 'GRAVOU'
caso erronofim erronofim gravar 0 53 1 'pode ja ter sido gravado' 'Erro=|GRAVADO;'
caso capsulas normal ensaio 0 53 0 'contem=60,00' 'GRAVOU|PAREI' '' 60,-,UN/1/90/1
caso capsulasgravar normal gravar 0 53 0 'contem=30,00' 'PAREI' '' 30,-,UN/1/90/1
caso proibida normal gravar 0 53 1 'nao esta em capsulas_permitidas' 'req=|GRAVOU' '' 45,-,UN/1/90/1
caso naomudou naomudou gravar 0 53 1 'contem 90, potes 1 antes de Dados corretos, e eu esperava' 'Confirmação=|GRAVOU' '' 60,-,UN/1/90/1
caso volumecap capsula gravar 0 53 0 'volume=60 potes=1' 'PAREI|contem=[^3]' '' 60,-,CAP/120/3/1
caso potes capsula gravar 0 53 0 'volume=120,00 potes=2' 'PAREI|contem=[^3]' '' -,2,CAP/120/3/1
caso capepotes capsula ensaio 0 53 0 'volume=90 potes=3' 'PAREI|GRAVOU|contem=[^3]' '' 90,3,CAP/120/3/1
caso unepotes normal gravar 0 53 0 'volume=1,00 potes=2' 'PAREI|contem=[^6]' '' 60,2,UN/1/90/1
caso originaldiferente capsula gravar 0 53 1 'antes de mudar, e eu esperava' 'func=|GRAVOU' '' 60,-,CAP/90/3/1
caso semoriginal capsula gravar 0 53 1 'Nao sei mudar' 'req=|GRAVOU' '' 60
caso creme capsula gravar 0 53 1 'Nao sei mudar' 'req=|GRAVOU' '' 60,-,G/30/30/1
caso potesdecreme capsula gravar 0 53 0 'volume=120,00 potes=2' 'PAREI|contem=[^3]' '' -,2,G/120/3/1
caso naoliberado capsula gravar 0 53 1 'nao esta liberado' 'req=|GRAVOU' '' '60,-,CAP/120/3/1!'
caso avisovolume avisovolume gravar 0 53 1 'Apareceu uma tela ao mudar' 'func=|GRAVOU' '' 60,-,CAP/120/3/1
caso mexeucontem mexeucontem gravar 0 53 1 'depois de mudar, e eu esperava' 'func=|GRAVOU' '' 60,-,CAP/120/3/1
caso semcaixas semcaixas gravar 0 53 1 'Nao achei as linhas' 'func=|GRAVOU' '' 60,-,CAP/120/3/1
caso real real ensaio 0 53 0 'Segundo OK' 'PAREI|GRAVOU|OK 3' '' 60,2,CAP/120/3/1
caso realigual real ensaio 0 53 0 'Codigo do funcionario' 'PAREI|GRAVOU|OK 2'
caso realpotes real gravar 0 53 0 'volume=120,00 potes=2' 'PAREI|OK 3' '' -,2,G/120/3/1
caso recalcula recalcula gravar 0 53 0 'CAPSULAS POR DOSE recalculadas pelo sistema: de 3 para 2' 'PAREI' '' 60,2,CAP/120/3/1
caso contemestranho contemestranho gravar 0 53 1 'antes de Dados corretos, e eu esperava' 'GRAVOU' '' 60,2,CAP/120/3/1
caso recalculag recalcula gravar 0 53 1 'antes de Dados corretos, e eu esperava' 'GRAVOU' '' -,2,G/120/3/1
caso telanocampo telanocampo gravar 0 53 1 'nao conheco: "Aviso' 'func=|GRAVOU' '' 60,2,CAP/120/3/1
caso desconto normal gravar 0 53 0 'preco final R.135,00|R.135,00' 'PAREI|PRECO:' '' - '' 25/180.00
caso arredonda normal gravar 0 53 0 'desconto=59.*final=R.121,00' 'PAREI|PRECO:' '' - '' 33/180.00
caso arredondabaixo normal gravar 0 53 0 'desconto=58,?.*final=R.122,00' 'PAREI|PRECO:' '' - '' 32/180.00
caso descontozero normal gravar 0 53 0 'desconto=0(.00)? final=R.180,00' 'PAREI|PRECO:' '' - '' 0/160.00
caso subiu normal gravar 0 53 0 'PRECO: fora da faixa: antes R. 150.00, agora R. 180.00' 'PAREI|desconto=[^0]' '' - '' 25/150.00
caso caiu normal gravar 0 53 0 'PRECO: fora da faixa' 'PAREI|desconto=[^0]' '' - '' 25/240.00
caso sempreco normal gravar 0 53 0 'PRECO: nao tenho o preco' 'PAREI|desconto=[^0]' '' - '' 25/
caso descontoalto normal gravar 0 53 1 'acima do limite' 'req=|GRAVOU' '' - '' 41/180.00
caso mantem normal gravar 0 53 0 'final=R.135,00' 'PAREI|PRECO:' '' - '' 25/180.00/135.00
caso mantemsubiu normal gravar 0 53 0 'desconto=60(.00|,00)?.*final=R.120,00' 'PAREI|PRECO:' '' - '' 25/160.00/120.00
caso mantemsemdesconto normal gravar 0 53 0 'final=R.170,00' 'PAREI|PRECO:' '' - '' 0/170.00/170.00
caso mantemcentavos normal gravar 0 53 0 'final=R.125,00' 'PAREI|PRECO:' '' - '' 30/180.00/125.90
caso mantemmenor normal gravar 0 53 0 'final=R.180,00' 'PAREI|PRECO:' '' - '' 0/200.00/190.00
caso mantemalto normal gravar 0 53 0 'PRECO: manter o valor pago daria desconto acima' 'PAREI|desconto=[^0]' '' - '' 40/160.00/96.00
caso descontorecusado descontorecusado gravar 0 53 1 'pode ja ter sido gravado' 'GRAVADO;' '' - '' 25/180.00
caso qspsim normal gravar 0 53 0 'Componente=Sim' 'PAREI|Componente=N' '' - 0:S
caso qspnao normal gravar 0 53 0 'Componente=N' 'PAREI|Componente=Sim' '' - 0:N
caso qspdesconhecido normal gravar 0 53 1 'Nao sei como o Q.S.P.' 'req=|GRAVOU' '' - '0:?'
caso qspnaoperguntado semqsp gravar 0 53 1 'ficou N e na requisicao original e S' 'GRAVOU' '' - 0:S
caso qspnaomarcou naomarcou gravar 0 53 1 'ficou N e na requisicao original e S' 'GRAVOU' '' - 0:S
caso dosagem dosagem gravar 0 53 0 'DOSAGEM ACEITA.*2,00' 'PAREI|Atenção!=Cancelar'
caso dosagemcapsulas dosagem gravar 0 53 1 'quantidade alterada' 'Atenção!=OK|GRAVOU' '' 60,-,UN/1/90/1
caso outroaviso outroaviso gravar 0 53 1 'Aviso que eu nao conheco' 'Atenção!=OK|GRAVOU'
caso capacidade capacidade gravar 0 53 0 'CAPACIDADE DE ENTREGA: segui' 'PAREI|Atenção!=N'
caso duascapacidades duascapacidades gravar 0 53 1 'fora da ordem' 'GRAVADO;'
caso outrapergunta2 outrapergunta2 gravar 0 53 1 'fora da ordem' 'GRAVADO;|Atenção!=Sim'
caso qspduasvezes doisqsp gravar 0 53 1 'mais de uma vez' 'GRAVOU' '' - 0:S
caso varias varias gravar 0 53 0 '2 formula.s., orcamentos 246199,246200' 'PAREI|INCOMPLETO' '' - 0:N,1:S
caso variasensaio normal ensaio 0 53 0 'Formula 2 de 2' 'GRAVOU|PAREI' '' - 0:N,1:S
caso falhana2 falhana2 gravar 0 53 1 'INCOMPLETO: terminei 1 de 3' 'Formula 3 de' '' - 0:N,1:S,2:N
caso umacontrolada normal gravar 0 53 1 'Nao comecei nenhuma' 'req=|GRAVOU' '' - 0:N,1:SC
caso duplicada normal gravar 0 53 1 'esta duas vezes' 'req=|GRAVOU' '' - 1:N,1:N
caso variacoes real gravar 0 53 0 '224449;0/90/2;GRAVADO' 'PAREI' '' 60,2,CAP/120/3/1 0:N:60,0:N:90
printf "x;10717815;224449;0;GRAVADO;1;1;\n" >$T/outraqtd.csv
caso variacaodepois real gravar 0 53 0 '224449;0/60/2;GRAVADO' 'PAREI' $T/outraqtd.csv 60,2,CAP/120/3/1
printf "x;10717815;224449;0/60/2;GRAVADO;1;1;\n" >$T/mesmaqtd.csv
caso variacaorepetida real gravar 0 53 1 'Nao repito' 'req=|GRAVOU' $T/mesmaqtd.csv 60,2,CAP/120/3/1
caso duasquantidades real ensaio 0 53 1 'duas vezes na fila deste pedido, com a mesma' 'req=|GRAVOU' '' 60,2,CAP/120/3/1 0:N,0:N
caso escolhaensaio escolha escolher 246254,246258 246253,246260 0 'nada foi cancelado: ficam 246253,246260, total 560,70' 'MENU|PAREI|CANCELADO;'
caso escolhavale escolha escolhervalendo 246260,246254 246253,246258 0 'ESCOLHA;246258,246253;1.290,00' 'PAREI|MENU [^3]|em 24625[38]'
caso escolhaum escolha escolhervalendo 246254,246258,246253 246260 0 'ESCOLHA;246260;470,70' 'PAREI|MENU [^3]|em 246260'
caso escolhaextra escolha escolhervalendo 246254 246260 1 'e eu esperava 246254,246260' 'MENU|CANCELADO;'
caso escolhajacancelado escolhajacancelado escolhervalendo 246258 246253,246260 0 'ESCOLHA;246253,246260;560,70' 'PAREI|em 246254'
caso escolhadenovo escolhajacancelado escolhervalendo 246254,246258 246253,246260 1 'e eu esperava' 'MENU|CANCELADO;'
caso escolhalinha escolhalinha escolhervalendo 246254 246258,246253,246260 1 'a tela marcou 246258' 'MENU|CANCELADO;'
caso escolhamenu escolhamenu escolhervalendo 246254 246258,246253,246260 1 'nao e o que eu conheco: excluir' 'MENU|CANCELADO;'
caso escolhaaviso escolhaaviso escolhervalendo 246254 246258,246253,246260 1 'Apareceu uma tela ao cancelar|nao andou|Esperei' 'CANCELADO;|ESCOLHA;'
caso escolhanaomuda escolhanaomuda escolhervalendo 246254,246258 246253,246260 1 'ficar Cancelado' 'em 246258|CANCELADO;|ESCOLHA;'
D=$(date -d '+2 days' +%u); [ $D = 7 ] && D=$(date -d '+3 days' +%d/%m/%Y) || D=$(date -d '+2 days' +%d/%m/%Y)
printf "x;10717815;246258;0;APROVANDO;246258;1;\n" >$T/aprovado.csv
caso aprovaensaio aprova aprovar 246258 1200 0 'Nada foi aprovado' 'COMECOU|PAREI|APROVADO;'
caso aprovavale aprova aprovarvalendo 246258 1200 0 "RETIRADA=$D 16:00" 'PAREI|Atenção!=Incluir|Pesagem=Sim|Requisição=Sim'
caso aprovaregistra aprova aprovarvalendo 246258 1200 0 '246258;0;APROVADO;246258;' 'PAREI|Componente=N'
caso aprovanaoqsp aprovanaoqsp aprovarvalendo 246258 1200 0 'Componente=N' 'PAREI'
caso aprovaunico aprovaunico aprovarvalendo 246258 1200 0 'APROVADO;' 'PAREI'
caso aprovapicker aprovapicker aprovarvalendo 246258 1200 0 "RETIRADA=$D 16:00" 'PAREI|Atenção!=Incluir|Pesagem=Sim|Requisição=Sim'
caso aprovapickersolto aprovapickersolto aprovarvalendo 246258 1200 0 "RETIRADA=$D 16:00" 'PAREI|Atenção!=Incluir|Pesagem=Sim|Requisição=Sim'
caso aprovafundo aprovafundo aprovarvalendo 246258 1200 0 "RETIRADA=$D 16:00" 'PAREI|Atenção!=Incluir|Pesagem=Sim|Requisição=Sim'
caso aprovafundoensaio aprovafundo aprovar 246258 1200 0 'DESCARTOU' 'COMECOU|PAREI|APROVADO;'
caso aprovacapacidade aprovacapacidade aprovarvalendo 246258 1200 0 'CAPACIDADE DE ENTREGA: segui' 'PAREI|Atenção!=N'
caso aprovavalorerrado aprova aprovarvalendo 246258 1100 1 'vale 1200.00 e eu esperava' 'APROVAR|COMECOU'
caso aprovapreco aprovapreco aprovarvalendo 246258 1200 1 'e o cliente pagou 1.200,00' 'RETIRADA=|APROVADO;'
caso aprovaforadopedido aprova aprovarvalendo 246299 1200 1 'nao esta neste pedido' 'APROVAR'
caso aprovaontem aprova aprovarontem 246258 1200 1 'Data de retirada invalida' 'APROVAR'
caso aprovadenovo aprova aprovarvalendo 246258 1200 1 'Nao repito' 'APROVAR' $T/aprovado.csv
caso aprovaoutro aprovaoutro aprovarvalendo 246258 1200 1 'a formula do orcamento 246258' 'func=|COMECOU'
caso aprovacliente aprovacliente aprovarvalendo 246258 1200 1 'nao e do cliente' 'func=|COMECOU'
caso aprovadatarecusada aprovadatarecusada aprovarvalendo 246258 1200 1 'ao escrever .* na retirada' 'RETIRADA=|APROVADO;'
caso aprovaerro aprovaerro aprovarvalendo 246258 1200 1 'pode ja ter virado requisicao' 'APROVADO;|Pesagem='
echo "pasta: $T"; exit $falhas
