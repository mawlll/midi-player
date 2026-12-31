# Pubblica il sito di MIDI Player su un server Linux con Docker, dietro un tunnel (porta solo 127.0.0.1:7013).
#   $env:MIDI_SITO_SERVER = "utente@server"     una volta, sul proprio computer
#   .\pubblica.ps1           copia, costruisce, avvia, controlla; se il controllo fallisce resta la versione di prima
#   .\pubblica.ps1 -Torna    rimette la versione precedente (rifatto, torna a quella nuova)
#   .\pubblica.ps1 -Prova    crea e mostra l'archivio, non tocca il server
# Prima: node sito/genera.mjs . Solo ASCII: PowerShell 5.1 legge e manda il testo cosi'.
param(
    [string]$Server = $env:MIDI_SITO_SERVER,
    [string]$Cartella = "~/midi_player_sito",
    [switch]$Torna,
    [switch]$Prova
)
# niente "Stop": in PowerShell 5.1 una riga di stderr di ssh diventerebbe un errore fatale
$ErrorActionPreference = "Continue"
$qui = $PSScriptRoot

if (-not $Prova -and $Server -notmatch '^[A-Za-z0-9][A-Za-z0-9._@:-]*$') {
    throw "server mancante o non valido: usare -Server utente@server o la variabile MIDI_SITO_SERVER"
}
$dove = $Cartella -replace '^~/', ''
if ($dove -notmatch '^/?[A-Za-z0-9][A-Za-z0-9._/-]*$' -or $dove -match '\.\.') { throw "cartella non valida: $Cartella" }

if (-not $Torna) {
    foreach ($f in "index.html", "404.html", "sitemap.xml", "en\index.html") {
        if (-not (Test-Path -LiteralPath (Join-Path $qui "pubblico\$f"))) { throw "manca pubblico\${f}: prima node sito/genera.mjs" }
    }
    $tappa = Join-Path ([IO.Path]::GetTempPath()) ("midi_sito_" + [guid]::NewGuid().ToString("N"))
    $tgz = "$tappa.tgz"
    try {
        New-Item -ItemType Directory -Force -Path $tappa -ErrorAction Stop | Out-Null
        foreach ($f in "Dockerfile", "docker-compose.yml", ".dockerignore", "nginx", "pubblico") {
            Copy-Item -LiteralPath (Join-Path $qui $f) -Destination $tappa -Recurse -Force -ErrorAction Stop
        }
        # testo: UTF-8 senza BOM, fine riga LF
        $utf8 = New-Object System.Text.UTF8Encoding $false
        Get-ChildItem -LiteralPath $tappa -Recurse -File -Force |
            Where-Object { $_.Name -eq "Dockerfile" -or $_.Extension -in ".yml", ".dockerignore", ".conf", ".html", ".css", ".js", ".mjs", ".svg", ".xml", ".txt" } |
            ForEach-Object {
                $t = [IO.File]::ReadAllText($_.FullName)
                if ($t.Contains("`r")) { [IO.File]::WriteAllText($_.FullName, $t.Replace("`r`n", "`n"), $utf8) }
            }
        # il tar di Windows per percorso: quello di Git legge "C:" come un altro computer
        & "$env:SystemRoot\System32\tar.exe" -czf $tgz -C $tappa .
        if ($LASTEXITCODE -ne 0) { throw "archivio non creato" }
        "archivio: {0:N0} KB" -f ((Get-Item -LiteralPath $tgz).Length / 1KB)
        if ($Prova) { & "$env:SystemRoot\System32\tar.exe" -tzf $tgz; return }

        ssh -o BatchMode=yes $Server "mkdir -p '$dove'"
        if ($LASTEXITCODE -ne 0) { throw "il server non risponde" }
        scp -q -o BatchMode=yes $tgz "${Server}:$dove/nuova.tgz"
        if ($LASTEXITCODE -ne 0) { throw "copia sul server fallita" }
    } finally {
        Remove-Item -LiteralPath $tappa, $tgz -Recurse -Force -ErrorAction SilentlyContinue
    }
} elseif ($Prova) { "scambierebbe attuale e precedente in $Cartella"; return }

# Sul server: attuale/ e precedente/ con le immagini :latest e :precedente. Le cartelle si spostano solo a controllo riuscito.
$remoto = @'
set -o pipefail
cd "$DOVE" || exit 1
exec 9>.blocco; flock -n 9 || { echo 'altra pubblicazione in corso'; exit 1; }
I=midi_player_sito
U=http://127.0.0.1:7013
D=docker; docker info >/dev/null 2>&1 || D='sudo -n docker'
c() { local d=$1; shift; $D compose -f "$d/docker-compose.yml" "$@" </dev/null 2>&1 | tail -15; }

controlla() {
  local s='' i p a n
  for i in $(seq 1 30); do
    s=$($D inspect --format '{{.State.Health.Status}}' $I 2>/dev/null)
    [ "$s" = healthy ] && break
    sleep 2
  done
  [ "$s" = healthy ] || { echo "salute: ${s:-assente}"; $D logs --tail 10 $I 2>&1; return 1; }
  for p in "/ 200" "/en/ 200" "/stile.css 200" "/non-esiste-$$ 404"; do
    a=$(curl -s -m 5 -o /dev/null -D - "$U${p% *}" | tr -d '\r')
    [ "$(printf '%s\n' "$a" | awk 'NR==1{print $2}')" = "${p#* }" ] || { echo "${p% *}: non risponde ${p#* }"; return 1; }
    for n in content-security-policy strict-transport-security x-content-type-options referrer-policy permissions-policy cross-origin-opener-policy cross-origin-resource-policy; do
      printf '%s\n' "$a" | grep -qi "^$n: ." || { echo "${p% *}: manca $n"; return 1; }
    done
  done
  echo 'salute e intestazioni a posto'
}

if [ "$AZIONE" = torna ]; then
  [ -f precedente/docker-compose.yml ] && $D image inspect $I:precedente >/dev/null 2>&1 || { echo 'nessuna versione precedente'; exit 1; }
  scambia() { $D tag $I:latest $I:riserva && $D tag $I:precedente $I:latest && $D tag $I:riserva $I:precedente && $D rmi $I:riserva >/dev/null; }
  scambia || exit 1
  if c precedente up -d --no-build && controlla; then
    mv attuale scambio && mv precedente attuale && mv scambio precedente || exit 1
    echo 'rimessa la versione precedente'; exit 0
  fi
  echo 'la precedente non va: resta quella attuale'
  scambia; c attuale up -d --no-build; controlla
  exit 1
fi

rm -rf nuova && mkdir nuova && tar -xzf nuova.tgz -C nuova --no-same-owner --no-same-permissions || { echo 'archivio non aperto'; exit 1; }
rm -f nuova.tgz
prima=''
if [ -f attuale/docker-compose.yml ] && $D image inspect $I:latest >/dev/null 2>&1; then
  prima=si; $D tag $I:latest $I:riserva || exit 1
fi
if ! c nuova build --pull; then
  echo 'costruzione fallita: il sito in linea non e stato toccato'
  if [ -n "$prima" ]; then $D tag $I:riserva $I:latest; $D rmi $I:riserva >/dev/null; fi
  exit 1
fi
if c nuova up -d --no-build && controlla; then
  if [ -n "$prima" ]; then
    vecchia=$($D image inspect --format '{{.Id}}' $I:precedente 2>/dev/null)
    $D tag $I:riserva $I:precedente; $D rmi $I:riserva >/dev/null
    # fallisce da se' se un'altra etichetta la usa ancora
    [ -n "$vecchia" ] && $D rmi "$vecchia" >/dev/null 2>&1
    rm -rf precedente; mv attuale precedente || exit 1
  fi
  rm -rf attuale; mv nuova attuale || exit 1
  echo 'pubblicato'; exit 0
fi
if [ -n "$prima" ]; then
  echo 'la nuova non va: rimetto quella di prima'
  guasta=$($D image inspect --format '{{.Id}}' $I:latest)
  $D tag $I:riserva $I:latest; $D rmi $I:riserva >/dev/null
  c attuale up -d --no-build; controlla
  $D rmi "$guasta" >/dev/null 2>&1
else
  c nuova down
fi
exit 1
'@
$azione = if ($Torna) { "torna" } else { "pubblica" }
# PowerShell mette CRLF: via prima di bash
"DOVE='$dove'; AZIONE=$azione`n$remoto" | ssh -o BatchMode=yes $Server "tr -d '\r' | bash -s" 2>&1 | ForEach-Object { "$_" }
if ($LASTEXITCODE -ne 0) { throw "non riuscito: leggere le righe sopra" }
"Ora il collaudo completo dall'indirizzo pubblico: node sito/prove.mjs https://midi-player.multiutility.space"
