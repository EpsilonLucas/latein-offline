# Latein offline als Datei (für die Dateien-App)

Alle drei Dateien brauchen kein Internet. Erzeugt aus `app/` mit `node test/einzeldatei.js --pdf`.

| Datei | Größe | In der Dateien-App (iPhone/iPad) | Im Browser (z. B. am Computer) |
|---|---|---|---|
| `Latein-offline.html` | 8,7 MB | Lesefassung von Caesar, Buch 7 | ganze App: eigene Sätze analysieren, Rohübersetzung, Buch 7, Deutsch → Latein |
| `Caesar-Buch7-Lesefassung.html` | 2,6 MB | Lesefassung, kleiner, öffnet schneller | Lesefassung |
| `Caesar-Buch7-Lesefassung.pdf` | 8 MB | dieselbe Lesefassung als PDF im Handyformat, mit Kapitel-Links | – |

**Lesefassung** = alle 503 Sätze von Buch 7. Unter jedem Wort stehen Bedeutung, Bestimmung und Grundform, darunter die Satzbau-Hinweise (AcI, Abl. abs. …) und die Übersetzung. Die Übersetzung lässt sich durch Antippen verdecken. Oben ist eine Kapitelliste, am Ende ein Wortschatz A–Z.

## Wichtig: Was in der Dateien-App nicht geht

Die Vorschau der Dateien-App führt kein JavaScript aus. Deshalb kann **keine Datei** dort eigene Sätze analysieren; das liegt an Apple, nicht an der Datei. Für eigene Sätze:
- die Web-App über den Link öffnen und auf den Home-Bildschirm legen (siehe „Hilfe & App“ in der App), oder
- `Latein-offline.html` in einem Browser öffnen, der JavaScript ausführt (am Computer: Doppelklick).

## Auf das iPhone holen

- Auf github.com dieses Repository öffnen, Ordner `einzeldatei`, die Datei antippen und auf den Download-Knopf tippen. Safari legt sie in der Dateien-App unter „Downloads“ ab.
- Oder die Datei aus dem Claude-Chat über „Teilen“ → „In Dateien sichern“ ablegen.

Diese Wege wurden nicht auf einem echten iPhone ausprobiert.

**Zeigt die Dateien-App nur Code (Text)?** Dann heißt die Datei beim Herunterladen `Latein-offline.html.txt` (so geschehen am 11.12.2026; der Inhalt war unverändert). Die Dateien-App entscheidet nach der Endung, und `.txt` zeigt sie als Text. Abhilfe:
- in der Dateien-App „…“ → Darstellungsoptionen → alle Dateiendungen einblenden, dann die Datei umbenennen und `.txt` löschen („.html verwenden“ bestätigen), oder
- die Dateien als ZIP herunterladen (z. B. das ganze Repo als ZIP) und in der Dateien-App durch Antippen entpacken. Im ZIP behalten sie ihre Namen.

## Geprüft (11.12.2026)

In **Chromium** (`node test/einzeldatei-test.js`) und in **WebKit**, der Engine von Safari (`xvfb-run -a /usr/bin/python3.12 test/einzeldatei-webkit.py`, WebKitGTK 2.52), jeweils über `file://` bei 390 px Breite:
- ohne JavaScript (wie die Vorschau der Dateien-App): Lesefassung sichtbar, App-Teil unsichtbar, alle 503 Sätze und 90 Kapitel da, Kapitel- und Wortschatz-Links springen, Verdecken per Antippen geht, kein seitliches Scrollen
- Chromium zusätzlich: keine Netzaufrufe, keine Konsolenfehler, ohne CSS (lesbar als Tabelle je Satz), Dunkelmodus (helle Schrift auf dunklem Grund), Ersatzfarben für Safari vor iOS 17.5
- mit JavaScript und ohne Netz: App startet in 1–2 s, analysiert eigene Sätze, Buch-7-Reiter geht

Nicht geprüft: ein echtes iPhone. Die Vorschau der Dateien-App benutzt WebKit ohne JavaScript; genau das stellt der WebKit-Test nach. Restrisiko: Eigenheiten der Vorschau selbst, etwa wie schnell sie eine 8,7-MB-Datei öffnet. Dafür gibt es die kleine HTML-Datei und die PDF.
