# Usato da installa.mjs su Windows: collegamenti su Desktop e nel menu Start.
param([switch]$Togli, [string]$Nodo = (Get-Command node.exe -ErrorAction SilentlyContinue).Source)
$ErrorActionPreference = 'Stop'
$nomi = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs')) | Where-Object { $_ } | ForEach-Object { Join-Path $_ 'MIDI Player.lnk' }
if ($Togli) { $nomi | Where-Object { Test-Path -LiteralPath $_ } | ForEach-Object { Remove-Item -LiteralPath $_; "tolto: $_" }; return }
if (-not $Nodo) { throw 'Node.js non trovato.' }
$sh = New-Object -ComObject WScript.Shell
foreach ($n in $nomi) {
  $l = $sh.CreateShortcut($n)
  $l.TargetPath = "$env:SystemRoot\System32\conhost.exe"
  $l.Arguments = "--headless `"$Nodo`" `"$PSScriptRoot\apri.mjs`""
  $l.WorkingDirectory = $PSScriptRoot
  $l.IconLocation = "$PSScriptRoot\icona.ico"
  $l.Description = 'MIDI Player: MIDI, VGM, GBS'
  $l.Save()
  "creato: $n"
}
