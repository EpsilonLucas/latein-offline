// node test/unsicher.js -> wie viele "Bitte prüfen"-Hinweise die Unsicherheitsanzeige über BG 7 zeigt
const path = require('path');
require('./harness')(path.join(__dirname, '..', 'app')).then((ctx) => {
  let n = 0, tot = 0, zero = 0; const hist = {}; const why = {};
  ctx.B7.forEach((r) => {
    const f = ctx.LatDebug.full(r[2]);
    const u = f.reduce((a, x) => a.concat(x.unsure || []), []);
    n++; tot += u.length; if (!u.length) zero++;
    hist[Math.min(u.length, 6)] = (hist[Math.min(u.length, 6)] || 0) + 1;
    u.forEach((x) => { const k = String(x.q).replace(/[^A-Za-zÄÖÜäöü .?]/g, '').slice(0, 30); why[k] = (why[k] || 0) + 1; });
  });
  console.log('Sätze', n, 'Hinweise gesamt', tot, 'Schnitt', (tot / n).toFixed(2), 'ohne Hinweis', zero);
  console.log('Verteilung', JSON.stringify(hist));
  console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 15).map((x) => x[1] + ' ' + x[0]).join('\n'));
});
