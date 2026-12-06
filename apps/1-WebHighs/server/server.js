'use strict';
/*
 * Servidor local para o WebHIGHS: serve os arquivos estáticos do projeto
 * (mesma pasta que "Iniciar WebHIGHS.bat" já serve com python -m http.server)
 * e expõe uma rota POST /solve que chama o highs.exe nativo em vez do
 * WASM, evitando o limite de memória do navegador para modelos grandes.
 *
 * Sem dependências externas (só módulos nativos do Node) para facilitar
 * empacotamento futuro (pkg / Node SEA) num único .exe distribuível.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const HIGHS_EXE = path.join(__dirname, 'highs.exe');
const PORT = parseInt(process.argv[2], 10) || 8935;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.map': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',   // páginas da Ajuda (docs/<lang>/<id>.md)
};

// Somente estas chaves são aceitas no objeto de opções vindo do navegador
// (mesma lista de OPT_FIELDS em lp-solver.html) — evita que qualquer coisa
// arbitrária vá parar no arquivo de opções do HiGHS.
const ALLOWED_OPTION_KEYS = new Set([
  'time_limit', 'mip_rel_gap', 'mip_abs_gap', 'mip_heuristic_effort',
  'presolve', 'solver', 'parallel', 'threads', 'random_seed',
]);

let highsVersion = null;
try {
  const out = execFileSync(HIGHS_EXE, ['--version'], { encoding: 'utf8' });
  const m = out.match(/HiGHS\s+([\d.]+)/i) || out.match(/([\d.]+)/);
  highsVersion = m ? m[1] : out.trim();
} catch (_) {
  highsVersion = null;
}

// JSON.stringify silently turns Infinity/-Infinity into null — HiGHS
// reports unbounded rows/cols as "inf"/"-inf", so that distinction must
// survive the wire. Encode as sentinel strings; the client reverses this.
function jsonReplacer(key, value) {
  if (value === Infinity) return '__Infinity__';
  if (value === -Infinity) return '__-Infinity__';
  return value;
}

function send(res, status, body, headers) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, headers || {}));
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/') rel = '/lp-solver.html';
  const filePath = path.normalize(path.join(ROOT, rel));
  if (!filePath.startsWith(ROOT)) { send(res, 403, { error: 'Forbidden' }); return; }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) { send(res, 404, { error: 'Not found' }); return; }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': stat.size });
    fs.createReadStream(filePath).pipe(res);
  });
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) { reject(new Error('Corpo da requisição excede o limite')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

// Extrai valores numéricos de uma tabela de largura fixa como a impressa
// pelo highs.exe com --write_solution_style=1, usando as posições finais
// de cada palavra do cabeçalho como limites de coluna (os valores são
// alinhados à direita dentro da mesma largura da palavra do cabeçalho).
function columnBoundsFromHeader(headerLine, names) {
  const bounds = [];
  let searchFrom = 0;
  for (const name of names) {
    const idx = headerLine.indexOf(name, searchFrom);
    if (idx === -1) { bounds.push(null); continue; }
    const end = idx + name.length;
    bounds.push(end);
    searchFrom = end;
  }
  return bounds;
}

// Everything through "Dual" is right-justified inside a fixed width that
// matches the header word's own end position — reliable to slice by
// column. "Type" and "Name" (when present) are NOT: they're left-aligned
// free text whose printed width can exceed their header label (e.g.
// "Integer" is wider than the 4-char "Type" label it sits under), so
// slicing them by header-derived position silently corrupts the row.
// Those trailing columns are parsed instead by tokenizing whatever text
// remains after the last fixed column.
const FIXED_COLS = ['Index', 'Status', 'Lower', 'Upper', 'Primal', 'Dual'];

function sliceFixedRow(line, fixedNames, ends, tailNames) {
  const out = {};
  let start = 0;
  for (let i = 0; i < fixedNames.length; i++) {
    const end = ends[i];
    out[fixedNames[i]] = end === null ? '' : line.slice(start, end).trim();
    start = end === null ? start : end;
  }
  const tail = line.slice(start).trim();
  if (tailNames.length === 2) {
    const m = tail.match(/^(\S+)\s+([\s\S]*)$/);
    out[tailNames[0]] = m ? m[1] : tail;
    out[tailNames[1]] = m ? m[2].trim() : '';
  } else if (tailNames.length === 1) {
    out[tailNames[0]] = tail;
  }
  return out;
}

function parseNum(s) {
  if (s === '' || s === undefined) return 0;
  if (s === 'inf') return Infinity;
  if (s === '-inf') return -Infinity;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function parseHighsSolution(text) {
  const lines = text.split(/\r?\n/);
  let i = 0;

  function parseTable(headerNames) {
    const headerLine = lines[i];
    const fixedNames = headerNames.filter((n) => FIXED_COLS.includes(n));
    const tailNames = headerNames.filter((n) => !FIXED_COLS.includes(n));
    const ends = columnBoundsFromHeader(headerLine, fixedNames);
    i++;
    const rows = [];
    while (i < lines.length && lines[i].trim() !== '' && !/^Rows$/.test(lines[i]) && !/^Model status/.test(lines[i])) {
      rows.push(sliceFixedRow(lines[i], fixedNames, ends, tailNames));
      i++;
    }
    return { rows };
  }

  let status = null;
  let objective = 0;
  const columns = {};
  const rowsOut = [];

  for (; i < lines.length; i++) {
    const line = lines[i];
    if (/^Columns$/.test(line)) {
      i++;
      const headerNames = lines[i].trim().split(/\s+/);
      const { rows } = parseTable(headerNames);
      rows.forEach((rec) => {
        const name = rec.Name || '';
        columns[name] = {
          Name: name,
          Index: parseInt(rec.Index, 10),
          Status: rec.Status || '',
          Lower: parseNum(rec.Lower),
          Upper: parseNum(rec.Upper),
          Primal: parseNum(rec.Primal),
          Dual: parseNum(rec.Dual),
          Type: rec.Type || 'Continuous',
        };
      });
      i--; // compensate outer loop i++
      continue;
    }
    if (/^Rows$/.test(line)) {
      i++;
      const headerNames = lines[i].trim().split(/\s+/);
      const { rows } = parseTable(headerNames);
      rows.forEach((rec) => {
        rowsOut.push({
          Name: rec.Name || '',
          Index: parseInt(rec.Index, 10),
          Status: rec.Status || '',
          Lower: parseNum(rec.Lower),
          Upper: parseNum(rec.Upper),
          Primal: parseNum(rec.Primal),
          Dual: parseNum(rec.Dual),
        });
      });
      i--;
      continue;
    }
    const mStatus = line.match(/^Model status:\s*(.+)$/);
    if (mStatus) status = mStatus[1].trim();
    const mObj = line.match(/^Objective value:\s*(.+)$/);
    if (mObj) objective = parseFloat(mObj[1]);
  }

  return { Status: status || 'Unknown', ObjectiveValue: objective, Columns: columns, Rows: rowsOut };
}

function buildOptionsFile(options) {
  const lines = ['write_solution_style = 1', 'output_flag = true'];
  if (options && typeof options === 'object') {
    for (const [key, value] of Object.entries(options)) {
      if (!ALLOWED_OPTION_KEYS.has(key)) continue;
      if (value === null || value === undefined) continue;
      if (typeof value !== 'number' && typeof value !== 'string') continue;
      const strValue = String(value);
      if (/[\r\n]/.test(strValue)) continue;
      lines.push(`${key} = ${strValue}`);
    }
  }
  return lines.join('\n') + '\n';
}

function handleSolve(req, res) {
  readJsonBody(req, 200 * 1024 * 1024).then((body) => {
    const lpText = body && typeof body.lp === 'string' ? body.lp : null;
    if (!lpText) { send(res, 400, { error: 'Campo "lp" ausente ou inválido' }); return; }

    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'webhighs-'));
    const lpPath = path.join(workDir, 'model.lp');
    const optsPath = path.join(workDir, 'options.txt');
    const solPath = path.join(workDir, 'solution.sol');

    fs.writeFileSync(lpPath, lpText, 'utf8');
    fs.writeFileSync(optsPath, buildOptionsFile(body.options), 'utf8');

    res.writeHead(200, {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache',
    });

    function writeMsg(obj) {
      try { res.write(JSON.stringify(obj, jsonReplacer) + '\n'); } catch (_) {}
    }

    function cleanup() {
      fs.rm(workDir, { recursive: true, force: true }, () => {});
    }

    let child;
    try {
      child = spawn(HIGHS_EXE, [
        '--model_file', lpPath,
        '--options_file', optsPath,
        '--solution_file', solPath,
      ], { cwd: workDir });
    } catch (err) {
      writeMsg({ type: 'error', message: 'Falha ao iniciar highs.exe: ' + err.message });
      cleanup();
      res.end();
      return;
    }

    const outputTail = [];
    function pump(stream, isErr) {
      let buf = '';
      stream.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        const parts = buf.split(/\r?\n/);
        buf = parts.pop();
        for (const line of parts) {
          outputTail.push(line);
          writeMsg({ type: 'log', line, isErr });
        }
      });
      stream.on('end', () => {
        if (buf) { outputTail.push(buf); writeMsg({ type: 'log', line: buf, isErr }); }
      });
    }
    pump(child.stdout, false);
    pump(child.stderr, true);

    child.on('error', (err) => {
      writeMsg({ type: 'error', message: 'highs.exe não encontrado ou falhou ao executar: ' + err.message });
      cleanup();
      res.end();
    });

    child.on('close', (code) => {
      if (fs.existsSync(solPath)) {
        try {
          const solText = fs.readFileSync(solPath, 'utf8');
          const solution = parseHighsSolution(solText);
          writeMsg({ type: 'solution', solution });
        } catch (err) {
          writeMsg({ type: 'error', message: 'Falha ao interpretar a solução do HiGHS: ' + err.message });
        }
      } else {
        const tail = outputTail.slice(-20).join('\n') || `highs.exe terminou com código ${code} sem gerar solução.`;
        writeMsg({ type: 'error', message: tail });
      }
      cleanup();
      res.end();
    });
  }).catch((err) => {
    send(res, 400, { error: 'JSON inválido: ' + err.message });
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/__highs_status' && req.method === 'GET') {
    send(res, 200, { ok: true, version: highsVersion, engine: 'highs.exe' });
    return;
  }
  if (url.pathname === '/solve' && req.method === 'POST') {
    handleSolve(req, res);
    return;
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    serveStatic(req, res, url.pathname);
    return;
  }
  send(res, 405, { error: 'Method not allowed' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`WebHIGHS (local, highs.exe${highsVersion ? ' ' + highsVersion : ''}) em http://localhost:${PORT}/lp-solver.html`);
  if (!highsVersion) {
    console.warn('Aviso: não foi possível executar highs.exe em ' + HIGHS_EXE + ' — verifique se o arquivo existe e é compatível com este sistema (x64).');
  }
});
