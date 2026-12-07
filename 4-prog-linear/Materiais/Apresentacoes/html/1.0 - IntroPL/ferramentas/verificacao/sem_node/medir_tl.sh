#!/bin/bash
# uso: medir_tl.sh pasta_html saida.txt
H="$1"; O="$2"; T="$(dirname "$0")"
sed 's#</body>#<script src="__medir.js"></script></body>#' "$H/index.html" > "$H/__medir.html"; cp "$T/medir_tl.js" "$H/__medir.js"
URL="file:///$(cygpath -m "$H/__medir.html" | sed 's/ /%20/g')"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --user-data-dir="${CHROME_PROF:-$(cygpath -w "${TEMP:-/tmp}")\\chrome_profm2}" \
  --window-size=1210,681 --virtual-time-budget=${VTB:-30000} --dump-dom "$URL?estatico" 2>/dev/null \
  | python -c "import sys,html,re;d=sys.stdin.buffer.read().decode('utf-8');m=re.search(r'<pre id=\"medidas\">(.*?)</pre>',d,re.S);sys.stdout.buffer.write((html.unescape(m.group(1)) if m else 'SEM MEDIDAS').encode('utf-8'))" > "$O"
rm "$H/__medir.html" "$H/__medir.js"
