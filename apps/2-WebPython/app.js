/* global CodeMirror */
import { EXAMPLES } from "./examples.js?v=18";
import { DOC_PAGES, HIGHSPY_WORDS, initHelp, openHelp, openHelpPage } from "./help.js?v=18";

// Chaves do localStorage (sempre em try/catch: pode estar bloqueado).
const KEY_CODE = "webpython.code"; // versão antiga, de antes das abas: só é lida na migração
const KEY_TABS = "webpython.tabs";
const KEY_THEME = "webpython.theme";
const KEY_EDITOR_THEME = "webpython.editor-theme";
const KEY_FONT_SIZE = "webpython.font-size";
const KEY_OUTPUT_ZOOM = "webpython.output-zoom";

function loadSetting(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveSetting(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento (ex.: janela anônima): o app continua funcionando.
  }
}

const runButton = document.getElementById("btn-run");
const stopButton = document.getElementById("btn-stop");
const clearButton = document.getElementById("btn-clear");
const output = document.getElementById("output");
const placeholder = document.getElementById("placeholder");
const statusDot = document.getElementById("dot");
const statusMsg = document.getElementById("status-msg");

/* ════════════════════════════════════════════════════════════════════
   Diálogos do app, no lugar de prompt/confirm/alert do navegador
════════════════════════════════════════════════════════════════════ */
const askDialog = document.getElementById("ask-dialog");
const askForm = document.getElementById("ask-form");
const askTitle = document.getElementById("ask-title");
const askText = document.getElementById("ask-text");
const askInput = document.getElementById("ask-input");
const askError = document.getElementById("ask-error");
const askOk = document.getElementById("ask-ok");
const askCancel = document.getElementById("ask-cancel");

// Uma pergunta por vez: quem chama enquanto outra está aberta espera a vez
// (ex.: um exemplo com vários arquivos de dados que já existem).
let askQueue = Promise.resolve();

// Confirmação (sem "value") ou pergunta de um texto (com "value", o valor inicial).
// Devolve true ou o texto digitado; null se o aluno cancelar (botão, Esc ou clique fora).
// validate(texto) devolve uma mensagem de erro, que mantém o diálogo aberto, ou "".
function ask(options) {
  const result = askQueue.then(() => showAsk(options));
  askQueue = result.catch(() => {});
  return result;
}

function showAsk({ title, text = "", value = null, okLabel = "OK", danger = false, validate = null }) {
  return new Promise((resolve) => {
    const withInput = value !== null;
    askTitle.textContent = title;
    askText.textContent = text;
    askText.hidden = !text;
    askInput.hidden = !withInput;
    askInput.value = withInput ? value : "";
    askError.hidden = true;
    askOk.textContent = okLabel;
    askOk.classList.toggle("danger", danger);

    function finish(answer) {
      askForm.removeEventListener("submit", onSubmit);
      askDialog.removeEventListener("cancel", onCancel);
      askDialog.removeEventListener("click", onBackdrop);
      askCancel.removeEventListener("click", onCancelButton);
      askDialog.close();
      resolve(answer);
    }
    function onSubmit(e) {
      e.preventDefault();
      if (!withInput) return finish(true);
      const typed = askInput.value.trim();
      if (!typed) return finish(null);
      const error = validate?.(typed);
      if (error) {
        askError.textContent = error;
        askError.hidden = false;
        askInput.focus();
        return;
      }
      finish(typed);
    }
    function onCancel(e) {
      e.preventDefault(); // Esc: fecha por finish(), para limpar os ouvintes
      finish(null);
    }
    function onBackdrop(e) {
      if (e.target === askDialog) finish(null); // clique fora da caixa
    }
    function onCancelButton() {
      finish(null);
    }
    askForm.addEventListener("submit", onSubmit);
    askDialog.addEventListener("cancel", onCancel);
    askDialog.addEventListener("click", onBackdrop);
    askCancel.addEventListener("click", onCancelButton);

    askDialog.showModal();
    if (withInput) {
      askInput.focus();
      selectBaseName(askInput);
    } else {
      // Em ações destrutivas o foco fica em "Cancelar": Enter sem querer não apaga nada.
      (danger ? askCancel : askOk).focus();
    }
  });
}

// Seleciona o nome sem a extensão ("custos" em "custos.csv"), para digitar por cima.
function selectBaseName(input) {
  const dot = input.value.lastIndexOf(".");
  input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
}

// Aviso rápido no canto da tela, que some sozinho. kind: undefined ou "error".
function notify(text, kind) {
  const toast = document.createElement("div");
  toast.className = "toast" + (kind ? " " + kind : "");
  toast.textContent = text;
  document.getElementById("toast-area").append(toast);
  setTimeout(() => {
    toast.classList.add("leaving");
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/* ════════════════════════════════════════════════════════════════════
   Autocompletar: palavras-chave do Python + nomes do highspy documentados
   na ajuda + palavras já usadas no código
════════════════════════════════════════════════════════════════════ */
const WORDS = /[\p{L}_][\p{L}\p{N}_]*/gu;
const WORD_BEFORE_CURSOR = /[\p{L}_][\p{L}\p{N}_]*$/u;

function wordBeforeCursor(cm) {
  const cur = cm.getCursor();
  return cm.getLine(cur.line).slice(0, cur.ch).match(WORD_BEFORE_CURSOR)?.[0] ?? "";
}

function pythonHint(cm) {
  if (isDataTab(getActiveTab())) return null;
  const cur = cm.getCursor();
  const prefix = wordBeforeCursor(cm);

  const counts = new Map(CodeMirror.hintWords.python.map((word) => [word, 2]));
  // Os nomes do highspy começam em 1: digitados por inteiro chegam a 2 e também contam como completos.
  for (const word of HIGHSPY_WORDS) {
    if (!counts.has(word)) counts.set(word, 1);
  }
  for (const word of cm.getValue().match(WORDS) ?? []) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  // Palavra já completa (a outra ocorrência é a que está sendo digitada): sem
  // sugestões, para o Enter quebrar a linha em vez de trocar a palavra por outra.
  if (counts.get(prefix) >= 2) return null;

  const lower = prefix.toLowerCase();
  const list = [...counts.keys()]
    .filter((word) => word !== prefix && word.toLowerCase().startsWith(lower))
    .sort((a, b) => a.localeCompare(b));
  if (!list.length) return null;

  return {
    list,
    from: CodeMirror.Pos(cur.line, cur.ch - prefix.length),
    to: cur,
  };
}

/* ════════════════════════════════════════════════════════════════════
   Abas (mesmo modelo do WebHIGHS)
   Cada aba tem seu próprio CodeMirror.Doc, que guarda o histórico de
   desfazer, o cursor e os blocos dobrados. Executar roda a aba ativa.

   Há dois tipos de aba, definidos só pelo nome:
   - código Python (qualquer nome sem extensão de dados);
   - dados (nome terminado em .csv, .tsv, .txt, .json ou .dat): o nome é o
     nome do arquivo, e o código de qualquer aba o lê com open("custos.csv").
════════════════════════════════════════════════════════════════════ */
const DEFAULT_TAB_NAME = "Sem título";
const DATA_NAME = /\.(csv|tsv|txt|json|dat)$/i;

function isDataName(name) {
  return DATA_NAME.test(name);
}

function isDataTab(tab) {
  return isDataName(tab.name);
}

// Dados são texto puro; código tem o realce de sintaxe do Python.
function makeDoc(name, content) {
  return new CodeMirror.Doc(content || "", isDataName(name) ? null : "python");
}

let tabs = [];
let activeTabId = null;
let tabSeq = 0;

function makeTab(name, content, id) {
  return {
    id: id || `tab-${++tabSeq}-${Date.now().toString(36)}`,
    name: name || DEFAULT_TAB_NAME,
    doc: makeDoc(name || DEFAULT_TAB_NAME, content),
  };
}

function getTab(id) {
  return tabs.find((tab) => tab.id === id) || null;
}

function getActiveTab() {
  return getTab(activeTabId);
}

// Restaura as abas da sessão anterior, se houver.
(function restoreTabs() {
  try {
    const saved = JSON.parse(loadSetting(KEY_TABS));
    if (!Array.isArray(saved?.tabs)) return;
    tabSeq = saved.tabSeq || 0;
    tabs = saved.tabs.map((tab) => makeTab(tab.name, tab.content, tab.id));
    activeTabId = saved.activeTabId;
  } catch {
    // Conteúdo salvo inválido: começa do zero.
  }
})();

if (!tabs.length) {
  const oldCode = loadSetting(KEY_CODE);
  tabs.push(oldCode != null ? makeTab("modelo", oldCode) : makeTab(EXAMPLES[0].name, EXAMPLES[0].code));
}
if (!getActiveTab()) activeTabId = tabs[0].id;

function saveTabs() {
  saveSetting(KEY_TABS, JSON.stringify({
    activeTabId,
    tabSeq,
    tabs: tabs.map((tab) => ({ id: tab.id, name: tab.name, content: tab.doc.getValue() })),
  }));
}

let persistTimer = null;
function persistTabs() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(saveTabs, 400);
}
// Garante que o que foi digitado nos últimos instantes não se perca ao fechar a página.
window.addEventListener("pagehide", saveTabs);

function sanitizeFileName(name) {
  return (name || "modelo").replace(/[\\/:*?"<>|]/g, "_").trim() || "modelo";
}

function renderTabBar() {
  const bar = document.getElementById("tab-bar");
  bar.textContent = "";
  for (const tab of tabs) {
    const el = document.createElement("div");
    el.className = "tab" + (tab.id === activeTabId ? " active" : "") + (isDataTab(tab) ? " data" : "");
    el.dataset.id = tab.id;
    el.title = isDataTab(tab)
      ? `${tab.name} — arquivo de dados: leia no código por este nome · duplo clique para renomear`
      : `${tab.name} — duplo clique para renomear`;

    const nameSpan = document.createElement("span");
    nameSpan.className = "tab-name";
    nameSpan.textContent = tab.name;

    const closeBtn = document.createElement("span");
    closeBtn.className = "tab-close";
    closeBtn.textContent = "×";
    closeBtn.title = "Fechar aba";

    el.append(nameSpan, closeBtn);
    el.addEventListener("pointerdown", (e) => startTabDrag(e, el, tab));
    el.addEventListener("click", (e) => {
      if (suppressTabClick) return; // o clique que encerra um arrasto não é um clique na aba
      if (e.target !== closeBtn) activateTab(tab.id);
    });
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeTab(tab.id);
    });
    el.addEventListener("dblclick", (e) => {
      if (e.target !== closeBtn) renameTab(tab.id);
    });
    bar.append(el);
  }

  const addBtn = document.createElement("div");
  addBtn.className = "tab-add";
  addBtn.title = "Nova aba de código";
  addBtn.textContent = "+";
  addBtn.addEventListener("click", () => newTab());
  bar.append(addBtn);

  const addDataBtn = document.createElement("div");
  addDataBtn.className = "tab-add tab-add-data";
  addDataBtn.title = "Nova aba de dados (CSV, TXT, JSON…) para o código ler como arquivo";
  addDataBtn.textContent = "+ dados";
  addDataBtn.addEventListener("click", newDataTab);
  bar.append(addDataBtn);

  bar.querySelector(".tab.active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

/* Arrastar abas para mudar a ordem, como nas abas do Windows e do navegador.
   Feito com eventos de ponteiro, e não com o arrastar nativo do HTML (que mostra uma
   "imagem fantasma" e não deixa as outras abas deslizarem). A aba arrastada segue o
   mouse; quando o centro dela passa o centro de uma vizinha, as duas trocam de lugar no
   DOM e a vizinha desliza até a posição nova. Ao soltar, a ordem do DOM vira a ordem
   de `tabs`. Posições em coordenadas da barra (offsetLeft, que ignora o transform):
   por isso `.tab-bar` tem position: relative. No toque, o dedo continua rolando a barra. */
const TAB_DRAG_THRESHOLD = 5; // px de movimento antes de um clique virar arrasto
let suppressTabClick = false;

function startTabDrag(e, el, tab) {
  if (e.button !== 0 || e.pointerType === "touch") return;
  if (e.target.closest(".tab-close, .tab-rename")) return;
  const bar = el.parentElement;
  const toBarX = (clientX) => clientX - bar.getBoundingClientRect().left + bar.scrollLeft;
  const startX = e.clientX;
  const grabOffset = toBarX(startX) - el.offsetLeft;
  let dragging = false;

  const isTab = (node) => node?.classList.contains("tab");
  const middle = (node) => node.offsetLeft + node.offsetWidth / 2;

  // Troca a aba arrastada de lugar com `other` e faz `other` deslizar da posição antiga.
  function slide(other, move) {
    const before = other.offsetLeft;
    move();
    other.style.transition = "none";
    other.style.transform = `translateX(${before - other.offsetLeft}px)`;
    void other.offsetWidth; // aplica a posição antiga antes de ligar a transição
    other.style.transition = "";
    other.style.transform = "";
  }

  function place(clientX) {
    const all = bar.querySelectorAll(".tab");
    const last = all[all.length - 1];
    const minLeft = all[0].offsetLeft;
    const maxLeft = last.offsetLeft + last.offsetWidth - el.offsetWidth;
    const left = Math.min(Math.max(toBarX(clientX) - grabOffset, minLeft), maxLeft);
    const center = left + el.offsetWidth / 2;
    let next, prev;
    while (isTab(next = el.nextElementSibling) && center > middle(next)) slide(next, () => next.after(el));
    while (isTab(prev = el.previousElementSibling) && center < middle(prev)) slide(prev, () => prev.before(el));
    el.style.transform = `translateX(${left - el.offsetLeft}px)`;
  }

  function onMove(ev) {
    if (!el.isConnected) return stop(); // a barra foi redesenhada no meio (ex.: renomear terminou)
    if (!dragging) {
      if (Math.abs(ev.clientX - startX) < TAB_DRAG_THRESHOLD) return;
      dragging = true;
      el.classList.add("dragging");
      document.body.classList.add("tab-dragging");
    }
    // Perto das bordas, rola a barra (quando há mais abas do que cabem).
    const rect = bar.getBoundingClientRect();
    if (ev.clientX < rect.left + 24) bar.scrollLeft -= 12;
    else if (ev.clientX > rect.right - 24) bar.scrollLeft += 12;
    place(ev.clientX);
  }

  function stop() {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    document.body.classList.remove("tab-dragging");
  }

  function onUp() {
    stop();
    if (!dragging || !el.isConnected) return;
    const order = [...bar.querySelectorAll(".tab")].map((node) => node.dataset.id);
    tabs.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    // O "click" vem logo depois do "pointerup", na mesma tarefa: ignora só esse.
    suppressTabClick = true;
    setTimeout(() => { suppressTabClick = false; });
    if (tab.id !== activeTabId) activateTab(tab.id); // como no navegador: a aba arrastada fica ativa
    else renderTabBar();
    persistTabs();
  }

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
}

// Última aba de código ativa: é ela que roda quando o aluno executa a partir de uma aba de dados.
let lastCodeTabId = null;

function codeTabToRun() {
  const active = getActiveTab();
  if (!isDataTab(active)) return active;
  const last = getTab(lastCodeTabId);
  return last && !isDataTab(last) ? last : tabs.find((tab) => !isDataTab(tab)) || null;
}

// Ajusta o editor ao tipo da aba ativa (código ou dados).
function applyTabKind() {
  const data = isDataTab(getActiveTab());
  if (!data) lastCodeTabId = activeTabId;
  // Em dados, fechar aspas e parênteses sozinho só atrapalha.
  editor.setOption("autoCloseBrackets", !data);
}

// Mostra no editor o documento da aba ativa.
function showActiveDoc() {
  editor.swapDoc(getActiveTab().doc);
  // Reposiciona o cursor no mesmo lugar só para o destaque da linha atual ser refeito.
  editor.setCursor(editor.getCursor());
  applyTabKind();
  updateStatusInfo();
  editor.refresh();
}

function activateTab(id) {
  if (id === activeTabId || !getTab(id)) return;
  activeTabId = id;
  showActiveDoc();
  renderTabBar();
  editor.focus();
  persistTabs();
}

// Assíncrona: abrir um arquivo de dados com nome já existente pode perguntar se substitui.
async function newTab(name, content) {
  // Um arquivo de dados é identificado pelo nome: abrir o mesmo nome de novo atualiza a aba.
  const existing = name && isDataName(name) ? tabs.find((tab) => tab.name === name) : null;
  if (existing) {
    const current = existing.doc.getValue();
    const replace = current === (content || "") || !current.trim() || await ask({
      title: `Substituir "${name}"?`,
      text: `Já existe uma aba de dados "${name}", com outro conteúdo. O conteúdo atual dela será trocado.`,
      okLabel: "Substituir",
      danger: true,
    });
    if (replace) existing.doc.setValue(content || "");
    activateTab(existing.id);
    persistTabs();
    return existing;
  }
  const tab = makeTab(name, content);
  tabs.push(tab);
  activateTab(tab.id);
  return tab;
}

async function newDataTab() {
  const typed = await ask({
    title: "Nova aba de dados",
    text: 'O nome da aba é o nome do arquivo que o código lê, como em open("custos.csv"). ' +
      "Use .csv, .tsv, .txt, .json ou .dat; sem extensão, vira .csv.",
    value: "dados.csv",
    okLabel: "Criar",
  });
  if (!typed) return;
  let name = sanitizeFileName(typed);
  if (!isDataName(name)) name += ".csv";
  const existing = tabs.find((tab) => tab.name === name);
  if (existing) activateTab(existing.id);
  else newTab(name, "");
}

async function closeTab(id) {
  const tab = getTab(id);
  if (!tab) return;
  // O conteúdo só existe no navegador: fechar sem querer perderia o trabalho.
  if (tab.doc.getValue().trim()) {
    const close = await ask({
      title: `Fechar "${tab.name}"?`,
      text: "O conteúdo só existe neste navegador: o que não foi salvo em arquivo será perdido.",
      okLabel: "Fechar aba",
      danger: true,
    });
    if (!close) return;
  }
  const index = tabs.indexOf(tab); // procurada de novo: as abas podem ter mudado durante a pergunta
  if (index === -1) return;
  tabs.splice(index, 1);
  if (!tabs.length) tabs.push(makeTab());

  if (id === activeTabId) {
    activeTabId = tabs[Math.min(index, tabs.length - 1)].id;
    showActiveDoc();
  }
  renderTabBar();
  persistTabs();
}

// Renomear: o rótulo da aba vira um campo de texto (duplo clique), como no VS Code.
// Enter ou clicar fora confirma; Esc cancela.
function renameTab(id) {
  const tab = getTab(id);
  const nameSpan = document.querySelector(`#tab-bar .tab[data-id="${id}"] .tab-name`);
  if (!tab || !nameSpan) return;

  const input = document.createElement("input");
  input.className = "tab-rename";
  input.value = tab.name;
  input.spellcheck = false;
  input.setAttribute("aria-label", "Novo nome da aba");
  const fit = () => { input.size = Math.max(6, input.value.length + 1); };
  fit();
  nameSpan.replaceWith(input);
  input.focus();
  selectBaseName(input);

  let finished = false;
  function finish(save) {
    if (finished) return; // renderTabBar() remove o campo, o que dispara outro "blur"
    finished = true;
    if (save) applyRename(tab, input.value);
    renderTabBar();
    if (tab.id === activeTabId) editor.focus();
  }
  input.addEventListener("input", fit);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); finish(true); }
    if (e.key === "Escape") { e.preventDefault(); finish(false); }
  });
  input.addEventListener("blur", () => finish(true));
  // Cliques no campo não devem ativar a aba nem abrir outra edição.
  input.addEventListener("click", (e) => e.stopPropagation());
  input.addEventListener("dblclick", (e) => e.stopPropagation());
}

function applyRename(tab, typed) {
  const newName = typed.trim().replace(/[\\/]/g, "_");
  if (!newName || newName === tab.name) return;
  if (isDataName(newName) && tabs.some((other) => other !== tab && other.name === newName)) {
    notify(`Já existe uma aba de dados chamada "${newName}". O nome não foi trocado.`, "error");
    return;
  }
  const kindChanged = isDataName(newName) !== isDataTab(tab);
  tab.name = newName;
  if (kindChanged) {
    // Código ↔ dados: recria o documento para trocar o realce de sintaxe.
    tab.doc = makeDoc(newName, tab.doc.getValue());
    if (tab.id === activeTabId) showActiveDoc();
  }
  updateStatusInfo();
  renderTabBar();
  persistTabs();
}

/* ════════════════════════════════════════════════════════════════════
   Editor (CodeMirror 5)
════════════════════════════════════════════════════════════════════ */
const editor = CodeMirror(document.getElementById("cm-wrapper"), {
  value: getActiveTab().doc,
  // O modo tem de ser o do próprio Doc: recebendo um Doc junto com outro "mode", o
  // CodeMirror troca o modo do Doc, e uma aba de dados ativa ao carregar a página
  // ganhava o realce do Python. (Sem esta opção vale o padrão, que também é "python".)
  mode: getActiveTab().doc.modeOption,
  theme: "dracula", // trocado logo abaixo por applyEditorTheme(), quando o tema da página é aplicado
  lineNumbers: true,
  lineWrapping: false,
  autofocus: true,
  indentUnit: 4,
  tabSize: 4,
  indentWithTabs: false,
  autoCloseBrackets: true,
  matchBrackets: true,
  styleActiveLine: true,
  foldGutter: true,
  gutters: ["CodeMirror-linenumbers", "CodeMirror-foldgutter"],
  hintOptions: { hint: pythonHint, completeSingle: false },
  // Tradução dos diálogos de busca e substituição.
  phrases: {
    "Search:": "Buscar:",
    "(Use /re/ syntax for regexp search)": "(use /re/ para expressão regular)",
    "Replace:": "Substituir:",
    "Replace all:": "Substituir tudo:",
    "With:": "Por:",
    "Replace with:": "Substituir por:",
    "Replace?": "Substituir?",
    "Yes": "Sim",
    "No": "Não",
    "All": "Todos",
    "Stop": "Parar",
  },
  extraKeys: {
    "Ctrl-Enter": () => runCode(),
    "Cmd-Enter": () => runCode(),
    "Ctrl-Space": "autocomplete",
    // A busca fica aberta: Enter vai para a próxima ocorrência, Esc fecha.
    "Ctrl-F": "findPersistent",
    "Cmd-F": "findPersistent",
    "Ctrl-H": "replace",
    "F3": "findNext",
    "Shift-F3": "findPrev",
    // Tab indenta com espaços, como em um editor de Python.
    Tab: (cm) => {
      if (cm.somethingSelected()) cm.indentSelection("add");
      // Em dados o Tab é um separador de colunas de verdade (como ao colar do Excel).
      else if (isDataTab(getActiveTab())) cm.replaceSelection("\t", "end");
      else cm.replaceSelection(" ".repeat(cm.getOption("indentUnit")), "end");
    },
    "Shift-Tab": (cm) => cm.indentSelection("subtract"),
  },
});
editor.setSize("100%", "100%");

// Re-measure CodeMirror after viewport changes (phone rotation, the toolbar
// wrapping to a second row, etc.)
let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => editor.refresh(), 150);
});

// Ctrl+/ comenta ou descomenta. Feito pelo caractere da tecla (e não em extraKeys)
// porque no teclado ABNT2 a tecla "/" tem um código que o CodeMirror não reconhece.
editor.on("keydown", (cm, e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key === "/") {
    e.preventDefault();
    cm.toggleComment();
  }
});

// Abre as sugestões sozinho ao digitar, fora de comentários e strings.
editor.on("inputRead", (cm, change) => {
  if (cm.state.completionActive || change.origin !== "+input") return;
  if (isDataTab(getActiveTab())) return;
  if (wordBeforeCursor(cm).length < 2) return;
  if (/comment|string/.test(cm.getTokenTypeAt(cm.getCursor()) ?? "")) return;
  cm.showHint();
});

// Aba da última execução e a linha do erro destacada nela. O traceback se refere
// a essa aba, mesmo que o aluno tenha trocado de aba depois de executar.
let runTabId = null;
let errorMark = null; // { doc, handle }

function clearErrorLine() {
  if (!errorMark) return;
  errorMark.doc.removeLineClass(errorMark.handle, "background", "cm-error-line");
  errorMark = null;
}

function markErrorLine(number) {
  clearErrorLine();
  const tab = getTab(runTabId);
  if (!tab || number < 1 || number > tab.doc.lineCount()) return;
  errorMark = { doc: tab.doc, handle: tab.doc.addLineClass(number - 1, "background", "cm-error-line") };
}

function goToLine(number) {
  if (!getTab(runTabId)) return; // a aba executada já foi fechada
  activateTab(runTabId);
  markErrorLine(number);
  const pos = CodeMirror.Pos(Math.min(Math.max(number, 1), editor.lineCount()) - 1, 0);
  // Abre o bloco, caso a linha esteja dentro de um trecho dobrado.
  editor.findMarksAt(pos).forEach((mark) => mark.__isFold && mark.clear());
  editor.setCursor(pos);
  editor.scrollIntoView(pos, 80);
  editor.focus();
}

editor.on("change", (cm) => {
  if (errorMark?.doc === cm.getDoc()) clearErrorLine();
});

// Barra de status: posição do cursor, indentação e tipo da aba ativa.
function updateStatusInfo() {
  const cur = editor.getCursor();
  const selected = editor.getSelection().length;
  document.getElementById("status-cursor").textContent =
    `Ln ${cur.line + 1}, Col ${cur.ch + 1}` + (selected ? ` (${selected} selecionados)` : "");

  const tab = getActiveTab();
  const data = isDataTab(tab);
  document.getElementById("status-indent").textContent =
    data ? "Tabulação" : `Espaços: ${editor.getOption("indentUnit")}`;
  document.getElementById("status-lang").textContent =
    data ? `Dados · ${tab.name.split(".").pop().toUpperCase()}` : "Python";
}
editor.on("cursorActivity", updateStatusInfo);
editor.on("change", persistTabs);
applyTabKind();
updateStatusInfo();
renderTabBar();

/* ════════════════════════════════════════════════════════════════════
   Resizable split panel
════════════════════════════════════════════════════════════════════ */
(function () {
  const handle = document.getElementById("resize-handle");
  const panelL = document.getElementById("panel-editor");
  const main = document.getElementById("main");
  let dragging = false, startX, startW;

  handle.addEventListener("mousedown", (e) => {
    dragging = true;
    startX = e.clientX;
    startW = panelL.offsetWidth;
    handle.classList.add("dragging");
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  });
  document.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const totalW = main.offsetWidth;
    const newW = Math.max(200, Math.min(totalW - 220, startW + dx));
    panelL.style.width = newW + "px";
  });
  document.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove("dragging");
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    editor.refresh();
  });
})();

/* ════════════════════════════════════════════════════════════════════
   Font size controls
════════════════════════════════════════════════════════════════════ */
// Índice do nível mais próximo de um valor salvo (que pode ser de uma versão antiga com outra escala).
function nearestLevelIndex(levels, value) {
  let best = 0;
  levels.forEach((v, i) => { if (Math.abs(v - value) < Math.abs(levels[best] - value)) best = i; });
  return best;
}

(function () {
  // Passos de 1px até 16 e depois maiores, para chegar a tamanhos de projeção sem muitos cliques.
  const LEVELS = [9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 44, 48, 56, 64];
  const DEFAULT = 14;
  let idx = nearestLevelIndex(LEVELS, parseInt(loadSetting(KEY_FONT_SIZE), 10) || DEFAULT);

  function applyIndex(i) {
    idx = Math.min(LEVELS.length - 1, Math.max(0, i));
    const size = LEVELS[idx];
    editor.getWrapperElement().style.fontSize = size + "px";
    editor.refresh();
    document.getElementById("font-size-display").textContent = size + "px";
    document.getElementById("font-dec").disabled = idx === 0;
    document.getElementById("font-inc").disabled = idx === LEVELS.length - 1;
    saveSetting(KEY_FONT_SIZE, size);
  }

  document.getElementById("font-dec").addEventListener("click", () => applyIndex(idx - 1));
  document.getElementById("font-inc").addEventListener("click", () => applyIndex(idx + 1));

  // Ctrl+- / Ctrl+=  (reset with Ctrl+0)
  document.addEventListener("keydown", (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    if (e.key === "-" || e.key === "_") { e.preventDefault(); applyIndex(idx - 1); }
    if (e.key === "+" || e.key === "=" || e.key === "NumpadAdd") { e.preventDefault(); applyIndex(idx + 1); }
    if (e.key === "0") { e.preventDefault(); applyIndex(LEVELS.indexOf(DEFAULT)); }
  });

  applyIndex(idx);
})();

/* ════════════════════════════════════════════════════════════════════
   Preferências do editor (caixa aberta pelo botão da toolbar)
════════════════════════════════════════════════════════════════════ */
(function () {
  const button = document.getElementById("btn-settings");
  const menu = document.getElementById("settings-menu");

  function setOpen(open) {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", open);
  }

  button.addEventListener("click", () => setOpen(menu.hidden));
  document.addEventListener("mousedown", (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !button.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
})();

/* ════════════════════════════════════════════════════════════════════
   Editor color theme selector
════════════════════════════════════════════════════════════════════ */
// "auto" (o padrão) acompanha o tema da página: Dracula no escuro, Eclipse no claro.
// As demais opções fixam um tema, independente da página.
const AUTO_EDITOR_THEMES = { dark: "dracula", light: "eclipse" };
let editorThemeChoice = loadSetting(KEY_EDITOR_THEME) || "auto";

function applyEditorTheme() {
  const theme = editorThemeChoice === "auto"
    ? AUTO_EDITOR_THEMES[document.documentElement.dataset.theme] || "dracula"
    : editorThemeChoice;
  if (editor.getOption("theme") === theme) return;
  editor.setOption("theme", theme);
  editor.refresh();
}

(function () {
  const sel = document.getElementById("editor-theme-select");
  sel.value = editorThemeChoice;
  if (!sel.value) sel.value = editorThemeChoice = "auto"; // tema salvo que não existe mais
  sel.addEventListener("change", () => {
    editorThemeChoice = sel.value;
    saveSetting(KEY_EDITOR_THEME, sel.value);
    applyEditorTheme();
  });
})();

/* ════════════════════════════════════════════════════════════════════
   Output panel — text size controls (scales the whole output area)
════════════════════════════════════════════════════════════════════ */
(function () {
  // Passos de 10% até 160% e depois maiores (até 4x).
  const LEVELS = [60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 175, 200, 225, 250, 300, 350, 400];
  let idx = nearestLevelIndex(LEVELS, parseInt(loadSetting(KEY_OUTPUT_ZOOM), 10) || 100);
  const body = document.getElementById("results");

  function apply(i) {
    idx = Math.min(LEVELS.length - 1, Math.max(0, i));
    const pct = LEVELS[idx];
    body.style.zoom = pct / 100;
    document.getElementById("result-font-size-display").textContent = pct + "%";
    document.getElementById("result-font-dec").disabled = idx === 0;
    document.getElementById("result-font-inc").disabled = idx === LEVELS.length - 1;
    saveSetting(KEY_OUTPUT_ZOOM, pct);
  }

  document.getElementById("result-font-dec").addEventListener("click", () => apply(idx - 1));
  document.getElementById("result-font-inc").addEventListener("click", () => apply(idx + 1));

  apply(idx);
})();

/* ════════════════════════════════════════════════════════════════════
   Painel da direita: visões "Saída" e "Ajuda"
════════════════════════════════════════════════════════════════════ */
const panelTabs = [...document.querySelectorAll(".panel-tab")];

function showPanelView(name) {
  for (const tab of panelTabs) {
    const active = tab.dataset.view === name;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", active);
    document.getElementById("view-" + tab.dataset.view).hidden = !active;
  }
  clearButton.hidden = name !== "output"; // "Limpar" só faz sentido na saída
}

for (const tab of panelTabs) {
  tab.addEventListener("click", () => showPanelView(tab.dataset.view));
}

/* ════════════════════════════════════════════════════════════════════
   Theme toggle
════════════════════════════════════════════════════════════════════ */
(function () {
  const checkbox = document.getElementById("btn-theme");

  function applyTheme(name) {
    document.documentElement.dataset.theme = name;
    checkbox.checked = name === "dark";
    document.getElementById("theme-switch-label").title =
      name === "dark" ? "Mudar para o tema claro" : "Mudar para o tema escuro";
    saveSetting(KEY_THEME, name);
    applyEditorTheme(); // no modo "Automático", o editor acompanha a página
  }

  checkbox.addEventListener("change", () => applyTheme(checkbox.checked ? "dark" : "light"));

  // Restore saved preference, or honour OS preference as fallback
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(loadSetting(KEY_THEME) || (prefersDark ? "dark" : "light"));
})();

/* ════════════════════════════════════════════════════════════════════
   Saída
════════════════════════════════════════════════════════════════════ */

// Mesma classificação de linhas do log usada no WebHIGHS.
function logLineClass(line, isErr) {
  if (isErr) return "ll-err";
  if (!line || !line.trim()) return "ll-blank";
  const t = line.trim();

  // HiGHS version / copyright header
  if (t.startsWith("Running HiGHS") || t.startsWith("Copyright")) return "ll-header";

  // Legenda da tabela do B&B ("U => Unbounded; ..."): não é uma linha de status.
  if (t.includes("=>")) return "ll-normal";

  // Status / conclusion lines
  if (/\bOptimal\b/i.test(t)) return "ll-optimal";
  if (/\bInfeasible\b/i.test(t)) return "ll-infeas";
  if (/\bUnbounded\b/i.test(t)) return "ll-infeas";

  // Warnings
  if (/warning|warn/i.test(t)) return "ll-warning";

  // Section headings (e.g. "Solving MIP model with:", "Solving report")
  if (/^(Solving|Presolv|Running|Model|Problem|Solution|Using|Reading|Writing)/i.test(t)) return "ll-section";

  // MIP B&B table header (contains "Nodes" and "B&B Tree" or "Objective")
  if (/Nodes/.test(t) && /B&B|Objective|Leaves/.test(t)) return "ll-mip-hdr";
  if (/Proc\.|InQueue|BestBound|BestSol/.test(t)) return "ll-mip-hdr";

  // MIP progress rows; the best-update ones are prefixed with a letter
  if (/^\s*[BCHF]\s+\d/.test(line)) return "ll-mip-best";
  if (/^\s+\d+\s+\d+.*\d+\.\d+s\s*$/.test(line)) return "ll-mip-row";

  // Separator lines (-------)
  if (/^[-=\s]+$/.test(t)) return "ll-sep";

  return "ll-normal";
}

// Linha do traceback que aponta para o código do aluno.
const EXEC_LINE = /File "<exec>", line (\d+)/;

function lastErrorLine(text) {
  const matches = [...text.matchAll(new RegExp(EXEC_LINE, "g"))];
  return matches.length ? Number(matches.at(-1)[1]) : null;
}

// kind: undefined (stdout), "stderr" ou "info" (mensagens do próprio app).
// onClick (opcional) torna as linhas clicáveis.
function print(text, kind, onClick) {
  placeholder.hidden = true;
  output.hidden = false;
  for (const line of text.split("\n")) {
    const div = document.createElement("div");
    div.className = kind === "info" ? "ll-info" : logLineClass(line, kind === "stderr");
    div.textContent = line;
    const match = kind === "stderr" && line.match(EXEC_LINE);
    if (match) {
      div.classList.add("ll-link");
      div.title = `Ir para a linha ${match[1]}`;
      div.addEventListener("click", () => goToLine(Number(match[1])));
    } else if (onClick) {
      div.classList.add("ll-link");
      div.addEventListener("click", onClick);
    }
    output.append(div);
  }
  output.scrollTop = output.scrollHeight;
}

function clearOutput() {
  output.textContent = "";
}

// Arquivos de dados que o código gravou (mensagem "files" do worker): cada um vira uma
// aba de dados ou atualiza a aba de mesmo nome. A aba ativa não muda; a linha impressa
// na saída leva à aba do arquivo.
function receiveOutputFiles(files) {
  for (const file of files) {
    if (file.tooLarge) {
      print(`Arquivo gravado: ${file.name} (grande demais para abrir em uma aba)`, "info");
      continue;
    }
    let tab = tabs.find((other) => other.name === file.name);
    let note = "aba atualizada";
    if (!tab) {
      tab = makeTab(file.name, file.content);
      tabs.push(tab);
      note = "aba criada";
    } else if (tab.doc.getValue() === file.content) {
      note = "conteúdo igual ao da aba";
    } else {
      tab.doc.setValue(file.content);
    }
    const id = tab.id;
    print(`Arquivo gravado: ${file.name} (${note}; clique para abrir)`, "info", () => activateTab(id));
  }
  renderTabBar();
  persistTabs();
}

function setStatus(text, kind) {
  statusMsg.textContent = text;
  statusDot.className = "dot" + (kind ? " " + kind : "");
}

/* ════════════════════════════════════════════════════════════════════
   Worker (Pyodide)
════════════════════════════════════════════════════════════════════ */
let worker;
let ready = false;
let running = false;
let startTime = 0;

// Executar e Parar ocupam o mesmo lugar: durante a execução, o primeiro dá lugar ao segundo.
function updateButtons() {
  runButton.disabled = !ready;
  runButton.title = ready ? "Executar (F5 ou Ctrl+Enter)" : "Aguarde: o Python ainda está carregando";
  runButton.hidden = running;
  stopButton.hidden = !running;
}

// failed: a execução terminou com exceção; errorLine é a linha dela, quando conhecida.
function finishRun(failed, errorLine) {
  running = false;
  const seconds = ((performance.now() - startTime) / 1000).toFixed(2).replace(".", ",");
  const tab = getTab(runTabId);
  if (failed) {
    const where = (errorLine ? ` na linha ${errorLine}` : "") + (tab ? ` de "${tab.name}"` : "");
    setStatus(`Erro${where} · ${seconds} s`, "error");
  } else {
    setStatus(`Pronto · ${tab ? `"${tab.name}" ` : ""}executado em ${seconds} s`);
  }
  updateButtons();
}

function startWorker() {
  ready = false;
  running = false;
  setStatus("Carregando Python…", "loading");
  updateButtons();

  worker = new Worker("worker.js?v=18", { type: "module" });
  worker.onmessage = ({ data }) => {
    switch (data.type) {
      case "ready":
        ready = true;
        document.getElementById("status-engine-badge").textContent =
          `Pyodide ${data.version} · WebAssembly`;
        setStatus("Python pronto");
        updateButtons();
        break;
      case "loading":
        setStatus("Baixando pacotes Python…", "loading");
        break;
      case "running":
        setStatus("Executando…", "loading");
        break;
      case "stdout":
        print(data.text);
        break;
      case "stderr":
        print(data.text, "stderr");
        break;
      case "files":
        receiveOutputFiles(data.files);
        break;
      case "error": {
        print(data.text, "stderr");
        const line = lastErrorLine(data.text);
        if (line) markErrorLine(line);
        finishRun(true, line);
        break;
      }
      case "done":
        finishRun();
        break;
      case "crash":
        print(data.text, "stderr");
        print("O interpretador Python travou. Recarregando…", "info");
        worker.terminate();
        startWorker();
        break;
      case "fatal":
        print("Não foi possível carregar o Python:\n" + data.text, "stderr");
        setStatus("Erro ao carregar o Python", "error");
        break;
    }
  };
  worker.onerror = (event) => {
    print("Erro no worker: " + event.message, "stderr");
    setStatus("Erro ao carregar o Python", "error");
  };
}

function sendRun(code) {
  running = true;
  startTime = performance.now();
  setStatus("Executando…", "loading");
  updateButtons();
  // As abas de dados vão junto: o worker as grava como arquivos antes de executar.
  const files = tabs.filter(isDataTab).map((tab) => ({ name: tab.name, content: tab.doc.getValue() }));
  worker.postMessage({ type: "run", code, files });
}

function runCode() {
  if (!ready || running) return;
  showPanelView("output");
  clearOutput();
  clearErrorLine();
  const tab = codeTabToRun();
  if (!tab) {
    print("Não há aba de código para executar. Crie uma com o botão + da barra de abas.", "info");
    return;
  }
  runTabId = tab.id;
  sendRun(tab.doc.getValue());
}

// Não há como interromper o Python no meio de um cálculo sem SharedArrayBuffer,
// então o worker é encerrado e outro é criado no lugar.
function stopCode() {
  if (!running) return;
  worker.terminate();
  print("Execução interrompida. Recarregando o Python…", "info");
  startWorker();
}

/* ════════════════════════════════════════════════════════════════════
   Toolbar
════════════════════════════════════════════════════════════════════ */
// Uma aba de cada vez: cada arquivo de dados já existente pode perguntar se substitui.
async function openExample(example) {
  for (const file of example.files ?? []) await newTab(file.name, file.content);
  await newTab(example.name, example.code);
}

// Galeria de exemplos: um cartão por item de EXAMPLES, com o resumo da página
// "ex-<id>" da ajuda, a etiqueta PL/PLI e a indicação de abas de dados.
(function () {
  const dialog = document.getElementById("examples-dialog");
  const grid = document.getElementById("example-grid");

  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  for (const example of EXAMPLES) {
    const page = DOC_PAGES.find((item) => item.id === `ex-${example.id}`);
    const card = element("article", "example-card");

    const tags = element("div", "example-tags");
    if (example.kind) tags.append(element("span", "tag " + example.kind.toLowerCase(), example.kind));
    if (example.files?.length) {
      const count = example.files.length;
      tags.append(element("span", "tag data", count === 1 ? "1 aba de dados" : `${count} abas de dados`));
    }

    // O "(PL)" do nome vira etiqueta; o nome completo continua sendo o nome da aba.
    const title = element("h3", "", example.name.replace(/\s*\([^)]*\)\s*$/, ""));
    const summary = element("p", "", page?.summary || "");

    const actions = element("div", "example-actions");
    const openButton = element("button", "btn primary small", "Abrir no editor");
    openButton.addEventListener("click", () => {
      dialog.close();
      openExample(example);
    });
    actions.append(openButton);
    if (page) {
      const explainButton = element("button", "btn small", "Ver explicação");
      explainButton.addEventListener("click", () => {
        dialog.close();
        showPanelView("help");
        openHelpPage(page.id);
      });
      actions.append(explainButton);
    }

    card.append(tags, title, summary, actions);
    grid.append(card);
  }

  document.getElementById("btn-examples").addEventListener("click", () => {
    dialog.showModal();
    grid.querySelector("button")?.focus();
  });
  document.getElementById("examples-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close(); // clique fora da caixa
  });
})();

// Ajuda: os blocos de código e os links de exemplo das páginas abrem abas no editor.
initHelp({
  openInEditor: (name, code) => newTab(name, code),
  openDataFile: (name, content) => newTab(name, content),
  openExample: (id) => {
    const example = EXAMPLES.find((item) => item.id === id);
    if (example) openExample(example);
  },
});

// F1: ajuda da palavra selecionada ou sob o cursor (ex.: addVariable).
function helpForCursor() {
  let word = editor.getSelection().trim();
  if (!word) {
    const range = editor.findWordAt(editor.getCursor());
    word = editor.getRange(range.anchor, range.head).trim();
  }
  showPanelView("help");
  openHelp(/^[\p{L}_][\p{L}\p{N}_]*$/u.test(word) ? word : "");
}

// Abrir / salvar arquivos (cada arquivo aberto vira uma aba; .py é código, o resto é dado)
const fileInput = document.getElementById("file-input");

document.getElementById("btn-open").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", async () => {
  const files = [...fileInput.files];
  fileInput.value = "";
  for (const file of files) {
    await newTab(file.name.replace(/\.py$/i, ""), await file.text());
  }
});

function saveActiveTab() {
  const tab = getActiveTab();
  const data = isDataTab(tab);
  const url = URL.createObjectURL(new Blob([editor.getValue()], { type: data ? "text/plain" : "text/x-python" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = sanitizeFileName(tab.name) + (data ? "" : ".py");
  link.click();
  URL.revokeObjectURL(url);
}
document.getElementById("btn-save").addEventListener("click", saveActiveTab);

// Atalhos de IDE, válidos com o foco em qualquer lugar da página. Ctrl+N não entra:
// o navegador o reserva para abrir uma janela, então a aba nova fica em Alt+N.
document.addEventListener("keydown", (e) => {
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();
  // Com um diálogo aberto, os atalhos não agem sobre o editor que está por trás dele
  // (só o F5 continua bloqueado, para não recarregar a página no meio da pergunta).
  if (document.querySelector("dialog[open]")) {
    if (key === "f5" && !mod) e.preventDefault();
    return;
  }
  if (key === "f5" && !mod && !e.altKey) {
    // Ctrl+F5 e Ctrl+R continuam recarregando a página.
    e.preventDefault();
    if (e.shiftKey) stopCode();
    else runCode();
  } else if (key === "f1" && !mod && !e.altKey && !e.shiftKey) {
    e.preventDefault();
    helpForCursor();
  } else if (mod && !e.altKey && !e.shiftKey && key === "s") {
    e.preventDefault();
    saveActiveTab();
  } else if (e.altKey && !mod && !e.shiftKey && key === "n") {
    e.preventDefault();
    newTab();
  }
});

runButton.addEventListener("click", runCode);
stopButton.addEventListener("click", stopCode);
clearButton.addEventListener("click", () => {
  clearOutput();
  output.hidden = true;
  placeholder.hidden = false;
});

startWorker();
