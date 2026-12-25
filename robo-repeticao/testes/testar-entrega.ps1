# Testa a funcao Entrega do comum.ps1 com a ordem real dos elementos da conversa (lida em 25/12/2026). Uso: pwsh testes/testar-entrega.ps1
$fonte = [IO.File]::ReadAllText((Join-Path $PSScriptRoot '../comum.ps1'))
$ast = [Management.Automation.Language.Parser]::ParseInput($fonte, [ref]$null, [ref]$null)
Invoke-Expression $ast.Find({ param($x) $x -is [Management.Automation.Language.FunctionDefinitionAst] -and $x.Name -eq 'Entrega' }, $true).Extent.Text
function E($n, $c = '') { [pscustomobject]@{ Name = $n; ClassName = $c } }
$velha = @((E '' 'error-message-icon'), (E 'Segue'), (E '24/12/2026 21:28'), (E 'Segue'), (E '25/12/2026 12:41'), (E 'done_all'), (E ''))
$i = E '' 'mat-mdc-tooltip-trigger material-icons error-message-icon ng-star-inserted'; $t = E 'Segue o orcamento solicitado.'; $h = E '25/12/2026 18:25'
$ag = [datetime]'2026-12-25 18:24:54'; $falhas = 0
function Caso($nome, $lista, $quero) { $r = "$(Entrega $lista $ag)"; if ($r -eq $quero) { "ok    $nome" } else { "FALHA $nome ($r)"; $script:falhas++ } }
Caso 'recusada' ($velha + $i + $t + $h + (E '')) 'NAO_ENTREGUE'
Caso 'entregue' ($velha + $t + $h + (E 'done_all') + (E '')) 'ENTREGUE'
Caso 'so enviada' ($velha + $t + $h + (E 'done')) ''
Caso 'ainda nao apareceu' $velha ''
Caso 'conversa vazia' @((E 'x')) ''
exit $falhas
