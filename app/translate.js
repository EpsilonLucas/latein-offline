// Rohuebersetzung Latein -> Deutsch: baut aus den gewaehlten Lesarten einen deutschen Satz.
// Regelbasiert und bewusst einfach: Artikel + Fall, Verbformen, Wortstellung (Verb an 2. Stelle / am Ende),
// Gliedsaetze, Relativsaetze, AcI und Ablativus absolutus. Ergebnis ist ein Entwurf, keine fertige Uebersetzung.
(function (root) {
  'use strict';
  let G = { n: {}, v: {} };
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/j/g, 'i').replace(/v/g, 'u');
  const lemOf = (r) => norm(r.lemma.split(/[,\s]/)[0]);

  // ---------- Deutsche Formen ----------
  const CI = { NOM: 0, GEN: 1, DAT: 2, ACC: 3 };
  const ART = { M: ['der', 'des', 'dem', 'den'], F: ['die', 'der', 'der', 'die'], N: ['das', 'des', 'dem', 'das'], P: ['die', 'der', 'den', 'die'] };
  const INDEF = { M: ['ein', 'eines', 'einem', 'einen'], F: ['eine', 'einer', 'einer', 'eine'], N: ['ein', 'eines', 'einem', 'ein'] };
  const DERW = { M: ['er', 'es', 'em', 'en'], F: ['e', 'er', 'er', 'e'], N: ['es', 'es', 'em', 'es'], P: ['e', 'er', 'en', 'e'] };
  const EINW = { M: ['', 'es', 'em', 'en'], F: ['e', 'er', 'er', 'e'], N: ['', 'es', 'em', ''], P: ['e', 'er', 'en', 'e'] };
  const REL = { M: ['der', 'dessen', 'dem', 'den'], F: ['die', 'deren', 'der', 'die'], N: ['das', 'dessen', 'dem', 'das'], P: ['die', 'deren', 'denen', 'die'] };
  const PERS = {
    '1S': ['ich', 'meiner', 'mir', 'mich'], '2S': ['du', 'deiner', 'dir', 'dich'], '1P': ['wir', 'unser', 'uns', 'uns'], '2P': ['ihr', 'euer', 'euch', 'euch'],
    M: ['er', 'seiner', 'ihm', 'ihn'], F: ['sie', 'ihrer', 'ihr', 'sie'], N: ['es', 'seiner', 'ihm', 'es'], P: ['sie', 'ihrer', 'ihnen', 'sie']
  };
  const REFL = { '1S': 'mich', '2S': 'dich', '1P': 'uns', '2P': 'euch' };
  const AUX = {
    sein: { p: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'], t: ['war', 'warst', 'war', 'waren', 'wart', 'waren'], k: ['wäre', 'wärst', 'wäre', 'wären', 'wärt', 'wären'] },
    haben: { p: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'], t: ['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten'], k: ['hätte', 'hättest', 'hätte', 'hätten', 'hättet', 'hätten'] },
    werden: { p: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'], t: ['wurde', 'wurdest', 'wurde', 'wurden', 'wurdet', 'wurden'], k: ['würde', 'würdest', 'würde', 'würden', 'würdet', 'würden'] },
    muessen: { p: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'], t: ['musste', 'musstest', 'musste', 'mussten', 'musstet', 'mussten'], k: ['müsste', 'müsstest', 'müsste', 'müssten', 'müsstet', 'müssten'] },
    sollen: { p: ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'], t: ['sollte', 'solltest', 'sollte', 'sollten', 'solltet', 'sollten'], k: ['sollte', 'solltest', 'sollte', 'sollten', 'solltet', 'sollten'] }
  };
  // Verbgruppen, die den Gliedsatz bestimmen
  const FEAR = /^(timeo|metuo|uereor|pertimesco)$/;                       // ne = dass, ut = dass nicht
  const ASKV = /^(impero|rogo|peto|postulo|hortor|cohortor|adhortor|moneo|admoneo|persuadeo|oro|mando|precor|suadeo|obsecro|obtestor|edico|praecipio|constituo|statuo|decerno)$/;   // ut = dass ... sollen
  // Verben des Verbietens: ne = dass (ohne nicht), interdicit omnibus, ne quemquam interficiant = verbietet allen, jemanden zu toeten
  const VETO = /^(interdico)$/;
  const EFFV = /^(efficio|curo|impetro|contendo|perficio|fio|accido|euenio|consequor)$/;   // ut = dass (Indikativ)
  // Verben, deren Inhalt statt im ut-Satz auch als Akkusativobjekt oder Infinitiv stehen kann (Regel 3e-2)
  const CONTV = /^(peto|postulo|impero|mando|praecipio|constituo|statuo|decerno|curo|efficio|perficio|impetro|consequor)$/;
  // Verben mit konkreter Bedeutung bei Ortsangabe (Regel 3e-1): constituere = beschliessen / aufstellen (sub colle constituit, ut ...)
  const PLACEV = /^(constituo|statuo)$/;
  // Verben der Bewegung (wie MOTION in app.js, dazu fuehren und fliehen) fuer Ortsangaben: Romam contendere = nach Rom eilen,
  // trans Rhenum traducere = über den Rhein führen, in Bituriges reducere = zu den Biturigen zurückführen
  const MOTIONV = /^(uenio|aduenio|conuenio|peruenio|deuenio|eo|abeo|adeo|exeo|redeo|prodeo|transeo|proficiscor|contendo|curro|accurro|concurro|discedo|egredior|progredior|procedo|propero|festino|reuertor|reuerto|mitto|dimitto|praemitto|remitto|submitto|summitto|emitto|duco|adduco|deduco|educo|perduco|reduco|traduco|transduco|fugio|confugio|perfugio|refugio|traicio|transporto|transfero|moueo|pergo)$/;
  const CONSEC = /^(ita|sic|tam|tantus|talis|tot|adeo|tantopere)$/;      // im Hauptsatz: ut = so dass
  // Verben, von denen ein Infinitiv abhaengt (im AcI ist dieses Verb das Praedikat); coepi steht im Woerterbuch als coepio
  const MODAL = /^(uolo|nolo|malo|possum|debeo|cupio|soleo|audeo|coepi|coepio|incipio|instituo|consuesco|desino|desisto|studeo|conor|tempto|nequeo|queo|statuo|constituo|decerno|uideor)$/;
  // Davon sind im Deutschen nur diese Modalverben (bzw. "lassen"): reiner Infinitiv am Satzende (uincere uolunt = wollen siegen).
  // sino, patior (lassen, zulassen) stehen mit AcI: civitatem deficere patiatur = zulasse, dass der Stamm abfaellt; kein zu-Infinitiv.
  const MODDE = /^(possum|uolo|nolo|malo|debeo|queo|nequeo|sino|patior)$/;
  // Deutsche Verben, die den zu-Infinitiv in den Satz nehmen (kein Komma): die zu kaempfen pflegten, festzustehen schien
  const COH = /^(pflegen|scheinen)$/;
  // zu-Infinitiv: Nach jedem anderen Verb verlangt das Deutsche "zu" (castra oppugnare constituerunt = beschlossen, das Lager
  // anzugreifen). Hier die deutsche Bedeutung dieser Verben in der Fuegung mit Infinitiv; die erste Woerterbuch-Bedeutung passt
  // dann oft nicht (constituo = festsetzen, instituo = einrichten, cogo = sammeln, contendo = spannen).
  const INFV = {
    coepio: 'beginnen', incipio: 'beginnen', instituo: 'beginnen', constituo: 'beschließen', statuo: 'beschließen', decerno: 'beschließen',
    conor: 'versuchen', tempto: 'versuchen', audeo: 'wagen', soleo: 'pflegen', consuesco: 'pflegen', cupio: 'wünschen', studeo: 'sich bemühen',
    desino: 'aufhören', desisto: 'aufhören', cogo: 'zwingen', prohibeo: 'hindern', iubeo: 'befehlen', impero: 'befehlen', ueto: 'verbieten', contendo: 'sich beeilen',
    paro: 'sich vorbereiten', apparo: 'sich vorbereiten', recuso: 'sich weigern', dubito: 'zögern', propero: 'sich beeilen', maturo: 'sich beeilen', festino: 'sich beeilen'
  };
  // Person, der etwas befohlen wird / die gezwungen wird (Akkusativ vor dem Infinitiv Aktiv), deutscher Fall:
  // iubeo, veto + Dativ (milites castra munire iussit = befahl den Soldaten, das Lager zu befestigen); cogo, prohibeo + Akkusativ
  const PERSV = { iubeo: 2, impero: 2, ueto: 2, cogo: 3, prohibeo: 3 };
  // iubeo/veto + Infinitiv Passiv (Sache als Subjekt): deutsch aktiver zu-Infinitiv (portas claudi iubet = befiehlt, die Tore zu schliessen)
  const JUSS = /^(iubeo|impero|ueto)$/;
  // Nomen als Objekt, das selbst einen zu-Infinitiv regiert; es bleibt beim Verb im Satz:
  // consilium capit equitatum dimittere = er fasst den Plan, die Reiterei fortzuschicken
  const INFN = /^(consilium)$/;
  const PREDV = /^(probo|appello|creo|deligo|habeo|duco|puto|existimo|iudico|declaro|nomino|uoco|eligo|reddo|instituo|designo|facio)$/;   // doppelter Akkusativ: "als"
  // Verben des Befehlens, Erlaubens, Verbietens, Zwingens und Wollens: ihr AcI/Infinitiv ist das Gewollte, kein Bericht ueber eine
  // Tatsache, und wird deshalb nach Vergangenheit NICHT ins Praeteritum verschoben (iussit portas claudi, siehe 3f)
  const JUSSV = /^(iubeo|ueto|patior|sino|cogo|prohibeo|permitto|concedo|impero|postulo|uolo|nolo|malo|cupio|opto|decerno|constituo|statuo)$/;
  const SEPV = /^(deicio|depello|expello|pello|repello|prohibeo|libero|priuo|abstineo|excedo|discedo|decedo|egredior|deturbo|expugno|arceo|eicio)$/;   // Abl. = "von"
  // trennbare Vorsilben deutscher Verben (laengere vor kuerzeren). Doppelte Vorsilben aus zwei Teilen dieser Liste (hin+zu,
  // her+vor, um+her) trennt verbInfo() schrittweise ab; hier stehen nur die, deren zweiter Teil nicht immer trennbar ist (ueber, unter)
  // oder allein keine Vorsilbe ist (da-, empor)
  const SEP = ['zurück', 'zusammen', 'hinzu', 'hinüber', 'herüber', 'hinunter', 'herunter', 'vorüber', 'davon', 'dazu', 'empor', 'heran', 'herauf', 'heraus', 'herbei', 'herum', 'hinauf', 'hinaus', 'hinein', 'hinab', 'herab', 'voran', 'vorbei', 'voraus', 'weiter', 'entgegen', 'fort', 'weg', 'los', 'nach', 'mit', 'vor', 'auf', 'aus', 'ein', 'ab', 'an', 'bei', 'zu', 'her', 'hin', 'dar', 'um'];
  const INSEP = /^(be|ge|er|ver|zer|ent|emp|miss)/;
  const KONJ2 = {
    haben: AUX.haben.k, sein: AUX.sein.k, können: ['könnte', 'könntest', 'könnte', 'könnten', 'könntet', 'könnten'], müssen: AUX.muessen.k,
    wollen: ['wollte', 'wolltest', 'wollte', 'wollten', 'wolltet', 'wollten'], dürfen: ['dürfte', 'dürftest', 'dürfte', 'dürften', 'dürftet', 'dürften'], sollen: AUX.sollen.k
  };
  const pidx = (pe, n) => (pe === '1' ? 0 : pe === '2' ? 1 : 2) + (n === 'P' ? 3 : 0);

  function guessGender(w) {
    if (/(ung|heit|keit|schaft|ion|tät|ik|ei|ur|enz|anz|e|in)$/.test(w)) return 'F';
    if (/(chen|lein|um|ment|tum|nis|ma)$/.test(w)) return 'N';
    return 'M';
  }
  function nounInfo(word) {
    const m0 = G.n[word];
    // Genus-Korrekturen der Formentabelle: der Teil (pars), nicht das Teil
    const m = m0 && GENFIX[word] ? [GENFIX[word], ...m0.slice(1)] : m0;
    // einige Eintraege der Formentabelle tragen den Artikel mit ("der Fall", "den Fall"): Artikel abschneiden, np setzt ihn selbst
    if (m) return { g: m[0], f: m.slice(1, 9).map((x) => (typeof x === 'string' ? x.replace(/^(der|die|das|den|dem|des) /, '') : x)), pl: m[9] === 1 };
    return { g: guessGender(word), f: null, pl: false };
  }
  // Substantivierte Adjektive werden wie Adjektive gebeugt: der Gesandte, die Gesandten, ein Gesandter
  const SUBADJ = /^(Gesandt|Abgesandt|Verwandt|Verbündet|Bekannt|Gefangen|Angehörig|Vertraut|Verwundet|Abtrünnig)er$/;
  // Substantiv im deutschen Fall (gc: 0-3) und Zahl; art wie bei adjForm (nur fuer substantivierte Adjektive)
  function nounForm(word, gc, num, art) {
    if (/\s/.test(word)) return word;
    if (SUBADJ.test(word)) return cap(adjForm(word.slice(0, -2).toLowerCase(), gc, 'M', num, art || 'def'));
    const ni = nounInfo(word);
    // unbekanntes Wort: Dativ Plural bekommt -n (den Galliern, den Remern)
    if (!ni.f) return word + (num === 'P' && gc === 2 && /(e|er|el)$/.test(word) ? 'n' : '');
    if (ni.pl) return ni.f[4 + gc] || word;
    return ni.f[(num === 'P' ? 4 : 0) + gc] || word;
  }
  function adjStem(a) { return a.replace(/^(ander|jed|manch|solch|welch)er$/, '$1').replace(/([^aeiouäöüy])el$/, '$1l').replace(/(au|eu)er$/, '$1r').replace(/^hoch$/, 'hoh').replace(/e$/, ''); }
  // Komparativ: schnell -> schneller, weit -> weiter, gut -> besser
  const IRRCMP = { gut: 'besser', viel: 'mehr', gern: 'lieber', bald: 'eher', nah: 'näher', hoch: 'höher', groß: 'größer', lang: 'länger', oft: 'öfter', kurz: 'kürzer', stark: 'stärker', alt: 'älter', hart: 'härter', jung: 'jünger', klein: 'kleiner', schwach: 'schwächer' };
  const cmpForm = (a) => IRRCMP[a] || IRRCMP[adjStem(a)] || adjStem(a) + 'er';
  // Adjektiv-Endung: art = 'def' | 'indef' | 'none'
  function adjForm(a, gc, g, num, art) {
    if (/\s/.test(a)) return a;
    const st = adjStem(a);
    const k = num === 'P' ? 'P' : g;
    let e;
    if (art === 'def') e = num === 'P' ? 'en' : (gc === 0 || (gc === 3 && g !== 'M')) ? 'e' : 'en';
    else if (art === 'indef') e = num === 'P' ? (['e', 'er', 'en', 'e'][gc]) : gc === 0 ? { M: 'er', F: 'e', N: 'es' }[g] : gc === 3 ? { M: 'en', F: 'e', N: 'es' }[g] : 'en';
    else e = { M: ['er', 'en', 'em', 'en'], F: ['e', 'er', 'er', 'e'], N: ['es', 'en', 'em', 'es'], P: ['e', 'er', 'en', 'e'] }[k][gc];
    return st + e;
  }

  // ---------- Verben ----------
  // Deutsches Perfekt mit "sein" bei Verben, die als Bewegung intransitiv sind und nur mit Objekt "haben" nehmen:
  // aufbrechen (qui Lutetiam profectus erat = der nach Lutetia aufgebrochen war; aber castra: hatte das Lager abgebrochen),
  // eilen (sie waren zur Brücke geeilt), ziehen/abziehen/heranziehen (die Feinde waren abgezogen). Die Formentabelle kennt
  // nur "haben". Der Satz setzt auxSein, wenn er kein Akkusativobjekt hat (Verbgruppe in translate); sich zurueckziehen bleibt "haben".
  let auxSein = false;
  const DUALAUX = /^((auf|aus|ein|hervor|los|herein|hinein|heraus|hinaus)?brechen|(ab|weg|heran|herbei|vorbei|fort|voraus|hinaus|heraus|hinüber|herüber|um|aus|ein|nach|entgegen|durch|davon|hin|her)?ziehen|(herbei|voraus|entgegen|zurück|hin|her|weiter)?eilen|fliegen|segeln|schwimmen|rudern)$/;
  function verbInfo(inf) {
    const v = verbInfo0(inf);
    return auxSein && v.aux === 'haben' && DUALAUX.test(inf) ? Object.assign({}, v, { aux: 'sein' }) : v;
  }
  function verbInfo0(inf) {
    let v = G.v[inf];
    if (v) return { p: v[0], t: v[1], pp: v[2], aux: v[3] === 's' ? 'sein' : 'haben', sep: v[4] || '', imp: v[5] || '', inf, known: true };
    // trennbare Vorsilbe abtrennen und Grundverb suchen, auch schrittweise bei doppelter Vorsilbe: hinzugehen = hin + zu + gehen
    // -> "geht hinzu", "ging hinzu", "hinzugegangen" (nicht schwach "hinzugehte"). Hat schon das Grundverb eine Vorsilbe
    // (her + vorbringen: "bringt vor"), werden beide zu einer verbunden: "bringt hervor", nicht "bringt vor her".
    // Nur bekannte Grundverben zaehlen (G.v), sonst schwache Beugung des ganzen Worts wie bisher.
    for (const s of SEP) {
      if (inf.startsWith(s) && inf.length > s.length + 3) {
        const b = verbInfo0(inf.slice(s.length));
        if (!b.known) continue;
        const sp = s + b.sep;
        const cut = (x) => b.sep && x.endsWith(' ' + b.sep) ? x.slice(0, -(b.sep.length + 1)) : x;
        return { p: b.p.map((x) => cut(x) + ' ' + sp), t: cut(b.t) + ' ' + sp, pp: s + b.pp, aux: b.aux, sep: sp, inf, known: true };
      }
    }
    return weak(inf);
  }
  function weak(inf) {
    const stem = inf.replace(/(e)?n$/, '');
    const dt = /[dt]$|[^aeioulrh][mn]$/.test(stem) ? 'e' : '';
    const ge = INSEP.test(inf) || /ieren$/.test(inf) ? '' : 'ge';
    return { p: [stem + 'e', stem + (/[sßzx]$/.test(stem) ? 't' : dt + 'st'), stem + dt + 't'], t: stem + dt + 'te', pp: ge + stem + dt + 't', aux: 'haben', sep: '', inf };
  }
  // Praesens/Praeteritum aller Personen
  function presForm(vi, i) {
    // sein ist auch im Plural unregelmaessig (adsunt = sie sind dabei, nicht "sein dabei"); wird gebraucht, seit
    // das Futur im si-/dum-Satz Praesens wird (dum hostes aderunt = solange die Feinde dabei sind)
    if (vi.inf === 'sein') return AUX.sein.p[i];
    if (i < 3) return vi.p[i];
    const [b, s] = splitSep(vi);
    if (i === 4) { const st = b.replace(/(e)?n$/, ''); return st + (/[dt]$/.test(st) ? 'et' : 't') + (s ? ' ' + s : ''); }
    return b + (s ? ' ' + s : '');
  }
  function splitSep(vi) { return vi.sep ? [vi.inf.slice(vi.sep.length), vi.sep] : [vi.inf, '']; }
  function pastForm(vi, i) {
    const [b, s] = vi.sep ? [vi.t.split(' ')[0], vi.sep] : [vi.t, ''];
    const e = /e$/.test(b);
    const f = [b, b + 'st', b, b + (e ? 'n' : 'en'), b + 't', b + (e ? 'n' : 'en')][i];
    return f + (s ? ' ' + s : '');
  }

  // ---------- Bedeutung ----------
  function gloss(r) {
    if (!r) return '';
    const s = gloss0(r);
    if (r.f && r.f.p === 'ADV' && r.f.cmp === 'COMP' && !/\s/.test(s)) return cmpForm(s);   // longius = weiter
    return s;
  }
  function gloss0(r) {
    const lem = lemOf(r);
    const ov = GLOSS[lem + ':' + (r.f ? r.f.p : '')] || GLOSS[lem];
    if (ov) return ov;
    if (r.f && r.f.p === 'NUM' && r.f.s === 'ORD' && ORD[lemOf(r)]) return ORD[lemOf(r)];
    // Zahlwort: deutsche Form aus dem Zahlwert (r.kind), denn das Woerterbuch fuehrt bei quartus/quattuor ... decimus/decem
    // die Ordnungszahl mit Artikel ("der Vierte", "der Zehnte"): legionem decimam = die zehnte Legion (nicht "die Zehnte
    // Legion"), quattuor legiones = vier Legionen (nicht "Vierte die Legionen").
    if (r.f && r.f.p === 'NUM' && /^\d+$/.test(r.kind || '')) {
      const v = +r.kind;
      if (r.f.s === 'ORD') return v === 1 ? 'erste' : v === 3 ? 'dritte' : v === 7 ? 'siebte' : v === 8 ? 'achte' : zahl(v) + (v < 20 ? 'te' : 'ste');
      if (r.f.s === 'CARD' && v >= 2) return zahl(v);
    }
    if (!r.de) {
      const e = (r.en || '').replace(/\(.*?\)|\[.*?\]/g, '').split(/[;,]/)[0].trim();
      if (/^[A-Z][a-z]+$/.test(e)) return NAMES[e] || e;   // Eigenname ohne deutsche Bedeutung: Haedui -> Häduer
      return e ? '[' + e + ']' : '?';
    }
    let src = r.de;
    if (r.f && r.f.p === 'N' && r.f.n === 'P') { const m = src.match(/\(Pl\.\)\s*([^;]+)/); if (m) src = m[1]; }
    let s = src.replace(/\s*\([^)]*\)\s*/g, ' ').split(/;\s*/)[0].split(', ')[0].replace(/\s*…\s*/g, ' ').replace(/[?!]/g, '').replace(/\s+/g, ' ').trim();
    if (r.f && r.f.p === 'ADJ') s = s.replace(/^(der|die|das) /, '');
    // Verb, Partizip und Supinum ohne "jemanden/etwas" (questum venerunt = um zu beklagen)
    if (r.f && /^(V|SUPINE)/.test(r.f.p)) s = s.replace(/\b(jemanden|jemandem|jemandes|jemand|etwas|jmdn?\.?|jmdm\.|etw\.)\s+/g, '').trim();
    return s.replace(/^(der|die|das|ein|eine) (?=[A-ZÄÖÜ])/, '');
  }

  // Lateinische Praepositionen -> deutsche Praeposition + Fall
  const PREP = {
    in: { ACC: ['in', 3], ABL: ['in', 2] }, ad: ['zu', 2], ex: ['aus', 2], e: ['aus', 2], ab: ['von', 2], a: ['von', 2], abs: ['von', 2], cum: ['mit', 2], de: ['von', 2],
    per: ['durch', 3], post: ['nach', 2], ante: ['vor', 2], sub: { ACC: ['unter', 3], ABL: ['unter', 2] }, pro: ['für', 3], propter: ['wegen', 1], trans: ['über', 3],
    contra: ['gegen', 3], inter: ['zwischen', 2], apud: ['bei', 2], sine: ['ohne', 3], prope: ['nahe bei', 2], circum: ['um', 3], praeter: ['außer', 2], ob: ['wegen', 1],
    super: ['über', 2], ultra: ['jenseits', 1], extra: ['außerhalb', 1], intra: ['innerhalb', 1], iuxta: ['neben', 2], adversus: ['gegen', 3], erga: ['gegenüber', 2],
    secundum: ['gemäß', 2], usque: ['bis', 3], coram: ['vor', 2], prae: ['vor', 2], supra: ['über', 3], infra: ['unter', 3], post_: ['hinter', 2], citra: ['diesseits', 1], ante_: ['vor', 2]
  };
  const SUBJ = {
    cum: (s) => s ? 'als' : 'wenn', ut: (s) => s ? 'damit' : 'wie', uti: (s) => s ? 'damit' : 'wie', ne: () => 'damit nicht', si: () => 'wenn', nisi: () => 'wenn nicht', ni: () => 'wenn nicht',
    quod: () => 'weil', quia: () => 'weil', quoniam: () => 'da', quamquam: () => 'obwohl', quamuis: () => 'obwohl', etsi: () => 'auch wenn', tametsi: () => 'obwohl', etiamsi: () => 'auch wenn',
    postquam: () => 'nachdem', ubi: (s) => s ? 'wo' : 'sobald', dum: (s) => s ? 'bis' : 'während', donec: () => 'solange', antequam: () => 'bevor', priusquam: () => 'bevor',
    quin: () => 'dass', quominus: () => 'dass', num: () => 'ob', an: () => 'ob', utrum: () => 'ob', cur: () => 'warum', quando: () => 'wann', unde: () => 'woher', quomodo: () => 'wie', simulac: () => 'sobald', simul: () => 'sobald'
  };
  const SAY = /\b(say|says|tell|report|announce|declare|assert|think|believe|suppose|judge|consider|know|understand|learn|perceive|see|hear|feel|notice|hope|promise|swear|deny|show|write|answer|reply|remember|pretend|claim)\b/;
  // Bedingungs- und Temporalsaetze, in denen das lateinische Futur auf Deutsch Praesens wird und das Futur II Perfekt:
  // nisi auxilium mittetur = wenn keine Hilfe geschickt wird; si venerint = wenn sie gekommen sind; cum venerit = wenn er gekommen ist
  const FUTSUB = /^(si|nisi|ni|cum|ubi|simulac|simul|dum|donec|postquam|antequam|priusquam)$/;

  // cum + Konjunktiv: Sinnrichtung (als / da / obwohl) aus Signalen im Satz.
  // Ohne Signal bleibt cum "als" (cum historicum). In BG 7 ist das bei Konj. Plusquamperfekt fast immer richtig
  // (22 von 25), bei Konj. Imperfekt nur in 16 von 23 Faellen: dort ist cum oft kausal ("da") oder konzessiv ("obwohl").
  // Signale, an den 51 cum-Saetzen von BG 7 geprueft:
  //   a) tamen / nihilo minus im uebergeordneten Satz -> "obwohl": Cum toto tempore ... tardarentur, tamen ... superaverunt (24,1; 62,3; 2 von 2)
  //   b) praesertim / quippe / utpote direkt vor cum -> "zumal" / "da ja": praesertim cum videat = zumal er sieht (8,4)
  //   c) Konj. Praesens/Perfekt -> "da": Das erzaehlende cum (cum historicum) steht nur mit Konj. Imperfekt/Plusquamperfekt.
  //      cum Galli auxilium petant = da die Gallier um Hilfe bitten; quos cum ... paratos videat = da er sieht (19,4). Nach einem
  //      Zeitbegriff (tempus, dies ...) ist cum dagegen relativisch-zeitlich (tempus definiunt, cum meridies esse videatur, 83,4).
  //   d) Verb des Meinens, Hoffens, Fuerchtens im Konj. Imperfekt/Praesens -> "da": Eine Meinung ist ein Zustand und
  //      begruendet die Handlung, cum longius eam rem ductum iri existimarent = da sie glaubten (11,3; 47,3; 80,4; 3 von 3).
  //   e) Verneinung im cum-Satz -> "da", aber unsicher: Ein Nicht-Ereignis ist selten ein Zeitpunkt, eher ein Grund
  //      (cum Vercingetorix nihil magis ... descenderet = da er nicht herabstieg, 53,2; cum oppidum defendere non possent).
  //      Es kann aber auch "obwohl" sein, deshalb erscheint ein Hinweis. non solum / non modo (... sed etiam) zaehlt nicht.
  // Ergebnis: { de: deutsche Subjunktion, sure: false -> Hinweis unter "Bitte pruefen", adv: Index des verbrauchten Adverbs, why }
  // sure ist false bei e) und beim Konj. Imperfekt ohne Signal (gleichzeitig: als, da oder obwohl sind dort alle haeufig).
  const CUM_ADV = { praesertim: 'zumal', quippe: 'da ja', utpote: 'da ja' };
  const CUM_OPINE = /^(existimo|arbitror|puto|credo|confido|diffido|spero|despero|timeo|metuo|uereor|iudico|censeo|opinor|suspicor)$/;
  const CUM_TIME = /^(tempus|dies|hora|nox|annus|aetas)$/;
  const CUM_NEG = /^(non|nihil|numquam|nusquam|neque|nec|haud|nemo|nullus)$/;
  // Modalverben: "non posse + Infinitiv" verneint das Praedikat selbst (defendere non possent)
  const CUM_MODAL = /^(possum|uolo|nolo|malo|debeo|audeo|soleo|coepi|incipio|conor)$/;
  function cumSense(W, i) {
    const C = (t) => (t && t.ch !== null && t.ch !== undefined ? t.R[t.ch] : null);
    const r = C(W[i]);
    if (!r || r.f.p !== 'CONJ' || norm(W[i].w) !== 'cum') return null;
    const fin = (q) => q && q.f.p === 'V' && ['IND', 'SUB', 'IMP'].includes(q.f.m);
    // Praedikat des cum-Satzes: erstes finites Verb desselben Gliedsatzes (eingeschobene Relativsaetze ueberspringen)
    let v = -1;
    for (let j = i + 1; j < W.length && v < 0; j++) if (fin(C(W[j])) && (W[j].cl === undefined || W[j].cl === W[i].cl)) v = j;
    if (v < 0) for (let j = i + 1; j < W.length && v < 0; j++) if (fin(C(W[j]))) v = j;
    if (v < 0 || C(W[v]).f.m !== 'SUB') return null;
    const f = C(W[v]);
    // esset + PPP = Plusquamperfekt, sit + PPP = Perfekt (cum esset ventum, cum conatus esset)
    let T = f.f.t;
    if (f.isSum && W.slice(Math.max(i + 1, v - 3), Math.min(W.length, v + 3)).some((u) => C(u) && C(u).f.p === 'VPAR' && C(u).f.t === 'PERF' && /NOM|ACC/.test(C(u).f.cs))) T = T === 'IMPF' ? 'PLUP' : T === 'PRES' ? 'PERF' : T;
    const inCl = W.slice(i + 1, v + 1).filter((u) => u.cl === undefined || u.cl === W[i].cl);
    const w = (u) => norm(u.w);
    // a) tamen nach dem cum-Satz bis zum Praedikat des uebergeordneten Satzes, nicht in einem anderen Gliedsatz
    //    (Cum Caesar venisset, Galli fugerunt, Romani tamen ... : tamen gehoert zum zweiten Hauptsatz)
    let stop = W.findIndex((u, j) => j > v && !u.cl && fin(C(u)));
    if (stop < 0) stop = W.length - 1;
    const after = W.slice(v + 1, stop + 1).filter((u) => !u.cl);
    const tk = after.findIndex((u, k) => /^(tamen|attamen|nihilominus)$/.test(w(u)) || (w(u) === 'nihilo' && after[k + 1] && /^(minus|setius|secius)$/.test(w(after[k + 1]))));
    if (tk >= 0) return { de: 'obwohl', sure: true, why: `„${after[tk].w}${w(after[tk]) === 'nihilo' ? ' ' + after[tk + 1].w : ''}“ (dennoch) im übergeordneten Satz` };
    // b) praesertim cum = zumal
    const pv = i > 0 ? w(W[i - 1]) : '';
    if (CUM_ADV[pv]) return { de: CUM_ADV[pv], sure: true, adv: i - 1, why: `„${W[i - 1].w} cum“` };
    // c) Konj. Praesens/Perfekt: kein erzaehlendes cum
    if (/PRES|PERF/.test(T)) {
      if (W.slice(Math.max(0, i - 3), i).some((u) => C(u) && C(u).f.p === 'N' && CUM_TIME.test(lemOf(C(u))))) return { de: 'als', sure: true, why: '' };
      // in indirekter Rede (uebergeordnetes Praedikat ist ein Infinitiv) kann der Konjunktiv auch aus einem Indikativ stammen
      // (cum = wenn, immer wenn): Gallos, cum Romani appropinquent, in silvas fugere -> "da" bleibt, aber als unsicher markiert
      const nv = W.slice(v + 1).find((u) => !u.cl && C(u) && C(u).f.p === 'V');
      return { de: 'da', sure: !(nv && C(nv).f.m === 'INF'), why: 'Konjunktiv Präsens/Perfekt (cum erzählt nur mit Imperfekt/Plusquamperfekt)' };
    }
    // d) Meinen, Hoffen, Fuerchten
    if (T === 'IMPF' && CUM_OPINE.test(lemOf(f))) return { de: 'da', sure: true, why: `„${W[v].w}“ (Meinung/Gefühl als Grund)` };
    // e) Verneinung (nicht: non solum / non modo ... sed etiam; nicht, wenn sie nur einen abhaengigen Infinitiv
    //    verneint: cum hostes non longe abesse cognovisset = als er erfahren hatte, dass die Feinde nicht weit weg waren)
    const negInf = (k) => { const nx = inCl.slice(k + 1).find((u) => C(u) && /^V/.test(C(u).f.p)); return nx && C(nx).f.m === 'INF' && !CUM_MODAL.test(lemOf(f)); };
    const neg = inCl.find((u, k) => C(u) && (CUM_NEG.test(w(u)) || CUM_NEG.test(lemOf(C(u)))) && !negInf(k) && !(w(u) === 'non' && inCl[k + 1] && /^(solum|modo|tantum)$/.test(w(inCl[k + 1]))));
    if (neg) return { de: 'da', sure: false, why: `Verneinung „${neg.w}“` };
    return { de: 'als', sure: T !== 'IMPF', why: '' };
  }

  // ---------- Hauptfunktion ----------
  function translate(s) {
    const W = s.toks.filter((t) => t.w);
    if (!W.length) return '';
    const C = (t) => (t.ch === null || t.ch === undefined ? null : t.R[t.ch]);
    const isFin = (r) => r && r.f.p === 'V' && ['IND', 'SUB', 'IMP'].includes(r.f.m);
    const isInf = (r) => r && r.f.p === 'V' && r.f.m === 'INF';
    const nominal = (r) => r && ['N', 'PRON', 'ADJ', 'VPAR', 'NUM'].includes(r.f.p) && r.f.cs;
    // "m./f." (C) passt nicht zu Neutrum
    const agree = (a, b) => a.cs === b.cs && (a.n === b.n || a.n === 'X' || b.n === 'X') && (!a.g || !b.g || a.g === b.g || a.g === 'X' || b.g === 'X' || (a.g === 'C' && b.g !== 'N') || (b.g === 'C' && a.g !== 'N'));
    // Demonstrativpronomen als Attribut eines Nomens daneben aus pool (eam rem, eos milites) oder hinter der folgenden Praeposition
    // (eam ob rem): dann ist das Nomen der Kern, nicht das Pronomen
    const pronAttrOf = (i, pool) => {
      const r = C(W[i]);
      if (!r || r.f.p !== 'PRON' || !/^(is|hic|ille|iste|idem|ipse)$/.test(lemOf(r))) return false;
      const n2 = W[i + 2], p2 = C(W[i + 1] || {});
      if (p2 && p2.f.p === 'PREP' && n2 && n2.gov && n2.gov.i === i + 1 && C(n2) && C(n2).f.p === 'N' && agree(C(n2).f, r.f)) return true;
      return pool.some((j) => j !== i && Math.abs(j - i) <= 2 && C(W[j]) && C(W[j]).f.p === 'N' && agree(C(W[j]).f, r.f));
    };

    // 1) Gliedsaetze abgrenzen: Subjunktion/Relativpronomen bis zum ersten finiten Verb
    const clauseOf = new Array(W.length).fill(0);
    const clauses = [{ id: 0, type: 'main', toks: [] }];
    let k = 0;
    while (k < W.length) {
      const t = W[k], r = C(t), w = norm(t.w);
      const subj = r && r.f.p === 'CONJ' && SUBJ[w];
      const rel = r && r.f.p === 'PRON' && r.kind === 'REL' && k > 0;
      if (subj || rel) {
        const c = { id: clauses.length, type: rel ? 'rel' : 'sub', conj: w, start: k, toks: [] };
        clauses.push(c);
        let j = k;
        for (; j < W.length; j++) {
          if (j > k && W[j].seg !== t.seg && W.slice(k, j).some((u) => isFin(C(u)))) break;
          clauseOf[j] = c.id;
          if (j > k && isFin(C(W[j])) && !(C(W[j]).isSum && j + 1 < W.length && false)) { j++; break; }
        }
        k = j;
        continue;
      }
      clauseOf[k] = 0;
      k++;
    }
    W.forEach((t, i) => clauses[clauseOf[i]].toks.push(i));
    // 1b) Supinum I mit Objekt gehoert in den Satz seines Verbs der Bewegung (t.supV aus app.js, Regel 1d), auch wenn es hinter
    //     dessen Verb steht: cum legati venissent oratum = "als die Gesandten kamen, um zu bitten" (nicht im Hauptsatz)
    W.forEach((t, i) => {
      const r = C(t);
      if (!r || r.f.p !== 'SUPINE' || t.supV === undefined || clauseOf[t.supV] === clauseOf[i]) return;
      const to = clauses[clauseOf[t.supV]];
      [i, ...W.map((u, j) => j).filter((j) => W[j].sup === i)].forEach((j) => {
        clauses[clauseOf[j]].toks = clauses[clauseOf[j]].toks.filter((x) => x !== j);
        clauseOf[j] = to.id; to.toks.push(j);
      });
    });

    // 2) Ablativus absolutus als eigener Gliedsatz
    W.forEach((t, i) => {
      if (t.aa === undefined || t.gov) return;
      const r = C(t), n = W[t.aa];
      if (!r || r.f.p !== 'VPAR' || r.f.cs !== 'ABL' || !C(n) || C(n).f.cs !== 'ABL') return;
      const c = { id: clauses.length, type: 'aa', start: Math.min(i, t.aa), toks: [t.aa, i], part: i, noun: t.aa };
      // Attribute des Nomens mitnehmen
      W.forEach((u, j) => { if (j !== i && j !== t.aa && Math.abs(j - t.aa) <= 2 && !u.gov && C(u) && ['ADJ', 'PRON'].includes(C(u).f.p) && C(u).f.cs === 'ABL' && agree(C(u).f, C(n).f)) c.toks.push(j); });
      // Genitiv-Attribut des Nomens (Defectione Haeduorum cognita), auch ein Pronomen oder substantiviertes Possessivum im Genitiv:
      // caede suorum visa = nachdem das Gemetzel unter den Ihren gesehen worden war. Ein solcher Pronomen-Genitiv darf auch direkt
      // vor dem Nomen stehen, denn Caesar stellt ihn meist davor: eius adventu cognito = nachdem seine Ankunft bekannt geworden war.
      // (qui nur als relativer Satzanschluss am Satzanfang: Quorum adventu cognito)
      const genAttr = (r, j) => !!r && r.f.cs === 'GEN' && (r.f.p === 'N' || (r.f.p === 'PRON' && (/^(is|hic|ille|iste|idem)$/.test(lemOf(r)) || (lemOf(r) === 'qui' && j === 0))) || (r.f.p === 'ADJ' && !!POSS[lemOf(r)]));
      W.forEach((u, j) => { if (!c.toks.includes(j) && Math.abs(j - t.aa) === 1 && !u.gov && genAttr(C(u), j) && (C(u).f.p === 'N' || clauseOf[j] === clauseOf[t.aa]) && ((j >= Math.min(i, t.aa) && j <= Math.max(i, t.aa)) || (C(u).f.p !== 'N' && j === t.aa - 1 && t.aa < i))) c.toks.push(j); });
      // Attribut eines mitgenommenen Genitivs kommt mit (omnibus interruptis eius fluminis pontibus: eius gehoert zu fluminis),
      // ebenso das Nomen zu einem mitgenommenen Pronomen (tempore eius rei constituto: eius rei = dieser Sache)
      c.toks.slice().forEach((g2) => {
        const gr = C(W[g2]);
        if (g2 === t.aa || g2 === i || !gr || gr.f.cs !== 'GEN') return;
        [g2 - 1, g2 + 1].forEach((j) => {
          const u = W[j], ur = u && C(u);
          if (!ur || c.toks.includes(j) || u.gov || clauseOf[j] !== clauseOf[g2] || !agree(ur.f, gr.f)) return;
          if (gr.f.p === 'N' ? ['ADJ', 'PRON'].includes(ur.f.p) : ur.f.p === 'N') c.toks.push(j);
        });
      });
      // Dativ des Zwecks zum Partizip (duabus legionibus praesidio relictis = nachdem zwei Legionen zum Schutz zurueckgelassen worden waren)
      if (DATFINV.test(lemOf(r))) W.forEach((u, j) => { if (!c.toks.includes(j) && u.dfin && u.seg === t.seg && C(u) && C(u).f.cs === 'DAT' && j >= Math.min(i, t.aa) - 1 && j <= Math.max(i, t.aa) + 1) c.toks.push(j); });
      c.toks.forEach((j) => { clauses[clauseOf[j]].toks = clauses[clauseOf[j]].toks.filter((x) => x !== j); clauseOf[j] = c.id; });
      c.toks.sort((a, b) => a - b);
      clauses.push(c);
    });

    const moveTo = (a, part) => { clauses.forEach((x) => { x.toks = x.toks.filter((i) => !part.includes(i)); }); part.forEach((i) => { clauseOf[i] = a.id; }); a.toks = part.slice().sort((p1, p2) => p1 - p2); clauses.push(a); };
    // 3a) NcI: Passiv eines Verbs des Sagens + Infinitiv + Nominativ -> "Man sagte, dass ..."
    for (const c of clauses.slice()) {
      if (c.type !== 'main' && c.type !== 'co') continue;
      const head = c.toks.find((i) => { const r = C(W[i]); return isFin(r) && r.f.vo === 'PASSIVE' && !r.f.dep && SAY.test(r.en || '') && !/^uideo/.test(lemOf(r)); });
      const inf = c.toks.find((i) => isInf(C(W[i])));
      if (head === undefined || inf === undefined) continue;
      const hr = C(W[head]);
      const sj = c.toks.find((i) => !W[i].gov && C(W[i]) && ['N', 'PRON'].includes(C(W[i]).f.p) && C(W[i]).f.cs === 'NOM' && (C(W[i]).f.n === hr.f.n || C(W[i]).f.n === 'X'));
      if (sj === undefined) continue;
      c.nci = head;
      moveTo({ id: clauses.length, type: 'aci', start: head + 0.5, inf, subj: sj, gv: head }, c.toks.filter((i) => i !== head));
    }

    // 3) AcI: Akkusative + Infinitiv nach Verb des Sagens -> dass-Satz
    for (const c of clauses.slice()) {
      if (c.nci !== undefined) continue;
      // iubeo/veto + Infinitiv: kein dass-Satz, sondern zu-Infinitiv (siehe renderClause), ausser mit esse (civitatem immunem esse
      // iusserat = hatte befohlen, dass der Stamm abgabenfrei sei). Ebenso statuo, decerno, contendo + Infinitiv Aktiv (statuit
      // proficisci = beschloss aufzubrechen); mit Infinitiv Passiv sind sie Verben des Sagens (contendit oppidum teneri = behauptete, dass ...).
      // Steht im selben Abschnitt ohne Konjunktion noch ein zweites Praedikat, ist der Satz unklar: dann bleibt der dass-Satz.
      const infAll = c.toks.filter((i) => isInf(C(W[i])));
      const pasInf = infAll.some((i) => C(W[i]).f.vo === 'PASSIVE' && !C(W[i]).f.dep);
      const zuHead = (i) => {
        const l = lemOf(C(W[i]));
        if (!INFV[l] || infAll.some((j) => C(W[j]).isSum) || (!JUSS.test(l) && pasInf)) return false;
        const coord = (a, b) => c.toks.some((m) => m > a && m < b && C(W[m]) && ((C(W[m]).f.p === 'CONJ' && /^(et|atque|ac|sed|neque|nec)$/.test(norm(W[m].w))) || C(W[m]).tack === 'que'));
        return !c.toks.some((j) => j !== i && isFin(C(W[j])) && W[j].seg === W[i].seg && !coord(Math.min(i, j), Math.max(i, j)));
      };
      let head = c.toks.find((i) => isFin(C(W[i])) && SAY.test(C(W[i]).en || '') && !zuHead(i));
      // unpersoenlich: nuntiatum est / dictum est + AcI
      if (head === undefined) { const sp = c.toks.find((i) => { const r = C(W[i]); return r && r.f.p === 'VPAR' && r.f.t === 'PERF' && r.f.cs === 'NOM' && r.f.n !== 'P' && SAY.test(r.en || ''); }); if (sp !== undefined && c.toks.some((i) => C(W[i]) && C(W[i]).isSum)) { head = sp; c.impers = true; } }
      // Akkusative und Infinitive vor einem anderen finiten Verb gehoeren zu dessen Satz, nicht zum AcI: domum revertuntur legatisque
      // renuntiant se revertisse = sie kehren nach Hause zurueck und melden, dass ... (sonst verschluckt der AcI revertuntur)
      const finB = head === undefined ? [] : c.toks.filter((i) => i !== head && i < head && isFin(C(W[i])));
      const before = (i) => finB.some((f2) => i < f2);
      const infs = c.toks.filter((i) => isInf(C(W[i])) && !before(i));
      if (head === undefined || !infs.length) { c.impers = false; continue; }
      const acc = c.toks.filter((i) => !W[i].gov && nominal(C(W[i])) && C(W[i]).f.cs === 'ACC' && !before(i));
      if (!acc.length) continue;
      c.hasAci = true;
      const lo = Math.min(...acc, ...infs), hi = Math.max(...acc, ...infs);
      const part = c.toks.filter((i) => i !== head && !(c.impers && isFin(C(W[i])) && C(W[i]).isSum) && ((i >= lo && i <= hi) || acc.includes(i)) && !(nominal(C(W[i])) && C(W[i]).f.cs === 'NOM' && i < head));
      // Modalverb (velle, posse ...) ist das Praedikat, der andere Infinitiv haengt davon ab
      // (nur im Aktiv: institui et prodi = eingerichtet und ueberliefert werden, zwei gleichrangige Infinitive Passiv)
      const mod = infs.find((i) => (MODAL.test(lemOf(C(W[i]))) && !(C(W[i]).f.vo === 'PASSIVE' && !C(W[i]).f.dep)) || C(W[i]).isSum);
      const main = infs.length > 1 && mod !== undefined ? mod : infs[0];
      // zwei gleichrangige Infinitive (arma tradi et principes produci): zwei dass-Saetze, verbunden mit "und"
      const others = infs.filter((i) => i !== main && !MODAL.test(lemOf(C(W[i]))));
      // Verb, von dem der AcI abhaengt (fuer die Zeitenfolge, 3f): stehen mehrere Verben des Sagens oder Befehlens/Hinderns
      // (JUSSV) im Teilsatz, das den Infinitiven naechste ausserhalb des AcI (… suaeque vitae consuleret, … arma conferri, obsides
      // dari iubet = iubet; … habebat, … circumvallare loci natura prohibebat = prohibebat, also keine Zeitverschiebung)
      const sayV = c.impers ? [head] : c.toks.filter((i) => !part.includes(i) && isFin(C(W[i])) && (SAY.test(C(W[i]).en || '') || JUSSV.test(lemOf(C(W[i])))));
      const dist = (i) => Math.min(...infs.map((x) => Math.abs(x - i)));
      const gv = sayV.length ? sayV.slice().sort((a, b) => dist(a) - dist(b) || a - b)[0] : head;
      let cut = null;
      if (mod === undefined && infs.length === 2) {
        const [i1, i2] = infs;
        cut = part.find((i) => i > i1 && i < i2 && C(W[i]) && C(W[i]).f.p === 'CONJ' && /^(et|atque|ac)$/.test(norm(W[i].w)));
        if (cut === undefined) { const qi = part.find((i) => i > i1 && i <= i2 && C(W[i]) && C(W[i]).tack === 'que'); cut = qi !== undefined ? qi - 0.5 : null; }
      }
      // AcI-Subjekt: Nomen oder Pronomen, aber kein Pronomen, das nur Attribut seines Nomens ist (eam rem esse: Subjekt ist rem;
      // eam ob rem hostes fugisse: Subjekt ist hostes). Gibt es sonst keins, ist das Pronomen selbst Subjekt (eos ad hostes fugisse).
      const sjNP = (i) => ['N', 'PRON'].includes(C(W[i]).f.p);
      const sjOk = (i) => sjNP(i) && !pronAttrOf(i, acc);
      if (cut !== null && others.length) {
        const p1 = part.filter((i) => i < cut), p2 = part.filter((i) => i > cut);
        const sjIn = (pp) => { const a = pp.find((i) => acc.includes(i) && sjOk(i)); return a !== undefined ? a : pp.find((i) => acc.includes(i) && sjNP(i)); };
        const sj1 = sjIn(p1), sj2 = sjIn(p2);
        c.toks = c.toks.filter((i) => i !== cut);
        moveTo({ id: clauses.length, type: 'aci', start: Math.min(...p1), inf: infs[0], subj: sj1 !== undefined ? sj1 : p1.find((i) => acc.includes(i)), gv }, p1);
        const a2 = { id: clauses.length, type: 'aci', start: Math.min(...p2), inf: infs[1], subj: sj2 !== undefined ? sj2 : p2.find((i) => acc.includes(i)), co2: true, que: !Number.isInteger(cut), gv };
        if (a2.subj === undefined) a2.shared = true;
        moveTo(a2, p2);
        continue;
      }
      // se/sese im AcI ist fast immer das Subjekt (id bellum se suscepisse = dass er diesen Krieg ...)
      const seI = acc.find((i) => /^(se|sui)$/.test(lemOf(C(W[i]))));
      moveTo({ id: clauses.length, type: 'aci', start: lo, inf: main, subj: seI !== undefined ? seI : (() => { let sj = acc.find(sjOk); if (sj === undefined) sj = acc.find(sjNP); return sj !== undefined ? sj : acc[0]; })(), gv }, part);
    }

    // 3b) Zwei Praedikate im Hauptsatz (… et … / …que … / Komma): in beigeordnete Hauptsaetze teilen
    {
      const m0 = clauses[0];
      const F = m0.toks.filter((i) => isFin(C(W[i]))).sort((a, b) => a - b);
      for (let n = F.length - 1; n >= 1; n--) {
        const f1 = F[n - 1], f2 = F[n];
        const between = m0.toks.filter((i) => i > f1 && i <= f2).sort((a, b) => a - b);
        let at = between.find((i) => { const r = C(W[i]); return r && ((r.f.p === 'CONJ' && /^(et|atque|ac|sed|at|tum|deinde|neque|nec)$/.test(norm(W[i].w))) || r.tack === 'que'); });
        const que = at !== undefined && C(W[at]).tack === 'que';
        if (at === undefined) at = between.find((i) => W[i].seg !== W[f1].seg);   // Asyndeton (Komma)
        if (at === undefined) continue;
        const part = m0.toks.filter((i) => i >= at);
        const c2 = { id: clauses.length, type: 'co', start: at, toks: part, que, fin: f2 };
        m0.toks = m0.toks.filter((i) => i < at);
        part.forEach((i) => { clauseOf[i] = c2.id; });
        clauses.push(c2);
      }
      // gemeinsames Subjekt: steht es im zweiten Teil, rueckt es nach vorn; der zweite Teil bekommt dann keins
      const isSubj = (i, fr) => { const r = C(W[i]); return r && !W[i].gov && r.f.cs === 'NOM' && (r.f.p === 'N' || (r.f.p === 'PRON' && r.kind !== 'REL')) && (r.f.n === fr.f.n || r.f.n === 'X'); };
      const cos = clauses.filter((x) => x.type === 'co').sort((a, b) => a.start - b.start);
      cos.forEach((c2) => {
        const prev = [clauses[0], ...cos].filter((x) => x.start === undefined || x.start < c2.start || x === clauses[0]).filter((x) => x !== c2).pop();
        const fp = prev && prev.toks.find((i) => isFin(C(W[i])));
        if (fp === undefined) return;
        const r1 = C(W[fp]), r2 = C(W[c2.fin]);
        if ((r1.f.pe || '3') !== (r2.f.pe || '3') || r1.f.n !== r2.f.n) return;
        const s1 = prev.toks.filter((i) => isSubj(i, r1)), s2 = c2.toks.filter((i) => isSubj(i, r2));
        if (s2.length && !s1.length && prev === clauses[0]) {
          const mv = c2.toks.filter((i) => i === s2[0] || (Math.abs(i - s2[0]) <= 1 && C(W[i]) && ['ADJ', 'PRON', 'VPAR'].includes(C(W[i]).f.p) && C(W[i]).f.cs === 'NOM'));
          c2.toks = c2.toks.filter((i) => !mv.includes(i)); prev.toks.push(...mv); mv.forEach((i) => { clauseOf[i] = prev.id; });
          c2.shared = true;
        } else if (!s2.length) c2.shared = true;
      });
    }

    const agreeNG = (a, b) => (a.n === b.n || a.n === 'X' || b.n === 'X') && (!a.g || !b.g || a.g === b.g || 'CX'.includes(a.g) || 'CX'.includes(b.g));
    const isNoun = (r) => r && (r.f.p === 'N' || (r.f.p === 'PRON' && !/REL|INTERR|ADJECT/.test(r.kind || '')));
    const finOf = (c2) => c2.toks.map((i) => C(W[i])).find(isFin);
    const mf = finOf(clauses[0]);
    const mainPast = !!mf && (/IMPF|PERF|PLUP/.test(mf.f.t) || (mf.isSum && clauses[0].toks.some((i) => C(W[i]) && C(W[i]).f.p === 'VPAR' && C(W[i]).f.t === 'PERF')));

    // 3c) Participium coniunctum mit eigenen Satzgliedern -> Relativsatz (Romanos castra munientes = die Roemer, die das Lager befestigten)
    W.forEach((t, i) => {
      const r = C(t);
      if (!r || r.f.p !== 'VPAR' || !r.f.cs || /ABL|VOC/.test(r.f.cs) || r.f.t === 'FUT' || t.gov) return;
      const c = clauses[clauseOf[i]];
      if (!c || c.type === 'aa' || c.pc || c.type === 'aci') return;
      const sumI = c.toks.find((j) => C(W[j]) && C(W[j]).isSum);
      if (sumI !== undefined && r.f.t === 'PERF' && /NOM|ACC/.test(r.f.cs)) {
        const nearest = c.toks.filter((j) => { const q2 = C(W[j]); return q2 && q2.f.p === 'VPAR' && q2.f.t === 'PERF' && /NOM|ACC/.test(q2.f.cs); }).sort((a, b) => Math.abs(a - sumI) - Math.abs(b - sumI))[0];
        if (nearest === i) return;
      }
      let ante = null;
      for (let j = i - 1; j >= Math.max(0, i - 6); j--) {
        if (clauseOf[j] !== c.id) break;
        const q2 = C(W[j]);
        if ((isNoun(q2) || (q2 && q2.f.p === 'ADJ')) && !W[j].gov && agree(q2.f, r.f)) { ante = j; break; }
      }
      if (ante === null) return;
      const deps = c.toks.filter((j) => j > ante && j < i && !(C(W[j]) && ['ADJ', 'PRON', 'NUM'].includes(C(W[j]).f.p) && agree(C(W[j]).f, C(W[ante]).f)));
      if (!deps.some((j) => C(W[j]) && (isNoun(C(W[j])) || C(W[j]).f.p === 'PREP'))) return;
      moveTo({ id: clauses.length, type: 'rel', pc: true, start: ante + 0.5, ante, part: i }, [...deps, i]);
    });

    // 3d) Bezugswort echter Relativsaetze: naechstes passendes Nomen davor (Zahl und Geschlecht)
    clauses.forEach((c) => {
      if (c.type !== 'rel' || c.pc) return;
      const rr = C(W[c.start]);
      for (let j = c.start - 1; j >= Math.max(0, c.start - 6); j--) {
        const q2 = C(W[j]);
        if (isNoun(q2) && agreeNG(q2.f, rr.f)) { c.ante = j; break; }
      }
    });

    // Richtungsangabe im Teilsatz x (fuer 3e-1): ad/in/sub + Akk., versus, eo/huc/illuc, Akk. eines Ortsnamens oder domum ohne Praeposition;
    // mit place = true auch eine Ortsangabe (in colle, sub colle, pro castris) fuer Verben des Aufstellens
    const hasDir = (x, place) => x.toks.some((i) => {
      const r = C(W[i]);
      if (!r) return false;
      const l = lemOf(r);
      if (r.f.p === 'PREP') return (l === 'ad' || l === 'uersus' || (/^(in|sub)$/.test(l) && (r.f.cs === 'ACC' || place)) || (place && /^(pro|ante|apud|prope|circum|inter|iuxta|supra|infra|post)$/.test(l))) && W.some((u) => u.gov && u.gov.i === i);
      if (r.f.p === 'ADV') return /^(eo|huc|illuc|istuc|uersus)$/.test(l);
      return !W[i].gov && r.f.p === 'N' && r.f.cs === 'ACC' && (l === 'domus' || r.kind === 'N' || (/^[A-Z]/.test(W[i].w) && i > 0));
    });
    // Inhalt des Verbs schon im Teilsatz x (fuer 3e-2): Infinitiv oder Akkusativobjekt (auch nd-Form), aber kein id/hoc (weist voraus)
    const hasContent = (x, gi) => x.toks.some((i) => {
      const r = C(W[i]);
      if (i === gi || !r || W[i].gov) return false;
      if (isInf(r)) return true;
      if (r.f.cs !== 'ACC' || !['N', 'PRON', 'VPAR'].includes(r.f.p)) return false;
      if (r.f.p === 'PRON' && (/REL|INTERR/.test(r.kind || '') || /^(se|sui)$/.test(lemOf(r)) || (r.f.n === 'S' && /^(is|hic|ille|iste|idem)$/.test(lemOf(r)) && /^(id|hoc|illud|istud|idem)$/.test(norm(W[i].w))))) return false;
      return r.f.p !== 'VPAR' || (r.f.t === 'FUT' && r.f.vo === 'PASSIVE');
    });
    // 3e) Art des Gliedsatzes nach dem uebergeordneten Verb
    const contentGv = new Set();   // Verben mit ut-Inhaltssatz (Bedeutung aus CONTGLOSS)
    clauses.forEach((c) => {
      if (c.type !== 'sub' && c.type !== 'rel') return;
      const f = finOf(c);
      if (!f || f.f.m !== 'SUB') return;
      // uebergeordnetes Verb: letztes finites Verb vor dem Gliedsatz, sonst das des Hauptsatzes
      let gvI = null;
      for (let j = Math.floor(c.start) - 1; j >= 0 && gvI === null; j--) if (clauseOf[j] !== c.id && isFin(C(W[j]))) gvI = j;
      if (gvI === null) { const m0 = clauses[0].toks.find((i) => isFin(C(W[i]))); if (m0 !== undefined) gvI = m0; }
      let gv = gvI !== null ? C(W[gvI]) : null;
      if (gv && gv.isSum) { const c0 = clauses.find((x) => x.toks.some((i) => C(W[i]) === gv)); const pp = c0 && c0.toks.map((i) => C(W[i])).find((r) => r && r.f.p === 'VPAR' && r.f.t === 'PERF'); if (pp) gv = pp; }
      const gl = gv ? lemOf(gv) : '';
      const gc = gvI !== null ? clauses.find((x) => x.toks.includes(gvI)) : null;   // Teilsatz des uebergeordneten Verbs
      if (c.type === 'rel') { if (/mitto$/.test(gl) && /PRES|IMPF/.test(f.f.t)) c.mode = 'sollen'; return; }
      if (/^(si|nisi|ni)$/.test(c.conj) && /IMPF|PLUP/.test(f.f.t)) { c.mode = 'irr'; clauses[0].irr = true; return; }
      if (c.conj === 'ne') c.negate = true;
      // cum + Konjunktiv: als / da / obwohl nach den Signalen in cumSense(); praesertim (cum) geht in "zumal" auf
      if (c.conj === 'cum') {
        const cs = cumSense(W, c.start);
        if (!cs) return;
        c.conjWord = cs.de;
        if (cs.adv !== undefined) clauses.forEach((x) => { x.toks = x.toks.filter((j) => j !== cs.adv); });
        return;
      }
      if (/^(ut|uti|ne)$/.test(c.conj)) {
        if (FEAR.test(gl)) { c.mode = 'fear'; c.conjWord = 'dass'; c.negate = c.conj !== 'ne'; return; }
        // konsekutiv: ita/sic/tantus ... ut im Hauptsatz oder im Teilsatz direkt davor (sic se meruisse, ut nullam ignominiam acciperent
        // = sie haetten so gedient, dass sie keine Schande erlitten); adeo nur als Adverb, nicht als Verb (adit = er geht heran)
        const prevC = clauses.find((x) => x !== c && x.toks.includes(Math.floor(c.start) - 1));
        const consecIn = (x) => !!x && x.toks.some((i) => { const r = C(W[i]); return r && r.f.p !== 'V' && CONSEC.test(lemOf(r)); });
        if (c.conj !== 'ne' && (consecIn(clauses[0]) || consecIn(prevC) || consecIn(gc))) { c.mode = 'ind'; c.conjWord = 'dass'; return; }
        // 3e-1) Verb der Bewegung: Ein Verb des Strebens (EFFV) mit Richtungsangabe steht in seiner konkreten Bedeutung,
        // der ut/ne-Satz ist dann final: ne hostes flumen transirent, ad pontem contendit = eilte zur Bruecke, damit die Feinde
        // den Fluss nicht ueberschritten (ohne Richtung: contendunt, ut ... = sie verlangen, dass ...). Ebenso Verben des Aufstellens
        // (PLACEV) mit Ortsangabe: sub colle constitueret, ut ... = am Hügel aufstellen, damit ... (ohne Ort: statuunt, ut ... = beschliessen, dass).
        // "aufstellen" braucht ein Objekt, im eigenen oder im beigeordneten Teilsatz davor (cohortes ... et sub colle constitueret);
        // ohne Objekt bleibt es beschliessen: in concilio statuunt, ut ... = sie beschliessen in der Versammlung, dass ... sollen.
        // 3e-2) Inhalt schon besetzt: Hat ein Verb des Bittens/Beschliessens/Bewirkens (CONTV) seinen Inhalt schon als
        // Akkusativobjekt oder Infinitiv bei sich, ist der ut/ne-Satz final: legiones pro castris constituit, ne ... = stellte die
        // Legionen auf, damit nicht ...; auxilium petunt, ut ... = bitten um Hilfe, damit ... (ohne Objekt: constituit, ut ... = beschloss, dass ...).
        // Ein neutrales Pronomen im Singular (id, hoc) weist dagegen auf den ut-Satz voraus: id petunt, ut ... = bitten darum, dass ...
        if (gc && ((EFFV.test(gl) && hasDir(gc)) || (PLACEV.test(gl) && hasDir(gc, true) && [gc, clauses.find((x) => x !== gc && x.toks.includes(Math.min(...gc.toks) - 1))].some((x) => x && hasContent(x, gvI))) || (CONTV.test(gl) && hasContent(gc, gvI)))) { c.mode = 'ind'; c.final = true; c.conjWord = 'damit'; return; }
        if (VETO.test(gl)) { c.mode = 'ind'; c.conjWord = 'dass'; c.negate = false; c.veto = true; return; }
        if (ASKV.test(gl)) { c.mode = 'sollen'; c.conjWord = 'dass'; if (gv === C(W[gvI])) contentGv.add(gvI); return; }
        if (EFFV.test(gl)) { c.mode = 'ind'; c.conjWord = 'dass'; if (gv === C(W[gvI])) contentGv.add(gvI); return; }
        c.mode = 'ind'; c.final = true; c.conjWord = 'damit';   // final: damit ... (Tempus bleibt)
      }
    });
    // ohne eigenes Subjekt: "befahl den Soldaten, das Lager zu befestigen", "kamen, um Hilfe zu erbitten"
    clauses.forEach((c) => {
      if (c.type !== 'sub' || !(c.mode === 'sollen' || c.final || c.veto)) return;
      const f = finOf(c);
      if (!f || f.isSum || c.toks.some((i) => !W[i].gov && isNoun(C(W[i])) && C(W[i]).f.cs === 'NOM')) return;
      if (c.final && (!mf || mf.f.n !== f.f.n || (mf.f.pe || '3') !== (f.f.pe || '3'))) return;   // um zu nur bei gleichem Subjekt
      c.zu = c.final ? 'um' : '';
    });

    // Historisches Praesens: Ein Praesens im Hauptsatz (oder Relativsatz) wird deutsch zum Praeteritum, wenn ein vorzeitiger
    // Abl. abs. oder ein Gliedsatz in der Vergangenheit daneben steht (cum venisset, Caesar mittit = schickte). Gilt in verbal()
    // fuer das Verb selbst und in 3f fuer einen AcI, der von diesem Verb abhaengt.
    function histPres(c, pe) {
      const isM = c.type === 'main' || c.type === 'co';
      if (isM && clauses.some((x) => x.type === 'aa' && C(W[x.part]) && C(W[x.part]).f.t === 'PERF')) return true;
      return (isM || c.type === 'rel') && pe === '3' && clauses.some((x) => x !== c && (x.type === 'sub' || x.type === 'rel') && !x.pc && (() => { const f2 = finOf(x); return f2 && (/IMPF|PLUP/.test(f2.f.t) || (f2.f.t === 'PERF' && /^(postquam|ubi|simulac|simul|cum)$/.test(x.conj || ''))); })());
    }
    // 3f) Zeitverhaeltnis im AcI/NcI nach einem Verb der Vergangenheit.
    // Der lateinische Infinitiv zeigt nur das Zeitverhaeltnis zum Verb des Sagens/Wahrnehmens/Denkens, von dem er abhaengt
    // (gleichzeitig / vorzeitig / nachzeitig). Steht dieses Verb deutsch in der Vergangenheit, rueckt der dass-Satz mit
    // (durchgaengige Zeitenfolge im Indikativ, wie Schueler sie lernen; die Buchuebersetzung macht es ebenso: "sah, dass die
    // Maenner bei ihrem Entschluss blieben" 26,4, "sah, dass er Hilfe suchen musste" 59,6):
    //   gleichzeitig (Inf. Praesens) -> Praeteritum:     cum hostes fugere vidissent = als sie gesehen hatten, dass die Feinde flohen
    //   vorzeitig    (Inf. Perfekt)  -> Plusquamperfekt: cognovit eos ad hostes fugisse = erfuhr, dass sie zu den Feinden geflohen waren
    //   nachzeitig   (Inf. Futur)    -> "wuerde":         respondit se diem sumpturum esse = antwortete, dass er den Tag nehmen wuerde
    //   Passiv ebenso: ergriffen wurden / ergriffen worden waren / ergriffen werden wuerde; nd-Form + esse: gefuehrt werden musste
    // Massgeblich ist das Verb, von dem der AcI abhaengt (a.gv), auch wenn es im Gliedsatz steht (vidissent), nicht das Hauptsatzverb.
    // Ein Praesens bleibt Praesens (cognoscit eos fugisse = erfaehrt, dass sie geflohen sind), ausser es wird als historisches
    // Praesens deutsch zum Praeteritum (histPres). Nicht verschoben wird nach Verben des Befehlens/Wollens (JUSSV), nach inquit
    // (leitet woertliche Rede ein, deren Zeiten bleiben) und nach einem Konjunktiv Imperfekt als Irrealis der Gegenwart, also im
    // si-Satz selbst oder im Hauptsatz eines irrealen Satzgefueges (si ... fieri viderem = wenn ich sehen wuerde, dass ... wird;
    // si exemplum non haberemus, ... institui iudicarem = wuerde ich urteilen, dass ... begonnen wird). Sonst steht ein
    // Konjunktiv Imperfekt in der Zeitenfolge der Vergangenheit (ut ... cognosceret, cum ... existimarent) und verschiebt.
    function aciPast(a) {
      if (a.type !== 'aci' || a.gv === undefined) return false;
      const r = C(W[a.gv]);
      if (!r || JUSSV.test(lemOf(r)) || lemOf(r) === 'inquam') return false;
      const hc = clauses[clauseOf[a.gv]];
      // unpersoenlich: nuntiatum est = es wurde gemeldet (Perfekt Passiv), nuntiatum erit dagegen nicht
      if (r.f.p === 'VPAR') { const sm = hc.toks.map((i) => C(W[i])).find((x) => x && x.isSum); return !!sm && sm.f.t !== 'FUT' && sm.f.t !== 'FUTP'; }
      if (r.f.m === 'SUB' && r.f.t === 'IMPF' && (hc.mode === 'irr' || ((hc.type === 'main' || hc.type === 'co') && clauses[0].irr))) return false;
      if (/IMPF|PERF|PLUP/.test(r.f.t)) return true;
      return r.f.t === 'PRES' && r.f.m === 'IND' && histPres(hc, r.f.pe || '3');
    }
    // se/sui als Subjekt eines AcI hat keine eigene Zahl: es bekommt Zahl und Person des Subjekts des Verbs, von dem der AcI
    // abhaengt (quod se fortiores esse putabant = weil sie glaubten, dass sie tapferer waren), nicht die des Hauptsatzes.
    const aciGovR = (a) => { const r = a.gv !== undefined ? C(W[a.gv]) : null; return r && r.f.p === 'V' ? r : mf; };

    // 4) Phrasen bilden und Rollen bestimmen, dann jeden Satz deutsch zusammensetzen
    const out = [];
    const rendered = [];
    const q = /\?/.test(s.toks.filter((t) => t.p).map((t) => t.p).join('')) || W.some((t) => C(t) && C(t).tack === 'ne');
    const order = clauses.slice().sort((a, b) => (a.type === 'rel' ? 0 : a.type === 'main' ? 2 : 1) - (b.type === 'rel' ? 0 : b.type === 'main' ? 2 : 1));
    order.forEach((c) => { rendered[c.id] = c.toks.length ? renderClause(c) : null; });
    // Reihenfolge: Gliedsaetze vor dem Hauptsatz, wenn sie im Lateinischen davor beginnen
    const main = rendered[0];
    const mainStart = clauses[0].toks.length ? clauses[0].toks[0] : 1e9;
    const subs = clauses.slice(1).filter((c) => rendered[c.id]);
    const before = subs.filter((c) => c.start < mainStart && c.type !== 'rel' && c.type !== 'co').sort((a, b) => a.start - b.start);
    const after = subs.filter((c) => !before.includes(c) && c.type !== 'rel' && c.type !== 'co').sort((a, b) => a.start - b.start);
    before.forEach((c) => out.push(rendered[c.id](false)));
    if (main) out.push(main(before.length > 0));
    subs.filter((c) => c.type === 'co').sort((a, b) => a.start - b.start).forEach((c) => {
      const t = rendered[c.id](false);
      if (!out.length) { out.push(t); return; }
      out[out.length - 1] += (/^(und|oder|sowie)\b/.test(t) ? ' ' : ', ') + t;
    });
    after.forEach((c) => { const t = rendered[c.id](false); if (c.co2 && out.length) out[out.length - 1] += ' ' + t; else out.push(t); });
    // Relativsaetze ohne Platz im Hauptsatz anhaengen
    subs.filter((c) => c.type === 'rel' && !c.placed && typeof rendered[c.id] === 'function').forEach((c) => out.push(rendered[c.id](false)));
    let txt = out.filter(Boolean).join(', ').replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();
    txt = txt.replace(/,s*,/g, ',').replace(/,s*$/, '');
    txt = txt.charAt(0).toUpperCase() + txt.slice(1);
    const endP = (s.toks.filter((t) => t.p).map((t) => t.p.trim()).pop() || '').match(/[.?!]/);
    return txt + (endP ? endP[0] : '.');

    // ---------- Satz rendern ----------
    function renderClause(c) {
      const isM = c.type === 'main' || c.type === 'co';
      const idx = c.toks.slice().sort((a, b) => a - b);
      const used = new Set();
      let finI = idx.find((i) => isFin(C(W[i])));
      let fin = finI !== undefined ? C(W[finI]) : null;
      // Partizip als Relativsatz: Partizip wird zum Praedikat (gleichzeitig / vorzeitig)
      if (c.pc) {
        finI = c.part;
        const pr = C(W[c.part]);
        const T = pr.f.t === 'PERF' ? 'PLUP' : mainPast ? 'IMPF' : 'PRES';
        fin = Object.assign({}, pr, { isSum: false, f: Object.assign({}, pr.f, { p: 'V', m: 'IND', t: T, pe: '3', n: pr.f.n === 'P' ? 'P' : 'S', vo: pr.f.t === 'PERF' && !pr.f.dep ? 'PASSIVE' : 'ACTIVE' }) });
      }
      // NcI: "man sagt / sagte"
      if (c.nci !== undefined && fin) fin = Object.assign({}, fin, { f: Object.assign({}, fin.f, { vo: 'ACTIVE', n: 'S', pe: '3' }) });
      // esse + PPP/Deponens als zusammengesetzte Form; esse + nd-Form = "muss ... werden"
      let ppp = null, ger = false;
      if (fin && fin.isSum) {
        const near = (test) => idx.filter((i) => { const r = C(W[i]); return r && r.f.p === 'VPAR' && test(r) && /NOM/.test(r.f.cs); }).sort((a, b) => Math.abs(a - finI) - Math.abs(b - finI))[0];
        ppp = near((r) => r.f.t === 'PERF');
        if (ppp === undefined) { ppp = near((r) => r.f.t === 'FUT' && r.f.vo === 'PASSIVE'); ger = ppp !== undefined; }
        if (ppp === undefined) ppp = null;
      }
      const infI = c.type === 'aci' ? c.inf : idx.find((i) => isInf(C(W[i])) && i !== finI);
      let aciSum = null, aciGer = false, aciFut = false, aciIri = false;
      const aciP = aciPast(c);   // AcI nach Vergangenheit: Zeit verschieben (3f)
      if (c.type === 'aci') {
        const ir = C(W[c.inf]);
        // Infinitiv Futur Passiv = Supinum auf -um + iri (Inf. Passiv von ire): captum iri = erobert werden wird, nach Vergangenheit
        // "erobert werden wuerde" (3f). Die Form auf -um davor ist dann kein Partizip-Attribut (nicht "die genommene Stadt").
        if (lemOf(ir) === 'eo' && ir.f.vo === 'PASSIVE' && idx.includes(c.inf - 1)) {
          const sr = C(W[c.inf - 1]);
          if (sr && /um$/.test(norm(W[c.inf - 1].w)) && (sr.f.p === 'SUPINE' || (sr.f.p === 'VPAR' && sr.f.t === 'PERF'))) { aciSum = c.inf - 1; aciIri = true; }
        }
        if (ir.isSum) {
          aciSum = idx.find((i) => { const r = C(W[i]); return r && !W[i].gov && r.f.p === 'VPAR' && r.f.t === 'PERF' && r.f.cs === 'ACC'; });
          // sumpturum esse = nehmen werde
          if (aciSum === undefined) { aciSum = idx.find((i) => { const r = C(W[i]); return r && r.f.p === 'VPAR' && r.f.t === 'FUT' && r.f.vo !== 'PASSIVE' && /ACC|NOM/.test(r.f.cs); }); aciFut = aciSum !== undefined; }
          if (aciSum === undefined) { aciSum = idx.find((i) => { const r = C(W[i]); return r && !W[i].gov && r.f.p === 'VPAR' && r.f.t === 'FUT' && r.f.vo === 'PASSIVE' && /ACC|NOM/.test(r.f.cs); }); aciGer = aciSum !== undefined; }
          if (aciSum === undefined) aciSum = null;
        }
      }
      // Nominalgruppen: Kopf + Attribute
      const attrOf = {};
      // Pronomen neben passendem Nomen sind Attribute (Gallis ipsis, ea ratione), sonst eigenstaendig
      // Relativer Satzanschluss: Relativpronomen am Satzanfang vor einem passenden Nomen ist Attribut wie hic
      // (Quibus rebus cognitis = His rebus cognitis = nachdem dies bekannt geworden war; Qua de causa; Quo ex oppido).
      // Nach si, nisi, ne, num ist qui/quis indefinit und vor einem passenden Nomen ebenfalls Attribut (si qua ex parte = wenn
      // von irgendeiner Seite). Das AcI-Subjekt ist nie zugleich Attribut (cognovit eos ad hostes fugisse: eos gehoert nicht zu hostes).
      const indefQ = (r, i) => /^(qui|quis)$/.test(lemOf(r)) && i > 0 && /^(si|nisi|ne|num|ni)$/.test(norm(W[i - 1].w));
      const attrPron = (r, i) => ['ADJECT', 'DEMONS', 'X', 'INDEF'].includes(r.kind) || /^(ipse|is|hic|ille|iste|idem)$/.test(lemOf(r)) || (i === 0 && !q && lemOf(r) === 'qui') || indefQ(r, i);
      const aciSubj = (i) => c.type === 'aci' && i === c.subj;
      // Supinum II mit seinem Adjektiv (t.supA aus app.js, Regel 1a) ist eine Gruppe, kein Attribut: hoc facile dictu est = dies ist leicht zu sagen
      const supAdj = new Map(idx.filter((i) => { const r = C(W[i]); return r && r.f.p === 'SUPINE' && r.f.cs === 'ABL' && idx.includes(W[i].supA); }).map((i) => [W[i].supA, i]));
      const heads = idx.filter((i) => { const r = C(W[i]); return r && !supAdj.has(i) && (r.f.p === 'N' || (r.f.p === 'PRON' && ((!attrPron(r, i) && !govAttr(i)) || aciSubj(i))) || (r.f.p === 'PRON' && attrPron(r, i) && !hasNoun(i))); });
      // Pronomen vor der Praeposition, das zum Nomen dahinter passt, ist dessen Attribut (qua de causa, quo in loco; decide Regel 1)
      function govAttr(i) { const t = W[i], r = C(t); return !!t.gov && t.gov.i > i && idx.some((j) => j > t.gov.i && W[j].gov && W[j].gov.i === t.gov.i && C(W[j]) && C(W[j]).f.p === 'N' && agree(C(W[j]).f, r.f)); }
      function hasNoun(i) { const r = C(W[i]); return idx.some((j) => j !== i && Math.abs(j - i) <= 3 && C(W[j]) && C(W[j]).f.p === 'N' && r.f.cs && agree(C(W[j]).f, r.f)); }
      idx.forEach((i) => {
        const r = C(W[i]);
        if (!r || heads.includes(i) || supAdj.has(i) || i === ppp || i === aciSum || i === finI || i === infI || (c.type === 'aa' && i === c.part)) return;
        if (!['ADJ', 'VPAR', 'PRON', 'NUM'].includes(r.f.p) || !r.f.cs) return;
        // esse ohne anderes Praedikat: Komparativ/Adjektiv ist Praedikatsnomen (murus altior erat)
        if (r.f.p === 'ADJ' && r.f.cmp === 'COMP' && isPredAdjRaw(i) && ppp === null) return;
        // ebenso ein Adjektiv direkt neben esse, das hinter seinem Nomen steht und kein Nomen hinter sich hat:
        // Galli fortissimi sunt = Die Gallier sind sehr tapfer (vorher "Die sehr tapferen Gallier sind"), oppidum magnum est.
        // Nicht bei Mengen- und Pronominaladjektiven (Hostes multi erant) und nicht, wenn ein Nomen folgt (erat magna multitudo).
        if (r.f.p === 'ADJ' && isPredAdjRaw(i) && ppp === null && fin && fin.isSum && Math.abs(i - finI) === 1 && !QUANT[lemOf(r)] &&
            !/^(omnis|totus|cunctus|ipse|solus|unus|nullus|alius|alter|reliquus|ceterus|multus|paucus|tantus|quantus|talis|qualis|noster|uester|suus|meus|tuus)$/.test(lemOf(r)) &&
            heads.some((h) => h < i && C(W[h]) && C(W[h]).f.p === 'N' && C(W[h]).f.cs === 'NOM' && agree(C(W[h]).f, r.f)) &&
            !idx.some((j) => j > i && j <= i + 3 && C(W[j]) && C(W[j]).f.p === 'N' && C(W[j]).f.cs === 'NOM' && agree(C(W[j]).f, r.f)) &&
            heads.filter((h) => C(W[h]) && C(W[h]).f.p === 'N' && C(W[h]).f.cs === 'NOM' && !W[h].gov).length === 1) return;
        let best = null, bd = 9;
        const q2 = /^(omnis|totus|cunctus|ipse|solus|unus|nullus)$/.test(lemOf(r));
        const verbBetween = (h) => W.some((u, j) => j > Math.min(h, i) && j < Math.max(h, i) && (!idx.includes(j) || (C(u) && C(u).f.p === 'V')));
        // von einer Praeposition regiertes Wort gehoert nur zu einem Nomen derselben Praeposition (ad deliberandum);
        // Personal- und Reflexivpronomen nehmen kein Pronomen ausser ipse als Attribut (ne quem post se hostem: quem gehoert zu hostem, nicht zu se)
        // Demonstrativpronomen und idem stehen vor ihrem Nomen: Zwischen zwei gleich weit entfernten passenden Nomen gewinnt das
        // folgende (alio ascensu eodem tempore = über einen anderen Aufstieg zur selben Zeit)
        const preN = !!DEM[lemOf(r)] || lemOf(r) === 'idem';
        const persH = (hr) => hr.f.p === 'PRON' && r.f.p === 'PRON' && /^(se|sui|ego|tu|nos|uos)$/.test(lemOf(hr)) && lemOf(r) !== 'ipse';
        // undeklinierte Grundzahl (quattuor legiones) gehoert zum Nomen im Plural direkt dahinter
        const numX = (h) => r.f.p === 'NUM' && r.f.cs === 'X' && +r.kind >= 2 && h === i + 1 && C(W[h]).f.n === 'P';
        // bei gleichem Abstand gewinnt das Nomen vor dem Pronomen: quod suum periculum = (das) seine Gefahr, nicht 'sein' am Relativpronomen
        heads.forEach((h) => { const hr = C(W[h]); if (W[i].gov && !(W[h].gov && W[h].gov.i === W[i].gov.i)) return; if (persH(hr)) return; const dd = Math.abs(h - i) + (hr.f.p === 'N' ? 0 : 0.5); if (hr.f.cs && (agree(hr.f, r.f) || numX(h)) && (dd < bd || (preN && h > i && dd === bd)) && Math.abs(h - i) <= 4 && (q2 || !verbBetween(h))) { best = h; bd = dd; } });
        if (best !== null) { (attrOf[best] = attrOf[best] || []).push(i); used.add(i); }
      });
      idx.forEach((i) => {
        const r = C(W[i]);
        if (r && (r.f.p === 'ADJ' || (r.f.p === 'PRON' && r.kind === 'ADJECT')) && r.f.cs && !used.has(i) && !heads.includes(i) && !supAdj.has(i) && i !== ppp && i !== aciSum && !(c.type === 'aa' && i === c.part) && !isPredAdjRaw(i)) heads.push(i);
      });
      function isPredAdjRaw(i) { const r = C(W[i]); return r && r.f.p === 'ADJ' && !(lemOf(r) === 'omnis' && r.f.n === 'P' && r.f.g === 'N') && (fin && fin.isSum || (c.type === 'aci' && C(W[c.inf]).isSum)) && (r.f.cs === 'NOM' || (c.type === 'aci' && r.f.cs === 'ACC')); }
      heads.sort((a, b) => a - b);
      // Genitiv von is (eius, eorum, earum) und Genitiv des relativen Satzanschlusses (Quorum ille precibus) bei einem Nomen stehen
      // im Deutschen als Possessiv VOR dem Nomen, ohne Artikel: eius adventu = bei seiner Ankunft (nicht "bei der Ankunft dessen").
      // Caesar stellt diesen Genitiv meist vor sein Nomen, deshalb zuerst das folgende Nomen; dazwischen duerfen nur dessen Attribute
      // stehen (eorum clandestina consilia) oder am Satzanfang das Subjekt (Quorum ille precibus), nie eine Praeposition oder ein Verb.
      // Sonst gehoert er zum Nomen davor (fratres eius = seine Brueder), aber nicht zu einem Eigennamen.
      // eius = "sein" bzw. "dessen": meist ist eine Person gemeint (Caesar, Vercingetorix); dass es bei weiblichem Bezugswort "ihr"
      // bzw. "deren" heisst, zeigt der Hinweis. Nach einem Mengenwort ist eorum partitiv und bleibt dort (nemo eorum = keiner von ihnen).
      const possOf = {}, possG = new Set();
      heads.forEach((h) => {
        const r = C(W[h]);
        if (r.f.p !== 'PRON' || r.f.cs !== 'GEN' || !(lemOf(r) === 'is' || (lemOf(r) === 'qui' && h === 0 && !q))) return;
        if (r.f.n === 'P' && [h - 1, h + 1].some((j) => heads.includes(j) && PARTIT.test(lemOf(C(W[j]))))) return;
        // Bezugswort eines Relativsatzes ist kein Possessiv: eorum mortem qui interierunt = den Tod derer, die umgekommen sind
        if (clauses.some((c2) => c2.type === 'rel' && c2.ante === h)) return;
        // Ziel: Nomen ohne eigenes Demonstrativ/Possessiv, nicht hinter einer fremden Praeposition, keine mehrwortige
        // Bedeutung ("nur eine geringe Anzahl" vertraegt kein Possessiv davor)
        const okN = (j) => heads.includes(j) && C(W[j]).f.p === 'N' && possOf[j] === undefined && !(W[j].gov && W[j].gov.i > h) && !/^[^[].*\s/.test(gloss(C(W[j]))) &&
          !(attrOf[j] || []).some((a) => { const al = lemOf(C(W[a])); return DEM[al] || POSS[al] || (al === 'qui' && a === 0); });
        // Reihenfolge: direkt dahinter (eius adventu), direkt davor ausser einem Subjekt im Nominativ (more eorum), weiter dahinter
        // (eorum clandestina consilia), zuletzt ein Nominativ davor (fratres eius)
        const okP = okN(h - 1) && !isProper(C(W[h - 1]), h - 1);
        let tgt = okN(h + 1) ? h + 1 : okP && C(W[h - 1]).f.cs !== 'NOM' ? h - 1 : null;
        for (let j = h + 2; j <= h + 3 && tgt === null; j++) {
          const mid2 = idx.filter((x) => x > h && x < j);
          if (!idx.includes(j) || mid2.length !== j - h - 1 || mid2.some((x) => C(W[x]) && /^(PREP|CONJ|V)$/.test(C(W[x]).f.p))) break;
          if (okN(j) && mid2.every((x) => (attrOf[j] || []).includes(x) || (h === 0 && heads.includes(x) && C(W[x]).f.cs === 'NOM'))) tgt = j;
        }
        if (tgt === null && okP) tgt = h - 1;
        if (tgt === null) return;
        possOf[tgt] = h; possG.add(h); used.add(h);
      });
      // Deutsches "sein/ihr" liest man leicht als Bezug auf das Subjekt. Hat das Subjekt dieselbe Zahl wie eius/eorum, steht deshalb
      // "dessen/deren" (Eorum impetum Galli sustinere non potuerunt = Deren Angriff konnten die Gallier nicht aushalten; Caesar eius
      // consilium cognovit = Caesar erfuhr dessen Plan), sonst "sein/ihr" (Eius adventu Bituriges = Bei seiner Ankunft ... die Biturigen).
      // Der relative Satzanschluss im Genitiv wird immer "dessen/deren" (Quorum ille precibus = durch deren Bitten).
      const subjV = c.type === 'aa' || c.type === 'aci' || c.pc ? mf : fin;
      const subjN = subjV && (subjV.f.pe || '3') === '3' ? (subjV.f.n === 'P' ? 'P' : 'S') : null;
      const possWord = (g2) => {
        const pr = C(W[g2]), pn = pr.f.n === 'P' ? 'P' : 'S';
        if (lemOf(pr) === 'qui' || pn === subjN) return { w: pn === 'P' || pr.f.g === 'F' ? 'deren' : 'dessen', infl: false };
        return { w: pn === 'P' ? 'ihr' : 'sein', infl: true };
      };
      // Genitiv-Attribut an vorangehendes/folgendes Nomen haengen
      const genOf = {};
      heads.forEach((h) => {
        const r = C(W[h]);
        if (r.f.cs !== 'GEN' || possG.has(h)) return;
        // Bei gleichem Abstand gewinnt das vorangehende Nomen, ausser es ist eine feste Zeitangabe im Ablativ (prima luce, eo die,
        // media nocte) und dahinter steht ein Nomen: Prima luce hostium acies = bei Tagesanbruch die Schlachtreihe der Feinde
        // (nicht "beim ersten Licht der Feinde"). Mengenwoerter behalten den Genitiv: magno numero militum = mit einer großen Zahl Soldaten.
        const closed = (j) => j < h && TIME[lemOf(C(W[j]))] && C(W[j]).f.cs === 'ABL' && heads.includes(h + 1) && C(W[h + 1]) && C(W[h + 1]).f.p === 'N';
        const cand = heads.filter((j) => j !== h && !possG.has(j) && Math.abs(j - h) <= 2 && (C(W[j]).f.cs !== 'GEN' || j === h - 1) && !(j === h - 2 && heads.includes(h - 1)))
          .sort((a, b) => Math.abs(a - h) - Math.abs(b - h) || (closed(a) - closed(b)) || a - b);
        const nb = cand[0];
        if (nb !== undefined) { (genOf[nb] = genOf[nb] || []).push(h); used.add(h); }
      });
      // Genitiv + causa/gratia: "wegen ..." bzw. mit nd-Form "um ... zu ..."; causa selbst faellt weg
      const causaGen = new Set();
      heads.forEach((k) => {
        const r = C(W[k]);
        if (r.f.p !== 'N' || r.f.cs !== 'ABL' || !/^(causa|gratia)$/.test(lemOf(r))) return;
        const gs = [];
        for (let j = k - 1; j >= 0 && idx.includes(j); j--) {
          const q2 = C(W[j]);
          if (!q2) break;
          if (heads.includes(j) && q2.f.cs === 'GEN') { gs.push(j); continue; }
          if ((['ADJ', 'PRON', 'NUM', 'VPAR'].includes(q2.f.p) && q2.f.cs === 'GEN') || q2.f.p === 'CONJ' || /^(non|haud)$/.test(lemOf(q2))) continue;
          break;
        }
        if (!gs.length) return;
        gs.forEach((g2) => { causaGen.add(g2); used.delete(g2); Object.keys(genOf).forEach((x) => { genOf[x] = genOf[x].filter((y) => y !== g2); }); });
        used.add(k);
      });
      // Apposition: zwei Nomen im selben Fall bezeichnen dasselbe (Schwaeche Nr. 7). Der Name ist das Hauptwort, das andere
      // wird angehaengt und faellt als eigenes Satzglied weg:
      //  - direkt nebeneinander, Name + Titel/Gattung (APPN): flumen Ligerim = den Fluss Liger, Labienum legatum = den Legaten
      //    Labienus; zwei Namen: Titus Labienus
      //  - zwischen Kommas hinter dem Namen: Gergoviam, Arvernorum oppidum, = Gergovia, die Stadt der Arverner,
      //    Vercingetorix, Celtilli filius, = Vercingetorix, der Sohn des Celtillus,
      const appOf = {}, appOther = new Set();
      const sameGov = (a, b) => (!W[a].gov && !W[b].gov) || (W[a].gov && W[b].gov && W[a].gov.i === W[b].gov.i);
      const persName = (j) => { const q2 = j >= 0 && W[j] && C(W[j]); return q2 && q2.f.p === 'N' && isProper(q2, j) && /^[NP]$/.test(q2.kind || '') && q2.f.n !== 'P'; };
      // 1. Namenskette einer Person (Vorname, Familienname, Beiname): Gaius Antistius Reginus; nicht bei Voelkerlisten (-que, Plural)
      heads.forEach((a) => {
        const b = a - 1;
        if (!persName(a) || !persName(b) || !heads.includes(b) || used.has(b) || W[a].seg !== W[b].seg || C(W[b]).f.cs !== C(W[a]).f.cs || !sameGov(a, b) || C(W[a]).tack === 'que') return;
        appOf[a] = { nm: b }; used.add(b); appOther.add(b);
      });
      const chainStart = (a) => (appOf[a] && appOf[a].nm !== undefined ? chainStart(appOf[a].nm) : a);
      // 2. Titel/Gattung direkt daneben (APPN) und Apposition zwischen Kommas hinter dem Namen
      //    (nicht bei Verben mit doppeltem Akkusativ: Vercingetorigem imperatorem probaverunt = als Feldherrn)
      heads.forEach((a) => {
        const ra = C(W[a]);
        if (!ra || ra.f.p !== 'N' || !isProper(ra, a) || used.has(a) || appOther.has(a)) return;
        const s0 = chainStart(a);
        heads.forEach((b) => {
          if (b === a || used.has(b) || appOther.has(b)) return;
          const rb = C(W[b]);
          if (!rb || rb.f.p !== 'N' || rb.f.cs !== ra.f.cs || isProper(rb, b)) return;
          // Apposition zu einem Praepositionalobjekt haengt nicht selbst an der Praeposition: ad Gergoviam, Arvernorum oppidum
          const sg = sameGov(a, b), sgAp = sg || (W[a].gov && !W[b].gov);
          const ap = appOf[a] = appOf[a] || {};
          const take = (k) => { ap[k] = b; used.add(b); appOther.add(b); };
          if ((b === s0 - 1 || b === a + 1) && W[b].seg === W[a].seg) {
            if (sg && rb.f.n === ra.f.n && APPN.test(lemOf(rb)) && ap.ti === undefined && !(fin && PREDV.test(lemOf(fin)))) take('ti');
            return;
          }
          // zwischen Kommas: b steht im naechsten Abschnitt kurz hinter a, der Abschnitt hat kein Verb und endet mit Komma.
          // Vorsicht, damit nur echte Appositionen greifen: a steht direkt vor dem Komma (hoechstens eigene Attribute dazwischen:
          // Vercassivellauno Arverno, consobrino ...), gleicher Numerus, b ist das erste Nomen seines Abschnitts und nicht mit
          // et/-que gereiht (Lucterium Cadurcum, summae hominem audaciae / dux et princeps bleiben wie bisher).
          const between = W.map((u, j) => j).filter((j) => j > a && j < b && W[j].seg === W[a].seg);
          const segB = W.map((u, j) => j).filter((j) => W[j].seg === W[b].seg);
          if (sgAp && ap.ap === undefined && b > a && W[b].seg === W[a].seg + 1 && b - a <= 4 && !W.some((u) => u.seg === W[b].seg && u.R && u.R[u.ch] && ['V', 'VPAR'].includes(u.R[u.ch].f.p)) &&
              W.some((u, j) => j > b && u.seg === W[b].seg + 1) && rb.f.n === ra.f.n &&
              between.every((j) => (attrOf[a] || []).includes(j)) &&
              !segB.some((j) => j < b && heads.includes(j) && C(W[j]).f.cs !== 'GEN') &&
              !segB.some((j) => (W[j].w && /^(et|atque|ac)$/.test(norm(W[j].w))) || (C(W[j]) && C(W[j]).tack === 'que'))) {
            take('ap');
            // Genitiv im Abschnitt der Apposition gehoert zu ihr: Arvernorum oppidum = die Stadt der Arverner
            Object.keys(genOf).forEach((x) => { const mv = genOf[x].filter((g2) => W[g2].seg === W[b].seg && +x !== b); if (mv.length) { genOf[x] = genOf[x].filter((g2) => !mv.includes(g2)); genOf[b] = [...(genOf[b] || []), ...mv]; } });
          }
        });
        if (appOf[a] && !Object.keys(appOf[a]).length) delete appOf[a];
      });
      const fullName = (h) => (appOf[h] && appOf[h].nm !== undefined ? fullName(appOf[h].nm) + ' ' : '') + gloss(C(W[h]));
      const ndOf = (h) => (attrOf[h] || []).find((a) => { const ar = C(W[a]); return ar.f.p === 'VPAR' && ar.f.t === 'FUT' && ar.f.vo === 'PASSIVE'; });
      // "um den Plan zu fassen": Nominalgruppe ohne die nd-Form + zu-Infinitiv
      function ndPhrase(h, nd) {
        attrOf[h] = (attrOf[h] || []).filter((a) => a !== nd);
        const nr = C(W[nd]);
        let v = gloss(nr);
        const io = (IDIOM[lemOf(nr)] || {})[lemOf(C(W[h]))];
        if (io) v = io.replace(/^!/, '');
        return 'um ' + np(h, 3, { bare: 'mass' }) + ' ' + zuInf(v);
      }

      // Subjekt
      let subjI = null, subj2 = null;
      // die Partizip-/Supinum-Form der zusammengesetzten Infinitive (spoliatum iri, sumpturum esse) ist nie selbst Subjekt
      if (c.type === 'aci') subjI = c.subj !== undefined && c.subj === aciSum ? null : c.subj;
      else if (c.type === 'aa') subjI = c.noun;
      else if (fin && fin.f.m !== 'IMP' && !c.shared && !c.pc) {
        const nomH = idx.filter((i) => { const r = C(W[i]); return r && !W[i].gov && !used.has(i) && heads.includes(i) && r.f.cs === 'NOM' && i !== ppp && !(c.type === 'rel' && i === c.start); });
        if (fin.f.n === 'P') {
          for (const a of nomH) {
            const cj = idx.includes(a + 1) && C(W[a + 1]) && C(W[a + 1]).f.p === 'CONJ' && /^(et|atque|ac)$/.test(norm(W[a + 1].w));
            const b = nomH.find((x) => (x === a + 1 && C(W[x]).tack === 'que') || (cj && x === a + 2));
            if (b !== undefined) { subjI = a; subj2 = b; used.add(b); if (cj) used.add(a + 1); break; }
          }
        }
        if (subjI === null) {
          const cand = nomH.filter((i) => C(W[i]).f.n === fin.f.n || C(W[i]).f.n === 'X');
          subjI = cand.length ? cand[0] : null;
        }
      }
      // Unpersoenliches Passiv intransitiver Verben (Liste IMPPASS oder INTRANS im Woerterbuch) ohne Subjekt: deutsch "man" + Aktiv.
      // Pugnatur omnibus locis = Man kaempft an allen Stellen; Eo cum esset ventum = Als man dorthin gekommen war;
      // Huc concurritur = Man laeuft hierher zusammen. Ein intransitives Verb hat kein Objekt, das Subjekt des Passivs werden koennte,
      // also ist "er wurde gekaempft" immer falsch. Gerundivum (Pugnandum est) = man muss kaempfen.
      const impI = (r) => r && (IMPPASS.test(lemOf(r)) || r.kind === 'INTRANS');
      let manP = false;
      // Mit Urheber (a/ab + Person) wird der Urheber Subjekt des aktiven Satzes: ab nostris occurrebatur = die Unseren liefen
      // entgegen; summa vi ab utrisque contenditur = beide kämpfen mit höchster Kraft. Das Verb richtet sich nach ihm.
      const agentI = idx.find((i) => W[i].gov && W[W[i].gov.i] && /^(a|ab|abs)$/.test(norm(W[W[i].gov.i].w)) && heads.includes(i) && C(W[i]) &&
        (C(W[i]).f.p === 'PRON' || /^[PGN]$/.test(C(W[i]).kind || '') || /^(noster|uester|suus|meus|tuus|uterque|alter|omnis|reliquus|ceterus)$/.test(lemOf(C(W[i])))));
      if (fin && !c.pc && !c.shared && c.nci === undefined && c.type !== 'aci' && c.type !== 'aa' && subjI === null && (fin.f.pe || '3') === '3' && fin.f.n === 'S' &&
          !idx.some((i) => !W[i].gov && heads.includes(i) && C(W[i]) && C(W[i]).f.cs === 'NOM' && i !== ppp)) {
        let act = false;
        if (!fin.isSum && fin.f.p === 'V' && fin.f.vo === 'PASSIVE' && !fin.f.dep && impI(fin)) {
          act = true; fin = Object.assign({}, fin, { f: Object.assign({}, fin.f, { vo: 'ACTIVE' }) });
        } else if (fin.isSum && ppp !== null && C(W[ppp]).f.g === 'N' && C(W[ppp]).f.n === 'S' && !C(W[ppp]).f.dep && impI(C(W[ppp]))) {
          act = true; if (!ger) C(W[ppp]).f = Object.assign({}, C(W[ppp]).f, { dep: true });   // wie ein Deponens: ventum est = man kam
        }
        if (act && agentI !== undefined && !ger) {
          subjI = agentI; used.add(W[agentI].gov.i);
          fin = Object.assign({}, fin, { f: Object.assign({}, fin.f, { n: C(W[agentI]).f.n === 'P' ? 'P' : 'S' }) });
        } else if (act) manP = true;
      }
      // suus bezieht sich auf das Subjekt: im Plural "ihr" (Galli suos reduxerunt = die Gallier führten die Ihren zurück,
      // caede suorum visa = das Gemetzel unter den Ihren), sonst "sein". Im Abl. abs., AcI und Partizip als Relativsatz
      // ist das Subjekt des Hauptsatzes gemeint. Im konjunktivischen Gliedsatz kann suus auch das Hauptsatz-Subjekt meinen
      // (legatos mittit, qui de suo adventu doceant = die von seiner Ankunft berichten sollen): "ihr" dann nur, wenn beide im Plural stehen.
      const reflV = c.type === 'aa' || c.type === 'aci' || c.pc || (fin && fin.f.m === 'SUB' && (c.type === 'sub' || c.type === 'rel') && !(mf && mf.f.n === 'P' && (mf.f.pe || '3') === '3')) ? mf : fin;
      const possStem = (al) => (al === 'suus' && reflV && reflV.f.n === 'P' && (reflV.f.pe || '3') === '3' ? 'ihr' : POSS[al]);
      const resDem = c.type === 'aa' && lemOf(C(W[c.noun])) === 'res' && (attrOf[c.noun] || []).some((a) => DEM[lemOf(C(W[a]))] || (a === 0 && !q && lemOf(C(W[a])) === 'qui'));
      // "alles" als Subjekt (omnia ohne Nomen) verlangt im Deutschen den Singular: Omnia parata erant = Alles war bereit
      if (fin && subjI !== null && subjI !== undefined && subj2 === null && C(W[subjI]) && lemOf(C(W[subjI])) === 'omnis' && C(W[subjI]).f.p === 'ADJ' &&
          C(W[subjI]).f.n === 'P' && C(W[subjI]).f.g === 'N' && !(attrOf[subjI] || []).length && (fin.f.pe || '3') === '3')
        fin = Object.assign({}, fin, { f: Object.assign({}, fin.f, { n: 'S' }) });
      // Pronomen fuer fehlendes Subjekt
      const pe = fin ? (fin.f.pe || '3') : '3', nu = fin ? (fin.f.n === 'P' ? 'P' : 'S') : 'S';
      const pronSubj = () => (pe === '1' || pe === '2') ? PERS[pe + nu][0] : nu === 'P' ? 'sie' : 'er';

      // ----- Nominalgruppe auf Deutsch -----
      function np(h, gc, opt = {}) {
        const r = C(W[h]);
        const num = r.f.n === 'P' ? 'P' : 'S';
        const lem = lemOf(r);
        const parts = [];
        if (r.f.p === 'PRON' || (r.f.p === 'ADJ' && !attrOf[h])) {
          const pr = pronoun(r, gc, num, lem, h);
          if (pr !== null) return pr + genTail(h) + relTail(h);
        }
        let word = gloss(r);
        const proper = isProper(r, h);
        const ni = nounInfo(word);
        let g = ni.g;
        // unbekanntes Volks- oder Personenwort auf -e ist im Deutschen schwach maskulin: der Germane, die Germanen, dem Germanen
        const weakM = !ni.f && /[^e]e$/.test(word) && r.f.g === 'M' && /^[GP]$/.test(r.kind || '');
        if (weakM) g = 'M';
        let gnum = num;
        if (num === 'P' && /\(Pl\. /.test(r.de || '') && !ni.pl) gnum = 'S';
        if (num === 'P' && SGPL.has(word)) gnum = 'S';
        // Masseinheit nach Zahlwort bleibt im Singular: duodecim pedum = zwölf Fuß (nicht "zwölf Füße")
        const measure = num === 'P' && word === 'Fuß' && (attrOf[h] || []).some((a) => C(W[a]).f.p === 'NUM');
        if (measure) gnum = 'S';
        const attrs = (attrOf[h] || []).sort((a, b) => a - b);
        // Fluesse haben im Deutschen den Artikel: der Rhein, die Rhone, der Liger (zum Rhein, über den Rhein, jenseits des Rheins)
        const river = proper && num !== 'P' && RIVER(r);
        if (river) { const dm = /^(der|die|das) /.exec(r.de || ''); g = dm ? { der: 'M', die: 'F', das: 'N' }[dm[1]] : 'M'; }
        let art = opt.noArt ? 'none' : river ? 'def' : proper ? (num === 'P' ? 'def' : 'none') : opt.indef && num === 'S' ? 'indef' : 'def';
        const pre = [], post = [], fixed = new Set();   // fixed: schon gebeugte Possessivpronomen (alle unsere ...)
        let rest = false;
        attrs.forEach((a) => {
          const ar = C(W[a]), al = lemOf(ar);
          if (indefQ(ar, a)) { fixed.add(pre.length); pre.push(num === 'P' ? 'irgendwelch' + DERW.P[gc] : 'irgend' + INDEF[g][gc]); art = 'poss'; return; }
          if (DEM[al] || (al === 'qui' && a === 0 && !q)) { pre.push(demWord(DEM[al] ? al : 'hic', gc, gnum === 'P' ? 'P' : g)); art = 'def0'; return; }
          if (POSS[al]) { fixed.add(pre.length); pre.push(possStem(al) + EINW[gnum === 'P' ? 'P' : g][gc]); art = 'poss'; return; }
          // qui/quis als Attribut im Satz: quo in loco = an welcher Stelle; si qua ex parte = wenn von irgendeiner Seite
          if (al === 'qui' || al === 'quis') {
            const k2 = gnum === 'P' ? 'P' : g;
            pre.push('welch' + DERW[k2][gc]); art = 'def0'; return;
          }
          // quisque als Attribut wie omnis im Singular: quaque ex parte = aus jedem Teil
          if (al === 'omnis' || al === 'cunctus' || al === 'totus' || al === 'quisque') {
            if (num === 'P') { pre.push('all' + DERW.P[gc]); art = 'def0'; return; }
            if (proper) { pre.push('ganz'); return; }
            if (al === 'totus') { pre.push('ganz='); return; }   // totius exercitus = des ganzen Heeres (gebeugt, mit Artikel); tota Gallia = ganz Gallien
            pre.push('jed' + DERW[g][gc]); art = 'def0'; return;
          }
          // uterque als Attribut: Plural "die beiden" (utrisque castris = den beiden Lagern), Singular "jeder" (utraque ripa = jedes Ufer)
          if (al === 'uterque') { if (gnum === 'P') { pre.push('beid'); art = 'def'; } else { pre.push('jed' + DERW[g][gc]); art = 'def0'; } return; }
          if (al === 'ipse') { post.push('selbst'); return; }
          // idem als Attribut: bestimmter Artikel + "selb" in einem Wort (in eandem partem = in denselben Teil; vorher "in den derselben Teil")
          if (al === 'idem') { pre.push('selb'); art = 'def'; return; }
          // reliquus/ceterus = "die übrigen": mit bestimmtem Artikel (reliquis civitatibus = den übrigen Stämmen), anders als
          // multi/pauci (viele, wenige), die ohne Artikel stehen; hinter "alle/diese" (ex reliquis omnibus partibus = aus allen
          // übrigen Teilen), deshalb erst nach der Schleife eingefuegt
          if (al === 'reliquus' || al === 'ceterus') { rest = true; return; }
          if (QUANT[al]) { pre.push(QUANT[al] + (num === 'P' ? ['e', 'er', 'en', 'e'][gc] : DERW[g][gc])); art = 'q'; return; }
          if (al === 'unus' && num === 'S' && ar.f.s !== 'ORD') { pre.push(INDEF[g][gc]); if (art === 'def') art = 'none0'; return; }
          if ((ar.f.p === 'NUM' || /^(duo|tres)$/.test(al)) && ar.f.s !== 'ORD') { pre.push(gloss(ar).split(' ')[0]); if (art === 'def') art = 'none0'; return; }
          let aw = ar.f.p === 'VPAR' ? partWord(ar) : gloss(ar);
          // superior bei Zeitwoertern = frueher: superioribus diebus = in den früheren Tagen, superiore bello = im früheren Krieg
          if (ar.f.p === 'ADJ' && ar.f.cmp === 'COMP') aw = al === 'superus' && /^(dies|annus|tempus|bellum|proelium|uictoria|pugna|nox|aestas|hiems|mensis)$/.test(lem) ? 'früher' : CMPL[al] || cmpForm(aw);
          if (ar.f.p === 'ADJ' && (ar.f.cmp === 'SUPER' || SUPL[al])) aw = supWord(al, aw);
          if (al === 'tantus') aw = 'so groß';
          if (/\s/.test(aw) && !/^(sehr|so) /.test(aw)) { post.push(aw); return; }
          pre.push(aw);
        });
        if (rest) {
          let k = 0; while (k < pre.length && /^(dies|jen|all|jed|welch|irgend|mein|dein|sein|ihr|unser|eur)/.test(pre[k])) k++;
          const fx = [...fixed].map((f) => (f >= k ? f + 1 : f)); fixed.clear(); fx.forEach((f) => fixed.add(f));
          pre.splice(k, 0, 'übrig');
        }
        // Possessivpronomen aus dem Genitiv von is: eius adventu = seine Ankunft; nach "alle": omnes eorum milites = alle ihre Soldaten
        const pw = possOf[h] !== undefined ? possWord(possOf[h]) : null;
        const possW = pw ? pw.w + (pw.infl ? EINW[gnum === 'P' ? 'P' : g][gc] : '') : null;
        if (pw && art !== 'def0') art = pw.infl ? 'poss' : 'none';   // nach dessen/deren starke Endung: deren großer Angriff
        // Kein Artikel (Latein hat keinen; der Aufrufer sagt mit opt.bare, wo das Deutsche ihn weglaesst), nur wenn nichts die
        // Gruppe naeher bestimmt (Pronomen, Genitiv, Relativsatz, ganz/selbst):
        //  - 'mass': Stoff- und Abstraktnomen (MASS) im Singular als Objekt: frumentum comparare = Getreide beschaffen,
        //    auxilium petere = Hilfe erbitten, pacem dare = Frieden geben; mit opt.kein nach Verneinung: frumentum non habebant
        //    = sie hatten kein Getreide (statt "das Getreide nicht")
        //  - 'all': nach sine jedes Nomen: sine duce et sine equitatu = ohne Anführer und ohne Reiterei, sine armis = ohne Waffen
        if (opt.bare && art === 'def' && !proper && possW === null && !(genOf[h] || []).length && !relAt(h) && !post.length && !pre.includes('ganz=') &&
            (opt.bare === 'all' || (gnum === 'S' && MASS.has(word)))) { art = opt.kein && opt.bare === 'mass' ? 'kein' : 'none'; bareHit = true; }
        const an = gnum;
        const artWord = art === 'def' ? (an === 'P' ? ART.P[gc] : ART[g][gc]) : art === 'indef' ? INDEF[g][gc] : art === 'kein' ? 'k' + INDEF[g][gc] : '';
        // nach einem Possessivpronomen im Plural schwache Endung wie nach dem Artikel: seine großen Pläne
        const adjArt = art === 'def' || art === 'def0' || (art === 'poss' && gnum === 'P') ? 'def' : art === 'indef' || art === 'poss' || art === 'kein' ? 'indef' : 'none';   // 'q' (viele) -> stark
        if (pre.includes('ganz')) pre.splice(pre.indexOf('ganz'), 1), parts.push('ganz');
        const decl = pre.map((p, k2) => {
          if (fixed.has(k2)) return p;
          if (p === 'ganz=') return adjForm('ganz', gc, g, gnum, adjArt);
          if (/^(dies|jen|all|jed|mein|dein|sein|ihr|unser|eur|ganz|viel|wenig|einig|manch|übrig|welch|irgend)/.test(p) && k2 === 0 && art !== 'def' && art !== 'indef' && art !== 'none') return p;
          if (/^\d|^(zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|ein|eine|einer|einem|einen|eines|[a-zäöüß]*(zehn|zig|ßig|hundert|tausend))$/.test(p)) return p;   // Grundzahlen bleiben ungebeugt
          const sm = p.match(/^(sehr|so) (.+)$/);
          if (sm) return sm[1] + ' ' + adjForm(sm[2], gc, g, gnum, adjArt);
          return adjForm(p, gc, g, gnum, adjArt);
        });
        if (lem === 'ratio' && opt.weise) word = 'Weise';
        // milia passuum = Meilen
        if ((lem === 'milium' || lem === 'mille') && (genOf[h] || []).some((g2) => lemOf(C(W[g2])) === 'passus')) { word = 'Meilen'; genOf[h] = genOf[h].filter((g2) => lemOf(C(W[g2])) !== 'passus'); }
        let noun = weakM ? word + (gnum === 'S' && gc === 0 ? '' : 'n') : river ? word + (gc === 1 && g !== 'F' && !/[sxzß]$/.test(word) ? 's' : '') : proper && num !== 'P' ? word : measure ? word : nounForm(word, gc, gnum, adjArt);
        if (appOf[h]) {
          const ap = appOf[h];
          const nameW = river ? noun : word;
          // Attribute bleiben erhalten: Gentilname als Adjektiv (Lucius Fabius) hinter den Namen, sonstige Adjektive davor
          // (Vercassivellauno Arverno, consobrino Vercingetorigis = mit dem Arverner ... ; hier "arvernischem Vercassivellaunus")
          const nameAdj = attrs.filter((a2) => C(W[a2]).f.p === 'ADJ' && /^[A-ZÄÖÜ]/.test(gloss(C(W[a2])))).map((a2) => gloss(C(W[a2])).split(' ')[0]);
          const declL = decl.filter((d) => !/^[A-ZÄÖÜ]/.test(d));
          const full = (declL.length ? declL.join(' ') + ' ' : '') + (ap.nm !== undefined ? fullName(ap.nm) + ' ' : '') + (nameAdj.length ? nameW + ' ' + nameAdj.join(' ') : '') + (nameAdj.length ? '' : (gc === 1 && (ap.nm !== undefined || ap.ti !== undefined) && !/[sxzß]$/.test(nameW) ? nameW + 's' : nameW));
          // Titel vor dem Namen; legatus heisst neben einem Namen "Legat" (Caesars Unterfeldherr), nicht "Gesandter"
          // Relativsatz zum Titel erst hinter den Namen: ad flumen Ligerim, quod ... = zum Fluss Liger, der ...
          const tiRel = ap.ti === undefined ? '' : relTail(ap.ti);
          const ti = ap.ti === undefined ? '' : (lemOf(C(W[ap.ti])) === 'legatus' ? ART.M[gc] + ' ' + nounForm('Legat', gc, 'S') : np(ap.ti, gc)) + ' ';
          const tail = ap.ap === undefined ? '' : ', ' + np(ap.ap, gc) + ',';
          return (!ti && ap.nm === undefined && gc === 1 && !/[sxzß]$/.test(nameW) ? nameW + 's' : ti + full) + tiRel + tail + genTail(h) + relTail(h);
        }
        if (!river && proper && num !== 'P' && gc === 1 && !attrs.length && possW === null && /^[A-ZÄÖÜ]/.test(word)) return (/[sxzß]$/.test(word) ? 'des ' + word : word + 's') + genTail(h) + relTail(h);   // des Vercingetorix, Caesars
        if (!/^[A-ZÄÖÜ\[]/.test(noun) && !proper && r.f.p !== 'N') noun = noun.charAt(0).toUpperCase() + noun.slice(1);   // substantiviertes Adjektiv
        if (artWord && /^selb/.test(decl[0] || '')) { parts.push(artWord + decl[0]); decl.shift(); }
        else { parts.push(artWord); if (/^selb/.test(decl[0] || '')) decl.shift(); }   // eodem illo munere: neben einem Demonstrativ entfällt "selb
        parts.push(...(possW === null ? decl : /^all/.test(decl[0] || '') ? [decl[0], possW, ...decl.slice(1)] : [possW, ...decl]), noun, ...post);
        return parts.filter(Boolean).join(' ') + genTail(h) + relTail(h);
      }
      function isProper(r, h) { return r.f.p === 'N' && (r.kind === 'N' || /^[A-Z]/.test((r.en || '').trim()) || (/^[A-Z]/.test(W[h].w) && h > 0)); }
      // partitiver Genitiv von is nach einem Mengenwort: nemo eorum = keiner von ihnen, pars eorum = ein Teil von ihnen
      function genTail(h) { return (genOf[h] || []).map((g2) => ' ' + (lemOf(C(W[g2])) === 'is' && C(W[g2]).f.n === 'P' && PARTIT.test(lemOf(C(W[h]))) ? 'von ' + PERS[C(W[g2]).f.n === 'P' ? 'P' : 'M'][2] : np(g2, 1))).join(''); }
      // Verb der Bewegung im Satz (finites Verb, Partizip oder Infinitiv)
      // (castra movere = aufbrechen, iter facere = marschieren zaehlen mit)
      function motionCl() {
        const has = (l) => idx.some((j) => C(W[j]) && lemOf(C(W[j])) === l);
        return idx.some((j) => { const q2 = C(W[j]); return q2 && ['V', 'VPAR'].includes(q2.f.p) && MOTIONV.test(lemOf(q2)); }) || (has('iter') && has('facio'));
      }
      // Richtungsakkusativ: Staedtename (Ortsname, kein Fluss) oder domum, ohne Praeposition, im Satz mit Verb der Bewegung
      function dirAcc(j) {
        const q2 = C(W[j]);
        if (!q2 || q2.f.p !== 'N' || q2.f.cs !== 'ACC' || W[j].gov || q2.f.n === 'P' || j === subjI) return false;
        const place = (q2.kind === 'L' && isProper(q2, j) && !RIVER(q2)) || (lemOf(q2) === 'domus' && !(attrOf[j] || []).length);
        return place && motionCl();
      }
      // Akkusativobjekt im Satz (kein Subjekt, keine Praeposition, keine Richtungsangabe wie Romam, domum)
      function accObj() { return idx.some((j) => heads.includes(j) && !W[j].gov && j !== subjI && C(W[j]) && C(W[j]).f.cs === 'ACC' && ['N', 'PRON', 'ADJ'].includes(C(W[j]).f.p) && !dirAcc(j)); }
      // steht hinter h ein Relativsatz, der sich auf h bezieht? (wie relTail, aber ohne ihn zu platzieren)
      function relAt(h) { return clauses.some((c2) => c2.type === 'rel' && !c2.placed && typeof rendered[c2.id] === 'function' && (c2.ante !== undefined ? c2.ante === h : (c2.start > h && c2.start - h <= 3 && W[c2.start] && C(W[h])))); }
      function relTail(h) {
        // Bezugswort steht fest (Kongruenz), sonst das naechste Nomen davor
        const rc = clauses.find((c2) => c2.type === 'rel' && !c2.placed && (c2.ante !== undefined ? c2.ante === h : (c2.start > h && c2.start - h <= 3 && W[c2.start] && C(W[h]))));
        if (!rc || typeof rendered[rc.id] !== 'function') return '';
        rc.placed = true; rc.ante = h;
        return ', ' + rendered[rc.id](false) + ',';
      }
      // Pronomen
      function pronoun(r, gc, num, lem, h) {
        const g = r.f.g === 'F' ? 'F' : r.f.g === 'N' ? 'N' : 'M';
        if (lem === 'ego' || lem === 'nos') return PERS[(lem === 'ego' ? '1S' : '1P')][gc];
        if (lem === 'tu' || lem === 'uos') return PERS[(lem === 'tu' ? '2S' : '2P')][gc];
        // se als AcI-Subjekt meint das Subjekt des Verbs, von dem der AcI abhaengt: "dass er ...", nach putabant "dass sie ..."
        if ((lem === 'se' || lem === 'sui') && c.type === 'aci' && h === c.subj) { const mr = aciGovR(c); return mr && mr.f.n === 'P' ? 'sie' : (mr && mr.f.pe === '1') ? 'ich' : 'er'; }
        if ((lem === 'se' || lem === 'sui') && zuSe.has(h)) return PERS[nu === 'P' ? 'P' : 'M'][gc];
        if (lem === 'se' || lem === 'sui') return gc === 1 ? 'seiner' : REFL[pe + nu] && c.type !== 'aci' ? REFL[pe + nu] : 'sich';
        // Genitiv Plural von is als Bezugswort eines Relativsatzes heisst "derer" (eorum mortem qui interierunt = den Tod derer, die ...)
        const isAnte = h !== undefined && clauses.some((c2) => c2.type === 'rel' && c2.ante === h);
        // ea, quae = das, was (Neutrum Plural als Bezugswort eines Relativsatzes)
        if (lem === 'is' && num === 'P' && r.f.g === 'N' && (isAnte || (h !== undefined && relAt(h))) && gc !== 1) return ['das', '', 'dem', 'das'][gc];
        if (lem === 'is') return gc === 1 ? (num === 'P' ? (isAnte ? 'derer' : 'deren') : g === 'F' ? 'deren' : 'dessen') : (num !== 'P' && g === 'N' && (gc === 0 || gc === 3)) ? 'dies' : PERS[num === 'P' ? 'P' : g][gc];
        if (DEM[lem]) return demWord(lem, gc, num === 'P' ? 'P' : g);
        if (lem === 'ipse') return (num === 'P' ? 'sie' : PERS[g][0]) + ' selbst';
        // schwache Endung: Nom. Sg. und Akk. Sg. f./n. auf -e (dasselbe, dieselbe), sonst -en (denselben, demselben)
        if (lem === 'idem') return (num === 'P' ? ART.P[gc] : ART[g][gc]) + (num === 'S' && (gc === 0 || (gc === 3 && g !== 'M')) ? 'selbe' : 'selben');
        const prevW = h > 0 ? norm(W[h - 1].w) : '';
        if ((lem === 'qui' || lem === 'quis') && /^(si|nisi|ne|num|ni)$/.test(prevW)) return ['jemand', 'jemandes', 'jemandem', 'jemanden'][gc];   // si quis = wenn jemand
        // relativer Satzanschluss: Qui ... = Dieser ..., Quae ... = Dies ...
        if (lem === 'qui' && h === 0 && !q && c.type !== 'rel') return demWord('hic', gc, num === 'P' ? 'P' : g);
        if (lem === 'qui' && r.kind === 'REL' && c.type === 'rel') {
          // nach "alles" / "das" (omnia, ea, haec als Neutrum Plural ohne Nomen) heisst das Relativpronomen "was": omnia, quae imperaverat
          // = alles, was er befohlen hatte
          if (c.ante !== undefined && (gc === 0 || gc === 3) && (() => { const ar = C(W[c.ante]); return ar && ar.f.n === 'P' && ar.f.g === 'N' && !(attrOf[c.ante] || []).length &&
            (/^(is|hic|ille|idem)$/.test(lemOf(ar)) || (lemOf(ar) === 'omnis' && ar.f.p === 'ADJ')); })()) return 'was';
          let gg = num === 'P' ? 'P' : g;
          if (c.ante !== undefined && num === 'S') { const ar = C(W[c.ante]); if (ar && ar.f.p === 'N') gg = nounInfo(gloss(ar)).g; }
          return REL[gg][gc];
        }
        if (lem === 'qui' || lem === 'quis') return r.f.g === 'N' || /^quid$/.test(norm(W[h].w)) ? (gc === 0 || gc === 3 ? 'was' : 'wessen') : ['wer', 'wessen', 'wem', 'wen'][gc];
        // omnia allein (Neutrum Plural ohne Nomen) = "alles": Omnia parata erant = Alles war bereit; omnia administrat = er erledigt alles
        if (lem === 'omnis' && num === 'P' && r.f.g === 'N') return ['alles', 'aller', 'allem', 'alles'][gc];
        if (lem === 'omnis') return num === 'P' ? 'all' + DERW.P[gc] : 'jed' + DERW[g][gc];
        if (lem === 'nihil' || lem === 'nil') return 'nichts';
        if (lem === 'nemo') return ['niemand', 'niemandes', 'niemandem', 'niemanden'][gc];
        if (POSS[lem] && r.f.p === 'ADJ' && num === 'P' && h !== undefined && !(attrOf[h] || []).length && heads.includes(h)) return ART.P[gc] + ' ' + cap(possStem(lem)) + 'en';
        if (POSS[lem]) return possStem(lem) + EINW[num === 'P' ? 'P' : g][gc];
        // uterque allein: Plural "beide", Singular "jeder von beiden"
        if (lem === 'uterque') return num === 'P' ? ['beide', 'beider', 'beiden', 'beide'][gc] : 'jed' + DERW[g][gc] + ' von beiden';
        if (r.f.p === 'ADJ') {   // Adjektiv ohne Nomen: substantiviert ("die Guten")
          if (SUBST[lem]) { const nw = SUBST[lem]; const ng = nounInfo(nw).g; return (num === 'P' ? ART.P[gc] : ART[ng][gc]) + ' ' + nounForm(nw, gc, num); }
          if (QUANT[lem] && lem !== 'reliquus' && lem !== 'ceterus') return QUANT[lem] + (num === 'P' ? ['e', 'er', 'en', 'e'][gc] : DERW[g][gc]);
          const a = gloss(r); if (/\s/.test(a)) return a;
          const ng = num === 'P' ? 'P' : g;
          return (num === 'P' ? ART.P[gc] : ART[g][gc]) + ' ' + cap(adjForm(a, gc, ng === 'P' ? 'M' : ng, num, 'def'));
        }
        return null;
      }
      function demWord(lem, gc, k2) { return DEM[lem] + DERW[k2][gc]; }

      function partWord(r) {
        const v = gloss(r).split(' ').pop();
        const vi = verbInfo(v);
        if (r.f.t === 'PRES') return v + 'd';
        if (r.f.t === 'FUT' && r.f.vo === 'PASSIVE') return 'zu ' + v + 'd';
        if (r.f.t === 'FUT') return v + ' wollend';
        return vi.pp;
      }

      // ----- zu-Infinitiv -----
      // Haengt ein Infinitiv von einem Verb ab, das im Deutschen kein Modalverb ist, wird er zum zu-Infinitiv. Er nimmt seine
      // Objekte und Adverbiale mit und steht als eigene Gruppe mit Komma hinter dem Satz:
      //   Labienus primo vineas agere, ... iter munire conabatur = Labienus versuchte, zuerst die Schutzdaecher heranzuschieben, ...
      // Beim Satz bleiben: Subjekt (mit Partizip im Nominativ), Verneinung, Satzanfang vor dem Subjekt oder vor einem Komma,
      // bei iubeo/veto/cogo/prohibeo die Person. Nur ein Infinitiv ohne Satzglieder bleibt im Satz ("wagten nicht zu kommen").
      let govI = null;
      if (c.type === 'aci') { const ir = C(W[c.inf]); if (!ir.isSum && MODAL.test(lemOf(ir)) && !(ir.f.vo === 'PASSIVE' && !ir.f.dep)) govI = c.inf; }
      else if (fin && !c.pc && !fin.isSum) govI = finI;
      else if (fin && !c.pc && fin.isSum && ppp !== null && !ger) govI = ppp;   // conati sunt, coacti sunt + Infinitiv
      const govR = govI !== null ? C(W[govI]) : null;
      const govL = govR ? lemOf(govR) : '';
      const seemG = govL === 'uideo' && (govR.f.vo === 'PASSIVE' || govI === ppp);   // videri = scheinen ... zu
      // Nur Verben aus INFV (und videri) regieren einen zu-Infinitiv. Steht ein Infinitiv neben einem anderen Verb (Sagen, Rufen,
      // Bitten ...), gehoert er zu einem AcI oder zur indirekten Rede, deren Grenze die Satzzerlegung nicht gefunden hat
      // (orat, ne patiatur civitatem deficere; si ... morentur, iter facere non posse): dann bleibt er, wie er ist.
      // Unpersoenliche Verben (oportere = es gehoert sich) und Woerter ohne deutschen Infinitiv geben keinen zu-Infinitiv.
      const infOk = (i) => { const r = C(W[i]); return isInf(r) && !r.isSum && r.kind !== 'IMPERS' && /^[a-zäöüß]+n$/.test(gloss(r).split(' ').pop()); };
      const nounG = govR && !INFV[govL] && idx.some((j) => heads.includes(j) && !W[j].gov && C(W[j]) && C(W[j]).f.cs === 'ACC' && INFN.test(lemOf(C(W[j]))));
      const zuInfs = govR && !MODDE.test(govL) && (INFV[govL] || seemG || nounG) ? idx.filter((i) => i !== govI && infOk(i)) : [];
      const zuCoh = COH.test(INFV[govL] || (seemG ? 'scheinen' : ''));
      const zuSet = new Set(zuInfs);
      // iubeo/veto + Infinitiv Passiv: Das Subjekt des Infinitivs ist eine Sache und wird deutsch zum Objekt eines aktiven
      // zu-Infinitivs (arma tradi iubet = er befiehlt, die Waffen zu uebergeben)
      const zuConv = new Set(JUSS.test(govL) ? zuInfs.filter((i) => C(W[i]).f.vo === 'PASSIVE' && !C(W[i]).f.dep) : []);
      // Person bei iubeo/veto/cogo/prohibeo + Infinitiv Aktiv: der erste Akkusativ vor dem Infinitiv (bei cogo/prohibeo nur, wenn noch
      // ein Akkusativ-Objekt folgt oder der Infinitiv deutsch kein Akkusativ-Objekt haben kann: Perfekt mit "sein" oder "sich ...",
      // nostros redire prohibebant = hinderten die Unseren, zurueckzukehren). Namen und mit et verbundene Akkusative gehoeren dazu.
      const persM = new Set(); let relCase = null;
      const personCase = PERSV[govL];
      if (zuInfs.length && personCase && !zuConv.has(zuInfs[0]) && !(C(W[zuInfs[0]]).f.vo === 'PASSIVE' && !C(W[zuInfs[0]]).f.dep)) {
        const accH = idx.filter((j) => j < zuInfs[0] && heads.includes(j) && !used.has(j) && !W[j].gov && j !== subjI && C(W[j]).f.cs === 'ACC' && ['N', 'PRON', 'ADJ'].includes(C(W[j]).f.p));   // auch suos, nostros
        const g0 = vg(C(W[zuInfs[0]])), intr = /^sich /.test(g0) || verbInfo(g0.split(' ').pop()).aux === 'sein';
        if (accH.length && (personCase === 2 || accH.length > 1 || intr)) {
          const p0 = accH[0];
          if (c.type === 'rel' && p0 === c.start) relCase = personCase;   // quas se sequi iusserat = denen er befohlen hatte, ...
          else {
            persM.add(p0);
            for (let j = p0 + 1; idx.includes(j) && j < zuInfs[0]; j++) {
              const r = C(W[j]);
              const nameNext = r && r.f.p === 'N' && r.f.cs === 'ACC' && heads.includes(j) && /^[A-Z]/.test(W[j].w);
              const conjNext = r && r.f.p === 'CONJ' && /^(et|atque|ac)$/.test(norm(W[j].w)) && accH.includes(j + 1);
              if (nameNext || (r && r.tack === 'que' && accH.includes(j))) persM.add(j);
              else if (conjNext) { persM.add(j); persM.add(j + 1); j++; }
              else break;
            }
          }
        }
      }
      // Satzglieder auf die zu-Gruppen verteilen: ein Wort gehoert zum naechsten Infinitiv dahinter (lateinisch steht das Objekt vor
      // dem Verb); Woerter hinter dem letzten Infinitiv gehoeren zu ihm, wenn das regierende Verb davor steht (iubet portas claudi)
      const zuOf = new Map(), zuMerge = new Map(), zuMerged = new Set();
      if (zuInfs.length) {
        const F = zuInfs[0], L = zuInfs[zuInfs.length - 1];
        const sI = subjI !== null && subjI !== undefined ? subjI : null;
        const sr = sI !== null ? C(W[sI]) : null;
        const M = new Set([govI, sI, subj2, ...persM]);
        const io = IDIOM[govL] || {};
        idx.forEach((j) => {
          const r = C(W[j]); if (!r) return;
          if (/^(non|haud|neque|nec)$/.test(lemOf(r))) M.add(j);
          else if (j < F && r.f.cs === 'NOM' && !W[j].gov && (sr ? agree(r.f, sr.f) : !fin || r.f.n === fin.f.n)) M.add(j);   // egressi, impulsi
          else if (j < F && W[j].seg !== W[F].seg) M.add(j);
          else if (io[lemOf(r)] !== undefined || (nounG && INFN.test(lemOf(r)))) M.add(j);   // consilium capit ... dimittere = fasst den Plan, ... fortzuschicken
        });
        // Satzanfang vor dem Subjekt bis zum ersten Akkusativ-Objekt (Postero die Caesar ...; aber: Paulum legiones Caesar ... promoveri iubet)
        if (sI !== null) for (const j of idx) { if (j >= sI) break; const r = C(W[j]); if (zuSet.has(j) || (r && heads.includes(j) && r.f.cs === 'ACC')) break; M.add(j); }
        for (const j of idx) { if (M.has(j)) continue; const r = C(W[j]); if (r && r.f.p === 'CONJ' && j < F) M.add(j); else break; }   // et, sed, nam am Anfang
        idx.forEach((j) => {
          if (M.has(j) || zuSet.has(j) || j === finI) return;
          let k = zuInfs.findIndex((z) => z >= j);
          if (k < 0) { if (govI < L || j < govI) k = zuInfs.length - 1; else return; }
          zuOf.set(j, k);
        });
        // Infinitiv-Kette: posse/velle als zu-Infinitiv nimmt den Infinitiv davor als reinen Infinitiv mit
        // (aditum habere posse videntur = scheinen einen Zugang haben zu koennen)
        for (let k = 1; k < zuInfs.length; k++) {
          const a = zuInfs[k - 1], b = zuInfs[k];
          if (!MODDE.test(lemOf(C(W[b]))) || idx.some((m) => m > a && m < b && (W[m].seg !== W[a].seg || (C(W[m]) && C(W[m]).f.p === 'CONJ')))) continue;
          zuOf.forEach((g, j) => { if (g === k - 1) zuOf.set(j, k); });
          zuMerge.set(k, [...(zuMerge.get(k - 1) || []), k - 1]); zuMerge.delete(k - 1); zuMerged.add(k - 1);
        }
      }
      // se im umgewandelten Passiv meint den, der befiehlt: se exspectari iubet = er befiehlt, ihn zu erwarten; ad se = zu ihm
      const zuSe = new Set(idx.filter((j) => {
        const r = C(W[j]); if (!r || !/^(se|sui)$/.test(lemOf(r))) return false;
        const gj = W[j].gov && zuOf.has(W[j].gov.i) ? W[j].gov.i : j;
        return zuOf.has(gj) && zuConv.has(zuInfs[zuOf.get(gj)]);
      }));
      // Bedeutung des regierenden Verbs in der Fuegung mit Infinitiv (constituerunt = beschlossen)
      const vgz = (r) => (zuInfs.length && r === govR && INFV[govL] ? INFV[govL] : vg(r));

      // ----- Verbgruppe -----
      const vparts = { fin: '', end: [], refl: '' };
      auxSein = !accObj();
      let subjPron = null;
      if (c.type === 'aa') {
        const pr = C(W[c.part]);
        const num = C(W[c.noun]).f.n === 'P' && !resDem ? 5 : 2;
        const v = vg(pr).split(' '), vi = verbInfo(v.pop());
        // Abl. abs. bei Verben des Erfahrens und Wahrnehmens (re cognita, his rebus cognitis, hostibus conspectis): wer erfaehrt,
        // ist fast immer das Subjekt des Hauptsatzes. Deutsch deshalb aktiv: His rebus cognitis Caesar ... contendit = Nachdem er
        // dies erfahren hatte, eilte Caesar ... (statt "Nachdem dies erfahren worden war"). Nur bei aktivem Hauptsatz-Verb in der
        // 3. Person; das Nomen wird Akkusativ-Objekt, Subjekt ein Pronomen nach der Zahl des Hauptsatz-Verbs.
        if (pr.f.t === 'PERF' && !pr.f.dep && AAACT.test(lemOf(pr)) && mf && mf !== pr && mf.f.p === 'V' && mf.f.vo !== 'PASSIVE' && !mf.isSum && (mf.f.pe || '3') === '3' && mf.f.m !== 'INF') {
          vparts.fin = AUX[vi.aux].t[mf.f.n === 'P' ? 5 : 2]; vparts.end = [...v, vi.pp]; c.conj2 = 'nachdem';
          c.aaAct = mf.f.n === 'P' ? 'sie' : 'er';
        } else if (pr.f.t === 'PERF') {
          if (pr.f.dep) { vparts.fin = AUX[vi.aux].t[num]; vparts.end = [...v, vi.pp]; }
          else { vparts.fin = AUX.sein.t[num]; vparts.end = [...v, vi.pp, 'worden']; }
          c.conj2 = 'nachdem';
        } else { vparts.fin = pastForm(vi, num); vparts.end = v; c.conj2 = 'während'; }
      } else if (c.type === 'aci') {
        const ir = C(W[c.inf]);
        // zweiter AcI ohne eigenes Subjekt (se pacem petere et obsides dare): Subjekt und Zahl des ersten
        const sc = (c.shared && clauses.find((x) => x.type === 'aci' && !x.co2 && x.gv === c.gv && x.subj !== undefined && x.subj !== null)) || c;
        const sr = sc.subj !== undefined && sc.subj !== null ? C(W[sc.subj]) : null;
        // se als Subjekt: Zahl vom Verb, von dem der AcI abhaengt (siehe aciGovR)
        const sn = (sr && /^(se|sui)$/.test(lemOf(sr)) ? aciGovR(c) && aciGovR(c).f.n === 'P' : sr ? sr.f.n === 'P' : ir.f.n === 'P') ? 5 : 2;
        if ((ir.isSum || aciIri) && aciSum !== null) {
          const pr = C(W[aciSum]); const v = vg(pr).split(' '); const vi = verbInfo(v.pop());
          // nach Vergangenheit (3f): musste / wuerde / war ... worden
          if (aciIri) { vparts.fin = (aciP ? AUX.werden.k : AUX.werden.p)[sn]; vparts.end = [...v, vi.pp, 'werden']; }   // captum iri: erobert werden wird
          else if (aciGer) { vparts.fin = (aciP ? AUX.muessen.t : AUX.muessen.p)[sn]; vparts.end = [...v, vi.pp, 'werden']; }   // gerendum esse: geführt werden muss
          else if (aciFut) { vparts.fin = (aciP ? AUX.werden.k : AUX.werden.p)[sn]; vparts.end = [...v, vi.inf]; }
          else { vparts.fin = (aciP ? AUX.sein.t : AUX.sein.p)[sn]; vparts.end = [...v, vi.pp, pr.f.dep ? '' : 'worden']; }
          used.add(aciSum);
        } else verbal(ir, sn, true);
      } else if (fin) {
        const i6 = pidx(pe, nu);
        // Partizip als Adjektiv nach esse (ADJPPP): parati erant = sie waren bereit (Zustand, nicht "waren bereitet worden");
        // esse behaelt sein Tempus und Modus wie beim Praedikatsnomen
        // Nur bei Personen als Subjekt; bei Sachen bleibt das Passiv (naves paratae sunt = die Schiffe wurden bereitgestellt)
        const persS = subjI === null || subjI === undefined || (C(W[subjI]) && (/^[PGN]$/.test(C(W[subjI]).kind || '') || C(W[subjI]).f.p === 'PRON' || (lemOf(C(W[subjI])) === 'omnis' && C(W[subjI]).f.g === 'N' && !(attrOf[subjI] || []).length)));
        if (fin.isSum && ppp !== null && ppp !== undefined && !ger && ADJPPP[lemOf(C(W[ppp]))] && !C(W[ppp]).f.dep && persS) {
          const T = fin.f.t;
          vparts.fin = (fin.f.m === 'SUB' && (isM || c.mode === 'irr') ? AUX.sein.k : /IMPF|PERF|PLUP/.test(T) ? AUX.sein.t : AUX.sein.p)[i6];
          vparts.end = [ADJPPP[lemOf(C(W[ppp]))]]; used.add(ppp);
        } else if (fin.isSum && ppp !== null && ppp !== undefined) {
          const pr = C(W[ppp]); const v = (lemOf(pr) === 'uideo' && !ger ? 'scheinen' : vgz(pr)).split(' '); const vi = verbInfo(v.pop());
          if (lemOf(pr) === 'uideo' && !ger) pr.f = Object.assign({}, pr.f, { dep: true });   // visum est = es schien (richtig)
          // reflexives Verb (sich bemaechtigen): "sich" steht wie beim finiten Verb direkt hinter dem Verb bzw. Subjekt,
          // nicht am Satzende: castris potiti sunt = sie bemaechtigten sich des Lagers (nicht "des Lagers sich")
          if (!ger && v.length === 1 && v[0] === 'sich') vparts.refl = refl(v.shift());
          let t = fin.f.t;
          // certior factus est = wurde benachrichtigt
          const cert = /^(facio|fio)$/.test(lemOf(pr)) && idx.find((i) => C(W[i]) && lemOf(C(W[i])) === 'certus' && C(W[i]).f.cmp === 'COMP');
          if (cert !== undefined && cert !== false) { v.length = 0; Object.assign(vi, verbInfo('benachrichtigen')); used.add(cert); }
          if (c.type === 'sub' && /^(postquam|ubi|simulac|simul|cum)$/.test(c.conj) && t === 'PRES' && fin.f.m !== 'SUB') t = 'IMPF';   // nachdem ... worden war
          // Futur II Passiv / nd-Form + Futur im Bedingungs- oder Temporalsatz (FUTSUB): deutsch Perfekt bzw. Praesens
          // (si oppidum captum erit = wenn die Stadt eingenommen worden ist; si defendendum erit = wenn ... verteidigt werden muss)
          if (c.type === 'sub' && FUTSUB.test(c.conj || '') && t === 'FUT' && fin.f.m === 'IND') t = 'PRES';
          // Konjunktiv II: im Hauptsatz und im irrealen si-Satz (expugnatum esset = waere erobert worden)
          const k2 = fin.f.m === 'SUB' && (isM || c.mode === 'irr');
          // Erzaehlung: Perfekt Passiv / Deponens in der 3. Person als Praeteritum (wurde vertrieben, griff an)
          const narr = t === 'PRES' && fin.f.m !== 'SUB' && pe === '3' && (isM || c.type === 'rel');
          if (ger && manP) {   // pugnandum est = man muss kaempfen
            vparts.fin = (k2 ? AUX.muessen.k : /IMPF|PERF|PLUP/.test(t) ? AUX.muessen.t : AUX.muessen.p)[i6];
            vparts.end = [...v.map(refl), vi.inf];
          } else if (ger) {
            vparts.fin = (k2 ? AUX.muessen.k : /IMPF|PERF|PLUP/.test(t) ? AUX.muessen.t : AUX.muessen.p)[i6];
            vparts.end = [...v.map(refl), vi.pp, t === 'FUT' ? 'werden müssen' : 'werden'];
            if (t === 'FUT') vparts.fin = AUX.werden.p[i6];
          } else if (pr.f.dep && vi.inf === 'werden' && v.length) { vparts.fin = (k2 ? AUX.sein.k : t === 'IMPF' ? AUX.sein.t : AUX.sein.p)[i6]; vparts.end = [...v.map(refl)]; }
          else if (pr.f.dep && narr) { const pf = pastForm(vi, i6); vparts.end = [...v.map(refl)]; vparts.fin = pf; }
          else if (pr.f.dep) { vparts.fin = (k2 ? AUX[vi.aux].k : t === 'IMPF' ? AUX[vi.aux].t : AUX[vi.aux].p)[i6]; vparts.end = [...v.map(refl), vi.pp]; }
          else if (narr) { vparts.fin = AUX.werden.t[i6]; vparts.end = [...v.map(refl), vi.pp]; }
          else { vparts.fin = (k2 ? AUX.sein.k : t === 'IMPF' ? AUX.sein.t : t === 'FUT' ? AUX.werden.p : AUX.sein.p)[i6]; vparts.end = [...v.map(refl), vi.pp, t === 'FUT' ? 'worden sein' : 'worden']; }
          used.add(ppp);
        } else verbal(fin, i6, false);
      }
      // Bedeutung mit Redewendung (bellum gerere = Krieg fuehren), auch fuer Partizip und Infinitiv
      function vg(r) {
        let g2 = gloss(r);
        for (const [obj, rp] of Object.entries(IDIOM[lemOf(r)] || {})) {
          const j = idx.find((j2) => C(W[j2]) && lemOf(C(W[j2])) === obj);
          if (j === undefined) continue;
          g2 = rp.replace(/^!/, '');
          if (rp.startsWith('!')) used.add(j);
        }
        return g2;
      }
      function refl(x) { return x === 'sich' ? (REFL[pe + nu] || 'sich') : x; }
      // zu-Infinitiv eines abhaengigen Infinitivs: anzugreifen, aufzubrechen, bedraengt zu werden, gemindert zu haben
      function zuForm(i, k) {
        const r = C(W[i]);
        const g = vg(r).split(' '); const inf = g.pop(); const vi = verbInfo(inf);
        if (zuMerged.has(k)) return (r.f.vo === 'PASSIVE' && !r.f.dep && !zuConv.has(i) ? [...g, vi.pp, 'werden'] : [...g, inf]).join(' ');   // reiner Infinitiv in der Kette
        if (r.f.vo === 'PASSIVE' && !r.f.dep && !zuConv.has(i)) return [...g, vi.pp, r.f.t === 'PERF' ? 'worden zu sein' : 'zu werden'].join(' ');
        if (r.f.t === 'PERF') return [...g, vi.pp, 'zu ' + vi.aux].join(' ');
        return zuInf([...g, inf].join(' '));
      }
      // Verbform aus Lesart
      function verbal(r, i6, fromInf) {
        const g = gloss(r);
        // Futur im Bedingungs- oder Temporalsatz (FUTSUB) wird deutsch Praesens, Futur II Perfekt: nisi auxilium mittetur =
        // wenn keine Hilfe geschickt wird (nicht "geschickt werden wird"); si venerint = wenn sie gekommen sind
        const futSub = !fromInf && r.f.m === 'IND' && c.type === 'sub' && FUTSUB.test(c.conj || '');
        // esse im AcI nach Vergangenheit (3f): esse = war(en), fuisse = gewesen war(en), futurum esse/fore = sein wuerde(n)
        if (r.isSum && fromInf && aciP) { const T = r.f.t; vparts.fin = (T === 'FUT' ? AUX.werden.k : AUX.sein.t)[i6]; vparts.end = T === 'FUT' ? ['sein'] : T === 'PERF' ? ['gewesen'] : []; return; }
        if (r.isSum) { const T = r.f.t; const set = T === 'IMPF' || T === 'PERF' || T === 'PLUP' ? AUX.sein.t : AUX.sein.p; vparts.fin = (r.f.m === 'SUB' && (isM || c.mode === 'irr') ? AUX.sein.k : set)[i6]; if (T === 'FUT' && !futSub) { vparts.fin = AUX.werden.p[i6]; vparts.end = ['sein']; } return; }
        let g2 = vgz(r);
        // Verb mit ut-Inhaltssatz in der abstrakten Bedeutung (3e): contendunt, ut ... = sie verlangen, dass ...
        if (!fromInf && contentGv.has(finI) && CONTGLOSS[lemOf(r)]) g2 = CONTGLOSS[lemOf(r)];
        const vl = lemOf(r);
        const seem = vl === 'uideo' && r.f.vo === 'PASSIVE';   // videri = scheinen
        if (seem) g2 = 'scheinen';
        // ohne Akkusativobjekt andere deutsche Bedeutung (INTRG): vincere = siegen, trans Rhenum incolere = jenseits des Rheins wohnen,
        // exspectare (ohne Objekt) = warten; mit Objekt besiegen, bewohnen, erwarten
        if (INTRG[vl] && !fromInf && !accObj()) g2 = INTRG[vl];
        const w = g2.split(' '); const inf = w.pop(); const pre = w.map(refl);
        if (pre.length === 1 && /^(sich|mich|dich|uns|euch)$/.test(pre[0])) vparts.refl = pre.shift();
        const vi = verbInfo(inf);
        const [base, sep] = splitSep(vi);
        const pass = r.f.vo === 'PASSIVE' && !r.f.dep && !seem;
        let T = r.f.t;
        if (fromInf) T = T === 'PERF' ? 'PERF' : T === 'FUT' ? 'FUT' : 'PRES';
        if (futSub && T === 'FUT') T = 'PRES';
        // consuesse + Infinitiv: Perfekt = "pflegen", Plusquamperfekt = "pflegte" (quod facere consuerunt = was sie zu tun pflegen)
        if (zuInfs.length && r === govR && govL === 'consuesco') T = T === 'PERF' ? 'PRES' : T === 'PLUP' ? 'IMPF' : T === 'FUTP' ? 'FUT' : T;
        const sub = r.f.m === 'SUB';
        // Konjunktiv im Hauptsatz: Irrealis nur bei si-Satz oder Vergangenheit; sonst (indirekte Rede, Aufforderung) Indikativ
        const mode = sub && !fromInf ? (c.mode || (isM && (clauses[0].irr || /IMPF|PLUP|PERF/.test(T)) ? 'irr' : null)) : null;
        // postquam/ubi + Perfekt -> Plusquamperfekt; Praesens nach vorzeitigem Abl. abs. -> Praeteritum
        if (!fromInf && !sub && c.type === 'sub' && /^(postquam|ubi|simulac|simul)$/.test(c.conj) && T === 'PERF') T = 'PLUP';
        // historisches Praesens: vorzeitiger Abl. abs. oder Gliedsatz in der Vergangenheit (cum venisset, Caesar mittit) -> Praeteritum
        if (!fromInf && !sub && T === 'PRES' && histPres(c, pe)) T = 'IMPF';
        // AcI nach Vergangenheit (3f): gleichzeitig -> Praeteritum, vorzeitig -> Plusquamperfekt, nachzeitig -> "wuerde" (FUTK)
        if (fromInf && aciP) T = T === 'PERF' ? 'PLUP' : T === 'FUT' ? 'FUTK' : 'IMPF';
        vparts.end = pre;
        const set = (arr) => { vparts.fin = arr[i6]; };
        if (r.f.m === 'IMP') { vparts.fin = nu === 'P' ? presForm(vi, 4) : (vi.imp || vi.p[0].replace(/e( |$)/, '$1')); if (vparts.fin.includes(' ')) { const [a, b] = vparts.fin.split(' '); vparts.fin = a; vparts.end = [...pre, b]; } subjPron = ''; return; }
        if (c.zu !== undefined && !fromInf) { vparts.fin = ''; vparts.end = pass ? [...pre, vi.pp, 'zu werden'] : [...pre, zuInf(vi.inf)]; subjPron = ''; return; }
        // dass ... sollen (Aufforderung, Zweck-Relativsatz): qui pacem peterent = die um Frieden bitten sollten
        if (mode === 'sollen' && /PRES|IMPF/.test(T)) { set(T === 'IMPF' ? AUX.sollen.t : AUX.sollen.p); vparts.end = pass ? [...pre, vi.pp, 'werden'] : [...pre, vi.inf]; return; }
        // Befuerchtung: ne caperent = dass sie einnehmen wuerden
        if (mode === 'fear' && T === 'IMPF') { set(AUX.werden.k); vparts.end = pass ? [...pre, vi.pp, 'werden'] : [...pre, vi.inf]; return; }
        if (mode === 'irr') {
          if (pass) { if (T === 'PLUP' || T === 'PERF') { set(AUX.sein.k); vparts.end = [...pre, vi.pp, 'worden']; } else { set(AUX.werden.k); vparts.end = [...pre, vi.pp, 'werden']; } return; }
          if (T === 'PLUP' || T === 'PERF') { set(AUX[vi.aux].k); vparts.end = [...pre, vi.pp]; return; }
          if (/^(haben|sein|können|müssen|wollen|dürfen|sollen)$/.test(vi.inf) && T === 'IMPF') { set(KONJ2[vi.inf]); return; }
          set(AUX.werden.k); vparts.end = [...pre, vi.inf]; return;
        }
        if (futSub && T === 'FUTP' && !pass) { set(AUX[vi.aux].p); vparts.end = [...pre, vi.pp]; return; }   // si venerint = wenn sie gekommen sind
        if (pass) {
          if (T === 'PRES') set(AUX.werden.p); else if (T === 'IMPF') set(AUX.werden.t);
          else if (T === 'FUT') { set(AUX.werden.p); vparts.end = [...pre, vi.pp, 'werden']; return; }
          else if (T === 'FUTK') { set(AUX.werden.k); vparts.end = [...pre, vi.pp, 'werden']; return; }
          else { set(T === 'PLUP' ? AUX.sein.t : AUX.sein.p); vparts.end = [...pre, vi.pp, 'worden']; return; }
          vparts.end = [...pre, vi.pp];
          return;
        }
        if (T === 'PRES') { vparts.fin = presForm(vi, i6); }
        else if (T === 'IMPF') { vparts.fin = pastForm(vi, i6); }
        else if (T === 'PERF' && !fromInf && pe === '3') { vparts.fin = pastForm(vi, i6); }   // Erzaehlung: Praeteritum
        else if (T === 'PERF') { set(AUX[vi.aux].p); vparts.end = [...pre, vi.pp]; return; }
        else if (T === 'PLUP') { set(AUX[vi.aux].t); vparts.end = [...pre, vi.pp]; return; }
        else if (T === 'FUT') { set(AUX.werden.p); vparts.end = [...pre, vi.inf]; return; }
        else if (T === 'FUTK') { set(AUX.werden.k); vparts.end = [...pre, vi.inf]; return; }
        else if (T === 'FUTP') { set(AUX.werden.p); vparts.end = [...pre, vi.pp, vi.aux]; return; }

      }
      // weiterer Infinitiv nach Modalverb (volo vincere): ans Ende
      if (c.type !== 'aci' && infI !== undefined && infI !== null && !used.has(infI) && !zuSet.has(infI)) {
        const ir = C(W[infI]); let g = vg(ir).split(' ');
        if (ir.f.vo === 'PASSIVE' && !ir.f.dep) { const iv = verbInfo(g.pop()); g = [...g, iv.pp, 'werden']; }   // defendi poterit = verteidigt werden können
        vparts.end = [...g, ...vparts.end]; used.add(infI);
      }

      // Dativ des Besitzers: mihi est liber -> ich habe ein Buch
      // nicht neben einem Dativ des Zwecks (legio Romanis usui erat = die Legion war den Roemern von Nutzen)
      const isDfin = (i) => W[i].dfin && C(W[i]) && C(W[i]).f.cs === 'DAT' && DATFIN[lemOf(C(W[i]))] !== undefined;
      let possDat = null;
      if (fin && fin.isSum && (ppp === null || ppp === undefined) && subjI !== null && !idx.some(isDfin)) {
        possDat = idx.find((i) => { const r = C(W[i]); return r && !W[i].gov && r.f.cs === 'DAT' && (r.f.p === 'N' || r.f.p === 'PRON') && i !== subjI; });
        if (possDat === undefined) possDat = null;
      }

      // ----- Satzglieder -----
      // unpersönliches Passiv mit Dativ (militibus imperatum est = den Soldaten wurde befohlen; Caesari nuntiatur + AcI = Caesar wird gemeldet,
      // dass ...): kein "er" als Subjekt
      const impPass = !!fin && subjI === null && c.nci === undefined && idx.some((i) => !W[i].gov && heads.includes(i) && C(W[i]).f.cs === 'DAT') &&
        ((fin.isSum && ppp !== null && !ger && (() => { const pr = C(W[ppp]); return pr.f.n === 'S' && pr.f.g === 'N' && !pr.f.dep; })()) ||
         (c.hasAci && fin.f.p === 'V' && fin.f.vo === 'PASSIVE' && !fin.f.dep && (fin.f.pe || '3') === '3' && fin.f.n === 'S'));
      // ne ... quidem um das Subjekt: Ne Caesar quidem ... = nicht einmal Caesar ...
      const neQ = (j) => W[j] && norm(W[j].w) === 'ne' && C(W[j]) && C(W[j]).f.p === 'ADV';
      const neSubj = subjI !== null && subjI !== undefined && [subjI - 1, subjI - 2].some((j) => neQ(j) && W.slice(j + 1, j + 4).some((u) => norm(u.w) === 'quidem') && W.slice(j + 1, subjI + 1).every((u) => norm(u.w) !== 'quidem'));
      const subjText = (() => {
        if (possDat !== null) return np(possDat, 0);
        if (c.aaAct) return c.aaAct;
        if (resDem) return 'dies';
        if (c.nci !== undefined || (manP && subjPron !== '' && !c.shared && c.zu === undefined)) return 'man';
        if (subjI !== null && subjI !== undefined) return (neSubj ? 'nicht einmal ' : '') + np(subjI, 0) + (subj2 !== null ? ' und ' + np(subj2, 0) : '');
        if (c.type === 'aa' || subjPron === '' || c.shared || c.impers || impPass) return '';
        return fin || c.type === 'aci' ? pronSubj() : '';
      })();
      if (possDat !== null) {
        const pr = C(W[possDat]);
        const ppe = /^(ego|nos)$/.test(lemOf(pr)) ? '1' : /^(tu|uos)$/.test(lemOf(pr)) ? '2' : '3';
        const pn = pr.f.n === 'P' ? 'P' : 'S';
        const T = fin.f.t;
        vparts.fin = (T === 'IMPF' || T === 'PERF' ? AUX.haben.t : AUX.haben.p)[pidx(ppe, pn)];
      }
      // Satzglieder des Satzes (mid0) und der zu-Gruppen (zg); mid zeigt im Durchlauf auf die passende Liste
      const mid0 = []; let mid = mid0;
      let bareHit = false; const massObj = [];   // Objekte ohne Artikel (np opt.bare), fuer "kein" nach Verneinung
      if (c.aaAct) mid0.push(resDem ? 'dies' : np(c.noun, 3));   // Abl. abs. aktiv (siehe Verbgruppe): das Nomen ist Objekt
      const zg = zuInfs.map(() => []);
      const zuTxt = zuInfs.map((z, k) => zuForm(z, k));   // vor dem Durchlauf: eine Redewendung verbraucht ihr Objekt (iter facere = marschieren)
      let relPP = null;   // Praepositionalgruppe mit dem Relativpronomen (quo in loco)
      let neg = false, preds = []; const voc = [];
      const umzu = [];   // "um ... zu ..." steht im Deutschen hinter dem Satz
      const dfinT = [];   // Dativ des Zwecks ("zu Hilfe", "von Nutzen") steht im Deutschen kurz vor dem Verb (oder vor seinem Partizip)
      // Wendung aus DATFIN, Attribute davor: magno usui = von großem Nutzen, suae saluti = zu seiner Rettung
      function datFin(h) {
        const ws = DATFIN[lemOf(C(W[h]))].split(' '), noun = ws.pop();
        let pw = ws.join(' ');
        const g = nounInfo(noun).g, gc = /^als\b/.test(pw) ? 0 : 2;
        const ats = (attrOf[h] || []).map((a) => C(W[a]));
        const ps = ats.find((ar) => POSS[lemOf(ar)]);
        if (ps && /^(zum|zur)$/.test(pw)) pw = 'zu';
        const art = /^(zum|zur)$/.test(pw) ? 'def' : ps ? 'indef' : 'none';
        const adjs = ats.filter((ar) => ar.f.p === 'ADJ' && !POSS[lemOf(ar)] && !/\s/.test(gloss(ar)))
          .map((ar) => adjForm(ar.f.cmp === 'COMP' ? cmpForm(gloss(ar)) : gloss(ar), gc, g, 'S', art));
        return [pw, ...(ps ? [POSS[lemOf(ps)] + EINW[g][gc]] : []), ...adjs, noun].join(' ') + genTail(h) + relTail(h);   // praesidio castrorum = zum Schutz des Lagers
      }
      // Verb mit Ablativ-Objekt bis 3 Wörter neben dem Nomen: finites Verb, Partizip mit esse, Infinitiv (auch im AcI) oder Partizip
      function ablObjVerb(i) {
        const js = [ppp, aciSum, c.type === 'aci' ? c.inf : null, infI, finI].filter((j) => j !== null && j !== undefined);
        idx.forEach((j) => { const q2 = C(W[j]); if (q2 && q2.f.p === 'VPAR') js.push(j); });
        // nur das Nomen, das dem Verb am nächsten steht (Romanis frumento carere: Objekt ist frumento, nicht Romanis)
        const j = js.find((j2) => Math.abs(j2 - i) <= 3 && C(W[j2]) && ABLOBJ[lemOf(C(W[j2]))] !== undefined &&
          !idx.some((x) => (x - i) * (x - j2) < 0 && !W[x].gov && C(W[x]) && C(W[x]).f.p === 'N' && C(W[x]).f.cs === 'ABL'));
        return j === undefined ? null : C(W[j]);
      }
      let cmpQ = false; const cmpT = [];   // Vergleich mit quam
      if (possDat !== null && subjI !== null) mid.push(np(subjI, 3, { indef: true }));
      const isPredAdj = (i) => {
        const r = C(W[i]);
        return r && ppp === null && aciSum === null && (fin && fin.isSum || (c.type === 'aci' && C(W[c.inf]).isSum)) && (r.f.p === 'ADJ' || (r.f.p === 'N' && i !== subjI)) && (r.f.cs === 'NOM' || (c.type === 'aci' && r.f.cs === 'ACC'));
      };
      idx.forEach((i) => {
        mid = zuOf.has(i) ? zg[zuOf.get(i)] : mid0;
        const t = W[i], r = C(t);
        if (i === finI || i === subjI || i === possDat || used.has(i) || i === ppp || i === infI || (c.type === 'aci' && i === c.inf)) return;
        if (c.type === 'aa' && (i === c.part)) return;
        if (t.gov && W[t.gov.i] && clauseOf[t.gov.i] === c.id && t.gov.i !== i) return;   // von Praeposition erfasst
        if (!r) { mid.push(t.w); return; }
        // Objekt eines Supinums I (auxilium rogatum) und Adjektiv eines Supinums II (facile dictu): stehen in dessen Gruppe
        if ((t.sup !== undefined && idx.includes(t.sup) && C(W[t.sup]) && C(W[t.sup]).f.p === 'SUPINE') || supAdj.has(i)) return;
        if ((c.type === 'sub' || c.type === 'rel') && i === c.start && (r.f.p === 'CONJ' || r.kind === 'REL')) return;
        const p = r.f.p, lem = lemOf(r);
        if (lem === 'nihilum' && W[i + 1] && /^(minus|setius|secius)$/.test(norm(W[i + 1].w))) return;   // nihilo minus = dennoch (beim Adverb)
        if (p === 'PREP') {
          const gv = idx.filter((j) => W[j].gov && W[j].gov.i === i && heads.includes(j));
          const m = PREP[lem];
          const pc = m ? (Array.isArray(m) ? m : m[r.f.cs] || m.ABL || m.ACC) : [gloss(r), r.f.cs === 'ACC' ? 3 : 2];
          const objs = (gv.length ? gv : idx.filter((j) => W[j].gov && W[j].gov.i === i)).filter((j) => !appOther.has(j));
          let pw = pc[0], pcase = pc[1];
          // trans: mit Verb der Bewegung "über" (exercitum trans Rhenum traduxit = führte das Heer über den Rhein), sonst Lage
          // "jenseits" + Genitiv (Germani, qui trans Rhenum incolunt = die Germanen, die jenseits des Rheins wohnen)
          if (lem === 'trans' && !motionCl()) { pw = 'jenseits'; pcase = 1; }
          // in + Akkusativ einer Person: "gegen" (in Caesarem impetum fecerunt = sie griffen Caesar an / machten einen Angriff gegen
          // Caesar; in eos animadvertere = gegen sie vorgehen). Bei einem Volk mit Verb der Bewegung "zu" (in Bituriges exercitum
          // reducit = er führt das Heer zu den Biturigen zurück), sonst ebenfalls "gegen" (bellum in Aeduos = Krieg gegen die Haeduer).
          const o0 = objs.length && C(W[objs[0]]);
          const person = o0 && (((o0.f.p === 'N') && /^[PNG]$/.test(o0.kind || '')) || (o0.f.p === 'PRON' && /PERS/.test(o0.kind || '')) || (o0.f.p === 'ADJ' && POSS[lemOf(o0)] && !(attrOf[objs[0]] || []).length && o0.f.n === 'P'));
          if (lem === 'in' && r.f.cs === 'ACC' && person) { if (o0.kind === 'G' && motionCl()) { pw = 'zu'; pcase = 2; } else pw = 'gegen'; }
          // ad + nd-Form: "um den Frieden zu erbitten", Gerundium allein: "zum Kämpfen"
          if (lem === 'ad' && r.f.cs === 'ACC') {
            const ndH = objs.find((j) => heads.includes(j) && ndOf(j) !== undefined);
            if (ndH !== undefined) { umzu.push(ndPhrase(ndH, ndOf(ndH))); return; }
            const gd = objs.find((j) => { const q2 = C(W[j]); return q2 && q2.f.p === 'VPAR' && q2.f.t === 'FUT' && q2.f.vo === 'PASSIVE'; });
            if (gd !== undefined && !gv.length) { mid.push('zum ' + cap(gloss(C(W[gd])).split(' ').pop())); return; }
          }
          if (lem === 'in' && r.f.cs === 'ABL' && objs.some((j) => C(W[j]) && /^(collis|mons|tumulus|iugum|murus|uallum|nauis|agger|turris|ripa|insula|summus|locus)$/.test(lemOf(C(W[j]))))) pw = 'auf';
          if (lem === 'in' && r.f.cs === 'ACC' && !person && objs.length && C(W[objs[0]]) && isProper(C(W[objs[0]]), objs[0]) && C(W[objs[0]]).f.n !== 'P' && !RIVER(C(W[objs[0]]))) { pw = 'nach'; pcase = 2; }   // nach + Dativ
          if (lem === 'de' && objs.some((j) => C(W[j]) && lemOf(C(W[j])) === 'causa')) pw = 'aus';   // qua de causa = aus diesem Grund
          // Adjektiv vor cum (magno cum periculo, summa cum celeritate): Art und Weise, deutsch ohne Artikel (mit grosser Gefahr)
          const preAdj = (j) => lem === 'cum' && idx.some((a2) => a2 < i && W[a2].gov && W[a2].gov.i === i && (attrOf[j] || []).includes(a2) && C(W[a2]).f.p === 'ADJ');
          let txt = pw + ' ' + objs.map((j) => np(j, pcase, { noArt: C(W[j]).f.n !== 'P' && preAdj(j), bare: lem === 'sine' ? 'all' : undefined })).join(' ');
          // Relativpronomen vor seiner Praeposition (quo in loco, qua ex parte): die Praepositionalgruppe leitet den Relativsatz ein
          if (c.type === 'rel' && !c.pc && W[c.start] && W[c.start].gov && W[c.start].gov.i === i) { relPP = contract(txt); return; }
          mid.push(contract(txt)); return;
        }
        if (heads.includes(i) && cmpQ) { cmpT.push('als ' + np(i, r.f.cs === 'ACC' ? 3 : CI[r.f.cs] !== undefined ? CI[r.f.cs] : 0)); return; }   // altior quam turris = höher als der Turm
        if (persM.has(i) && heads.includes(i)) { mid.push((r.tack === 'que' && !(c.type === 'co' && c.que && i === c.start) ? 'und ' : '') + np(i, personCase)); return; }   // befahl den Soldaten, ...
        if (heads.includes(i)) {
          if (isPredAdj(i) && r.f.p === 'N') { preds.push(np(i, 0, { indef: true })); return; }
          if (causaGen.has(i)) { const nd = ndOf(i); if (nd !== undefined) umzu.push(ndPhrase(i, nd)); else mid.push('wegen ' + np(i, 1)); return; }
          const cs = r.f.cs;
          // doppelter Akkusativ: Vercingetorigem imperatorem probaverunt = ... als Feldherrn
          if (cs === 'ACC' && !W[i].gov && fin && PREDV.test(lemOf(fin)) && idx.some((j) => j < i && j >= i - 2 && heads.includes(j) && C(W[j]).f.cs === 'ACC' && !W[j].gov && !used.has(j) && j !== subjI)) { mid.push('als ' + np(i, 3, { noArt: true })); return; }
          const und = r.tack === 'que' && !(c.type === 'co' && c.que && i === c.start) ? 'und ' : '';
          // Dativ des Zwecks (Regel 3g in app.js): ne Romanis usui esset = damit sie den Römern nicht von Nutzen sei
          // steckt die Wendung schon in der Verbbedeutung (summitto = zu Hilfe schicken), entfällt sie
          if (isDfin(i)) { if (!(' ' + [vparts.fin, ...vparts.end].join(' ') + ' ').includes(' ' + DATFIN[lem] + ' ')) dfinT.push(und + datFin(i)); return; }
          if (cs === 'ABL') {
            const tp = TIME[lem];
            const at = attrOf[i] || [];
            const noArt = !tp && r.f.n !== 'P' && at.some((a) => C(W[a]).f.p === 'ADJ') && !at.some((a) => DEM[lemOf(C(W[a]))] || POSS[lemOf(C(W[a]))]);
            if (lem === 'nox' && at.some((a) => lemOf(C(W[a])) === 'medius')) { mid.push(und + 'um Mitternacht'); return; }
            // feste Zeit- und Marschangaben: prima luce = bei Tagesanbruch, magnis itineribus = in Eilmärschen
            if (lem === 'lux' && r.f.n !== 'P' && at.some((a) => lemOf(C(W[a])) === 'primus')) { mid.push(und + 'bei Tagesanbruch' + genTail(i)); return; }
            if (lem === 'iter' && r.f.n === 'P' && at.some((a) => /^(magnus|maximus)$/.test(lemOf(C(W[a]))))) { mid.push(und + 'in Eilmärschen' + genTail(i)); return; }
            // iussu (Ablativ von iussus) = auf Befehl, iniussu = ohne Befehl: iussu Caesaris = auf Befehl Caesars
            if (lem === 'casus' && r.f.n !== 'P' && !at.length && !(genOf[i] || []).length) { mid.push(und + 'zufällig'); return; }   // casu = zufällig
            if (lem === 'iussus' || lem === 'iniussus') { mid.push(und + (lem === 'iussus' ? 'auf ' : 'ohne ') + np(i, 3, { noArt: true })); return; }
            if (lem === 'ratio' && at.length) { mid.push(und + 'auf ' + np(i, 3, { weise: true, noArt: true })); return; }
            const vr = ppp !== null ? C(W[ppp]) : fin;
            // Verb mit Ablativ-Objekt (ABLOBJ): frumento carebant = entbehrten das Getreide; castris potiuntur = bemächtigten sich des Lagers.
            // Es zählt auch der Infinitiv, denn im AcI gibt es kein finites Verb: Romanos frumento carere = dass die Römer das Getreide entbehren
            const ao = !tp && ablObjVerb(i);
            if (ao) { bareHit = false; const t2 = und + np(i, ABLOBJ[lemOf(ao)], { bare: ABLOBJ[lemOf(ao)] === 3 ? 'mass' : undefined }); if (bareHit && mid === mid0) massObj.push({ i, t: t2, und, gc: 3 }); mid.push(t2); return; }
            const sepv = vr && SEPV.test(lemOf(vr));   // loco deiecti = von ihrer Stellung vertrieben
            mid.push(und + contract((tp || (sepv ? 'von' : 'mit')) + ' ' + np(i, 2, { noArt }))); return;
          }
          if (cs === 'VOC' || (cs === 'NOM' && fin && fin.f.m === 'IMP')) { voc.push(np(i, 0, { noArt: true })); return; }
          // Staedtename im Akkusativ ohne Praeposition nach einem Verb der Bewegung: Richtung "nach" (Romam contenderunt = sie eilten
          // nach Rom, Lutetiam proficiscitur = er bricht nach Lutetia auf); ebenso domum = nach Hause
          if (cs === 'ACC' && dirAcc(i)) { mid.push(und + (lem === 'domus' ? 'nach Hause' : 'nach ' + np(i, 2))); return; }   // nach + Dativ (nach Gergovia, der Stadt der Arverner)
          if (cs === 'ACC') { bareHit = false; const t2 = und + np(i, 3, { bare: 'mass' }); if (bareHit && mid === mid0) massObj.push({ i, t: t2, und }); mid.push(t2); return; }
          mid.push(und + np(i, cs === 'NOM' ? 0 : CI[cs] !== undefined ? CI[cs] : 3)); return;
        }
        // Superlativ als Praedikat: Elativ "sehr tapfer"; echte Superlative "am größten", "am höchsten"
        if (isPredAdj(i)) { const g0 = gloss(r), sw = r.f.cmp === 'SUPER' ? supWord(lemOf(r), g0) : ''; preds.push(r.f.cmp === 'COMP' ? cmpForm(g0) : !sw ? g0 : /^sehr /.test(sw) ? sw : 'am ' + sw + 'en'); return; }
        if ((p === 'ADV' || p === 'CONJ') && lem === 'quam' && W.some((u) => C(u) && C(u).f.cmp === 'COMP')) { cmpQ = true; return; }
        if (p === 'ADV') {
          if (lem === 'non' || lem === 'haud') {
            const nx = idx.find((j) => j > i);
            if (nx === undefined || nx === finI || nx === ppp || nx === infI || (C(W[nx]) && C(W[nx]).f.p === 'V')) neg = true; else mid.push('nicht');
            return;
          }
          // ne ... quidem = nicht einmal (ne eis quidem = nicht einmal ihnen); quidem faellt dann weg
          if (neQ(i) && W.slice(i + 1, i + 4).some((u) => norm(u.w) === 'quidem')) { if (!neSubj) mid.push('nicht einmal'); return; }
          if (lem === 'quidem' && [i - 1, i - 2, i - 3].some(neQ)) return;
          // eo vor Komparativ = "umso" (eo magis = umso mehr), sonst "dorthin" (GLOSS)
          if (lem === 'eo' && W[i + 1] && C(W[i + 1]) && C(W[i + 1]).f.cmp === 'COMP') { mid.push('umso'); return; }
          // nihilo minus/setius (Regel 1i in app.js) = dennoch; nihilo selbst faellt weg (siehe Nomen)
          if (/^(minus|setius|secius)$/.test(norm(W[i].w)) && W[i - 1] && norm(W[i - 1].w) === 'nihilo') { mid.push('dennoch'); return; }
          mid.push(gloss(r)); return;
        }
        // praesidio et ornamento = zum Schutz und zur Zierde: "und" bleibt bei den Zweck-Wendungen
        if (p === 'CONJ' && /^(et|atque|ac)$/.test(lem) && dfinT.length) { const nx = idx.find((j) => j > i); if (nx !== undefined && isDfin(nx)) { dfinT.push('und'); return; } }
        if (p === 'CONJ') { mid.push(lem === 'sed' && (mid.includes('nicht') || neg) ? ', sondern' : gloss(r)); return; }
        // Partizip als Verb des Zweck-Dativs (terrori hostibus futurum): Wendung direkt davor statt am Satzende
        if (p === 'VPAR') {
          if (r.isSum || DATFINV.test(lem)) mid.push(...dfinT.splice(0));
          // Partizip im Dativ ohne Nomen daneben ist substantiviert: subsidio laborantibus = den Arbeitenden (Bedrängten) zu Hilfe
          const pg = r.f.g === 'F' ? 'F' : r.f.g === 'N' ? 'N' : 'M', pn = r.f.n === 'P' ? 'P' : 'S';
          if (r.f.cs === 'DAT' && r.f.t !== 'FUT' && ![i - 1, i + 1].some((j) => idx.includes(j) && !isDfin(j) && C(W[j]) && C(W[j]).f.cs === 'DAT' && ['N', 'PRON', 'ADJ'].includes(C(W[j]).f.p))) { mid.push((pn === 'P' ? ART.P[2] : ART[pg][2]) + ' ' + cap(adjForm(partWord(r), 2, pg, pn, 'def'))); return; }
          mid.push(partWord(r)); return;
        }
        // Supinum: II (facile dictu) = "zu sagen", I nach Verben der Bewegung (oratum venit) = "um zu bitten";
        // mit Objekt (t.sup, Regel 1d in app.js) als eine Gruppe: auxilium rogatum = "um Hilfe zu erbitten", Redewendungen wie bei der nd-Form
        if (p === 'SUPINE') {
          if (r.f.cs !== 'ACC') {
            // mit Adjektiv als Gruppe, bei esse als Praedikat: res mirabilis visu erat = die Sache war bewundernswert zu sehen
            const ar = supAdj.get(W[i].supA) === i ? C(W[W[i].supA]) : null;
            const aw = !ar ? '' : ar.f.cmp === 'COMP' ? cmpForm(gloss(ar)) : ar.f.cmp === 'SUPER' ? supWord(lemOf(ar), gloss(ar)) : gloss(ar);
            const grp = (aw ? aw + ' ' : '') + zuInf(gloss(r));
            if (ar && fin && fin.isSum && ppp === null) preds.push(grp); else mid.push(grp);
            return;
          }
          const objs = idx.filter((j) => W[j].sup === i && heads.includes(j));
          let v = gloss(r);
          objs.forEach((j) => { const io = (IDIOM[lem] || {})[lemOf(C(W[j]))]; if (io) v = io.replace(/^!/, ''); });
          umzu.push(['um', ...objs.map((j) => np(j, 3, { bare: 'mass' })), zuInf(v)].join(' '));
          return;
        }
        if (p === 'ADJ' || p === 'NUM' || p === 'PRON') { const pr = pronoun(r, CI[r.f.cs] || 0, r.f.n === 'P' ? 'P' : 'S', lem, i); mid.push(pr !== null ? pr : gloss(r)); return; }
        // Infinitiv, der von einem Modalverb abhaengt, z. B. im AcI (oppidum defendi non posse = dass die Stadt nicht
        // verteidigt werden kann): Infinitiv Passiv = Partizip II + "werden", wie im Hauptsatz (defendi poterit).
        // Regierendes Verb ist im AcI dessen Hauptinfinitiv (das Modalverb des AcI), sonst das finite Verb.
        // - Nur wenn dieses ein Modalverb ist: ohne Modalverb sind zwei Infinitive gleichrangig (arma tradi, principes produci).
        // - Nur wenn das Modalverb selbst aktiv (oder Deponens) ist: ein passives "constitui" (aufgestellt werden) ist kein
        //   Modalverb, sonst entstuende "werden werden" (signa inferri aciemque constitui iubebat).
        // - Grenze: Im AcI mit Modalverb wird auch ein beigeordneter Infinitiv Passiv so behandelt, obwohl er nicht vom
        //   Modalverb abhaengt (1,2 retineri ... neque ... uenire posse: "zurueckgehalten werden kommen kann"); das Passiv
        //   bleibt wenigstens erkennbar, vorher stand dort das Aktiv "zurueckhalten".
        if (p === 'V' && r.f.m === 'INF') {
          if (zuSet.has(i)) return;   // zu-Infinitiv: steht in seiner eigenen Gruppe
          let g = vg(r).split(' ');
          const gov = c.type === 'aci' ? C(W[c.inf]) : fin;
          if (r.f.vo === 'PASSIVE' && !r.f.dep && !r.isSum && r.f.t === 'PRES' && gov && MODAL.test(lemOf(gov)) && (gov.f.vo !== 'PASSIVE' || gov.f.dep)) { const iv = verbInfo(g.pop()); g = [...g, iv.pp, 'werden']; }
          vparts.end.push(g.join(' ')); return;
        }
        if (p === 'V') { if (r.isSum || DATFINV.test(lem)) mid.push(...dfinT.splice(0)); mid.push(gloss(r)); return; }
        mid.push(gloss(r));
      });
      if (c.type === 'sub' && !c.conjWord && /^(nisi|ni)$/.test(c.conj)) { c.conjWord = 'wenn'; c.negate = true; }   // nisi = wenn ... nicht
      if (c.negate) neg = true;   // ne = damit nicht
      // Verneinung + Stoffnomen ohne Artikel: "kein" statt "nicht": frumentum non habebant = sie hatten kein Getreide,
      // ne pacem peterent = damit sie nicht um Frieden baten -> damit sie keinen Frieden erbaten
      if (neg && massObj.length === 1) {
        const k = mid0.indexOf(massObj[0].t);
        bareHit = false; const t3 = np(massObj[0].i, 3, { bare: 'mass', kein: true });
        if (k >= 0 && bareHit) { mid0[k] = massObj[0].und + t3; neg = false; }
      }
      mid = mid0;
      // zu-Gruppen zusammensetzen: mit Komma hinter den Satz, "und ..." ohne Komma. Ein Infinitiv ohne Satzglieder bleibt im Satz:
      // im Hauptsatz am Ende (sie begannen zu kaempfen), im Gliedsatz vor dem Verb (die er zu machen begonnen hatte).
      // pflegen und scheinen nehmen auch eine laengere Gruppe in den Satz (die zwischen den Reitern zu kaempfen pflegten).
      let zuTail = '';
      // Reflexivpronomen eines zu-Infinitivs steht am Anfang seiner Gruppe: castris potiri cupiebant = wuenschten, sich des Lagers
      // zu bemaechtigen (nicht "des Lagers sich zu bemaechtigen"); muris appropinquare = sich den Mauern zu naehern
      const zrefl = (ws, z) => { const m = /^(sich|mich|dich|uns|euch) (.*)$/.exec(z); return m && ws.length ? [m[1], ...ws, m[2]] : [...ws, z]; };
      const zparts = zuInfs.map((z, k) => (zuMerged.has(k) ? null : zrefl([...zg[k], ...(zuMerge.get(k) || []).map((m) => zuTxt[m])], zuTxt[k]).join(' '))).filter((p) => p !== null);
      const zjoin = (ps) => ps.reduce((acc, p, k) => acc + (k === 0 ? '' : /^(und|oder|sowie) /.test(p + ' ') ? ' ' : ', ') + p, '');
      if (zparts.length && (zuCoh || (zparts.length === 1 && zparts[0] === zuTxt[zuInfs.length - 1]))) { if (isM) zuTail = ' ' + zjoin(zparts); else vparts.end.unshift(zjoin(zparts)); }
      else if (zparts.length) zuTail = ', ' + zjoin(zparts);
      const endPart = [...preds, ...cmpT, ...(neg ? ['nicht'] : []), ...dfinT, ...vparts.end].filter(Boolean);
      // Konjunktionen am Satzanfang (et, sed, tum ...) bleiben vorn
      const lead = [];
      while (mid.length && /^(und|aber|sondern|denn|oder|doch|jedoch|also|daher|deshalb|dann|darauf|nämlich)$/.test(mid[0])) lead.push(mid.shift());

      auxSein = false;
      return (verbFirst) => {
        let f = vparts.fin;
        // trennbares Verb: im Hauptsatz Vorsilbe ans Ende, im Nebensatz zusammen (abbrechen)
        let sepEnd = [];
        if (f && f.includes(' ')) { const [a1, b1] = f.split(' '); if (isM) { f = a1; sepEnd = [b1]; } else f = b1 + a1; }
        endPart.push(...sepEnd);
        let words;
        const rf = vparts.refl ? [vparts.refl] : [];
        if (c.type === 'co') {
          const ld = [...(c.que ? ['und'] : []), ...lead];
          words = c.shared || !subjText ? [...ld, f, ...rf, ...mid, ...endPart] : [...ld, f, subjText, ...rf, ...mid, ...endPart];
          if (!c.shared && subjText && !ld.length) words = [subjText, f, ...rf, ...mid, ...endPart];
          // Konjunktion (und, aber, denn) besetzt kein Vorfeld: "und er ging"; ein Adverb (dann, deshalb) schon: "dann ging er"
          if (!c.shared && subjText && ld.length) words = ld.every((x) => /^(und|aber|denn|oder|sondern|doch)$/i.test(x)) ? [...ld, subjText, f, ...rf, ...mid, ...endPart] : [...ld, f, subjText, ...rf, ...mid, ...endPart];
        } else if (c.type === 'main') {
          if (!f) words = [...lead, subjText, ...rf, ...mid, ...endPart];
          else if (q && /^(wer|was)$/.test(subjText)) words = [...lead, subjText, f, ...rf, ...mid, ...endPart];
          else if (q && mid.length && /^(wer|was|wen|wem|wessen|warum|wie|wo|wann|woher|wohin|weshalb|wieso)\b/i.test(mid[0])) words = [...lead, mid[0], f, subjText, ...rf, ...mid.slice(1), ...endPart];
          else if (verbFirst || q) words = [...lead, f, subjText, ...rf, ...mid, ...endPart];
          // Verbzweitstellung: Adverb im Vorfeld (Tum Caesar discessit = Dann ging Caesar weg), Konjunktion nicht (Sed Caesar = Aber Caesar ging)
          else if (subjText) words = lead.every((x) => /^(und|aber|denn|oder|sondern|doch)$/i.test(x)) ? [...lead, subjText, f, ...rf, ...mid, ...endPart] : [...lead, f, subjText, ...rf, ...mid, ...endPart];
          else words = mid.length ? [...lead, mid[0], f, ...rf, ...mid.slice(1), ...endPart] : [...lead, f, ...rf, ...endPart];
        } else {
          const conj = c.type === 'aci' ? (c.co2 ? 'und' : 'dass') : c.type === 'aa' ? c.conj2 : c.type === 'rel' ? null : c.conjWord ? c.conjWord : (SUBJ[c.conj] ? SUBJ[c.conj](fin && fin.f.m === 'SUB') : c.conj);
          const head = c.type === 'rel' ? [] : c.zu !== undefined ? [c.zu] : [conj];
          const relWord = relPP ? relPP : c.pc ? (() => { const ar = C(W[c.ante]); let gg = ar.f.n === 'P' ? 'P' : ar.f.g === 'F' ? 'F' : ar.f.g === 'N' ? 'N' : 'M'; if (gg !== 'P' && ar.f.p === 'N') gg = nounInfo(gloss(ar)).g; return REL[gg][0]; })() : c.type === 'rel' ? (() => { const i = c.start; const r = C(W[i]); const t = W[i].gov; return r ? pronoun(r, r.f.cs === 'ABL' ? 2 : CI[r.f.cs] || 0, r.f.n === 'P' ? 'P' : 'S', 'qui', i) : 'der'; })() : null;
          const relSubj = c.pc || (c.type === 'rel' && C(W[c.start]) && C(W[c.start]).f.cs === 'NOM');
          words = [...head, ...(relWord ? [relWord] : []), ...(relSubj ? [] : [subjText]), ...lead, ...rf, ...mid, ...endPart, f];
        }
        return words.filter(Boolean).join(' ') + zuTail + (umzu.length ? ', ' + umzu.join(', ') : '') + (voc.length ? ', ' + voc.join(', ') : '');
      };
    }
  }
  // deutsche Grundzahl: zahl(4) = vier, zahl(35) = fünfunddreißig, zahl(400) = vierhundert (fuer gloss0 bei Zahlwoertern)
  function zahl(v) {
    const E = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
    const Z = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
    if (v >= 1000) return (v >= 2000 ? zahl(Math.floor(v / 1000)) : '') + 'tausend' + (v % 1000 ? zahl(v % 1000) : '');
    if (v >= 100) return (v >= 200 ? zahl(Math.floor(v / 100)) : '') + 'hundert' + (v % 100 ? zahl(v % 100) : '');
    if (v < 20) return E[v];
    return (v % 10 ? E[v % 10] + 'und' : '') + Z[Math.floor(v / 10)];
  }
  const ORD = { unus: 'erste', duo: 'zweite', tres: 'dritte', quattuor: 'vierte', quinque: 'fünfte', sex: 'sechste', septem: 'siebte', octo: 'achte', nouem: 'neunte', decem: 'zehnte' };
  const SGPL = new Set(['Gebiet', 'Gepäck', 'Haus', 'Charakter', 'Tross', 'Reichtum', 'Mut']);
  const TIME = { dies: 'an', nox: 'in', hora: 'in', annus: 'in', tempus: 'zu', lux: 'bei', aestas: 'in', hiems: 'in', uigilia: 'in', mensis: 'in', aduentus: 'bei', discessus: 'nach', ortus: 'bei', occasus: 'bei', initium: 'zu', meridies: 'an' };
  const contract = (t) => t.replace(/^in dem /, 'im ').replace(/^in das /, 'ins ').replace(/^zu dem /, 'zum ').replace(/^zu der /, 'zur ').replace(/^von dem /, 'vom ').replace(/^bei dem /, 'beim ').replace(/^an dem /, 'am ').replace(/^und in dem /, 'und im ');
  const SUBST = { romanus: 'Römer', graecus: 'Grieche', gallus: 'Gallier', germanus: 'Germane', amicus: 'Freund', inimicus: 'Feind', hostilis: 'Feind', mortalis: 'Mensch', propinquus: 'Verwandter', socius: 'Verbündeter', barbarus: 'Barbar', sapiens: 'Weiser', superus: 'Gott', posterus: 'Nachkomme', maior: 'Vorfahr', princeps: 'Anführer', hibernus: 'Winterlager' };
  // Bedeutungen, die bei Caesar besser passen als die erste Woerterbuch-Bedeutung
  const GLOSS = {
    fortis: 'tapfer',   // Schulbedeutung bei Caesar (fortissimi sunt Belgae = die Tapfersten sind die Belgier)
    paco: 'befrieden', procedo: 'vorrücken', produco: 'vorführen', incendo: 'anzünden', premo: 'bedrängen', deicio: 'vertreiben',
    mercator: 'Händler', dux: 'Anführer', fortiter: 'tapfer', caesar: 'Caesar', 'princeps:N': 'Anführer', necessitas: 'Notlage', doceo: 'darlegen', careo: 'entbehren', fruor: 'genießen', uescor: 'essen', cibus: 'Nahrung', recupero: 'zurückgewinnen', sequor: 'verfolgen', utor: 'benutzen', egeo: 'brauchen',
    subito: 'plötzlich', undique: 'von allen Seiten', postridie: 'am nächsten Tag', expugno: 'erobern', consilium: 'Plan',
    ciuitas: 'Stamm', numerus: 'Zahl', collis: 'Hügel', locus: 'Stelle', ceterus: 'übrig',
    // Substantive der u-Deklination neben dem Supinum (discessu, concursu), die im Woerterbuch nur eine englische Bedeutung haben;
    // das Supinum I von rogo heisst mit Objekt "erbitten" (auxilium rogatum = um Hilfe zu erbitten)
    discessus: 'Abzug', concessus: 'Zugeständnis', concursus: 'Ansturm', incursus: 'Überfall', 'rogo:SUPINE': 'erbitten',
    // allein stehendes eo (Adverb, decide 2f) heisst bei Caesar meist "dorthin": Eo cum venisset, eo praemiserat
    'eo:ADV': 'dorthin', 'eodem:ADV': 'ebendorthin',
    // Caesars Kriegswortschatz statt der ersten Woerterbuch-Bedeutung (gezaehlt mit dem BG-7-Buchtext):
    // animus = Mut (animos confirmare = den Mut staerken; "Geist" steht in keinem Buchsatz), multitudo = Menge (nicht "große Anzahl"),
    // reduco = zurückführen (exercitum in castra reduxit), exspecto = erwarten (eventum pugnae exspectabat), gero = führen
    // (bellum gerere; res gerere bleibt "ausführen", IDIOM), confirmo = ermutigen (milites confirmat, timentes confirmat)
    animus: 'Mut', multitudo: 'Menge', reduco: 'zurückführen', exspecto: 'erwarten', gero: 'führen', confirmo: 'ermutigen',
    // casus = Fall (hunc casum = dieses Schicksal, ad omnes casus = für alle Fälle), nicht "Fallen"; casu allein = zufällig (ABL-Regel)
    casus: 'Fall',
    araris: 'Arar'   // Woerterbuch: "Fluss in Gallien; die Saône"
  };
  // Bedeutung eines Verbs mit ut/ne-Inhaltssatz (Regel 3e); mit Richtungsangabe oder Objekt bleibt die konkrete Bedeutung
  // (contendere ad pontem = eilen, legiones constituere = aufstellen)
  const CONTGLOSS = { contendo: 'verlangen', constituo: 'beschließen', statuo: 'beschließen' };
  // Voelker und Namen, fuer die das Woerterbuch nur eine englische Angabe hat
  const NAMES = {
    Haedui: 'Häduer', Aedui: 'Häduer', Haeduus: 'Häduer', Aeduus: 'Häduer', Arverni: 'Arverner', Sequani: 'Sequaner', Helvetii: 'Helvetier',
    Bituriges: 'Biturigen', Carnutes: 'Karnuten', Senones: 'Senonen', Lingones: 'Lingonen', Remi: 'Remer', Treveri: 'Treverer', Mandubii: 'Mandubier',
    Allobroges: 'Allobroger', Boii: 'Boier', Parisii: 'Parisier', Belgae: 'Belgier', Aquitani: 'Aquitanier', Ruteni: 'Rutener', Cadurci: 'Kadurker',
    Lemovices: 'Lemoviker', Pictones: 'Piktonen', Turoni: 'Turonen', Aulerci: 'Aulerker', Nervii: 'Nervier', Bellovaci: 'Bellovaker',
    Suessiones: 'Suessionen', Segusiavi: 'Segusiaver', Gabali: 'Gabaler', Helvii: 'Helvier', Volcae: 'Volker', Ambarri: 'Ambarrer', Veneti: 'Veneter'
  };
  // Stoff- und Abstraktnomen (deutsch), die als Objekt ohne Artikel stehen: Getreide liefern, Hilfe erbitten, Frieden geben
  const MASS = new Set(['Getreide', 'Nahrung', 'Hilfe', 'Unterstützung', 'Frieden', 'Friede', 'Hoffnung', 'Furcht', 'Angst', 'Geld', 'Futter', 'Holz', 'Wasser', 'Ruhm', 'Beute', 'Gelegenheit', 'Tapferkeit', 'Mut', 'Proviant', 'Nachschub']);
  // PPP, die nach esse einen Zustand bezeichnen (deutsch Adjektiv): paratus = bereit, armatus = bewaffnet, instructus = gerüstet
  const ADJPPP = { paro: 'bereit', armo: 'bewaffnet', instruo: 'gerüstet' };
  // Titel und Gattungsnamen, die direkt neben einem Namen als Apposition stehen (flumen Liger, oppidum Gergovia, Labienus legatus)
  const APPN = /^(flumen|fluuius|oppidum|urbs|mons|insula|uicus|legatus|rex|dux|imperator|tribunus|centurio|praefectus|princeps)$/;
  // Verben des Erfahrens und Wahrnehmens: Abl. abs. wird aktiv mit dem Hauptsatz-Subjekt (re cognita = nachdem er dies erfahren hatte)
  const AAACT = /^(cognosco|comperio|intellego|animaduerto|uideo|conspicio|perspicio|audio|reperio|conspicor)$/;
  // Superlativ: Adjektive, die schon selbst Superlative sind (summus = höchst, proximus = nächst, extremus = äußerst), bekommen
  // kein "sehr" (vorher "auf dem sehr höchsteren Berg"); unregelmaessige deutsche Superlative (maximus = größt, minimus = kleinst,
  // optimus = best) werden echte Superlative (maxima pars = der größte Teil); sonst Elativ "sehr" (fortissimi = sehr tapfer).
  //  (nur fuer Adjektive: das Nomen extremi = die Nachhut bleibt unberuehrt)
  //  SUPL gilt fuer die Lemmata, die selbst Superlative sind, in jeder Form; SUPF nur fuer die Superlativform von superus, inferus,
  //  exter, posterus (postero die = am folgenden Tag bleibt). CMPL: deren Komparativ (superior = obere, nicht "obenere";
  //  pars inferior = der untere Teil; exteriores munitiones = die äußeren Befestigungen).
  const SUPL = { summus: 'höchst', proximus: 'nächst', infimus: 'unterst', imus: 'unterst', supremus: 'oberst', extremus: 'äußerst', intimus: 'innerst', ultimus: 'letzt', postremus: 'letzt' };
  const SUPF = { inferus: 'unterst', superus: 'oberst', exter: 'äußerst', posterus: 'letzt' };
  const CMPL = { inferus: 'unter', superus: 'ober', exter: 'äußer', posterus: 'später' };
  const SUPDE = { 'groß': 'größt', 'klein': 'kleinst', 'gut': 'best', 'nah': 'nächst', 'schlecht': 'schlechtest' };   // altissimus bleibt Elativ: sehr hoch
  const supWord = (lem, aw) => SUPL[lem] || SUPF[lem] || SUPDE[aw] || 'sehr ' + aw;
  const GENFIX = { Teil: 'M' };
  // Intransitive Verben, deren Passiv nur unpersoenlich vorkommt (pugnatur, ventum est = man kaempft, man kam); siehe manP
  const IMPPASS = /^(pugno|propugno|dimico|certo|decerto|contendo|curro|concurro|accurro|occurro|succurro|procurro|decurro|uenio|peruenio|conuenio|aduenio|subuenio|eo|abeo|adeo|redeo|exeo|transeo|prodeo|cedo|discedo|accedo|procedo|concedo|recedo|resisto|propero|festino|appropinquo|nauigo|insto)$/;
  // Verben, deren deutsche Bedeutung ohne Akkusativobjekt wechselt (siehe verbal)
  const INTRG = { uinco: 'siegen', incolo: 'wohnen', exspecto: 'warten', habito: 'wohnen' };
  // Flussname (Woerterbuch: "river" bzw. "Fluss")
  const RIVER = (r) => r && r.f && r.f.p === 'N' && /\briver\b|\bFluss\b/i.test((r.en || '') + ' ' + (r.de || ''));
  const QUANT = { multus: 'viel', paucus: 'wenig', nonnullus: 'einig', ceterus: 'übrig', reliquus: 'übrig', plerusque: 'meist', aliquot: 'einig' };
  // Mengenwoerter mit partitivem Genitiv: nemo eorum = keiner von ihnen, pars eorum = ein Teil von ihnen (kein Possessivpronomen)
  const PARTIT = /^(pars|nemo|nullus|quisque|uterque|unus|alter|alius|quis|aliquis|quisquam|ullus|multus|paucus|plerusque|omnis|nihil|mille|milium|reliquus|nonnullus|numerus|multitudo)$/;
  const IDIOM = { propono: { se: '!sich vornehmen' }, uindico: { se: '!für sich beanspruchen' }, gero: { bellum: 'führen', res: 'ausführen' }, moueo: { castrum: 'abbrechen', castra: 'abbrechen' }, pono: { castrum: 'aufschlagen', castra: 'aufschlagen' }, facio: { iter: 'marschieren', proelium: 'liefern', pax: 'schließen', impetus: 'machen', pons: 'bauen', finis: 'machen', potestas: 'geben' }, committo: { proelium: 'beginnen' }, ago: { gratia: '!danken', conuentus: 'abhalten' }, adiungo: { se: '!sich anschließen' }, proficiscor: { obuiam: '!entgegenziehen' }, uenio: { obuiam: '!entgegenkommen' }, eo: { obuiam: '!entgegengehen' }, procedo: { obuiam: '!entgegenziehen' }, progredior: { obuiam: '!entgegenziehen' }, egredior: { obuiam: '!entgegenziehen' }, occurro: { obuiam: '!entgegenlaufen' }, recipio: { se: '!sich zurückziehen' }, uerto: { tergum: '!fliehen' }, confero: { se: '!sich begeben' }, capio: { consilium: 'fassen', arma: 'ergreifen', oppidum: 'einnehmen', urbs: 'einnehmen' }, do: { opera: '!sich bemühen' }, habeo: { ratio: 'berücksichtigen', oratio: 'halten' }, ineo: { consilium: 'fassen' }, fero: { auxilium: 'bringen', condicio: 'stellen' }, succurro: { auxilium: '!zu Hilfe kommen' }, confirmo: { animus: 'stärken' } };
  // Dativ des Zwecks (doppelter Dativ): Nomen -> deutsche Wendung. Gilt nur im Singular und nur bei esse oder einem Verb aus DATFINV;
  // app.js (Regel 3g) waehlt dafuer den Dativ und setzt t.dfin. Beispiele: usui esse = von Nutzen sein, subsidio mittere = zu Hilfe schicken,
  // praesidio relinquere = zum Schutz zuruecklassen, reliquis documento esse = den Uebrigen als warnendes Beispiel dienen.
  // Nicht aufgenommen: cura (curae = auch Gen. Sg./Nom. Pl.), odium und detrimentum (meist Ablativ: odio, magno detrimento).
  const DATFIN = {
    usus: 'von Nutzen', auxilium: 'zu Hilfe', subsidium: 'zu Hilfe', praesidium: 'zum Schutz', impedimentum: 'zum Hindernis', salus: 'zur Rettung',
    documentum: 'als warnendes Beispiel', exemplum: 'als Beispiel', honor: 'zur Ehre', ornamentum: 'zur Zierde', terror: 'zum Schrecken',
    dedecus: 'zur Schande', laus: 'zum Ruhm', donum: 'als Geschenk', emolumentum: 'zum Vorteil'
  };
  // Verben, bei denen ein Zweck-Dativ steht (neben esse): schicken, kommen, gehen, zuruecklassen, geben, fuehren, halten, zu Hilfe eilen
  const DATFINV = /^(mitto|summitto|submitto|praemitto|dimitto|uenio|subuenio|eo|relinquo|derelinquo|do|duco|adduco|deduco|habeo|curro|succurro|accurro|occurro|proficiscor|colloco|tribuo|uerto|accipio)$/;
  // Verben mit Ablativ-Objekt -> deutscher Fall des Objekts (3 Akk., 1 Gen.): frumento carere = das Getreide entbehren,
  // armis uti = die Waffen benutzen, castris potiri = sich des Lagers bemaechtigen
  const ABLOBJ = { careo: 3, egeo: 3, indigeo: 3, utor: 3, fruor: 3, fungor: 3, uescor: 3, potior: 1 };
  const DEM = { hic: 'dies', iste: 'dies', ille: 'jen', is_: 'dies', is: 'dies' };
  const POSS = { meus: 'mein', tuus: 'dein', suus: 'sein', noster: 'unser', uester: 'eur', uoster: 'eur' };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // zu-Infinitiv: fassen -> zu fassen, abbrechen -> abzubrechen, sich naehern -> sich zu naehern
  // Die abtrennbare Vorsilbe steht in der Praesensform (stelle wieder her -> wiederherzustellen), sonst in vi.sep
  function zuInf(v) {
    const w = v.split(' '), inf = w.pop(), vi = verbInfo(inf);
    const sp = vi.p[0].split(' ').slice(1).join('');
    const sep = sp && inf.startsWith(sp) ? sp : vi.sep && inf.startsWith(vi.sep) ? vi.sep : '';
    return [...w, sep ? sep + 'zu' + inf.slice(sep.length) : 'zu ' + inf].join(' ');
  }

  root.LatTranslate = { init: (g) => { G = g || G; }, translate, cumSense, DATFIN, DATFINV, ABLOBJ, SEPV };
})(typeof self !== 'undefined' ? self : this);
