# So leitura: mede os botoes sem nome do CRM para achar por que o robo nao ve o atendimento aberto. Nao clica, nao imprime textos da conversa.
# .\medir-crm.ps1 10718046     com o atendimento ja aberto no Chrome
param([Parameter(Mandatory = $true)][ValidatePattern('^\d{6,10}$')][string]$Pedido, [int]$Espera = 5)
. (Join-Path $PSScriptRoot 'comum.ps1')
Add-Type -Namespace W -Name D -MemberDefinition '[DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr h);'
$c = @(Janela '^Atendimentos \| F.rmula ?Certa.*Chrome'); Diz "Janelas do CRM: $($c.Count)"; if ($c.Count -ne 1) { exit 1 }
$crm = $c[0]; $r = $crm.Current.BoundingRectangle
Diz "Chrome: $([int]$r.Width) x $([int]$r.Height), DPI $([W.D]::GetDpiForWindow([IntPtr]$crm.Current.NativeWindowHandle)) (96 = 100%)"
Todos $crm $CT::Button | Where-Object { !"$($_.Current.Name)".Trim() -and $_.Current.ClassName -match 'mat-mdc-icon-button' } | ForEach-Object { $b = $_.Current.BoundingRectangle; Diz "botao sem nome: largura $([Math]::Round($b.Width, 1)), altura $([Math]::Round($b.Height, 1)), fora da tela $($_.Current.IsOffscreen), classe $($_.Current.ClassName)" }
$k = @(Cartoes); Diz "Cartoes: $($k.Count). Menu3: $(@(Menu3).Count)"
if ($k.Count -eq 1) { $t = @(Textos $k[0]); Diz "Cartao tem o pedido: $($t -contains $Pedido). Classe: $($k[0].Current.ClassName). 1o texto do cartao aparece $(@(Textos $crm | Where-Object { $_ -eq $t[0] }).Count) vez(es) na tela" }
Diz "Aberto para trabalhar, para o robo: $([bool](Aberto $Pedido))"
