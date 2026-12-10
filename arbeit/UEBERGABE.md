# Übergabe an die Cloud-Sitzung (11.12.2026, nachts)

Lucas schläft. **Bis morgen früh fertig werden, sparsam mit Tokens:** nacheinander arbeiten, keine Workflows mit vielen Agenten, höchstens ein einzelner Subagent für eine klar abgegrenzte Aufgabe. Arbeitsanweisung bleibt [CLAUDE.md](../CLAUDE.md) (Regeln, Schritte 2–5), Code-Nachschlagewerk [ARCHITEKTUR.md](../ARCHITEKTUR.md).

## Erledigt

- Schritt 0 grün: 46,3 %, 502/503, 0 Laufzeitfehler.
- Schritt 1: `test/blind3.js` (18 Sätze), Blindzahl **5 gut / 8 mittel / 5 schlecht**, Bewertung je Satz als Kommentar, Zählung in STAND.md. `pruefen.js` prüft jetzt auch `blind3`; `test/referenz/` ist der Ausgangsstand (inkl. `blind3.txt`).
- Werkzeuge in `arbeit/werkzeuge/`:
  - `node arbeit/werkzeuge/vergleich.js .` zeigt **alle** geänderten Ausgaben gegen `test/referenz/` (pruefen.js zeigt nur eine Auswahl). `--nur-tests` / `--nur-bg7`.
  - `node arbeit/werkzeuge/satz.js . "Satz 1" "Satz 2"` übersetzt beliebige Sätze.

## Welle 1: Patches in `arbeit/welle1/`

Je Fehlerklasse ein Patch gegen den Ausgangsstand von `app/app.js` bzw. `app/translate.js` (Kopf `a/app/…`, `b/app/…`). Berichte der Umsetzer und Prüfer stehen in `arbeit/welle1/ergebnisse.json` (`ergebnisse.<klasse>.umsetzen` / `.prüfen`). Die Welle wurde vorzeitig angehalten:

| Klasse | Inhalt | Stand |
|---|---|---|
| `supinum` | Supinum I nach Verben der Bewegung, Supinum II nur nach Adjektiv, discessus = Abzug | umgesetzt, Prüfung abgebrochen |
| `dativ` | doppelter Dativ (usui esse, subsidio mittere), Dativ bei nuntiatum est, Abl.-Objekt-Verben im AcI | umgesetzt, nicht geprüft |
| `pron-attr` | relativer Satzanschluss (Quibus rebus), eorum/eius → ihr/sein, suorum im Abl. abs., AcI-Subjekt kein Attribut | umgesetzt, Prüfung abgebrochen |
| `gliedsatz` | contendo + Richtung → Finalsatz, ut-Satz nach impero + Dativ → zu-Infinitiv | umgesetzt, **Prüfer: nicht ok** (Probleme in ergebnisse.json) |
| `modal-passiv` | Subjekt bei Modalverb + Inf. Passiv, Futur im si-Satz → Präsens | umgesetzt, **Prüfer: nicht ok**, Nachbesserung mittendrin abgebrochen |
| `cum` | cum + Konj.: als / weil / obwohl, „Bitte prüfen“ | umgesetzt, **Prüfer: nicht ok**, Nachbesserung mittendrin abgebrochen |
| `aci-zeit` | Zeitverhältnis im AcI nach Vergangenheit, se-Numerus | umgesetzt, **Prüfer: nicht ok**, Nachbesserung mittendrin abgebrochen |
| `zu-inf` | zu-Infinitiv nach Nicht-Modalverben, iubeo + Inf. | **Umsetzung mittendrin abgebrochen** |
| `kongruenz` | ein finites Verb pro Teilsatz (obsides), Attribut vor Präposition (magno cum periculo), Kongruenz Attribut–Nomen (castra nostra, legionem decimam) | **Umsetzung mittendrin abgebrochen** |

Abgebrochene Stände können halbfertig sein. Jeden Patch also wie einen Vorschlag behandeln.

## Vorgehen

1. **Welle 1 einzeln übernehmen**, Reihenfolge: supinum, dativ, pron-attr, gliedsatz, modal-passiv, cum, aci-zeit, zu-inf, kongruenz. Je Klasse:
   - `git apply --3way arbeit/welle1/<klasse>-app.js.patch` (und `-translate.js.patch`); Konflikte von Hand lösen.
   - Den Patch lesen: allgemeine Regel mit Kommentar (CLAUDE.md Regel 2)? Die Prüfer-Einwände aus ergebnisse.json abarbeiten.
   - `node test/pruefen.js` und `node arbeit/werkzeuge/vergleich.js .`: jede geänderte Zeile lesen, Rückschritte reparieren (CLAUDE.md Schritt 4, „grün“).
   - Ist ein Patch nicht in vertretbarer Zeit grün zu bekommen: verwerfen (`git checkout app/`), selbst schlank neu umsetzen oder mit Begründung in STAND.md lassen.
   - Wenn grün: `node test/pruefen.js --referenz`, STAND.md-Eintrag (was, warum, Messwerte vorher → nachher), `git commit`. Ab und zu `git push`, damit nichts verloren geht.
2. **Welle 2**, wieder nacheinander, je eine Fehlerklasse pro Durchgang:
   - Artikel (STAND Nr. 2): z. B. „ohne die Nahrung“, „den Frieden“, „das Getreide“ nach Verneinung → „kein Getreide“.
   - Wortwahl (Nr. 9), Kandidaten aus `node test/fehlwoerter.js`: res → nicht immer „Sache“ (oft „dies“, „Lage“, „Ereignis“), animus → „Mut/Sinn“ statt „Geist“, peto + a/ab → „erbitten“, impero + Akk. → „abverlangen“, prima luce → „bei Tagesanbruch“, magnis itineribus → „in Eilmärschen“, reduco → „zurückführen“, trans → „jenseits“ bzw. „über“. Dazu deutsches Hilfsverb „sein“ bei Bewegungsverben (aufbrechen, eilen, gelangen, ziehen, vorrücken: „der aufgebrochen war“, nicht „hatte“).
   - Partizip nach esse adjektivisch (Nr. 6): parati erant ad pugnandum → „waren bereit“.
   - Eigennamen/Apposition (Nr. 7): Garumna flumen → „der Fluss Garumna“.
   - Genitiv-Zuordnung: „Prima luce hostium acies …“ → Genitiv gehört zum folgenden Nomen, wenn das vorige eine geschlossene Gruppe ist.
   - Abl. abs. bei Verben des Erfahrens (re cognita, his rebus cognitis) mit persönlichem Hauptsatz-Subjekt → aktiv „nachdem er … erfahren hatte“.
   - Pronomen-Genus (Nr. 10), lange Sätze (Nr. 11): nur, wenn Zeit bleibt; sonst mit Begründung in STAND.md.
3. **Schritt 5:** neuer Blindtest `test/blind4.js` nach Schritt 1 (Muster vorher, Latein mit `node test/lesarten.js` prüfen), einmal laufen lassen, bewerten, Zahl in STAND.md neben 5/8/5. In `blind3.js` vermerken, dass er zum Verbessern benutzt wurde und nicht mehr als Blindtest gilt.
4. **Bericht an Louis** (CLAUDE.md, Schritt 5) in STAND.md und als Schlussnachricht: was jetzt geht (mit Beispielsatz), Messwerte vorher → nachher, Blindtest-Zählung, was weiter scheitert.
5. **Nicht veröffentlichen.** Das Artifact ist öffentlich; Lucas entscheidet morgen früh darüber. `sw.js` (Cache-Version) erst beim Veröffentlichen erhöhen. Am Ende alles committen und pushen.
