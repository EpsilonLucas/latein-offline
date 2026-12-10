# Stand

Nach jeder Arbeitssitzung fortschreiben: Messwerte, Verlauf, Arbeitsliste. Die aktuellen Zahlen stehen immer in `test/referenz/kennzahlen.txt`.

## Messwerte

| Datum | Wortüberschneidung BG 7 | Buchsätze erkannt | Blindtest (gut / mittel / schlecht) |
|---|---|---|---|
| 10.12.2026, Ausgangsversion | 42,4 % | – | 22 eigene Testsätze: 6 / 3 / 13 |
| 10.12.2026, nach der Überarbeitung | 46,1 % | 502 / 503 | `kontrolle.js` (18): ca. 7 / 4 / 7 · `blind2.js` (10): 4 / 2 / 4 |
| 10.12.2026, Artifact-Version `1796933371-3cb5`, Cache v10 | 46,3 % | 502 / 503 | `blind3.js` (18), Ausgangszahl vor Sitzung 2: **5 / 8 / 5** |

Hinweise zu den Zahlen:
- `kontrolle.js` und `blind2.js` liefen je einmal blind. Danach wurden sie teilweise zum Verbessern benutzt, ihre heutigen Ausgaben sind also besser als die Blindzahl.
- Von 503 Buchsätzen haben 28 eine Überschneidung unter 0,25 und 84 eine von mindestens 0,6.
- „Bitte prüfen“ erscheint im Schnitt 1,0-mal pro Buchsatz. 206 von 503 Sätzen haben keinen Hinweis.

## Verlauf

### 10.12.2026 (Claude, Sitzung mit Louis)

**BG-7-Abgleich**
- Abgewandelte Sätze bekommen keine Buchübersetzung mehr. Abweichende Wörter müssen dieselbe Form sein (`sameForm`).

**Rohübersetzung, neu oder verbessert**
- Irrealis; *ne* nach Verben des Fürchtens
- *ut*-Sätze: „sollen“, zu-Infinitiv, „um … zu“, „damit“, „so dass“
- nd-Form + *esse* („muss … werden“); *ad* + nd-Form; Genitiv + *causa*
- NcI; Partizip als Relativsatz
- Relativpronomen beziehen sich nach Zahl und Geschlecht auf ihr Nomen
- Komparativ-Adverb; *quam* nach Komparativ; historisches Präsens
- deutsche Endungen („der Gesandte“, „den Remern“)
- Tabellen für Caesar-Bedeutungen (`GLOSS`), Völkernamen (`NAMES`) und Redewendungen (`IDIOM`)

**Weitere Änderungen**
- neue Zeile „Bitte prüfen“ (`unsure()`)
- Sätze werden auch ohne Leerzeichen nach dem Punkt getrennt („legit.Si“)
- Ablativus absolutus nimmt das nächstgelegene Nomen; *se* ist im AcI Subjekt

**Nach Louis' eigenem Test**
- Eine Präposition regiert ihr Nomen auch über ein Genitiv-Attribut hinweg (*de Caesaris adventu*).
- Das Supinum II gilt nur nach einem Adjektiv.
- *obviam* + Dativ wird zu „entgegen“.
- Eigennamen stehen im richtigen Genitiv („des Vercingetorix“, „Caesars“).

**Ordner**
- `D:\latein-offline` angelegt, mit `test/pruefen.js`, Referenz und Anleitung.

## Bekannte Schwächen (Arbeitsliste)

Jeweils ein Beispielsatz mit der heutigen Ausgabe. Am wichtigsten für Louis sind Fehler, die in Caesar-Sätzen häufig vorkommen.

1. **Zeitverhältnis in AcI und indirekter Rede nach einem Verb in der Vergangenheit**
   - *Equites nostri, cum hostes fugere vidissent, …* → „… dass die Feinde **fliehen**“ (richtig: flohen)
   - *Caesar cognovit Gallos frumentum in oppidum comportavisse.* → „… zusammengetragen **haben**“ (richtig: hatten bzw. hätten)
   - *… respondit se diem ad deliberandum sumpturum esse.* → „… dass er den Tag zum Überlegen nehmen **wird**“ (richtig: werde bzw. würde)
2. **Bestimmter Artikel überall:** „ohne **die** Nahrung“, „**das** Getreide“, „um **die** Hilfe zu …“. Latein hat keinen Artikel, im Deutschen fehlt er hier oft oder ist unbestimmt.
3. **Doppelter Dativ**
   - *… ne Romanis usui esset.* → „damit er mit den Römern dem Gebrauch nicht war“ (richtig: damit sie den Römern nicht von Nutzen sei)
4. **Subjekt bei Modalverb + Infinitiv Passiv**
   - *Nisi auxilium mittetur, oppidum non diutius defendi poterit.* → „Wenn die Hilfe nicht geschickt werden wird, wird **er die Stadt** nicht länger verteidigt werden können.“
   - Zwei Fehler: *oppidum* bleibt Akkusativ, und *mittetur* wird zu „geschickt werden wird“ statt „geschickt wird“.
5. **Supinum I nach einem Verb der Bewegung**
   - *Legati ad Caesarem venerunt auxilium rogatum.* → „Die Gesandten kamen zu Caesar die gefragte Hilfe.“
   - *rogatum* wird als PPP gelesen.
6. **Adjektivisches Partizip nach esse**
   - *Milites ad pugnandum parati erant.* → „… waren zum Kämpfen bereitet worden“ (richtig: bereit)
7. **Unbekannte Eigennamen und Apposition**
   - *Gallos ab Aquitanis Garumna flumen dividit.* → „Er teilt die Gallier von aus Aquitanien stammend Garumna den Fluss.“ (richtig: Der Fluss Garonne trennt die Gallier von den Aquitaniern.)
8. **Sinnrichtung von *cum* + Konjunktiv:** Es wird immer „als“. Kausal („weil“) oder konzessiv („obwohl“) erkennt die App nicht.
   - *Galli, cum oppidum defendere non possent, noctu fugerunt.* → „… als sie die Stadt nicht verteidigen konnten“
9. **Wortwahl:** Die erste Wörterbuch-Bedeutung passt oft nicht.
   - *peto* → „erstreben“ statt „erbitten“
   - *trans* → „über“ statt „jenseits“

   Kandidaten findet `node test/fehlwoerter.js`.
10. **Pronomen:** er/sie/es passt nicht zum Bezugswort („damit **er** …“ bei *oppidum*).
11. **Lange Buchsätze** mit vielen Gliedsätzen bleiben oft unverständlich (siehe die niedrigsten Werte in `test/referenz/bg7.txt`).
12. *77,10 „Quid ergo?“* wird nicht als Buchsatz erkannt. Das ist gewollt, weil ein Treffer mindestens 3 Wörter braucht.
