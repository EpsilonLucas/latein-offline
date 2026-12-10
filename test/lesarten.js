// node test/lesarten.js "Satz" -> alle Lesarten je Wort mit Punktzahl (kleiner = besser), gewaehlte mit *
const path = require('path');
require('./harness')(path.join(__dirname, '..', 'app')).then((ctx) => {
  ctx.LatDebug.analyzeText(process.argv[2]).forEach((s) => s.toks.filter((t) => t.w).forEach((t) => {
    console.log(t.w, t.gov ? '(gov ' + t.gov.i + ')' : '', t.aa !== undefined ? '(aa ' + t.aa + ')' : '');
    t.R.map((r, k) => ({ r, k, a: t.adj[k] })).sort((a, b) => a.a - b.a).slice(0, 6).forEach(({ r, k, a }) =>
      console.log(`   ${k === t.ch ? '*' : ' '} ${a.toFixed(2)} ${r.pos}/${r.f.p} ${r.kind || ''} ${r.text} | ${r.lemma} | ${(r.de || '').slice(0, 40)} | ${(r.en || '').slice(0, 40)}`));
  }));
});
