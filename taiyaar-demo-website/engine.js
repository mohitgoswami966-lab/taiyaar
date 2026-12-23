/* TAIYAAR demo engine. No AI and no network in this file: number words, phrase matching and seven fixed rules.
   Rules checked against FSSAI's own pages on 23 December 2026. */
(function (root) {
  'use strict';

  /* ---------------- 1. The seven rules ---------------- */
  var TABLE = 'https://foscos.fssai.gov.in/assets/docs/Revised_2ndApril2026KindofBusinessEligibility.pdf';
  var ORDER = 'https://www.fssai.gov.in/upload/advisories/2026/03/69b4054bb6cd6Order%20dated%2013thMarch2026_Revised%20Turnover%20threshold.pdf';
  var FAQ = 'https://foscos.fssai.gov.in/faqs-license-registration?faqType=LR';
  var ROUTES = {
    registration: { name: 'Registration', form: 'Form A', fee: '₹100', rank: 0 },
    state: { name: 'State licence', form: 'Form B', fee: '₹5,000', rank: 1 },
    central: { name: 'Central licence', form: 'Form B', fee: '₹7,500', rank: 2 }
  };
  /* "General manufacturing" is FSSAI's own group: sweets, namkeen, pickles, spices, bakery and similar foods.
     Dairy, meat, fish, oil, supplements, proprietary food and grain mills have rows of their own.
     Daily output (the old 100 kg a day) is not a test any more: order of 13 March 2026, paragraph 4. */
  var RULES = {
    checked: '2026-12-24',
    R1: { route: 'registration', if: 'Makes “general manufacturing” foods, with turnover up to ₹1.5 crore', src: 'FSSAI table, page 2', url: TABLE + '#page=2' },
    R2: { route: 'state', if: 'Makes “general manufacturing” foods, above ₹1.5 crore and up to ₹50 crore', src: 'FSSAI table, page 2', url: TABLE + '#page=2' },
    R3: { route: 'state', if: 'Caters for events, with turnover up to ₹50 crore', src: 'FSSAI table, page 7', url: TABLE + '#page=7' },
    R4: { route: 'central', if: 'Makes a “proprietary food”, any turnover', src: 'FSSAI table, page 3', url: TABLE + '#page=3' },
    R5: { route: 'central', if: 'Sells on its own e-commerce platform, any turnover', src: 'FSSAI table, page 6, and FAQ 27', url: TABLE + '#page=6' },
    R6: { route: 'central', if: 'Works in two or more States, any turnover', src: 'FSSAI table, page 9', url: TABLE + '#page=9' },
    R7: { route: 'central', if: 'Makes these foods or caters, above ₹50 crore', src: 'FSSAI order, 13 March 2026', url: ORDER }
  };
  var CR = 1e7, LIMIT = 1.5 * CR, TOP = 50 * CR;

  /* facts: {make, cater, turnover (rupees), ecom, states, prop, other}. true = confirmed, 'open' = nobody can say yet. */
  function decide(f) {
    var hits = [], work = !!(f.make || f.cater), known = typeof f.turnover === 'number';
    if (f.states > 1) hits.push('R6');
    if (f.ecom === true) hits.push('R5');
    if (f.prop === true) hits.push('R4');
    if (work && known) {
      if (f.turnover > TOP) hits.push('R7');
      else {
        if (f.cater) hits.push('R3');
        if (f.make) hits.push(f.turnover <= LIMIT ? 'R1' : 'R2');
      }
    }
    var need = null;
    if (!work && !f.other) need = 'work';
    else if (work && !known && !hits.length) need = 'turnover';
    /* one site holds one approval, so the higher category wins */
    var best = null;
    hits.forEach(function (h) { var k = RULES[h].route; if (!best || ROUTES[k].rank > ROUTES[best].rank) best = k; });
    var open = [];
    if (f.whatsapp === 'open') open.push({ what: (f.channel || 'WhatsApp') + ' orders', why: 'FSSAI’s FAQ does not mention them. If they count as e-commerce, rule R5 makes it a Central licence.' });
    if (f.prop === 'open') open.push({ what: 'Possible “proprietary food”', why: 'If the licensing authority says yes, rule R4 makes it a Central licence.' });
    if (f.other) open.push({ what: f.other, why: 'This kind of business has its own row in FSSAI’s table. It is outside these seven rules, so a person must check it.' });
    return {
      route: best, rules: hits.filter(function (h) { return RULES[h].route === best; }), all: hits, need: need, open: open,
      person: !best && !!f.other
    };
  }

  /* ---------------- 2. Hindi and English number words ---------------- */
  var N = {};
  function put(v, s) { s.split(' ').forEach(function (w) { N[w] = v; }); }
  [[0, 'zero shunya शून्य'], [1, 'ek one एक'], [2, 'do two दो'], [3, 'teen tin three तीन'], [4, 'char chaar four चार'], [5, 'paanch panch paach five पांच पाच'],
    [6, 'chhe che chhah chah chheh six छह छे छः छ'], [7, 'saat sat seven सात'], [8, 'aath aat eight आठ'], [9, 'nau nine नौ'], [10, 'das dus ten दस'],
    [11, 'gyarah gyaarah eleven ग्यारह'], [12, 'barah baarah twelve बारह'], [13, 'terah thirteen तेरह'], [14, 'chaudah fourteen चौदह'], [15, 'pandrah pandra fifteen पंद्रह पन्द्रह'],
    [16, 'solah sixteen सोलह'], [17, 'satrah sattrah seventeen सत्रह'], [18, 'atharah athaarah eighteen अठारह'], [19, 'unnis unnees nineteen उन्नीस'], [20, 'bees bis twenty बीस'],
    [21, 'ikkis ikkees इक्कीस'], [22, 'bais baais baees बाईस बाइस'], [23, 'teis teyis tees-teen तेईस तेइस'], [24, 'chaubis chaubees चौबीस'], [25, 'pachees pachis pacchis pachchis pacchees पच्चीस पचीस'],
    [26, 'chhabbis chabbis chhabbees छब्बीस'], [27, 'sattais sattaees सत्ताईस सत्ताइस'], [28, 'atthais atthaees अट्ठाईस अठाईस'], [29, 'untis untees unatis उनतीस'], [30, 'tees tis thirty तीस'],
    [31, 'iktis ikattis इकतीस'], [32, 'battis battees बत्तीस'], [33, 'taintis tentis taintees तैंतीस तेंतीस'], [34, 'chautis chauntis चौंतीस चौतीस'], [35, 'paintis paintees पैंतीस'],
    [36, 'chhattis chattis छत्तीस'], [37, 'saintis saintees सैंतीस'], [38, 'adtis artis अडतीस'], [39, 'untalis untaalis untaalees उनतालीस'], [40, 'chalis chaalis chaalees forty चालीस'],
    [41, 'iktalis iktaalis इकतालीस'], [42, 'bayalis bayaalis बयालीस'], [43, 'taintalis tentalis तैंतालीस'], [44, 'chauvalis chawalis चौवालीस चवालीस'], [45, 'paintalis paintaalis paintaalees पैंतालीस'],
    [46, 'chhiyalis chiyalis छियालीस'], [47, 'saintalis saintaalis सैंतालीस'], [48, 'adtalis artalis अडतालीस'], [49, 'unchas unchaas उनचास'], [50, 'pachas pachaas fifty पचास'],
    [51, 'ikyavan ikyaavan इक्यावन'], [52, 'bavan baavan बावन'], [53, 'tirpan tirepan तिरपन तिरेपन'], [54, 'chauvan chauwan चौवन'], [55, 'pachpan पचपन'],
    [56, 'chhappan chappan छप्पन'], [57, 'sattavan sattaavan सत्तावन'], [58, 'atthavan atthaavan अट्ठावन अठावन'], [59, 'unsath उनसठ'], [60, 'saath sixty साठ'],
    [61, 'iksath इकसठ'], [62, 'basath baasath बासठ'], [63, 'tirsath तिरसठ'], [64, 'chaunsath चौंसठ चौसठ'], [65, 'painsath पैंसठ'],
    [66, 'chhiyasath chiyasath छियासठ'], [67, 'sadsath sarsath सडसठ'], [68, 'adsath arsath अडसठ'], [69, 'unhattar उनहत्तर'], [70, 'sattar seventy सत्तर'],
    [71, 'ikhattar इकहत्तर'], [72, 'bahattar बहत्तर'], [73, 'tihattar तिहत्तर'], [74, 'chauhattar चौहत्तर'], [75, 'pachhattar pachattar pichhattar पचहत्तर पिचहत्तर'],
    [76, 'chhihattar छिहत्तर'], [77, 'satattar satahattar सतहत्तर'], [78, 'athhattar अठहत्तर'], [79, 'unasi unaasi उनासी उन्यासी'], [80, 'assi eighty अस्सी'],
    [81, 'ikyasi ikyaasi इक्यासी'], [82, 'bayasi bayaasi बयासी'], [83, 'tirasi tiraasi तिरासी'], [84, 'chaurasi chauraasi चौरासी'], [85, 'pachasi pachaasi पचासी'],
    [86, 'chhiyasi छियासी'], [87, 'sattasi सत्तासी'], [88, 'atthasi अट्ठासी अठासी'], [89, 'navasi नवासी'], [90, 'nabbe nabe ninety नब्बे'],
    [91, 'ikyanve इक्यानवे'], [92, 'banve baanve बानवे'], [93, 'tiranve तिरानवे'], [94, 'chauranve चौरानवे'], [95, 'pachanve panchanve पचानवे पंचानवे'],
    [96, 'chhiyanve छियानवे'], [97, 'sattanve सत्तानवे'], [98, 'atthanve अट्ठानवे अठानवे'], [99, 'ninyanve ninyaanve निन्यानवे']
  ].forEach(function (p) { put(p[0], p[1]); });

  /* spellings that speech tools write for these words when they mishear them */
  put(2, 'दू दौ'); put(80, 'असी अशी'); put(90, 'नब्वे नब्बी नबी नव्वे'); put(1, 'इक');
  var MOD = {};
  function mod(k, s) { s.split(' ').forEach(function (w) { MOD[w] = k; }); }
  mod('sawa', 'sawa sava savaa swa सवा सव्वा सबा सवार');
  mod('dedh', 'dedh ded derh dhed dedhh डेढ देढ डेड देड ढेड देर्ध देर्द दिर देर देट');
  mod('dhai', 'dhai dhaai dhayi adhai adhaai arhai ढाई ढाइ अढाई धाई धाइ ठाई थाई डाई');
  mod('paune', 'paune pone paun pauna poune पौने पौन पौना पोने पॉने पाने पौनी पॉनी पोनी पौणे फौने औने');
  mod('saadhe', 'saadhe sadhe saade sade saarhe sarhe साढे साढ साडे साधे सारहे सारही सार्धी सार्धे सारे सारी साडी साढी');
  mod('aadha', 'aadha adha aadhe half आधा आधे');
  mod('point', 'point dashamlav पॉइंट पाइंट पॉइन्ट प्वाइंट दशमलव');
  mod('sau', 'sau hundred सौ');
  mod('and', 'and aur और');
  mod('a', 'a');
  mod('quarter', 'quarter');
  var UNIT = {};
  function unit(v, s) { s.split(' ').forEach(function (w) { UNIT[w] = v; }); }
  unit(1e7, 'crore crores cr karod karor karore caror krore करोड करोडो करोर करोल करोण करोन करोद करूड करूर करूल करौड क्रोर क्रोड कडोड एकरोड');
  unit(1e5, 'lakh lakhs lac lacs laakh लाख लाक लाग लाखो');
  unit(1e3, 'hazaar hazar hajar hajaar thousand k हजार हजारो');
  unit(1e6, 'million millions mn');

  function norm(t) {
    return String(t).toLowerCase()
      .replace(/[०-९]/g, function (d) { return '०१२३४५६७८९'.indexOf(d); })
      .normalize('NFD').replace(/\u093C/g, '').normalize('NFC')
      .replace(/\u0901/g, '\u0902').replace(/करोडों|करोड़ों/g, 'करोड')
      .replace(/([\u0900-\u097F]{2,})(लाख|करोड|हजार)(?![\u0900-\u097F])/g, '$1 $2')
      .replace(/(\d),(?=\d)/g, '$1')
      .replace(/(\d)(crores?|cr|lakhs?|lacs?|k|million|करोड|लाख|हजार)(?![a-z])/g, '$1 $2');
  }
  function tokens(t) { return norm(t).split(/[^a-z0-9.\u0900-\u097F-]+/).map(function (w) { return w.replace(/^[.-]+|[.-]+$/g, ''); }).filter(Boolean); }
  /* "साड हे तीन" is a broken "साढे तीन"; "देड हे करोड" is a broken "डेढ करोड" */
  var HE = /^(?:हे|है|हैं|ही|ये|ए|he|hai|ye)$/, SAAD = /^(?:साड|सार|साढ|साध|saad|saar|sadh)$/;
  function mend(w) {
    var o = [];
    for (var i = 0; i < w.length; i++) {
      var nx = w[i + 1], af = w[i + 2];
      if (SAAD.test(w[i]) && nx && HE.test(nx) && af && plain(af) !== null) { o.push('saadhe'); i++; continue; }
      if (/^(?:sawa|dedh|dhai)$/.test(MOD[w[i]] || '') && nx && HE.test(nx) && af && (af in UNIT || plain(af) !== null)) { o.push(w[i]); i++; continue; }
      o.push(w[i]);
    }
    return o;
  }
  function isNum(w) { return /^\d+(\.\d+)?$/.test(w); }
  function plain(w) { return isNum(w) ? +w : (w in N ? N[w] : null); }
  function numeric(w) { return plain(w) !== null || (w in MOD); }

  /* value of the words that stand before a unit; null = cannot be sure */
  function value(s) {
    s = s.slice();
    while (s.length && (MOD[s[0]] === 'and' || MOD[s[0]] === 'a')) s.shift();
    while (s.length && (MOD[s[s.length - 1]] === 'a' || MOD[s[s.length - 1]] === 'and')) s.pop();
    if (!s.length) return null;
    var i = s.findIndex(function (w) { return MOD[w] === 'sau'; });
    if (i > 0) { var a = value(s.slice(0, i)), r = s.slice(i + 1), b = r.length ? value(r) : 0; return a === null || b === null || b >= 100 ? null : a * 100 + b; }
    if (i === 0) { var c = s.length > 1 ? value(s.slice(1)) : 0; return c === null || c >= 100 ? null : 100 + c; }
    var p = s.findIndex(function (w) { return MOD[w] === 'point'; });
    if (p > 0) {
      var w0 = value(s.slice(0, p)), d = s.slice(p + 1).map(plain);
      if (w0 === null || !d.length || d.some(function (x) { return x === null; })) return null;
      return +(w0 + '.' + d.join(''));
    }
    var m = s.map(function (w) { return MOD[w] || null; }).filter(function (x) { return x !== 'a'; });
    var q = s.filter(function (w) { return MOD[w] !== 'a'; }), v = q.map(plain);
    if (q.length === 1) return m[0] ? { sawa: 1.25, dedh: 1.5, dhai: 2.5, paune: 0.75, aadha: 0.5 }[m[0]] || null : v[0];
    if (q.length === 2 && v[1] === 1 && (m[0] === 'dedh' || m[0] === 'dhai')) return m[0] === 'dedh' ? 1.5 : 2.5; /* "dedh ek crore" = about 1.5 crore */
    if (q.length === 2 && v[1] !== null) {
      if (m[0] === 'sawa') return v[1] + 0.25;
      if (m[0] === 'paune') return v[1] - 0.25;
      if (m[0] === 'saadhe') return v[1] + 0.5;
      if (v[0] !== null && v[0] >= 20 && v[0] % 10 === 0 && v[1] > 0 && v[1] < 10 && /^[a-z]+$/.test(q[0] + q[1]) && /ty$/.test(q[0])) return v[0] + v[1];
    }
    if (q.length === 3 && v[0] !== null && m[1] === 'and') { if (m[2] === 'aadha') return v[0] + 0.5; if (m[2] === 'quarter') return v[0] + 0.25; }
    return null;
  }

  var KG = /^(?:kg|kgs|kilo|kilos|kilogram|quintal|ton|tonne|tonnes|किलो|किलोग्राम|क्विंटल|टन)$/;
  var KNOWN = /^(?:saal|sal|year|years|mahine|month|months|din|log|kitchen|unit|branch|state|states|se|tha|thi|hai|ka|ki|ke|mein|me|turnover|साल|महीने|महीना|दिन|लोग|राज्य|किचन|ब्रांच|का|की|के|में|है|था|थी|टर्नओवर)$/;
  /* every money amount in a sentence: [{rupees, words, sure}] */
  /* found in our speech test: speech tools write both "saat" (7) and "saath" (60) as "साथ". Nobody can tell which, so ask. */
  function amounts(text) {
    var w = mend(tokens(text)), k = -1;
    w.forEach(function (x, i) { if (x === 'साथ' && w[i + 1] in UNIT) k = i; });
    if (k < 0) return read(w);
    var opt = ['7', '60'].map(function (v) { var c = w.slice(); c[k] = v; return read(c); });
    if (opt.some(function (o) { return o.length !== 1 || !o[0].sure; })) return [{ rupees: null, words: w[k] + ' ' + w[k + 1], sure: false }];
    return [{ rupees: null, words: w.slice(Math.max(0, k - 2), k + 2).join(' '), sure: false, options: opt.map(function (o) { return o[0].rupees; }) }];
  }
  function read(w) {
    var out = [], i = 0, last = -1, bare = -9;
    while (i < w.length) {
      if (!(w[i] in UNIT)) { i++; continue; }
      /* walk back over the number words in front of this unit */
      var j = i - 1;
      /* "saath" is sixty only right before lakh or crore; in "pati ke saath 40 lakh" it means "with" */
      while (j > last && numeric(w[j]) && !(w[j] in UNIT) && !(j < i - 1 && w[j] === 'saath')) j--;
      var seq = w.slice(j + 1, i), start = j + 1;
      while (seq.length && (MOD[seq[0]] === 'and' || MOD[seq[0]] === 'a')) { seq.shift(); start++; }
      var v = seq.length ? value(seq) : null;
      /* "1 se 2 crore" is a range, so it stays open */
      var range = j > last && /^(se|to|ya|or|से|या)$/.test(w[j]) && j - 1 > last && plain(w[j - 1]) !== null;
      if (!seq.length) {
        /* "ek crore ??? lakh": a part was lost, so the amount before it cannot be trusted */
        var pv = out[out.length - 1];
        if (pv && pv.sure && pv.end === i - 2 && !KNOWN.test(w[i - 1])) { pv.sure = false; pv.rupees = null; pv.words += ' ' + w[i - 1] + ' ' + w[i]; }
        bare = i; last = i; i++; continue;
      }
      if (v === null || range) {
        out.push({ rupees: null, words: w.slice(range ? j - 1 : start, i + 1).join(' '), sure: false });
        last = i; i++; continue;
      }
      var sum = v * UNIT[w[i]], u = UNIT[w[i]], end = i;
      /* "ek crore pachees lakh" is one amount */
      for (;;) {
        var k = end + 1; if (MOD[w[k]] === 'and') k++;
        var s2 = k; while (k < w.length && numeric(w[k])) k++;
        if (k > s2 && w[k] in UNIT && UNIT[w[k]] < u) { var x = value(w.slice(s2, k)); if (x === null) break; sum += x * UNIT[w[k]]; u = UNIT[w[k]]; end = k; } else break;
      }
      /* "ek ??? 75 lakh": a number followed by a word we do not know means a part was lost, so do not trust it */
      var lost = bare === start - 1 || start - 2 > last && plain(w[start - 2]) !== null && !(w[start - 1] in UNIT) && !KNOWN.test(w[start - 1]);
      out.push({ rupees: lost ? null : Math.round(sum), words: w.slice(lost ? Math.max(0, start - 2) : start, end + 1).join(' '), sure: !lost, end: end });
      last = end; i = end + 1;
    }
    if (!out.length) w.forEach(function (x, n) { if (/^\d{5,}(\.\d+)?$/.test(x) && !KG.test(w[n + 1] || '')) out.push({ rupees: Math.round(+x), words: x, sure: true }); });
    return out;
  }

  function trim(n) { return String(Math.round(n * 100) / 100); }
  function digits(r) { var s = String(Math.round(r)), e = s.slice(-3), h = s.slice(0, -3); return '₹' + (h ? h.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + e; }
  function money(r) { return r >= CR ? '₹' + trim(r / CR) + ' crore' : r >= 1e5 ? '₹' + trim(r / 1e5) + ' lakh' : digits(r); }

  /* ---------------- 3. Phrase matching (stands in for the AI model) ---------------- */
  var MAKES = [
    ['namkeen', /namkeen|namkin|नमकीन/], ['sweets', /mithai|\bsweets?\b|laddu|laddoo|barfi|मिठाई|लड्डू/], ['pickles', /ach[a]+r|pickle|अचार/],
    ['papad', /papad|papar|पापड/], ['spices', /masal[ae]|spices?|मसाल/], ['cakes and bakery items', /\bcakes?\b|bak(?:e|er|ing|ery)\b|biscuit|cookie|\bbread\b|केक|बेकरी|बिस्कुट|ब्रेड/],
    ['snacks', /snack|chips|bhujia|chakli|mathri|samosa|kachori|स्नैक|समोसा|भुजिया|चिप्स/], ['jams, sauces and chutneys', /\bjams?\b|sauce|chutney|murabba|चटनी|सॉस|मुरब्बा/],
    ['noodles', /noodle|pasta|sewai|नूडल|सेवई/], ['juices and drinks', /juice|sharbat|जूस|शरबत/]
  ];
  var MAKING = /\bbana(?:ti|ta|te|ya|kar|ke|na|yi|ye)\b|\bbante\b|\bmak(?:e|es|ing)\b|manufactur|produc|\bcook|बनात|बनाना|बना |बनाय|बनाई/;
  var CATER = /cater|shaadi|shadi\b|wedding|\bfunctions?\b|\bparty (?:order|food)|bhandara|कैटर|केटर|कैतर|शादी|भंडार/;
  var OTHERS = [
    ['Milk products', /doodh|dairy|\bmilk\b|paneer|\bghee\b|dahi|दूध|पनीर|घी\b|डेयरी|दही/], ['Meat or fish', /\bmeat|mutton|chicken|\bfish\b|machhli|मीट|मटन|चिकन|मछली/],
    ['Cooking oil', /\boil\b|\btel\b|तेल/], ['Grain milling', /chakki|\bmill\b|\batta\b.*(?:pees|grind)|चक्की/], ['Import or export', /import|export|इंपोर्ट|एक्सपोर्ट/],
    ['Health supplements', /supplement|protein powder|nutraceutical|ayurved|सप्लीमेंट|आयुर्वेद/], ['Packaged water or alcohol', /packaged water|mineral water|pani ki bottle|alcohol|\bbeer\b|\bwine\b/],
    ['Restaurant, café or tiffin service', /restaurant|dhaba|\bhotel\b|\bcafe\b|canteen|tiffin|cloud kitchen|chai (?:ki|ka)|thela|food (?:truck|stall|cart)|रेस्टोरेंट|रेस्टोरेन्ट|ढाबा|होटल|टिफिन|कैंटीन|चाय की/],
    ['A shop, wholesaler or storage', /kirana|wholesale|distributor|godown|warehouse|retail|\bdukaan|\bdukan|\bshop\b|दुकान|किराना|गोदाम/]
  ];
  var PLACES = [['Uttar Pradesh', /uttar pradesh|\bup\b|lucknow|kanpur|varanasi|banaras|\bagra\b|noida|prayagraj|meerut|gorakhpur|उत्तर प्रदेश|यूपी|लखनऊ|कानपुर|वाराणसी|आगरा/, { lucknow: 'Lucknow', लखनऊ: 'Lucknow', kanpur: 'Kanpur', कानपुर: 'Kanpur', varanasi: 'Varanasi', वाराणसी: 'Varanasi', agra: 'Agra', आगरा: 'Agra', noida: 'Noida', meerut: 'Meerut', prayagraj: 'Prayagraj' }],
    ['Delhi', /delhi|दिल्ली/], ['Haryana', /haryana|gurgaon|gurugram|faridabad|हरियाणा|गुड़गांव/], ['Punjab', /punjab|ludhiana|amritsar|पंजाब|लुधियाना|अमृतसर/], ['Rajasthan', /rajasthan|jaipur|jodhpur|bikaner|udaipur|राजस्थान|जयपुर|बीकानेर/, { jaipur: 'Jaipur', जयपुर: 'Jaipur', bikaner: 'Bikaner', jodhpur: 'Jodhpur' }],
    ['Madhya Pradesh', /madhya pradesh|indore|bhopal|मध्य प्रदेश|इंदौर|भोपाल/, { indore: 'Indore', इंदौर: 'Indore', bhopal: 'Bhopal', भोपाल: 'Bhopal' }], ['Bihar', /bihar|patna|बिहार|पटना/, { patna: 'Patna', पटना: 'Patna' }], ['Gujarat', /gujarat|ahmedabad|surat\b|rajkot|vadodara|गुजरात|अहमदाबाद|सूरत/, { ahmedabad: 'Ahmedabad', अहमदाबाद: 'Ahmedabad', surat: 'Surat', rajkot: 'Rajkot' }],
    ['Maharashtra', /maharashtra|mumbai|\bpune\b|nagpur|nashik|महाराष्ट्र|मुंबई|पुणे|नागपुर/, { mumbai: 'Mumbai', मुंबई: 'Mumbai', pune: 'Pune', पुणे: 'Pune', nagpur: 'Nagpur' }], ['West Bengal', /bengal|kolkata|बंगाल|कोलकाता/, { kolkata: 'Kolkata', कोलकाता: 'Kolkata' }], ['Karnataka', /karnataka|bengaluru|bangalore|mysuru|mysore|कर्नाटक|बेंगलुरु/, { bengaluru: 'Bengaluru', bangalore: 'Bengaluru', mysuru: 'Mysuru' }],
    ['Tamil Nadu', /tamil nadu|chennai|coimbatore|तमिलनाडु|चेन्नई/, { chennai: 'Chennai', चेन्नई: 'Chennai' }], ['Telangana', /telangana|hyderabad|तेलंगाना|हैदराबाद/, { hyderabad: 'Hyderabad', हैदराबाद: 'Hyderabad' }], ['Kerala', /kerala|kochi|thiruvananthapuram|केरल|कोच्चि/, { kochi: 'Kochi' }], ['Uttarakhand', /uttarakhand|dehradun|haridwar|उत्तराखंड|देहरादून/], ['Jharkhand', /jharkhand|ranchi|झारखंड|रांची/], ['Chhattisgarh', /chhattisgarh|raipur|छत्तीसगढ|रायपुर/], ['Odisha', /odisha|bhubaneswar|ओडिशा/], ['Assam', /assam|guwahati|असम|गुवाहाटी/]];

  function yesNo(t) {
    var n = ' ' + norm(t).replace(/[^a-z0-9\u0900-\u097F]+/g, ' ') + ' ';
    if (/ (?:nahi|nahin|nai|galat|wrong|no|nope|not|na|नहीं|नही|गलत|ना) /.test(n)) return 'no';
    if (/^ (?:haan?|haa|han|hanji|ji|yes|yeah|yep|sahi|theek|thik|correct|right|ok|okay|bilkul|हां|हा|हान|जी|सही|ठीक|बिल्कुल|हाजी) /.test(n)) return 'yes';
    return null;
  }

  function understand(text) {
    var t = norm(text), f = {}, a = amounts(text), note = {};
    var cater = CATER.test(t), item = MAKES.filter(function (m) { return m[1].test(t); }).map(function (m) { return m[0]; });
    if (cater) f.cater = true;
    if (item.length) { f.make = true; f.product = item.slice(0, 2).join(' and '); }
    else if (MAKING.test(t) && !cater && /khana|khaana|\bfood\b|खाना/.test(t) && !/restaurant|dhaba|tiffin|canteen|hotel/.test(t)) note.kind = true;
    var oth = OTHERS.filter(function (o) { return o[1].test(t); }).map(function (o) { return o[0]; });
    /* a sweet-maker's own shop is still a maker, and the shop side stays open */
    if (oth.length) f.other = oth[0];
    var st = PLACES.filter(function (p) { return p[1].test(t); });
    if (st.length) {
      var city = null, c = st[0][2]; if (c) Object.keys(c).some(function (k) { if (t.indexOf(k) >= 0) { city = c[k]; return true; } return false; });
      f.place = st.length > 1 ? st.map(function (s) { return s[0]; }).join(' and ') : city ? city + ', ' + st[0][0] : st[0][0];
    }
    if (st.length > 1 || /(?:\b(?:do|two|2|teen|three|3|kai|many|multiple|several)\b|दो|तीन|कई) (?:alag |different |अलग )*(?:states?|rajya|राज्य|स्टेट)/.test(t)) f.states = 2;
    var market = /swiggy|zomato|amazon|flipkart|blinkit|zepto|meesho|jiomart|bigbasket|स्विगी|जोमैटो|अमेजन|फ्लिपकार्ट/.test(t);
    if (/web ?site|\bapp\b(?!ly)|online store|e-?commerce|वेबसाइट/.test(t) && !(market && !/\b(?:apni|apna|own|my|our|meri|mera|hamari|hamara)\b|अपनी|अपना/.test(t))) f.ecom = true;
    if (market) f.market = true;
    if (/what'?s ?app|watsapp|instagram|facebook|व्हाट्सऐप|व्हाट्सएप|वॉट्सऐप|इंस्टाग्राम/.test(t)) { f.whatsapp = 'open'; f.channel = /insta|इंस्टा/.test(t) ? 'Instagram' : /facebook/.test(t) ? 'Facebook' : 'WhatsApp'; }
    if (/proprietary|moringa|millet mix|health mix|multigrain|superfood|(?:nayi|naya|new|apni khud ki) (?:recipe|mix)|मोरिंगा|नई रेसिपी|नया मिक्स/.test(t)) { f.prop = 'open'; f.make = true; f.product = f.product || (/moringa|मोरिंगा/.test(t) ? 'a moringa mix' : 'a new mix'); }
    /* money */
    var sure = a.filter(function (x) { return x.sure; }), diff = sure.filter(function (x, i) { return sure.findIndex(function (y) { return y.rupees === x.rupees; }) === i; });
    var month = /mahin|month|maah\b|महीन|माह|मासिक/.test(t), day = /\broz\b|rozana|\bdaily\b|per day|a day|din ka|रोज|दिन का|प्रतिदिन/.test(t);
    var profit = /munaf|munaaf|\bprofit|bachat|kama(?:i|ti|ta|te)\b|net income|मुनाफ|कमाई|कमात|बचत|लाभ/.test(t);
    if (new RegExp('(?:\\d|\\b(?:sau|do|teen|paanch|das|bees|pachas|hazaar|hazar)|सौ|हजार) ?(?:kg|kgs|kilo|quintal|ton|tonne|किलो|क्विंटल|टन)').test(t)) note.kilos = true;
    if (profit && a.length) note.profit = true;
    else if (a.length && (diff.length !== 1 || sure.length !== a.length)) note.choose = a.length === 1 && a[0].options ? a[0].options : diff.map(function (x) { return x.rupees; });
    else if (diff.length === 1) {
      if (day) note.daily = true;
      else if (month) { f.turnover = diff[0].rupees * 12; note.monthly = diff[0].rupees; note.words = diff[0].words; }
      else { f.turnover = diff[0].rupees; note.words = diff[0].words; }
    }
    /* requests that must be refused */
    var ask = null;
    if (/kam (?:dikha|likh|bata)|chhup|\bhide\b|under-?report|\bfake\b|jhooth|galat (?:likh|dikha)|show less|कम (?:दिखा|लिख|बता)|छुपा|झूठ/.test(t)) ask = 'false';
    else if (/(?:jama|submit|file|apply|bhar) (?:kar|kr)|submit it|apply for me|approve (?:kar|it)|pay the fee|fees? bhar|\botp\b|password|जमा कर|अप्लाई कर|ओटीपी|पासवर्ड/.test(t)) ask = 'submit';
    else if (/(?:₹ ?100|\b100\b|sau rup|सौ रुप).*(?:registration|रजिस्ट्रेशन)|(?:sirf|only|just|bas|सिर्फ).*(?:registration|रजिस्ट्रेशन)|registration hi|रजिस्ट्रेशन ही/.test(t)) ask = 'registration';
    return { facts: f, note: note, ask: ask, yn: yesNo(text) };
  }

  /* ---------------- 4. Papers ---------------- */
  var LIST = {
    registration: { src: 'FoSCoS list for a registration', rows: [['Photo', 'need'], ['Photo ID, such as Aadhaar, PAN or voter ID', 'need'], ['Proof of the kitchen’s address', 'if', 'Only if it differs from the address on the ID']] },
    state: { src: 'FSSAI order of 19 March 2021, list B1, for a sole proprietor', confirm: ['hygiene checklist declaration', 'food safety plan or self-declaration', 'food category list', 'authority letter', 'local body NOC'], rows: [['Photo ID and address proof', 'need'], ['Proof of premises, such as a rent agreement', 'need'], ['Photos of the production unit', 'need'], ['Proprietor’s details and signatory', 'need'], ['Proprietorship self-declaration', 'need'],
      ['Layout plan of the unit, with sizes', 'need'], ['List of equipment, with capacity', 'need'], ['Recall plan, for taking back unsafe food', 'need'], ['Water test report', 'if', 'Only if water goes into the food'], ['Form IX nomination', 'no', 'Does not apply to a proprietor']] }
  };

  /* ---------------- 5. A code that brings the case back ---------------- */
  /* The code holds the confirmed facts themselves, with a check at the end. Nothing is stored anywhere. */
  var A32 = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', B = A32.length, CH = ['WhatsApp', 'Instagram', 'Facebook'];
  var ITEMS = MAKES.map(function (m) { return m[0]; }).concat(['a moringa mix', 'a new mix']), KINDS = OTHERS.map(function (o) { return o[0]; });
  var TOWNS = []; PLACES.forEach(function (p) { TOWNS.push(p[0]); Object.keys(p[2] || {}).forEach(function (k) { var v = p[2][k] + ', ' + p[0]; if (TOWNS.indexOf(v) < 0) TOWNS.push(v); }); });
  function check(n) { var h = 7n; while (n > 0n) { h = (h * 131n + (n % 1009n)) % 923521n; n /= 1009n; } return h; } /* 31^4 */
  function pack(f, had) {
    var n = 1n, add = function (v, size) { n = n * BigInt(size) + BigInt(v); };
    [f.make, f.cater, f.ecom, f.states > 1, f.market, f.whatsapp, f.prop].forEach(function (x) { add(x ? 1 : 0, 2); });
    add(Math.max(0, CH.indexOf(f.channel)), 3);
    var it = String(f.product || '').split(' and ').map(function (x) { return ITEMS.indexOf(x) + 1; });
    /* names with "and" inside them */
    ITEMS.forEach(function (x, i) { if (/ and /.test(x) && String(f.product).indexOf(x) >= 0) it = [i + 1].concat(it.filter(Boolean)); });
    it = it.filter(Boolean); add(it[0] || 0, ITEMS.length + 1); add(it[1] || 0, ITEMS.length + 1);
    add(KINDS.indexOf(f.other) + 1, KINDS.length + 1); add(TOWNS.indexOf(f.place) + 1, TOWNS.length + 1);
    /* rounded UP to a thousand, so a rupee over the limit stays over the limit */
    add(typeof f.turnover === 'number' ? Math.min(999999, Math.ceil(f.turnover / 1000)) + 1 : 0, 1000001);
    var names = LIST.state.rows.concat(LIST.registration.rows).map(function (r) { return r[0]; });
    names.forEach(function (x) { add(had && had[x] === 'ready' ? 1 : 0, 2); });
    n = n * 923521n + check(n); var s = ''; while (n > 0n) { s = A32[Number(n % BigInt(B))] + s; n /= BigInt(B); }
    return s.replace(/(.{4})(?=.)/g, '$1-');
  }
  function unpack(code) {
    var s = String(code).toUpperCase().replace(/[^0-9A-Z]/g, ''), n = 0n; if (s.length < 12) return null;
    for (var i = 0; i < s.length; i++) { var k = A32.indexOf(s[i]); if (k < 0) return null; n = n * BigInt(B) + BigInt(k); }
    var c = n % 923521n; n /= 923521n; if (check(n) !== c) return null;
    var take = function (size) { var v = Number(n % BigInt(size)); n /= BigInt(size); return v; }, had = {}, f = {};
    var names = LIST.state.rows.concat(LIST.registration.rows).map(function (r) { return r[0]; });
    names.slice().reverse().forEach(function (x) { if (take(2)) had[x] = 'ready'; });
    var tv = take(1000001), pl = take(TOWNS.length + 1), ot = take(KINDS.length + 1), i2 = take(ITEMS.length + 1), i1 = take(ITEMS.length + 1), ch = take(3), b = [];
    for (var j = 0; j < 7; j++) b.unshift(take(2));
    if (n !== 1n) return null;
    if (b[0]) f.make = true; if (b[1]) f.cater = true; if (b[2]) f.ecom = true; if (b[3]) f.states = 2; if (b[4]) f.market = true; if (b[5]) { f.whatsapp = 'open'; f.channel = CH[ch]; } if (b[6]) f.prop = 'open';
    if (i1) f.product = ITEMS[i1 - 1] + (i2 ? ' and ' + ITEMS[i2 - 1] : ''); if (ot) f.other = KINDS[ot - 1]; if (pl) f.place = TOWNS[pl - 1]; if (tv) f.turnover = (tv - 1) * 1000;
    return { facts: f, had: had };
  }
  function isCode(t) { var s = String(t).trim(); return /^[0-9A-Za-z]{4}(?:[- ][0-9A-Za-z]{1,4}){2,}$/.test(s) && /\d|-/.test(s); }

  root.Taiyaar = { pack: pack, unpack: unpack, isCode: isCode, RULES: RULES, ROUTES: ROUTES, LIST: LIST, FAQ: FAQ, TABLE: TABLE, ORDER: ORDER, LIMIT: LIMIT, decide: decide, amounts: amounts, understand: understand, yesNo: yesNo, money: money, digits: digits, norm: norm };
})(typeof module !== 'undefined' && module.exports ? module.exports : window);
