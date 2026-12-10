// node test/run.js [saetze|kontrolle|blind2] -> je Testsatz: Rohuebersetzung (APP), "Bitte pruefen" (PRÜFEN), BG-7-Treffer, Musterloesung (SOLL)
const path = require('path');
require('./harness')(path.join(__dirname, '..', 'app')).then((ctx) => {
  const S = require('./' + (process.argv[2] || 'saetze'));
  S.forEach(([la, de], n) => {
    const f = ctx.LatDebug.full(la)[0];
    console.log(`${String(n + 1).padStart(2)} ${la}\n   APP: ${f.draft}` + (f.unsure.length ? `\n   PRÜFEN: ${f.unsure.map((u) => u.w + ' ' + u.q).join(' · ')}` : '') + (f.b7 ? `\n   BG7: ${f.b7}` : '') + `\n   SOLL: ${de}`);
  });
});
