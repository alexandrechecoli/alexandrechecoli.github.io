/* Pivoteamento — interface.
   O aluno digita as operações; o app só confere se são elementares e faz as contas.
   Vários sistemas abertos ao mesmo tempo (sessões), guardados no cache do navegador
   e em arquivo (.json, formato em js/arquivo.js). */
(function () {
  'use strict';

  const { ErroOp } = Pivo;
  const $ = id => document.getElementById(id);

  const MAX_PROPRIOS = 10;
  const CHAVE_CACHE = 'pivo.sessoes';

  /* ---------- estado ---------- */

  /* Sessão = um sistema aberto: { sid, ex, passos: [{ ops, M, avisos }], refazer: [] }.
     ex = { id?, grupo?, nome, M (Fracao[][]), base: [j…], aula? } (id só nos exercícios prontos). */
  const sessoes = {
    prontos: new Map(),  // id do exercício → sessão (criada na primeira visita)
    proprios: [],        // sistemas digitados, abertos de arquivo ou de link (no máximo MAX_PROPRIOS)
  };
  const est = { s: null, visao: 'sistema' };
  let contaSid = 0;
  let fecharPendente = null; // sid à espera do 2º clique no ×

  const atual = (s = est.s) => (s.passos.length ? s.passos[s.passos.length - 1].M : s.ex.M);
  const nLinhas = () => est.s.ex.M.length;
  const nVars = () => est.s.ex.M[0].length - 1;
  const totalOps = () => est.s.passos.reduce((t, p) => t + p.ops.length, 0);
  const completa = s => Pivo.situacaoBase(atual(s), s.ex.base).completa;

  function guarda(chave, valor) { try { localStorage.setItem(chave, valor); } catch (e) { /* sem armazenamento */ } }
  function le(chave) { try { return localStorage.getItem(chave); } catch (e) { return null; } }

  /* ---------- formatação HTML ---------- */

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function numHTML(f) {
    const neg = f.sinal() < 0 ? '−' : '';
    const a = f.abs();
    if (a.inteiro) return neg + a.n;
    return `${neg}<span class="fr"><span class="nu">${a.n}</span><span class="de">${a.d}</span></span>`;
  }
  const linHTML = i => `<span class="lin">L<sub>${i}</sub></span>`;
  const varHTML = (j, vb) => `<span class="var${vb ? ' vb' : ''}">x<sub>${j}</sub></span>`;

  /* coeficiente na frente de algo (1 some, −1 vira −) */
  function coefHTML(k) {
    if (k.um) return '';
    if (k.igual(Fracao.MENOS_UM)) return '−';
    return numHTML(k);
  }

  function opHTML(op) {
    if (op.tipo === 'escala') return `${linHTML(op.t)} ← ${coefHTML(op.k)}${linHTML(op.t)}`;
    if (op.tipo === 'troca') return `${linHTML(op.t)} ↔ ${linHTML(op.i)}`;
    const a = op.k.abs();
    return `${linHTML(op.t)} ← ${linHTML(op.t)} ${op.k.sinal() < 0 ? '−' : '+'} ${a.um ? '' : numHTML(a)}${linHTML(op.i)}`;
  }

  /* mensagens de erro: L2 → L₂ */
  const msgHTML = s => esc(s).replace(/L(\d+|i)\b/g, (_, i) => linHTML(i)).replace(/ - /g, ' − ');

  function chaveSVG() {
    return '<svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M9.5,1 C5,1 5.5,5 5.5,12 L5.5,40 C5.5,46 3.5,50 0.5,50 C3.5,50 5.5,54 5.5,60 L5.5,88 C5.5,95 5,99 9.5,99" ' +
      'fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>';
  }

  function botaoLinha(i) {
    return `<button type="button" class="btn-lin" data-lin="${i}" title="Inserir L${i} na operação">${linHTML(i)}</button>`;
  }

  /* sistema de equações, alinhado por colunas como o ambiente sist das aulas */
  function sistemaHTML(M, mudou, base, comBotoes) {
    const m = M.length, n = M[0].length - 1;
    const vb = new Set(base);
    let h = '<table class="sist">';
    for (let r = 0; r < m; r++) {
      const L = M[r];
      h += `<tr class="${mudou.has(r + 1) ? 'mudou' : ''}">`;
      h += `<td class="lbl">${comBotoes ? botaoLinha(r + 1) : linHTML(r + 1)}</td>`;
      if (r === 0 && m > 1) h += `<td class="chave-svg" rowspan="${m}">${chaveSVG()}</td>`;
      const nula = L.slice(0, n).every(v => v.zero);
      let antes = false;
      for (let j = 0; j < n; j++) {
        const c = L[j];
        let sinal = '', termo = '';
        if (nula && j === n - 1) termo = '0';
        else if (!c.zero) {
          if (antes) sinal = c.sinal() < 0 ? '−' : '+';
          else if (c.sinal() < 0) sinal = '−';
          const a = c.abs();
          termo = (a.um ? '' : numHTML(a)) + varHTML(j + 1, vb.has(j + 1));
          if (j === 0 && sinal) { termo = sinal + termo; sinal = ''; } // −2x₁ junto, como no slide
          antes = true;
        }
        h += `<td class="sinal${j === 0 ? ' sinal0' : ''}">${sinal}</td><td class="termo">${termo}</td>`;
      }
      h += `<td class="igual">=</td><td class="rhs">${numHTML(L[n])}</td></tr>`;
    }
    return h + '</table>';
  }

  /* matriz aumentada [A | b] */
  function matrizHTML(M, mudou, base, comBotoes) {
    const m = M.length, n = M[0].length - 1;
    const vb = new Set(base);
    const { feitas } = Pivo.situacaoBase(M, base);
    let h = '<table class="mat"><tr><th></th><th></th>';
    for (let j = 1; j <= n; j++) {
      h += `<th class="${vb.has(j) ? 'vb' : ''}">${varHTML(j)}${feitas.has(j) ? '<span class="ok-col">✓</span>' : ''}</th>`;
    }
    h += '<th></th><th>b</th><th></th></tr>';
    for (let r = 0; r < m; r++) {
      const cls = [mudou.has(r + 1) ? 'mudou' : '', r === 0 ? 'prim' : '', r === m - 1 ? 'ult' : ''].join(' ');
      h += `<tr class="${cls}"><td class="lbl">${comBotoes ? botaoLinha(r + 1) : linHTML(r + 1)}</td><td class="colch esq"></td>`;
      for (let j = 0; j < n; j++) {
        const v = M[r][j];
        const unit = feitas.has(j + 1) && feitas.get(j + 1) === r;
        h += `<td class="${v.zero ? 'zero' : ''}${unit ? ' unit' : ''}">${numHTML(v)}</td>`;
      }
      h += `<td class="barra"></td><td>${numHTML(M[r][n])}</td><td class="colch dir"></td></tr>`;
    }
    return h + '</table>';
  }

  const tabelaHTML = (M, mudou, comBotoes) =>
    (est.visao === 'matriz' ? matrizHTML : sistemaHTML)(M, mudou, est.s.ex.base, comBotoes);

  const listaVars = js => '(' + js.map(j => varHTML(j)).join(', ') + ')';

  /* ---------- desenho ---------- */

  function desenhaLista() {
    let h = '', grupo = null;
    for (const e of EXERCICIOS) {
      if (e.grupo !== grupo) { grupo = e.grupo; h += `<h3>${esc(grupo)}</h3>`; }
      const s = sessoes.prontos.get(e.id);
      const ativo = est.s && est.s.ex.id === e.id;
      h += `<button class="ex-item${ativo ? ' ativo' : ''}" data-ex="${e.id}">${esc(e.nome)}` +
        `${s && completa(s) ? '<span class="feito" title="Na forma canônica">✓</span>' : ''}</button>`;
    }
    const n = sessoes.proprios.length;
    h += `<h3>Meus sistemas <span class="conta">${n}/${MAX_PROPRIOS}</span></h3>`;
    for (const s of sessoes.proprios) {
      const ativo = est.s === s;
      const pend = fecharPendente === s.sid;
      h += `<div class="ex-linha${ativo ? ' ativo' : ''}">` +
        `<button class="ex-item${ativo ? ' ativo' : ''}" data-sid="${s.sid}" title="${esc(s.ex.nome)}">` +
        `<span class="ex-nome">${esc(s.ex.nome)}</span>${completa(s) ? '<span class="feito" title="Na forma canônica">✓</span>' : ''}</button>` +
        `<button class="fechar${pend ? ' confirma' : ''}" data-fechar="${s.sid}" ` +
        `title="${pend ? 'Clique de novo para fechar (as operações feitas se perdem)' : 'Fechar este sistema'}">${pend ? 'Fechar?' : '×'}</button></div>`;
    }
    const cheio = n >= MAX_PROPRIOS;
    h += `<button class="ex-item acao" data-acao="novo"${cheio ? ' disabled title="Feche um sistema para abrir outro"' : ''}>+ Novo sistema…</button>`;
    h += `<button class="ex-item acao" data-acao="abrir"${cheio ? ' disabled title="Feche um sistema para abrir outro"' : ''}>Abrir arquivo…</button>`;
    $('lista-exercicios').innerHTML = h;
  }

  function desenhaMeta() {
    const ex = est.s.ex;
    $('meta-titulo').textContent = ex.grupo ? `${ex.grupo} · ${ex.nome}` : ex.nome;
    const { feitas } = Pivo.situacaoBase(atual(), ex.base);
    const chips = ex.base.map(j =>
      `<span class="chip${feitas.has(j) ? ' feito' : ''}">${varHTML(j)}${feitas.has(j) ? '<span class="marca-ok">✓</span>' : ''}</span>`
    ).join('');
    $('meta-pedido').innerHTML = `Coloque na forma canônica em relação a ${chips}`;
    const n = totalOps();
    $('contador').textContent = `${n} ${n === 1 ? 'operação' : 'operações'}`;
    $('ver-sistema').classList.toggle('ativo', est.visao === 'sistema');
    $('ver-matriz').classList.toggle('ativo', est.visao === 'matriz');
  }

  function desenhaHistorico() {
    const ex = est.s.ex;
    const estados = [ex.M, ...est.s.passos.map(p => p.M)];
    let h = '';
    estados.forEach((M, k) => {
      if (k > 0) {
        const p = est.s.passos[k - 1];
        h += '<div class="passo"><div class="seta"><div class="seta-linha"></div>' +
          `<div class="ops">${p.ops.map(op => `<div>${opHTML(op)}</div>`).join('')}</div></div>`;
        for (const a of p.avisos) h += `<div class="${a.tipo}">${a.texto}</div>`;
        h += '</div>';
      }
      const ultimo = k === estados.length - 1;
      const mudou = k > 0 ? new Set(est.s.passos[k - 1].ops.flatMap(o => (o.tipo === 'troca' ? [o.t, o.i] : [o.t]))) : new Set();
      h += `<div class="estado${ultimo ? ' atual' : ' antigo'}"${ultimo ? '' : ` data-estado="${k}" title="Voltar até aqui"`}>` +
        `<div class="rotulo-estado">${k === 0 ? 'Sistema original' : `Depois do passo ${k}`}</div>` +
        tabelaHTML(M, mudou, ultimo) + '</div>';
    });
    h += concluidoHTML();
    const hist = $('historico');
    hist.innerHTML = h;
    hist.scrollTop = hist.scrollHeight;
  }

  function concluidoHTML() {
    const ex = est.s.ex, M = atual();
    const x = Pivo.solucao(M, ex.base);
    if (!x) return '';
    const n = nVars();
    const nb = [];
    for (let j = 1; j <= n; j++) if (!ex.base.includes(j)) nb.push(j);
    const valores = js => '(' + js.map(j => numHTML(x.get(j))).join(', ') + ')';
    let h = '<div class="concluido"><h3>Forma canônica ✓</h3><div class="mat-txt">';
    h += `As colunas de ${listaVars(ex.base)} formam a identidade.`;
    h += '</div><div class="mat-txt" style="margin-top:.3rem">';
    if (nb.length) h += `Fazendo <i>x</i><sub>N</sub> = ${listaVars(nb)} = ${valores(nb)}: `;
    h += `<i>x</i><sub>B</sub> = ${listaVars(ex.base)} = ${valores(ex.base)}</div>`;
    const usadas = totalOps();
    h += `<div style="margin-top:.3rem">Você usou ${usadas} ${usadas === 1 ? 'operação' : 'operações'}`;
    if (ex.aula !== undefined) h += ` (a solução da aula usa ${ex.aula})`;
    h += '.</div>';
    // conferência no sistema original
    h += '<details><summary>Conferir no sistema original</summary>';
    ex.M.forEach((L, r) => {
      let conta = '';
      let soma = Fracao.ZERO;
      for (let j = 0; j < n; j++) {
        const c = L[j];
        if (c.zero) continue;
        const v = x.get(j + 1);
        soma = soma.soma(c.mul(v));
        const a = c.abs();
        const vv = v.sinal() < 0 || !v.inteiro ? `(${numHTML(v)})` : numHTML(v);
        const sinal = conta ? (c.sinal() < 0 ? ' − ' : ' + ') : (c.sinal() < 0 ? '−' : '');
        conta += sinal + (a.um ? '' : numHTML(a) + '·') + vv;
      }
      const certo = soma.igual(L[n]);
      h += `<div class="conf">${linHTML(r + 1)}: ${conta || '0'} = ${numHTML(soma)} ` +
        `${certo ? '<span style="color:var(--ok)">✓</span>' : '<span style="color:var(--erro)">✗</span>'}</div>`;
    });
    h += '</details></div>';
    return h;
  }

  function desenhaBotoesLinhas() {
    let h = '';
    for (let i = 1; i <= nLinhas(); i++) h += botaoLinha(i);
    h += '<button type="button" class="btn-lin" data-ins="<- " title="Inserir a seta">←</button>';
    h += '<button type="button" class="btn-lin" data-ins=" <-> " title="Trocar duas linhas de lugar">↔</button>';
    h += '<button type="button" class="btn-lin" data-ins="; " title="Outra operação no mesmo passo">;</button>';
    $('botoes-linhas').innerHTML = h;
  }

  /* Redesenha e guarda no cache (toda mudança de estado passa por aqui). */
  function desenhaTudo() {
    desenhaLista();
    desenhaMeta();
    desenhaHistorico();
    $('btn-desfazer').disabled = !est.s.passos.length;
    $('btn-recomecar').disabled = !est.s.passos.length;
    $('btn-refazer').disabled = !est.s.refazer.length;
    salvaCache();
  }

  /* ---------- ações ---------- */

  function mostraErro(msg) {
    const e = $('erro');
    if (!msg) { e.hidden = true; e.innerHTML = ''; return; }
    e.innerHTML = msgHTML(msg);
    e.hidden = false;
  }

  function avisosDoPasso(Mantes, Mdepois, ops, base) {
    const avisos = [];
    const antes = Pivo.situacaoBase(Mantes, base).feitas;
    const depois = Pivo.situacaoBase(Mdepois, base).feitas;
    const perdidas = [...antes.keys()].filter(j => !depois.has(j));
    if (perdidas.length) {
      const nomes = perdidas.map(j => varHTML(j)).join(', ');
      avisos.push({
        tipo: 'aviso',
        texto: perdidas.length === 1
          ? `A coluna de ${nomes} deixou de ser coluna da identidade.`
          : `As colunas de ${nomes} deixaram de ser colunas da identidade.`,
      });
    }
    for (const op of ops) {
      if (op.tipo === 'troca') continue; // trocar de lugar não cria linha nula
      const r = op.t - 1;
      if (Pivo.linhaNula(Mdepois, r) && !Pivo.linhaNula(Mantes, r)) {
        const b = Mdepois[r][Mdepois[r].length - 1];
        avisos.push(b.zero
          ? { tipo: 'info', texto: `${linHTML(op.t)} virou 0 = 0: essa equação era redundante (combinação das outras).` }
          : { tipo: 'aviso', texto: `${linHTML(op.t)} virou 0 = ${numHTML(b)}: o sistema não tem solução.` });
      }
    }
    return avisos;
  }

  function aplicarTexto(texto) {
    let ops;
    try {
      ops = Pivo.lerPasso(texto, nLinhas());
    } catch (e) {
      if (e instanceof ErroOp) { mostraErro(e.message); return false; }
      throw e;
    }
    const antes = atual();
    const M = Pivo.aplicar(antes, ops);
    est.s.passos.push({ ops, M, avisos: avisosDoPasso(antes, M, ops, est.s.ex.base) });
    est.s.refazer = [];
    mostraErro(null);
    desenhaTudo();
    return true;
  }

  function desfazer() {
    if (!est.s.passos.length) return;
    est.s.refazer.push(est.s.passos.pop());
    mostraErro(null);
    desenhaTudo();
  }
  function refazer() {
    if (!est.s.refazer.length) return;
    est.s.passos.push(est.s.refazer.pop());
    mostraErro(null);
    desenhaTudo();
  }
  function voltarAte(k) {
    while (est.s.passos.length > k) est.s.refazer.push(est.s.passos.pop());
    mostraErro(null);
    desenhaTudo();
  }

  /* ---------- sessões ---------- */

  const paraFracoes = A => A.map(l => l.map(v => Fracao.ler(String(v))));
  const chaveEx = ex => ex.M.map(l => l.map(String).join(',')).join(';') + '|' + ex.base.join(',');

  /* Sessão com os passos guardados refeitos (os inválidos são descartados; devolve o erro, se houver). */
  function criaSessao(ex, passosTexto) {
    const s = { sid: ex.id ? 'ex:' + ex.id : 's' + (++contaSid), ex, passos: [], refazer: [] };
    const r = Arquivo.reproduz(ex.M, passosTexto);
    s.passos = r.passos.map(p => ({ ops: p.ops, M: p.M, avisos: avisosDoPasso(p.antes, p.M, p.ops, ex.base) }));
    return { s, erro: r.erro };
  }

  function ativa(s, atualizaHash = true) {
    est.s = s;
    fecharPendente = null;
    mostraErro(null);
    $('op').value = '';
    desenhaBotoesLinhas();
    desenhaTudo();
    if (atualizaHash) {
      const h = '#' + hashDe(s.ex);
      if (location.hash !== h) {
        try { history.replaceState(null, '', location.href.split('#')[0] + h); } catch (e) { /* sem histórico: só não atualiza o endereço */ }
      }
    }
  }

  function sessaoPronta(id) {
    let s = sessoes.prontos.get(id);
    if (!s) {
      const e = EXERCICIOS.find(x => x.id === id);
      if (!e) return null;
      s = criaSessao({ ...e, M: paraFracoes(e.M) }).s;
      sessoes.prontos.set(id, s);
    }
    return s;
  }

  function carregaPronto(id, atualizaHash = true) {
    const s = sessaoPronta(id);
    if (!s) return false;
    ativa(s, atualizaHash);
    return true;
  }

  /* "Sistema N" com o menor N livre. */
  function nomeLivre() {
    const usados = new Set(sessoes.proprios.map(s => s.ex.nome));
    let k = 1;
    while (usados.has(`Sistema ${k}`)) k++;
    return `Sistema ${k}`;
  }

  /* Nome ainda não usado em Meus sistemas: "Meu B" já aberto vira "Meu B (2)". */
  function nomeUnico(nome) {
    const usados = new Set(sessoes.proprios.map(s => s.ex.nome));
    if (!usados.has(nome)) return nome;
    let k = 2;
    while (usados.has(`${nome} (${k})`)) k++;
    return `${nome} (${k})`;
  }

  /* Abre um sistema próprio (sem ativar). Devolve a sessão, ou null se já há MAX_PROPRIOS abertos. */
  function abreProprio(ex, passosTexto) {
    if (sessoes.proprios.length >= MAX_PROPRIOS) return null;
    const { s, erro } = criaSessao({ nome: ex.nome ? nomeUnico(ex.nome) : nomeLivre(), M: ex.M, base: ex.base }, passosTexto);
    sessoes.proprios.push(s);
    return { s, erro };
  }

  function avisoCheio() {
    aviso(`Já há ${MAX_PROPRIOS} sistemas abertos: feche um (×) para abrir outro.`);
  }

  function fecha(sid) {
    const k = sessoes.proprios.findIndex(s => s.sid === sid);
    if (k < 0) return;
    const s = sessoes.proprios[k];
    if (s.passos.length && fecharPendente !== sid) {
      fecharPendente = sid;
      desenhaLista();
      setTimeout(() => { if (fecharPendente === sid) { fecharPendente = null; desenhaLista(); } }, 3500);
      return;
    }
    fecharPendente = null;
    sessoes.proprios.splice(k, 1);
    if (est.s === s) {
      const vizinho = sessoes.proprios[Math.min(k, sessoes.proprios.length - 1)];
      if (vizinho) ativa(vizinho);
      else carregaPronto(EXERCICIOS[0].id);
    } else desenhaTudo();
  }

  /* ---------- cache do navegador ---------- */

  let restaurando = false;

  function salvaCache() {
    if (restaurando || !est.s) return;
    const dados = {
      versao: 1,
      ativo: est.s.ex.id ? { ex: est.s.ex.id } : { proprio: sessoes.proprios.indexOf(est.s) },
      prontos: {},
      proprios: sessoes.proprios.map(s => Arquivo.sistemaDados(s.ex.nome, s.ex.M, s.ex.base, s.passos)),
    };
    for (const [id, s] of sessoes.prontos) {
      if (s.passos.length) dados.prontos[id] = s.passos.map(p => Arquivo.passoTexto(p.ops));
    }
    guarda(CHAVE_CACHE, JSON.stringify(dados));
  }

  /* Devolve a sessão que estava ativa (ou null). */
  function restauraCache() {
    const txt = le(CHAVE_CACHE);
    if (!txt) return null;
    let dados;
    try { dados = JSON.parse(txt); } catch (e) { return null; }
    if (!dados || typeof dados !== 'object') return null;
    for (const [id, passos] of Object.entries(dados.prontos || {})) {
      const e = EXERCICIOS.find(x => x.id === id);
      if (!e) continue;
      sessoes.prontos.set(id, criaSessao({ ...e, M: paraFracoes(e.M) }, passos).s);
    }
    for (const d of (Array.isArray(dados.proprios) ? dados.proprios : []).slice(0, MAX_PROPRIOS)) {
      try { abreProprio(Arquivo.exDeDados(d), d.passos); } catch (e) { /* sistema estragado no cache: ignora */ }
    }
    const a = dados.ativo || {};
    if (a.ex) return sessaoPronta(a.ex);
    if (Number.isInteger(a.proprio)) return sessoes.proprios[a.proprio] || null;
    return null;
  }

  /* ---------- links ---------- */

  function hashDe(ex) {
    if (ex.id) return 'ex=' + ex.id;
    const a = ex.M.map(l => l.map(String).join(',')).join(';');
    let h = 'a=' + encodeURIComponent(a) + '&base=' + ex.base.join(',');
    if (ex.nome) h += '&t=' + encodeURIComponent(ex.nome);
    return h;
  }

  function lerHash() {
    const q = new URLSearchParams(location.hash.slice(1));
    if (q.get('ex')) return carregaPronto(q.get('ex'), false);
    if (q.get('a')) {
      let ex;
      try {
        ex = Arquivo.exDeDados({
          titulo: q.get('t') || '',
          M: q.get('a').split(';').map(l => l.split(',')),
          base: (q.get('base') || '').split(',').filter(Boolean),
        });
      } catch (e) {
        aviso('O link do exercício está incompleto ou com erro.');
        return false;
      }
      // o mesmo sistema já aberto: só volta para ele (de preferência o de mesmo título)
      const igual = sessoes.proprios.find(s => chaveEx(s.ex) === chaveEx(ex) && s.ex.nome === ex.nome)
        || sessoes.proprios.find(s => chaveEx(s.ex) === chaveEx(ex));
      if (igual) { ativa(igual, false); return true; }
      const r = abreProprio(ex);
      if (!r) { avisoCheio(); return false; }
      ativa(r.s, false);
      return true;
    }
    return false;
  }

  /* ---------- novo sistema ---------- */

  let novoM = null;

  function abreNovo() {
    if (sessoes.proprios.length >= MAX_PROPRIOS) { avisoCheio(); return; }
    $('novo-erro').hidden = true;
    $('novo-titulo').value = '';
    $('novo-titulo').placeholder = `Ex.: Lista 1, exercício 3 (se ficar vazio: ${nomeLivre()})`;
    if (!$('novo-texto').value.trim()) {
      $('novo-texto').value = est.s ? est.s.ex.M.map(l => sistemaTexto(l)).join('\n') : '';
    }
    atualizaNovo();
    $('dlg-novo').showModal();
    $('novo-texto').focus();
  }

  function sistemaTexto(L) {
    const n = L.length - 1;
    let s = '';
    for (let j = 0; j < n; j++) {
      if (L[j].zero) continue;
      const a = L[j].abs();
      const neg = L[j].sinal() < 0;
      s += s ? (neg ? ' - ' : ' + ') : (neg ? '-' : '');
      s += (a.um ? '' : String(a)) + 'x' + (j + 1);
    }
    return (s || '0x1') + ' = ' + String(L[n]);
  }

  function atualizaNovo() {
    const erro = $('novo-erro');
    const marcadas = new Set([...document.querySelectorAll('#novo-base input:checked')].map(i => +i.value));
    try {
      novoM = Pivo.lerSistema($('novo-texto').value);
      erro.hidden = true;
    } catch (e) {
      novoM = null;
      $('novo-previa').innerHTML = '';
      $('novo-base').innerHTML = '';
      if (e instanceof ErroOp && $('novo-texto').value.trim()) { erro.innerHTML = msgHTML(e.message); erro.hidden = false; }
      else erro.hidden = true;
      $('novo-ok').disabled = true;
      return;
    }
    const n = novoM[0].length - 1, m = novoM.length;
    $('novo-previa').innerHTML = sistemaHTML(novoM, new Set(), [...marcadas], false);
    if ($('novo-base').childElementCount !== n) {
      // sugestão inicial: nenhuma marcada, a não ser que o número de variáveis seja igual ao de equações
      let h = '';
      for (let j = 1; j <= n; j++) {
        const marc = marcadas.size ? marcadas.has(j) : n === m;
        h += `<label><input type="checkbox" value="${j}"${marc ? ' checked' : ''}>${varHTML(j)}</label>`;
      }
      $('novo-base').innerHTML = h;
    }
    validaBase();
  }

  function baseMarcada() {
    return [...document.querySelectorAll('#novo-base input:checked')].map(i => +i.value).sort((a, b) => a - b);
  }

  function validaBase() {
    const erro = $('novo-erro');
    const ok = $('novo-ok');
    ok.disabled = true;
    if (!novoM) return;
    const m = novoM.length;
    const base = baseMarcada();
    $('novo-previa').innerHTML = sistemaHTML(novoM, new Set(), base, false);
    let msg = '';
    if (base.length !== m) msg = `Escolha ${m} ${m === 1 ? 'variável' : 'variáveis'} (uma por equação); estão marcadas ${base.length}.`;
    else if (!Pivo.baseInvertivel(novoM, base)) msg = 'Com essas variáveis não existe forma canônica: as colunas delas são linearmente dependentes (ou o sistema tem equações redundantes).';
    if (msg) { erro.innerHTML = esc(msg); erro.hidden = false; return; }
    erro.hidden = true;
    ok.disabled = false;
  }

  /* ---------- arquivos ---------- */

  const nomeArquivo = t => (t || 'sistema').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\- ]+/g, ' ').trim().replace(/\s+/g, '-').slice(0, 60) + '.json';

  function abreSalvar() {
    const s = est.s;
    const nome = s.ex.grupo ? `${s.ex.grupo} · ${s.ex.nome}` : s.ex.nome;
    $('salvar-este-nome').textContent = nome;
    const n = sessoes.proprios.length;
    $('salvar-todos-rotulo').textContent = n
      ? `Todos os meus sistemas (${n})` : 'Todos os meus sistemas (nenhum aberto)';
    $('salvar-todos').disabled = !n;
    $('salvar-este').checked = true;
    $('salvar-passos').checked = true;
    $('salvar-arquivo').value = nomeArquivo(nome);
    $('dlg-salvar').showModal();
  }

  function textoParaSalvar() {
    const comPassos = $('salvar-passos').checked;
    const dados = s => Arquivo.sistemaDados(
      s.ex.grupo ? `${s.ex.grupo} · ${s.ex.nome}` : s.ex.nome, s.ex.M, s.ex.base, comPassos ? s.passos : null);
    const lista = $('salvar-todos').checked ? sessoes.proprios : [est.s];
    return Arquivo.paraTexto(lista.map(dados));
  }

  async function gravaArquivo(nome, texto) {
    if (!/\.json$/i.test(nome)) nome += '.json';
    if (window.showSaveFilePicker) {
      try {
        const h = await window.showSaveFilePicker({
          suggestedName: nome,
          types: [{ description: 'Sistemas do Pivoteamento (JSON)', accept: { 'application/json': ['.json'] } }],
        });
        const w = await h.createWritable();
        await w.write(texto);
        await w.close();
        aviso('Arquivo salvo.');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // o usuário cancelou
        // sem permissão para o seletor (ex.: file:// em alguns navegadores): cai no download
      }
    }
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    aviso('Arquivo salvo na pasta de downloads.');
  }

  async function abreArquivos(arquivos) {
    const msgs = [];
    let ultimo = null, abertos = 0, sobraram = 0;
    for (const arq of arquivos) {
      let lista;
      try {
        lista = Arquivo.lerTexto(await arq.text());
      } catch (e) {
        msgs.push(`${arq.name}: ${e.message}`);
        continue;
      }
      lista.forEach((d, k) => {
        const qual = lista.length > 1 ? `${arq.name}, sistema ${k + 1}` : arq.name;
        let ex;
        try { ex = Arquivo.exDeDados(d); } catch (e) { msgs.push(`${qual}: ${e.message}`); return; }
        if (!ex.nome) ex.nome = lista.length > 1 ? '' : arq.name.replace(/\.json$/i, '');
        const r = abreProprio(ex, d.passos);
        if (!r) { sobraram++; return; }
        abertos++;
        ultimo = r.s;
        if (r.erro) msgs.push(`${qual}: o passo ${r.erro.passo} não vale (${r.erro.msg}); abri até o passo ${r.erro.passo - 1}.`);
      });
    }
    if (sobraram) msgs.push(`${sobraram} ${sobraram === 1 ? 'sistema ficou' : 'sistemas ficaram'} de fora: o limite é de ${MAX_PROPRIOS} abertos.`);
    if (ultimo) ativa(ultimo);
    if (msgs.length) mostraMensagens(abertos, msgs);
    else if (abertos) aviso(abertos === 1 ? 'Sistema aberto.' : `${abertos} sistemas abertos.`);
  }

  function mostraMensagens(abertos, msgs) {
    $('msg-titulo').textContent = abertos
      ? `${abertos} ${abertos === 1 ? 'sistema aberto' : 'sistemas abertos'}, com observações`
      : 'Nenhum sistema foi aberto';
    $('msg-lista').innerHTML = msgs.map(m => `<li>${msgHTML(m)}</li>`).join('');
    $('dlg-msg').showModal();
  }

  /* ---------- LaTeX ---------- */

  function latexTermo(a, j) { return (a.um ? '' : a.latex()) + `x_{${j}}`; }

  function latexSistema(M) {
    const n = M[0].length - 1;
    const cols = 'r' + 'cr'.repeat(n - 1) + 'cl';
    const linhas = M.map(L => {
      const cel = [];
      const nula = L.slice(0, n).every(v => v.zero);
      let antes = false;
      for (let j = 0; j < n; j++) {
        const c = L[j];
        let sinal = '', termo = '';
        if (nula && j === n - 1) termo = '0';
        else if (!c.zero) {
          if (antes) sinal = c.sinal() < 0 ? '-' : '+';
          else if (c.sinal() < 0) sinal = '-';
          termo = latexTermo(c.abs(), j + 1);
          if (j === 0 && sinal) { termo = sinal + termo; sinal = ''; }
          antes = true;
        }
        if (j > 0) cel.push(sinal);
        cel.push(termo);
      }
      cel.push('=', L[n].latex());
      return '\t\t' + cel.join(' & ');
    });
    return `\t\\begin{sist}{${cols}}\n${linhas.join(' \\\\\n')}\n\t\\end{sist}`;
  }

  function latexMatriz(M) {
    const n = M[0].length - 1;
    const linhas = M.map(L => '\t\t' + L.map(v => v.latex()).join(' & '));
    return `\t\\left[\n\t\\begin{array}{${'c'.repeat(n)}|c}\n${linhas.join(' \\\\\n')}\n\t\\end{array}\n\t\\right]`;
  }

  function latexOp(op) {
    if (op.tipo === 'escala') {
      const k = op.k.igual(Fracao.MENOS_UM) ? '-' : op.k.latex();
      return `L_${op.t} \\leftarrow ${k}L_${op.t}`;
    }
    if (op.tipo === 'troca') return `L_${op.t} \\leftrightarrow L_${op.i}`;
    const a = op.k.abs();
    return `L_${op.t} \\leftarrow L_${op.t} ${op.k.sinal() < 0 ? '-' : '+'} ${a.um ? '' : a.latex()}L_${op.i}`;
  }

  function latexTudo() {
    const tab = est.visao === 'matriz' ? latexMatriz : latexSistema;
    const ex = est.s.ex;
    let s = `% ${ex.grupo ? ex.grupo + ' - ' : ''}${ex.nome} (app Pivoteamento)\n`;
    s += '% Precisa, no preâmbulo (amsmath para o \\xrightarrow):\n';
    s += '% \\newenvironment{sist}[1]{\\setlength{\\arraycolsep}{2pt}\\left\\{\\begin{array}{#1}}{\\end{array}\\right.}\n';
    s += '% \\newcommand{\\op}[2]{\\;\\xrightarrow[#2]{#1}\\;}\n';
    if (est.visao === 'matriz') s += '\\renewcommand{\\arraystretch}{1.15}\n';
    if (!est.s.passos.length) return s + `\\begin{equation*}\n${tab(ex.M)}\n\\end{equation*}\n`;
    est.s.passos.forEach((p, k) => {
      const [prim, ...resto] = p.ops.map(latexOp);
      s += '\\begin{equation*}\n';
      if (k === 0) s += tab(ex.M) + '\n';
      s += `\t\\op{${prim}}{${resto.join(';\\ ')}}\n`;
      s += tab(p.M) + '\n\\end{equation*}\n';
    });
    return s;
  }

  /* ---------- área de transferência e avisos ---------- */

  function aviso(texto) {
    const d = document.createElement('div');
    d.className = 'aviso-rapido';
    d.textContent = texto;
    $('avisos').appendChild(d);
    setTimeout(() => d.remove(), 3200);
  }

  async function copia(texto, okMsg) {
    try {
      await navigator.clipboard.writeText(texto);
      aviso(okMsg);
      return;
    } catch (e) { /* cai no método antigo */ }
    const t = document.createElement('textarea');
    t.value = texto;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    aviso(ok ? okMsg : 'Não consegui copiar: selecione e copie à mão.');
  }

  /* ---------- tema e tamanho ---------- */

  function trocaTema() {
    const novo = document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro';
    document.documentElement.dataset.tema = novo;
    guarda('pivo.tema', novo);
  }
  function mudaEscala(delta) {
    const s = getComputedStyle(document.documentElement).getPropertyValue('--escala');
    let v = parseFloat(s) || 1;
    v = delta === 0 ? 1 : Math.min(2, Math.max(0.7, Math.round((v + delta) * 10) / 10));
    document.documentElement.style.setProperty('--escala', String(v));
    guarda('pivo.escala', String(v));
  }

  function insereNoCampo(texto) {
    const inp = $('op');
    const ini = inp.selectionStart ?? inp.value.length;
    const fim = inp.selectionEnd ?? inp.value.length;
    inp.value = inp.value.slice(0, ini) + texto + inp.value.slice(fim);
    inp.focus();
    const p = ini + texto.length;
    inp.setSelectionRange(p, p);
  }

  function pedeArquivo() {
    if (sessoes.proprios.length >= MAX_PROPRIOS) { avisoCheio(); return; }
    $('arq-abrir').value = '';
    $('arq-abrir').click();
  }

  /* ---------- eventos ---------- */

  function liga() {
    $('form-op').addEventListener('submit', ev => {
      ev.preventDefault();
      if (aplicarTexto($('op').value)) $('op').value = '';
      $('op').focus();
    });
    $('op').addEventListener('input', () => { if (!$('erro').hidden) mostraErro(null); });
    $('btn-desfazer').addEventListener('click', desfazer);
    $('btn-refazer').addEventListener('click', refazer);
    $('btn-recomecar').addEventListener('click', () => voltarAte(0));

    document.addEventListener('click', ev => {
      const bl = ev.target.closest('.btn-lin');
      if (bl) {
        ev.stopPropagation();
        insereNoCampo(bl.dataset.ins || `L${bl.dataset.lin}`);
        return;
      }
      const ant = ev.target.closest('.estado.antigo');
      if (ant) { voltarAte(+ant.dataset.estado); return; }
      const fe = ev.target.closest('[data-fechar]');
      if (fe) { fecha(fe.dataset.fechar); return; }
      const it = ev.target.closest('.ex-item');
      if (!it || it.disabled) return;
      if (it.dataset.ex) carregaPronto(it.dataset.ex);
      else if (it.dataset.sid) {
        const s = sessoes.proprios.find(x => x.sid === it.dataset.sid);
        if (s && s !== est.s) ativa(s);
      } else if (it.dataset.acao === 'novo') abreNovo();
      else if (it.dataset.acao === 'abrir') pedeArquivo();
    });

    $('ver-sistema').addEventListener('click', () => { est.visao = 'sistema'; guarda('pivo.visao', 'sistema'); desenhaTudo(); });
    $('ver-matriz').addEventListener('click', () => { est.visao = 'matriz'; guarda('pivo.visao', 'matriz'); desenhaTudo(); });

    $('btn-novo').addEventListener('click', abreNovo);
    $('novo-texto').addEventListener('input', atualizaNovo);
    $('novo-base').addEventListener('change', validaBase);
    $('novo-cancelar').addEventListener('click', () => $('dlg-novo').close());
    $('form-novo').addEventListener('submit', ev => {
      if (!novoM || $('novo-ok').disabled) { ev.preventDefault(); return; }
      const r = abreProprio({ nome: $('novo-titulo').value.trim().slice(0, Arquivo.MAX_TITULO), M: novoM, base: baseMarcada() });
      if (!r) { avisoCheio(); return; }
      $('novo-texto').value = '';
      ativa(r.s);
    });

    $('btn-abrir').addEventListener('click', pedeArquivo);
    $('arq-abrir').addEventListener('change', () => {
      const arqs = [...$('arq-abrir').files];
      if (arqs.length) abreArquivos(arqs);
    });
    $('btn-salvar').addEventListener('click', abreSalvar);
    $('salvar-cancelar').addEventListener('click', () => $('dlg-salvar').close());
    $('form-salvar').addEventListener('change', ev => {
      if (ev.target.name !== 'salvar-qual') return; // não mexe no nome que o usuário digitou
      const s = est.s;
      const base = $('salvar-todos').checked ? 'meus-sistemas'
        : (s.ex.grupo ? `${s.ex.grupo} · ${s.ex.nome}` : s.ex.nome);
      $('salvar-arquivo').value = nomeArquivo(base);
    });
    $('form-salvar').addEventListener('submit', ev => {
      ev.preventDefault();
      const nome = $('salvar-arquivo').value.trim() || 'sistema.json';
      const texto = textoParaSalvar();
      $('dlg-salvar').close();
      gravaArquivo(nome, texto);
    });
    $('msg-fechar').addEventListener('click', () => $('dlg-msg').close());

    $('btn-link').addEventListener('click', () => {
      const url = location.href.split('#')[0] + '#' + hashDe(est.s.ex);
      copia(url, 'Link do exercício copiado.');
    });
    $('btn-latex').addEventListener('click', () => {
      $('latex-texto').value = latexTudo();
      $('dlg-latex').showModal();
    });
    $('latex-fechar').addEventListener('click', () => $('dlg-latex').close());
    $('latex-copiar').addEventListener('click', () => copia($('latex-texto').value, 'LaTeX copiado.'));

    $('btn-tema').addEventListener('click', trocaTema);
    $('btn-menor').addEventListener('click', () => mudaEscala(-0.1));
    $('btn-maior').addEventListener('click', () => mudaEscala(0.1));

    document.addEventListener('keydown', ev => {
      const ctrl = ev.ctrlKey || ev.metaKey;
      if (!ctrl || document.querySelector('dialog[open]')) return;
      const k = ev.key.toLowerCase();
      const noCampo = ev.target === $('op') && $('op').value !== '';
      if (k === 'z' && !ev.shiftKey && !noCampo) { ev.preventDefault(); desfazer(); }
      else if ((k === 'y' || (k === 'z' && ev.shiftKey)) && !noCampo) { ev.preventDefault(); refazer(); }
      else if (k === 's') { ev.preventDefault(); abreSalvar(); }
      else if (k === 'o') { ev.preventDefault(); pedeArquivo(); }
      else if (k === '+' || k === '=') { ev.preventDefault(); mudaEscala(0.1); }
      else if (k === '-') { ev.preventDefault(); mudaEscala(-0.1); }
      else if (k === '0') { ev.preventDefault(); mudaEscala(0); }
    });

    window.addEventListener('hashchange', () => {
      if (location.hash.slice(1) !== hashDe(est.s.ex)) lerHash();
    });
  }

  /* ---------- início ---------- */

  const v = le('pivo.visao');
  if (v === 'matriz' || v === 'sistema') est.visao = v;
  liga();
  restaurando = true;
  const anterior = restauraCache();
  restaurando = false;
  // recarregar a página: o endereço aponta para o sistema que estava aberto
  const mesmo = anterior && decodeURIComponent(location.hash.slice(1)) === decodeURIComponent(hashDe(anterior.ex));
  if (mesmo) ativa(anterior, false);
  else if (!lerHash()) {
    if (anterior) ativa(anterior);
    else carregaPronto(EXERCICIOS[0].id);
  }
  $('op').focus();
})();
