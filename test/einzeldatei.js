// Baut die Einzeldatei-Version der App fuer die Apple-Dateien-App (und jeden Browser ohne Server).
//
//   node test/einzeldatei.js          -> einzeldatei/Latein-offline.html und einzeldatei/Caesar-Buch7-Lesefassung.html
//   node test/einzeldatei.js --pdf    -> zusaetzlich einzeldatei/Caesar-Buch7-Lesefassung.pdf (braucht Playwright/Chromium)
//
// Warum zwei Teile in einer Datei?
// Die Vorschau der iOS-Dateien-App (Quick Look) zeigt HTML an, fuehrt aber kein JavaScript aus.
// Deshalb enthaelt Latein-offline.html
//   1. eine statische Lesefassung von Caesar, Buch 7: jeder Satz mit Wortanalyse (Bedeutung, Bestimmung, Grundform),
//      Satzbau-Hinweisen und Uebersetzung. Sie ist vorberechnet und braucht weder JavaScript noch CSS.
//   2. die volle App (Woerterbuch, Analyse, Rohuebersetzung) in einem <template>. Laeuft JavaScript, ersetzt ein kleines
//      Startskript die Lesefassung durch die App. Ohne JavaScript bleibt das <template> unsichtbar.
// Die Lesefassung entsteht mit derselben App (test/harness.js), sie zeigt also genau die Wortanalyse der App.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app'), OUT = path.join(ROOT, 'einzeldatei');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const POSDE = { N: 'Substantiv', ADJ: 'Adjektiv', V: 'Verb', ADV: 'Adverb', PREP: 'Präposition', CONJ: 'Konjunktion', PRON: 'Pronomen', NUM: 'Zahlwort', INTERJ: 'Interjektion' };
const PARTS = [[1, 'Aufstand in Gallien'], [13, 'Avaricum'], [32, 'Häduer und Gergovia'], [57, 'Labienus bei Lutetia'], [63, 'Ganz Gallien im Aufstand'], [68, 'Alesia']];
// lange Ketten wie "be made/constructed/prepared" duerfen am Schraegstrich umbrechen (auch ohne CSS)
const wbr = (s) => esc(s).replace(/\//g, '/<wbr>');
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Ersetzt genau einmal; fehlt die Stelle, ist index.html geaendert worden und das Skript muss angepasst werden.
function once(s, a, b) {
  const i = s.indexOf(a);
  if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error('Stelle nicht (eindeutig) gefunden: ' + a.slice(0, 60));
  return s.slice(0, i) + b + s.slice(i + a.length);
}

// Zusatz-CSS fuer die Lesefassung. Sie bleibt auch ganz ohne CSS lesbar (Tabelle Wort | Bedeutung | Bestimmung | Grundform).
const LESE_CSS = `
.js #lese{display:none}
/* Aeltere Safari-Versionen (vor iOS 17.5) kennen light-dark() nicht; dann waeren alle Farben ungueltig (weisse Schrift auf Weiss) */
@supports not (color:light-dark(#000,#fff)){:root{--bg:#fff;--ink:#1d1716;--muted:#6d605b;--red:#8f2a1f;--line:#e7dedb;--card:#faf6f5;
  --ochre:#c98a00;--ochre-bg:#fff3d1;--link:#8f2a1f;--warn:#a3361f}.lese .hinweis,.lese p.de,.draft,.c7de{background:#fbf3e2}}
.lese{overflow-wrap:break-word}
.lese td.de,.lese dd{overflow-wrap:anywhere}
.lese .hinweis{background:light-dark(#fbf3e2,#2e2619);border-left:4px solid var(--ochre);border-radius:8px;padding:10px 14px;margin:4px 0 18px;font-size:15.5px}
.lese .hinweis p{margin:0 0 6px}.lese .hinweis p:last-child{margin:0}
.lese h2{font-size:22px;margin:26px 0 6px}
.lese h3{font-size:15px;margin:14px 0 6px;color:var(--muted);font-weight:600}
.lese .kap{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
.lese .kap a{display:inline-block;min-width:44px;padding:9px 0;text-align:center;border:1.5px solid var(--line);border-radius:10px;text-decoration:none;color:var(--ink);background:var(--card);font-size:15px}
.lese .s{border-top:1px solid var(--line);padding:14px 0 8px}
.lese p.la{font-size:19px;line-height:1.5;margin:0 0 10px}
.lese p.la sup{color:var(--muted);font-size:12px;margin-right:5px}
.lese table.w{display:block;border-collapse:collapse;margin:0}
.lese table.w thead{display:none}
.lese table.w tbody{display:flex;flex-wrap:wrap;gap:10px 8px;align-items:flex-start}
.lese table.w tr{display:flex;flex-direction:column;max-width:13em;padding:2px 4px}
.lese table.w td{display:block;padding:0;border:0}
.lese td.lw{font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;font-size:20px;font-weight:600;line-height:1.2}
.lese td.lw i{font-style:normal;font-weight:600;color:var(--muted)}
.lese tr.pred td.lw b{text-decoration:underline;text-decoration-color:var(--ochre);text-decoration-thickness:4px;text-underline-offset:5px;font-weight:600}
.lese tr.unk td.lw b{color:var(--warn)}
.lese td.de{font-size:14.5px;line-height:1.25;margin-top:2px}
.lese td.de.en{font-style:italic;color:var(--muted)}
.lese td.gr{font-size:12.5px;color:var(--muted);line-height:1.2;margin-top:2px}
.lese tr.pred td.gr{color:var(--ink)}
.lese td.gf{font-size:12px;color:var(--muted);line-height:1.2;margin-top:2px;font-style:italic}
.lese ul.hints li{font-size:14.5px}
.lese details{margin-top:12px}
.lese summary{cursor:pointer;font-size:13px;font-weight:600;color:var(--muted);min-height:32px}
.lese p.de{margin:4px 0 0;font-size:16.5px;line-height:1.5;background:light-dark(#fbf3e2,#2e2619);border-radius:10px;padding:8px 12px}
.lese p.nav{margin:14px 0 4px;font-size:15px}
.lese p.nav a{display:inline-block;padding:8px 4px}
.lese dl.ws{margin:0}
.lese dl.ws dt{font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;font-weight:700;font-size:17px;margin-top:8px}
.lese dl.ws dt small{font-family:system-ui,sans-serif;font-weight:400;font-size:12.5px;color:var(--muted);margin-left:6px}
.lese dl.ws dd{margin:0 0 0 1em;font-size:15px}
@media print{header.top{padding-top:10px}.lese summary{display:none}.lese table.w tr{break-inside:avoid}}
`;

async function main() {
  const pdf = process.argv.includes('--pdf');
  const ctx = await require('./harness')(APP);
  const B7 = ctx.B7;
  const notice = {
    full: '<p><b>Lesefassung.</b> Hier läuft kein JavaScript. Das ist in der Vorschau der Dateien-App auf iPhone und iPad normal. ' +
      'Du siehst deshalb Caesar, <i>De bello Gallico</i>, Buch 7: jeder Satz mit Wortanalyse, Satzbau-Hinweisen und Übersetzung.</p>' +
      '<p><b>Eigene Sätze analysieren</b> geht nur, wo JavaScript läuft: in der Web-App vom Home-Bildschirm oder wenn du diese Datei ' +
      'in einem Browser öffnest (zum Beispiel am Computer). Dann erscheint an dieser Stelle die volle App.</p>',
    lese: '<p><b>Lesefassung</b> von Caesar, <i>De bello Gallico</i>, Buch 7: jeder Satz mit Wortanalyse, Satzbau-Hinweisen und Übersetzung. ' +
      'Diese Datei braucht kein Internet und kein JavaScript.</p>' +
      '<p><b>Eigene Sätze analysieren</b> geht nur in der App (Web-App vom Home-Bildschirm oder die Datei „Latein-offline.html“ in einem Browser).</p>'
  };
  const common = '<p>Unter jedem Wort: <b>Bedeutung</b>, <b>Bestimmung</b> und <i>Grundform</i>. ' +
    '<span style="text-decoration:underline;text-decoration-color:#c98a00;text-decoration-thickness:3px">Unterstrichen</span> = Prädikat. ' +
    'Die Wortanalyse bestimmt die App automatisch; bei mehrdeutigen Formen kann sie danebenliegen. ' +
    'Die Übersetzung wurde für diese App mit KI (Claude) erstellt und nicht von Fachleuten geprüft.</p>' +
    '<p><a href="#wortschatz">Wortschatz A–Z</a> · <a href="#k1">Los geht’s mit Kapitel 1</a></p>';

  // ---- Inhaltsverzeichnis ----
  let toc = '<h2 class="serif" id="inhalt">Kapitel</h2>';
  PARTS.forEach(([from, name], k) => {
    const to = k + 1 < PARTS.length ? PARTS[k + 1][0] - 1 : 90;
    toc += `<h3>${esc(name)} (${from}–${to})</h3><ul class="kap">`;
    for (let c = from; c <= to; c++) toc += `<li><a href="#k${c}">${c}</a></li>`;
    toc += '</ul>';
  });

  // ---- Saetze ----
  const lex = new Map();   // Wortschatz: Grundform -> {pos, de, en, n}
  let body = '', chap = 0, nWords = 0;
  const closeChap = (c) => `<p class="nav"><a href="#inhalt">↑ Kapitelliste</a>${c > 1 ? ` · <a href="#k${c - 1}">‹ Kapitel ${c - 1}</a>` : ''}` +
    `${c < 90 ? ` · <a href="#k${c + 1}">Kapitel ${c + 1} ›</a>` : ''}</p></section>`;
  B7.forEach((r, i) => {
    if (r[0] !== chap) {
      if (chap) body += closeChap(chap);
      chap = r[0];
      const part = PARTS.filter(([f]) => f <= chap).pop();
      body += `<section id="k${chap}"><h2 class="serif">Kapitel ${chap} <small class="note">· ${esc(part[1])}</small></h2>`;
    }
    const sents = ctx.LatDebug.tiles(r[2]);
    let rows = '';
    const notes = [];
    sents.forEach((s) => {
      s.notes.forEach((n) => { if (!notes.some((m) => m.title === n.title && m.text === n.text)) notes.push(n); });
      const toks = s.toks;
      toks.forEach((t, k) => {
        if (!t.w) return;
        nWords++;
        // Satzzeichen haengen am Wort davor (ohne CSS bleibt so jede Tabellenzeile ein Wort)
        let pre = '', post = '';
        for (let j = k + 1; j < toks.length && !toks[j].w; j++) post += toks[j].p;
        if (k === 0 || (k > 0 && !toks.slice(0, k).some((x) => x.w))) for (let j = 0; j < k; j++) pre += toks[j].p;
        const cls = [t.pred ? 'pred' : '', t.lemma ? '' : 'unk'].filter(Boolean).join(' ');
        rows += `<tr${cls ? ` class="${cls}"` : ''}><td class="lw">${pre ? `<i>${esc(pre.trim())}</i>` : ''}<b>${esc(t.w)}</b>${post.trim() ? `<i>${esc(post.trim())}</i>` : ''}</td>` +
          `<td class="de${t.en ? ' en' : ''}">${wbr(t.de)}</td><td class="gr">${esc(t.gr)}</td><td class="gf">${esc(t.lemma)}</td></tr>`;
        if (t.lemma) {
          const key = t.lemma + '|' + t.pos;
          if (!lex.has(key)) lex.set(key, { lemma: t.lemma, pos: t.pos, de: t.full, en: t.en ? t.de : '', n: 0, first: i });
          lex.get(key).n++;
        }
      });
    });
    body += `<div class="s" id="s${i}"><p class="la serif" lang="la"><sup>${r[0]},${r[1]}</sup>${esc(r[2])}</p>` +
      `<table class="w"><thead><tr><th>Wort</th><th>Bedeutung</th><th>Bestimmung</th><th>Grundform</th></tr></thead><tbody>${rows}</tbody></table>` +
      (notes.length ? '<ul class="hints">' + notes.map((n) => `<li><b>${esc(n.title)}:</b> ${esc(n.text)}</li>`).join('') + '</ul>' : '') +
      `<details open><summary>Übersetzung (antippen zum Verdecken)</summary><p class="de">${esc(r[3])}</p></details></div>`;
  });
  body += closeChap(chap);

  // ---- Wortschatz A–Z ----
  const words = [...lex.values()].sort((a, b) => fold(a.lemma).localeCompare(fold(b.lemma), 'de') || a.pos.localeCompare(b.pos));
  let ws = '<section id="wortschatz"><h2 class="serif">Wortschatz A–Z</h2><p class="note">Alle Grundformen, die die App in Buch 7 bestimmt hat, ' +
    'mit Wortart und Bedeutung. Die Zahl sagt, wie oft das Wort vorkommt.</p>';
  const letters = [...new Set(words.map((w) => fold(w.lemma)[0]).filter((c) => /[a-z]/.test(c)))];
  ws += '<ul class="kap">' + letters.map((c) => `<li><a href="#ws-${c}">${c.toUpperCase()}</a></li>`).join('') + '</ul>';
  let cur = '';
  words.forEach((w) => {
    const c = fold(w.lemma)[0];
    if (c !== cur && /[a-z]/.test(c)) { ws += (cur ? '</dl>' : '') + `<h3 id="ws-${c}">${c.toUpperCase()}</h3><dl class="ws">`; cur = c; }
    else if (!cur) { ws += '<dl class="ws">'; cur = '?'; }
    let de = w.de ? w.de.split(';').slice(0, 4).join(';') : '';
    if (de.length > 160) de = de.slice(0, 158) + '…';
    ws += `<dt lang="la">${esc(w.lemma)}<small>${esc(POSDE[w.pos] || w.pos)} · ${w.n}×</small></dt><dd>${de ? wbr(de) : `<i>engl.: ${wbr(w.en)}</i>`}</dd>`;
  });
  ws += '</dl><p class="nav"><a href="#inhalt">↑ Kapitelliste</a></p></section>';

  const foot = '<h2 class="serif">Quellen</h2><ul class="note">' +
    '<li>Lateinischer Text: The Latin Library (gemeinfrei). Deutsche Übersetzung: für diese App mit KI (Claude) erstellt, eng am Text, nicht von Fachleuten geprüft.</li>' +
    '<li>Formenlehre und Wortschatz: WORDS von William Whitaker. Deutsche Bedeutungen: Wiktionary (CC BY-SA 4.0, über kaikki.org) und FreeDict Latein–Deutsch (GPL 3).</li>' +
    `<li>Erzeugt am ${new Date().toISOString().slice(0, 10)} aus der App „Latein offline“. ${B7.length} Sätze, ${nWords} Wörter, ${words.length} Grundformen.</li></ul>`;

  const brand = (sub) => '<header class="top" style="padding-bottom:14px"><div class="brand">' +
    '<svg viewBox="0 0 40 40" aria-hidden="true" width="40" height="40"><rect x="3" y="5" width="34" height="30" rx="4" fill="#5e1a12"/><rect x="6.5" y="8.5" width="27" height="23" rx="2" fill="#c98a00"/><path d="M11 14h18M11 19h14M11 24h17" stroke="#5e1a12" stroke-width="2.2" stroke-linecap="round"/><path d="M27 31 35 9" stroke="#fff6f2" stroke-width="2.4" stroke-linecap="round"/></svg>' +
    `<div><h1 class="serif">Latein offline</h1><div class="sub">${sub}</div></div></div></header>`;
  const lese = (kind) => `<div id="lese" class="lese">${brand('Caesar, Buch 7 · Lesefassung mit Wortanalyse')}<main>` +
    `<div class="hinweis">${notice[kind]}${common}</div>${toc}${body}${ws}${foot}</main></div>`;

  // ---- index.html zerlegen ----
  const idx = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  let head = idx.slice(idx.indexOf('<head>') + 6, idx.indexOf('</head>'));
  // Manifest und Bilder gibt es neben einer einzelnen Datei nicht
  head = head.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '');
  if (/<link /.test(head)) throw new Error('unerwarteter <link> in index.html');
  let app = idx.slice(idx.indexOf('<body>') + 6, idx.indexOf('<script src="engine.js">'));
  // Hilfe-Text: Installation ueber den Home-Bildschirm gilt fuer die Web-App, nicht fuer diese Datei
  app = once(app, '<p>Öffne diese Seite einmal mit Internet. Sobald oben „Offline bereit“ steht, ist alles gespeichert. Danach funktioniert die App auch im Flugmodus.</p>',
    '<p><b>Diese Datei</b> enthält die ganze App mit Wörterbuch und braucht nie Internet. In der Vorschau der Dateien-App läuft kein JavaScript; ' +
    'dort erscheint nur die Lesefassung von Buch 7. Für eigene Sätze die Web-App so auf den Home-Bildschirm legen:</p>');
  const js = (f) => {
    const s = fs.readFileSync(path.join(APP, f), 'utf8');
    if (/<\/script|<!--/i.test(s)) throw new Error(f + ' enthält </script oder <!--');
    return s;
  };
  // im JSON steht "<" nur in Zeichenketten; < beendet den <script>-Block sicher nicht
  const data = fs.readFileSync(path.join(APP, 'data.json'), 'utf8').replace(/</g, '\\u003c');
  JSON.parse(data);

  const full = '<!DOCTYPE html>\n<html lang="de">\n<head>' + head +
    `<style>${LESE_CSS}</style>\n<script>document.documentElement.className+=' js';</script>\n</head>\n<body>\n` +
    lese('full') + '\n<template id="app-tpl">' + app + '</template>\n' +
    // Startskript: Lesefassung weg, App aus dem <template> einsetzen; danach laufen engine.js, translate.js und app.js
    "<script>(function(){var l=document.getElementById('lese');if(l)l.parentNode.removeChild(l);" +
    "var t=document.getElementById('app-tpl');t.parentNode.insertBefore(t.content.cloneNode(true),t);})();</script>\n" +
    `<script id="lat-data" type="application/json">${data}</script>\n` +
    ['engine.js', 'translate.js', 'app.js'].map((f) => `<script>\n${js(f)}\n</script>\n`).join('') + '</body>\n</html>\n';
  const light = '<!DOCTYPE html>\n<html lang="de">\n<head>' + head.replace(/<title>[^<]*<\/title>/, '<title>Caesar Buch 7 – Lesefassung</title>') +
    `<style>${LESE_CSS}</style>\n</head>\n<body>\n${lese('lese')}\n</body>\n</html>\n`;

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'Latein-offline.html'), full);
  fs.writeFileSync(path.join(OUT, 'Caesar-Buch7-Lesefassung.html'), light);
  const mb = (s) => (Buffer.byteLength(s) / 1e6).toFixed(1) + ' MB';
  console.log(`Latein-offline.html: ${mb(full)}; Caesar-Buch7-Lesefassung.html: ${mb(light)}; ${B7.length} Sätze, ${nWords} Wörter, ${words.length} Grundformen`);

  if (pdf) {
    const { chromium } = require('playwright');
    const b = await chromium.launch();
    const p = await b.newPage();
    await p.goto('file://' + path.join(OUT, 'Caesar-Buch7-Lesefassung.html'));
    // schmale Seite: auf dem Handy ohne Zoomen lesbar
    await p.pdf({ path: path.join(OUT, 'Caesar-Buch7-Lesefassung.pdf'), width: '100mm', height: '178mm', printBackground: true,
      margin: { top: '6mm', bottom: '6mm', left: '5mm', right: '5mm' } });
    await b.close();
    console.log('Caesar-Buch7-Lesefassung.pdf: ' + (fs.statSync(path.join(OUT, 'Caesar-Buch7-Lesefassung.pdf')).size / 1e6).toFixed(1) + ' MB');
  }
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
