// Prueft die Erkennung von Buchsaetzen
const path = require('path');
require('./harness')(path.join(__dirname, '..', 'app')).then((ctx) => {
  const T = [
    'Quieta Gallia Caesar, ut constituerat, in Italiam ad conventus agendos proficiscitur.',
    'Quieta Galia Caesar, ut constituerat, in Italiam ad conventus agendos proficiscitur.',
    'Vercingetorix demonstravit se bellum non suae necessitatis, sed communis libertatis causa suscepisse.',
    'Postero die Vercingetorix concilio convocato id bellum se suscepisse non suarum necessitatium, sed communis libertatis causa demonstrat.',
    'Defectione Haeduorum cognita bellum augetur.',
    'His rebus cognitis Caesar in fines Gallorum pervenit.',
  ];
  T.forEach((t) => { const r = ctx.LatDebug.full(t); console.log(t.slice(0, 70), '->', r.map((x) => x.b7 || '-').join(' | ')); });
  // alle Buchsaetze muessen sich selbst wiederfinden
  let ok = 0, bad = [];
  ctx.B7.forEach((r) => { const f = ctx.LatDebug.full(r[2]); if (f[0].b7 && /ganz/.test(f[0].b7)) ok++; else bad.push(r[0] + ',' + r[1] + ' ' + f.map((x) => x.b7).join('|')); });
  console.log('Buchsätze ganz erkannt:', ok, 'von', ctx.B7.length, bad.slice(0, 8));
});
