#!/bin/bash
# uso: capturar.sh index.html pasta_saida frame1 frame2 ...
HTML="$1"; OUT="$2"; shift 2; mkdir -p "$OUT"
URL="file:///$(cygpath -m "$HTML" | sed 's/ /%20/g')"
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
for n in "$@"; do
  f=$(printf "%s/h-%03d.png" "$OUT" "$n")
  "$CH" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$(cygpath -w "$OUT")\prof" \
    --window-size=1210,681 --virtual-time-budget=6000 --screenshot="$(cygpath -w "$f")" "$URL?estatico#$n" >/dev/null 2>&1
done
