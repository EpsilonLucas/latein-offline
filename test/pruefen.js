// Gesamtpruefung nach JEDER Aenderung an app/*.js:
//   node test/pruefen.js             -> pruefen und mit test/referenz/*.txt vergleichen
//   node test/pruefen.js --referenz  -> aktuellen Stand als neue Referenz speichern
//                                       (nur nachdem alle Abweichungen gelesen und als Verbesserung bewertet wurden)
// Prueft: Syntax, Laufzeitfehler, Testsatz-Sammlungen, Wortueberschneidung mit der Buchuebersetzung (alle 503 BG-7-Saetze),
// Wiedererkennung der Buchsaetze. Zeigt jede geaenderte Ausgabe alt -> neu.
const fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '..', 'app'), REF = path.join(__dirname, 'referenz');
const SAVE = process.argv.includes('--referenz');

for (const f of ['engine.js', 'translate.js', 'app.js', 'sw.js']) new vm.Script(fs.readFileSync(path.join(APP, f), 'utf8'), { filename: f });
const cache = (fs.readFileSync(path.join(APP, 'sw.js'), 'utf8').match(/latein-offline-v(\d+)/) || [])[1];
console.log('Syntax ok · Cache-Version in sw.js: v' + cache);

const STOP = new Set('der die das des dem den ein eine einer eines einem einen und oder aber er sie es sich ihn ihm ihr ihnen sein seine seinen seiner seinem wurde wurden war waren ist sind hat hatte hatten haben habe zu in im ins an am auf aus von vom mit bei nach für als wie dass daß nicht so auch noch nur'.split(' '));
const toks = (s) => s.toLowerCase().replace(/[^a-zäöüß ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.slice(0, 5));
function f1(draft, book) {   // Ueberschneidung der Inhaltswoerter (erste 5 Buchstaben), 0..1
  const a = toks(draft), b = toks(book), sa = new Set(a), sb = new Set(b);
  const p = a.length ? a.filter((w) => sb.has(w)).length / a.length : 0, q = b.length ? b.filter((w) => sa.has(w)).length / b.length : 0;
  return p + q ? 2 * p * q / (p + q) : 0;
}

require('./harness')(APP).then((ctx) => {
  let errors = 0;
  // Rohuebersetzung direkt ueber LatTranslate, damit Ausnahmen sichtbar werden (app.js faengt sie sonst still ab)
  const drafts = (t) => {
    try { return ctx.LatDebug.analyzeText(t).map((s) => ctx.LatTranslate.translate(s)).join(' '); } catch (e) { errors++; return 'FEHLER ' + e.message; }
  };
  const out = {};
  for (const set of ['saetze', 'kontrolle', 'blind2', 'blind3', 'blind4']) {
    out[set] = require('./' + set).map(([la], n) => {
      let line = drafts(la);
      try {
        const f = ctx.LatDebug.full(la);
        const u = f.flatMap((x) => x.unsure), b = f.map((x) => x.b7).filter(Boolean);
        if (u.length) line += ' | PRÜFEN: ' + u.map((x) => x.w + ' ' + x.q).join(' · ');
        if (b.length) line += ' | BG7: ' + b.join(' / ');
      } catch (e) { errors++; line += ' | FEHLER ' + e.message; }
      return `${n + 1} ${line}`;
    });
  }
  let sum = 0;
  out.bg7 = ctx.B7.map((r) => { const d = drafts(r[2]); const f = f1(d, r[3]); sum += f; return `${r[0]},${r[1]} ${f.toFixed(2)} | ${d}`; });
  const avg = (sum / ctx.B7.length * 100).toFixed(1);
  let ok = 0; const bad = [];
  ctx.B7.forEach((r) => { const f = ctx.LatDebug.full(r[2]); if (f[0].b7 && /ganz/.test(f[0].b7)) ok++; else bad.push(r[0] + ',' + r[1]); });
  out.kennzahlen = [`Wortüberschneidung BG 7: ${avg} %`, `Buchsätze ganz erkannt: ${ok} von ${ctx.B7.length}` + (bad.length ? ' (fehlen: ' + bad.join(' ') + ')' : ''), `Laufzeitfehler: ${errors}`];

  if (SAVE) {
    fs.mkdirSync(REF, { recursive: true });
    for (const k of Object.keys(out)) fs.writeFileSync(path.join(REF, k + '.txt'), out[k].join('\n') + '\n');
    console.log(out.kennzahlen.join('\n') + '\nReferenz gespeichert in test/referenz/.');
    return;
  }
  let changed = 0;
  for (const k of ['saetze', 'kontrolle', 'blind2', 'blind3', 'blind4']) {
    const file = path.join(REF, k + '.txt');
    if (!fs.existsSync(file)) { console.log(`(keine Referenz für ${k})`); continue; }
    const old = fs.readFileSync(file, 'utf8').trimEnd().split('\n');
    out[k].forEach((l, i) => { if (l !== old[i]) { changed++; console.log(`\n[${k} ${i + 1}]\n  ALT: ${(old[i] || '').replace(/^\d+ /, '')}\n  NEU: ${l.replace(/^\d+ /, '')}`); } });
  }
  const bfile = path.join(REF, 'bg7.txt');
  if (fs.existsSync(bfile)) {
    const old = fs.readFileSync(bfile, 'utf8').trimEnd().split('\n');
    const worse = [], better = [];
    out.bg7.forEach((l, i) => {
      if (l === old[i]) return;
      const fo = parseFloat(old[i].split(' ')[1]), fn = parseFloat(l.split(' ')[1]);
      (fn < fo ? worse : better).push({ i, fo, fn });
    });
    const oldAvg = (fs.readFileSync(path.join(REF, 'kennzahlen.txt'), 'utf8').match(/BG 7: ([\d.]+)/) || [])[1];
    console.log(`\nBG 7: ${better.length + worse.length} Sätze geändert, davon ${worse.length} mit kleinerer Überschneidung. Mittel ${oldAvg} % -> ${avg} %`);
    worse.slice(0, 25).forEach(({ i, fo, fn }) => console.log(`  [${ctx.B7[i][0]},${ctx.B7[i][1]}] ${fo.toFixed(2)} -> ${fn.toFixed(2)}\n    ALT: ${old[i].split(' | ')[1]}\n    NEU: ${out.bg7[i].split(' | ')[1]}\n    BUCH: ${ctx.B7[i][3]}`));
    if (worse.length > 25) console.log(`  … ${worse.length - 25} weitere schlechtere`);
    better.slice(0, 10).forEach(({ i, fo, fn }) => console.log(`  besser [${ctx.B7[i][0]},${ctx.B7[i][1]}] ${fo.toFixed(2)} -> ${fn.toFixed(2)}: ${out.bg7[i].split(' | ')[1]}`));
    if (better.length > 10) console.log(`  … ${better.length - 10} weitere bessere`);
  }
  console.log('\n' + out.kennzahlen.join('\n') + `\nTestsätze geändert: ${changed}`);
});
