// vierter Blindtest (11.12.2026). Musterübersetzungen geschrieben, bevor die App die Sätze gesehen hat.
// Einmal blind gelaufen: 10 gut, 4 mittel, 2 schlecht (Bewertung je Satz als Kommentar).
// 1–8: abgewandelte BG-7-Sätze (Vorlage in Klammern), 9–16: neue Sätze mit Caesars Wortschatz.
module.exports = [
  // 4,1 Simili ratione ibi Vercingetorix, Celtilli filius, Arvernus, summae potentiae adulescens, ... convocatis suis clientibus facile incendit.
  ['Vercingetorix, Celtilli filius, summae potentiae adulescens, suos ad arma vocavit.', 'Vercingetorix, der Sohn des Celtillus, ein junger Mann von höchster Macht, rief seine Leute zu den Waffen.'],  // blind: schlecht: Apposition zerfällt („die Celtillus der Sohn die höchsten Mächte der junger Mann“), nur der Kern „rief die Seinen zu den Waffen“ stimmt
  // 11,1 Altero die cum ad oppidum Senonum Vellaunodunum venisset, ...
  ['Labienus tertio die ad oppidum Parisiorum pervenit.', 'Labienus gelangte am dritten Tag zur Stadt der Parisier.'],  // blind: gut: richtig (Präsens „gelangt“, mit Prüfhinweis)
  // 67,2 Pugnatur una omnibus in partibus.
  ['Diu atque acriter in colle pugnatum est.', 'Lange und heftig wurde auf dem Hügel gekämpft.'],  // blind: gut: „Man kämpfte lange und heftig auf dem Hügel“
  // 26,1 Omnia experti Galli, quod res nulla successerat, postero die consilium ceperunt ex oppido profugere ...
  ['Galli, cum omnia frustra temptavissent, ex oppido profugere constituerunt.', 'Als die Gallier alles vergeblich versucht hatten, beschlossen sie, aus der Stadt zu fliehen.'],  // blind: gut: richtig, nur Gliedsatz hinten
  // 36,1 ... perspecto urbis situ, quae posita in altissimo monte omnes aditus difficiles habebat ...
  ['Oppidum in altissimo monte positum erat, itaque omnes aditus difficiles erant.', 'Die Stadt lag auf einem sehr hohen Berg, deshalb waren alle Zugänge schwierig.'],  // blind: schlecht: aditus als Partizip von adeo („waren sie alle die Schweren hinzugegangen worden“), erster Teil „war gesetzt worden“
  // 50,4 Marcus Petronius, eiusdem legionis centurio, cum portas excidere conatus esset, ...
  ['Titus Labienus legatus, cum hostes castra oppugnarent, cohortes ex castris eduxit.', 'Als die Feinde das Lager angriffen, führte der Legat Titus Labienus die Kohorten aus dem Lager.'],  // blind: gut: richtig
  // 88,3 Sedulius, dux et princeps Lemovicum, occiditur; Vercassivellaunus Arvernus vivus in fuga comprehenditur.
  ['Litaviccus, princeps Haeduorum, cum paucis suis in fuga comprehensus est.', 'Litaviccus, ein führender Mann der Häduer, wurde mit wenigen seiner Leute auf der Flucht ergriffen.'],  // blind: mittel: princeps als Adjektiv („Erster Litaviccus der Häduer“), Rest richtig
  // 62,1 Prima luce et nostri omnes erant transportati, et hostium acies cernebatur.
  ['Prima luce nostri flumen transierunt et hostium aciem conspexerunt.', 'Bei Tagesanbruch überquerten die Unseren den Fluss und erblickten die Schlachtreihe der Feinde.'],  // blind: gut: richtig
  ['Caesar maximam partem copiarum in hibernis reliquit.', 'Caesar ließ den größten Teil der Truppen im Winterlager zurück.'],  // blind: gut: richtig („in den Winterlagern“)
  ['Hostes, quod nostros paucos esse viderant, castra oppugnare coeperunt.', 'Weil die Feinde gesehen hatten, dass die Unseren wenige waren, begannen sie, das Lager anzugreifen.'],  // blind: mittel: pauci ohne deutsche Bedeutung („unsere [only a small … people] waren“), Rest richtig
  ['Legati ab Haeduis missi pacem a Caesare petiverunt.', 'Die von den Häduern geschickten Gesandten baten Caesar um Frieden.'],  // blind: mittel: peto ab = „erstrebten Frieden von Caesar“ statt „baten um“, Sinn erkennbar
  ['Eo die milites, qui frumentatum ierant, a Gallis circumventi sunt.', 'An diesem Tag wurden die Soldaten, die zum Getreideholen gegangen waren, von den Galliern umzingelt.'],  // blind: gut: richtig
  ['Nuntiatum est Caesari Germanos Rhenum transisse.', 'Caesar wurde gemeldet, dass die Germanen den Rhein überschritten hätten.'],  // blind: gut: richtig (Indikativ „hatten“)
  ['Galli magno clamore ad munitiones contenderunt, sed a nostris repulsi sunt.', 'Die Gallier eilten mit großem Geschrei zu den Befestigungen, wurden aber von den Unseren zurückgeschlagen.'],  // blind: gut: richtig, nur „aber wurden“ statt „wurden aber“
  ['Caesar, ne hostes in provinciam irrumperent, praesidia in finibus collocavit.', 'Damit die Feinde nicht in die Provinz einfielen, stellte Caesar an den Grenzen Besatzungen auf.'],  // blind: mittel: praesidia = „die Schutze“, fines = „im Gebiet“, Satzbau richtig
  ['Omnibus rebus comparatis exercitum in fines Biturigum duxit.', 'Nachdem alles vorbereitet worden war, führte er das Heer in das Gebiet der Biturigen.'],  // blind: gut: richtig („alle Sachen“)
];
