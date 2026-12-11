{
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ohne Speicher weiter */ } }
  };

  let eng = null;
  let sents = [];            // analysierte Saetze
  let sheetFor = null;       // {s, w} des offenen Wortes
  const POSDE = { N: 'Substantiv', ADJ: 'Adjektiv', V: 'Verb', ADV: 'Adverb', PREP: 'Präposition', CONJ: 'Konjunktion', PRON: 'Pronomen', NUM: 'Zahlwort', INTERJ: 'Interjektion' };
  const NOMINAL = new Set(['N', 'PRON', 'ADJ', 'VPAR', 'NUM']);
  const EXAMPLES = [
    'Gallia est omnis divisa in partes tres.',
    'Caesar, cum hostes fugisse audivisset, castra movit.',
    'Urbe capta milites praedam diripuerunt.',
    'Puellae poetam rosas amare dicunt.',
    'Discipuli magistro librum dederunt, ut legeret.',
    'Hannibal Alpes transiit, quod Romanos vincere volebat.',
    'Mihi est liber novus.'
  ];

  // ---------- Laden ----------
  const status = $('#status');
  async function load() {
    try {
      const emb = document.getElementById('lat-data');
      if (emb) {   // Einzeldatei-Version: Woerterbuch steckt in der Seite
        status.textContent = 'Wird vorbereitet …';
        await new Promise((r) => setTimeout(r, 20));
        const data = JSON.parse(emb.textContent);
        eng = new LatEngine(data); if (window.LatTranslate) LatTranslate.init(data.G); initB7(data.B7);
        status.textContent = 'Offline ✓'; status.classList.add('ok'); status.title = 'Alles steckt in dieser Datei – kein Internet nötig.';
        const last = store.get('latein-text');
        $('#in').value = last || EXAMPLES[1];
        run();
        return;
      }
      const res = await fetch('data.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const total = +res.headers.get('Content-Length') || 0;
      let text;
      if (res.body && res.body.getReader) {
        const reader = res.body.getReader();
        const chunks = []; let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value); got += value.length;
          status.textContent = 'Wörterbuch ' + (total && got <= total ? Math.round(100 * got / total) + ' %' : (got / 1e6).toFixed(1) + ' MB');
        }
        const buf = new Uint8Array(got); let o = 0;
        for (const c of chunks) { buf.set(c, o); o += c.length; }
        text = new TextDecoder().decode(buf);
      } else text = await res.text();
      status.textContent = 'Wird vorbereitet …';
      await new Promise((r) => setTimeout(r, 20));
      const data = JSON.parse(text);
      eng = new LatEngine(data); if (window.LatTranslate) LatTranslate.init(data.G); initB7(data.B7);
      status.textContent = 'Bereit';
      checkOffline();
      const last = store.get('latein-text');
      $('#in').value = last || EXAMPLES[1];
      run();
    } catch (err) {
      status.textContent = 'Laden fehlgeschlagen';
      $('#out').innerHTML = '<p class="empty">Das Wörterbuch konnte nicht geladen werden. Öffne die Seite einmal mit Internet und lade neu.</p>';
    }
  }

  const onlineOnly = () => { status.textContent = 'Nur online (Vorschau)'; status.title = 'Hier ist kein Offline-Speicher möglich. Offline klappt nur über die installierte Web-Adresse – siehe „Hilfe & App“.'; };
  async function checkOffline() {
    if (!('serviceWorker' in navigator) || !window.caches) return onlineOnly();
    for (let k = 0; k < 20; k++) {
      try {
        if (await caches.match('data.json')) { status.textContent = 'Offline bereit ✓'; status.classList.add('ok'); return; }
      } catch (e) { return onlineOnly(); }
      if (swFailed) return onlineOnly();
      await new Promise((r) => setTimeout(r, 1500));
    }
    onlineOnly();
  }
  let swFailed = false;

  // ---------- Lesarten ----------
  function readingsOf(word) {
    return eng.analyze(word).map((a, k) => {
      const u = a.u !== undefined ? a.uo : null;
      const e = u ? null : eng.E[a.e];
      // uterque (utrique, utrisque, utraque) ist ein eigenes Wort "jeder von beiden", kein uter + -que ("und welcher"):
      // ab utrisque = von beiden Seiten
      if (!u && a.tack === 'que' && /^uter\b/.test(eng.lemma(a.e).show)) {
        return { k, sc: a.sc, f: a.d.feat, text: a.d.text, lemma: 'uterque, utraque, utrumque', pos: e.pos, de: 'jeder von beiden; beide', en: 'each (of two), both',
          kind: e.kind, isSum: false, tack: '', sync: !!a.sync };
      }
      return {
        k, sc: a.sc, f: a.d.feat, text: a.d.text,
        lemma: u ? u.lem : eng.lemma(a.e).show,
        pos: u ? u.p : (e.pos === 'PACK' ? 'PRON' : e.pos),
        de: u ? u.de : e.de, en: u ? u.en : e.en,
        kind: e ? e.kind : '', isSum: !!e && e.pos === 'V' && e.kind === 'TO_BE',
        tack: a.tack || a.pack || '', sync: !!a.sync
      };
    });
  }

  function shortDe(r) {
    if (r.de) {
      let s = r.de.split(';')[0].trim();
      if (s.length > 28) s = s.split(', ')[0];
      if (s.length > 34) s = s.slice(0, 32) + '…';
      return { t: s, en: false };
    }
    const s = (r.en || '').replace(/\(.*?\)|\[.*?\]/g, '').split(/[;,]/)[0].trim();
    return { t: s || '?', en: true };
  }

  const PRO = { '1S': 'ich', '2S': 'du', '3S': 'er/sie/es', '1P': 'wir', '2P': 'ihr', '3P': 'sie' };
  function shortGr(r) {
    const f = r.f;
    const C = { NOM: 'Nom.', GEN: 'Gen.', DAT: 'Dat.', ACC: 'Akk.', ABL: 'Abl.', VOC: 'Vok.', LOC: 'Lok.' };
    const N = { S: 'Sg.', P: 'Pl.' }, G = { M: 'm', F: 'f', N: 'n', C: 'm/f' };
    const T = { PRES: 'Präs.', IMPF: 'Impf.', FUT: 'Fut.', PERF: 'Perf.', PLUP: 'Plqpf.', FUTP: 'Fut. II' };
    const cng = [C[f.cs], N[f.n], G[f.g]].filter(Boolean).join(' ');
    const cmp = f.cmp === 'COMP' ? ' Komp.' : f.cmp === 'SUPER' ? ' Superl.' : '';
    switch (f.p) {
      case 'V': {
        const pas = f.vo === 'PASSIVE' && !f.dep ? ' Pass.' : '';
        if (f.m === 'INF') return 'Inf. ' + (T[f.t] || '') + pas;
        if (f.m === 'IMP') return 'Imperativ ' + (N[f.n] || '');
        const pr = PRO[f.pe + f.n];
        return [(f.pe && f.pe !== '0' ? f.pe + '.' : '') + (N[f.n] || ''), T[f.t], f.m === 'SUB' ? 'Konj.' : ''].filter(Boolean).join(' ') + pas + (pr ? ' · ' + pr : '');
      }
      case 'VPAR': return ({ PRES: 'PPA', PERF: 'PPP', FUT: f.vo === 'ACTIVE' ? 'PFA' : 'nd-Form' }[f.t] || 'Part.') + ' ' + cng;
      case 'SUPINE': return 'Supinum';
      case 'ADJ': return cng + cmp;
      case 'ADV': return 'Adverb' + cmp;
      case 'PREP': return 'Präp. + ' + ({ ACC: 'Akk.', ABL: 'Abl.', GEN: 'Gen.' }[f.cs] || '');
      case 'CONJ': return 'Konjunktion';
      case 'INTERJ': return 'Interjektion';
      case 'N': return f.cs === 'X' ? 'undekl.' : cng;
      default: return cng || POSDE[r.pos] || '';
    }
  }

  const isFinite = (r) => r && r.f.p === 'V' && (r.f.m === 'IND' || r.f.m === 'SUB' || r.f.m === 'IMP');
  const near = (t, cond, d) => t.R.map((r, k) => k).filter((k) => cond(t.R[k]) && t.R[k].sc <= t.best + d);
  const agree = (a, b) => a.n === b.n && (!a.g || !b.g || a.g === 'X' || b.g === 'X' || a.g === b.g || a.g === 'C' || b.g === 'C');
  const SAY = /\b(say|says|tell|report|announce|declare|assert|affirm|think|believe|suppose|judge|consider|know|understand|realize|learn|perceive|see|hear|feel|notice|hope|promise|swear|deny|show|write|answer|reply|remember|pretend|claim|teach|inform|find out|discover|be aware)\b/;
  const GIVE = /\b(give|gives|grant|offer|hand over|deliver|entrust|commit|send|show|tell|say|announce|report|promise|lend|owe|assign|allot|bestow|present|write|reply|answer|explain|teach|persuade|command|order|interdict|obey|help|serve|please|trust|believe|envy|threaten|resist|favor|favour)\b/;
  // Verben mit Dativ-Objekt, deren Passiv aus Partizip + esse gebaut wird (Regel 2d): nuntiatum est, dictum est, imperatum est,
  // persuasum est, responsum est, traditum est ... Enger als GIVE, weil GIVE ueber die englische Bedeutung auch pono ("assign"),
  // audio ("obey") oder patior ("allow") trifft.
  const DATPASS = /^(nuntio|renuntio|denuntio|pronuntio|dico|respondeo|impero|persuadeo|mando|permitto|concedo|trado|do|mitto|promitto|ostendo|demonstro|scribo|praecipio|edico|significo|committo|credo|indico|praedico|obicio|praeficio)$/;
  const SUBJ = { ut: 1, uti: 1, ne: 1, cum: 1, si: 1, nisi: 1, quod: 1, quia: 1, quoniam: 1, quamquam: 1, quamvis: 1, postquam: 1, ubi: 1, dum: 1, antequam: 1, priusquam: 1, donec: 1, quin: 1, quominus: 1, etsi: 1, etiamsi: 1, tametsi: 1, num: 1, an: 1, utrum: 1, cur: 1, quomodo: 1, quando: 1, unde: 1, quo: 1 };

  // Begehrsatz (Regel 2c): Verben des Befehlens/Bittens und der Fall, in dem die angesprochene Person steht
  const ASKDAT = /^(impero|mando|persuadeo|praecipio|suadeo|permitto|concedo|interdico|denuntio)$/;   // equitibus imperat, ut ...
  const ASKACC = /^(hortor|cohortor|adhortor|exhortor|moneo|admoneo|oro|rogo|obsecro|obtestor)$/;     // milites hortatur, ut ...
  // Verben der Bewegung und des Zustands (erste englische Bedeutung): haben kein Akkusativobjekt (ut legati venirent)
  const INTRV = /^(come|go|remain|stay|wait|wander|roam|rove|march|advance|proceed|set out|depart|withdraw|retreat|retire|flee|run|hasten|hurry|rush|live|die|perish|arise|rise|fall|stand|sit|lie|sleep|be|become|happen|winter|camp|return|halt|linger|dwell|abide)\b/;
  const lem1 = (r) => LatEngine.norm(r.lemma.split(/[,\s]/)[0]);
  const POSSLEM = /^(suus|meus|tuus|noster|vester|uester)\b/;
  // erstes Wort der Grundform in Normalform: "jubeo, jubere, jussi" -> "iubeo"
  const lem0 = (r) => LatEngine.norm(String(r.lemma || '').split(/[,\s]/)[0]);
  // Adjektive (und fas/nefas), bei denen das Supinum II auf -u steht: facile dictu, mirabile visu, perfacile factu, nefas dictu
  const SUPADJ = /^(per)?(facilis|facile|difficilis|difficile|mirabilis|incredibilis|horribilis|terribilis|memorabilis|miserabilis|credibilis|iucundus|turpis|honestus|foedus|dignus|indignus|utilis|inutilis|fas|nefas)$/;
  // Verben der Bewegung: danach nennt das Supinum I auf -tum/-sum den Zweck (venerunt auxilium rogatum, pabulatum mittere)
  const MOTION = /^(uenio|aduenio|conuenio|peruenio|deuenio|eo|abeo|adeo|exeo|redeo|prodeo|transeo|proficiscor|contendo|curro|accurro|concurro|discedo|egredior|progredior|procedo|propero|festino|reuertor|mitto|dimitto|praemitto|remitto|submitto|summitto|emitto)$/;
  // davon transitiv: Sie haben selbst ein Akkusativ-Objekt (legatos mittunt), die uebrigen nicht (venire, ire, proficisci)
  // Verben mit Infinitiv-Ergaenzung (ausser den Modalverben): conor, coepi, constituo, iubeo ... (fuer Regel 2c)
  const INFGOV = /^(conor|coepio|incipio|instituo|constituo|statuo|cupio|studeo|audeo|soleo|consuesco|desino|cogo|prohibeo|iubeo|ueto|patior|sino|paro|uereor|nolo|malo)$/;
  const MOTION_TR = /^(mitto|dimitto|praemitto|remitto|submitto|summitto|emitto)$/;
  // Demonstrativpronomen (Lemma-Anfang), deren Genitiv als Attribut vor einem Nomen stehen kann: eius adventu, horum finibus
  const GENPRON = /^(is|hic|ille|iste|idem)\b/;
  // Pronomen, die Caesar als Attribut vor die Praeposition stellt: qua de causa, quo ex oppido, eam ob rem, quaque ex parte
  const PREPRON = /^(qui|quisque|is|hic|ille|iste|idem|ipse)\b/;
  // Modalverben, die einen Infinitiv regieren (posse, velle, debere ...). Verglichen wird das erste Wort der
  // Grundform in Normalform ("possum, posse, potui" -> possum); LatEngine.norm() allein entfernt Leerzeichen und
  // Kommas, ein Wortgrenzen-Test auf der ganzen Grundform greift deshalb nie.
  const MODALV = /^(possum|uolo|nolo|malo|debeo|soleo|coepi|incipio|desino)$/;
  // "transitiv" im Sinne von 2c: aktives Vollverb, das ein Akkusativ-Objekt haben kann
  const transV = (r) => !/INTRANS|TO_BEING|IMPERS/.test(r.kind || '') && r.f.vo !== 'PASSIVE' && !r.f.dep && !r.isSum;
  // strenger als agree: "m./f." (C) passt nicht zu einem Neutrum (castra ... munientes)
  const agreeStrict = (a, b) => a.n === b.n && (!a.g || !b.g || a.g === 'X' || b.g === 'X' || a.g === b.g || (a.g === 'C' && b.g !== 'N') || (b.g === 'C' && a.g !== 'N'));

  // ---------- Satzanalyse ----------
  function analyzeText(text) {
    // fehlendes Leerzeichen nach dem Satzende ("legit.Si") ergaenzen, sonst verschmelzen zwei Saetze
    const parts = text.replace(/([a-zà-ÿ][.!?;])(?=[A-ZÀ-Ö])/g, '$1 ').replace(/\s+/g, ' ').trim().split(/(?<=[.!?;])\s+/).filter(Boolean);
    let quotes = 0;   // Anfuehrungszeichen bisher: ungerade Zahl = wir sind mitten in woertlicher Rede (fuer Regel 0 in decide)
    return parts.map((p) => {
      const toks = [];
      for (const m of p.matchAll(/([A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+)|([^\sA-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+)/g)) {
        if (m[1]) { const R = readingsOf(m[1]); toks.push({ w: m[1], R, best: R.length ? R[0].sc : 0, over: null }); }
        else toks.push({ p: m[2] });
      }
      const q = (p.match(/["“”„«»]/g) || []).length;
      const s = { toks, speech: quotes % 2 === 1 || q > 0 };
      quotes += q;
      decide(s);
      return s;
    });
  }

  function decide(s) {
    const W = s.toks.filter((t) => t.w);
    let seg = 0;
    s.toks.forEach((t) => { if (t.p && /[,:;()–—]/.test(t.p)) seg++; else if (t.w) t.seg = seg; });
    W.forEach((t, i) => { t.i = i; t.adj = t.R.map((r) => r.sc); t.best = t.R.length ? Math.min(...t.R.map((r) => r.sc)) : 0; t.gov = null; t.aa = undefined; t.isSubj = undefined; t.used = false; t.sup = undefined; t.supV = undefined; t.supA = undefined; t.dfin = false; });
    const notes = [];
    const prov = (t) => { let b = 0; t.adj.forEach((v, k) => { if (v < t.adj[b]) b = k; }); return t.R[b]; };

    // 0) 1./2. Person nur in direkter Rede: Caesar erzaehlt in der 3. Person. Kann ein Wort auch anders gelesen werden
    //    (Nomen, Adjektiv, Partizip, Adverb, 3. Person), ist es im Erzaehltext keine Verbform der 1./2. Person:
    //    obsides imperavit = er verlangte Geiseln (nicht "du belagerst"), Eo cum venisset = als er dorthin gekommen war
    //    (nicht "ich gehe"), reliqui = die uebrigen (nicht "ich liess zurueck"), mane = morgens (nicht "bleib!").
    //    Anzeichen fuer direkte Rede: ? ! oder Anfuehrungszeichen, inquit/ait, ein Pronomen ego/tu/nos/vos oder
    //    meus/tuus/vester, eine eindeutige Verbform der 1./2. Person oder ein Imperativ (videtis, possum, audite).
    //    Das Autoren-Wir im Perfekt ("ut supra demonstravimus") zaehlt nicht als Rede.
    {
      const pe12 = (r) => isFinite(r) && (r.f.pe === '1' || r.f.pe === '2' || r.f.m === 'IMP');
      const authorWe = (r) => r.f.pe === '1' && r.f.n === 'P' && r.f.t === 'PERF' && r.f.m === 'IND';
      const marker = (r) => (r.f.p === 'PRON' && /^(ego|tu|nos|uos)$/.test(LatEngine.norm(r.lemma.split(/[,\s]/)[0]))) ||
        (r.f.p === 'ADJ' && /^(meus|tuus|uester)$/.test(LatEngine.norm(r.lemma.split(/[,\s]/)[0]))) || (pe12(r) && !authorWe(r)) || r.f.cs === 'VOC';
      const speech = s.speech || s.toks.some((t) => t.p && /[?!"“”„«»]/.test(t.p)) || W.some((t) => {
        if (/^(inquit|inquiunt|ait|aiunt)$/.test(LatEngine.norm(t.w))) return true;
        const nr = t.R.filter((r) => r.sc <= t.best + 4.5);   // eindeutig: keine andere Lesart in Reichweite (wie unten)
        return nr.length && nr.every(marker) && nr.some((r) => !(r.f.cs === 'VOC'));
      });
      if (!speech) W.forEach((t) => {
        const k12 = t.R.map((r, k) => k).filter((k) => pe12(t.R[k]));
        if (k12.length && near(t, (r) => !pe12(r), 4.5).length) k12.forEach((k) => { t.adj[k] += 5; });
      });
    }

    // 1a) Supinum II (-u) steht nur bei Adjektiven wie facile, difficile, mirabile, optimum und bei fas/nefas (SUPADJ),
    //     auch durch esse getrennt: facile dictu, mirabile visu, perfacile esse factu. Sonst ist die Form ein Substantiv der
    //     u-Deklination: eorum discessu = nach ihrem Abzug, iussu Caesaris = auf Befehl Caesars, magno concursu = in großem Ansturm.
    //     Warum: Die Engine bewertet das Supinum oft besser als das Substantiv (discessu: Supinum -1,4, discessus 4,3), und ein
    //     gewöhnliches Attribut davor (magno, omni, alio) macht das Supinum nicht möglicher.
    //     Ohne ein solches Adjektiv scheidet das Supinum II aus. Bezugspunkt fuer near() wird dann die beste uebrige Lesart, damit
    //     die folgenden Regeln das Substantiv sehen (Praeposition: cum eorum discessu; Attribut: magno concursu). Deshalb steht 1a vor 1).
    //     Mit Adjektiv bekommt das Supinum t.supA = Index des Adjektivs; translate.js macht daraus eine Gruppe "leicht zu sagen".
    W.forEach((t, i) => {
      const sk = t.R.map((r, k) => k).filter((k) => t.R[k].f.p === 'SUPINE' && t.R[k].f.cs === 'ABL');
      if (!sk.length) return;
      // das Adjektiv steht praedikativ (Nom./Akk.) oder als Adverb; im Abl. ist es Attribut des Substantivs (facili aditu = mit leichtem Zugang)
      const adjSup = [i - 1, i + 1, i - 2, i + 2, i - 3, i + 3].find((j) => W[j] && W[j].seg === t.seg &&
        near(W[j], (r) => (r.f.p === 'ADV' || r.f.p === 'N' || (r.f.p === 'ADJ' && /NOM|ACC/.test(r.f.cs))) && (SUPADJ.test(lem0(r)) || (lem0(r) === 'bonus' && r.f.cmp === 'SUPER')), 2).length);
      if (adjSup !== undefined) { t.supA = adjSup; return; }
      const rest = t.R.filter((r) => !(r.f.p === 'SUPINE' && r.f.cs === 'ABL'));
      if (!rest.length) return;
      const mx = Math.max(...t.adj);
      sk.forEach((k) => { t.adj[k] = mx + 1; });
      t.best = Math.min(...rest.map((r) => r.sc));
    });
    // 1) Praeposition + Kasus
    W.forEach((t, i) => {
      near(t, (r) => r.f.p === 'PREP', 3).forEach((k) => {
        const cs = t.R[k].f.cs;
        let found = false, prevF = null, skip = 0;
        for (let j = i + 1; j < Math.min(W.length, i + 3 + skip); j++) {
          // zweites Wort nur, wenn es zum ersten passt (post ortum solis: solis gehoert nicht zur Praeposition)
          // Apposition mit Eigenname (ex oppido Gergovia): Geschlecht darf abweichen
          const m = near(W[j], (r) => NOMINAL.has(r.f.p) && r.f.cs === cs && (!prevF || prevF.some((f) => agree(f, r.f) || (r.f.p === 'N' && /^[A-Z]/.test(W[j].w) && f.n === r.f.n))), 3);
          if (!m.length) {
            // undeklinierte Zahl zwischen Praeposition und Nomen: cum quattuor legionibus, ad sex milia passuum
            if (!found && j + 1 < W.length && near(W[j], (r) => r.f.p === 'NUM' && r.f.cs === 'X', 1.5).length &&
              near(W[j + 1], (r) => NOMINAL.has(r.f.p) && r.f.cs === cs, 3).length) { W[j].gov = { i, cs }; skip++; continue; }
            // Genitiv-Attribut zwischen Praeposition und Nomen: de Caesaris adventu, ex Haeduorum finibus;
            // ebenso ein Pronomen oder Possessivum im Genitiv: de eius adventu, ex eorum finibus, de suorum salute
            // (nicht ueber ein Komma hinweg: in fide, legatos mittunt -> legatos gehoert nicht zu in)
            if (!found && !skip && j + 1 < W.length && W[j + 1].seg === t.seg && near(W[j], (r) => (r.f.p === 'N' || (r.f.p === 'PRON' && GENPRON.test(r.lemma)) || (r.f.p === 'ADJ' && POSSLEM.test(r.lemma))) && r.f.cs === 'GEN', 1.5).length &&
              near(W[j + 1], (r) => NOMINAL.has(r.f.p) && r.f.cs === cs, 3).length) { skip = 1; continue; }
            break;
          }
          prevF = m.map((q) => W[j].R[q].f);
          const bonus = m.map((q) => [q, 1.2 + (W[j].R[q].f.p === 'N' ? 0.3 : 0)]);
          // ein von der Praeposition regiertes Wort ist kein finites Verb: de statu civitatis = vom Stand (nicht Imperativ von statuo)
          W[j].R.forEach((r, q) => { if (r.f.p === 'V' && r.f.m !== 'INF') bonus.push([q, -1.0]); });
          bonus.forEach(([q, b]) => { W[j].adj[q] -= b; });
          W[j].gov = { i, cs, bonus }; found = true;   // bonus: damit Regel 2b' (cum als Subjunktion) es zuruecknehmen kann
        }
        t.adj[k] += found ? -1.5 : 0.8;
        // Attribut vor der Praeposition: magno cum periculo, summa cum celeritate, qua de causa, eam ob rem, hoc in loco.
        // Ein Adjektiv/Pronomen/Zahlwort direkt davor, das in Fall, Zahl und Geschlecht zum Nomen direkt dahinter passt,
        // gehoert zu diesem Nomen und wird von der Praeposition mitregiert (sonst "mit dem Grossen mit der Gefahr").
        // Nur beim Ablativ und bei ob (eam ob rem): vor ad/in + Akk. ist das Pronomen meist selbst Objekt (eos ad hostes).
        const a = W[i - 1], n0 = W[i + 1];
        if (!found || !a || (a.gov && a.gov.i !== i) || a.seg !== t.seg || !n0 || !n0.gov || n0.gov.i !== i || (cs !== 'ABL' && LatEngine.norm(t.w) !== 'ob')) return;
        const nf = near(n0, (r) => r.f.p === 'N' && r.f.cs === cs, 3).map((q) => n0.R[q].f);
        const attrLike = (r) => ['ADJ', 'NUM'].includes(r.f.p) || (r.f.p === 'PRON' && (/ADJECT|DEMONS|INDEF|REL|^X$/.test(r.kind || '') || /^(is|hic|ille|iste|idem|ipse)\b/.test(r.lemma)));
        const ak = near(a, (r) => attrLike(r) && r.f.cs === cs && nf.some((f) => agreeStrict(r.f, f)), 1.5);
        if (ak.length) { ak.forEach((q) => { a.adj[q] -= 1.2; }); a.gov = { i, cs }; }
      });
    });
    // 1c) obviam = entgegen (Adverb) + Dativ: obviam hostibus = den Feinden entgegen
    W.forEach((t, i) => {
      if (LatEngine.norm(t.w) !== 'obuiam') return;
      const ak = t.R.map((r, k) => k).filter((k) => t.R[k].f.p === 'ADV');
      if (!ak.length) return;
      const mn = Math.min(...t.adj); ak.forEach((k) => { t.adj[k] = mn - 3; });   // obvius als Adjektiv ist selten
      [i - 2, i - 1, i + 1, i + 2].forEach((j) => { if (W[j] && W[j].seg === t.seg) near(W[j], (r) => (r.f.p === 'N' || r.f.p === 'PRON') && r.f.cs === 'DAT', 1.5).forEach((k) => { W[j].adj[k] -= 0.8; }); });
    });
    // 1d) Supinum I (-tum/-sum) bei einem Verb der Bewegung nennt den Zweck: legati venerunt auxilium rogatum = die Gesandten kamen,
    //     um Hilfe zu erbitten; veniunt oratum = sie kommen, um zu bitten; pabulatum venturos = sie würden kommen, um Futter zu holen.
    //     Bedingungen: ein Verb der Bewegung (MOTION) höchstens 3 Wörter entfernt im selben Abschnitt; keine Präposition davor
    //     (ante adventum); keine Form von esse oder iri daneben (positum esse, cum esset ventum, ductum iri); und kein Bezugswort
    //     für das gleich lautende PPP (Akk. Sg. m., Nom./Akk. Sg. n.) in der Nähe: Caesarem ... coactum contendisse bleibt PPP.
    //     Hat die Form auch eine gute Lesart als Substantiv (exercitum, adventum, conspectum), bleibt es beim Substantiv.
    //     Ein Akkusativ-Nomen direkt davor ist Objekt des Supinums (auxilium rogatum, pacem petitum), wenn das Verb der Bewegung
    //     es nicht selbst braucht: Es ist intransitiv (venire, proficisci) oder hat schon ein Objekt (legatos mittunt subsidium rogatum).
    //     Ein Maskulinum, das zum PPP passt (Labienum missum), oder ein mögliches Subjekt (auxilium rogatum venit) bleibt Bezugswort.
    //     Warum: Die Engine zieht das PPP vor ("die gefragte Hilfe"), obwohl es im Satz kein Bezugswort hat.
    //     Das Objekt bekommt t.sup = Index des Supinums, das Supinum t.supV = Index des Verbs der Bewegung; translate.js setzt
    //     beides in die Gruppe "um Hilfe zu erbitten" im Satz dieses Verbs.
    W.forEach((t, i) => {
      const sk = near(t, (r) => r.f.p === 'SUPINE' && r.f.cs === 'ACC', 2);
      if (!sk.length || t.gov || near(t, (r) => r.f.p === 'N', 2.5).length) return;
      const inSeg = (j) => j !== i && W[j] && W[j].seg === t.seg;
      // "eo" ist bei Caesar Adverb (dorthin) oder Pronomen, kaum "ich gehe"
      const vi = [i - 1, i + 1, i - 2, i + 2, i - 3, i + 3].find((j) => {
        if (!inSeg(j) || LatEngine.norm(W[j].w) === 'eo') return false;
        const r = prov(W[j]);
        return r && (r.f.p === 'V' || r.f.p === 'VPAR') && MOTION.test(lem0(r)) && !(r.f.m === 'INF' && r.f.vo === 'PASSIVE');
      });
      if (vi === undefined) return;
      // zusammengesetzte Form: esse im Singular oder als Infinitiv, iri (Inf. Fut. Passiv) direkt daneben,
      // ausser ein anderes Partizip steht dazwischen (pabulatum venturos esse: esse gehoert zu venturos)
      const between = (j) => W.slice(Math.min(i, j) + 1, Math.max(i, j)).some((u) => { const r = prov(u); return r && r.f.p === 'VPAR'; });
      if ([i - 2, i - 1, i + 1, i + 2].some((j) => { if (!inSeg(j) || between(j)) return false; const r = prov(W[j]); return r && ((r.isSum && (r.f.n !== 'P' || r.f.m === 'INF')) || (lem0(r) === 'eo' && r.f.m === 'INF' && r.f.vo === 'PASSIVE')); })) return;
      const vr = prov(W[vi]);
      const ppp = t.R.filter((r, k) => r.f.p === 'VPAR' && r.sc <= t.best + 2);
      const fits = (u) => near(u, (q) => (q.f.p === 'N' || q.f.p === 'PRON') && ppp.some((p) => p.f.cs === q.f.cs && agreeStrict(p.f, q.f)), 1.5);
      const accN = (u) => near(u, (q) => q.f.p === 'N' && q.f.cs === 'ACC', 1.5);
      let obj = null;
      const o = W[i - 1];
      if (inSeg(i - 1) && i - 1 !== vi && !o.gov && accN(o).length) {
        const masc = fits(o).some((k) => o.R[k].f.g !== 'N');
        const others = (cs) => W.some((u, j) => inSeg(j) && j !== i - 1 && j !== vi && !u.gov && near(u, (q) => (q.f.p === 'N' || q.f.p === 'PRON') && q.f.cs === cs, 1.5).length);
        // braucht das Verb der Bewegung das Nomen selbst: als Objekt (subsidium mittunt) oder als Subjekt
        // (auxilium venit; hostes ... profecti; legiones ... ire im AcI)?
        const needed = MOTION_TR.test(lem0(vr)) && !others('ACC');
        const sCase = vr.f.m === 'IND' || vr.f.m === 'SUB' ? 'NOM' : vr.f.p === 'VPAR' ? vr.f.cs : vr.f.m === 'INF' ? 'ACC' : null;
        const subj = sCase && near(o, (q) => q.f.p === 'N' && q.f.cs === sCase && (vr.f.m === 'INF' || q.f.n === vr.f.n), 1.5).length && !others(sCase);
        if (!masc && !needed && !subj) obj = i - 1;
      }
      // Bezugswort fuer das PPP im selben Abschnitt, auch weiter weg (magnum numerum equorum ... coemptum miserat)? Dann bleibt es Partizip
      if (W.some((u, j) => inSeg(j) && j !== obj && !u.gov && fits(u).length)) return;
      const mn = Math.min(...t.adj);
      sk.forEach((k) => { t.adj[k] = mn - 1.5; });
      if (obj !== null) { W[obj].sup = i; accN(W[obj]).forEach((k) => { W[obj].adj[k] -= 0.5; }); }
      t.supV = vi;
    });
    // 1h) coepi ist defektiv: Es gibt nur Perfektformen (coepit = er begann). Die Praesensformen von "coepio" sind vorklassisch,
    //     bei Caesar kommen sie nicht vor; die Engine bewertet coepit als Praesens und Perfekt gleich.
    W.forEach((t) => {
      const pk = t.R.map((r, k) => k).filter((k) => t.R[k].f.p === 'V' && /^coepio\b/.test(LatEngine.norm(String(t.R[k].lemma || '').split(/[,\s]/)[0])) && /PERF|PLUP|FUTP/.test(t.R[k].f.t));
      if (pk.length) pk.forEach((k) => { t.adj[k] -= 0.5; });
    });
    // 1f) ita = so (Adverb), nicht Partizip von ire: ire ist intransitiv, ein PPP "itus, ita" kommt praktisch nicht vor.
    // Wichtig fuer den konsekutiven ut-Satz: ita pugnaverunt, ut hostes fugerent = sie kaempften so, dass die Feinde flohen
    W.forEach((t) => {
      if (LatEngine.norm(t.w) !== 'ita') return;
      const ak = t.R.map((r, k) => k).filter((k) => t.R[k].f.p === 'ADV');
      if (ak.length) { const mn = Math.min(...t.adj); ak.forEach((k) => { t.adj[k] = mn - 1.5; }); }
    });
    // 1i) nihilo minus / nihilo setius = nichtsdestoweniger, dennoch: nach dem Ablativ des Masses nihilo ist minus das Adverb
    //     (Komparativ), nicht das Adjektiv "kleiner": Hostes nihilo minus oppidum oppugnaverunt = die Feinde griffen dennoch die Stadt an.
    W.forEach((t, i) => {
      if (!/^(minus|setius|secius)$/.test(LatEngine.norm(t.w)) || !W[i - 1] || LatEngine.norm(W[i - 1].w) !== 'nihilo') return;
      const ak = t.R.map((r, k) => k).filter((k) => t.R[k].f.p === 'ADV');
      if (ak.length) { const mn = Math.min(...t.adj); ak.forEach((k) => { t.adj[k] = mn - 1.5 - (/^minus\b/.test(String(t.R[k].lemma)) ? 0.5 : 0); }); }
    });
    // 1j) Intransitive Verben (venire, cadere, evenire ...) haben kein persoenliches Passiv; ihr PPP kommt nur unpersoenlich vor
    //     (ventum est = man kam: Nom. Sg. n.). Jede andere PPP-Form ist fast immer ein anderes Wort, meist das Verbalnomen auf -us:
    //     adventum legionum exspectabat = er erwartete die Ankunft der Legionen (adventus), eventum pugnae = den Ausgang des
    //     Kampfes (eventus), casum = den Fall (casus), subito = plötzlich (Adverb). Deponentien (profectus) sind nicht betroffen.
    //     Ebenso das Supinum auf -um, wenn kein Verb der Bewegung davorsteht (Regel 1d hat dann t.supV nicht gesetzt).
    W.forEach((t, i) => {
      if (!t.R.some((q) => !['V', 'VPAR', 'SUPINE'].includes(q.f.p))) return;   // nur, wenn es eine andere Lesart gibt
      const esse = [i - 2, i - 1, i + 1, i + 2].some((j) => W[j] && W[j].R.some((q) => q.isSum));
      const alt = Math.min(...t.R.map((q, k) => (['V', 'VPAR', 'SUPINE'].includes(q.f.p) ? Infinity : t.adj[k])));
      const pen = (k) => { t.adj[k] = Math.max(t.adj[k] + 1.5, alt + 1); };   // die andere Lesart gewinnt sicher
      t.R.forEach((r, k) => {
        if (r.f.p === 'SUPINE' && r.f.cs === 'ACC' && t.supV === undefined) { pen(k); return; }
        if (r.f.p !== 'VPAR' || r.f.t !== 'PERF' || r.f.dep) return;
        const lem = LatEngine.norm(String(r.lemma || '').split(/[,\s]/)[0]);
        if (r.kind !== 'INTRANS' && !/^(euenio|aduenio|conuenio|peruenio|redeo|exeo|discedo|concurro|occurro)$/.test(lem)) return;
        if (esse && r.f.cs === 'NOM' && r.f.n === 'S' && r.f.g === 'N') return;   // ventum est = man kam
        pen(k);
      });
    });
    // 1b) Adjektiv/Pronomen direkt neben Substantiv: uebereinstimmende Formen bevorzugen (prima luce)
    W.forEach((t, i) => {
      [i - 1, i + 1].forEach((j) => {
        const u = W[j]; if (!u || u.seg !== t.seg) return;
        const ak = near(t, (r) => (['ADJ', 'NUM', 'PRON'].includes(r.f.p) || (r.f.p === 'VPAR' && r.f.t === 'FUT' && r.f.vo === 'PASSIVE')) && r.f.cs, 1.5);
        const nk = near(u, (r) => r.f.p === 'N' && r.f.cs, 1.5);
        const pa = new Set(), pn = new Set();
        ak.forEach((a) => nk.forEach((n) => { if (t.R[a].f.cs === u.R[n].f.cs && agreeStrict(t.R[a].f, u.R[n].f)) { pa.add(a); pn.add(n); } }));
        if (!pa.size || pa.size === ak.length) return;
        // staerker fuer die Form, die zur wahrscheinlichsten Lesart des Nomens passt (communis libertatis: Gen., nicht Akk. Pl.)
        const nb = nk.reduce((b, n) => (u.adj[n] < u.adj[b] ? n : b), nk[0]);
        const uni = new Set(nk.map((n) => u.R[n].f.cs)).size === 1;   // Nomen hat nur einen Fall
        pa.forEach((a) => { t.adj[a] -= t.R[a].f.cs === u.R[nb].f.cs && agree(t.R[a].f, u.R[nb].f) ? (uni ? 1.0 : 0.6) : 0.1; });
        pn.forEach((n) => { u.adj[n] -= 0.2; });
      });
    });
    // 1g) Pronomen direkt vor einer Praeposition, das mit dem Nomen dahinter uebereinstimmt, ist dessen Attribut:
    //     qua de causa = aus diesem Grund (qua Abl. Sg. f. wie causa, nicht Akk. Pl. n.), quo ex oppido, quam ad spem, eam ob rem.
    //     Caesar stellt Relativ- und Demonstrativpronomen gern vor die Praeposition; die Form allein ist oft mehrdeutig (qua, quo, quae).
    //     Die Form im Fall der Praeposition, die zum regierten Nomen passt, gewinnt deshalb.
    W.forEach((t, i) => {
      const n = W[i + 2];
      if (t.gov || !n || !n.gov || n.gov.i !== i + 1 || n.seg !== t.seg) return;
      const nk = near(n, (r) => r.f.p === 'N' && r.f.cs === n.gov.cs, 3);
      const pk = near(t, (r) => r.f.p === 'PRON' && (!r.tack || /^quisque\b/.test(r.lemma)) && PREPRON.test(r.lemma) && r.f.cs === n.gov.cs && nk.some((k) => agreeStrict(r.f, n.R[k].f)), 1.5);
      if (!pk.length) return;
      const mn = Math.min(...t.adj); pk.forEach((k) => { t.adj[k] = Math.min(t.adj[k] - 1.0, mn - 0.6); });
    });
    // 1e) Relativer Satzanschluss im Genitiv vor einem Nomen, das im Genitiv mit ihm uebereinstimmen kann: Attribut wie huius
    //     (cuius collis radices = den Fuß dieses Hügels: collis Gen., nicht Nom.). 1b greift hier nicht, weil cuius nur Genitiv sein kann.
    if (W.length > 1 && W[1].seg === W[0].seg && !s.toks.some((x) => x.p && /\?/.test(x.p)) && near(W[0], (r) => r.f.p === 'PRON' && r.kind === 'REL' && r.f.cs === 'GEN', 0.5).length) {
      const t = W[0], u = W[1];
      near(u, (q) => q.f.p === 'N' && q.f.cs === 'GEN' && t.R.some((r) => r.f.p === 'PRON' && r.f.cs === 'GEN' && agreeStrict(r.f, q.f)), 1.5).forEach((k) => { u.adj[k] -= 1.0; });
    }
    // 2) Formen von esse: Perfekt Passiv, nd-Form + esse, Dativ des Besitzers
    const sumIdx = W.filter((t) => near(t, (r) => r.isSum && (isFinite(r) || r.f.m === 'INF'), 1).length);
    if (sumIdx.length) {
      const sumSegs = new Set(sumIdx.map((t) => t.seg));   // nur im selben Satzabschnitt (sonst wird exercitus zu "geübt")
      W.forEach((t) => {
        if (!sumSegs.has(t.seg)) return;
        near(t, (r) => r.f.p === 'VPAR' && (r.f.t === 'PERF' || (r.f.t === 'FUT' && r.f.vo === 'PASSIVE')) && (r.f.cs === 'NOM' || r.f.cs === 'ACC'), 2.5)
          .forEach((k) => { t.adj[k] -= 1.0; });
        // 2-1) Neben einer finiten Form von esse ist das PPP Nominativ (Perfekt Passiv), nicht Akkusativ: cum esset ventum,
        //      ventum est = man kam. Ein Akkusativ-PPP steht nur beim Infinitiv esse (AcI: ventum esse). Distanz hoechstens 2.
        if (W.some((u) => u.seg === t.seg && Math.abs(u.i - t.i) <= 2 && u !== t && near(u, (r) => r.isSum && isFinite(r), 1).length))
          t.R.forEach((r, k) => { if (r.f.p === 'VPAR' && r.f.t === 'PERF' && r.f.cs === 'ACC' && t.R.some((q) => q.f.p === 'VPAR' && q.f.t === 'PERF' && q.f.cs === 'NOM' && q.lemma === r.lemma)) t.adj[k] += 0.5; });
      });
    }
    // 2b) Subjunktionen: Konjunktion statt Adverb/Pronomen, wenn ein Praedikat folgt
    W.forEach((t, i) => {
      const w = LatEngine.norm(t.w);
      if (!SUBJ[w]) return;
      // uti direkt vor einem Verb im Indikativ, das einen Infinitiv regiert, ist der Infinitiv von utor, nicht die Subjunktion:
      // armis uti non poterant = sie konnten die Waffen nicht benutzen; quo insigni uti consuerat = das er zu benutzen pflegte
      if (w === 'uti') {
        const nx = W[i + 1] && LatEngine.norm(W[i + 1].w) === 'non' ? W[i + 2] : W[i + 1];
        const nr = nx && prov(nx);
        const ik = t.R.map((r, k) => k).filter((k) => t.R[k].f.p === 'V' && t.R[k].f.m === 'INF');
        if (ik.length && nr && nr.f.p === 'V' && nr.f.m === 'IND' && /^(possum|uolo|nolo|malo|debeo|soleo|consuesco|cogo|iubeo|conor|audeo|cupio|coepi|incipio|desino|studeo|nequeo|queo|statuo|constituo|instituo|uideor)$/.test(LatEngine.norm(nr.lemma.split(/[,\s]/)[0]))) {
          const mn = Math.min(...t.adj); ik.forEach((k) => { t.adj[k] = mn - 0.5; }); return;
        }
      }
      // 2b-1) ne ... quidem = nicht einmal: ne ist hier Adverb und leitet keinen Gliedsatz ein
      // (ne eis quidem ... committi videbat = er sah, dass er es nicht einmal ihnen anvertrauen konnte).
      // Dazwischen steht das betonte Satzglied, nicht das Praedikat: ne eo quidem tempore = nicht einmal zu dieser Zeit (eo nicht "ich gehe")
      const qi = w === 'ne' ? W.slice(i + 1, i + 4).findIndex((u) => LatEngine.norm(u.w) === 'quidem') : -1;
      if (qi >= 0) {
        const ak = t.R.map((r, k) => k).filter((k) => t.R[k].f.p === 'ADV');
        if (ak.length) {
          const mn = Math.min(...t.adj); ak.forEach((k) => { t.adj[k] = mn - 0.5; });
          W.slice(i + 1, i + 1 + qi).forEach((u) => { if (near(u, (r) => !isFinite(r), 0.5).length) u.R.forEach((r, k) => { if (isFinite(r)) u.adj[k] += 0.5; }); });
          return;
        }
      }
      // reine Subjunktionen (quamquam, postquam ...): die Konjunktion gewinnt immer, auch wenn sie im Woerterbuch selten ist
      if (/^(quamquam|quamuis|etsi|tametsi|etiamsi|postquam|antequam|priusquam|quoniam|quominus|simulac)$/.test(w)) {
        const ck = t.R.map((r, k) => k).filter((k) => t.R[k].f.p === 'CONJ');
        if (ck.length) { const mn = Math.min(...t.adj); ck.forEach((k) => { t.adj[k] = mn - 0.5; }); return; }
      }
      const cj = near(t, (r) => r.f.p === 'CONJ', 3);
      if (!cj.length || !W.slice(i + 1).some((u) => near(u, isFinite, 1.5).length)) return;
      if (w === 'quod') {
        // Relativpronomen nur, wenn vorher ein passendes Bezugswort (Neutrum Sg.) steht
        const ante = W.slice(0, i).some((u) => { const r = prov(u); return r && NOMINAL.has(r.f.p) && r.f.p !== 'VPAR' && r.f.n === 'S' && (r.f.g === 'N' || r.f.g === 'X'); });
        if (!ante) cj.forEach((k) => { t.adj[k] -= 1.2; });
      } else if (w !== 'cum' || !t.R.some((r, k) => r.f.p === 'PREP' && t.adj[k] < t.R[k].sc)) {
        cj.forEach((k) => { t.adj[k] -= 0.6; });
      }
    });
    // 2b') cum vor Ablativ: Subjunktion statt Praeposition, wenn der Satzteil sonst einen Konjunktiv ohne Grund haette.
    // Quorum cum magna multitudo convenisset, matres ... coeperunt = Als eine grosse Menge zusammengekommen war, ...
    // (nicht: "mit der grossen Menge"). Regel 1 haelt cum vor einem Ablativ fuer die Praeposition. Ein Konjunktiv-
    // Praedikat braucht aber eine Subjunktion: Ist vor cum kein Gliedsatz offen (quod cum omni equitatu discessisset
    // bleibt Praeposition), gehoert das naechste Praedikat ohne eigene Subjunktion zu cum und steht es im Konjunktiv,
    // und hat der Satz ausserdem einen Hauptsatz (Cum his mihi res sit, qui ... = Mit diesen habe ich es zu tun,
    // bleibt Praeposition), dann ist cum die Subjunktion. Die Ablativ-Bevorzugung der Folgewoerter faellt weg.
    // Adjektiv vor cum, das zum Ablativ danach passt, rahmt die Praeposition ein: summa cum contumelia, magno cum periculo.
    W.forEach((t, i) => {
      if (LatEngine.norm(t.w) !== 'cum' || prov(t).f.p !== 'PREP') return;
      const ck = t.R.map((r, k) => k).filter((k) => t.R[k].f.p === 'CONJ');
      if (!ck.length) return;
      const g1 = W[i + 1] && W[i + 1].gov && W[i + 1].gov.i === i ? W[i + 1] : null;
      if (i > 0 && g1 && W[i - 1].seg === t.seg && near(W[i - 1], (r) => /ADJ|NUM|PRON|VPAR/.test(r.f.p) && r.f.cs === 'ABL', 1.5).some((k) => g1.R.some((q, kq) => q.f.cs === 'ABL' && g1.adj[kq] < g1.R[kq].sc && agreeStrict(W[i - 1].R[k].f, q.f)))) return;
      // Gliedsaetze wie unten markieren, cum dabei als Subjunktion angenommen
      let cl = 0, open = 0;
      const m = W.map((u, j) => {
        const r = prov(u), w = LatEngine.norm(u.w);
        const starts = j === i || (r && ((r.f.p === 'CONJ' && SUBJ[w]) || (r.f.p === 'PRON' && r.kind === 'REL' && j > 0)));
        if (starts) open = ++cl;
        const res = open;
        if (open && !starts && isFinite(r)) open = 0;
        return res;
      });
      if (i > 0 && m[i - 1]) return;   // cum steht in einem offenen Gliedsatz (quod cum ..., ut cum ...)
      // Begehrsatz ohne ut: Nach Verben des Befehlens, Bittens und Schreibens steht der Konjunktiv auch ohne Subjunktion,
      // cum bleibt dann Praeposition: Labieno scribit, cum legione veniat = er schreibt Labienus, er solle mit der Legion kommen.
      // Ebenso direkt nach einem Doppelpunkt (hortatus est: cum hostibus fortiter pugnent).
      const pv = W.slice(0, i).reverse().find((u) => isFinite(prov(u)) || near(u, (q) => q.f.p === 'VPAR' && q.f.t === 'PERF' && q.f.dep, 0.5).length);
      if (pv && (ASKDAT.test(lem1(prov(pv))) || ASKACC.test(lem1(prov(pv))) || /^(scribo|rescribo|nuntio|edico|rogo|peto|postulo|precor|suadeo)$/.test(lem1(prov(pv))))) return;
      const pt = s.toks[s.toks.indexOf(t) - 1];
      if (pt && pt.p && /:/.test(pt.p)) return;
      const v = W.findIndex((u, j) => j > i && isFinite(prov(u)));
      if (v < 0 || prov(W[v]).f.m !== 'SUB' || m[v] !== m[i]) return;
      if (!W.some((u, j) => m[j] === 0 && isFinite(prov(u)))) return;   // kein Hauptsatz: Konjunktiv des Hauptsatzes
      const mn = Math.min(...t.adj); ck.forEach((k) => { t.adj[k] = mn - 0.5; });
      W.forEach((u) => { if (u.gov && u.gov.i === i) { (u.gov.bonus || []).forEach(([q, b]) => { u.adj[q] += b; }); u.gov = null; } });
    });
    // Gliedsaetze markieren: von der Subjunktion / dem Relativpronomen bis zum ersten finiten Verb
    {
      let cl = 0, open = 0;
      W.forEach((t, i) => {
        const r = prov(t), w = LatEngine.norm(t.w);
        const starts = r && ((r.f.p === 'CONJ' && SUBJ[w]) || (r.f.p === 'PRON' && r.kind === 'REL' && i > 0));
        if (starts) open = ++cl;
        t.cl = open;
        if (open && !starts && isFinite(r)) open = 0;
      });
    }
    // 2c) Subjekt und Objekt: nur EIN Wort wird Subjekt, weitere Nom./Akk.-Formen sind eher Objekt
    W.forEach((v) => {
      const r = prov(v);
      if (!isFinite(r) || r.f.m === 'IMP') return;
      const inSeg = W.filter((t) => t !== v && t.cl === v.cl && !t.gov && (v.cl > 0 || t.seg === v.seg || !W.some((u) => u.seg === t.seg && u.cl === 0 && u !== v && isFinite(prov(u)))));
      const nomK = (t) => near(t, (q) => NOMINAL.has(q.f.p) && q.f.cs === 'NOM' && q.f.n === r.f.n, 2);
      const accK = (t) => near(t, (q) => NOMINAL.has(q.f.p) && q.f.cs === 'ACC', 1.2);
      if (r.isSum) { inSeg.forEach((t) => nomK(t).forEach((k) => { t.adj[k] -= 0.3; })); return; }   // esse: Praedikatsnomen
      // Modalverb + Infinitiv Passiv (oppidum defendi poterit): das Nomen ist Subjekt. Ein Infinitiv Passiv hat kein
      // Akkusativ-Objekt, also ist "oppidum" Nominativ: "die Stadt wird nicht verteidigt werden koennen", nicht "er ... die Stadt".
      // (Die Abfrage auf das Modalverb enthielt frueher ein unsichtbares Steuerzeichen statt \b und griff nie; jetzt MODALV/lem0.)
      if (MODALV.test(lem0(r)) && inSeg.some((t) => near(t, (q) => q.f.p === 'V' && q.f.m === 'INF' && q.f.vo === 'PASSIVE' && !q.f.dep, 1).length)) {
        // naechstes passendes Nomen, im selben Abschnitt zuerst (picem reliquasque res, ... vix ratio iniri posset: ratio, nicht res)
        const sj = inSeg.filter((t) => near(t, (q) => q.f.p === 'N' && q.f.cs === 'NOM' && q.f.n === r.f.n, 1.5).length)
          .sort((a, b) => (a.seg !== v.seg) - (b.seg !== v.seg) || Math.abs(a.i - v.i) - Math.abs(b.i - v.i))[0];
        if (sj) { near(sj, (q) => q.f.p === 'N' && q.f.cs === 'NOM' && q.f.n === r.f.n, 1.5).forEach((k) => { sj.adj[k] -= 0.6; }); sj.isSubj = v.i; return; }
      }
      // 2c-1) Begehrsatz: Nach Verben des Befehlens und Bittens ist die angesprochene Person Subjekt des ut/ne-Satzes
      // (Dativ bei impero, mando, persuadeo ...; Akkusativ bei hortor, moneo, oro ...). Ein Nom./Akk.-Nomen im ut-Satz
      // ist dann Objekt: equitibus imperavit, ut hostes sequerentur = befahl den Reitern, die Feinde zu verfolgen.
      // Nur bei transitivem Verb (auch Deponens wie sequor), gleicher Zahl von Person und Verb und genau EINEM solchen Nomen:
      // imperavit, ut legiones castra munirent -> legiones bleibt Subjekt; ut legati venirent (Verb der Bewegung) ebenso.
      if (v.cl > 0 && r.f.m === 'SUB' && (r.f.pe || '3') === '3' && !r.isSum && (r.f.vo !== 'PASSIVE' || r.f.dep) &&
        !/INTRANS|TO_BEING|IMPERS/.test(r.kind || '') && !INTRV.test((r.en || '').replace(/\(.*?\)/g, '').trim())) {
        const s0 = W.find((t) => t.cl === v.cl);
        const c0 = s0 && prov(s0);
        if (s0 && s0 !== v && c0 && c0.f.p === 'CONJ' && /^(ut|uti|ne)$/.test(LatEngine.norm(s0.w))) {
          // uebergeordnetes Verb: letztes finites Verb vor dem ut-Satz, sonst das erste danach im Hauptsatz
          let gv = null;
          for (let j = s0.i - 1; j >= 0 && !gv; j--) if (W[j].cl !== v.cl && isFinite(prov(W[j]))) gv = W[j];
          if (!gv) gv = W.find((u) => u.i > v.i && u.cl === 0 && isFinite(prov(u))) || null;
          // Deponens im Perfekt (hortatus est): das Partizip traegt die Bedeutung
          const pp = gv && prov(gv).isSum && W.find((u) => u.cl === gv.cl && Math.abs(u.i - gv.i) <= 2 && near(u, (q) => q.f.p === 'VPAR' && q.f.t === 'PERF' && q.f.dep, 0.5).length);
          const gl = pp ? lem1(prov(pp)) : gv ? lem1(prov(gv)) : '';
          const pcs = ASKDAT.test(gl) ? 'DAT' : ASKACC.test(gl) ? 'ACC' : null;
          // ein eindeutiger Nominativ im uebergeordneten Satz ist dessen Subjekt; ein Nom./Akk.-Nomen daneben ist dann die Person
          const clearSubj = gv && W.some((u) => u.cl === gv.cl && !u.gov && near(u, (q) => q.f.p === 'N' && q.f.cs === 'NOM', 1).length && !near(u, (q) => q.f.cs === 'ACC', 1.5).length);
          const person = pcs && W.some((u) => u !== gv && u !== pp && u.cl === gv.cl && !u.gov && Math.abs(u.i - gv.i) <= 3 && u.isSubj !== gv.i &&
            near(u, (q) => (q.f.p === 'N' || q.f.p === 'PRON') && q.f.cs === pcs && q.f.n === r.f.n, 1).length &&
            (prov(u).f.cs === pcs || (pcs === 'DAT' && prov(u).f.cs === 'ABL') || (pcs === 'ACC' && pp && clearSubj)));
          const nomN = (t) => nomK(t).some((k) => (t.R[k].f.p === 'N' || t.R[k].f.p === 'PRON') && !/REL|INTERR/.test(t.R[k].kind || ''));
          const cands = person ? inSeg.filter((t) => t.cl === v.cl && nomN(t)) : [];
          // ...und nur, wenn kein anderes Wort im ut-Satz schon Akkusativ-Objekt sein kann: imperavit, ut legiones hostem sequerentur
          // -> legiones bleibt Subjekt, hostem ist das Objekt (ein Verb hat nicht zwei Akkusativ-Objekte)
          if (cands.length === 1 && accK(cands[0]).length && !inSeg.some((t) => t !== cands[0] && t.cl === v.cl && accK(t).some((k) => t.R[k].f.p === 'N' || t.R[k].f.p === 'PRON'))) {
            inSeg.forEach((t) => accK(t).forEach((k) => { t.adj[k] -= 0.6; }));
            return;
          }
        }
      }
      let subj = null;
      if (!r.f.pe || r.f.pe === '3' || r.f.pe === '0') {
        // Ein Nomen aus einem anderen Abschnitt, der einen eigenen Infinitiv hat, gehoert zu diesem (AcI): nuntio allato omnes eorum
        // milites in potestate Caesaris teneri, concurrunt = als die Nachricht kam, dass alle ihre Soldaten ... festgehalten wuerden, liefen sie zusammen
        // (nicht bei Verben mit eigenem Infinitiv: Labienus primo vineas agere, ... iter munire conabatur - Labienus bleibt Subjekt)
        const infSeg = (t) => t.seg !== v.seg && !MODALV.test(lem0(r)) && !INFGOV.test(lem0(r)) && W.some((u) => u.seg === t.seg && u.cl === t.cl && near(u, (q) => q.f.m === 'INF', 1.5).length);
        const cands0 = inSeg.filter((t) => !infSeg(t) && nomK(t).some((k) => t.R[k].f.p !== 'ADJ' && t.R[k].f.p !== 'VPAR'));
        // Ein Wort, dessen Nominativ deutlich schlechter ist als seine beste Lesart, ist nur Notkandidat: Iussu Caesaris milites
        // castra muniverunt - Caesaris ist Genitiv (Nom. Pl. "Caesares/Caesaris" nur theoretisch), Subjekt ist milites.
        const weakGen = (t) => { const mn = Math.min(...t.adj); const b = t.R[t.adj.indexOf(mn)]; return b && b.f.cs === 'GEN' && nomK(t).every((k) => t.adj[k] - mn >= 1.0); };
        const strong = cands0.filter((t) => !weakGen(t));
        const cands = strong.length ? strong : cands0;
        subj = cands.find((t) => !accK(t).length) || cands[0] || null;   // eindeutiger Nominativ zuerst, sonst das erste Wort
        // Modalverb + Infinitiv Aktiv: ob ein Objekt moeglich ist, entscheidet der Infinitiv, nicht das Modalverb
        // (oppidum capere non potest = er kann die Stadt nicht einnehmen; id facere non potuit = er konnte dies nicht tun).
        // Ein Neutrum wird nur dann Objekt, wenn das Woerterbuch den Infinitiv ausdruecklich als transitiv fuehrt (kind TRANS:
        // capio, facio, defendo). Viele intransitive Verben stehen dort nur mit kind X (uenio, maneo, resisto, pugno); bei ihnen
        // bleibt das Neutrum Subjekt: praesidium diutius resistere non potuit = die Besatzung konnte nicht laenger Widerstand
        // leisten, auxilium uenire non potest = die Hilfe kann nicht kommen. Preis: transitive Verben mit X (mitto, teneo)
        // gewinnen nichts (frumentum mittere non potuit bleibt "das Getreide konnte nicht schicken").
        const trans = MODALV.test(lem0(r)) ? inSeg.some((t) => near(t, (q) => q.f.p === 'V' && q.f.m === 'INF' && transV(q) && q.kind === 'TRANS', 1).length) : transV(r);
        // Bei ausdruecklich transitivem Verb (kind TRANS) zaehlt als weiteres Objekt nur ein Nomen/Pronomen, kein Adjektiv:
        // ut communis libertatis causa arma capiant = dass sie um der gemeinsamen Freiheit willen die Waffen ergreifen (communis
        // koennte Akk. Pl. sein, ist aber Attribut). Nicht, wenn ein Infinitiv daneben steht (AcI: docet bellum esse gerendum).
        const noOtherAcc = !inSeg.some((t) => t !== subj && accK(t).length) ||
          (r.kind === 'TRANS' && !MODALV.test(lem0(r)) && !inSeg.some((t) => near(t, (q) => q.f.m === 'INF', 1).length) && !inSeg.some((t) => t !== subj && accK(t).some((k) => t.R[k].f.p === 'N' || t.R[k].f.p === 'PRON')));
        if (subj && trans && accK(subj).length && nomK(subj).every((k) => subj.R[k].f.g === 'N') && noOtherAcc) subj = null;
        if (subj) { nomK(subj).forEach((k) => { subj.adj[k] -= 0.3; }); subj.isSubj = v.i; }
      }
      const sr = subj && prov(subj);
      inSeg.forEach((t) => {
        if (t === subj) return;
        const ak = accK(t); if (!ak.length) return;
        // Attribut zum Subjekt (templum magnum stat) bleibt Nominativ
        const attr = sr && Math.abs(t.i - subj.i) <= 2 && nomK(t).filter((k) => (t.R[k].f.p === 'ADJ' || t.R[k].f.p === 'VPAR' || t.R[k].f.p === 'PRON') && agree(t.R[k].f, sr.f));
        if (attr && attr.length) { attr.forEach((k) => { t.adj[k] -= 0.3; }); return; }
        ak.forEach((k) => { t.adj[k] -= 0.3; });
      });
    });
    // 2d) Dativ bei Verben des Gebens, Sagens, Zeigens (auch Befehlen und Verbieten: militibus interdicit = verbietet den Soldaten)
    //     Auch beim Passiv aus Partizip + esse, persoenlich und unpersoenlich: Gallis nuntiatum est = den Galliern wurde gemeldet,
    //     Caesari legati missi sunt = Caesar wurden Gesandte geschickt. Das Partizip ist dort das Praedikat, das finite Verb nur esse.
    //     Fuer das Partizip gilt die engere Liste DATPASS (echte Verben des Sagens, Befehlens, Gebens; kein Deponens: est pollicitus ist aktiv),
    //     und es zaehlen nur Woerter im Gliedsatz dieses esse und hoechstens 4 Woerter entfernt
    //     (qui toti Galliae erant imperati: Galliae ja, copiae im Hauptsatz nicht).
    //     Nicht bei Verben der Trennung (SEPV in translate.js: loco deiecit = vertrieb von der Stelle), die einen Ablativ haben,
    //     auch wenn ihre englische Bedeutung "send" enthaelt.
    const SEPVd = (window.LatTranslate && LatTranslate.SEPV) || /^$/;
    const sumTD = W.filter((t) => near(t, (r) => r.isSum && (isFinite(r) || r.f.m === 'INF'), 1).length);
    W.forEach((v) => {
      const r = prov(v);
      const vl = r ? LatEngine.norm(r.lemma.split(/[,\s]/)[0]) : '';
      const sv = r && r.f.p === 'VPAR' && r.f.t === 'PERF' && /NOM|ACC/.test(r.f.cs) && !r.f.dep && !v.gov && DATPASS.test(vl) ? sumTD.filter((u) => u.seg === v.seg && Math.abs(u.i - v.i) <= 3).sort((a, b) => Math.abs(a.i - v.i) - Math.abs(b.i - v.i))[0] : undefined;
      if (!(sv || (isFinite(r) && GIVE.test(r.en))) || SEPVd.test(vl)) return;
      const vpe = sv ? '3' : r.f.pe;
      const subjOk = (t, q) => q && NOMINAL.has(q.f.p) && q.f.cs === 'NOM' && q.f.n === r.f.n && (vpe === '3' || vpe === '0');
      W.forEach((t) => {
        if (t === v || t.gov || t.seg !== v.seg || (sv && (t.cl !== sv.cl || Math.min(Math.abs(t.i - v.i), Math.abs(t.i - sv.i)) > 4))) return;
        // persoenliches Passiv (legati magno numero missi sunt): ein Wort, das auch Ablativ sein kann, bleibt Ablativ (Art und Weise, Mittel);
        // nur beim unpersoenlichen Passiv (militibus imperatum est) gibt es kein Subjekt, dort ist der Dativ die Regel
        if (sv && !(r.f.n === 'S' && r.f.g === 'N') && near(t, (q) => q.f.cs === 'ABL', 1.5).length) return;
        // nicht das einzige moegliche Subjekt zum Dativ machen ("Puellae ... dicunt")
        if (t.R.some((q, k) => subjOk(t, q) && t.adj[k] <= t.best + 1.5) && !W.some((u) => u !== t && u !== v && u.seg === v.seg && subjOk(u, prov(u)))) return;
        // auch substantiviertes Possessivum ohne Bezugswort: suis docet = er legt den Seinen dar
        const lone = !W.some((u) => u !== t && u.seg === t.seg && Math.abs(u.i - t.i) <= 2 && near(u, (q) => q.f.p === 'N' && t.R.some((a) => a.f.p === 'ADJ' && a.f.cs === q.f.cs && agreeStrict(a.f, q.f)), 1).length);
        near(t, (q) => (q.f.p === 'N' || q.f.p === 'PRON' || (lone && q.f.p === 'ADJ' && POSSLEM.test(q.lemma))) && q.f.cs === 'DAT', 1.2).forEach((k) => { t.adj[k] -= 0.5; });
      });
    });
    // 2e) Adjektiv ohne Bezugswort -> eher Substantiv (amico = Freund, liber novus = neues Buch)
    W.forEach((t) => {
      const a = prov(t);
      if (!a || a.f.p !== 'ADJ' || t.gov) return;
      const nk = near(t, (q) => q.f.p === 'N', 1.5);
      if (!nk.length) return;
      const hasHead = W.some((u) => u !== t && u.seg === t.seg && Math.abs(u.i - t.i) <= 3 && (!u.gov || Math.abs(u.i - t.i) <= 1) && (() => { const q = prov(u); return q && (q.f.p === 'N' || q.f.p === 'PRON') && q.f.cs === a.f.cs && agree(q.f, a.f); })());
      if (!hasHead) nk.forEach((k) => { t.adj[k] -= 0.8; });
    });
    // 2f) Pronomen im Ablativ ohne Bezugswort, das auch Adverb ist -> Adverb: Eo cum venisset = als er dorthin gekommen
    //     war, eo praemiserat = hatte dorthin vorausgeschickt; aber eo die, eo loco, ab eo bleiben Pronomen.
    //     Grund: allein stehendes eo ist bei Caesar fast immer Ortsadverb (dorthin) oder "umso" vor einem Komparativ.
    W.forEach((t) => {
      const a = prov(t);
      if (!a || a.f.p !== 'PRON' || a.f.cs !== 'ABL' || /REL|INTERR/.test(a.kind || '') || t.gov) return;
      const ak = near(t, (q) => q.f.p === 'ADV', 3.5);
      if (!ak.length) return;
      const hasHead = W.some((u) => u !== t && u.seg === t.seg && Math.abs(u.i - t.i) <= 2 && near(u, (q) => q.f.p === 'N' && q.f.cs === 'ABL' && agree(q.f, a.f), 1.5).length);
      if (!hasHead) { const mn = Math.min(...t.adj); ak.forEach((k) => { t.adj[k] = Math.min(t.adj[k], mn - 0.2); }); }
    });
    // 3) Ablativus absolutus (nicht, wenn das Partizip mit esse eine Passivform bildet)
    const sumSeg = new Set(W.filter((t) => { const r = prov(t); return r && r.isSum && (isFinite(r) || r.f.m === 'INF'); }).map((t) => t.seg));
    W.forEach((t, i) => {
      if (t.gov) return;
      if (sumSeg.has(t.seg) && near(t, (r) => r.f.p === 'VPAR' && (r.f.cs === 'NOM' || r.f.cs === 'ACC'), 1.5).length) return;
      near(t, (r) => r.f.p === 'VPAR' && r.f.cs === 'ABL', 2).forEach((k) => {
        for (const pos of [['N'], ['PRON']]) {
          let hit = false;
          // naechstes Nomen zuerst (Postero die ... concilio convocato: concilio, nicht die)
          const order = []; for (let d = 1; d <= 4; d++) order.push(i - d, i + d);
          for (const j of order) {
            if (j < 0 || j >= W.length || W[j].gov || W[j].seg !== t.seg) continue;
            const m = near(W[j], (r) => pos.includes(r.f.p) && r.f.cs === 'ABL' && agree(r.f, t.R[k].f), 2);
            if (m.length) { t.adj[k] -= 1.0; m.forEach((q) => { W[j].adj[q] -= 1.0; }); t.aa = j; hit = true; break; }
          }
          if (hit) break;
        }
      });
    });
    // 3b) Komparativ-Adverb statt Adjektiv ohne Bezugswort (longius = weiter, celerius = schneller)
    W.forEach((t) => {
      const adv = near(t, (r) => r.f.p === 'ADV' && r.f.cmp === 'COMP', /ius$/.test(t.w) ? 8 : 2);
      const r0 = prov(t);
      if (!adv.length || !r0 || r0.f.p !== 'ADJ' || r0.f.cmp !== 'COMP') return;
      const head = W.some((u) => {
        if (u === t || u.seg !== t.seg || Math.abs(u.i - t.i) > 3 || u.gov) return false;
        const q = prov(u);   // gewaehlte Lesart, kein Relativpronomen (quod ... longius)
        return q && (q.f.p === 'N' || (q.f.p === 'PRON' && !/REL|INTERR/.test(q.kind))) && t.R.some((a) => a.f.p === 'ADJ' && a.f.cs === q.f.cs && agreeStrict(a.f, q.f));
      });
      if (!head) { const mn = Math.min(...t.adj); adv.forEach((k) => { t.adj[k] = Math.min(t.adj[k] - 1.0, mn - 0.1); }); }
    });
    // 3c) Partizip im Abl./Dat. ohne Bezugswort ist eher ein anderes Wort (subito = plötzlich, nicht "herangegangen")
    W.forEach((t) => {
      if (t.gov || t.aa !== undefined || W.some((u) => u.aa === t.i)) return;
      const r0 = prov(t);
      if (!r0 || r0.f.p !== 'VPAR' || !/ABL|DAT/.test(r0.f.cs) || !near(t, (r) => r.f.p !== 'VPAR', 1.5).length) return;
      const partner = W.some((u) => u !== t && Math.abs(u.i - t.i) <= 3 &&
        near(u, (q) => (q.f.p === 'N' || q.f.p === 'PRON') && q.f.cs === r0.f.cs && agreeStrict(q.f, r0.f), 1.5).length);
      if (!partner) t.R.forEach((r, k) => { if (r.f.p === 'VPAR' && /ABL|DAT/.test(r.f.cs)) t.adj[k] += 1.0; });
    });
    // 3d) Partizip (PC) mit offenem Fall: nach dem naechsten passenden Bezugswort davor (Romanos castra munientes)
    W.forEach((t, i) => {
      if (t.gov || t.aa !== undefined) return;
      const pk = near(t, (r) => r.f.p === 'VPAR' && r.f.cs && r.f.cs !== 'ABL' && r.f.cs !== 'VOC' && !(r.f.t === 'FUT' && r.f.vo === 'PASSIVE'), 1.5);
      if (new Set(pk.map((k) => t.R[k].f.cs)).size < 2) return;
      for (let j = i - 1; j >= Math.max(0, i - 4); j--) {
        const u = W[j];
        if (u.gov) continue;
        const hit = pk.filter((k) => near(u, (q) => ['N', 'PRON', 'ADJ'].includes(q.f.p) && q.f.cs === t.R[k].f.cs && agreeStrict(q.f, t.R[k].f), 1).length);
        if (hit.length) { hit.forEach((k) => { t.adj[k] -= 0.5; }); break; }
      }
    });
    // 3e) causa/gratia nach Genitiv: Ablativ ("wegen", "um ... willen", mit nd-Form "um ... zu")
    W.forEach((t, i) => {
      const ak = near(t, (r) => r.f.p === 'N' && r.f.cs === 'ABL' && /^(causa|gratia)\b/.test(r.lemma), 2.5);
      if (ak.length && W.slice(Math.max(0, i - 3), i).some((u) => near(u, (q) => NOMINAL.has(q.f.p) && q.f.cs === 'GEN', 1).length)) {
        ak.forEach((k) => { t.adj[k] -= 1.0; });
        // die Woerter direkt davor sind dann Genitiv, nicht Dativ (rei frumentariae causa, huius rei causa); noetig fuer Regel 5
        for (let j = i - 1; j >= 0 && W[j].seg === t.seg && !W[j].gov; j--) {
          const gk = near(W[j], (q) => NOMINAL.has(q.f.p) && q.f.p !== 'VPAR' && q.f.cs === 'GEN', 1);
          if (!gk.length) break;
          gk.forEach((k) => { W[j].adj[k] -= 0.6; });
        }
      }
    });
    // 3f) heri, nuper, pridie ... -> Perfekt statt gleich lautendem Praesens (legit, venit)
    if (W.some((t) => /^(heri|nuper|pridie|antea|olim)$/.test(LatEngine.norm(t.w)))) {
      W.forEach((t) => {
        const pf = near(t, (r) => r.f.p === 'V' && r.f.t === 'PERF' && r.f.m === 'IND', 1);
        if (pf.length && near(t, (r) => r.f.p === 'V' && r.f.t === 'PRES' && r.f.m === 'IND', 1).length) pf.forEach((k) => { t.adj[k] -= 0.6; });
      });
    }
    // 3g) Dativ des Zwecks (doppelter Dativ): subsidio mittere = zu Hilfe schicken, usui esse = von Nutzen sein,
    //     praesidio relinquere = zum Schutz zuruecklassen. Ein Nomen aus DATFIN (Wortliste in translate.js) im Singular steht bei esse
    //     oder einem Verb aus DATFINV (hoechstens 4 Woerter entfernt, gleicher Abschnitt) im Dativ, nicht im Ablativ. Das Dativ/Ablativ-Wort
    //     direkt daneben ist dann der Dativ der Person: ne Romanis usui esset = damit sie den Roemern nicht von Nutzen sei;
    //     copias subsidio Biturigibus mittunt = schicken den Biturigen Truppen zu Hilfe.
    //     Grund: In der o-Deklination sind Dativ und Ablativ gleich (subsidio, praesidio), bei diesen Verben meint Caesar fast immer den Zweck.
    //     Nicht bei einer Praeposition (pro subsidio), nicht im Abl. abs. (praesidio relicto) und nicht, wenn esse nur Hilfsverb eines
    //     Partizips ist (magno detrimento repulsi sunt); ein Partizip aus DATFINV zaehlt dann selbst (qui praesidio erant relicti).
    {
      const LT = window.LatTranslate || {};
      const DF = LT.DATFIN || {}, DFV = LT.DATFINV || /^$/;
      const lemN = (q) => LatEngine.norm(q.lemma.split(/[,\s]/)[0]);
      const isAa = (u) => u.aa !== undefined || W.some((x) => x.aa === u.i);
      // esse ist Hilfsverb, wenn bis 3 Woerter daneben ein Partizip Perfekt oder eine nd-Form (Nom./Akk.) steht;
      // dann zaehlt dieses Partizip (praesidio erant relicti)
      const auxOf = (u) => W.filter((x) => x !== u && x.seg === u.seg && !x.gov && Math.abs(x.i - u.i) <= 3 && near(x, (q) => q.f.p === 'VPAR' && (q.f.t === 'PERF' || (q.f.t === 'FUT' && q.f.vo === 'PASSIVE')) && /NOM|ACC/.test(q.f.cs), 1).length);
      const verbOk = (u, t) => {
        const q = prov(u);
        if (!q || (q.f.p !== 'V' && q.f.p !== 'VPAR')) return false;
        if (q.isSum) { const ax = auxOf(u); return !ax.length || ax.some((x) => DFV.test(lemN(prov(x)))); }
        if (!DFV.test(lemN(q))) return false;
        // Partizip eines Abl. abs. nur, wenn das Zweck-Nomen innerhalb der Wendung steht (duabus legionibus praesidio relictis),
        // nicht daneben (relictis impedimentis suae saluti consulant: saluti gehoert zu consulere)
        if (q.f.p === 'VPAR' && u.aa !== undefined) return u.aa !== t.i && t.i > Math.min(u.i, u.aa) && t.i < Math.max(u.i, u.aa);
        return true;
      };
      // nur die regelmaessige Dativ-Endung -o/-i (subsidio, saluti, usui); salute ist Ablativ, auch wenn die Engine einen alten Dativ kennt
      const dfinCand = (t) => /[io]$/.test(LatEngine.norm(t.w)) && near(t, (q) => q.f.p === 'N' && q.f.cs === 'DAT' && q.f.n === 'S' && DF[lemN(q)] !== undefined, 1.5);
      // Attribut direkt daneben folgt dem Fall des Nomens (magno impedimento, ea victoria)
      const pushAttr = (t, cs) => {
        const nf = t.R.filter((q) => q.f.p === 'N' && q.f.cs === cs).map((q) => q.f);
        [t.i - 1, t.i + 1].forEach((j) => {
          const u = W[j]; if (!u || u.seg !== t.seg || u.gov) return;
          near(u, (q) => ['ADJ', 'PRON', 'NUM'].includes(q.f.p) && q.f.cs === cs && nf.some((f) => agreeStrict(q.f, f)), 1.5).forEach((k) => { u.adj[k] -= 1.0; });
        });
      };
      W.forEach((t) => {
        if (t.gov || isAa(t)) return;
        const r0 = prov(t);
        if (!r0 || !/^(DAT|ABL)$/.test(r0.f.cs || '')) return;
        const dk = dfinCand(t);
        if (!dk || !dk.length) return;
        if (!W.some((u) => u !== t && u.seg === t.seg && Math.abs(u.i - t.i) <= 4 && verbOk(u, t))) return;
        const mn = Math.min(...t.adj);
        dk.forEach((k) => { t.adj[k] = Math.min(t.adj[k] - 1.0, mn - 0.2); });
        t.dfin = true;
        pushAttr(t, 'DAT');
        // Dativ der Person: Dat./Abl.-Wort bis 2 Woerter daneben (kein Abl. abs., kein weiteres Zweck-Nomen wie praesidio et ornamento)
        W.forEach((u) => {
          if (u === t || u.gov || u.seg !== t.seg || Math.abs(u.i - t.i) > 2 || isAa(u)) return;
          const q0 = prov(u);
          if (!q0 || !/^(DAT|ABL)$/.test(q0.f.cs || '') || !['N', 'PRON', 'ADJ', 'VPAR'].includes(q0.f.p) || (dfinCand(u) || []).length) return;
          near(u, (q) => ['N', 'PRON', 'ADJ', 'VPAR'].includes(q.f.p) && q.f.cs === 'DAT', 1.5).forEach((k) => { u.adj[k] -= 0.6; });
        });
      });
      // 3h) Verben mit Ablativ-Objekt (ABLOBJ in translate.js: careo, egeo, utor, fruor, fungor, potior ...): das Nomen
      //     bis 3 Woerter daneben ist Ablativ, auch wenn das Verb nur als Infinitiv oder Partizip dasteht.
      //     Romanos frumento carere = dass die Roemer das Getreide entbehren (nicht Dativ, auch wenn nuntiatur/nuntiatum est Dative bevorzugt);
      //     Galli ea victoria fruebantur = die Gallier genossen diesen Sieg (victoria ist hier nicht Subjekt, sondern Ablativ).
      const AO = LT.ABLOBJ || {};
      //     Vorher: Infinitiv eines solchen Verbs im AcI gegen ein kurzes Perfekt auf -ere (egere = egerunt von ago):
      //     Caesar cognovit hostes frumento egere = dass die Feinde Getreide brauchen. Bedingung: direkt davor ein Nomen, das Ablativ
      //     sein kann, und im Satz ein finites Verb des Sagens oder Erkennens (sonst gibt es keinen AcI).
      W.forEach((t) => {
        const ik = near(t, (q) => q.f.p === 'V' && q.f.m === 'INF' && AO[lemN(q)] !== undefined, 3.0);
        if (!ik.length || AO[lemN(prov(t))] !== undefined) return;
        const pv = W[t.i - 1];
        if (!pv || pv.seg !== t.seg || pv.gov || !near(pv, (q) => ['N', 'PRON'].includes(q.f.p) && q.f.cs === 'ABL', 1.5).length) return;
        if (!W.some((u) => u !== t && near(u, (q) => isFinite(q) && SAY.test(q.en || ''), 1).length)) return;
        const mn = Math.min(...t.adj); ik.forEach((k) => { t.adj[k] = mn - 0.3; });
      });
      W.forEach((t) => {
        if (t.gov || t.dfin || t.isSubj !== undefined) return;
        const r0 = prov(t);
        if (!r0 || !/^(DAT|ABL|NOM)$/.test(r0.f.cs || '') || !['N', 'PRON'].includes(r0.f.p)) return;
        const ak = near(t, (q) => ['N', 'PRON'].includes(q.f.p) && q.f.cs === 'ABL', 1.5);
        const v = ak.length && W.find((u) => u !== t && u.seg === t.seg && Math.abs(u.i - t.i) <= 3 && (() => { const q = prov(u); return q && (q.f.p === 'V' || q.f.p === 'VPAR') && AO[lemN(q)] !== undefined; })());
        if (!v) return;
        // nur das Nomen, das dem Verb am naechsten steht: Romanis frumento carere licet = den Roemern ist erlaubt, das Getreide zu entbehren
        if (W.some((x) => x !== t && x !== v && (x.i - t.i) * (x.i - v.i) < 0 && near(x, (q) => q.f.p === 'N' && q.f.cs === 'ABL', 1.5).length)) return;
        // Nominativ nur, wenn ein anderes Wort Subjekt dieses Verbs ist (Galli ... victoria fruebantur)
        if (r0.f.cs === 'NOM' && !W.some((u) => u !== t && u.isSubj === v.i)) return;
        // direkt neben dem Verb gewinnt der Ablativ immer (frumento egere, auch wenn ein Verb des Sagens den Dativ gestaerkt hat)
        const mn = Math.min(...t.adj);
        ak.forEach((k) => { t.adj[k] = Math.abs(v.i - t.i) === 1 ? Math.min(t.adj[k] - 0.8, mn - 0.1) : t.adj[k] - 0.8; });
        pushAttr(t, 'ABL');
      });
    }
    // 4) AcI nach Verben des Sagens und Wahrnehmens; NcI, wenn das Verb im Passiv steht und ein Nominativ passt
    //    Auch das unpersoenliche Passiv eines Verbs des Sagens (Partizip n. Sg. + esse) leitet einen AcI ein:
    //    Caesari nuntiatum est hostes castra movisse = Caesar wurde gemeldet, dass die Feinde das Lager abgebrochen haben (nicht visum est = es schien)
    const impSay = (t) => near(t, (r) => r.f.p === 'VPAR' && r.f.t === 'PERF' && r.f.cs === 'NOM' && r.f.n === 'S' && r.f.g === 'N' && !r.f.dep && SAY.test(r.en || '') && !/^uideo/.test(LatEngine.norm(r.lemma)), 1).length &&
      W.some((u) => u !== t && u.seg === t.seg && Math.abs(u.i - t.i) <= 3 && near(u, (q) => q.isSum && isFinite(q), 1).length);
    const infs = W.filter((t) => near(t, (r) => r.f.p === 'V' && r.f.m === 'INF', 1.5).length);
    // Der AcI braucht einen Infinitiv NEBEN dem Verb des Sagens: Ein Wort ist nur Kopf, wenn ein anderes Wort Infinitiv
    // sein kann. Oppidum defendi non potest: defendi ist auch "ich habe verteidigt" (defendo: "write for defense"),
    // hier aber selbst der Infinitiv Passiv. Sonst gaebe es einen AcI ohne zweites Verb, oppidum wuerde Akkusativ
    // ("er kann die Stadt nicht verteidigt werden") und die Modalregel in 2c waere ueberstimmt.
    const heads = W.filter((t) => (near(t, (r) => isFinite(r) && SAY.test(r.en), 1).length || impSay(t)) && infs.some((u) => u !== t));
    if (heads.length && infs.length) {
      infs.forEach((t) => near(t, (r) => r.f.p === 'V' && r.f.m === 'INF', 1.5).forEach((k) => { t.adj[k] -= 0.4; }));
      const iseg = new Set(infs.map((t) => t.seg + '|' + (t.cl || 0)));
      const inI = (t) => iseg.has(t.seg + '|' + (t.cl || 0));
      const hv = prov(heads[0]);
      const nomOf = (t) => near(t, (q) => (q.f.p === 'N' || q.f.p === 'PRON') && q.f.cs === 'NOM' && q.f.n === hv.f.n, 1.5);
      const nci = isFinite(hv) && hv.f.vo === 'PASSIVE' && !hv.f.dep && W.some((t) => t !== heads[0] && !t.gov && inI(t) && nomOf(t).length);
      const accOnly = (t) => near(t, (q) => (q.f.p === 'N' || q.f.p === 'PRON') && q.f.cs === 'ACC', 1.5).length && !near(t, (q) => q.f.cs === 'NOM', 1.5).length;
      W.forEach((t) => {
        if (t.gov || !inI(t)) return;
        if (nci) { nomOf(t).forEach((k) => { t.adj[k] -= 0.6; }); return; }
        // Subjekt vor dem Verb des Sagens bleibt Nominativ, wenn ein anderer Akkusativ das AcI-Subjekt sein kann
        if (t.i < heads[0].i && (t.isSubj !== undefined || t.i === 0) && W.some((u) => u !== t && inI(u) && (accOnly(u) || (u.i > heads[0].i && near(u, (q) => (q.f.p === 'N' || q.f.p === 'PRON') && q.f.cs === 'ACC', 1.5).length)))) return;
        near(t, (r) => (r.f.p === 'N' || r.f.p === 'PRON') && r.f.cs === 'ACC', 1.5).forEach((k) => { t.adj[k] -= 0.6; });
      });
    }
    // 4b) Objekt eines abhaengigen Infinitivs: Ein Nomen direkt vor einem Infinitiv Aktiv (nicht esse), das Nom. oder Akk. sein kann,
    //     ist dessen Akkusativ-Objekt, wenn davor schon ein eindeutiger Nominativ als Subjekt steht
    //     (Galli flumen transire conati sunt = die Gallier versuchten, den Fluss zu ueberschreiten). Noetig vor allem bei esse-Formen
    //     (conati sunt, ausi sunt), bei denen 2c sonst den Nominativ als Praedikatsnomen bevorzugt.
    W.forEach((t, i) => {
      if (i === 0 || !near(t, (r) => r.f.p === 'V' && r.f.m === 'INF' && !r.isSum && (r.f.vo !== 'PASSIVE' || r.f.dep), 1).length) return;
      const u = W[i - 1];
      if (u.gov || u.seg !== t.seg || u.cl !== t.cl) return;
      const ak = near(u, (q) => q.f.p === 'N' && q.f.cs === 'ACC', 1.5);
      if (!ak.length || !near(u, (q) => q.f.p === 'N' && q.f.cs === 'NOM', 1.5).length) return;
      const nomOnly = (w) => near(w, (q) => (q.f.p === 'N' || q.f.p === 'PRON') && q.f.cs === 'NOM', 1.5).length && !near(w, (q) => q.f.cs === 'ACC', 1.5).length;
      if (W.some((w) => w.i < u.i && w.seg === u.seg && w.cl === u.cl && !w.gov && nomOnly(w))) ak.forEach((k) => { u.adj[k] -= 0.4; });
    });
    // 5) Kongruenz nach der Fallentscheidung: Ein Adjektiv, Zahlwort oder attributives Pronomen direkt neben einem Nomen
    //    stimmt mit ihm in Fall, Zahl und Geschlecht ueberein.
    //    a) Das Attribut folgt dem Nomen: hat es eine Lesart, die zur gewaehlten Lesart des Nomens passt, bekommt es diese.
    //       castra nostra oppugnare = unser Lager (Akk. wie castra, nicht Nom.), reliquis civitatibus imperavit = den
    //       uebrigen Staemmen (Dat. wie civitatibus, nicht Abl.). Eine Nomen-Lesart des Attributs verliert gegen eine
    //       passende Adjektiv-/Zahlwort-Lesart im selben Fall (decima = Zehnt -> decimus); Eigennamen bleiben Nomen.
    //    b) Das Nomen folgt dem Attribut nur, wenn das Attribut ein Pronomen oder pronominales Adjektiv mit eindeutigem
    //       Fall ist (huic rei = dieser Sache: Dat.; totius Galliae = ganz Galliens: Gen.; eodem iugo: Abl.) und das
    //       Nomen nicht durch Praeposition oder Abl. abs. festliegt. Possessiva und reliquus/omnis (suos = die Seinen,
    //       reliquas = die uebrigen) stehen oft allein und ziehen das Nomen nicht um.
    //    Grund: Regel 1b wirkt vor der Fallentscheidung; erst nach 2c (Subjekt/Objekt), 2d (Dativ) und 4 (AcI) steht der Fall
    //    des Nomens fest. Passt die gewaehlte Form schon zu einem Nomen in der Naehe (Praedikatsnomen, Apposition,
    //    scrobes tres in altitudinem pedes), bleibt sie. eius/eorum (Gen. von is) sind Possessiv, kein Attribut.
    {
      const attrR = (r) => ['ADJ', 'NUM'].includes(r.f.p) || (r.f.p === 'PRON' && r.f.cs !== 'GEN' && (/ADJECT|DEMONS|INDEF|^X$/.test(r.kind || '') || /^(is|hic|ille|iste|idem|ipse)\b/.test(r.lemma))) ||
        (r.f.p === 'PRON' && r.f.cs === 'GEN' && /^(hic|ille|iste|idem|ipse)\b/.test(r.lemma));
      const pull = (r) => (r.f.p === 'PRON' && /^(is|hic|ille|iste|idem|ipse)\b/.test(r.lemma)) || /^(totus|solus|unus|nullus|ullus|alius|uter|neuter)\b/.test(r.lemma);
      const fits = (r, n) => r.f.cs === n.f.cs && agreeStrict(r.f, n.f);
      const isN = (u) => { const n = prov(u); return n && n.f.p === 'N' && n.f.cs && n.f.cs !== 'X'; };
      W.forEach((t, i) => {
        const a = prov(t);
        if (!a || !a.f.cs || t.aa !== undefined) return;
        const asN = a.f.p === 'N';
        if (!attrR(a) && !(asN && !/^[A-Z]/.test(t.w))) return;
        const nbs = [i + 1, i - 1].map((j) => W[j]).filter((u) => u && u.seg === t.seg && isN(u) && (u.gov ? !!t.gov && t.gov.i === u.gov.i : !t.gov));
        if (!nbs.length) return;
        if (attrR(a) && W.some((u) => u !== t && u.seg === t.seg && Math.abs(u.i - i) <= 3 && isN(u) && fits(a, prov(u)))) return;
        // a) Attribut folgt dem Nomen
        const ks = near(t, (r) => attrR(r) && (!asN || r.f.cs === a.f.cs) && nbs.some((u) => fits(r, prov(u))), 1.5);
        if (ks.length) {
          const kb = ks.reduce((b, k) => (t.adj[k] < t.adj[b] ? k : b), ks[0]);
          t.adj[kb] = Math.min(...t.adj) - 0.1;
          return;
        }
        // c) Adjektiv direkt vor seinem Nomen, keine der beiden gewaehlten Lesarten passt zur anderen: das beste Paar aus
        //    Lesarten, die in Fall, Zahl und Geschlecht uebereinstimmen (je hoechstens 1,5 schlechter als die beste), gewinnt.
        //    magna vi = mit großer Kraft (Abl./Abl.; vorher magna Nom. und vi Dat.: "die Großen ... der Kraft"),
        //    summa vi ab utrisque contenditur. Nicht bei Pronomen (dafuer b) und nicht, wenn das Nomen im Abl. abs. steht.
        const u1 = W[i + 1];
        //    Nicht, wenn das Nomen Genitiv ist: principes civitatis = die führenden Männer des Stammes (Genitiv-Attribut).
        if (!asN && a.f.p === 'ADJ' && u1 && nbs.includes(u1) && prov(u1).f.cs !== 'GEN' && !W.some((x) => x.aa === u1.i)) {
          const ka = near(t, (r) => r.f.p === 'ADJ', 1.5), kn = near(u1, (q) => q.f.p === 'N', 1.5);
          let bp = null;
          ka.forEach((k) => kn.forEach((m) => { if (fits(t.R[k], u1.R[m]) && (!bp || t.adj[k] + u1.adj[m] < bp[2])) bp = [k, m, t.adj[k] + u1.adj[m]]; }));
          if (bp) { t.adj[bp[0]] = Math.min(...t.adj) - 0.1; u1.adj[bp[1]] = Math.min(...u1.adj) - 0.1; return; }
        }
        // b) Nomen folgt einem Pronomen mit eindeutigem Fall
        if (asN || !pull(a) || new Set(near(t, attrR, 1.5).map((k) => t.R[k].f.cs)).size !== 1) return;
        for (const u of nbs) {
          if (u.gov || W.some((x) => x.aa === u.i)) continue;
          const n = prov(u);
          const kn = near(u, (q) => q.f.p === 'N' && q.lemma === n.lemma && fits(a, q), 1.5);
          if (kn.length) { u.adj[kn[0]] = Math.min(...u.adj) - 0.1; return; }
        }
      });
    }

    // Auswahl
    W.forEach((t) => {
      if (!t.R.length) { t.ch = null; return; }
      let best = 0;
      t.adj.forEach((v, k) => { if (v < t.adj[best]) best = k; });
      t.ch = t.over !== null ? t.over : best;
    });
    const C = (t) => (t.ch === null ? null : t.R[t.ch]);

    // ---------- Hinweise ----------
    const add = (title, text) => { if (!notes.some((n) => n.title === title && n.text === text)) notes.push({ title, text }); };
    const preds = W.filter((t) => isFinite(C(t)));
    if (W.length >= 3 && !preds.length && !W.some((t) => C(t) && C(t).f.m === 'INF')) {
      add('Kein Prädikat gefunden', 'Vielleicht fehlt „est“ oder „sunt“ (wird im Lateinischen oft weggelassen) – oder ein Wort wurde falsch bestimmt.');
    }
    // zusammengesetzte Formen mit esse
    const sumT = W.filter((t) => C(t) && C(t).isSum);
    // zu jeder esse-Form nur das naechste passende Partizip im selben Abschnitt (prohibitus ... expulsus est)
    const partOf = new Map();
    sumT.forEach((st) => {
      const cands = W.filter((t) => t.seg === st.seg && C(t) && C(t).f.p === 'VPAR' && /NOM|ACC/.test(C(t).f.cs) && (C(t).f.t === 'PERF' || (C(t).f.t === 'FUT' && C(t).f.vo === 'PASSIVE')))
        .sort((a, b) => Math.abs(a.i - st.i) - Math.abs(b.i - st.i));
      if (cands.length && !partOf.has(cands[0])) partOf.set(cands[0], st);
    });
    W.forEach((t) => {
      const r = C(t), st = partOf.get(t);
      if (!r || !st) return;
      const sr = C(st);
      if (r.f.t === 'PERF') {
        const tense = sr.f.m === 'INF' ? 'Infinitiv Perfekt Passiv („… worden zu sein“)' :
          sr.f.m === 'SUB' ? (sr.f.t === 'IMPF' ? 'Plusquamperfekt Passiv, Konjunktiv („… wäre … worden“)' : 'Perfekt Passiv, Konjunktiv („… sei … worden“)') :
            sr.f.t === 'PRES' ? 'Perfekt Passiv („… wurde …“ oder „… ist … worden“)' : sr.f.t === 'IMPF' ? 'Plusquamperfekt Passiv („… war … worden“)' :
              sr.f.t === 'FUT' ? 'Futur II Passiv („… wird … worden sein“)' : 'zusammengesetzte Passivform';
        add('Passivform', `„${t.w} ${st.w}“ gehört zusammen: ${r.f.dep ? 'Deponens – aktiv übersetzen („hat … “)' : tense}.`);
      } else add('nd-Form + esse', `„${t.w} ${st.w}“: Gerundivum + esse = „muss … werden“. Ein Dativ nennt, wer es tun muss.`);
      t.used = true;
    });
    // Ablativus absolutus
    W.forEach((t) => {
      const r = C(t);
      if (!r || r.f.p !== 'VPAR' || r.f.cs !== 'ABL' || t.aa === undefined || t.gov) return;
      const n = W[t.aa];
      if (!C(n) || C(n).f.cs !== 'ABL') return;
      const how = r.f.t === 'PERF' ? (r.f.dep ? 'vorzeitig, aktiv: „nachdem … hatte“' : 'vorzeitig, passiv: „nachdem … worden war“') :
        r.f.t === 'PRES' ? 'gleichzeitig: „während …“' : 'nachzeitig';
      add('Ablativus absolutus', `„${n.i < t.i ? n.w + ' ' + t.w : t.w + ' ' + n.w}“ – ${how}. Auch „weil“ oder „obwohl“ möglich; oder mit „nach/bei + Substantiv“.`);
      t.used = true;
    });
    // AcI
    const headT = W.find((t) => isFinite(C(t)) && SAY.test(C(t).en));
    const infT = W.filter((t) => C(t) && C(t).f.p === 'V' && C(t).f.m === 'INF');
    const infSeg = new Set(infT.map((t) => t.seg + '|' + (t.cl || 0)));
    const accT = W.filter((t) => !t.gov && infSeg.has(t.seg + '|' + (t.cl || 0)) && C(t) && (C(t).f.p === 'N' || C(t).f.p === 'PRON') && C(t).f.cs === 'ACC');
    const hr = headT && C(headT);
    if (hr && infT.length && hr.f.vo === 'PASSIVE' && !hr.f.dep && W.some((t) => t !== headT && C(t) && (C(t).f.p === 'N' || C(t).f.p === 'PRON') && C(t).f.cs === 'NOM' && C(t).f.n === hr.f.n)) {
      add('NcI (Nominativ mit Infinitiv)', `„${headT.w}“ im Passiv + Infinitiv: „man sagt / es heißt, dass …“ oder „… soll …“; bei „videri“: „scheint … zu …“.`);
    } else if (headT && infT.length && accT.length) {
      const subj = accT[0], obj = accT.slice(1, 3);
      add('AcI (Akkusativ mit Infinitiv)', `Nach „${headT.w}“: mit „dass“ übersetzen. „${subj.w}“ wird wohl Subjekt${obj.length ? ', ' + obj.map((t) => '„' + t.w + '“').join(', ') + ' eher Objekt' : ''}; der Infinitiv (${infT.map((t) => '„' + t.w + '“').join(', ')}) wird Prädikat. Sinn prüfen – die Reihenfolge ist nur eine Faustregel.`);
    } else if (infT.length && accT.length && W.some((t) => isFinite(C(t)))) {
      add('Infinitiv + Akkusativ', 'Prüfe, ob ein AcI vorliegt („dass“-Satz), z. B. nach Verben des Sagens, Denkens, Wahrnehmens oder nach „constat“, „necesse est“.');
    }
    // Partizipien als Attribut (PC)
    W.forEach((t) => {
      const r = C(t);
      if (!r || r.f.p !== 'VPAR' || t.used || r.f.cs === 'ABL' && t.aa !== undefined) return;
      if (r.f.t === 'FUT' && r.f.vo === 'PASSIVE') return;
      // naechstes passendes Bezugswort, vorangehende bevorzugt
      const ref = W.filter((u) => u !== t && !u.used && C(u) && ['N', 'PRON', 'ADJ'].includes(C(u).f.p) && C(u).f.cs === r.f.cs && agreeStrict(C(u).f, r.f))
        .sort((a, b) => (Math.abs(a.i - t.i) + (a.i > t.i ? 2 : 0)) - (Math.abs(b.i - t.i) + (b.i > t.i ? 2 : 0)))[0];
      if (!ref) return;
      const how = r.f.t === 'PERF' ? (r.f.dep ? 'vorzeitig, aktiv („der … hatte“ / „nachdem“)' : 'vorzeitig, passiv („der … worden war“ / „nachdem“)') :
        r.f.t === 'PRES' ? 'gleichzeitig, aktiv („der … / während“)' : 'nachzeitig („der … wird / um zu“)';
      add('Partizip (PC)', `„${t.w}“ gehört wohl zu „${ref.w}“: ${how}. Oft am besten mit Relativsatz übersetzen.`);
    });
    // Gliedsaetze
    W.forEach((t, i) => {
      const w = LatEngine.norm(t.w);
      if (!SUBJ[w]) return;
      const r = C(t);
      if (r && r.f.p === 'PREP') return;
      if (w === 'ne' && r && r.f.p === 'ADV') { add('ne … quidem', '„ne … quidem“ = „nicht einmal“; das betonte Wort steht dazwischen. Hier beginnt kein ne-Satz.'); return; }
      if (w === 'quod' && r && r.f.p === 'PRON') { add('quod', '„quod“ ist hier wohl Relativpronomen („das, welches“). Als Konjunktion hieße es „weil“ oder „dass“.'); return; }
      const v = W.slice(i + 1).find((u) => isFinite(C(u)));
      if (!v) return;
      const sub = C(v).f.m === 'SUB';
      const T = { ut: sub ? 'ut + Konjunktiv → „damit / dass / sodass“ (Final-, Konsekutiv- oder Begehrsatz)' : 'ut + Indikativ → „wie“ oder „sobald“',
        uti: sub ? 'uti + Konjunktiv → „damit / dass“' : 'uti + Indikativ → „wie“',
        ne: sub ? 'ne + Konjunktiv → „damit nicht / dass nicht“ (nach Verben des Fürchtens: „dass“)' : '',
        cum: sub ? 'cum + Konjunktiv → „als / nachdem“, „da / weil“ oder „obwohl“ (je nach Zusammenhang)' : 'cum + Indikativ → „als / wenn / immer wenn“',
        si: sub ? 'si + Konjunktiv → Bedingung als Möglichkeit oder Irreales: Impf. „wenn … würde/wäre“, Plusqpf. „wenn … hätte/wäre gewesen“' : 'si → „wenn, falls“',
        nisi: sub ? 'nisi + Konjunktiv → „wenn nicht“ (irreal oder möglich)' : 'nisi → „wenn nicht“',
        quod: sub ? 'quod + Konjunktiv → „weil (angeblich)“ – fremde Meinung' : 'quod → „weil“ oder „dass“',
        quia: 'quia → „weil“', quoniam: 'quoniam → „da ja, weil“', quamquam: 'quamquam → „obwohl“', quamvis: 'quamvis → „wie sehr auch, obwohl“',
        postquam: 'postquam → „nachdem“ (Perfekt oft mit Plusquamperfekt übersetzen)', ubi: sub ? 'ubi + Konjunktiv → indirekte Frage „wo“' : 'ubi → „wo“ oder „sobald“ (Perfekt oft als Plusquamperfekt)',
        dum: sub ? 'dum + Konjunktiv → „bis“ oder „wenn nur“' : 'dum + Präsens → „während“ (deutsch oft Vergangenheit)',
        antequam: 'antequam → „bevor“', priusquam: 'priusquam → „bevor“', donec: 'donec → „solange / bis“',
        quin: 'quin + Konjunktiv → „dass“ / „ohne dass“ (nach verneintem Zweifel u. Ä.)', quominus: 'quominus → „dass“ (nach Verben des Hinderns)',
        etsi: 'etsi → „auch wenn, obwohl“', etiamsi: 'etiamsi → „auch wenn“', tametsi: 'tametsi → „obwohl“',
        num: sub ? 'num + Konjunktiv → indirekte Frage „ob“' : 'num → Frage, Antwort „nein“ erwartet', an: 'an → „oder“ (in Fragen)',
        utrum: 'utrum … an → „ob … oder“', cur: sub ? 'cur + Konjunktiv → indirekte Frage „warum“' : '', quomodo: sub ? 'quomodo + Konjunktiv → indirekte Frage „wie“' : '',
        quando: sub ? 'quando + Konjunktiv → indirekte Frage „wann“' : '', unde: sub ? 'unde + Konjunktiv → indirekte Frage „woher“' : '', quo: sub ? 'quo + Konjunktiv → „damit dadurch“ oder indirekte Frage „wohin“' : '' };
      // cum + Konjunktiv: das Signal nennen, nach dem die Rohübersetzung „da“ / „obwohl“ gewählt hat (cumSense in translate.js)
      const cs = w === 'cum' && sub && window.LatTranslate && LatTranslate.cumSense ? LatTranslate.cumSense(W, i) : null;
      const csWhy = cs && cs.why ? ` Hier wohl „${cs.de}“: ${cs.why}${cs.sure ? '' : ' (unsicher)'}.` : '';
      if (T[w]) add('Gliedsatz', T[w] + (sub && ['cur', 'quomodo', 'quando', 'unde', 'num', 'ubi'].includes(w) ? '. Den Konjunktiv wie Indikativ übersetzen.' : '.') + csWhy);
    });
    // indirekte Frage mit Fragepronomen
    W.forEach((t, i) => {
      const r = C(t);
      if (!r || r.pos !== 'PRON' || !/INTERR/.test(r.kind)) return;
      const v = W.slice(i + 1).find((u) => isFinite(C(u)));
      if (v && C(v).f.m === 'SUB' && i > 0) add('Indirekte Frage', `„${t.w} … ${v.w}“: Fragepronomen + Konjunktiv → indirekte Frage. Konjunktiv wie Indikativ übersetzen.`);
    });
    // Deponens
    W.forEach((t) => { const r = C(t); if (r && r.f.dep && r.f.p === 'V') add('Deponens', `„${t.w}“ hat passive Form, aber aktive Bedeutung.`); });
    // Supinum (Regeln 1a und 1d)
    W.forEach((t) => {
      const r = C(t);
      if (!r || r.f.p !== 'SUPINE') return;
      const o = W.find((u) => u.sup === t.i);
      if (r.f.cs === 'ACC') add('Supinum I', `„${o ? o.w + ' ' : ''}${t.w}“ steht bei einem Verb der Bewegung und nennt den Zweck: „um … zu …“ (legati venerunt auxilium rogatum = die Gesandten kamen, um Hilfe zu erbitten).`);
      else add('Supinum II', `„${t.supA !== undefined ? W[t.supA].w + ' … ' : ''}${t.w}“: Supinum II nach einem Adjektiv wie facile, difficile, mirabile → „zu …“ (facile dictu = leicht zu sagen).`);
    });
    // Doppelter Dativ (Regel 3g): Dativ des Zwecks + Dativ der Person
    const LTn = window.LatTranslate || {};
    const dfT = W.filter((t) => t.dfin && C(t) && C(t).f.cs === 'DAT');
    dfT.forEach((t) => {
      const ph = (LTn.DATFIN || {})[LatEngine.norm(C(t).lemma.split(/[,\s]/)[0])];
      const pers = W.find((u) => u !== t && !u.dfin && Math.abs(u.i - t.i) <= 2 && u.seg === t.seg && C(u) && C(u).f.cs === 'DAT' && ['N', 'PRON', 'ADJ', 'VPAR'].includes(C(u).f.p));
      add('Doppelter Dativ', `„${t.w}“ ist Dativ des Zwecks${ph ? ': „' + ph + '“' : ''}${pers ? `; „${pers.w}“ ist der Dativ der Person („wem?“)` : ''}. Beispiel: auxilio mittere = zu Hilfe schicken, usui esse = von Nutzen sein.`);
    });
    // Ablativ als Objekt (careo, egeo, utor, fruor, fungor, potior)
    const AOn = LTn.ABLOBJ || {};
    W.forEach((t) => {
      const r = C(t);
      if (!r || !r.lemma || (r.f.p !== 'V' && r.f.p !== 'VPAR')) return;
      const l = LatEngine.norm(r.lemma.split(/[,\s]/)[0]);
      if (AOn[l] === undefined) return;
      const o = W.find((u) => u !== t && !u.gov && Math.abs(u.i - t.i) <= 3 && u.seg === t.seg && C(u) && ['N', 'PRON'].includes(C(u).f.p) && C(u).f.cs === 'ABL');
      if (o) { o.used = true; add('Ablativ als Objekt', `„${t.w}“ steht mit Ablativ: „${o.w}“ ist das Objekt. Deutsch ${AOn[l] === 1 ? 'mit Genitiv („sich der Stadt bemächtigen“)' : 'mit Akkusativ („das Getreide entbehren“, „die Waffen benutzen“)'}.`); }
    });
    // Genitiv von is neben einem Nomen, mit dem er nicht uebereinstimmt: Possessivpronomen (eius adventu = bei seiner Ankunft)
    const isGen = W.find((t, i) => { const r = C(t); return r && r.f.p === 'PRON' && r.f.cs === 'GEN' && /^is\b/.test(r.lemma) && [W[i - 1], W[i + 1]].some((u) => u && C(u) && C(u).f.p === 'N' && !(C(u).f.cs === 'GEN' && agree(C(u).f, r.f))); });
    // Dativ des Besitzers (nicht neben einem Dativ des Zwecks und nicht, wenn esse nur Hilfsverb ist: Gallis nuntiatum est = den Galliern wurde gemeldet)
    const auxS = new Set(partOf.values());
    if (!dfT.length && sumT.some((t) => isFinite(C(t)) && !auxS.has(t))) {
      const dat = W.find((t) => C(t) && (C(t).f.p === 'N' || C(t).f.p === 'PRON') && C(t).f.cs === 'DAT');
      const PD = { mihi: 'ich habe', tibi: 'du hast', nobis: 'wir haben', uobis: 'ihr habt', sibi: 'er/sie hat (selbst)', ei: 'er/sie hat', eis: 'sie haben', iis: 'sie haben' };
      if (dat) {
        const pd = PD[LatEngine.norm(dat.w)];
        add('esse + Dativ', `Vielleicht Dativ des Besitzers: „${dat.w} est …“ → ${pd ? '„' + pd + ' …“' : '„' + dat.w + '“ (Dativ) hat …'}. Beispiel: mihi est liber = ich habe ein Buch.`);
      }
    }
    // Ablativ ohne Praeposition
    const ablFree = W.find((t) => !t.gov && !t.used && t.aa === undefined && C(t) && (C(t).f.p === 'N') && C(t).f.cs === 'ABL' &&
      !W.some((u) => u.aa === t.i));
    if (ablFree) add('Ablativ ohne Präposition', `„${ablFree.w}“: meist „mit / durch / wegen / an / in“ (Mittel, Grund, Art und Weise, Zeit, Ort).`);
    // ad + nd-Form
    W.forEach((t, i) => {
      if (LatEngine.norm(t.w) !== 'ad') return;
      const n = W.slice(i + 1, i + 4).find((u) => C(u) && C(u).f.p === 'VPAR' && C(u).f.t === 'FUT' && C(u).f.vo === 'PASSIVE');
      if (n) add('ad + nd-Form', `„ad … ${n.w}“ → „um zu …“ oder „zum …“.`);
    });
    // causa/gratia mit Genitiv: "wegen" bzw. mit nd-Form "um ... zu"
    W.forEach((t, i) => {
      const r = C(t);
      if (!r || r.f.p !== 'N' || r.f.cs !== 'ABL' || !/^(causa|gratia)\b/.test(r.lemma)) return;
      const gen = W.slice(Math.max(0, i - 3), i).filter((u) => C(u) && C(u).f.cs === 'GEN');
      if (!gen.length) return;
      const nd = gen.find((u) => C(u).f.p === 'VPAR' && C(u).f.t === 'FUT' && C(u).f.vo === 'PASSIVE');
      add(nd ? 'nd-Form + causa' : 'Genitiv + causa', nd ? `„… ${nd.w} ${t.w}“ → „um … zu …“ (Zweck).` : `„… ${t.w}“ steht nach dem Genitiv → „wegen …“ oder „um … willen“.`);
    });
    // Unbekannte Woerter
    const unk = W.filter((t) => !t.R.length);
    if (unk.length) add('Nicht erkannt', unk.map((t) => '„' + t.w + '“').join(', ') + ' – vielleicht ein Eigenname, ein Tippfehler oder eine seltene Form.');
    s.notes = notes;
  }

  // ---------- Darstellung ----------
  function moreCount(t) {
    if (!t.R.length) return 0;
    const seen = new Set();
    t.R.forEach((r) => { if (r.sc <= t.best + 3) seen.add(r.lemma + '|' + r.text); });
    return seen.size - 1;
  }
  function draftOf(s) {
    if (!window.LatTranslate) return '';
    try { return LatTranslate.translate(s); } catch (e) { return ''; }
  }
  // Knappe Entscheidungen, die die Uebersetzung aendern (Wortart, Zeit, Fall, Bedeutung): offen zeigen statt verstecken
  function unsure(s) {
    const out = [];
    const W = s.toks.filter((t) => t.w);
    const giveV = W.some((u) => u.ch !== null && u.ch !== undefined && u.R[u.ch] && /^V/.test(u.R[u.ch].f.p) && GIVE.test(u.R[u.ch].en || ''));
    W.forEach((t) => {
      if (t.ch === null || t.ch === undefined || t.over !== null || !t.adj || t.R.length < 2) return;
      if (t.gov || t.aa !== undefined || W.some((u) => u.aa === t.i)) return;   // Fall durch Präposition / Abl. abs. geklärt
      const r0 = t.R[t.ch];
      if (r0.f.p === 'PREP' || (r0.f.p === 'PRON' && /REL|INTERR/.test(r0.kind))) return;
      // Attribut neben einem Nomen im selben Fall: entscheidet das Nomen, nicht das Attribut
      if (/ADJ|NUM/.test(r0.f.p) && W.some((u) => u !== t && Math.abs(u.i - t.i) <= 2 && u.ch !== null && u.ch !== undefined && u.R[u.ch].f.p === 'N' && u.R[u.ch].f.cs === r0.f.cs && agreeStrict(u.R[u.ch].f, r0.f))) return;
      const r = t.R[t.ch], a0 = t.adj[t.ch];
      let alt = null;
      t.R.forEach((q, k) => {
        // nur der Fall verschieden (Abl./Dat. Pl. sind gleich): strengere Grenze, sonst meldet fast jeder Satz etwas
        const lim = q.f.p === r.f.p && q.f.cs !== r.f.cs ? UNSURE_CASE : UNSURE;
        if (k === t.ch || t.adj[k] - a0 > lim) return;
        // Abl. oder Dat.? nur, wenn ein Verb im Satz überhaupt einen Dativ nahelegt (geben, sagen, befehlen ...)
        if (/ABL|DAT/.test(q.f.cs) && /ABL|DAT/.test(r.f.cs) && q.f.cs !== r.f.cs && !giveV) return;
        const why = diffWhy(r, q);
        if (why && (!alt || t.adj[k] < alt.sc)) alt = { sc: t.adj[k], why };
      });
      if (alt) out.push({ w: t.w, q: alt.why, gap: alt.sc - a0 });
    });
    // cum + Konjunktiv ohne sicheres Signal (Konj. Imperfekt ohne Signal, oder nur eine Verneinung als Signal):
    // Sinnrichtung offen zeigen. Nicht bei Plusquamperfekt (fast immer „als“) und nicht bei klaren Signalen wie tamen.
    if (window.LatTranslate && LatTranslate.cumSense) W.forEach((t, i) => {
      const cs = LatTranslate.cumSense(W, i);
      if (cs && !cs.sure) out.push({ w: t.w, q: cs.de === 'als' ? '„als“, „da“ oder „obwohl“?' : '„da“, „als“ oder „obwohl“?', gap: cs.de === 'als' ? CUM_GAP : CUM_GAP - 0.05 });
    });
    // nur die knappsten Faelle
    return out.sort((a, b) => a.gap - b.gap).slice(0, 2).map((x) => ({ w: x.w, q: x.q }));
  }
  const UNSURE = 0.3, UNSURE_CASE = 0.1;
  // Rang des cum-Hinweises unter den Hinweisen (kleiner = weiter vorn): mittel, knappe Lesarten kommen zuerst
  const CUM_GAP = 0.2;
  function diffWhy(a, b) {
    const CS = { NOM: 'Nom.', GEN: 'Gen.', DAT: 'Dat.', ACC: 'Akk.', ABL: 'Abl.' };
    const T = { PRES: 'Präsens', IMPF: 'Imperfekt', PERF: 'Perfekt', PLUP: 'Plusquamperfekt', FUT: 'Futur', FUTP: 'Futur II' };
    const P = { ...POSDE, VPAR: 'Partizip' };
    if (a.f.p !== b.f.p) {   // nur Wortarten, die den Satzbau aendern (Partizip oder Adverb?), nicht Zahlwort/Adjektiv
      const S = /^(V|VPAR|ADV|CONJ|PREP)$/;
      return (S.test(a.f.p) || S.test(b.f.p)) && P[a.f.p] && P[b.f.p] ? P[a.f.p] + ' oder ' + P[b.f.p] + '?' : null;
    }
    if (a.f.p === 'V' && a.f.t !== b.f.t && T[a.f.t] && T[b.f.t] && a.f.m === b.f.m) return T[a.f.t] + ' oder ' + T[b.f.t] + '?';
    const sa = shortDe(a).t, sb = shortDe(b).t;
    if (a.lemma !== b.lemma && a.de && b.de && sa !== sb) return '„' + sa + '“ oder „' + sb + '“?';
    if (a.f.cs && b.f.cs && a.f.cs !== b.f.cs && CS[a.f.cs] && CS[b.f.cs] && !(a.f.g === 'N' && /NOM|ACC/.test(a.f.cs) && /NOM|ACC/.test(b.f.cs))) return CS[a.f.cs] + ' oder ' + CS[b.f.cs] + '?';
    return null;
  }
  function unsureHtml(s) {
    const u = unsure(s);
    return u.length ? `<span class="unsure">Bitte prüfen: ${u.map((x) => `<b>${esc(x.w)}</b> ${esc(x.q)}`).join(' · ')}</span>` : '';
  }
  function renderSentence(s, si) {
    let html = '';
    const r = s.b7 ? B7[s.b7.i] : null;
    if (s.b7 && s.b7.dup && s.b7.inWhole) {
      html = `<p class="draft ref dup"><span>Caesar BG 7, ${r[0]},${r[1]}: Fortsetzung desselben Satzes, Übersetzung steht oben</span></p>`;
    } else if (s.b7 && s.b7.whole && !s.b7.dup) {
      html = `<p class="draft ref"><span>Übersetzung · Caesar, Buch 7, Kap. ${r[0]},${r[1]}</span>${esc(r[3])}</p>`;
    } else {
      const dr = draftOf(s);
      if (dr) html = `<p class="draft"><span>Rohübersetzung (automatisch, nur Entwurf)</span>${esc(dr)}${unsureHtml(s)}</p>`;
      if (s.b7 && !s.b7.dup) html += `<p class="draft ref dup"><span>Ähnelt Caesar BG 7, ${r[0]},${r[1]}. Der Buchsatz ist länger; seine Übersetzung passt nicht genau zu deiner Eingabe:</span>${esc(r[3])}</p>`;
    }
    html += '<div class="inter">';
    s.toks.forEach((t, wi) => {
      if (!t.w) { html += `<span class="punct">${esc(t.p)}</span>`; return; }
      const r = t.ch === null ? null : t.R[t.ch];
      const cls = ['tok'];
      if (!r) cls.push('unk');
      else if (isFinite(r)) cls.push('pred');
      if (sheetFor && sheetFor.s === si && sheetFor.w === wi) cls.push('sel');
      const de = r ? shortDe(r) : { t: 'unbekannt', en: true };
      const mc = moreCount(t);
      html += `<button class="${cls.join(' ')}" data-s="${si}" data-w="${wi}" aria-label="${esc(t.w)}: Details">` +
        `<span class="la">${esc(t.w)}</span><span class="de${de.en ? ' en' : ''}">${esc(de.t)}</span>` +
        `<span class="gr">${esc(r ? shortGr(r) : '–')}${r && r.tack ? ' + -' + esc(r.tack) : ''}</span>` +
        (mc > 0 ? `<span class="more">+${mc}</span>` : '') + '</button>';
    });
    html += '</div>';
    if (s.notes.length) html += '<ul class="hints">' + s.notes.map((n) => `<li><b>${esc(n.title)}:</b> ${esc(n.text)}</li>`).join('') + '</ul>';
    return html;
  }
  function render() {
    const out = $('#out');
    if (!sents.length) { out.innerHTML = '<p class="empty">Gib oben einen lateinischen Satz ein.</p>'; return; }
    out.innerHTML = sents.map((s, si) => `<article class="sent" data-si="${si}">${renderSentence(s, si)}</article>`).join('') +
      '<div class="legend"><span><i></i>Prädikat</span><span>grau kursiv = nur englische Bedeutung</span><span>+N = weitere Möglichkeiten</span></div>';
  }
  function run() {
    if (!eng) return;
    const text = $('#in').value;
    store.set('latein-text', text);
    closeSheet();
    sents = text.trim() ? analyzeText(text) : [];
    markB7(sents);
    render();
  }

  // ---------- Detailblatt ----------
  function groups(R) {
    const map = new Map();
    R.forEach((r, k) => {
      const key = r.lemma + '|' + r.pos;
      if (!map.has(key)) map.set(key, { lemma: r.lemma, pos: r.pos, de: r.de, en: [], forms: [], best: r.sc });
      const g = map.get(key);
      if (!g.de && r.de) g.de = r.de;
      if (r.en && !g.en.includes(r.en)) g.en.push(r.en);
      const label = r.text + (r.tack ? ' + -' + r.tack : '') + (r.sync ? ' (Kurzform)' : '');
      if (!g.forms.some((f) => f.label === label)) g.forms.push({ k, label });
    });
    return [...map.values()];
  }
  function openSheet(si, wi) {
    const t = sents[si].toks[wi];
    sheetFor = { s: si, w: wi };
    const sh = $('#sheet');
    let html = `<div class="sheet-h"><h2 id="sheet-title" class="serif">${esc(t.w)}</h2><button class="b" id="close">Schließen</button></div>`;
    if (!t.R.length) html += '<p>Dieses Wort wurde nicht erkannt. Prüfe die Schreibweise. Eigennamen und sehr seltene Formen fehlen manchmal.</p>';
    else {
      html += '<p class="note">Wähle die Form, die im Satz passt. Die Hinweise passen sich an.</p>';
      groups(t.R).forEach((g) => {
        html += `<div class="res"><div class="lem">${esc(g.lemma)}<span class="pos">${esc(POSDE[g.pos] || g.pos)}</span></div>` +
          (g.de ? `<div class="mean">${esc(g.de)}</div>` : '<div class="mean note">keine deutsche Bedeutung vorhanden</div>') +
          `<div class="en">engl.: ${esc(g.en.join(' | ').slice(0, 260))}</div><ul class="forms">` +
          g.forms.map((f) => `<li><button data-pick="${f.k}" aria-pressed="${f.k === t.ch}">${esc(f.label)}${f.k === t.ch ? '<span class="tag">gewählt</span>' : ''}</button></li>`).join('') +
          '</ul></div>';
      });
    }
    sh.querySelector('.in').innerHTML = html;
    sh.hidden = false; $('#shade').hidden = false;
    document.querySelectorAll('.tok.sel').forEach((b) => b.classList.remove('sel'));
    const btn = document.querySelector(`.tok[data-s="${si}"][data-w="${wi}"]`);
    if (btn) btn.classList.add('sel');
    $('#close').focus();
  }
  function closeSheet() {
    const sh = $('#sheet');
    if (sh.hidden) return;
    sh.hidden = true; $('#shade').hidden = true;
    const prev = sheetFor; sheetFor = null;
    document.querySelectorAll('.tok.sel').forEach((b) => b.classList.remove('sel'));
    if (prev) { const b = document.querySelector(`.tok[data-s="${prev.s}"][data-w="${prev.w}"]`); if (b) b.focus(); }
  }
  function pick(k) {
    if (!sheetFor) return;
    const { s: si, w: wi } = sheetFor;
    const s = sents[si];
    s.toks[wi].over = k;
    decide(s);
    const art = document.querySelector(`article.sent[data-si="${si}"]`);
    if (art) art.innerHTML = renderSentence(s, si);
    openSheet(si, wi);
  }

  // ---------- Deutsch -> Latein ----------
  let qTimer = 0;
  function searchDe() {
    const q = $('#q').value;
    const out = $('#de-out');
    if (!eng) { out.innerHTML = '<p class="empty">Wörterbuch lädt noch …</p>'; return; }
    if (q.trim().length < 2) { out.innerHTML = ''; return; }
    const hits = eng.searchGerman(q, 40);
    if (!hits.length) { out.innerHTML = '<p class="empty">Nichts gefunden. Versuche die Grundform (z. B. „gehen“ statt „ging“).</p>'; return; }
    const seen = new Set();
    out.innerHTML = hits.map((h) => {
      const e = eng.E[h.e];
      const lem = eng.lemma(h.e).show;
      const key = lem + e.pos + e.de;
      if (seen.has(key)) return '';
      seen.add(key);
      return `<div class="res"><div class="lem">${esc(lem)}<span class="pos">${esc(POSDE[e.pos === 'PACK' ? 'PRON' : e.pos] || e.pos)}</span></div>` +
        `<div class="mean">${esc(e.de)}</div><div class="en">engl.: ${esc(e.en.slice(0, 160))}</div></div>`;
    }).join('');
  }

  // ---------- Caesar, De bello Gallico, Buch 7 ----------
  let B7 = null, B7idx = null;
  const B7PARTS = [[1, 'Aufstand in Gallien'], [13, 'Avaricum'], [32, 'Häduer und Gergovia'], [57, 'Labienus bei Lutetia'], [63, 'Ganz Gallien im Aufstand'], [68, 'Alesia']];
  const latWords = (t) => (String(t).match(/[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+/g) || []).map((w) => LatEngine.norm(w)).filter(Boolean);
  function initB7(d) {
    if (!d || !d.length) return;
    B7 = d; B7idx = new Map();
    d.forEach((r, i) => {
      const ws = new Set(latWords(r[2])); r.n = ws.size;
      ws.forEach((w) => { if (!B7idx.has(w)) B7idx.set(w, []); B7idx.get(w).push(i); });
    });
    let html = '';
    B7PARTS.forEach(([from, name], k) => {
      const to = k + 1 < B7PARTS.length ? B7PARTS[k + 1][0] - 1 : 90;
      html += `<optgroup label="${esc(name)} (${from}–${to})">`;
      for (let c = from; c <= to; c++) html += `<option value="${c}">Kapitel ${c}</option>`;
      html += '</optgroup>';
    });
    $('#c7sel').innerHTML = html;
    $('#c7sel').value = store.get('latein-c7') || '1';
    $('#c7cover').checked = store.get('latein-c7cover') === '1';
    if (!$('#p-c7').hidden) renderB7();
  }
  // Satz aus Buch 7 wiedererkennen (auch bei anderer Schreibung oder Teilsätzen)
  function lev(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  function similar(a, b) { return lev(a, b) <= (Math.min(a.length, b.length) >= 6 ? 2 : 1); }
  function matchB7(s) {
    if (!B7idx) return null;
    const ws = [...new Set(s.toks.filter((t) => t.w).map((t) => LatEngine.norm(t.w)))];
    if (ws.length < 3) return null;
    const cnt = new Map();
    ws.forEach((w) => (B7idx.get(w) || []).forEach((i) => cnt.set(i, (cnt.get(i) || 0) + 1)));
    let best = -1, bs = 0;
    cnt.forEach((c, i) => { const sc = c / ws.length + 0.3 * c / B7[i].n; if (sc > bs) { bs = sc; best = i; } });
    if (best < 0) return null;
    const c = cnt.get(best);
    if (c / ws.length < 0.75 || (c < 6 && c / B7[best].n < 0.6)) return null;   // kurze Eingaben: muss fast der ganze Satz sein
    // Abweichende Woerter duerfen nur Schreibvarianten sein (Tippfehler, j/i), keine anderen Woerter:
    // "His rebus cognitis Caesar in fines Gallorum pervenit" ist NICHT BG 7,41,5 (dort: in castra)
    // Auch eine Schreibvariante muss dieselbe Form bleiben: "demonstravit" ist nicht "demonstrat",
    // "suae" nicht "sua" – sonst bekam ein abgewandelter Satz die Uebersetzung von BG 7,89,1.
    const bw = [...new Set(latWords(B7[best][2]))];
    const miss = ws.filter((w) => !bw.includes(w));
    if (miss.some((w) => !bw.some((b) => similar(w, b) && sameForm(w, b)))) return null;
    return { i: best, whole: ws.length / B7[best].n >= 0.85 };   // alle Abweichungen sind Schreibvarianten
  }
  // Schreibvariante = unbekannte Form (Tippfehler) oder aehnliche Grundform mit gleicher Bestimmung (Haedui/Aedui)
  const lemKey = (a) => LatEngine.norm(a.u !== undefined ? a.uo.lem : (eng.lemma(a.e).keys[0] || ''));
  function sameForm(w, b) {
    const aw = eng.analyze(w);
    if (!aw.length) return true;
    const ab = eng.analyze(b);
    return aw.some((x) => ab.some((y) => x.d.text === y.d.text && (lemKey(x) === lemKey(y) || similar(lemKey(x), lemKey(y)))));
  }
  // Treffer markieren. Teile, die mit „;“ enden, werden mit dem naechsten Teil zusammen gesucht (ein Buchsatz).
  // Deckt die Eingabe den Buchsatz nicht ab, gibt es die Rohuebersetzung und die Buchuebersetzung nur als Zusatz.
  const endsSemi = (s) => { const p = s.toks.filter((t) => t.p).pop(); return !!p && /;\s*$/.test(p.p); };
  function markB7(list) {
    for (let k = 0; k < list.length;) {
      let j = k;
      while (j < list.length - 1 && endsSemi(list[j])) j++;
      const grp = list.slice(k, j + 1);
      const m = matchB7({ toks: grp.flatMap((g) => g.toks) });
      grp.forEach((g, n) => { g.b7 = m ? { i: m.i, whole: m.whole, dup: n > 0, inWhole: m.whole && n > 0 } : null; });
      k = j + 1;
    }
    // Aufeinanderfolgende Teile mit demselben Buchsatz (z. B. an „Cn.“ geteilt) zusammen werten
    for (let k = 0; k < list.length;) {
      const s = list[k];
      if (!s.b7 || s.b7.whole) { k++; continue; }
      let j = k;
      while (j + 1 < list.length && list[j + 1].b7 && list[j + 1].b7.i === s.b7.i && !list[j + 1].b7.whole) j++;
      const run = list.slice(k, j + 1);
      if (run.length > 1) {
        const have = new Set(run.flatMap((g) => g.toks.filter((t) => t.w).map((t) => LatEngine.norm(t.w))));
        const bw = new Set(latWords(B7[s.b7.i][2]));
        if ([...bw].filter((w) => have.has(w)).length / bw.size >= 0.85) run.forEach((g, n) => { g.b7.whole = n === 0; g.b7.dup = n > 0; g.b7.inWhole = n > 0; });
      }
      k = j + 1;
    }
  }
  function renderB7() {
    const out = $('#c7out');
    if (!B7) { out.innerHTML = '<p class="empty">Lädt …</p>'; return; }
    const c = Math.min(90, Math.max(1, +$('#c7sel').value || 1));
    store.set('latein-c7', String(c));
    out.classList.toggle('covered', $('#c7cover').checked);
    out.innerHTML = B7.map((r, i) => r[0] !== c ? '' :
      `<div class="c7s"><div class="c7la" lang="la"><sup>${r[0]},${r[1]}</sup>${esc(r[2])}</div><div class="c7de">${esc(r[3])}</div>` +
      `<button class="b sm" data-an="${i}">Wörter analysieren</button></div>`).join('') +
      `<div class="row"><button class="b" data-all="${c}">Ganzes Kapitel analysieren</button>` + (c < 90 ? `<button class="b primary" data-step="1">Kapitel ${c + 1} ›</button>` : '') + '</div>';
  }
  function stepB7(d) {
    const sel = $('#c7sel');
    sel.value = String(Math.min(90, Math.max(1, (+sel.value || 1) + d)));
    renderB7(); $('#p-c7').scrollIntoView({ block: 'start' });
  }
  function analyzeLatin(t) { $('#in').value = t; showTab('tab-text'); run(); window.scrollTo(0, 0); }
  $('#c7sel').addEventListener('change', () => { renderB7(); });
  $('#c7prev').addEventListener('click', () => stepB7(-1));
  $('#c7next').addEventListener('click', () => stepB7(1));
  $('#c7cover').addEventListener('change', () => { store.set('latein-c7cover', $('#c7cover').checked ? '1' : '0'); renderB7(); });
  $('#c7out').addEventListener('click', (e) => {
    const a = e.target.closest('[data-an]');
    if (a) { analyzeLatin(B7[+a.dataset.an][2]); return; }
    const all = e.target.closest('[data-all]');
    if (all) { analyzeLatin(B7.filter((r) => r[0] === +all.dataset.all).map((r) => r[2]).join(' ')); return; }
    const st = e.target.closest('[data-step]');
    if (st) { stepB7(+st.dataset.step); return; }
    const d = e.target.closest('.c7de');
    if (d) d.classList.add('shown');
  });

  // ---------- Kopieren ----------
  function asText() {
    return sents.map((s) => {
      const W = s.toks.filter((t) => t.w);
      const lines = W.map((t) => {
        const r = t.ch === null ? null : t.R[t.ch];
        if (!r) return `${t.w} – nicht erkannt`;
        const de = r.de ? r.de.split(';').slice(0, 2).join(';') : 'engl.: ' + r.en.slice(0, 60);
        return `${t.w} – ${r.lemma} – ${shortGr(r)} – ${de}`;
      });
      const head = s.toks.map((t) => t.w || t.p).join(' ').replace(/\s+([,.;:!?])/g, '$1');
      const r7 = s.b7 && !s.b7.dup ? B7[s.b7.i] : null;
      const ref = s.b7 && (s.b7.whole || s.b7.inWhole);
      const dr = ref ? '' : draftOf(s);
      const un = ref ? [] : unsure(s);
      return [head, ...(dr ? ['Rohübersetzung: ' + dr] : []), ...(un.length ? ['Bitte prüfen: ' + un.map((u) => u.w + ' (' + u.q + ')').join(', ')] : []),
        ...(r7 ? [(s.b7.whole ? 'Übersetzung' : 'Ähnlicher Buchsatz, passt nicht genau') + ` (Caesar BG 7, ${r7[0]},${r7[1]}): ${r7[3]}`] : []),
        ...lines, ...s.notes.map((n) => `Hinweis ${n.title}: ${n.text}`)].join('\n');
    }).join('\n\n');
  }
  function toast(msg) {
    const d = document.createElement('div');
    d.className = 'toast'; d.textContent = msg; document.body.appendChild(d);
    setTimeout(() => d.remove(), 2200);
  }

  // ---------- Ereignisse ----------
  $('#go').addEventListener('click', run);
  $('#in').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run(); });
  let exI = 0;
  $('#ex').addEventListener('click', () => { $('#in').value = EXAMPLES[exI++ % EXAMPLES.length]; run(); });
  $('#clr').addEventListener('click', () => { $('#in').value = ''; run(); $('#in').focus(); });
  $('#copy').addEventListener('click', async () => {
    if (!sents.length) { toast('Noch nichts zu kopieren'); return; }
    try { await navigator.clipboard.writeText(asText()); toast('Kopiert'); }
    catch (e) { toast('Kopieren nicht erlaubt'); }
  });
  $('#out').addEventListener('click', (e) => {
    const b = e.target.closest('.tok');
    if (b) openSheet(+b.dataset.s, +b.dataset.w);
  });
  $('#sheet').addEventListener('click', (e) => {
    if (e.target.closest('#close')) { closeSheet(); return; }
    const p = e.target.closest('[data-pick]');
    if (p) pick(+p.dataset.pick);
  });
  $('#shade').addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  $('#q').addEventListener('input', () => { clearTimeout(qTimer); qTimer = setTimeout(searchDe, 180); });
  const tabs = [['tab-text', 'p-text'], ['tab-c7', 'p-c7'], ['tab-de', 'p-de'], ['tab-info', 'p-info']];
  function showTab(id) {
    tabs.forEach(([t, p]) => { const on = t === id; $('#' + t).setAttribute('aria-selected', on); $('#' + p).hidden = !on; });
    closeSheet();
    if (id === 'tab-de') { $('#q').focus(); searchDe(); }
    if (id === 'tab-c7') renderB7();
  }
  tabs.forEach(([t]) => $('#' + t).addEventListener('click', () => showTab(t)));

  // ---------- Offline (Service Worker) und Installation ----------
  if ('serviceWorker' in navigator) {
    if (!document.getElementById('lat-data')) try { navigator.serviceWorker.register('sw.js').catch(() => { swFailed = true; }); } catch (e) { swFailed = true; }
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* egal */ }
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('#install').hidden = false; });
  $('#install').addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch (e) { /* egal */ }
    deferred = null; $('#install').hidden = true;
  });

  // fuer automatische Tests: Satzanalyse ohne Oberflaeche aufrufen
  window.LatDebug = {
    analyzeText: (t) => analyzeText(t), draft: (t) => analyzeText(t).map(draftOf),
    full: (t) => { const ss = analyzeText(t); markB7(ss); return ss.map((s) => ({ draft: draftOf(s), unsure: unsure(s), notes: s.notes,
      b7: s.b7 ? `${B7[s.b7.i][0]},${B7[s.b7.i][1]} ${s.b7.whole ? 'ganz' : s.b7.inWhole ? 'Fortsetzung' : 'nur ähnlich'}` : '' })); },
    // Wortzeile wie in der Oberflaeche (fuer die statische Lesefassung in test/einzeldatei.js)
    tiles: (t) => analyzeText(t).map((s) => ({ notes: s.notes, toks: s.toks.map((x) => {
      if (!x.w) return { p: x.p };
      const r = x.ch === null ? null : x.R[x.ch], de = r ? shortDe(r) : { t: 'unbekannt', en: true };
      return { w: x.w, de: de.t, en: de.en, gr: r ? shortGr(r) + (r.tack ? ' + -' + r.tack : '') : '–', lemma: r ? r.lemma : '', pos: r ? r.pos : '',
        full: r ? (r.de || '') : '', pred: !!(r && isFinite(r)), more: moreCount(x) };
    }) }))
  };
  load();
}
