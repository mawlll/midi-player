#!/bin/sh
# La pagina usata davvero in tre browser, in parallelo e senza rete: sh prove/browser.sh [chromium firefox webkit]
cd "$(dirname "$0")/.."; mkdir -p prove/foto; rm -f prove/foto/*.txt; QUI="$(pwd -W 2>/dev/null || pwd)"; export MSYS_NO_PATHCONV=1
[ -n "$IMMAGINE" ] || { IMMAGINE=midi-player-prove:1; docker build -q -t $IMMAGINE prove > /dev/null || exit 1; }
# Sei serie: browser.py (uso di base), aiuti.py (studio, viste, registrazione, inglese, senza rete), aggiorna.py (versione nuova del sito), accesso.py (utente e password), gioco.py (partite e punti), suoni.py (editor dei suoni). SERIE sceglie quali.
for b in ${*:-chromium firefox webkit}; do for s in ${SERIE:-browser aiuti aggiorna accesso gioco suoni}; do
  (docker run --rm --init --network none --ipc=host -u root --entrypoint timeout -v "$QUI:/synth" "$IMMAGINE" 240 python3 /synth/prove/$s.py $b > prove/foto/$b-$s.txt 2>&1; echo "esito $?" >> prove/foto/$b-$s.txt) &
done; done; wait; cat prove/foto/*.txt; ! grep -hE '^esito [^0]' prove/foto/*.txt > /dev/null
