#!/bin/bash
# uso: instante.sh pasta_html frame passo|- "t1 t2 ..." prefixo
#   foto da página inteira em cada instante T (ms) da animação ao avançar para frame.passo (- = entrada no frame)
#   -> prefixo-T.png. Relógio falso como o filme.sh, mas captura o slide todo (painéis HTML incluídos).
H="$1"; F="$2"; P="$3"; TS="$4"; O="$5"; T0="$(dirname "$0")"
sed 's#</body>#<script src="__inst.js"></script></body>#' "$H/index.html" > "$H/__inst.html"; cp "$T0/instante_inj.js" "$H/__inst.js"
for T in $TS; do
  URL="file:///$(cygpath -m "$H/__inst.html" | sed 's/ /%20/g')?f=$F&t=$T"; [ "$P" != "-" ] && URL="$URL&passo=$P"
  "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="${CHROME_PROF:-$(cygpath -w "${TEMP:-/tmp}")\chrome_inst}" \
    --window-size=1210,681 --virtual-time-budget=40000 --screenshot="$(cygpath -w "$O-$T.png")" "$URL" >/dev/null 2>&1
done
rm "$H/__inst.html" "$H/__inst.js"
