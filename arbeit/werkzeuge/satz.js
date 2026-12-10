// node satz.js <Projektordner> "Satz 1" ["Satz 2" ...] -> Rohuebersetzung + "Bitte pruefen" + BG7 je Satz
const path = require('path');
const DIR = path.resolve(process.argv[2]);
require(path.join(DIR, 'test', 'harness'))(path.join(DIR, 'app')).then((ctx) => {
  process.argv.slice(3).forEach((la) => {
    let d; try { d = ctx.LatDebug.analyzeText(la).map((s) => ctx.LatTranslate.translate(s)).join(' '); } catch (e) { d = 'FEHLER ' + e.message; }
    const f = ctx.LatDebug.full(la); const u = f.flatMap((x) => x.unsure), b = f.map((x) => x.b7).filter(Boolean);
    console.log(`${la}\n   APP: ${d}` + (u.length ? `\n   PRÜFEN: ${u.map((x) => x.w + ' ' + x.q).join(' · ')}` : '') + (b.length ? `\n   BG7: ${b.join(' / ')}` : ''));
  });
});
