#!/bin/bash
# uso: filme.sh pasta_html frame saida.png [n] [dt] [passo] [altura]
H="$1"; FR="$2"; O="$3"; N="${4:-12}"; DT="${5:-250}"; ST="$6"; HH="${7:-900}"; S="$(dirname "$0")"
sed 's#</body>#<script src="__filme.js"></script></body>#' "$H/index.html" > "$H/__filme.html"; cp "$S/filme_inj.js" "$H/__filme.js"
URL="file:///$(cygpath -m "$H/__filme.html" | sed 's/ /%20/g')?filme=$FR&n=$N&dt=$DT${ST:+&passo=$ST}"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$(cygpath -w "${TEMP:-/tmp}")\chrome_proff" \
  --window-size=1400,$HH --virtual-time-budget=60000 --screenshot="$(cygpath -w "$O")" "$URL" >/dev/null 2>&1
rm "$H/__filme.html" "$H/__filme.js"
