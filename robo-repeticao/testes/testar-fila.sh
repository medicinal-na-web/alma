#!/bin/bash
# Testa o fila.ps1 com uma fila e um ciclo de mentira (nao toca em tela nem no n8n). Precisa de pwsh e python3. Uso: testar-fila.sh <caminho do pwsh>
P=${1:-pwsh}; cd "$(dirname "$0")/.."; falhas=0; porta=8791
caso() { # nome "opcoes" resposta modoDaFila codigoDoCiclo codigo deveTer naoDeveTer [resposta da fila no lugar do pedido] [falhar resultado]
  local d=$(mktemp -d); cp fila.ps1 $d/; porta=$((porta+1)); echo "fila_url = http://127.0.0.1:$porta/f" >$d/config.txt
  printf 'quando;pedido;requisicao;serie;situacao;orcamento;preco;detalhe\nq;10000001;7;0;GRAVADO;501;R$1,00;\n' >$d/registro.csv
  echo "Write-Host \"CICLO \$args\"; if ('$ENTREGA') { Add-Content \$PSScriptRoot/enviados.csv ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ';10000001;501;$ENTREGA') }; exit $5" >$d/ciclo.ps1
  echo "Write-Host \"APROVA \$args\"; exit $5" >$d/aprova.ps1
  echo '2026-12-25 12:40:45;10000001;500;ENTREGUE' >$d/enviados.csv
  local ped='{"tem":true,"pedido":"10000001","modo":"'$4'","telefone":"44999999999","formulas":[{"requisicao":"7","serie":"0","cliente":"53","capsulas":"","qsp":"S"}]}'
  python3 - $porta "${9:-$ped}" "${10}" $d <<'Y' &
import sys,json,http.server
porta,ped,falha,d=int(sys.argv[1]),sys.argv[2],sys.argv[3],sys.argv[4]; vezes=[0]
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_POST(self):
        b=json.loads(self.rfile.read(int(self.headers['Content-Length']))); open(d+'/rede.txt','a').write('REDE '+json.dumps(b,sort_keys=True)+'\n')
        if self.headers.get('X-Alma-Fila')!='segredo': c,r=403,'{}'
        elif b['acao']=='pegar': vezes[0]+=1; c,r=200,(ped if vezes[0]==1 else '{"tem":false,"motivo":"Fila vazia."}')
        else: c,r=(500,'{}') if falha else (200,'{"ok":true}')
        self.send_response(c); self.send_header('Content-Type','application/json'); self.end_headers(); self.wfile.write(r.encode())
http.server.HTTPServer(('127.0.0.1',porta),H).serve_forever()
Y
  local srv=$!; sleep 0.6
  $P -NoProfile -Command "ConvertTo-SecureString '${CHAVE:-segredo}' -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $d/chave-fila.txt"
  echo "$3" | timeout 60 $P -NoProfile -File $d/fila.ps1 $2 -Intervalo 1 >$d/saida.txt 2>&1; local rc=$?; kill $srv; touch $d/rede.txt $d/fila.csv; cat $d/rede.txt $d/fila.csv >>$d/saida.txt
  if [ $rc = $6 ] && grep -qE -- "$7" $d/saida.txt && ! grep -qE -- "$8" $d/saida.txt; then echo "ok    $1"; else echo "FALHA $1 (rc=$rc)"; cat $d/saida.txt; falhas=1; fi; rm -rf $d; }
caso soensaia '-Uma' '' enviar 0 0 'CICLO 10000001 -Telefone 44999999999 -PelaFila$' '-Gravar|501'
caso anotou '-Uma' '' ensaio 0 0 '"resultado": "FEITO"' 'PAREI'
caso filacsv '-Uma' '' ensaio 0 0 '^10000001;7;0;53;53;0;0;;;;;;;S' 'PAREI'
caso gravasemenviar '-Gravar -Uma' 'GRAVAR' enviar 0 0 'PelaFila -Gravar$' 'Gravar -Enviar$'
caso enviatudo '-Gravar -Enviar -Uma' 'GRAVAR E ENVIAR' enviar 0 0 'PelaFila -Gravar -Enviar$' 'PAREI'
caso orcamento '-Gravar -Enviar -Uma' 'GRAVAR E ENVIAR' enviar 0 0 '"orcamento": "501", "potes": "", "preco": "1.00"' 'PAREI'
ENTREGA=NAO_ENTREGUE caso naoentregue '-Gravar -Enviar -Uma' 'GRAVAR E ENVIAR' enviar 1 1 'Parou no modo enviar. Mensagem: NAO_ENTREGUE.*"resultado": "PAROU"' 'terminado e anotado'
ENTREGA=ENTREGUE caso entregue '-Gravar -Enviar -Uma' 'GRAVAR E ENVIAR' enviar 0 0 'Mensagem: ENTREGUE' 'PAREI'
caso entregaantiga '-Gravar -Enviar -Uma' 'GRAVAR E ENVIAR' enviar 0 0 'Terminou no modo enviar' 'Mensagem:'
caso filapedeensaio '-Gravar -Enviar -Uma' 'GRAVAR E ENVIAR' ensaio 0 0 'PelaFila$' '-Gravar'
caso comudanca '-Uma' '' x 0 0 '^10000001;7;0;53;53;0;0;60;2;CAP/120/3/1;30;95.50;66.00;S' 'PAREI' '{"tem":true,"pedido":"10000001","modo":"ensaio","telefone":"44999999999","formulas":[{"requisicao":"7","serie":"0","cliente":"53","capsulas":"60","potes":"2","original":"CAP/120/3/1","desconto":"30","precoantes":"95.50","precopago":"66.00","qsp":"S"}]}'
caso originalruim '-Uma' '' x 0 1 'formula incompleta' 'CICLO' '{"tem":true,"pedido":"10000001","modo":"ensaio","telefone":"44999999999","formulas":[{"requisicao":"7","serie":"0","cliente":"53","capsulas":"60","potes":"2","original":"CAP;1","qsp":"S"}]}'
caso precofora '-Gravar -Enviar -Uma' 'GRAVAR E ENVIAR' enviar 4 0 'PRECO PARA O VENDEDOR.*"resultado": "PAROU"' 'PAREI|terminado'
PAGO='{"tem":true,"pedido":"10000001","modo":"aprovar","telefone":"44999999999","formulas":[{"orcamento":"501","cliente":"53","preco":"135.00","retirada":"30/12/2026 16:00"},{"orcamento":"502","cliente":"53","preco":"60.00","retirada":"30/12/2026 16:00"}]}'
caso entradaensaio '-Gravar -Enviar -Uma' 'GRAVAR E ENVIAR' x 0 0 'NADA APROVADO.*"resultado": "PAROU"' 'Valendo|CICLO|PAREI' "$PAGO"
caso entradavale '-Gravar -Enviar -Aprovar -Uma' 'GRAVAR, ENVIAR E APROVAR' x 0 0 'ENTRADA: 2 de 2.*"resultado": "FEITO"' 'CICLO|PAREI' "$PAGO"
caso entradaargs '-Gravar -Enviar -Aprovar -Uma' 'GRAVAR, ENVIAR E APROVAR' x 0 0 'APROVA 10000001 -Orcamento 502 -Cliente 53 -Valor 60.00 -Retirada 30/12/2026 16:00 -PelaFila -Valendo' 'PAREI' "$PAGO"
caso entradaparou '-Gravar -Enviar -Aprovar -Uma' 'GRAVAR, ENVIAR E APROVAR' x 1 1 'ENTRADA: 0 de 2.*"resultado": "PAROU"' 'Orcamento 502|"FEITO"' "$PAGO"
caso entradatela '-Gravar -Enviar -Aprovar -Uma' 'GRAVAR, ENVIAR E APROVAR' x 5 1 'ENTRADA: 1 de 2.*"resultado": "PAROU"' 'Orcamento 502|"FEITO"' "$PAGO"
caso entradaruim '-Uma' '' x 0 1 'aprovacao incompleta' 'APROVA ' '{"tem":true,"pedido":"10000001","modo":"aprovar","telefone":"44999999999","formulas":[{"orcamento":"5;1","cliente":"53","preco":"135.00","retirada":"30/12/2026 16:00"}]}'
caso semconfirmar '-Gravar -Enviar -Uma' 'GRAVAR' enviar 0 1 'Cancelado' 'REDE|CICLO'
caso cicloparou '' '' ensaio 1 1 '"resultado": "PAROU"' 'terminado e anotado|Fila vazia'
caso vazia '-Uma' '' x 0 0 'Fila vazia' 'CICLO' '{"tem":false,"motivo":"Fila vazia."}'
caso telefoneruim '-Uma' '' x 0 1 'incompleto' 'CICLO' '{"tem":true,"pedido":"10000001","modo":"ensaio","telefone":"","formulas":[{"requisicao":"7","serie":"0","cliente":"53","capsulas":"","qsp":"S"}]}'
caso formularuim '-Uma' '' x 0 1 'formula incompleta' 'CICLO' '{"tem":true,"pedido":"10000001","modo":"ensaio","telefone":"44999999999","formulas":[{"requisicao":"7;8","serie":"0","cliente":"53","capsulas":"","qsp":"S"}]}'
caso naoanotou '' '' ensaio 0 1 'a fila nao anotou' 'terminado e anotado' '' 1
CHAVE=errada caso chaveerrada '' '' ensaio 0 1 'A fila nao responde' 'CICLO'
exit $falhas
