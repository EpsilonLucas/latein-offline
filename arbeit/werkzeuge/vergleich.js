// node vergleich.js <Projektordner> [--nur-bg7|--nur-tests]
// Zeigt ALLE geaenderten Ausgaben gegenueber <Projektordner>/test/referenz (pruefen.js zeigt nur eine Auswahl).
const fs = require('fs'), path = require('path');
const DIR = path.resolve(process.argv[2]), APP = path.join(DIR, 'app'), REF = path.join(DIR, 'test', 'referenz');
const only = process.argv[3] || '';
const STOP = new Set('der die das des dem den ein eine einer eines einem einen und oder aber er sie es sich ihn ihm ihr ihnen sein seine seinen seiner seinem wurde wurden war waren ist sind hat hatte hatten haben habe zu in im ins an am auf aus von vom mit bei nach für als wie dass daß nicht so auch noch nur'.split(' '));
const toks = (s) => s.toLowerCase().replace(/[^a-zäöüß ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.slice(0, 5));
function f1(d, b) { const a = toks(d), c = toks(b), sa = new Set(a), sb = new Set(c); const p = a.length ? a.filter((w) => sb.has(w)).length / a.length : 0, q = c.length ? c.filter((w) => sa.has(w)).length / c.length : 0; return p + q ? 2 * p * q / (p + q) : 0; }
require(path.join(DIR, 'test', 'harness'))(APP).then((ctx) => {
  const drafts = (t) => { try { return ctx.LatDebug.analyzeText(t).map((s) => ctx.LatTranslate.translate(s)).join(' '); } catch (e) { return 'FEHLER ' + e.message; } };
  if (only !== '--nur-bg7') for (const set of ['saetze', 'kontrolle', 'blind2', 'blind3']) {
    const file = path.join(REF, set + '.txt'); if (!fs.existsSync(file)) continue;
    const old = fs.readFileSync(file, 'utf8').trimEnd().split('\n');
    require(path.join(DIR, 'test', set)).forEach(([la, de], n) => {
      let line = drafts(la);
      const f = ctx.LatDebug.full(la); const u = f.flatMap((x) => x.unsure), b = f.map((x) => x.b7).filter(Boolean);
      if (u.length) line += ' | PRÜFEN: ' + u.map((x) => x.w + ' ' + x.q).join(' · ');
      if (b.length) line += ' | BG7: ' + b.join(' / ');
      line = `${n + 1} ${line}`;
      if (line !== old[n]) console.log(`[${set} ${n + 1}] ${la}\n  ALT:  ${(old[n] || '').replace(/^\d+ /, '')}\n  NEU:  ${line.replace(/^\d+ /, '')}\n  SOLL: ${de}`);
    });
  }
  if (only === '--nur-tests') return;
  const old = fs.readFileSync(path.join(REF, 'bg7.txt'), 'utf8').trimEnd().split('\n');
  let sum = 0, n = 0, worse = 0;
  ctx.B7.forEach((r, i) => {
    const d = drafts(r[2]); const f = f1(d, r[3]); sum += f;
    const l = `${r[0]},${r[1]} ${f.toFixed(2)} | ${d}`;
    if (l === old[i]) return;
    n++; const fo = parseFloat(old[i].split(' ')[1]); if (f < fo) worse++;
    console.log(`[BG7 ${r[0]},${r[1]}] ${fo.toFixed(2)} -> ${f.toFixed(2)}${f < fo ? '  (kleiner)' : ''}\n  LAT:  ${r[2]}\n  ALT:  ${old[i].split(' | ')[1]}\n  NEU:  ${d}\n  BUCH: ${r[3]}`);
  });
  console.log(`\nBG 7: ${n} geändert, ${worse} mit kleinerer Überschneidung. Mittel jetzt ${(sum / ctx.B7.length * 100).toFixed(2)} %`);
});
