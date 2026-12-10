/* Latein-Engine: Formenanalyse nach dem Verfahren von William Whitaker's WORDS.
   Laeuft im Browser und in Node (fuer den Datenbau und Tests). */
(function (root) {
  'use strict';

  const FREQ = { A: 0, B: 1, C: 2, D: 3, E: 4, F: 5, I: 4, M: 4, N: 4, X: 2 };
  const AGE = { X: 0, C: 0, B: 0.5, D: 0.5, A: 1.5, E: 1.5, F: 2.5, G: 3, H: 3 };

  function norm(s) {
    return String(s).toLowerCase()
      .replace(/æ/g, 'ae').replace(/œ/g, 'oe')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/j/g, 'i').replace(/v/g, 'u')
      .replace(/[^a-z]/g, '');
  }

  // Felder je Wortart in den Flexionsdaten
  const IFIELDS = {
    N: ['cs', 'n', 'g'], PRON: ['cs', 'n', 'g'], SUPINE: ['cs', 'n', 'g'],
    ADJ: ['cs', 'n', 'g', 'cmp'], NUM: ['cs', 'n', 'g', 's'],
    V: ['t', 'vo', 'm', 'pe', 'n'], VPAR: ['cs', 'n', 'g', 't', 'vo'],
    ADV: ['cmp'], PREP: ['cs'], CONJ: [], INTERJ: []
  };

  class Engine {
    constructor(data) {
      this.I = data.I.map((r, idx) => {
        // r = [pos, d, v, fields[], key, ending, age, freq]
        const o = { idx, p: r[0], d: r[1], v: r[2], k: r[4], e: r[5], a: r[6], f: r[7] };
        IFIELDS[r[0]].forEach((name, j) => { o[name] = r[3][j]; });
        if (o.p === 'PRON' && o.d === 1 && o.e === 'is' && (o.cs === 'DAT' || o.cs === 'ABL')) o.f = 'C';
        if (o.p === 'V' && o.vo === 'PASSIVE' && o.pe === '2' && o.n === 'S' && /re$/.test(o.e)) o.f = 'D';
        // i-Staemme (hostis, civis): Akk. Pl. auf -es ist im klassischen Latein gaengig
        if (o.p === 'N' && o.d === 3 && o.v === 3 && o.cs === 'ACC' && o.n === 'P' && o.e === 'es') o.f = 'A';
        return o;
      });
      this.byEnd = new Map();
      this.maxEnd = 0;
      for (const i of this.I) {
        const e = norm(i.e);
        if (!this.byEnd.has(e)) this.byEnd.set(e, []);
        this.byEnd.get(e).push(i);
        if (e.length > this.maxEnd) this.maxEnd = e.length;
      }
      // r = [stems 'a|b|c|d', pos, d, v, x, kind, flags 'AGEOF'(age area geo freq src), en, de]
      this.E = data.E.map((r, idx) => {
        const e = {
          idx, stems: r[0].split('|'), pos: r[1], d: r[2], v: r[3], x: r[4], kind: r[5],
          age: r[6][0], freq: r[6][3], en: r[7], de: r[8] || '', core: r[9] || 0,
          prop: /^[A-Z]/.test(r[0])
        };
        // Adjektive, die nur als Komparativ/Superlativ vorkommen, haben nur einen Stamm
        if (e.pos === 'ADJ' && e.d === 0 && (e.x === 'COMP' || e.x === 'SUPER')) {
          const s = e.stems[0]; e.stems = [s, s, s, s];
        }
        const only = e.en.match(/^\(w\/-(\w+) ONLY/);
        if (only) e.only = only[1];
        if (e.pos === 'N' && /^[a-z]+ \(pl\.\)/.test(e.en)) e.plOnly = true;   // liberi, arma, divitiae
        return e;
      });
      this.stemMap = new Map();
      this.E.forEach((e, idx) => {
        e.stems.forEach((s, k) => {
          if (s === 'zzz') return;
          if (s === '' && e.pos !== 'V') return;
          const key = norm(s);
          if (!this.stemMap.has(key)) this.stemMap.set(key, []);
          this.stemMap.get(key).push(idx * 4 + k);
        });
      });
      // Sonderformen: [wort, pos, felder{}, flags, en, de]
      this.U = new Map();
      (data.U || []).forEach((r, j) => {
        const key = norm(r[0]);
        if (!this.U.has(key)) this.U.set(key, []);
        this.U.get(key).push({ uidx: j, word: r[0], p: r[1], f: r[2], age: r[3][0], freq: r[3][3], en: r[4], de: r[5] || '', lem: r[6] || r[0] });
      });
      this.tackons = data.T || [];   // [tackon, en, de]
      this.packons = data.P || [];   // tackon-Endungen fuer qu-Pronomina
      this.A = data.A || {};         // Schreibvarianten/Druckfehler: Form -> bekannte Form
      this.lemmaCache = new Map();
    }

    dv(e, i) {
      return (i.d === 0 || i.d === e.d) &&
        (i.v === 0 || i.v === e.v || (e.v === 0 && (e.pos === 'PRON' || e.pos === 'PACK' || e.pos === 'NUM')));
    }

    genderOK(ig, eg) {
      if (ig === 'X' || eg === 'X' || ig === eg) return true;
      if (ig === 'C' && (eg === 'M' || eg === 'F')) return true;
      if (eg === 'C' && (ig === 'M' || ig === 'F')) return true;
      return false;
    }

    match(e, i, pack) {
      const ep = e.pos;
      if (ep === 'PACK' && !pack) return false;
      switch (i.p) {
        case 'N': return ep === 'N' && this.dv(e, i) && this.genderOK(i.g, e.x);
        case 'PRON': return (ep === 'PRON' || ep === 'PACK') && this.dv(e, i);
        case 'ADJ': return ep === 'ADJ' && this.dv(e, i) && (e.x === 'X' || i.cmp === 'X' || i.cmp === e.x);
        case 'NUM': return ep === 'NUM' && this.dv(e, i) && (e.x === 'X' || i.s === 'X' || i.s === e.x);
        case 'ADV': return ep === 'ADV' && i.cmp === e.x;
        case 'V': case 'VPAR': case 'SUPINE':
          if (ep !== 'V' || !this.dv(e, i)) return false;
          if (i.p === 'V' && i.vo === 'ACTIVE' && e.kind === 'DEP') return false;
          return true;
        case 'PREP': return ep === 'PREP' && i.cs === e.x;
        case 'CONJ': return ep === 'CONJ';
        case 'INTERJ': return ep === 'INTERJ';
      }
      return false;
    }

    // Kernanalyse eines normalisierten Wortes
    core(w, opt) {
      opt = opt || {};
      const out = [];
      const maxL = Math.min(this.maxEnd, w.length);
      for (let L = 0; L <= maxL; L++) {
        const end = w.slice(w.length - L);
        const infl = this.byEnd.get(end);
        if (!infl) continue;
        const stem = w.slice(0, w.length - L);
        const cands = this.stemMap.get(stem);
        if (!cands) continue;
        for (const c of cands) {
          const e = this.E[c >> 2], k = (c & 3) + 1;
          if (opt.pack && (e.pos !== 'PACK' || !e.en.startsWith('(w/-' + opt.pack + ')'))) continue;
          if (e.only && opt.tack !== e.only) continue;
          for (const i of infl) {
            if (i.k !== k) continue;
            if (!this.match(e, i, !!opt.pack)) continue;
            out.push({ e: e.idx, i: i.idx });
          }
        }
      }
      return out;
    }

    analyze(word) {
      const raw = String(word);
      const w0 = norm(raw);
      if (!w0) return [];
      const w = this.A[w0] || w0;
      // Grossschreibung: Eigennamen bevorzugen (nur wenn nicht alles gross geschrieben ist)
      const cap = raw.length > 1 && raw !== raw.toUpperCase() ? /^[A-ZÄÖÜ]/.test(raw) : null;
      // Roemische Zahlzeichen (LXXX, XV ...) – einzelne Buchstaben nur X und V (C., L., M. sind Vornamen)
      if (/^M{0,4}(CM|CD|D?C{0,4})(XC|XL|L?X{0,4})(IX|IV|V?I{0,4})$/.test(raw) && (raw.length > 1 || /^[XV]$/.test(raw))) {
        const n = Engine.roman(raw);
        if (n) return [{ u: 'r' + raw, uo: { uidx: 'r' + raw, word: raw, p: 'NUM', f: {}, age: 'X', freq: 'A', en: String(n), de: n + '; römisches Zahlzeichen', lem: raw }, d: { feat: { p: 'NUM' }, text: 'Zahlzeichen' }, sc: 0 }];
      }
      let res = this.core(w).map(r => ({ ...r }));
      const uni = (this.U.get(w) || []).map(u => ({ u: u.uidx, uo: u }));
      res = res.concat(uni);
      // Enklitika (-que, -ne, -ve) und andere Anhaengsel
      const tdone = new Set();
      for (const [t, , tpos, td] of this.tackons) {
        if (w.length <= t.length || !w.endsWith(t)) continue;
        if (t !== 'que' && t !== 'cum' && res.length && !tdone.has(t)) continue;
        tdone.add(t);
        const base = w.slice(0, w.length - t.length);
        const fit = (r) => {
          if (!tpos) return true;
          if (r.u !== undefined) return r.uo.p === tpos;
          const e = this.E[r.e];
          return e.pos === tpos && (!td || e.d === td);
        };
        const sub = this.core(base, { tack: t }).concat((this.U.get(base) || []).map(u => ({ u: u.uidx, uo: u }))).filter(fit);
        sub.forEach(r => { r.tack = t; });
        res = res.concat(sub);
      }
      // qu-Pronomina mit Anhaengsel (quidam, quisque, quaedam ...)
      for (const t of this.packons) {
        if (w.length <= t.length + 1 || !w.endsWith(t)) continue;
        const base = w.slice(0, w.length - t.length);
        const sub = this.core(base, { pack: t });
        sub.forEach(r => { r.pack = t; });
        res = res.concat(sub);
      }
      // Kurzformen (Synkope): amasti = amavisti, amarunt = amaverunt, audiit = audivit
      {
        const had = res.length > 0;
        const tries = [];
        let m = w.match(/^(.*[aeio])(sse|ssem|sses|sset|ssemus|ssetis|ssent|sti|stis|ssent)$/);
        if (m) tries.push(m[1] + 'ui' + m[2]);
        m = w.match(/^(.*[aeo])(runt|rint|ram|ras|rat|ramus|ratis|rant|ro|ris|rit|rimus|ritis|rim)$/);
        if (m) tries.push(m[1] + 'ue' + m[2]);
        if (/ii/.test(w)) tries.push(w.replace(/ii(?!.*ii)/, 'iui'));
        m = w.match(/^(.*i)(erunt|erant|erat|eram|eras|eramus|eratis|erint|erit|ero|eris|erim|erimus|eritis)$/);
        if (m) tries.push(m[1] + 'u' + m[2]);   // redierunt = rediverunt
        for (const t of tries) {
          const sub = this.core(t).filter(r => this.I[r.i].k === 3);
          sub.forEach(r => { r.sync = t; if (had) r.syncLate = true; });
          res = res.concat(sub);
        }
      }
      // Bewertung und Duplikate entfernen
      const seen = new Set();
      const final = [];
      for (const r of res) {
        const d = this.describe(r);
        const key = (r.u !== undefined ? 'u' + r.u : 'e' + r.e) + '|' + d.text + '|' + (r.tack || '') + (r.pack || '');
        if (seen.has(key)) continue;
        seen.add(key);
        r.d = d;
        r.cap = cap;
        r.sc = this.score(r);
        final.push(r);
      }
      // Laengenzeichen im Stamm (pervēnit, vēnimus): Perfekt statt gleich lautendem Praesens
      const mac = raw.normalize('NFC').toLowerCase().replace(/^(dē|prō|ē|cōn|cōm|īn|trā|sē|dī|ā)/, '');
      if (/[āēīōū]/.test(mac.slice(0, -3))) {
        final.forEach((r) => {
          if (r.d.feat.p !== 'V' || r.d.feat.t !== 'PRES' || r.e === undefined) return;
          if (final.some((q) => q.e === r.e && q.d.feat.t === 'PERF' && q.d.feat.n === r.d.feat.n && q.d.feat.pe === r.d.feat.pe)) r.sc += 0.8;
        });
      }
      // Endung -ā mit Laengenzeichen: Ablativ Singular (prīmā lūce), nicht Nom./Akk.
      if (/ā$/.test(raw.normalize('NFC').toLowerCase())) final.forEach((r) => { const f = r.d.feat; if (f.cs && f.cs !== 'ABL') r.sc += 0.8; });
      final.sort((a, b) => a.sc - b.sc);
      return final;
    }

    score(r) {
      if (r.u !== undefined) {
        const u = r.uo;
        return (FREQ[u.freq] ?? 2) + (AGE[u.age] ?? 1) + (u.de ? 0 : 1.2);
      }
      const e = this.E[r.e], i = this.I[r.i];
      let s = (e.core ? 0 : FREQ[e.freq] ?? 2) + (AGE[e.age] ?? 1) + 0.7 * (FREQ[i.f] ?? 2) + 0.7 * (AGE[i.a] ?? 1);
      if (!e.de) s += 1.2;
      if (e.core) s -= 2.2 - e.core / 1000;          // Kernwortschatz (Rang 1-1000)
      if (r.tack) s += 1.5;
      if (r.sync) s += r.syncLate ? 1.5 : 0.8;
      if (e.prop && r.cap === true) s -= 1.0;           // grossgeschrieben: Eigenname wahrscheinlich
      if (e.prop && r.cap === false) s += 1.0;          // kleingeschrieben: eher kein Eigenname
      if (e.pos === 'N' && e.kind === 'N') s += 0.6;      // Eigennamen etwas zurueckstellen
      if (i.p === 'V' && i.m === 'IMP') s += 0.6;
      if (i.p === 'NUM' && i.s && i.s !== 'CARD') s += 0.5;   // primus usw.: eigenes Adjektiv bevorzugen
      if (e.plOnly && i.n === 'S') s += 1.2;
      s += ({ NOM: 0, ACC: 0.05, ABL: 0.1, GEN: 0.15, DAT: 0.2 })[i.cs] || 0;
      if (i.cs === 'VOC') s += 1.2;
      if (i.cs === 'LOC') s += 1.5;
      return s;
    }

    // Grammatische Beschreibung (deutsch) + strukturierte Merkmale
    describe(r) {
      let p, f;
      if (r.u !== undefined) { p = r.uo.p; f = r.uo.f; }
      else { const i = this.I[r.i]; p = i.p; f = i; }
      const e = r.u === undefined ? this.E[r.e] : null;
      const feat = { p, cs: f.cs, n: f.n, g: f.g, t: f.t, vo: f.vo, m: f.m, pe: f.pe, cmp: f.cmp };
      if (p === 'ADV' && f.cmp === 'X' && r.i !== undefined) feat.cmp = ['POS', 'COMP', 'SUPER'][this.I[r.i].k - 1];
      if (e && e.pos === 'N' && /^[MFN]$/.test(e.x)) feat.g = e.x;
      const dep = e && e.pos === 'V' && (e.kind === 'DEP' || (e.kind === 'SEMIDEP' && f.t && /PERF|PLUP|FUTP/.test(f.t)));
      feat.dep = !!dep;
      if (p === 'NUM' && f.s) feat.s = f.s;
      return { feat, text: Engine.featText(feat, e && e.pos, e && e.kind) };
    }

    static featText(f, epos, kind) {
      const CASE = { NOM: 'Nom.', GEN: 'Gen.', DAT: 'Dat.', ACC: 'Akk.', ABL: 'Abl.', VOC: 'Vok.', LOC: 'Lok.' };
      const NUMB = { S: 'Sg.', P: 'Pl.' };
      const GEN = { M: 'm.', F: 'f.', N: 'n.', C: 'm./f.' };
      const TENSE = { PRES: 'Präs.', IMPF: 'Impf.', FUT: 'Fut. I', PERF: 'Perf.', PLUP: 'Plusqpf.', FUTP: 'Fut. II' };
      const VOICE = { ACTIVE: 'Aktiv', PASSIVE: 'Passiv' };
      const MOOD = { IND: 'Ind.', SUB: 'Konj.' };
      const CMP = { COMP: 'Komparativ', SUPER: 'Superlativ' };
      const c = [CASE[f.cs], NUMB[f.n], GEN[f.g]].filter(Boolean).join(' ');
      const vo = f.dep ? 'Deponens (aktiv übersetzen)' : VOICE[f.vo];
      switch (f.p) {
        case 'V':
          if (f.m === 'INF') return ['Infinitiv', TENSE[f.t], vo].filter(Boolean).join(' ');
          if (f.m === 'IMP') return ['Imperativ', TENSE[f.t] === 'Fut. I' ? 'Fut.' : '', f.pe ? f.pe + '. Pers.' : '', NUMB[f.n], vo].filter(Boolean).join(' ');
          return [f.pe && f.pe !== '0' ? f.pe + '. Pers.' : '', NUMB[f.n], TENSE[f.t], MOOD[f.m], vo].filter(Boolean).join(' ');
        case 'VPAR': {
          let name = 'Partizip';
          if (f.t === 'PRES') name = 'PPA (Partizip Präsens Aktiv)';
          else if (f.t === 'PERF') name = f.dep ? 'PPP eines Deponens (aktiv: „nachdem … hatte“)' : 'PPP (Partizip Perfekt Passiv)';
          else if (f.t === 'FUT' && f.vo === 'ACTIVE') name = 'PFA (Partizip Futur Aktiv)';
          else if (f.t === 'FUT' && f.vo === 'PASSIVE') name = 'nd-Form (Gerundium/Gerundivum)';
          return name + (c ? ', ' + c : '');
        }
        case 'SUPINE': return 'Supinum' + (f.cs === 'ACC' ? ' I (Zweck: „um zu …“)' : ' II („zu …“)');
        case 'ADJ': return [c, CMP[f.cmp]].filter(Boolean).join(', ');
        case 'ADV': return 'Adverb' + (CMP[f.cmp] ? ', ' + CMP[f.cmp] : '');
        case 'PREP': return 'Präposition mit ' + ({ ACC: 'Akkusativ', ABL: 'Ablativ', GEN: 'Genitiv' }[f.cs] || '');
        case 'CONJ': return 'Konjunktion';
        case 'INTERJ': return 'Interjektion';
        default: return c;
      }
    }

    // Erzeugt eine Form eines Eintrags nach Merkmalen (fuer die Grundform)
    gen(e, pred) {
      let best = null, bs = 1e9;
      for (const i of this.I) {
        if (!pred(i)) continue;
        const s = e.stems[i.k - 1];
        if (s === undefined || s === 'zzz') continue;
        if (s === '' && e.pos !== 'V') continue;
        if (!this.match(e, i, e.pos === 'PACK')) continue;
        const sc = (FREQ[i.f] ?? 2) + (AGE[i.a] ?? 1) + (i.v === 0 ? 0.1 : 0);
        if (sc < bs) { bs = sc; best = s + i.e; }
      }
      return best;
    }

    // Grundform(en) eines Eintrags: { show: 'amo, amare, amavi, amatum', keys: [...] }
    lemma(idx) {
      if (this.lemmaCache.has(idx)) return this.lemmaCache.get(idx);
      const e = this.E[idx];
      const G = (pred) => this.gen(e, pred);
      let show = '', keys = [];
      const GL = { M: 'm.', F: 'f.', N: 'n.', C: 'm./f.' };
      if (e.pos === 'N') {
        const nom = G(i => i.p === 'N' && i.cs === 'NOM' && i.n === 'S') || G(i => i.p === 'N' && i.cs === 'NOM' && i.n === 'P');
        const gen = G(i => i.p === 'N' && i.cs === 'GEN' && i.n === 'S') || G(i => i.p === 'N' && i.cs === 'GEN' && i.n === 'P');
        show = [nom || e.stems[0], gen].filter(Boolean).join(', ') + (GL[e.x] ? ' ' + GL[e.x] : '');
        keys = [nom || e.stems[0]];
      } else if (e.pos === 'ADJ') {
        const cmp = e.x === 'X' ? 'POS' : e.x;
        const fm = (g) => G(i => i.p === 'ADJ' && i.cs === 'NOM' && i.n === 'S' && (i.cmp === cmp || i.cmp === 'X') && (i.g === g || i.g === 'X' || (i.g === 'C' && g !== 'N')));
        const m = fm('M'), f = fm('F'), n = fm('N');
        const forms = [];
        [m, f, n].forEach(x => { if (x && !forms.includes(x)) forms.push(x); });
        if (forms.length === 1) { const g = G(i => i.p === 'ADJ' && i.cs === 'GEN' && i.n === 'S' && (i.cmp === cmp || i.cmp === 'X')); if (g) forms.push('Gen. ' + g); }
        show = forms.join(', ');
        keys = [m || forms[0]];
      } else if (e.pos === 'V') {
        const dep = e.kind === 'DEP';
        const vo = dep ? 'PASSIVE' : 'ACTIVE';
        let p1 = G(i => i.p === 'V' && i.t === 'PRES' && i.vo === vo && i.m === 'IND' && i.pe === '1' && i.n === 'S');
        const inf = G(i => i.p === 'V' && i.t === 'PRES' && i.vo === vo && i.m === 'INF');
        let perf = dep ? null : G(i => i.p === 'V' && i.t === 'PERF' && i.vo === 'ACTIVE' && i.m === 'IND' && i.pe === '1' && i.n === 'S');
        const ppp = G(i => i.p === 'VPAR' && i.t === 'PERF' && i.cs === 'NOM' && i.n === 'S' && (i.g === 'M' || i.g === 'C' || i.g === 'X'));
        const sup = G(i => i.p === 'SUPINE' && i.cs === 'ACC');
        let parts;
        if (e.kind === 'TO_BE' || e.kind === 'TO_BEING') {
          parts = [p1, inf, perf, e.kind === 'TO_BE' && e.stems[3] && e.stems[3] !== 'zzz' ? e.stems[3] + 'urus' : null];
        } else if (e.kind === 'IMPERS') {
          const p3 = G(i => i.p === 'V' && i.t === 'PRES' && i.m === 'IND' && i.pe === '3' && i.n === 'S');
          const pf3 = G(i => i.p === 'V' && i.t === 'PERF' && i.m === 'IND' && i.pe === '3' && i.n === 'S');
          parts = [p3, inf, pf3];
        } else if (dep) parts = [p1, inf, ppp ? ppp + ' sum' : null];
        else if (e.kind === 'SEMIDEP') parts = [p1, inf, ppp ? ppp + ' sum' : null];
        else parts = [p1, inf, perf, sup || (ppp && ppp.replace(/us$/, 'um'))];
        show = parts.filter(Boolean).join(', ');
        keys = [inf, p1].filter(Boolean);
      } else if ((e.pos === 'PRON' || e.pos === 'PACK') && e.stems[0] === 'qu') {
        const PK = { dam: 'quidam, quaedam, quoddam', que: 'quisque, quaeque, quidque/quodque', cumque: 'quicumque, quaecumque, quodcumque',
          cunque: 'quicumque, quaecumque, quodcumque', quam: 'quisquam, quidquam', piam: 'quispiam, quaepiam, quodpiam',
          nam: 'quisnam, quaenam, quidnam', vis: 'quivis, quaevis, quodvis', libet: 'quilibet, quaelibet, quodlibet',
          lubet: 'quilibet, quaelibet, quodlibet', cum: 'quocum, quacum (mit wem?)' };
        const PR = { REL: 'qui, quae, quod', INTERR: 'quis, quid / qui, quae, quod', INDEF: 'quis, quid (irgendwer)', ADJECT: 'qui, quae, quod' };
        if (e.pos === 'PACK') { const mm = e.en.match(/^\(w\/-(\w+)\)/); show = (mm && PK[mm[1]]) || 'qu…'; }
        else show = PR[e.kind] || 'qui, quae, quod';
        keys = [show.split(',')[0].trim()];
      } else if (e.only === 'dem') {
        show = 'idem, eadem, idem'; keys = ['idem'];
      } else if (e.pos === 'PRON' || e.pos === 'PACK') {
        const m = G(i => i.p === 'PRON' && i.cs === 'NOM' && i.n === 'S' && (i.g === 'M' || i.g === 'C' || i.g === 'X'));
        const f = G(i => i.p === 'PRON' && i.cs === 'NOM' && i.n === 'S' && i.g === 'F');
        const n = G(i => i.p === 'PRON' && i.cs === 'NOM' && i.n === 'S' && i.g === 'N');
        const forms = [];
        [m, f, n].forEach(x => { if (x && !forms.includes(x)) forms.push(x); });
        if (!forms.length) {
          const alt = G(i => i.p === 'PRON' && i.cs === 'NOM' && i.n === 'P') || G(i => i.p === 'PRON' && i.cs === 'ACC');
          if (alt) forms.push(alt);
        }
        let t = '';
        if (e.pos === 'PACK') { const mm = e.en.match(/^\(w\/-(\w+)\)/); t = mm ? mm[1] : ''; }
        show = forms.map(x => x + t).join(', ') || e.stems[0];
        keys = [(m || f || n || e.stems[0]) + t];
      } else if (e.pos === 'NUM') {
        const m = G(i => i.p === 'NUM' && i.cs === 'NOM' && (i.g === 'M' || i.g === 'C' || i.g === 'X'));
        show = m || e.stems[0]; keys = [show];
      } else {
        show = e.stems[0]; keys = [e.stems[0]];
      }
      const res = { show: show || e.stems[0], keys: keys.filter(Boolean) };
      this.lemmaCache.set(idx, res);
      return res;
    }

    // Deutsch -> Latein: Suche in den deutschen Bedeutungen
    searchGerman(q, limit) {
      const n = q.trim().toLowerCase();
      if (n.length < 2) return [];
      const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('(^|[^a-zäöüß])' + esc + '($|[^a-zäöüß])', 'i');
      const hits = [];
      for (const e of this.E) {
        if (!e.de || e.pos === 'PACK') continue;
        const low = e.de.toLowerCase();
        if (!low.includes(n)) continue;
        const exact = re.test(e.de);
        const first = e.de.split(/[;,]/)[0].trim().toLowerCase() === n;
        hits.push({ e: e.idx, sc: (first ? 0 : exact ? 2 : 5) + (FREQ[e.freq] ?? 2) + (AGE[e.age] ?? 1) });
      }
      hits.sort((a, b) => a.sc - b.sc);
      return hits.slice(0, limit || 40);
    }
  }

  Engine.norm = norm;
  Engine.roman = function (s) {
    const V = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    let n = 0;
    for (let i = 0; i < s.length; i++) { const a = V[s[i]], b = V[s[i + 1]] || 0; n += a < b ? -a : a; }
    return n > 0 && n < 5000 ? n : 0;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.LatEngine = Engine;
})(typeof self !== 'undefined' ? self : this);
