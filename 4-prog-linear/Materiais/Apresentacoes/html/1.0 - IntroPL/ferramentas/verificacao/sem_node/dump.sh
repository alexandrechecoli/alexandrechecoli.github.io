#!/bin/bash
# uso (da pasta da aula): dump.sh frame "seletor CSS" [passo]   (PO I, aula 1.2)
#   retângulos (pt do slide), margens e estilo inline dos elementos do frame que casam com o seletor, e as linhas de
#   base de cada linha das fórmulas (alignat/array) do frame. CHROME_PROF: pasta do perfil do Chrome.
T="$(cd "$(dirname "$0")" && pwd)"; H="$(pwd)/html"
sed 's#</body>#<script src="__dump.js"></script></body>#' "$H/index.html" > "$H/__dump.html"; cp "$T/dump_inj.js" "$H/__dump.js"
SEL=$(python -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$2")
URL="file:///$(cygpath -m "$H/__dump.html" | sed 's/ /%20/g')?f=$1&sel=$SEL&passo=${3:-1}"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu \
  --user-data-dir="${CHROME_PROF:-$(cygpath -w "${TEMP:-/tmp}")\chrome_dump}" \
  --window-size=1210,681 --virtual-time-budget=30000 --dump-dom "$URL" 2>/dev/null \
  | python -c "import sys,html,re;d=sys.stdin.buffer.read().decode('utf-8');m=re.search(r'<pre id=\"dump\">(.*?)</pre>',d,re.S);print(html.unescape(m.group(1)) if m else 'SEM DUMP')"
rm "$H/__dump.html" "$H/__dump.js"
