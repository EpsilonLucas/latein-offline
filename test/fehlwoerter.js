// node test/fehlwoerter.js -> Wörter der Rohübersetzung, die in der Buchübersetzung fast nie vorkommen (Kandidaten für bessere Bedeutungen)
const path = require('path');
require('./harness')(path.join(__dirname, '..', 'app')).then((ctx) => {
  const STOP = new Set('der die das des dem den ein eine einer eines einem einen und oder aber er sie es sich ihn ihm ihr ihnen sein seine seinen seiner seinem wurde wurden war waren ist sind hat hatte hatten haben habe zu in im ins an am auf aus von vom mit bei nach für als wie dass daß nicht so auch noch nur'.split(' '));
  const toks = (s) => s.toLowerCase().replace(/[^a-zäöüß ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  const cnt = {}, hit = {};
  ctx.B7.forEach((r) => {
    let dr = ''; try { dr = ctx.LatDebug.draft(r[2]).join(' '); } catch (e) { return; }
    const b = new Set(toks(r[3]).map((w) => w.slice(0, 5)));
    new Set(toks(dr)).forEach((w) => { const k = w.slice(0, 5); cnt[k] = (cnt[k] || 0) + 1; if (b.has(k)) hit[k] = (hit[k] || 0) + 1; });
  });
  const rows = Object.keys(cnt).filter((k) => cnt[k] >= 4).map((k) => [k, cnt[k], (hit[k] || 0) / cnt[k]]).filter((x) => x[2] < 0.25).sort((a, b) => b[1] * (1 - b[2]) - a[1] * (1 - a[2]));
  console.log(rows.slice(0, 70).map((x) => `${x[0]} ${x[1]} ${(x[2] * 100).toFixed(0)}%`).join('\n'));
});
