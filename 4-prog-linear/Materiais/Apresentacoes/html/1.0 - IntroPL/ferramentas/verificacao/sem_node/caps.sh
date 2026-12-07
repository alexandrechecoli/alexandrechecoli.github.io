#!/bin/bash
# uso: caps.sh index.html pasta_saida arquivo.nav [paginas...]  -> pasta_saida/h-NNN.png (NNN = página do PDF)
HTML="$1"; OUT="$2"; NAV="$3"; shift 3; mkdir -p "$OUT"
T="$(dirname "$0")"
URL="file:///$(cygpath -m "$HTML" | sed 's/ /%20/g')"
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
# CHROME_PROF: pasta do perfil do Chrome (PO I: o %TEMP% pode ser bloqueado; use uma pasta de trabalho)
PROF="${CHROME_PROF:-$(cygpath -w "${TEMP:-/tmp}")\\chrome_prof_caps}"
python "$T/paginas.py" "$NAV" "$@" | while read pg fs; do
  f=$(printf "%s/h-%03d.png" "$OUT" "$pg")
  "$CH" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$PROF" \
    --window-size=1210,681 --virtual-time-budget=6000 --screenshot="$(cygpath -w "$f")" "$URL?estatico#$fs" >/dev/null 2>&1
done
