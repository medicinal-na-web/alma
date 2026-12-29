# Confere se esta maquina esta pronta para o robo. So le: nao muda, nao grava no sistema, nao envia nada.
$ruim = 0
function Linha($ok, $t, $como) { if ($ok) { Write-Host "OK     $t" -ForegroundColor Green } else { $script:ruim++; Write-Host "FALTA  $t`n         $como" -ForegroundColor Yellow } }
if ($ExecutionContext.SessionState.LanguageMode -ne 'FullLanguage') { Linha $false 'Windows permite o robo' 'Esta maquina restringe scripts. O TI precisa liberar; nao tente contornar.'; exit 1 }
$cfg = @(Get-Content (Join-Path $PSScriptRoot 'config.txt') -ErrorAction SilentlyContinue) -join "`n"
$func = if ($cfg -match '(?m)^\s*codigo_funcionario\s*=\s*(\d+)') { $Matches[1] } else { '' }
$url = if ($cfg -match '(?m)^\s*fila_url\s*=\s*(https://\S+)') { $Matches[1] } else { '' }
Linha ($func -ne '') "Codigo do atendente no config.txt: $func" 'Preencher codigo_funcionario no config.txt.'
Linha (Test-Path (Join-Path $PSScriptRoot 'chave-fila.txt')) 'Chave da fila guardada' 'Abrir MAQUINA-2-GUARDAR-CHAVE.cmd e colar a chave.'
$rede = $false
if ($url) { try { $u = [Uri]$url; $c = New-Object Net.Sockets.TcpClient; $rede = $c.ConnectAsync($u.Host, 443).Wait(8000); $c.Close() } catch { } }
Linha $rede 'Internet ate a fila da Monica' 'Conferir a internet, o firewall e o fila_url do config.txt.'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$minha = (Get-Process -Id $PID).SessionId
$j = @([Windows.Automation.AutomationElement]::RootElement.FindAll('Children', [Windows.Automation.Condition]::TrueCondition) | Where-Object { try { (Get-Process -Id $_.Current.ProcessId).SessionId -eq $minha } catch { $false } } | ForEach-Object { "$($_.Current.Name)" })
Linha (@($j | Where-Object { $_ -match 'MobyPharma' -and $_ -notmatch 'Chrome' }).Count -eq 1) 'MobyPharma aberto' 'Abrir pelo Formula Certa, em GestaoPedidos.'
Linha (@($j | Where-Object { $_ -match '^Atendimentos \| F.rmula ?Certa.*Chrome' }).Count -eq 1) 'CRM aberto no Chrome, na tela Atendimentos' 'Abrir https://www.formulacerta.app.br/v3#/atendimento no Chrome e entrar. Tem de ser uma janela so.'
if (@($j | Where-Object { $_ -match 'rea de Trabalho Remota|Remote Desktop|RemoteApp' }).Count) { Write-Host 'AVISO  Ha uma area de trabalho remota aberta aqui. O robo so enxerga programas abertos nesta maquina, nao os de dentro dela.' }
if ($env:SESSIONNAME -like 'RDP*') { Write-Host 'AVISO  Voce entrou nesta maquina por area de trabalho remota: se a conexao cair ou for minimizada, o robo para.' }
$h = [regex]::Matches(((powercfg /query SCHEME_CURRENT SUB_SLEEP STANDBYIDLE 2>$null) -join ' '), '0x[0-9a-fA-F]{8}')
if ($h.Count -ge 2) { Linha ($h[$h.Count - 2].Value -eq '0x00000000') 'Maquina nao dorme' 'Configuracoes do Windows, Energia: suspender = Nunca.' }
Write-Host $(if ($ruim) { "`nFaltam $ruim item(ns)." } else { "`nTudo pronto para ligar o robo." })
exit $ruim
