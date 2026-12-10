// node test/messen.js [ausgabe.txt] -> Wortueberschneidung Rohuebersetzung vs. Buchuebersetzung (alle BG-7-Saetze); optional je Satz in eine Datei
// Dieselbe Zahl liefert test/pruefen.js; dieses Skript ist nur die schnelle Einzelmessung.
const path = require('path'), fs = require('fs');
const which = 'app';
require('./harness')(path.join(__dirname, '..', 'app')).then((ctx) => {
  const STOP = new Set('der die das des dem den ein eine einer eines einem einen und oder aber er sie es sich ihn ihm ihr ihnen sein seine seinen seiner seinem wurde wurden war waren ist sind hat hatte hatten haben habe zu in im ins an am auf aus von vom mit bei nach für als wie dass daß nicht so auch noch nur'.split(' '));
  const toks = (s) => s.toLowerCase().replace(/[^a-zäöüß ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.slice(0, 5));
  let sum = 0, n = 0, fail = 0; const lines = [];
  ctx.B7.forEach((r) => {
    let dr = '';
    try { dr = ctx.LatDebug.draft(r[2]).join(' '); } catch (e) { fail++; dr = 'FEHLER ' + e.message; }
    const a = toks(dr), b = toks(r[3]);
    const sb = new Set(b), sa = new Set(a);
    const p = a.length ? a.filter((w) => sb.has(w)).length / a.length : 0, q = b.length ? b.filter((w) => sa.has(w)).length / b.length : 0;
    const f = p + q ? 2 * p * q / (p + q) : 0;
    sum += f; n++;
    lines.push(`${r[0]},${r[1]} ${f.toFixed(2)} | ${dr}`);
  });
  if (process.argv[2]) fs.writeFileSync(process.argv[2], lines.join('\n'));
  console.log(`${which}: Satzzahl ${n}, mittlere Überschneidung ${(sum / n * 100).toFixed(1)} %, Fehler ${fail}`);
});
