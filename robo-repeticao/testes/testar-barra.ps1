# Testa TemAberto, Aberto e Escolhe do comum.ps1 nos dois formatos do CRM: com os tres pontinhos (208) e com os botoes direto (SRV-MED-ROBO). Uso: pwsh testes/testar-barra.ps1
$ast = [Management.Automation.Language.Parser]::ParseInput([IO.File]::ReadAllText((Join-Path $PSScriptRoot '../comum.ps1')), [ref]$null, [ref]$null)
foreach ($n in 'Aguarda', 'Cartoes', 'Textos', 'Menu3', 'Direto', 'TemAberto', 'Aberto', 'Escolhe') { Invoke-Expression $ast.Find({ param($x) $x -is [Management.Automation.Language.FunctionDefinitionAst] -and $x.Name -eq $n }, $true).Extent.Text }
class CT { static $Button = 'Button'; static $Group = 'Group'; static $Text = 'Text'; static $MenuItem = 'MenuItem' }
$CT = [CT]; $crm = 'crm'; $Espera = 1; $falhas = 0; $feitos = @()
function E($tipo, $n, $c = '', $w = 60, $ligado = $true, $dentro = 'crm') { [pscustomobject]@{ Tipo = $tipo; Dentro = $dentro; Current = [pscustomobject]@{ Name = $n; ClassName = $c; IsEnabled = $ligado; BoundingRectangle = [pscustomobject]@{ Width = $w } } } }
function Todos($de, $tipo) { @($script:tela | Where-Object { $_.Tipo -eq $tipo -and ($de -eq 'crm' -or $_.Dentro -eq 'cartao') }) }
function Aciona($e) { $script:feitos += "$($e.Current.Name)"; if ($script:aoAcionar) { & $script:aoAcionar $e } }
function Caso($nome, $r, $quero) { if ("$r" -eq "$quero") { "ok    $nome" } else { "FALHA $nome (veio '$r', queria '$quero')"; $script:falhas++ } }
$ic = 'mdc-icon-button mat-mdc-icon-button'
function Base($classe = 'card-novo-atendimento em-atendimento') { @((E 'Group' '' $classe), (E 'Text' 'Cliente Teste' '' 60 $true 'cartao'), (E 'Text' '10000001' '' 60 $true 'cartao'), (E 'Text' 'Cliente Teste'), (E 'Button' '' $ic 40)) }
$menu = E 'Button' '' $ic 48
function Barra($moby = $true) { @((E 'Button' ' Abrir Moby ' '' 90 $moby), (E 'Button' ('Enviar or' + [char]231 + 'amento')), (E 'Button' 'Finalizar'), (E 'Button' 'Pausar')) }
function Oque($p = '10000001') { $a = Aberto $p; if ($a -is [string]) { $a } elseif ($a) { 'menu' } else { 'nao' } }

$tela = @((Base) + $menu); Caso 'tres pontinhos: aberto' (Oque) 'menu'; Caso 'tres pontinhos: tem aberto' (TemAberto) 'True'
$tela = @((Base) + (Barra)); Caso 'direto: aberto' (Oque) 'direto'; Caso 'direto: tem aberto' (TemAberto) 'True'; Caso 'direto: outro pedido' (Oque '10000002') 'nao'
$tela = @((Base 'card-novo-atendimento') + (Barra)); Caso 'direto: fora de Em Atendimento' (Oque) 'nao'
$tela = @((Base | Where-Object { $_.Tipo -ne 'Button' }) + (Barra)); Caso 'direto: modo consulta, sem a setinha' (Oque) 'nao'
$tela = @((Base) + (Barra) + (E 'Button' 'Pausar')); Caso 'direto: dois Pausar' (Oque) 'nao'
$tela = @((Base) + (E 'Button' 'Abrir Moby') + (E 'Button' 'Pausar' '' 0)); Caso 'direto: Pausar escondido' (Oque) 'nao'
$tela = @(Base); Caso 'lista: nada aberto' (TemAberto) 'False'

$tela = @((Base) + (Barra)); $feitos = @(); Escolhe 'direto' 'Abrir Moby'; Caso 'direto: Abrir Moby uma vez so' ($feitos -join ',') ' Abrir Moby '
$tela = @((Base) + (Barra $false)); $feitos = @(); $e = ''; try { Escolhe 'direto' 'Abrir Moby' } catch { $e = $_.Exception.Message }; Caso 'direto: Abrir Moby apagado nao aciona' "$($feitos.Count) $($e -match 'Abrir Moby liberado')" '0 True'
$feitos = @(); $e = ''; try { Escolhe 'direto' 'Finalizar' } catch { $e = $_.Exception.Message }; Caso 'direto: nunca Finalizar' "$($feitos.Count) $e" '0 Nao aciono Finalizar.'
$aoAcionar = { param($x) $script:tela += E 'Text' 'Deseja pausar esse atendimento?' }
$tela = @((Base) + (Barra)); $feitos = @(); Escolhe 'direto' 'Pausar' { (Textos $crm) -contains 'Deseja pausar esse atendimento?' }; Caso 'direto: Pausar abre a pergunta' ($feitos -join ',') 'Pausar'
$Espera = 8; $aoAcionar = { param($x) if ($script:feitos.Count -ge 2) { $script:tela += E 'Text' 'Deseja pausar esse atendimento?' } }
$tela = @((Base) + (Barra)); $feitos = @(); Escolhe 'direto' 'Pausar' { (Textos $crm) -contains 'Deseja pausar esse atendimento?' }; Caso 'direto: 1o acionamento perdido, repete' ($feitos -join ',') 'Pausar,Pausar'
$aoAcionar = { param($x) if (!"$($x.Current.Name)") { $script:tela += E 'MenuItem' 'Pausar'; $script:tela += E 'MenuItem' 'Finalizar' } }
$tela = @((Base) + $menu); $feitos = @(); Escolhe (Aberto '10000001') 'Pausar' { $true }; Caso 'tres pontinhos: menu e Pausar' ($feitos -join ',') ',Pausar'
exit $falhas
