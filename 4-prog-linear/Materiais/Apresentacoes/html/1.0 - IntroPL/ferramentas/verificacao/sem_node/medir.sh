#!/bin/bash
# uso: medir.sh pasta_html saida.txt
H="$1"; O="$2"; S="$(dirname "$0")"
sed 's#</body>#<script src="__medir.js"></script></body>#' "$H/index.html" > "$H/__medir.html"; cp "$S/medir_inj.js" "$H/__medir.js"
URL="file:///$(cygpath -m "$H/__medir.html" | sed 's/ /%20/g')"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --user-data-dir="$(cygpath -w "${TEMP:-/tmp}")\chrome_profm" \
  --window-size=1210,681 --virtual-time-budget=15000 --dump-dom "$URL?estatico" 2>/dev/null \
  | python -I -c "import sys,html,re;d=sys.stdin.read();m=re.search(r'<pre id=\"medidas\">(.*?)</pre>',d,re.S);print(html.unescape(m.group(1)) if m else 'SEM MEDIDAS')" > "$O"
rm "$H/__medir.html" "$H/__medir.js"
