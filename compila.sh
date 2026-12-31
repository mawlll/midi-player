#!/bin/sh
# Compila il motore in WebAssembly dentro Docker. La prima volta costruisce il compilatore (serve la rete), poi lavora senza rete.
# La cartella si copia nel container, così funziona anche con utenti e permessi diversi.
set -e
cd "$(dirname "$0")"
export MSYS_NO_PATHCONV=1
IMMAGINE=midi-player-blood:0.0.28
docker image inspect "$IMMAGINE" > /dev/null 2>&1 || docker build -t "$IMMAGINE" compilatore
N=midi_player_compila_$$
trap 'docker rm -f $N > /dev/null 2>&1' EXIT
docker create --name $N --network none -w /home/prova "$IMMAGINE" sh -c \
  'cp -r /sorgente lavoro && cd lavoro && blood check --all-errors 2>&1 && blood test motore/ && blood build motore.radice --emit cdylib --target wasm32-unknown-unknown -o /home/prova/motore.wasm' > /dev/null
docker cp -q blood/. $N:/sorgente
docker start -a $N
docker cp -q $N:/home/prova/motore.wasm web/motore.wasm
chmod 644 web/motore.wasm
# L'uso senza rete riconosce le versioni dall'impronta dei file: si rifà a ogni compilazione.
if command -v node > /dev/null; then node prove/versione.mjs; else echo "manca Node: poi lanciare node prove/versione.mjs"; fi
