#!/usr/bin/python3.12
# Prueft die Einzeldatei-Version in WebKit (WebKitGTK, dieselbe Engine wie Safari) ueber file://.
# Ergaenzt test/einzeldatei-test.js (Chromium). Vorher: node test/einzeldatei.js
#
# Einmalig einrichten (Ubuntu):
#   apt-get install -y --no-install-recommends gir1.2-webkit2-4.1 python3-gi python3-gi-cairo python3-cairo xvfb xauth
# Aufruf:
#   xvfb-run -a /usr/bin/python3.12 test/einzeldatei-webkit.py [ordnerFuerScreenshots]
#
# Ohne JavaScript im Dokument (enable-javascript-markup = aus) verhaelt sich die Seite wie in der Vorschau der
# iOS-Dateien-App. Die Pruefungen selbst laufen ueber die WebKit-Schnittstelle, nicht als Skript der Seite.
import os, sys, json, time
import gi
gi.require_version('Gtk', '3.0'); gi.require_version('WebKit2', '4.1'); gi.require_version('JavaScriptCore', '4.1')
from gi.repository import Gtk, WebKit2, GLib
gi.require_foreign('cairo')

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, '..', 'einzeldatei')
SHOT = sys.argv[1] if len(sys.argv) > 1 else None
bad = 0

def ok(cond, msg):
    global bad
    print(('  ok   ' if cond else '  FEHLER ') + msg, flush=True)
    if not cond: bad += 1

def spin(cond, timeout=60):
    t0 = time.time()
    while not cond():
        if time.time() - t0 > timeout: return False
        GLib.MainContext.default().iteration(False) or time.sleep(0.005)
    return True

class Page:
    def __init__(self, path, page_js, w=390, h=844, dark=False):
        self.win = Gtk.OffscreenWindow(); self.win.set_default_size(w, h)
        self.view = WebKit2.WebView()
        s = self.view.get_settings()
        s.set_enable_javascript_markup(page_js)     # aus = keine Skripte der Seite (wie Quick Look)
        s.set_allow_file_access_from_file_urls(False)
        self.win.add(self.view); self.win.show_all()
        self.done = False
        self.view.connect('load-changed', lambda v, e: setattr(self, 'done', self.done or e == WebKit2.LoadEvent.FINISHED))
        self.t0 = time.time()
        self.view.load_uri('file://' + os.path.abspath(path))
        if not spin(lambda: self.done, 120): raise RuntimeError('Seite nicht geladen')
        self.ms = int((time.time() - self.t0) * 1000)
        spin(lambda: False, 0.5)   # Layout setzen lassen

    def js(self, code):
        box = {}
        def cb(v, res, _):
            try:
                val = v.evaluate_javascript_finish(res)
                box['v'] = val.to_json(0)
            except Exception as e:
                box['e'] = str(e)
        self.view.evaluate_javascript(code, -1, None, None, None, cb, None)
        spin(lambda: box, 30)
        if 'e' in box: raise RuntimeError(box['e'])
        v = box.get('v')
        return None if v in (None, 'undefined') else json.loads(v)

    def shot(self, name):
        if not SHOT: return
        box = {}
        def cb(v, res, _):
            box['s'] = v.get_snapshot_finish(res)
        self.view.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, cb, None)
        spin(lambda: box, 30)
        box['s'].write_to_png(os.path.join(SHOT, name + '.png'))

    def close(self):
        self.win.destroy()

def static_checks(p, n_label):
    ok(p.js("(() => { const l = document.getElementById('lese'); return !!l && l.offsetHeight > 1000; })()"), n_label + ': Lesefassung sichtbar')
    ok(p.js("document.getElementById('go') === null && !/\\bjs\\b/.test(document.documentElement.className)"), n_label + ': kein Skript der Seite lief, App-Teil nicht im Dokument')
    ok(not p.js("/Lädt …|Analysieren/.test(document.body.innerText)"), n_label + ': kein „Lädt …“, kein toter Knopf')
    ok(p.js("document.querySelectorAll('#lese .s').length") == 503, n_label + ': 503 Sätze')
    ok(p.js("document.querySelectorAll('#lese section[id^=k]').length") == 90, n_label + ': 90 Kapitel')
    ok(p.js("/Quieta Gallia Caesar/.test(document.body.innerText) && /Als Gallien ruhig war/.test(document.body.innerText)"), n_label + ': erster Satz mit Übersetzung')
    sw = p.js("document.documentElement.scrollWidth")
    ok(sw <= 390, n_label + ': kein seitliches Scrollen (Seitenbreite %s px)' % sw)
    bg = p.js("getComputedStyle(document.querySelector('header.top')).backgroundColor")
    ok(bg == 'rgb(143, 42, 31)', n_label + ': Kopfzeile rot (%s)' % bg)
    tile = p.js("(() => { const r = document.querySelector('#s0 tbody tr').getBoundingClientRect(); return [Math.round(r.width), getComputedStyle(document.querySelector('#s0 tbody')).display]; })()")
    ok(tile[1] == 'flex' and 0 < tile[0] < 390, n_label + ': Wortkacheln nebeneinander (%s, erste %s px)' % (tile[1], tile[0]))
    # Verdecken: <details> klappt ohne Skript der Seite (eingebautes Verhalten von WebKit)
    ok(p.js("document.querySelector('#s0 details').open"), n_label + ': Übersetzung anfangs offen')
    p.js("document.querySelector('#s0 summary').click()"); spin(lambda: False, 0.2)
    ok(not p.js("document.querySelector('#s0 details').open"), n_label + ': Antippen verdeckt die Übersetzung')
    p.js("document.querySelector('#s0 summary').click()"); spin(lambda: False, 0.2)
    ok(p.js("document.querySelector('#s0 details').open"), n_label + ': nochmal Antippen zeigt sie wieder')
    p.shot(n_label + '-start')
    p.js("document.querySelector('a[href=\"#k7\"]').click()"); spin(lambda: False, 0.5)
    top = p.js("Math.round(document.getElementById('k7').getBoundingClientRect().top)")
    ok(top is not None and abs(top) < 5, n_label + ': Link springt zu Kapitel 7 (Abstand %s px)' % top)
    p.shot(n_label + '-kapitel7')
    p.js("document.querySelector('a[href=\"#wortschatz\"]').click()"); spin(lambda: False, 0.5)
    top = p.js("Math.round(document.getElementById('wortschatz').getBoundingClientRect().top)")
    ok(top is not None and abs(top) < 5, n_label + ': Link springt zum Wortschatz (Abstand %s px)' % top)

print('A) Latein-offline.html ohne Skripte der Seite (wie die Dateien-App)', flush=True)
p = Page(os.path.join(DIR, 'Latein-offline.html'), False)
print('     geladen in %d ms' % p.ms, flush=True)
static_checks(p, 'A')
p.close()

print('B) Caesar-Buch7-Lesefassung.html ohne Skripte', flush=True)
p = Page(os.path.join(DIR, 'Caesar-Buch7-Lesefassung.html'), False)
print('     geladen in %d ms' % p.ms, flush=True)
static_checks(p, 'B')
p.close()

print('C) Latein-offline.html mit JavaScript (volle App)', flush=True)
p = Page(os.path.join(DIR, 'Latein-offline.html'), True)
ready = spin(lambda: p.js("(document.getElementById('status') || {}).textContent || ''") == 'Offline ✓', 60)
print('     bereit nach %d ms' % int((time.time() - p.t0) * 1000), flush=True)
ok(ready, 'C: Status „Offline ✓“')
ok(p.js("document.getElementById('lese') === null && !!document.getElementById('go')"), 'C: Lesefassung durch App ersetzt')
p.js("document.getElementById('in').value = 'Caesar milites in castra reduxit, ut hostes vincerent.'; document.getElementById('go').click()")
spin(lambda: False, 0.5)
dr = p.js("(document.querySelector('#out .draft') || {}).textContent || ''")
print('     Rohübersetzung: ' + dr[:150], flush=True)
ok('Soldaten' in dr and p.js("document.querySelectorAll('#out .tok').length") >= 8, 'C: eigener Satz wird analysiert')
p.shot('C-app')
p.js("document.getElementById('tab-c7').click()"); spin(lambda: False, 0.3)
ok('Quieta Gallia' in p.js("document.getElementById('c7out').innerText"), 'C: Reiter Caesar Buch 7')
p.js("document.querySelector('#c7out [data-an=\"0\"]').click()"); spin(lambda: False, 0.5)
ok('Übersetzung · Caesar' in p.js("document.getElementById('out').innerText"), 'C: Buchsatz bekommt die Buchübersetzung')
p.close()

print('\n%d Fehler' % bad if bad else '\nalles ok', flush=True)
sys.exit(1 if bad else 0)
