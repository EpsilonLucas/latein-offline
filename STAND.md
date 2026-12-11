# Stand

Nach jeder Arbeitssitzung fortschreiben: Messwerte, Verlauf, Arbeitsliste. Die aktuellen Zahlen stehen immer in `test/referenz/kennzahlen.txt`.

## Messwerte

| Datum | Wortüberschneidung BG 7 | Buchsätze erkannt | Blindtest (gut / mittel / schlecht) |
|---|---|---|---|
| 10.12.2026, Ausgangsversion | 42,4 % | – | 22 eigene Testsätze: 6 / 3 / 13 |
| 10.12.2026, nach der Überarbeitung | 46,1 % | 502 / 503 | `kontrolle.js` (18): ca. 7 / 4 / 7 · `blind2.js` (10): 4 / 2 / 4 |
| 10.12.2026, Artifact-Version `1796933371-3cb5`, Cache v10 | 46,3 % | 502 / 503 | `blind3.js` (18), Ausgangszahl vor Sitzung 2: **5 / 8 / 5** |
| 11.12.2026, nach Sitzung 2; neues Artifact auf Lucas' Konto (Version `1796967665-6832`, Cache v11), das Artifact auf Louis' Konto noch auf v10 | 49,5 % (49,52) | 502 / 503 | `blind4.js` (16), neuer Blindtest am Ende: **10 / 4 / 2** |

Hinweise zu den Zahlen:
- `kontrolle.js`, `blind2.js` und `blind3.js` liefen je einmal blind. Danach wurden sie zum Verbessern benutzt, ihre heutigen Ausgaben sind also besser als die Blindzahl. `blind4.js` ist der aktuelle Blindtest; aus ihm wurde noch nichts abgeleitet.
- blind3 (5/8/5 von 18) und blind4 (10/4/2 von 16) sind verschiedene Sätze. Die Zahlen zeigen die Richtung, sind aber kein exakter Vergleich: Wer 16 neue Sätze schreibt, wählt unbewusst Bauweisen, die er kennt.
- Von 503 Buchsätzen haben 28 eine Überschneidung unter 0,25 und 84 eine von mindestens 0,6 (Stand 10.12.); nach Sitzung 2: 22 unter 0,25 und 110 ab 0,6.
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

### 11.12.2026 (Claude, Sitzung 2, Cloud, nachts)

**Bericht an Louis**

Was jetzt geht (Beispiele, alle neu in dieser Sitzung):
- *Legati ad Caesarem venerunt auxilium rogatum.* → „Die Gesandten kamen zu Caesar, um Hilfe zu erbitten.“ (vorher „… die gefragte Hilfe“)
- *Ne Romanis usui esset, pontem rescidit.* → „Damit er den Römern nicht von Nutzen war, riss er die Brücke ab.“
- *Caesar cognovit Gallos frumentum in oppidum comportavisse.* → „Caesar erfuhr, dass die Gallier Getreide in die Stadt zusammengetragen hatten.“
- *Galli, cum oppidum defendere non possent, noctu fugerunt.* → „Die Gallier flohen bei Nacht, da sie die Stadt nicht verteidigen konnten.“ (mit Prüfhinweis zu *cum*)
- *Pugnatur una omnibus in partibus.* → „Man kämpft … in allen Teilen“; *in summo monte* → „auf dem höchsten Berg“; *Lucius Fabius, centurio legionis* → „Lucius Fabius, der Zenturio der Legion“; *Omnia parata erant* → „Alles war bereit“.

Messwerte vorher → nachher: Wortüberschneidung BG 7 46,3 % → 49,5 %; Buchsätze 502/503 → 502/503; Laufzeitfehler 0 → 0. Kein Testsatz wurde schlechter; jede geänderte Zeile ist gelesen (Einzelheiten unten, Nr. 1–25).

Blindtest: Vorher `blind3` 5 gut / 8 mittel / 5 schlecht (18 Sätze). Jetzt neuer `blind4` 10 gut / 4 mittel / 2 schlecht (16 Sätze). Ehrlich: andere Sätze, also nur eine Richtung, kein genauer Vergleich.

Was weiter scheitert:
- Lange Buchsätze bleiben oft unverständlich (Wortsalat bei vielen Gliedsätzen, Ablativen und Partizipien). Der Mittelwert 49,5 % heißt: Gut die Hälfte der Wörter der Musterübersetzung kommt vor, der Satz ist deshalb noch nicht verständlich.
- Apposition mit Genitiv davor (*Celtilli filius, summae potentiae adulescens*) zerfällt; *princeps* wird oft „der Erste“.
- Wortwahl: *peto ab* = „erstreben“ statt „bitten um“, *praesidium* = „Schutz“ statt „Besatzung“, *fines* = „Gebiet“ auch wo „Grenzen“ gemeint ist, *pauci* als Nomen ohne Bedeutung.
- Pronomen: „damit **er** von den Römern nicht genommen wurde“ bei *oppidum* (Nr. 10 unten).
- *aditus* (Zugang) wird als Partizip von *adeo* gelesen.

Veröffentlicht ist nichts: Das Artifact ist unverändert, `app/sw.js` steht weiter auf `latein-offline-v10`. Zum Veröffentlichen erst `CACHE` auf v11 erhöhen (siehe CLAUDE.md).

**Durchgänge**

Je Durchgang eine Fehlerklasse. Messwerte: Wortüberschneidung BG 7 vorher → nachher; Buchsätze und Laufzeitfehler blieben jedes Mal 502/503 und 0.

1. **Supinum** (Welle-1-Patch `supinum`, geprüft und übernommen), 46,3 → 46,5 %
   - Supinum II auf -u nur neben Adjektiven wie *facile, difficile, mirabile* oder *fas/nefas* (Liste `SUPADJ`); sonst gilt das u-Substantiv: *eorum discessu* → „nach dem Abzug“, *iussu Caesaris* → „mit dem Befehl Caesars“, *primo concursu* → „von erstem Ansturm“.
   - Supinum I auf -tum/-sum neben einem Verb der Bewegung (Liste `MOTION`) nennt den Zweck: *Legati ad Caesarem venerunt auxilium rogatum.* → „Die Gesandten kamen zu Caesar, um die Hilfe zu erbitten.“ Ohne Bewegungsverb oder mit Bezugswort bleibt es PPP (*Auxilium rogatum venit.* → „Die gefragte Hilfe kommt.“).
   - Ein von einer Präposition regiertes Wort ist kein finites Verb (*de statu* = vom Stand).
   - 34 BG-7-Sätze geändert, alle gelesen; 8 mit kleinerer Zahl sind gleichwertig oder besser (z. B. 62,3 „vom Ersten zusammenzulaufen“ → „von erstem Ansturm“).
   - Offen: *eo* vor einem Bewegungsverb heißt „dorthin“ (48,1 *magno concursu eo contenderunt* → „mit großen diesemen Ansturm“); *ex eorum concursu* wird nicht von *ex* regiert.

2. **Doppelter Dativ, Dativ beim unpersönlichen Passiv, Ablativ-Objekt** (Welle-1-Patch `dativ`, von Hand eingemischt), 46,49 → 46,54 %
   - Neue Tabellen `DATFIN` (Zweck-Nomen → „zu Hilfe“, „von Nutzen“, „zum Schutz“), `DATFINV`, `ABLOBJ` (careo, egeo, utor, fruor, potior) in translate.js; Regeln 3g und 3h in `decide()`; Regel 2d gilt auch für Partizip + esse (*Gallis nuntiatum est*).
   - *ne Romanis usui esset* → „damit er den Römern nicht von Nutzen war“ (vorher „mit den Römern dem Gebrauch“); *castris praesidio relinquit* → „dem Lager zum Schutz zurück“; *Gallis nuntiatum est Romanos frumento carere* → „Den Galliern wurde gemeldet, dass die Römer das Getreide entbehren“.
   - Dazu: „sich“ eines reflexiven Deponens steht hinter dem Verb: *Hostes oppido potiti sunt.* → „Die Feinde bemächtigten sich der Stadt.“ (vorher „bemächtigten mit der Stadt sich“).
   - 26 BG-7-Sätze geändert, alle gelesen; 6 mit knapp kleinerer Zahl sind gleichwertig oder besser.
   - Offen: *Legati magno numero mittuntur* → „mit dem Großen der Zahl“ (finites Passiv eines Verbs des Schickens drückt den Ablativ zum Dativ; die App kann Personen nicht von Sachen unterscheiden).

3. **Pronomen als Attribut, relativer Satzanschluss, eius/eorum/suus** (Welle-1-Patch `pron-attr`, von Hand eingemischt), 46,54 → 46,72 %
   - Relativer Satzanschluss: *Quibus rebus cognitis* → „Nachdem dies erfahren worden war“ (vorher „die Sachen mit diesen“); *Quo ex oppido* → „aus dieser Stadt“.
   - *eius/eorum* beim Nomen werden Possessiv: *earum fidei* → „ihrer Treue“, *eius adventu* → „bei seiner Ankunft“; *suus* bei Plural-Subjekt → „ihr“, „die Ihren“.
   - Pronomen-Genitive kommen mit in den Abl. abs. (*caede suorum visa* → „nachdem das Gemetzel der Ihren gesehen worden war“); Präposition regiert über *eius/eorum* hinweg (*ex eorum concursu* → „aus ihrem Ansturm“).
   - Das AcI-Subjekt ist kein Attribut (*cognovit eos ad hostes fugisse* → „dass sie zu den Feinden …“, vorher „zu diesen Feinden“); *si/ne qua …* → „irgendein“.
   - 100 BG-7-Sätze geändert, die 35 mit kleinerer Zahl alle gelesen (meist „die Seinen“ → „die Ihren“, „die Sache mit dieser“ → „dies“: besser), die übrigen überflogen; 5 Testsätze in blind3 besser.
   - Offen (laut Umsetzer nicht mit Regeln lösbar ohne Verb-Transitivität in data.json): *Caesar eos ad hostes misit* → „zu diesen Feinden“.

4. **Art des ut/ne-Satzes, Subjekt im Begehrsatz, ne … quidem** (Welle-1-Patch `gliedsatz`, Prüfer-Einwände eingearbeitet), 46,72 → 46,89 %
   - *contendo* mit Richtungsangabe macht den ut/ne-Satz final: *Caesar ad Haeduos contendit, ne socii … opprimerentur* → „…, damit die Verbündeten … nicht …“; ohne Richtung heißt *contendo* „verlangen“.
   - Nach *impero* + Dativ (*hortor* + Akk.) ist die angesprochene Person Subjekt des ut-Satzes: *equitibus imperavit, ut hostes sequerentur* → „befahl den Reitern, die Feinde zu verfolgen“ (vorher „dass die Feinde verfolgen sollten“).
   - Prüfer-Einwand 1 behoben: Hat der ut-Satz schon ein Akkusativ-Objekt, bleibt sein Nomen Subjekt (*legatis imperavit, ut legiones hostem sequerentur* → „dass die Legionen den Feind verfolgen sollten“).
   - Prüfer-Einwand 2 behoben: *constituo/statuo* + Ortsangabe heißt nur mit Objekt „aufstellen“ (final); *in concilio statuunt, ut …* → „beschließen …, dass … sollen“.
   - *ne … quidem* → „nicht einmal“; *ita* ist Adverb „so“ (konsekutives ut).
   - 25 BG-7-Sätze geändert, alle gelesen; die meisten besser (53,4, 62,7, 82,3), 3 lange Wortsalat-Sätze (49,1, 54,2, 75,1) bekommen ein überflüssiges „um“, bleiben aber gleich unbrauchbar.

5. **Modalverb + Infinitiv Passiv, Futur im si-/cum-Satz** (Welle-1-Patch `modal-passiv`, Prüfer-Einwände waren schon eingearbeitet), 46,89 → 46,90 %
   - Ursache: Die Modalverb-Regel in 2c griff nie (unsichtbares Steuerzeichen 0x08 im regulären Ausdruck); Regel 4 machte *defendi* selbst zum Verb des Sagens.
   - *Nisi auxilium mittetur, oppidum non diutius defendi poterit.* → „Wenn die Hilfe nicht geschickt wird, wird die Stadt nicht länger verteidigt werden können.“ (vorher „… geschickt werden wird, wird er die Stadt …“)
   - Futur I im si-/cum-/ubi-/dum-Satz → Präsens, Futur II → Perfekt (*Si hostes venerint* → „Wenn die Feinde gekommen sind“).
   - Abhängiger Infinitiv Passiv nach Modalverb, auch im AcI: „dass die Stadt nicht verteidigt werden kann“.
   - Prüfer-Einwand (intransitiver Infinitiv): *Praesidium diutius resistere non potuit* bleibt „Der Schutz konnte länger nicht Widerstand leisten“.
   - 17 BG-7-Sätze geändert, alle gelesen; die 11 mit kleinerer Zahl sind richtiger (Passiv statt Aktiv: „verändert werden kann“ statt „verändern kann“).

6. **Sinnrichtung von cum + Konjunktiv** (Welle-1-Patch `cum`, Prüfer-Einwände eingearbeitet), 46,90 → 46,94 %
   - `cumSense()` in translate.js liest Signale: *tamen/nihilo minus* im Hauptsatz → „obwohl“; *praesertim cum* → „zumal“; Konj. Präsens/Perfekt → „da“; Verb des Meinens/Fürchtens → „da“; Verneinung → „da“ (unsicher); sonst „als“.
   - *Galli, cum oppidum defendere non possent, noctu fugerunt.* → „Die Gallier flohen bei Nacht, da sie die Stadt nicht verteidigen konnten.“ mit „Bitte prüfen: cum „da“, „als“ oder „obwohl“?“
   - *cum* vor einem Ablativ wird Subjunktion, wenn sonst ein Konjunktiv ohne Grund dastünde (10 BG-7-Sätze neu als Gliedsatz erkannt, z. B. 53,3).
   - Prüfer-Einwand behoben: Nach Verben des Befehlens/Schreibens und nach Doppelpunkt bleibt *cum* Präposition (*Labieno scripsit, cum legione ad se veniret*).
   - Konj. Präsens in indirekter Rede: „da“ wird als unsicher gemeldet; der Hinweis nennt das tatsächlich gefundene Signalwort.
   - 16 BG-7-Sätze geändert, alle gelesen; die 5 kleineren sind „als“ → „da“ bei Meinen/Fürchten (richtiger) oder gleich unbrauchbar (48,3).

7. **Zeitverhältnis im AcI nach Vergangenheit, Zahl von se** (Welle-1-Patch `aci-zeit`, Prüfer-Einwände eingearbeitet), 46,94 → 47,05 %
   - Jeder AcI merkt sich sein regierendes Verb (`gv`); steht es deutsch in der Vergangenheit (auch historisches Präsens, *nuntiatum est*), wird verschoben: Präsens → Präteritum, Perfekt → Plusquamperfekt, Futur → „würde“. Keine Verschiebung nach Verben des Befehlens/Hinderns (`JUSSV`).
   - *Caesar cognovit Gallos frumentum in oppidum comportavisse.* → „… dass die Gallier das Getreide in die Stadt zusammengetragen hatten.“ (vorher „haben“); *respondit se diem … sumpturum esse* → „… nehmen würde“; *cum hostes fugere vidissent* → „dass die Feinde flohen“.
   - *se* als AcI-Subjekt bekommt die Zahl des regierenden Verbs (*putabant se fortiores esse* → „dass sie mutiger waren“).
   - Prüfer-Einwand behoben: „hinzu“ ist abtrennbare Vorsilbe (*Hostes ad castra adierunt.* → „Die Feinde gingen zum Lager hinzu.“ statt „hinzugehten“; „gehinzugeht“ → „hinzugegangen“).
   - 78 BG-7-Sätze geändert; die 27 kleineren gelesen (nur Zeitform verschoben, gleich oder richtiger; 89,1 „sie“ statt „er“ in einem ohnehin unverständlichen Satz); 11 Testsätze besser.

8. **zu-Infinitiv nach Nicht-Modalverben, iubeo + Infinitiv** (Welle-1-Patch `zu-inf`, Umsetzung war abgebrochen; von Hand eingemischt und ergänzt), 47,05 → 47,47 %
   - Ein Infinitiv nach einem Verb, das deutsch kein Modalverb ist (*conor, constituo, coepi, cupio, audeo, consuesco …*, Liste `INFV`), wird zu-Infinitiv mit eigener Gruppe: *castra nostra oppugnare constituerunt* → „beschlossen, das Lager … anzugreifen“ (vorher „setzten das Lager … angreifen fest“).
   - *iubeo/veto + Infinitiv Passiv* → aktiver zu-Infinitiv: *Caesar iussit portas claudi* → „Caesar befahl, die Stadttore zu schließen“; *+ Infinitiv Aktiv* mit Person im Dativ: *milites castra munire iussit* → „befahl den Soldaten, das Lager zu befestigen“; *cogo/prohibeo* mit Akkusativ.
   - Neu dazu: Das Reflexivpronomen steht am Anfang der zu-Gruppe (*castris potiri cupiebant* → „wünschten, sich des Lagers zu bemächtigen“); *coepit* ist Perfekt („begann“, nicht „beginnt“), weil *coepi* defektiv ist.
   - 80 BG-7-Sätze geändert, alle gelesen bzw. überflogen; die 22 kleineren sind fast alle besser lesbar (40,4 „Er befahl Eporedorix …, zwischen den Reitern hin- und herzuwenden“, 64,1, 71,1). 90,7 jetzt wörtlich wie das Buch.

9. **Kongruenz, 1./2. Person nur in direkter Rede, Attribut vor Präposition, Zahlwörter** (Welle-1-Patch `kongruenz`, Umsetzung war abgebrochen; von Hand eingemischt), 47,47 → 48,21 %
   - Regel 0: Caesar erzählt in der 3. Person. Ohne Anzeichen direkter Rede (? ! inquit, ego/tu, eindeutige 1./2. Person) ist eine mehrdeutige Form keine 1./2. Person: *obsides imperavit* → „befahl … die Geiseln“ (vorher „du belagerst“), *Eo cum venisset* → „dorthin“ (vorher „ich gehe“), *reliqui* → „die übrigen“. In BG 7 verschwinden so fast alle „Ich gehe“.
   - Regel 5 (Kongruenz nach der Fallentscheidung): Attribut folgt Fall, Zahl, Geschlecht seines Nomens: *castra nostra oppugnare* → „unser Lager anzugreifen“ (vorher „das Lager die Unseren“).
   - Attribut vor der Präposition: *magno cum periculo* → „mit großer Gefahr“ (vorher „mit dem Großen mit der Gefahr“); *qua de causa* → „aus diesem Grund“.
   - Zahlwörter: *legionem decimam* → „die zehnte Legion“, *quattuor legionibus* → „mit vier Legionen“, *duodecim pedum* → „zwölf Füße“ (vorher „Vierte“, „Zehnte“, „zwölfte“).
   - *eo* vor Komparativ → „umso“, allein stehend → „dorthin“.
   - 167 BG-7-Sätze geändert. Die 54 kleineren alle gelesen: meist gleich oder besser („aus diesem Grund“, „mit großer Gefahr“, „sechs“ statt „der/die/das Sechste“); einige lange Sätze bleiben gleich unbrauchbar, nur anders umgestellt (57,4, 82,3, 86,4). Die übrigen überflogen: deutlich besser. 4 Testsätze besser.
   - Offen: *fundis* (Schleudern) wird jetzt als *fundus* („Boden oder Grund“) statt als 2. Person von *fundo* gelesen – beides falsch, richtig wäre *funda*.

10. **Artikel: Stoffnomen ohne Artikel, „ohne …“, „kein“ nach Verneinung, „die übrigen“** (Welle 2, Schwäche Nr. 2), 48,21 → 48,23 %
   - Stoff- und Abstraktnomen (Liste `MASS`: Getreide, Hilfe, Frieden, Geld, Hoffnung, Beute …) stehen als Objekt im Singular ohne Artikel, wenn nichts sie näher bestimmt (kein Pronomen, Genitiv oder Relativsatz): *pacem dedit* → „gab Frieden“, *ut auxilium peterent* → „um Hilfe zu erstreben“, *frumento carebant* → „entbehrten Getreide“.
   - Steht dazu eine Verneinung, wird daraus „kein“: *cum frumentum in castris non haberent* → „da sie kein Getreide im Lager hatten“ (vorher „das Getreide … nicht hatten“).
   - Nach *sine* nie ein Artikel: *sine imperio* → „ohne Befehl“, *sine duce et sine equitatu* → „ohne Anführer und ohne Reiterei“.
   - *reliquus/ceterus* bekommen den bestimmten Artikel: *reliquis civitatibus* → „den übrigen Stämmen“, *reliqui* → „die Übrigen“ (vorher „übrigen Stämmen“, „übrige“); hinter „alle“: „aus allen übrigen Teilen“.
   - 12 Testsätze und 55 BG-7-Sätze geändert, alle gelesen, alle besser oder gleich. Die „kleineren“ Werte sind Rundung (Artikel zählen nicht zur Überschneidung).
   - Offen: *pars* heißt im Wörterbuch „das Teil“ statt „der Teil“ („das übrige Teil des Tages“).

11. **Wortwahl, Teil 1: Kriegswortschatz und feste Wendungen** (Welle 2, Schwäche Nr. 9), 48,23 → 48,87 %
   - `GLOSS` nach Häufigkeit im Buchtext: *animus* → „Mut“ (vorher „Geist“, der in keinem Buchsatz vorkommt), *multitudo* → „Menge“, *reduco* → „zurückführen“, *exspecto* → „erwarten“, *gero* → „führen“, *confirmo* → „ermutigen“ (*animos confirmare* → „den Mut stärken“).
   - Feste Wendungen: *prima luce* → „bei Tagesanbruch“, *magnis itineribus* → „in Eilmärschen“, *iussu Caesaris* → „auf Befehl Caesars“ (*iniussu* → „ohne Befehl“), *nihilo minus* → „dennoch“ (Regel 1i in app.js: *minus* nach *nihilo* ist Adverb).
   - Maßangabe: *duodecim pedum* → „zwölf Fuß“ (nicht „Füße“).
   - 5 Testsätze und 93 BG-7-Sätze geändert. Die 23 kleineren gelesen: Rundung oder gleichwertig (*eventum pugnae exspectabat* „erwartete“ statt „wartete“; *Dum haec geruntur* „geführt“ statt „getragen“, beides falsch).
   - Rückschritt, bewusst in Kauf genommen: 66,7 *iureiurando confirmari* → „ermutigt“ (vorher „bekräftigt“). Bei Personen als Objekt (5 von 7 Stellen) ist „ermutigen“ richtig; mit AcI müsste es „versichern“ heißen (59,1), das erkennt die App noch nicht.

12. **PPP intransitiver Verben ist meist ein anderes Wort** (Regel 1j in app.js), 48,87 → 48,96 %
   - Intransitive Verben haben kein persönliches Passiv. Ihr PPP gibt es nur unpersönlich (*ventum est*). Jede andere PPP-Form ist fast immer das Verbalnomen auf -us oder ein Adverb: *adventum legionum exspectabat* → „erwartete die Ankunft der Legionen“ (vorher „der Legionen erwartete angekommen“), *conventum indixerunt* → „kündigten die Versammlung an“, *subito* → „plötzlich“ (vorher „herangegangen“). Ebenso das Supinum auf -um ohne Verb der Bewegung.
   - Dazu: *casus* → „Fall“ (vorher „Fallen“), *casu* allein → „zufällig“. Einträge der deutschen Formentabelle mit eingebautem Artikel („den Fall“) werden bereinigt (vorher „diesen den Fall“).
   - 10 BG-7-Sätze geändert, alle gelesen, alle besser oder gleich.
   - Offen: *eventum* (Ausgang) fehlt im Wörterbuch als Nomen; *ventum est* wird noch nicht als „man kam“ übersetzt.

13. **Ortsangaben: Städte, Flüsse, *trans*, *in* + Person** (Welle 2, Teil von Schwäche Nr. 9), 48,96 → 49,00 %
   - Städtename im Akkusativ ohne Präposition bei einem Verb der Bewegung → „nach“: *Romam contenderunt* → „eilten nach Rom“, *Gergoviam pervenit* → „gelangte nach Gergovia“; *domum* → „nach Hause“. Verben der Bewegung: Liste `MOTIONV`, dazu *castra movere* und *iter facere*.
   - Flüsse bekommen den Artikel: „zum Rhein“, „über den Rhein“, „den Liger“ (vorher „zu Rhein“, „über Rhein“).
   - *trans* ohne Verb der Bewegung → „jenseits“ + Genitiv: *hostes trans flumen castra posuisse* → „dass die Feinde jenseits des Flusses das Lager aufgeschlagen hatten“; mit Bewegung bleibt „über“.
   - *in* + Akkusativ einer Person → „gegen“ (*in Caesarem impetum fecerunt* → „gegen Caesar“, vorher „nach Caesar“); bei einem Volk mit Verb der Bewegung → „zu“ (*in Bituriges exercitum reduxit* → „führte das Heer zu den Biturigen zurück“, vorher „in die Biturigen“).
   - Unbekannte Volksnamen auf -e sind schwach maskulin: „die Germanen“ (vorher „die Germane“).
   - 1 Testsatz und 51 BG-7-Sätze geändert, alle gelesen. Die 22 kleineren sind Rundung oder besser („zu den Rutenern“, „gegen die Unseren“).
   - Offen: Apposition (*flumen Ligerim* → „den Fluss den Liger“), *propius Avaricum* → „näher nach Avaricum“.

14. **Deutsches Hilfsverb „sein“ bei Bewegung, Bedeutung ohne Objekt** (Welle 2, Teil von Schwäche Nr. 9), 49,00 → 49,01 %
   - *aufbrechen, eilen, abziehen, heranziehen …* bilden ohne Akkusativobjekt das Perfekt mit „sein“ (Liste `DUALAUX`): *qui Lutetiam profectus erat* → „der nach Lutetia aufgebrochen **war**“ (vorher „hatte“), *cum ad pontem contendisset* → „als er zur Brücke geeilt war“. Mit Objekt bleibt „haben“: *castra moverunt* → „hatten das Lager abgebrochen“.
   - Tabelle `INTRG` statt Einzelfall *vinco*: ohne Objekt *vincere* → „siegen“, *incolere* → „wohnen“ (*Germani trans Rhenum incolunt* → „Die Germanen wohnen jenseits des Rheins“, vorher „bewohnen jenseits“), *exspectare* → „warten“.
   - 1 Testsatz (blind3 2) und 2 BG-7-Sätze geändert, alle besser.

15. **Subjektwahl (Regel 2c): Genitiv ist kein Subjekt-Kandidat, Adjektiv kein zweites Objekt**, 49,01 → 49,01 %
   - Ein Wort, dessen beste Lesart Genitiv ist und dessen Nominativ deutlich schlechter, wird nur Notkandidat: *Iussu Caesaris milites castra muniverunt* → „Die Soldaten befestigten auf Befehl Caesars das Lager“ (vorher „Sie befestigten … die Soldaten das Lager“, weil *Caesaris* als Nom. Pl. Subjekt wurde).
   - Ein Nomen aus einem anderen Abschnitt mit eigenem Infinitiv (AcI) ist kein Subjekt des finiten Verbs, außer das Verb nimmt selbst einen Infinitiv (Liste `INFGOV`).
   - Bei ausdrücklich transitivem Verb zählt ein Adjektiv nicht als zweites Akkusativobjekt (ein Neutrum davor wird dann Objekt, nicht Subjekt): 41,2 „Sie zeigten … das angegriffene Lager“, 61,4 „verteilten sie … alle Legionen“, 56,2 „Denn er meinte dies nicht einmal“.
   - 12 BG-7-Sätze geändert, gelesen: 8 besser, 4 gleich. Erste Fassungen hatten 5 Rückschritte (14,2 AcI, 43,1, 52,2, 58,1, 70,1); die Regel wurde eingeschränkt, bis keiner mehr übrig war.

16. **Genitiv nach fester Zeitangabe gehört zum folgenden Nomen**, 49,01 → 49,01 %
   - Steht ein Genitiv zwischen einer festen Zeitangabe im Ablativ (*prima luce, eo die, media nocte*) und einem Nomen, gehört er zum Nomen: *Prima luce hostium acies a nostris conspecta est* → „Die Schlachtreihe der Feinde wurde bei Tagesanbruch von den Unseren erblickt“ (vorher „beim ersten Licht der Feinde“, nach Nr. 11 fiel „der Feinde“ ganz weg).
   - Ein erster Versuch („jedes Nomen mit Attribut davor ist geschlossen“) brachte 6 Rückschritte, weil Mengenwörter den folgenden Genitiv nehmen (*magno numero militum*); deshalb nur Zeitangaben.
   - 1 Testsatz und 1 BG-7-Satz (40,4 „mit der Anstrengung des Wegs“) geändert, beide besser.

17. **Abl. abs. bei Verben des Erfahrens und Wahrnehmens aktiv** (Welle 2), 49,01 → 49,10 %
   - Bei *cognosco, comperio, intellego, animadverto, video, conspicio, audio …* (Liste `AAACT`) ist der Erfahrende fast immer das Subjekt des Hauptsatzes. Ist das Hauptsatz-Verb aktiv und in der 3. Person, wird der Abl. abs. aktiv mit Pronomen übersetzt: *His rebus cognitis Caesar ad pontem contendit* → „Nachdem er dies erfahren hatte, eilte Caesar zur Brücke“ (vorher „Nachdem dies erfahren worden war“); *Hostibus conspectis milites arma ceperunt* → „Nachdem sie die Feinde erblickt hatten, nahmen die Soldaten die Waffen“.
   - Passiver Hauptsatz (*His rebus cognitis legati missi sunt*) und Verben des Meldens (*re nuntiata*) bleiben passiv, weil dort jemand anderes handelt.
   - 5 Testsätze und 23 BG-7-Sätze geändert, alle besser, keiner mit kleinerer Überschneidung.

18. **Partizip nach *esse* als Adjektiv** (Schwäche Nr. 6), 49,10 → 49,10 %
   - Einige PPP bezeichnen nach *esse* einen Zustand (Liste `ADJPPP`: *paratus* = bereit, *armatus* = bewaffnet, *instructus* = gerüstet). Bei Personen als Subjekt: *Milites ad pugnandum parati erant* → „Die Soldaten waren zum Kämpfen bereit“ (vorher „waren … bereitet worden“). Bei Sachen bleibt das Passiv (*naves paratae sunt* → „wurden bereitet“).
   - 1 Testsatz geändert (kontrolle 12), jetzt wörtlich wie die Musterlösung; BG 7 unverändert.
   - Offen: *Omnia parata erant* → „Sie waren alle bereit“ (richtig: „Alles war bereit“; *omnia* allein wird nicht als „alles“ erkannt).

19. **Apposition und Namensketten** (Schwäche Nr. 7, teilweise), 49,10 → 49,13 %
   - Mehrteilige Personennamen bleiben zusammen und in der richtigen Reihenfolge: *M. Antonius et C. Trebonius legati* → „die Gesandten … Marcus Anton und Gaius Trebonius“ (vorher „Anton und Gaius … Marcus Trebonius“), *C. Antistius Reginus et C. Caninius Rebilus* (83,3), *Minucius Basilus* (90,5).
   - Titel oder Gattungswort direkt neben dem Namen (Liste `APPN`: *flumen, oppidum, legatus, rex, centurio …*) wird vorangestellt: *ad flumen Ligerim* → „zum Fluss Liger“, *C. Trebonium legatum* → „den Legaten Gaius Trebonius“ (vorher „den Gesandten“). Ein Relativsatz zum Titel rückt hinter den Namen: „zum Fluss Liger, der die Biturigen von den Häduern teilte“. Nicht bei Verben mit doppeltem Akkusativ (*Vercingetorigem imperatorem probaverunt* bleibt „als Feldherrn“).
   - Apposition zwischen Kommas bekommt Kommas und den Fall des Namens, ihr Genitiv wandert mit: *Lucius Fabius, centurio legionis, murum ascendit* → „Lucius Fabius, der Zenturio der Legion, steigt die Mauer hinauf“ (vorher „Fabiuser Lucius stieg der Zenturio …“); *Gergoviam, Arvernorum oppidum* → „nach Gergovia, der Stadt der Arverner“. Damit nur echte Appositionen greifen: Name direkt vor dem Komma, gleicher Numerus, Apposition ist das erste Nomen ihres Abschnitts, nicht mit *et/-que* gereiht.
   - Nebenbei: *nach* steht jetzt mit Dativ (vorher Akkusativ, bei Städtenamen ohne Artikel unsichtbar).
   - 16 BG-7-Sätze geändert, gelesen: 14 besser, 2 gleich (5,1, 4,2 nur Kommas). Erste Fassungen verloren Namen oder Attribute (47,7 *Fabius*, 76,4 *Arverno*) und machten Fehlgriffe wie „Lucterius, den Menschen“ und „Viridomarus, der Dank“; die Regel wurde eingeschränkt, bis keiner mehr übrig war.
   - Offen: gereihte Apposition (*Sedulius, dux et princeps Lemovicum*), Beinamen, die das Wörterbuch als Adjektiv liest (*C. Fufium Citam* → „die Rasche“).

20. **Unpersönliches Passiv intransitiver Verben → „man“** (Welle 2, neu aus BG 7), 49,13 → 49,32 %
   - Passiv 3. Sg. eines intransitiven Verbs ohne Subjekt (Liste `IMPPASS`: *pugno, venio, curro, eo, cedo, contendo …* und Wörterbuchart INTRANS) wird aktiv mit „man“: *Pugnatur una omnibus in partibus* → „Man kämpft … in allen Teilen“ (vorher „Er wird … gekämpft“), *Ad castra ventum est* → „Man kam zum Lager“, *huc concurritur* → „man läuft hierher zusammen“, *cum acerrime pugnaretur* → „als man … kämpfte“, *Pugnandum est* → „Man muss kämpfen“.
   - Nicht bei Urheber mit *a/ab* (*ab nostris occurrebatur*) und nicht in zu-Infinitiven („um … zu gehen“ ohne „man“).
   - `decide()` Regel 2-1: Neben einer finiten Form von *esse* (Abstand ≤ 2) bekommt das Akkusativ-PPP eine Strafe von 0,5, wenn dasselbe Partizip auch Nominativ sein kann (*esset ventum*, *ventum est*). Ein erster Versuch, den Nominativ zu bevorzugen, machte aus *defessi erant* ein Deponens-Partizip (Rückschritt in blind2 3); die Strafe auf den Akkusativ hat diese Wirkung nicht.
   - 11 BG-7-Sätze geändert: 10 besser, 61,1 gleich schlecht („die Ahnungslosen das erhobene Wetter“ statt „erhoben das Wetter“, beides falsch für *erat coorta tempestas*).
   - Offen: *Eo cum esset ventum* (61,1): der Gliedsatz wird falsch abgegrenzt, *ventum* landet im Hauptsatz. *Summa vi ab utrisque contenditur* (70,1): *summa* wird Subjekt statt Attribut zu *vi*.

21. **Verbzweitstellung nach Adverb im Vorfeld**, 49,32 → 49,32 %
   - Steht ein Adverb wie *tum, itaque, igitur* vorn, rückt das finite Verb vor das Subjekt: *Tum Caesar ab concilio discessit* → „Dann ging Caesar von der Versammlung weg“ (vorher „Dann Caesar ging“). Konjunktionen (*und, aber, denn, oder, sondern, doch*) besetzen das Vorfeld nicht: „Aber Caesar ging …“.
   - 14 BG-7-Sätze geändert, alle nur in der Wortstellung, alle besser (Überschneidung gleich; „kleiner“ ist Rundung).

22. **Superlativ, Komparativ, *idem*, Genus „der Teil“** (Wortformen, Teil von Schwäche Nr. 9), 49,32 → 49,44 %
   - Adjektive, die selbst Superlative sind (Tabelle `SUPL`: *summus, proximus, infimus, extremus, ultimus …*), bekommen kein „sehr“ mehr: *in summo monte* → „auf dem höchsten Berg“ (vorher „auf dem sehr höchsteren Berg“, 20-mal in BG 7), *proxima nocte* → „in der nächsten Nacht“.
   - Unregelmäßige deutsche Superlative werden echte Superlative (`SUPDE`): *maximam partem* → „den größten Teil“. Sonst bleibt der Elativ: *altissimo monte* → „auf einem sehr hohen Berg“, *fortissimi* → „sehr tapfer“.
   - Komparative von *superus, inferus, exter* (`CMPL`): „der oberen Stelle“, „der untere Teil“, „die äußeren Befestigungen“ (vorher „obenere“, „untenere“, „auswärtigere“); *superior* bei Zeitwörtern → „früher“: *superioribus diebus* → „an den früheren Tagen“. Die Superlativ-Tabelle gilt für *posterus* nur in der Superlativform: *postero die* bleibt „am folgenden Tag“ (ein erster Versuch machte daraus „am letzten Tag“).
   - *idem* als Attribut: „in denselben Teil“, „an demselben Tag“ (vorher „ins derselbe Teil“, „am derselben“); als Pronomen „dasselbe“ statt „dasselben“.
   - Genus-Korrektur `GENFIX`: „der Teil“ statt „das Teil“ (22 Stellen in BG 7).
   - 81 BG-7-Sätze geändert, Wort für Wort gelesen, alle besser. Die „kleinere Überschneidung“ in 31 Sätzen kommt von „sehr“, das in der Musterübersetzung vorkommt und jetzt fehlt („die höchste Menge“ statt „die sehr höchstere Menge“).

23. **Kongruenz Adjektiv vor Nomen, *uterque*, Urheber im unpersönlichen Passiv**, 49,44 → 49,46 %
   - `decide()` Regel 5c: Steht ein Adjektiv direkt vor seinem Nomen und passt keine der beiden gewählten Lesarten zur anderen, gewinnt das beste übereinstimmende Paar (je höchstens 1,5 schlechter): *Magna vi hostes castra oppugnant* → „Die Feinde greifen mit großer Kraft das Lager an“ (vorher „Die Großen greifen der Kraft …“). Nicht, wenn das Nomen Genitiv ist (*principes civitatis*: ein erster Versuch machte daraus „die ersten Stämme“).
   - *uterque* wird nicht mehr als *uter* + *-que* („und welcher von beiden“) gelesen: *utrique* → „beide“, *utraque ex parte* → „von jeder Seite“, *utrisque copiis* → „den beiden Truppen“.
   - Unpersönliches Passiv mit Urheber (*a/ab* + Person): der Urheber wird Subjekt des Aktivsatzes: *Summa vi ab utrisque contenditur* → „Beide eilen mit höchster Kraft“ (vorher „Die Höchstere wird der Kraft von welcher von beiden geeilt“), *Ab nostris acriter pugnatum est* → „Die Unseren kämpften heftig“. Nicht in Sätzen, die ihr Subjekt mit dem vorigen teilen (16,3 verlor sonst „von den Unseren“).
   - 19 BG-7-Sätze geändert, alle besser oder gleich. 2,3 „Dann gingen alle von der Versammlung weg“ (vorher „Dann ging man von allen …“, kleinere Überschneidung, weil *ab omnibus* eigentlich zum Abl. abs. gehört; inhaltlich gleichwertig).
   - Offen: *contendo* heißt hier „kämpfen“, nicht „eilen“; die Wahl hängt am Zusammenhang (mit Ziel = eilen).

24. **Prädikatsadjektiv neben *esse*, Wortwahl *fortis*, *Belgae***, 49,46 → 49,46 %
   - Ein Adjektiv direkt neben einer finiten Form von *esse*, das hinter seinem Nomen steht und kein Nomen hinter sich hat, ist Prädikat, nicht Attribut: *Galli fortissimi sunt* → „Die Gallier sind sehr tapfer“ (vorher „Die sehr mutigen Gallier sind“), *Oppidum magnum est* → „Die Stadt ist groß“. Wie bisher beim Komparativ (*murus altior erat*). Nicht bei Mengen- und Pronominaladjektiven (*Hostes multi erant*) und nicht, wenn ein Nomen folgt (*erat magna multitudo*).
   - Superlativ als Prädikat: Elativ „sehr tapfer“, echte Superlative „am größten“.
   - GLOSS *fortis* = „tapfer“ (Schulbedeutung, vorher „mutig“); *Belgae* = „Belgier“ (vorher „Belger“).
   - 1 Testsatz (blind3 10 „tapferer“, wie die Musterlösung) und 1 BG-7-Satz geändert, beide besser.
   - Offen: *Erat magna multitudo* → „Die große Menge war“ (richtig: „Es gab eine große Menge“, existenzielles *esse*).

25. ***omnia* = „alles“, *ea quae* = „das, was“**, 49,46 → 49,52 %
   - *omnia* ohne Nomen (Neutrum Plural) heißt „alles“ und ist nie Prädikatsadjektiv; als Subjekt steht das deutsche Verb im Singular: *Omnia parata erant* → „Alles war bereit“ (vorher „Sie waren alle bereit“), *Caesar omnia administrat* → „Caesar führt alles aus“.
   - Nach „alles“ und nach *ea/haec* (Neutrum Plural ohne Nomen) heißt das Relativpronomen „was“: *omnia, quae imperaverat* → „alles, was …“, *huc ea quae paraverant conferunt* → „sie trugen das, was … hatten, hierher zusammen“ (vorher „sie, die bereitet hatten“).
   - 11 BG-7-Sätze geändert, alle besser oder gleich.
   - Offen: Im Relativsatz fehlt oft das Subjekt („das, was bereitet hatten“), weil *quae* als Nominativ gewählt wird; *haec omnia* → „diese alles“ statt „dies alles“.

26. **Einzeldatei für die Apple-Dateien-App** (Wunsch von Louis, kein Übersetzungsfehler)
   - Problem: Die Vorschau der iOS-Dateien-App (Quick Look) zeigt HTML an, führt aber kein JavaScript aus (Quellen: Apple Developer Forums, Thread 659292; hostsmith.net, „Open HTML file on iPhone“). Eine Datei, die erst mit JavaScript etwas anzeigt, bleibt dort leer bzw. bei „Lädt …“.
   - Lösung: `node test/einzeldatei.js --pdf` baut in `einzeldatei/`:
     - `Latein-offline.html` (8,7 MB): oben eine statische **Lesefassung** von Buch 7 (jeder Satz mit Wortanalyse der App, Hinweisen, Übersetzung; Kapitelliste; Wortschatz A–Z), darunter die ganze App in einem `<template>` mit Wörterbuch im `<script id="lat-data">`. Läuft JavaScript, ersetzt ein Startskript die Lesefassung durch die App. Ohne JavaScript bleibt das `<template>` unsichtbar.
     - `Caesar-Buch7-Lesefassung.html` (2,6 MB): nur die Lesefassung, ohne Skript.
     - `Caesar-Buch7-Lesefassung.pdf` (8 MB, 2087 Seiten im Handyformat 100 × 178 mm, mit Kapitel-Links): dieselbe Lesefassung als Absicherung, PDF zeigt die Dateien-App immer an.
   - Die Lesefassung ist ohne CSS als Tabelle je Satz lesbar (Wort | Bedeutung | Bestimmung | Grundform); mit CSS sieht sie aus wie die App. Ersatzfarben für Safari vor iOS 17.5 (kein `light-dark()`).
   - `app.js`: nur `LatDebug.tiles()` neu (Wortzeile wie in der Oberfläche, für das Build-Skript). Keine Ausgabe der App geändert (`pruefen.js`: 0 Testsätze, 0 BG-7-Sätze geändert).
   - Geprüft über `file://` in Chromium (`node test/einzeldatei-test.js`: ohne JavaScript, ohne CSS, Dunkelmodus, mit JavaScript ohne Netz) und in WebKit, der Safari-Engine (`test/einzeldatei-webkit.py` mit WebKitGTK 2.52: ohne Skripte der Seite wie Quick Look, und mit JavaScript). Alle Prüfpunkte ok. **Nicht geprüft:** echtes iPhone; die Vorschau selbst (Ladezeit bei 8,7 MB) bleibt ein Restrisiko, deshalb gibt es die kleine HTML-Datei und die PDF.
   - Grenze: Eigene Sätze analysieren geht in der Dateien-Vorschau mit keiner Datei, nur wo JavaScript läuft (Web-App vom Home-Bildschirm, Browser am Computer).
   - Nach jeder Änderung an `app/` die Dateien neu bauen und testen, sonst zeigen sie den alten Stand.

27. **Neues Artifact auf Lucas' Konto** (11.12.2026, auf Lucas' Wunsch)
   - Das Artifact „Latein offline“ aus CLAUDE.md (slug `49eaa2fd-…`) liegt auf Louis' Konto und war aus dieser Sitzung nicht erreichbar (`get_artifact`: not found). Deshalb ein neues Artifact mit allen Dateien aus `app/`: slug `641ff9ad-331a-49b4-93c8-56927ab62b4b`, Link https://claude.ai/artifact/DN6zVQLSWep7z8VguBLrM8, Version `1796967665-6832`. Es ist zunächst nur für den Besitzer sichtbar; teilen geht über das Teilen-Menü auf claude.ai.
   - `sw.js`: Cache `latein-offline-v10` → `v11`.
   - Im Artifact-Viewer geprüft: Wörterbuch lädt, Beispielsätze werden analysiert, Reiter Caesar Buch 7 geht. Status „Nur online (Vorschau)“: Artifacts erlauben keinen Service Worker, offline geht im Artifact nicht (dafür `einzeldatei/`).
   - Das Artifact auf Louis' Konto zeigt weiter den Stand von Sitzung 1 (Cache v10).

28. **Offline auf dem iPhone über GitHub Pages** (11.12.2026, auf Lucas' Wunsch)
   - Weder die Dateien-Vorschau (kein JavaScript) noch das Claude-Artifact (kein Service Worker) können offline übersetzen. Deshalb liegt `app/` jetzt unter https://epsilonlucas.github.io/latein-offline/ (Workflow `.github/workflows/pages.yml`, veröffentlicht nur `app/`). Dort läuft der Service Worker: einmal mit Internet öffnen, warten auf „Offline bereit ✓“, Teilen → „Zum Home-Bildschirm“, danach geht die App im Flugmodus.
   - Dafür hat Lucas das Repo öffentlich gemacht und Pages auf „GitHub Actions“ gestellt.
   - Geprüft in Chromium gegen die echte Adresse: lädt, „Offline bereit ✓“, nach Netz-aus und Neuladen übersetzt sie weiter. Nicht auf einem iPhone geprüft.
   - Aktualisieren: Pushes aus Claude-Sitzungen starten den Workflow nicht von selbst. Nach Änderungen an `app/` den Workflow per „Run workflow“ starten (oder `gh api -X POST repos/EpsilonLucas/latein-offline/actions/workflows/pages.yml/dispatches -f ref=main`), dabei wie beim Artifact die Cache-Version in `sw.js` erhöhen.

## Bekannte Schwächen (Arbeitsliste)

Jeweils ein Beispielsatz mit der heutigen Ausgabe (Stand 11.12.2026, nach Sitzung 2). Am wichtigsten für Louis sind Fehler, die in Caesar-Sätzen häufig vorkommen.

Erledigt in Sitzung 2 (bleiben als Prüfsätze in `kontrolle.js`/`blind3.js`):
- ~~Zeitverhältnis im AcI~~ (Nr. 7): „… dass die Feinde flohen“, „… zusammengetragen hatten“, „… nehmen würde“.
- ~~Doppelter Dativ~~ (Nr. 2): „damit er den Römern nicht von Nutzen war“.
- ~~Modalverb + Infinitiv Passiv~~ (Nr. 5): „wird die Stadt nicht länger verteidigt werden können“.
- ~~Supinum I~~ (Nr. 1): „um Hilfe zu erbitten“.
- ~~Partizip nach esse~~ (Nr. 18): „waren zum Kämpfen bereit“.

Offen:

1. **Bestimmter Artikel** (weitgehend erledigt, Nr. 10): Stoffnomen, „ohne …“, „kein“ gehen. Unbestimmter Artikel fehlt weiter: „auf dem sehr hohen Berg“ statt „auf einem sehr hohen Berg“, „Die große Menge war“ statt „Es gab eine große Menge“ (existenzielles *esse*).
2. **Eigennamen und Apposition** (teilweise, Nr. 19):
   - *Gallos ab Aquitanis Garumna flumen dividit.* → „Er teilt die Gallier von aus Aquitanien stammend Garumna den Fluss.“ (*Garumna* unbekannt, Subjekt nicht erkannt)
   - Genitiv vor der Apposition: *Vercingetorix, Celtilli filius, summae potentiae adulescens* → „die Celtillus der Sohn die höchsten Mächte der junger Mann“.
   - *princeps* wird als Adjektiv „der Erste“ gelesen (*Litaviccus, princeps Haeduorum* → „Erster Litaviccus der Häduer“).
3. **Sinnrichtung von *cum*** (teilweise, Nr. 6): „da“/„als“/„obwohl“ werden geraten und unter „Bitte prüfen“ gezeigt. Der Zusammenhang entscheidet; mit Regeln nur Anhaltspunkte (*tamen* → konzessiv).
4. **Wortwahl** (teilweise, Nr. 11, 22, 24):
   - *peto ab* → „erstrebten Frieden von Caesar“ (richtig: „baten Caesar um Frieden“)
   - *praesidium* → „Schutz“ (Besatzung), *fines* → „Gebiet“ auch für „Grenzen“, *contendo* → „eilen“ auch wo „kämpfen“ gemeint ist
   - *pauci* als Nomen ohne deutsche Bedeutung („[only a small … people]“)
   - Kandidaten findet `node test/fehlwoerter.js`.
5. **Falsche Lesart bei Homographen:** *aditus* (Zugang) wird als PPP von *adeo* gelesen, *extremi* als Nomen „die Nachhut“ statt Adjektiv, *eadem nocte* wird Subjekt („Dieselbe brach …“).
6. **Relativsatz ohne Subjekt:** *huc ea quae paraverant conferunt* → „das, was bereitet hatten“ (*quae* als Nominativ gewählt, „sie“ fehlt).
7. **Pronomen:** er/sie/es passt nicht zum Bezugswort: *Oppidum, ne a Romanis caperetur, incenderunt.* → „damit **er** von den Römern nicht genommen wurde“. Begründung, warum offen: Das Subjekt des Gliedsatzes ist im Latein nicht ausgedrückt; welches Nomen gemeint ist, zeigt nur der Sinn. Eine Regel „nimm das letzte Nomen gleichen Numerus“ wäre bei Caesar oft falsch (Subjekt des Hauptsatzes). Machbar wäre: Genus übernehmen, wenn genau ein passendes Nomen im Satz steht. Noch nicht umgesetzt.
8. **Lange Buchsätze** mit vielen Gliedsätzen bleiben oft unverständlich (siehe die niedrigsten Werte in `test/referenz/bg7.txt`). Mit Regeln nur schrittweise lösbar: Jede einzelne Fehlerklasse oben verbessert sie ein wenig; ein Satz mit fünf Gliedsätzen ist erst verständlich, wenn alle fünf Teile stimmen.
9. **Gliedsatzgrenzen:** *Eo cum esset ventum* (61,1): *ventum* landet im Hauptsatz, weil der *cum*-Satz erst bei *cum* beginnt und *Eo* davor steht.
10. *77,10 „Quid ergo?“* wird nicht als Buchsatz erkannt. Das ist gewollt, weil ein Treffer mindestens 3 Wörter braucht.
