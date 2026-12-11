// Prueft die Einzeldatei-Version (vorher: node test/einzeldatei.js) im echten Browser ueber file://.
//   node test/einzeldatei-test.js [ordnerFuerScreenshots]
// Braucht Playwright mit Chromium. Geprueft wird:
//   A) ohne JavaScript, wie in der Vorschau der iOS-Dateien-App: Lesefassung sichtbar, App-Teil unsichtbar, Links und Aufklappen gehen
//   B) ohne JavaScript und ohne CSS: Lesefassung bleibt lesbar (Tabelle je Satz)
//   C) mit JavaScript: volle App startet ohne Netz, analysiert einen Satz, Buch-7-Reiter geht, keine Fehler, keine Netzaufrufe
//   D) die kleine Lesefassung ohne JavaScript
//   E) ohne JavaScript im Dunkelmodus
// Dieselben Pruefungen in WebKit (Safari-Engine): test/einzeldatei-webkit.py
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const DIR = path.join(__dirname, '..', 'einzeldatei');
const SHOT = process.argv[2] || null;
const FULL = 'file://' + path.join(DIR, 'Latein-offline.html'), LIGHT = 'file://' + path.join(DIR, 'Caesar-Buch7-Lesefassung.html');
let bad = 0;
const ok = (cond, msg) => { console.log((cond ? '  ok   ' : '  FEHLER ') + msg); if (!cond) bad++; };
const shot = async (p, name, full) => { if (SHOT) await p.screenshot({ path: path.join(SHOT, name + '.png'), fullPage: !!full }); };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };

(async () => {
  const b = await chromium.launch();
  const net = (p, list) => p.on('request', (r) => { if (!r.url().startsWith('file://') && !r.url().startsWith('data:')) list.push(r.url()); });

  console.log('A) ohne JavaScript (wie Quick Look / Dateien-App)');
  {
    const c = await b.newContext({ ...PHONE, javaScriptEnabled: false });
    const p = await c.newPage(); const reqs = []; net(p, reqs);
    const t0 = Date.now();
    await p.goto(FULL, { waitUntil: 'load' });
    console.log('     geladen in ' + (Date.now() - t0) + ' ms');
    ok(await p.isVisible('#lese'), 'Lesefassung sichtbar');
    ok(!(await p.isVisible('#go')) && (await p.$('#go')) === null, 'App-Teil nicht im Dokument (nur im <template>)');
    const txt = await p.innerText('body');
    ok(!/Lädt …|Analysieren/.test(txt), 'kein „Lädt …“ und kein toter Analysieren-Knopf');
    ok(/Quieta Gallia Caesar/.test(txt) && /Als Gallien ruhig war/.test(txt), 'erster Satz mit Übersetzung da');
    ok(/Alesia/.test(txt) && /Wortschatz A–Z/.test(txt), 'Teile und Wortschatz da');
    ok((await p.$$('.lese .s')).length === 503, '503 Sätze');
    ok((await p.$$('.lese section[id^=k]')).length === 90, '90 Kapitel');
    await shot(p, 'A1-start');
    await p.click('a[href="#k7"]');
    await p.waitForTimeout(300);
    const top = await p.$eval('#k7', (e) => e.getBoundingClientRect().top);
    ok(Math.abs(top) < 5, 'Link auf Kapitel 7 springt hin (Abstand ' + Math.round(top) + ' px)');
    await shot(p, 'A2-kapitel7');
    const det = '#s0 details';
    ok(await p.$eval(det, (d) => d.open), 'Übersetzung anfangs offen');
    await p.click(det + ' summary');
    ok(!(await p.$eval(det, (d) => d.open)), 'Antippen verdeckt die Übersetzung (ohne JavaScript)');
    await p.click(det + ' summary');
    ok(await p.$eval(det, (d) => d.open), 'nochmal Antippen zeigt sie wieder');
    const w = await p.$eval('#s0 tbody tr', (e) => e.getBoundingClientRect().width);
    ok(w < 390, 'Wortkacheln passen aufs Handy (erste Kachel ' + Math.round(w) + ' px)');
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= 390, 'kein seitliches Scrollen (Seitenbreite ' + sw + ' px)');
    ok(reqs.length === 0, 'keine Netzaufrufe ' + (reqs.length ? reqs.join(', ') : ''));
    await p.click('a[href="#wortschatz"]'); await p.waitForTimeout(200);
    await shot(p, 'A3-wortschatz');
    await c.close();
  }

  console.log('B) ohne JavaScript und ohne CSS');
  {
    const c = await b.newContext({ ...PHONE, javaScriptEnabled: false });
    const p = await c.newPage();
    await p.route('**/*', (r) => r.continue());
    await p.goto(FULL, { waitUntil: 'load' });
    // alle <style>-Bloecke abschalten (Playwright darf das auch ohne Seiten-JS)
    await p.evaluate(() => { for (const s of document.querySelectorAll('style')) s.disabled = true; for (const s of document.styleSheets) s.disabled = true; });
    ok(await p.isVisible('#lese'), 'Lesefassung sichtbar');
    ok(await p.$eval('#s0 table', (t) => getComputedStyle(t).display === 'table'), 'Wortanalyse als normale Tabelle');
    ok(!/Analysieren/.test(await p.innerText('body')), 'App-Teil bleibt unsichtbar');
    await p.$eval('#s0', (e) => e.scrollIntoView());
    await shot(p, 'B1-ohne-css');
    await c.close();
  }

  console.log('C) mit JavaScript (Browser, volle App, file://)');
  {
    const c = await b.newContext({ ...PHONE, offline: true });
    const p = await c.newPage(); const reqs = [], errs = []; net(p, reqs);
    p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const t0 = Date.now();
    await p.goto(FULL, { waitUntil: 'load' });
    await p.waitForFunction(() => /Offline ✓/.test(document.getElementById('status').textContent), null, { timeout: 30000 });
    console.log('     bereit in ' + (Date.now() - t0) + ' ms');
    ok((await p.$('#lese')) === null, 'Lesefassung durch App ersetzt');
    ok(await p.isVisible('#go'), 'Analysieren-Knopf sichtbar');
    await p.fill('#in', 'Caesar milites in castra reduxit, ut hostes vincerent.');
    await p.click('#go');
    await p.waitForSelector('#out .tok');
    const dr = await p.innerText('#out .draft');
    console.log('     Rohübersetzung: ' + dr.replace(/\s+/g, ' ').slice(0, 160));
    ok(/Soldaten/.test(dr) && (await p.$$('#out .tok')).length >= 8, 'eigener Satz wird analysiert');
    await shot(p, 'C1-app');
    await p.click('#out .tok');
    ok(await p.isVisible('#sheet'), 'Detailblatt öffnet');
    await p.click('#close');
    await p.click('#tab-c7');
    await p.waitForSelector('#c7out .c7s');
    ok(/Quieta Gallia/.test(await p.innerText('#c7out')), 'Reiter Caesar Buch 7 zeigt Kapitel 1');
    await p.click('#c7out [data-an="0"]');
    await p.waitForSelector('#out .draft.ref');
    ok(/Übersetzung · Caesar/.test(await p.innerText('#out')), 'Buchsatz bekommt die Buchübersetzung');
    await p.click('#tab-info');
    ok(/Diese Datei/.test(await p.innerText('#p-info')), 'Hilfe erklärt die Einzeldatei');
    await p.click('#tab-de'); await p.fill('#q', 'Krieg'); await p.waitForTimeout(400);
    ok(/bellum/.test(await p.innerText('#de-out')), 'Deutsch → Latein findet bellum');
    ok(errs.length === 0, 'keine Fehler in der Konsole ' + errs.join(' | '));
    ok(reqs.length === 0, 'keine Netzaufrufe ' + reqs.join(', '));
    await c.close();
  }

  console.log('D) kleine Lesefassung ohne JavaScript');
  {
    const c = await b.newContext({ ...PHONE, javaScriptEnabled: false });
    const p = await c.newPage();
    await p.goto(LIGHT, { waitUntil: 'load' });
    ok(await p.isVisible('#lese') && (await p.$$('.lese .s')).length === 503, 'Lesefassung mit 503 Sätzen sichtbar');
    ok((await p.$$('script')).length === 0, 'enthält kein Skript');
    await shot(p, 'D1-lesefassung');
    await c.close();
  }
  console.log('E) ohne JavaScript im Dunkelmodus (die Vorschau folgt der iPhone-Einstellung)');
  {
    const c = await b.newContext({ ...PHONE, javaScriptEnabled: false, colorScheme: 'dark' });
    const p = await c.newPage();
    await p.goto(FULL, { waitUntil: 'load' });
    const [bg, fg] = await p.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).color]);
    const lum = (c) => { const [r, g, b2] = c.match(/\d+/g).map(Number); return (r + g + b2) / 3; };
    ok(lum(bg) < 60 && lum(fg) > 200, 'dunkler Grund, helle Schrift (' + bg + ' / ' + fg + ')');
    await shot(p, 'E1-dunkel');
    await c.close();
  }
  await b.close();
  console.log(bad ? `\n${bad} Fehler` : '\nalles ok');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
