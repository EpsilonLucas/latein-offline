// dritter Blindtest (10.12.2026). Musterübersetzungen geschrieben, bevor die App die Sätze gesehen hat.
// Einmal blind gelaufen: 5 gut, 8 mittel, 5 schlecht (Bewertung je Satz als Kommentar).
// Seit dem 11.12.2026 kein Blindtest mehr: In Sitzung 2 wurden aus diesen Sätzen Korrekturen abgeleitet (Supinum, Dativ,
// cum, Zeitverhältnis, Subjektwahl, Artikel u. a.). Blind gemessen wird jetzt mit blind4.js.
// 1–9: abgewandelte BG-7-Sätze (Vorlage in Klammern), 10–18: neue Sätze mit Caesars Wortschatz.
module.exports = [
  // 5,7 Bituriges eorum discessu statim cum Arvernis iunguntur.
  ['Aedui eorum discessu statim cum Romanis iuncti sunt.', 'Nach ihrem Abzug verbündeten sich die Häduer sofort mit den Römern.'],  // blind: schlecht: eorum discessu wird zu „deren … wegzugehen“ (Supinum statt Nomen), Satz unverständlich
  // 18,3 Quibus rebus cognitis media nocte silentio profectus ad hostium castra mane pervenit.
  ['Quibus rebus cognitis Labienus media nocte cum legionibus profectus prima luce ad oppidum hostium pervenit.', 'Nachdem Labienus dies erfahren hatte, brach er um Mitternacht mit den Legionen auf und gelangte bei Tagesanbruch zur Stadt der Feinde.'],  // blind: mittel: Quibus rebus = „die Sachen mit diesen“ (relativer Anschluss nicht erkannt), „aufgebrochen hatte“ statt „war“
  // 70,7 Vercingetorix iubet portas claudi, ne castra nudentur.
  ['Caesar iussit portas claudi, ne hostes in oppidum irrumperent.', 'Caesar ließ die Tore schließen, damit die Feinde nicht in die Stadt eindrangen.'],  // blind: gut: Sinn richtig („befahl, dass die Tore geschlossen werden, damit … nicht einbrachen“)
  // 51,4 Vercingetorix ab radicibus collis suos intra munitiones reduxit.
  ['Labienus, cum hostes appropinquare vidisset, suos intra munitiones reduxit.', 'Als Labienus gesehen hatte, dass die Feinde sich näherten, führte er seine Leute hinter die Befestigungen zurück.'],  // blind: mittel: „dass die Feinde sich nähern“ (Zeitverhältnis), reduxit nur „brachte“
  // 64,1 Ipse imperat reliquis civitatibus obsides diemque ei rei constituit.
  ['Caesar reliquis civitatibus obsides imperavit, quod earum fidei non confidebat.', 'Caesar verlangte von den übrigen Stämmen Geiseln, weil er ihrer Treue nicht traute.'],  // blind: schlecht: obsides als Verb gelesen („Caesar belagerst … befehlen“), unverständlich
  // 62,1 Prima luce et nostri omnes erant transportati, et hostium acies cernebatur.
  ['Prima luce hostium acies a nostris conspecta est.', 'Bei Tagesanbruch wurde die Schlachtreihe der Feinde von den Unseren erblickt.'],  // blind: mittel: hostium hängt an luce („beim ersten Licht der Feinde“)
  // 88,5 Conspicati ex oppido caedem et fugam suorum desperata salute copias a munitionibus reducunt.
  ['Galli caede suorum visa copias in oppidum reduxerunt.', 'Als die Gallier das Gemetzel unter ihren Leuten gesehen hatten, führten sie die Truppen in die Stadt zurück.'],  // blind: mittel: suorum hängt an Galli („Die Gallier der Seinen“), sonst Sinn erkennbar
  // 40,3 Fratres Litavicci cum comprehendi iussisset, paulo ante reperit ad hostes fugisse.
  ['Cum Caesar legatos comprehendi iussisset, cognovit eos ad hostes fugisse.', 'Als Caesar befohlen hatte, die Gesandten festzunehmen, erfuhr er, dass sie zu den Feinden geflohen waren.'],  // blind: mittel: „geflohen sind“ statt „waren“, „zu diesen Feinden“
  // 35,6 Vercingetorix re cognita, ne contra suam voluntatem dimicare cogeretur, magnis itineribus antecessit.
  ['Caesar re cognita, ne hostes flumen transirent, magnis itineribus ad pontem contendit.', 'Nachdem Caesar davon erfahren hatte, eilte er in Eilmärschen zur Brücke, damit die Feinde den Fluss nicht überschritten.'],  // blind: schlecht: ne-Satz wird Inhalt von cognita („erfahren …, dass die Feinde … nicht überschritten“), magnis itineribus = „mit den großen Wegen“
  ['Hostes, quod se fortiores esse putabant, castra nostra oppugnare constituerunt.', 'Weil die Feinde glaubten, sie seien tapferer, beschlossen sie, unser Lager anzugreifen.'],  // blind: schlecht: „setzten das Lager die Unseren angreifen fest“, „dass sie mutiger ist“
  ['Caesar legionem decimam in colle collocavit et equitibus imperavit, ut hostes sequerentur.', 'Caesar stellte die zehnte Legion auf dem Hügel auf und befahl den Reitern, die Feinde zu verfolgen.'],  // blind: mittel: hostes als Subjekt des ut-Satzes („dass die Feinde verfolgen sollten“)
  ['Gallis nuntiatum est Romanos frumento carere.', 'Den Galliern wurde gemeldet, dass die Römer kein Getreide hätten.'],  // blind: schlecht: „Mit den Galliern wurde gemeldet“, „mit dem Getreide entbehren“
  ['Milites, qui in castris relicti erant, magno cum periculo vallum defenderunt.', 'Die Soldaten, die im Lager zurückgelassen worden waren, verteidigten den Wall unter großer Gefahr.'],  // blind: mittel: magno cum periculo = „mit dem Großen mit der Gefahr“, Rest richtig
  ['Dux, ut hostes terreret, omnes copias in aciem eduxit.', 'Um die Feinde zu erschrecken, führte der Anführer alle Truppen in Schlachtordnung hinaus.'],  // blind: gut: richtig
  ['Cum nostri flumen transissent, hostes in silvas fugerunt.', 'Als die Unseren den Fluss überquert hatten, flohen die Feinde in die Wälder.'],  // blind: gut: richtig
  ['Obsidibus traditis Caesar Aeduis pacem dedit.', 'Nachdem die Geiseln übergeben worden waren, gewährte Caesar den Häduern Frieden.'],  // blind: gut: richtig (nur „den Frieden“)
  ['Vercingetorix suos hortatus est, ut fortiter pugnarent.', 'Vercingetorix ermahnte die Seinen, tapfer zu kämpfen.'],  // blind: gut: richtig
  ['Romani, cum frumentum in castris non haberent, ab Aeduis auxilium petiverunt.', 'Weil die Römer kein Getreide im Lager hatten, baten sie die Häduer um Hilfe.'],  // blind: mittel: peto = „erstrebten“, cum = „als“ statt „weil“
];
