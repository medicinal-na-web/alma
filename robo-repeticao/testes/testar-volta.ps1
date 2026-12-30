# Testa VoltaAoCRM do comum.ps1: devolver pelo Encaminhar CRM e, so com -Vazio, sair do pedido vazio pelo Cancelar. Uso: pwsh testes/testar-volta.ps1
Add-Type 'using System; using System.Collections.Generic; namespace W { public class U { public static List<long> L = new List<long>(); public static bool PostMessageW(IntPtr h, uint m, IntPtr w, IntPtr l) { L.Add((long)h); return true; } } }'
$ast = [Management.Automation.Language.Parser]::ParseInput([IO.File]::ReadAllText((Join-Path $PSScriptRoot '../comum.ps1')), [ref]$null, [ref]$null)
foreach ($n in 'Aguarda', 'VoltaAoCRM') { Invoke-Expression $ast.Find({ param($x) $x -is [Management.Automation.Language.FunctionDefinitionAst] -and $x.Name -eq $n }, $true).Extent.Text }
$Espera = 1; $falhas = 0
function Diz($t) { }
function Janela($p) { @('moby') }
function Todos($de) { $script:tela }
function B($n, $h, $ligado = $true) { [pscustomobject]@{ Current = [pscustomobject]@{ Name = $n; IsEnabled = $ligado; NativeWindowHandle = $h } } }
function NovaFormula { if (!$script:aberto) { return $false }; !([W.U]::L.Count -and $script:fecha) } # fecha = o acionamento tira o pedido da tela
function Caso($nome, $botoes, [bool]$vazio, $acionou, $erro = '', $fechar = $true, $temPedido = $true) {
    [W.U]::L.Clear(); $script:tela = @($botoes); $script:fecha = $fechar; $script:aberto = $temPedido; $e = ''
    try { VoltaAoCRM -Vazio:$vazio } catch { $e = $_.Exception.Message }
    if (([W.U]::L -join ',') -eq "$acionou" -and $(if ($erro) { $e -match $erro } else { !$e })) { "ok    $nome" } else { "FALHA $nome (acionou '$([W.U]::L -join ',')', erro '$e')"; $script:falhas++ } }
$enc = B '&Encaminhar CRM' 1; $apagado = B 'Encaminhar CRM' 1 $false; $can = B '&Cancelar' 2; $outros = @((B 'Salvar' 3), (B 'Cancelar Pedido' 4))
Caso 'sem pedido aberto: nada' @($enc, $can) $true '' '' $true $false
Caso 'com formula: Encaminhar' (@($enc, $can) + $outros) $false 1
Caso 'ensaio em pedido com orcamento: Encaminhar, nunca Cancelar' (@($enc, $can) + $outros) $true 1
Caso 'ensaio em pedido vazio: Cancelar' (@($apagado, $can) + $outros) $true 2
Caso 'vazio fora de ensaio: para sem acionar' (@($apagado, $can) + $outros) $false '' 'Nao achei Encaminhar'
Caso 'vazio com dois Cancelar: para' @($apagado, $can, (B 'Cancelar' 5)) $true '' 'achei 2 Cancelar'
Caso 'vazio com Cancelar apagado: para' @($apagado, (B 'Cancelar' 2 $false)) $true '' 'Uma pessoa precisa sair'
Caso 'pergunta na tela: aciona uma vez e para' @($apagado, $can) $true 2 'uma pessoa responde' $false
exit $falhas
