# Architektur

Nachschlagewerk zum Code. Zeilennummern veralten, deshalb verweist diese Datei auf Funktionsnamen und Kommentar-Überschriften. Finden kannst du sie mit `grep -n "function decide\|// 1c)" app/app.js`.

## Dateien in app/

| Datei | Aufgabe |
|---|---|
| `index.html` | Oberfläche mit 4 Reitern (Latein → Deutsch, Caesar Buch 7, Deutsch → Latein, Hilfe & App) und dem CSS; lädt `engine.js`, `translate.js`, `app.js` |
| `engine.js` | `LatEngine`: Formenanalyse nach dem Verfahren von William Whitaker's WORDS. `analyze(wort)` liefert alle möglichen Bestimmungen mit Punktzahl. Bisher unverändert übernommen. |
| `app.js` | Oberfläche, Auswahl der Lesarten (`decide()`), Hinweise, Unsicherheitsanzeige (`unsure()`), BG-7-Abgleich (`matchB7()`, `markB7()`), Test-Schnittstelle `window.LatDebug` |
| `translate.js` | `LatTranslate`: baut aus den gewählten Lesarten die deutsche Rohübersetzung |
| `data.json` | Wörterbuch (5,8 MB), deutsche Formen, BG-7-Text mit Übersetzung |
| `sw.js` | Service Worker, Cache-first, Cache-Name `latein-offline-vN` |
| `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | installierbare Web-App |

## Datenfluss

1. **`load()`** liest `data.json`. Steht das Wörterbuch in einem `<script id="lat-data">` in der Seite (Einzeldatei-Version), liest es diesen Block; so lädt auch der Test-Harness. Danach entstehen `new LatEngine(data)`, `LatTranslate.init(data.G)` und `initB7(data.B7)`.
2. **`run()`** beim Klick auf „Analysieren“:
   1. **`analyzeText(text)`**:
      - ergänzt ein fehlendes Leerzeichen nach einem Satzende (`legit.Si`)
      - teilt den Text an `. ! ? ;` in Sätze
      - zerlegt jeden Satz in Tokens: Wörter mit ihren Lesarten `R` (aus `readingsOf()`) und Satzzeichen `{p}`
   2. **`decide(s)`** pro Satz:
      - verschiebt die Arbeits-Punktzahlen `t.adj`
      - wählt je Wort die Lesart `t.ch` mit der kleinsten Punktzahl. `t.over` ist die Wahl des Nutzers im Detailblatt und gewinnt immer.
      - schreibt Hinweise nach `s.notes`
   3. **`markB7(sätze)`** sucht Buchsätze und setzt `s.b7`.
   4. **`renderSentence()`**:
      - Ist der Buchsatz ganz getroffen, erscheint die Buchübersetzung.
      - Sonst erscheinen die Rohübersetzung `LatTranslate.translate(s)` und „Bitte prüfen“ aus `unsure()`.
      - Bei einem Teiltreffer kommt zusätzlich „Ähnelt Caesar BG 7 …“ mit der Buchübersetzung als Zusatz.

## Normalform von Wörtern

`LatEngine.norm()` und `norm()` in translate.js wandeln um:
- Kleinbuchstaben, ohne Akzente
- **j → i**, **v → u**

Deshalb heißen Schlüssel zum Beispiel `ciuitas`, `uenio`, `obuiam`. `lemOf(r)` ist das erste Wort von `r.lemma` in Normalform. Schlüssel in GLOSS, IDIOM und anderen Tabellen müssen in dieser Form stehen.

## Lesart (ein Element von `t.R`, aus `readingsOf()`)

| Feld | Bedeutung |
|---|---|
| `sc` | Punktzahl der Engine. Kleiner heißt wahrscheinlicher. |
| `f.p` | Wortart: `N`, `V`, `VPAR` (Partizip, auch nd-Form), `ADJ`, `ADV`, `PREP`, `CONJ`, `PRON`, `NUM`, `SUPINE`, `INTERJ` |
| `f.cs` | Fall: `NOM GEN DAT ACC ABL VOC LOC`; `X` = undekliniert. Bei `PREP` der regierte Fall. |
| `f.n` / `f.g` | Zahl `S`/`P`. Geschlecht `M`/`F`/`N`; `C` = m./f.; `X` = alle |
| `f.t` / `f.m` / `f.vo` / `f.pe` | Zeit `PRES IMPF FUT PERF PLUP FUTP`; Modus `IND SUB IMP INF`; `ACTIVE`/`PASSIVE`; Person `'1' '2' '3'` (`'0'` beim Infinitiv) |
| `f.cmp`, `f.dep` | Steigerung `POS COMP SUPER`; Deponens |
| `lemma`, `pos`, `kind` | Anzeigeform der Grundform („dico, dicere, dixi, dictum“), Wortart des Wörterbucheintrags, Whitaker-Kennung (Verben: `TRANS`, `INTRANS`, `TO_BE`, `TO_BEING`, `IMPERS`, `DEP` …; Pronomen: `REL`, `INTERR` …) |
| `de`, `en` | Bedeutungen, Deutsch (kann fehlen) und Englisch |
| `isSum`, `tack` | Form von *esse*; angehängtes *-que / -ne / -ve* |

Sonderfälle:
- `VPAR` mit `t: 'FUT'` und `vo: 'PASSIVE'` ist die nd-Form (Gerundiv).
- `VPAR` mit `t: 'FUT'` und `vo: 'ACTIVE'` ist das PFA.
- `SUPINE` im `ACC` ist Supinum I, im `ABL` Supinum II.

## Token (ein Element von `s.toks` mit `w`)

| Feld | Bedeutung |
|---|---|
| `w`, `R`, `best` | Wort, Lesarten, beste Engine-Punktzahl |
| `adj`, `ch`, `over` | Arbeits-Punktzahl je Lesart, gewählte Lesart (Index), Wahl des Nutzers |
| `i` | Index unter den Wörtern des Satzes |
| `seg` | Abschnitt zwischen `, : ; ( ) – —` |
| `cl` | Nummer des Gliedsatzes (von der Subjunktion oder dem Relativpronomen bis zum ersten finiten Verb), 0 = Hauptsatz |
| `gov` | `{i, cs}`: Das Wort wird von der Präposition an Wortindex `i` regiert. |
| `aa` | Am Partizip des Ablativus absolutus: Wortindex des zugehörigen Nomens |
| `isSubj` | Wortindex des Prädikats, dessen Subjekt dieses Wort ist |

## decide(): Mechanik

Die Regeln stehen als nummerierte Kommentarblöcke in der Reihenfolge, in der sie im Code laufen: `0`, `1a`, `1`, `1c`, `1d`, `1h`, `1f`, `1i`, `1j`, `1b`, `1g`, `1e`, `2` (mit `2-1`), `2b`, `2b'`, „Gliedsätze markieren“, `2c`, `2d`, `2e`, `2f`, `3`, `3b` bis `3g`, `4`, `4b`, `5` (a, b, c). `grep -n "    // [0-9]" app/app.js` listet sie auf.

Neu seit Sitzung 2 (11.12.2026), jeweils mit Beispiel im Kommentar:
- `0` 1./2. Person nur in direkter Rede. `1a`/`1d` Supinum II nur nach Adjektiv, Supinum I nach Verb der Bewegung (setzt `t.sup`, `t.supV`, `t.supA`).
- `1e`–`1h` relativer Satzanschluss im Genitiv, *ita* = so, Pronomen vor Präposition als Attribut, *coepi* nur Perfekt.
- `1i` *nihilo minus* = dennoch. `1j` PPP eines intransitiven Verbs ist meist ein anderes Wort (Strafe `pen(k)`).
- `2-1` neben finitem *esse* bekommt das Akkusativ-PPP eine Strafe (*esset ventum*).
- `2b'` *cum* vor Ablativ als Subjunktion. `2c` Subjektwahl: `INFGOV`, `infSeg` (Nomen eines AcI-Abschnitts), `weakGen` (Genitiv nur Notkandidat), Adjektiv kein zweites Objekt.
- `2f` Pronomen im Ablativ ohne Bezugswort = Adverb. `3g` Dativ des Zwecks (`t.dfin`). `4b` Objekt eines abhängigen Infinitivs.
- `5` Kongruenz nach der Fallentscheidung: a) Attribut folgt Nomen, b) Nomen folgt Pronomen mit eindeutigem Fall, c) Adjektiv vor Nomen: bestes übereinstimmendes Paar (nicht bei Genitiv).
- `readingsOf()`: *uter* + *-que* wird zu einer Lesart *uterque* zusammengefasst.

- **`prov(t)`** liefert die derzeit beste Lesart. Spätere Regeln sehen die Änderungen früherer Regeln, die **Reihenfolge zählt** also.
- **`near(t, cond, d)`** liefert die Indizes der Lesarten, die `cond` erfüllen und deren Engine-Punktzahl `sc` höchstens `d` über `t.best` liegt. `near` misst an `sc`, nicht an `adj`.
- **`agree(a, b)`**: gleiche Zahl, verträgliches Geschlecht (`C` und `X` sind dabei großzügig). **`agreeStrict`**: m. oder f. passt nicht zu einem Neutrum.
- **Übliche Abzüge:** −0,3 für eine Neigung, bis −1,5 für eine klare Regel. −3 schlägt fast alles, siehe Regel `1c` zu *obviam*.
- Nach den Regeln folgen die Auswahl und die Hinweise, über `add(titel, text)` nach `s.notes`.

## unsure(): „Bitte prüfen“

Gemeldet wird ein Wort, wenn eine andere Lesart in der Arbeits-Punktzahl nahe an der gewählten liegt:
- `UNSURE = 0.3` allgemein
- `UNSURE_CASE = 0.1`, wenn sich nur der Fall unterscheidet

Nicht gemeldet werden:
- Wörter mit `gov` oder `aa` (der Fall ist geklärt)
- Präpositionen
- Relativ- und Fragepronomen
- ein Attribut neben einem passenden Nomen
- Abl. oder Dat., solange kein Verb des Gebens oder Sagens im Satz steht (`GIVE`)

Es erscheinen höchstens 2 Hinweise, die knappsten zuerst. Den Text liefert `diffWhy()`.

## BG-7-Abgleich: matchB7() und markB7()

`matchB7` sucht den Buchsatz mit der größten Wortüberschneidung. Ein Treffer braucht:
- mindestens 3 verschiedene Wörter
- mindestens 75 % der eingegebenen Wörter im Buchsatz, bei kurzen Eingaben strenger

Jedes abweichende Wort muss eine Schreibvariante sein: ähnlich (Levenshtein ≤ 2 ab 6 Buchstaben, sonst ≤ 1) **und** `sameForm`, also mit gleicher Bestimmung. Ein unbekanntes Wort zählt als Tippfehler.

`whole` bedeutet, dass die Eingabe mindestens 85 % der Wörter des Buchsatzes abdeckt.

`markB7` sucht Teile, die mit `;` enden, zusammen mit dem nächsten Teil. Mehrere Teiltreffer auf denselben Buchsatz hintereinander wertet es zusammen. 77,10 „Quid ergo?“ hat nur 2 Wörter und wird deshalb nie erkannt. Das ist gewollt.

## translate.js

`translate(s)` arbeitet in nummerierten Kommentarblöcken:

| Block | Aufgabe | Ergebnis |
|---|---|---|
| `1` | Gliedsätze abgrenzen | |
| `2` | Ablativus absolutus | eigener Gliedsatz, Typ `aa` |
| `3a` | NcI | „Man sagte, dass …“ |
| `3` | AcI | Typ `aci`; zwei Infinitive mit et/que → zweiter Teil als `co2` mit „und“ |
| `3b` | zwei Prädikate | beigeordnete Hauptsätze, Typ `co` |
| `3c` | Participium coniunctum mit eigenen Satzgliedern | Relativsatz `{type: 'rel', pc: true}` |
| `3d` | Bezugswort von Relativsätzen | nach Zahl und Geschlecht |
| `3e` | Art eines Gliedsatzes im Konjunktiv nach dem übergeordneten Verb | `c.mode`: `irr` (si/nisi + Impf./Plpf., setzt auch `clauses[0].irr`), `fear` (Verben des Fürchtens), `sollen` (Verben des Bittens/Befehlens; Relativsatz nach *mittere*), `ind` (konsekutiv nach *ita/tantus…* oder nach *efficere…*: „dass“ + Indikativ); final: `c.final = true` mit „damit“. Dazu `c.conjWord` (deutsche Subjunktion), `c.negate` (Verneinung), `c.zu` (zu-Infinitiv statt Gliedsatz) |
| `4` | Phrasen bilden, dann `renderClause(c)` für jeden Teilsatz | Wortstellung: Verb an zweiter Stelle oder am Ende |

Satztypen (`c.type`): `main`, `sub`, `rel`, `aa`, `aci`, `co`. Zusätzliche Kennzeichen am Teilsatz:
- `co2`: zweiter AcI, mit „und“ angehängt
- `pc`: Partizip als Relativsatz
- `nci`
- `impers`: unpersönlich, *nuntiatum est*
- `hasAci`: der Teilsatz regiert einen AcI (für Dativ beim unpersönlichen Passiv)
- `aaAct`: Abl. abs. wird aktiv übersetzt („nachdem er dies erfahren hatte“, Liste `AAACT`); Wert ist das Subjektpronomen
- `gv`: übergeordnetes Verb eines Gliedsatzes (für `c.mode`)

In `renderClause(c)` (Reihenfolge der wichtigsten Schritte):
- Subjektwahl `subjI`/`subj2`; danach `manP`/`agentI`: unpersönliches Passiv intransitiver Verben (`IMPPASS`, Wörterbuchart INTRANS) wird aktiv mit „man“, mit *a/ab* + Person wird der Urheber Subjekt. Bei „alles“ (*omnia*) als Subjekt Verb im Singular.
- Verbgruppe (`vparts`): `ADJPPP` (*parati erant* = waren bereit), `DUALAUX`/`auxSein` (Perfekt mit „sein“ ohne Akkusativobjekt, `accObj()`), `INTRG` (andere Bedeutung ohne Objekt: *vincere* = siegen), `aciPast()`/`histPres()` (Zeitverschiebung im AcI und historisches Präsens), `cumSense()` (*cum* = als/da/obwohl, Listen `CUM_*`).
- Satzglieder: `np(h, gc, opt)` baut die Nominalgruppe. `opt.bare` ('mass' für Stoffnomen aus `MASS`, 'all' nach *sine*) lässt den Artikel weg, `opt.kein` macht nach Verneinung „kein“ daraus; `opt.indef`, `opt.noArt`.
- Apposition: `appOf[h]` = `{ nm, ti, ap }` (Namenskette, Titel aus `APPN` davor, Apposition zwischen Kommas), `appOther` sind die verbrauchten Wörter, `fullName(h)` setzt die Kette zusammen.
- zu-Gruppen (`zuInfs`, `zg`, `zuForm`): zu-Infinitiv nach Nicht-Modalverben; Präposition: `pcase` (Fall), `MOTIONV`/`motionCl()`/`dirAcc()` (Richtung: „nach Gergovia“, „nach Hause“), `RIVER()` (Flüsse mit Artikel).
- Wortstellung: Verbzweitstellung nach Adverb im Vorfeld; Konjunktionen (und, aber, denn, oder, sondern, doch) zählen nicht.

Deutsche Formen:
- `nounForm`, `adjForm`, `verbInfo` (unbekannte Verben werden über `weak()` schwach gebeugt), `presForm`, `pastForm`, `cmpForm`, `zuInf`
- Grundlage sind `G.n` und `G.v` aus `data.json`.

Tabellen am Anfang:
- `PREP`: Präposition → deutsche Präposition + Fall-Index (0 Nom, 1 Gen, 2 Dat, 3 Akk)
- `SUBJ`: Subjunktion → deutsches Wort, abhängig vom Modus
- Verblisten `FEAR`, `ASKV`, `EFFV`, `CONSEC`, `MODAL`, `PREDV`, `SEPV`, `AUX`, `KONJ2`

Tabellen am Ende:
- `GLOSS`: Caesar-Bedeutung statt der ersten Wörterbuch-Bedeutung. Schlüssel `lemma` oder `lemma:WORTART`.
- `NAMES`: Völkernamen
- `IDIOM`: Verb-Lemma → {Objekt-Lemma: deutsches Verb}. Der Wert ersetzt die Verbbedeutung. Mit `!` davor verbraucht er auch das Objektwort: `adiungo: { se: '!sich anschließen' }`, `proficiscor: { obuiam: '!entgegenziehen' }`. Ohne `!` bleibt das Objekt stehen: `gero: { bellum: 'führen' }` → „den Krieg führen“.
- `SUBST` (substantivierte Adjektive), `QUANT`, `DEM`, `POSS`, `ORD`, `TIME`, `SGPL`
- seit Sitzung 2: `DATFIN`/`DATFINV` (Dativ des Zwecks), `ABLOBJ` (Verben mit Ablativ-Objekt), `JUSSV`, `INFV`, `PARTIT` (partitiver Genitiv), `MOTIONV`, `CUM_*`, `MASS`, `INTRG`, `DUALAUX`, `AAACT`, `ADJPPP`, `APPN`, `IMPPASS`, `SUPL`/`SUPF`/`SUPDE`/`CMPL` und `supWord()` (Superlativ und Komparativ: „höchst“, „größt“, „obere“, *superior* bei Zeit = „früher“), `GENFIX` (Genus-Korrektur der Formentabelle: der Teil). In app.js (für `decide()`): `INFGOV`, `MODALV`, `SUPADJ`, `MOTION`.

## data.json

| Schlüssel | Inhalt |
|---|---|
| `v` | Formatversion (1) |
| `I` | Flexionsendungen (1797); das Format steht im Konstruktor von `engine.js` |
| `E` | Wörterbucheinträge (38 189): `[Stämme, Wortart, …, englisch, deutsch]`; Details im Konstruktor von `engine.js` |
| `U` | unregelmäßige Einzelformen (79) |
| `T` | angehängte Wörter wie *-que*, *-ne* (18) |
| `P` | Pronomen-Anhängsel wie *-cumque* (11) |
| `A` | Schreibvarianten und Druckfehler → bekannte Form |
| `G.n` | deutsche Substantive (6693): Wort → `[Geschlecht, Sg. Nom Gen Dat Akk, Pl. Nom Gen Dat Akk]`, optional 10. Feld `1` = Stichwort ist eine Pluralform |
| `G.v` | deutsche Verben (2145): Infinitiv → `[[ich, du, er (Präsens)], Präteritum, Partizip II, Hilfsverb 'h'/'s', abtrennbare Vorsilbe, Imperativ]` |
| `B7` | Buchsätze (503): `[Kapitel, Abschnitt, Latein, Deutsch]`, Kapitel 1–90 |

## Fallen

- **Stille Fehler:** `draftOf()` fängt Fehler aus `translate.js` ab und zeigt dann einfach keine Rohübersetzung. `test/pruefen.js` ruft `LatTranslate` direkt auf und zählt solche Fehler als `Laufzeitfehler`.
- **Satzteilung:** `analyzeText` teilt auch an `;` und nach Abkürzungen wie „Cn.“. `markB7` setzt die Teile für den Buchsatz-Abgleich wieder zusammen. `decide` und `translate` sehen sie aber getrennt.
- **Nur Logik im Test:** Der Harness ist eine Node-VM mit einer DOM-Attrappe und prüft nur die Logik ohne Oberfläche. Änderungen an `index.html`, am CSS oder an `renderSentence()` musst du im Browser prüfen.
- **Cache:** Der Service Worker liefert aus dem Cache. Geräte behalten alte Dateien, bis sich `CACHE` in `sw.js` ändert.
- **Einzeldatei:** `einzeldatei/` wird aus `app/` gebaut und nicht automatisch nachgezogen. Nach Änderungen an `app/` neu bauen (`node test/einzeldatei.js --pdf`) und testen. Die Vorschau der iOS-Dateien-App führt kein JavaScript aus; dort ist nur die vorberechnete Lesefassung sichtbar. `test/einzeldatei.js` ersetzt einen Satz im Hilfe-Text von `index.html` und bricht ab, wenn er sich geändert hat.

## Testwerkzeuge (test/)

| Befehl | Zweck |
|---|---|
| `node test/pruefen.js [--referenz]` | Gesamtprüfung mit Vergleich gegen `test/referenz/`; `--referenz` speichert den aktuellen Stand |
| `node test/run.js [saetze\|kontrolle\|blind2\|blindN]` | Testsätze mit APP (Rohübersetzung), PRÜFEN, BG7, SOLL (Muster) |
| `node test/lesarten.js "Satz"` | alle Lesarten je Wort mit Arbeits-Punktzahl, gewählte mit `*`, dazu `(gov i)` und `(aa i)` |
| `node test/messen.js [datei]` | nur die Wortüberschneidung, optional je Satz in eine Datei |
| `node test/b7check.js` | Buchsatz-Erkennung mit Beispielen für richtige Treffer und für abgewandelte Sätze |
| `node test/fehlwoerter.js` | Wörter der Rohübersetzung, die in der Buchübersetzung kaum vorkommen: Kandidaten für `GLOSS` |
| `node test/unsicher.js` | Statistik der „Bitte prüfen“-Hinweise über BG 7 |
| `node test/einzeldatei.js [--pdf]` | baut `einzeldatei/Latein-offline.html` (App + Lesefassung), `Caesar-Buch7-Lesefassung.html` und mit `--pdf` die PDF |
| `node test/einzeldatei-test.js [ordner]` | prüft die Einzeldatei in Chromium über `file://`: ohne JavaScript (wie die iOS-Dateien-App), ohne CSS, mit JavaScript; optional Screenshots in den Ordner |
| `xvfb-run -a /usr/bin/python3.12 test/einzeldatei-webkit.py [ordner]` | dieselben Prüfungen in WebKit (Safari-Engine); braucht `apt-get install gir1.2-webkit2-4.1 python3-gi python3-gi-cairo python3-cairo xvfb xauth` |

Testsätze stehen in `saetze.js`, `kontrolle.js`, `blind2.js`, `blind3.js` und `blind4.js`, je Eintrag `[Latein, Musterübersetzung]`. Alle außer `blind4.js` wurden schon zum Verbessern benutzt. `pruefen.js` prüft alle fünf gegen `test/referenz/`.

**Wortüberschneidung** ist der F1-Wert der Inhaltswörter (ohne Stoppwörter, ab 3 Buchstaben, verglichen über die ersten 5 Buchstaben) zwischen Rohübersetzung und Buchübersetzung, gemittelt über alle 503 Sätze. Die Buchübersetzung ist frei formuliert, 100 % sind also unerreichbar. Schwankungen um ±0,1 Prozentpunkte sind Rauschen.
