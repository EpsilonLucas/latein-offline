# Latein offline – Arbeitsanweisung

Du entwickelst die Web-App **„Latein offline“** weiter. Sie ist eine Lateinhilfe für Louis, Schüler einer 10. Klasse am Gymnasium. Er übersetzt im Unterricht Caesar, *De bello Gallico*, Buch 7 (kurz **BG 7**).

Die App kann:
- lateinische Formen bestimmen
- deutsche Bedeutungen und Hinweise zum Satzbau zeigen
- eine **Rohübersetzung** bauen

Alles läuft regelbasiert, ohne Internet und ohne KI. Louis hat sich ausdrücklich dafür entschieden, die App offline zu verbessern und keinen KI-Knopf einzubauen.

100 % Genauigkeit ist mit Regeln nicht erreichbar. Das Ziel: Jede Änderung macht die Rohübersetzung für **neue und abgewandelte** Sätze messbar besser und verschlechtert nirgends etwas.

**Dein Auftrag ist, die App so weit wie möglich zu verbessern.** Arbeite die Liste „Bekannte Schwächen“ in STAND.md Durchgang für Durchgang ab, dazu alles, was dein Blindtest neu aufdeckt. Mit ein oder zwei behobenen Fehlern ist der Auftrag nicht erfüllt.

Hör erst auf, wenn eines davon zutrifft:
- Jede Schwäche ist behoben.
- Eine Schwäche ist nachweislich nicht mit Regeln lösbar. Dann trag sie mit Begründung in STAND.md ein und nimm die nächste.

Gemessen wird der Erfolg am neuen Blindtest am Ende (Schritt 5), nicht an der Zahl der Änderungen.

Antworten an Louis: auf Deutsch, knapp und ehrlich. Kennzeichne, was unsicher ist. Nenne schlechte Ergebnisse offen.

## Zuerst lesen

- [ARCHITEKTUR.md](ARCHITEKTUR.md): wie der Code arbeitet (Datenfluss, Datenstrukturen, Fallen). Vor der ersten Codeänderung ganz lesen.
- [STAND.md](STAND.md): Messwerte, bisheriger Verlauf, bekannte Schwächen (das ist die Arbeitsliste). Nach jeder Arbeitssitzung fortschreiben.

Ordner:
- `app/` enthält genau die Dateien des veröffentlichten Artifacts. Nur dieser Ordner wird veröffentlicht.
- `test/` enthält die Prüfwerkzeuge für Node.
- `einzeldatei/` enthält die Einzeldatei-Version für die iOS-Dateien-App (App + Lesefassung von Buch 7, die ohne JavaScript läuft). Sie wird mit `node test/einzeldatei.js --pdf` aus `app/` gebaut und mit `node test/einzeldatei-test.js` geprüft. Nach Änderungen an `app/` neu bauen.

## Feste Regeln

1. **Buchübersetzung nur für echte Buchsätze.** Die hinterlegte Übersetzung aus BG 7 erscheint nur, wenn die Eingabe ein Buchsatz ist. Abweichen dürfen nur Schreibvarianten derselben Form.
   - Ein abgewandelter Satz bekommt die Rohübersetzung, höchstens mit dem Zusatz „Ähnelt Caesar BG 7 …“.
   - Grund: Früher bekam ein abgewandelter Satz die Übersetzung von 7,89,1, mit Inhalt, der gar nicht im Satz stand. Für einen Schüler ist das das schlimmste Ergebnis.
   - Das Wächter-Stück ist `matchB7()` in `app/app.js`. Nach jeder Änderung daran muss `node test/b7check.js` jedes Beispiel richtig zuordnen, und `pruefen.js` muss weiter mindestens 502 von 503 zeigen.
2. **Allgemeine Regel statt Satzflicken.** Jede Korrektur beschreibt eine grammatische Regel, die in beliebigen Sätzen greift, zum Beispiel:
   - Eine Präposition regiert den Fall ihres Nomens.
   - *obviam* steht mit Dativ.
   - Das Supinum auf -u steht nur nach einem Adjektiv.

   Wortlisten sind der richtige Ort für echtes Vokabelwissen (`GLOSS`, `IDIOM`, `NAMES` in `translate.js`). Prüfstein: Würde die Regel eine Lateinlehrerin überzeugen, und hilft sie Sätzen, die du nie gesehen hast?
3. **Offline und ohne Abhängigkeiten.** Kein Netzaufruf, keine Bibliothek, kein Sprachmodell. Alles läuft aus den Dateien in `app/`.
4. **Unsicherheit zeigen.** Die Rohübersetzung bleibt als Entwurf gekennzeichnet. Knappe Entscheidungen erscheinen unter „Bitte prüfen“ und werden nicht still entschieden.

## Arbeitsablauf

Du brauchst Node 18 oder neuer. Alle Befehle laufen im Ordner `latein-offline`. Ein Prüflauf dauert wenige Sekunden.

### 0. Ausgangslage prüfen (einmal zu Beginn)

Führe `node test/pruefen.js` aus. Erwartet wird:
- `Testsätze geändert: 0`
- `BG 7: 0 Sätze geändert`
- Kennzahlen wie in `test/referenz/kennzahlen.txt`

Weicht etwas ab, passen `app/` und die Referenz nicht zusammen. Kläre das, bevor du weiterarbeitest.

### 1. Blindtest schreiben, bevor du etwas änderst

Lege eine neue Datei `test/blind3.js` an (beim nächsten Mal `blind4.js` usw.), im selben Format wie `test/blind2.js`.
- 10 bis 20 Sätze.
- Ungefähr die Hälfte sind BG-7-Sätze, die du abwandelst: anderes Subjekt, andere Zeit oder ein anderer Gliedsatz.
- Die andere Hälfte sind neue Sätze mit Caesars Wortschatz und Stil.
- Schreib zu jedem Satz die Musterübersetzung, **bevor** die App den Satz zum ersten Mal sieht.

Das Latein muss korrekt sein. Prüfe jedes Wort mit `node test/lesarten.js "Satz"`: Die gemeinte Form muss unter den Lesarten stehen. Kennt die App ein Wort nicht, nimm ein anderes.

Lass dann einmal `node test/run.js blind3` laufen und bewerte jeden Satz mit einem halben Satz Begründung:
- **gut**: inhaltlich richtig, verständliches Deutsch
- **mittel**: Sinn erkennbar, ein Fehler
- **schlecht**: Sinn falsch oder unverständlich

Trag die Zählung in STAND.md ein. Das ist die ehrliche Ausgangszahl.

Sobald du aus einem dieser Sätze eine Korrektur ableitest, gilt die Datei nicht mehr als Blindtest. Vermerke das in ihrem Kopfkommentar, so wie in `blind2.js`.

Fertig ist der Schritt, wenn die Datei liegt, jeder Satz eine Musterübersetzung und eine Bewertung hat und die Zählung in STAND.md steht.

### 2. Fehlerklasse wählen und eingrenzen

Nimm einen Fehler aus dem Blindtest oder aus der Liste in STAND.md. Mit `node test/lesarten.js "Satz"` findest du heraus, wo er sitzt:
- **Falsche Lesart gewählt:** Das `*` steht beim falschen Fall oder der falschen Wortart. Dann liegt der Fehler in `decide()` in `app.js`.
- **Richtige Lesarten, falsches Deutsch:** Dann liegt der Fehler in `translate.js`.
- **Die gemeinte Form fehlt ganz:** Dann liegt der Fehler in `engine.js` oder `data.json`. Das ist seltener, wirkt aber auf alles, also besonders vorsichtig ändern.

Such danach weitere Fälle derselben Art. `test/referenz/bg7.txt` enthält die aktuelle Rohübersetzung jedes Buchsatzes und lässt sich mit grep durchsuchen. So siehst du, wie allgemein die Regel sein muss.

Fertig ist der Schritt, wenn du die Ursache in einem Satz benennen kannst und mindestens drei weitere Sätze kennst, in denen dieselbe Regel greifen muss. Sie können aus BG 7 stammen oder selbst gebaut sein.

### 3. Ändern

Behandle eine Fehlerklasse pro Durchgang. Schreib über jede neue Regel einen Kommentar: was sie tut, ein lateinisches Beispiel und warum. Vorbild sind die vorhandenen Kommentare, etwa `// 1c) obviam = entgegen (Adverb) + Dativ: ...`.

### 4. Prüfen, bis alles grün ist

`node test/pruefen.js` zeigt jede geänderte Ausgabe als alt → neu.

**Grün** heißt:
- `Laufzeitfehler: 0`
- `Buchsätze ganz erkannt`: mindestens 502 von 503
- Die Wortüberschneidung BG 7 ist nicht kleiner als vorher.
- Du hast jede geänderte Testsatz-Zeile und jede BG-7-Zeile mit kleinerer Überschneidung gelesen und als besser oder gleichwertig beurteilt. Die Zahl ist nur ein grobes Signal, entscheidend ist dein Urteil über das Deutsch.
- Jeder **Rückschritt** ist behoben, also jeder Satz, der vorher richtiger war. Ein Rückschritt wird repariert, nicht gegen Gewinne verrechnet.

Erst wenn alles grün ist:
1. `node test/pruefen.js --referenz` ausführen.
2. Eintrag in STAND.md: was geändert wurde, warum, und die Messwerte vorher → nachher.
3. Wenn der Ordner ein git-Repository ist, einen Commit mit derselben Beschreibung anlegen.

Danach beginnt der nächste Durchgang bei Schritt 2.

### 5. Arbeitssitzung abschließen

- Schreib einen neuen Blindtest nach Schritt 1 und lass ihn laufen. Nur diese Zahl sagt ehrlich, wie gut die App bei Unbekanntem ist. Trag sie in STAND.md neben die Zahl des vorigen Blindtests.
- Bericht an Louis:
  - was jetzt geht, mit einem Beispielsatz
  - Messwerte vorher → nachher
  - Blindtest-Zählung
  - was weiter scheitert

## Veröffentlichen

Die App ist ein öffentliches Claude-Artifact auf Louis' Konto:
- Titel: `Latein offline`
- slug: `49eaa2fd-8f7f-44bb-a708-ee20a6823eba`
- Link: https://claude.ai/artifact/A8Q1mCqH9aKma9CuEsdYgh

Zweites Artifact „Latein offline“ auf Lucas' Konto (seit 11.12.2026, anfangs privat): slug `641ff9ad-331a-49b4-93c8-56927ab62b4b`, Link https://claude.ai/artifact/DN6zVQLSWep7z8VguBLrM8. Läufst du auf Lucas' Konto, gilt der Ablauf unten für dieses Artifact (ohne `shared_live`/`artifact_title`, solange es nicht geteilt ist).

Offline-Fassung für das iPhone: GitHub Pages, https://epsilonlucas.github.io/latein-offline/ (Workflow `.github/workflows/pages.yml`, veröffentlicht nur `app/`). Nach jeder Veröffentlichung von `app/` auch dort neu ausrollen: `gh api -X POST repos/EpsilonLucas/latein-offline/actions/workflows/pages.yml/dispatches -f ref=main` (Pushes starten ihn nicht von selbst). Das Repo ist seit 11.12.2026 öffentlich.

Veröffentlichen kannst du nur, wenn du auf Louis' Konto läufst und die `claude-artifacts`-Werkzeuge hast (`get_artifact`, `list_files`, `publish_files`). Fehlen sie, veröffentliche nicht. Nenne Louis dann die geänderten Dateien aus `app/` oder gib sie ihm zurück.

1. In `app/sw.js` den Wert `CACHE` um eins erhöhen, zum Beispiel `latein-offline-v10` → `latein-offline-v11`. Ohne neue Cache-Version behalten installierte Handys die alten Dateien.
2. `node test/pruefen.js` muss grün sein.
3. Mit `get_artifact` die aktuelle `version` merken.
4. Mit `list_files` die sha256-Werte mit `sha256sum app/*` vergleichen. Weicht eine Datei ab, die du nicht geändert hast, wurde das Artifact zwischendurch geändert. Gleiche das zuerst ab.
5. `publish_files` aufrufen:
   - `slug`
   - `base_version` = die gemerkte Version
   - `shared_live: "public"`
   - `artifact_title: "Latein offline"`
   - nur die geänderten Dateien, jeweils mit `as` = Dateiname und `path` = absoluter Pfad in `app/`

   Dateien, die du nicht nennst, bleiben erhalten.
6. Im Browser prüfen:
   - Link öffnen, einen Satz ins Feld tippen, „Analysieren“ klicken und das Ergebnis per Screenshot lesen.
   - Der Inhalt der App liegt in einem fremden iframe. JavaScript kommt dort nicht hinein, es gehen nur Klicks, Tippen und Screenshots.
   - Danach „Leeren“ klicken, denn die App speichert die Eingabe.

`app/index.html` ist die gespeicherte Fassung. Die index.html, die unter der Frame-Adresse ausgeliefert wird, enthält zusätzlich ein vom Server eingefügtes `frame-runtime`-Skript. Übernimm als Quelle immer `app/index.html`, nie die ausgelieferte Datei.
