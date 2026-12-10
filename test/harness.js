// Laedt engine.js, translate.js und app.js aus dem App-Ordner in einer Node-VM mit minimaler DOM-Attrappe.
// Ergebnis: der VM-Kontext mit ctx.LatDebug, ctx.LatTranslate, ctx.LatEngine und ctx.B7 (alle Buchsaetze).
// Benutzung: require('./harness')(pfadZumAppOrdner).then((ctx) => { ... })
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function load(dir) {
  // app.js liest das Woerterbuch hier aus einem <script id="lat-data">, wie in der Einzeldatei-Version der App
  const dataText = fs.readFileSync(path.join(dir, 'data.json'), 'utf8');
  const el = () => ({ textContent: '', innerHTML: '', value: '', hidden: false, checked: false, title: '', dataset: {},
    classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, setAttribute() {}, focus() {}, scrollIntoView() {},
    querySelector() { return el(); }, appendChild() {}, remove() {} });
  const els = {};
  const document = { querySelector: (s) => els[s] || (els[s] = el()), querySelectorAll: () => [],
    getElementById: (id) => (id === 'lat-data' ? { textContent: dataText } : null), addEventListener() {}, createElement: el, body: el() };
  const ctx = { document, navigator: {}, localStorage: { getItem: () => null, setItem() {} }, setTimeout, clearTimeout, console, TextDecoder, addEventListener() {} };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of ['engine.js', 'translate.js', 'app.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
  ctx.B7 = JSON.parse(dataText).B7;
  // fertig, sobald app.js "Offline ✓" in die Statuszeile schreibt
  return new Promise((res, rej) => {
    const t0 = Date.now();
    const t = setInterval(() => {
      if (ctx.LatDebug && els['#status'] && /Offline/.test(els['#status'].textContent)) { clearInterval(t); res(ctx); }
      else if (Date.now() - t0 > 120000) { clearInterval(t); rej(new Error('App nicht geladen, Status: ' + (els['#status'] || {}).textContent)); }
    }, 20);
  });
};
