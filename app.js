/* TAIYAAR demo page. The rules and number words are in engine.js, the spoken lines in lines.js. */
{
const T = window.Taiyaar, L = window.LINES, $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CR = 1e7, wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Meena's story ---------- */
const READY = ['Photo ID and address proof', 'Proof of premises, such as a rent agreement', 'Photos of the production unit', 'Proprietor’s details and signatory', 'Proprietorship self-declaration'];
const STEPS = [
  { id: 's01', ch: 0, pend: { make: true, product: 'namkeen', place: 'Lucknow, Uttar Pradesh' } },
  { id: 's02', ch: 0 },
  { id: 's03', ch: 0, pend: { turnover: 1.25 * CR } },
  { id: 's04', ch: 0, range: 1.25 * CR, log: 'Read back: makes namkeen, turnover ₹1,25,00,000' },
  { id: 's05', ch: 0, yes: 'Meena confirmed: makes namkeen, ₹1,25,00,000 a year' },
  { id: 's06', ch: 0, rule: true },
  { id: 's07', ch: 1, pend: { cater: true } },
  { id: 's08', ch: 1, log: 'Read back: also caters for weddings' },
  { id: 's09', ch: 1, yes: 'Meena confirmed: also caters for weddings' },
  { id: 's10', ch: 1, rule: true },
  { id: 's11', ch: 2, tab: 'papers' },
  { id: 's12', ch: 2, tab: 'papers', set: { water: true }, log: 'Water goes into the food, so a water test report is needed' },
  { id: 's13', ch: 2, tab: 'papers' },
  { id: 'photos', ch: 2, tab: 'papers', photos: true, bubble: { me: true, lat: 'Meena sends six photos', en: 'One of them is blurred.', shots: true }, log: 'Six photos received: five clear, one blurred' },
  { id: 's14', ch: 2, tab: 'papers' },
  { id: 'sales', ch: 3, tab: 'case', bubble: { me: true, lat: 'Meena sends last year’s sales paper', en: 'It shows ₹1,80,00,000.', page: 1 }, conflict: [1.25 * CR, 1.8 * CR], log: 'Sales paper shows ₹1,80,00,000. Meena said ₹1,25,00,000' },
  { id: 'c01', ch: 3, tab: 'case', log: 'Conflict: asked Meena which figure is right' },
  { id: 'c02', ch: 3, tab: 'case', settle: 1.8 * CR, log: 'Meena chose the paper, ₹1,80,00,000. Both figures stay in this log' },
  { id: 'c03', ch: 3, tab: 'case', range: 1.8 * CR, rule: true },
  { id: 's15', ch: 4, tab: 'case', set: { whatsapp: 'open' } },
  { id: 's16', ch: 4, tab: 'case', log: 'WhatsApp orders: FAQ is silent, left open' },
  { id: 's17', ch: 5, tab: 'case' },
  { id: 's18', ch: 5, tab: 'case', refuse: true, log: 'Refused: ₹100 registration. R3 has no registration row for caterers' },
  { id: 's19', ch: 6, tab: 'case', set: { prop: 'open' } },
  { id: 's20', ch: 6, tab: 'case', log: 'Moringa-bajra mix: question written for the licensing authority' },
  { id: 's21', ch: 6, tab: 'file' }
];
const CHAPTERS = ['Start', '1 Changed', '2 Missing', '+ Conflict', '3 Ambiguous', '4 Not met', '5 Authority'];

const S = { mode: 'story', step: 6, tab: 'case', sound: true, playing: false, tr: null };
const fresh = () => ({ f: {}, p: null, note: {}, tries: 0, miss: 0, chat: [], log: [], had: {}, was: null, refused: null, pick: null, asked: null, hold: null, fix: false, menu: false, where: false, last: null, next: null, person: false });
S.tr = fresh();

const ruleLine = (d) => d.rules.map((r) => r + ', ' + T.RULES[r].src).join('; ');
function storyCase(n) {
  const c = { f: {}, p: null, had: {}, log: [], was: null, refused: null, photos: false, story: true };
  let last = null;
  STEPS.slice(0, n).forEach((k) => {
    c.refused = null;
    if (k.pend) c.p = { ...(c.p || {}), ...k.pend };
    if (k.yes) { Object.assign(c.f, c.p); c.p = null; c.log.push(k.yes); }
    if (k.set) Object.assign(c.f, k.set);
    if (k.photos) c.photos = true;
    if (k.conflict) c.conflict = k.conflict;
    if (k.settle) { c.f.turnover = k.settle; c.conflict = null; }
    if (k.refuse) c.refused = 'A ₹100 registration is not possible here. Caterers have no registration row in FSSAI’s table (R3, page 7).';
    if (k.log) c.log.push(k.log);
    const d = T.decide(c.f);
    if (d.route !== last) { if (last) c.was = last; last = d.route; }
    if (k.rule) c.log.push('Rule ' + ruleLine(d) + ': ' + T.ROUTES[d.route].name);
  });
  if (c.photos) { READY.forEach((r) => { c.had[r] = 'ready'; }); c.had['Water test report'] = 'blurred'; }
  return c;
}
const current = () => S.mode === 'story' ? storyCase(S.step) : { ...S.tr, story: false };

/* ---------- route line ---------- */
function drawRoute(c) {
  const d = T.decide(c.f), y = { registration: 16.5, state: 50, central: 83.5 };
  const may = d.route && d.route !== 'central' && d.open.some((o) => /Central/.test(o.why));
  Object.keys(T.ROUTES).forEach((k) => {
    const cls = k === d.route ? 'on' : k === 'central' && may ? 'may' : '';
    $('p-' + k).setAttribute('class', cls); $('st-' + k).className = cls;
    $('st-' + k).setAttribute('aria-current', k === d.route ? 'true' : 'false');
  });
  $('cart').style.left = d.route ? '100%' : '8%'; $('cart').style.top = (d.route ? y[d.route] : 50) + '%';
  return d;
}

/* ---------- case screen ---------- */
const WHO = (c) => c.story ? 'her' : 'your';
function factRows(c) {
  const rows = [], add = (k, v, st) => rows.push([k, v, st]);
  const one = (f, st) => {
    const w = [f.make && 'Makes ' + (f.product || 'food'), f.cater && (f.make ? 'caters for events' : 'Caters for events')].filter(Boolean).join(', and ');
    if (w) add('Work', w, st);
    if (f.place) add('Place', f.place, st);
    if (typeof f.turnover === 'number' && c.conflict && f === c.f) add('Turnover', T.money(c.conflict[0]) + ' said, ' + T.money(c.conflict[1]) + ' on paper', 'clash');
    else if (typeof f.turnover === 'number') add('Turnover', T.money(f.turnover) + (f.turnover >= 1e5 ? ' (' + T.digits(f.turnover) + ')' : ''), st);
    if (f.states > 1) add('States', 'Has premises in two or more States', st);
    if (f.states === 1) add('States', 'Works in one State only', st);
    if (f.cater === false) add('Catering', 'Does not cater for events', st);
    if (f.ecom) add('Website', 'Sells on ' + (c.story ? 'her' : 'your') + ' own website', st);
    if (f.ecom === false) add('Website', 'No website of your own', st);
    if (f.market === false) add('Marketplace', 'Not on a delivery or shopping app', st);
    if (f.market) add('Marketplace', 'Sells on a delivery or shopping app. FAQ 133 leaves this out of the e-commerce licence', st);
  };
  one(c.f, 'ok'); if (c.p) one(c.p, 'wait'); if (c.hold) one(c.hold, 'hold');
  if (c.f.kilos) add('Daily kilos', 'Not a test since 1 April 2026', 'ok');
  if (c.f.water) add('Water', 'Goes into the food', 'ok');
  if (c.f.whatsapp) add('Orders', 'Also on ' + (c.f.channel || 'WhatsApp'), 'open');
  if (c.f.online) add('Online', 'Sells online. Where is not clear yet', 'open');
  if (c.f.prop === 'open') add('New product', c.story ? 'Moringa-bajra mix' : 'A new mix or recipe', 'open');
  if (c.f.other) add('Also', c.f.other, 'open');
  return rows;
}
const LAB = { ok: '<span class="ok">Confirmed</span>', wait: '<span class="wait">Waiting for yes</span>', hold: '<span class="wait">Not confirmed</span>', open: '<span class="wait">Open</span>', clash: '<span class="wait">Which one?</span>' };
/* prices: FoSCoS FAQ 101 and the Mitra website, read on 25 December 2026 */
const MITRA = '<p class="why">FSSAI also trains helpers, called Food Safety Mitras. They charge ₹100 for a registration and ₹500 for a licence. <a href="https://mitra.fssai.gov.in/" target="_blank" rel="noopener">Find one near you</a></p>';
function viewCase(c, d) {
  let h = '<h3>' + (c.story ? 'Her route' : 'Your route') + '</h3>';
  if (d.route) {
    const r = T.ROUTES[d.route];
    h += '<div class="big">' + (c.was && c.was !== d.route ? '<s>' + T.ROUTES[c.was].name + '</s>' : '') + r.name + '</div><p><b>' + r.form + ', ' + r.fee + ' a year' + (d.route === 'central' ? ', plus 18% GST' : '') + '</b>' + (d.open.length || c.conflict ? ' <span class="pill s-depends">Provisional</span>' : '') + '</p>';
    d.rules.forEach((k) => { const q = T.RULES[k]; h += '<p class="why">Rule ' + k + ': ' + esc(q.if.charAt(0).toLowerCase() + q.if.slice(1)) + '. <a href="' + q.url + '" target="_blank" rel="noopener">' + q.src + '</a></p>'; });
    if (d.route === 'central' && d.rules.includes('R6')) h += '<p class="why">This one is for the head office. Each site needs its own approval too.</p>';
  } else if (d.person) h += '<div class="big">With a person</div><p class="why">These seven rules do not cover it, so TAIYAAR does not guess.</p>' + MITRA;
  else if (c.person) h += '<div class="big">With a person</div><p class="why">It is still unclear, so TAIYAAR does not guess. You can also try again here.</p>' + MITRA;
  else h += '<div class="big">Not decided yet</div><p class="why">' + (c.p ? 'Waiting for a yes to the facts below.' : c.fix ? 'One of the facts below is wrong. TAIYAAR asks which one, and keeps the rest.' : c.hold ? 'The facts below are kept. TAIYAAR asks only for the part that was wrong.' : d.need === 'turnover' ? 'The yearly turnover is missing.' : 'TAIYAAR needs to know the work first.') + '</p>';
  if (c.was && d.route && c.was !== d.route && d.route !== 'central' && c.was !== 'central') {
    const a = T.ROUTES[c.was], z = T.ROUTES[d.route], n = { registration: 'up to 3', state: '10' };
    h += '<div class="delta"><div><small>Form</small>' + a.form.slice(5) + ' → ' + z.form.slice(5) + '</div><div><small>Fee a year</small>' + a.fee + ' → ' + z.fee + '</div><div><small>Papers</small>' + n[c.was] + ' → ' + n[d.route] + '</div></div>';
  }
  if (c.conflict) h += '<div class="open"><b>Two figures do not match.</b> TAIYAAR asks which one is right. It never picks one itself.</div>';
  if (c.refused) h += '<div class="no"><b>Not possible.</b> ' + esc(c.refused) + '</div>';
  const rows = factRows(c);
  if (rows.length) h += '<h3>What ' + (c.story ? 'she' : 'you') + ' said</h3><dl class="facts">' + rows.map((r) => '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd><dd>' + LAB[r[2]] + '</dd>').join('') + '</dl>';
  if (d.open.length) h += '<h3>Open points, for a person</h3>' + d.open.map((o) => '<div class="open"><b>' + esc(o.what) + '</b><br>' + esc(o.why) + '</div>').join('');
  return h;
}
function paperRows(c, d) {
  if (!d.route || d.route === 'central' || !c.f.make) return null;
  const list = T.LIST[d.route], out = list.rows.map((r) => {
    let st = c.had[r[0]] || (r[1] === 'need' ? (c.photos ? 'missing' : 'need') : r[1] === 'no' ? 'not' : 'depends'), sm = r[2] || '';
    if (r[0] === 'Water test report' && c.f.water && st === 'depends') st = 'need';
    if (r[0] === 'Water test report' && c.f.water) sm = 'Needed, because water goes into the food. For municipal water, a commercial water bill is enough';
    return [r[0], st, sm];
  });
  if (c.f.prop === 'open' && d.route === 'state') out.push(['Recipe sheet', 'open', 'Only for a “proprietary food”. The authority must say']);
  return { src: list.src, rows: out, form: list.form || [], extra: list.extra || '', confirm: list.confirm || [] };
}
const CAM = '<svg width="20" height="17" viewBox="0 0 20 17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" d="M1.500 4.500h4l1.500-2.500h6l1.500 2.500h4v11h-17z"/><circle cx="10" cy="9.500" r="3" fill="none" stroke="currentColor" stroke-width="1.800"/></svg>';
const PST = { ready: 'Ready', missing: 'Missing', blurred: 'Blurred', need: 'Needed', depends: 'Depends', not: 'Not needed', open: 'Open' };
function viewPapers(c, d) {
  const p = paperRows(c, d);
  if (!p) return '<h3>Papers</h3><p>' + (!d.route ? 'The paper list appears once the route is known.' : d.route === 'central' ? 'The paper list for a Central licence is not in this demo yet.' : 'The paper list for caterers who do not make packed food is not in this demo yet.') + '</p>';
  const got = p.rows.filter((r) => r[1] === 'ready').length, left = p.rows.filter((r) => /missing|blurred|need/.test(r[1])).length;
  return '<h3>Papers for ' + (c.story ? 'her ' : 'your ') + T.ROUTES[d.route].name.replace('Reg', 'reg') + '</h3><div class="big">' + (got ? got + ' ready, ' + left + ' to get' : left + ' papers needed') + '</div>' +
    '<div style="margin-top:10px">' + p.rows.map((r) => '<div class="paper"><b>' + esc(r[0]) + '</b>' + (!c.story && /need|ready|depends|blurred/.test(r[1]) ? '<span class="two-b"><button type="button" class="cam" data-cam="' + esc(r[0]) + '" aria-label="Check a photo of: ' + esc(r[0]) + '">' + CAM + '</button><button type="button" class="pill s-' + r[1] + '" data-paper="' + esc(r[0]) + '">' + PST[r[1]] + '</button></span>' : '<span class="pill s-' + r[1] + '">' + PST[r[1]] + '</span>') + (r[2] ? '<small>' + esc(r[2]) + '</small>' : '') + '</div>').join('') + '</div>' +
    (p.form.length ? '<div class="open"><b>Also needed with the form:</b> ' + p.form.join(', and ') + '. ' + (c.story ? 'She adds' : 'You add') + ' these on FoSCoS. TAIYAAR never asks for the number.' + (p.extra ? ' ' + p.extra : '') + '</div>' : '') +
    (p.confirm.length ? '<div class="open"><b>' + p.confirm.length + ' more to confirm on FoSCoS:</b> ' + p.confirm.join(', ') + '. The regulations and the FoSCoS help page name them. The 2021 order does not ask a food maker for them.</div>' : '') +
    (c.story ? '' : '<p style="margin-top:10px"><b>Tap a paper when you have it</b>, or press the camera to check a photo for blur. The photo stays on this device.</p>' + (S.shot ? '<div class="open">' + esc(S.shot) + '</div>' : '')) + '<p class="why" style="margin-top:10px">Source: ' + p.src + '.</p>';
}
function viewFile(c, d) {
  if (!d.route) return '<h3>Readiness file</h3><p>The file fills in as facts are confirmed.</p>';
  const r = T.ROUTES[d.route], p = paperRows(c, d), miss = p ? p.rows.filter((x) => /missing|blurred|need/.test(x[1])).length : null, ok = p ? p.rows.filter((x) => x[1] === 'ready').length : null;
  const b = '<dd class="blank">not confirmed yet</dd>', work = [c.f.make && 'General manufacturing', c.f.cater && 'Caterer', c.f.ecom && 'E-commerce', c.f.states > 1 && 'Head office'].filter(Boolean).join('; ');
  let h = '<div class="sheet" style="margin-top:0"><h3>Readiness summary <span class="pill s-depends">' + (d.open.length ? 'Provisional' : 'Route found') + '</span></h3><dl><dt>Route</dt><dd>' + r.name + ', ' + r.form + '</dd><dt>Why</dt><dd>Rule ' + ruleLine(d) + '</dd><dt>Papers</dt><dd>' + (p ? ok + ' ready, ' + miss + ' to get' + (p.confirm.length ? ', ' + p.confirm.length + ' to confirm' : '') : 'List not in this demo') + '</dd><dt>Validity</dt><dd>No expiry, if the yearly fee and returns are on time</dd><dt>Open points</dt><dd>' + (d.open.length ? d.open.map((o, i) => esc(i ? o.what.replace(/^[A-Z](?=[a-z]+ )/, (x) => x.toLowerCase()) : o.what)).join('; ') : 'None') + '</dd></dl></div>';
  h += '<div class="sheet"><h3>Mock ' + r.form + ' <span class="pill s-missing">Draft, not submitted</span></h3><dl><dt>Kind of business</dt>' + (work ? '<dd>' + work + '</dd>' : b) + '<dt>Applicant</dt>' + (c.story ? '<dd>Meena Verma (fictional)</dd>' : '<dd class="blank">you fill this in</dd>') + '<dt>Place</dt>' + (c.f.place ? '<dd>' + esc(c.f.place) + '</dd>' : b) + '<dt>Turnover</dt>' + (typeof c.f.turnover === 'number' ? '<dd>' + T.digits(c.f.turnover) + '</dd>' : b) + (c.story ? '<dt>Food category</dt><dd>18: Indian sweets, snacks and savouries</dd>' : '') + '<dt>PAN</dt><dd class="blank">' + (c.story ? 'she adds' : 'you add') + ' this on FoSCoS</dd></dl></div>';
  if (c.f.prop === 'open') h += '<div class="sheet"><h3>Question for the authority <span class="pill s-open">Waiting</span></h3><dl><dt>Question</dt><dd>Under sub-regulation 2.12, is ' + (c.story ? 'a moringa-bajra namkeen' : 'this product') + ' a “proprietary food”?</dd><dt>Why it matters</dt><dd>If yes, rule R4 makes it a Central licence.</dd><dt>Goes to</dt><dd>The licensing authority for the area. ' + (c.story ? 'Meena sends it herself.' : 'You send it yourself.') + '</dd></dl></div>';
  return h;
}
const viewLog = (c) => '<h3>Every fact, rule and change</h3>' + (c.log.length ? '<ol class="log">' + c.log.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>' : '<p>Nothing yet.</p>') + '<p class="why" style="margin-top:12px">Rule set of 25 December 2026' + (S.print ? ', fingerprint ' + S.print : '') + '. The same facts and the same rule set always give the same route.</p><p style="margin-top:10px"><button type="button" class="soft" id="copy">Copy this case record</button></p>';

function drawCase() {
  const c = current(), d = drawRoute(c), v = $('view');
  v.innerHTML = { case: viewCase, papers: viewPapers, file: viewFile, log: viewLog }[S.tab](c, d); v.scrollTop = 0;
  $('tabs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === S.tab));
  const cp = $('copy'); if (cp) cp.onclick = () => copy(JSON.stringify({ ruleSet: { date: T.RULES.checked, fingerprint: S.print }, facts: c.f, route: d.route, rules: d.rules, open: d.open.map((o) => o.what), log: c.log }, null, 1), cp);
}

/* ---------- sound: one player, unlocked by the first press ---------- */
const player = new Audio(); let stopNow = null;
function speak(id) {
  if (stopNow) stopNow();
  const line = L[id], ms = line ? line.d * 1000 : 1500;
  return new Promise((done) => {
    let t = 0; const end = () => { clearTimeout(t); player.onended = player.onerror = null; stopNow = null; done(); };
    stopNow = () => { player.pause(); end(); };
    if (!line || !S.sound) { t = setTimeout(end, Math.max(ms, 1100)); return; }
    player.onended = end; player.onerror = () => { t = setTimeout(end, ms); };
    player.src = 'audio/' + id + '.mp3';
    const p = player.play(); if (p) p.catch(() => { clearTimeout(t); t = setTimeout(end, ms); });
    t = setTimeout(end, ms + 4000);
  });
}

/* any amount, spoken from whole recorded phrases such as "ek crore" + "pachhattar lakh" */
let ac = null; const bufs = {};
const load = (n) => bufs[n] || (bufs[n] = fetch('audio/' + n + '.mp3').then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).catch((e) => { delete bufs[n]; throw e; }));
function parts(r) {
  const cr = Math.floor(r / 1e7), lk = Math.floor(r % 1e7 / 1e5), hz = Math.floor(r % 1e5 / 1e3), p = [];
  if (r > 50e7) p.push(['num-say', 'say', 'big']); else { if (cr) p.push(['num-crore', 'cr', cr]); if (lk) p.push(['num-lakh', 'lk', lk]); if (hz) p.push(['num-hazaar', 'hz', hz]); }
  return p.length ? [['num-say', 'say', 't0'], ...p, ['num-say', 'say', 't1']] : [];
}
async function speakAmount(r) {
  if (stopNow) stopNow(); const p = parts(r), AC = window.AudioContext || window.webkitAudioContext;
  if (!S.sound) return; if (!p.length || !AC) return speak('g_back');
  ac = ac || new AC(); ac.resume(); let live = true; const on = [];
  stopNow = () => { live = false; on.forEach((n) => { try { n.stop(); } catch (e) { /* already over */ } }); stopNow = null; };
  try {
    const b = await Promise.all(p.map((x) => load(x[0]))); if (!live) return; let at = ac.currentTime + 0.05;
    p.forEach((x, i) => { const o = window.AMOUNTS[x[1]][x[2]], n = ac.createBufferSource(); n.buffer = b[i]; n.connect(ac.destination); n.start(at, o[0], o[1]); at += o[1] - 0.05; on.push(n); });
  } catch (e) { if (live) speak('g_back'); }
}
const voiceOf = (id, r) => typeof r === 'number' && id === 'g_back' ? speakAmount(r) : speak(id);

/* ---------- a photo is checked on the device: size, light and blur ---------- */
async function photoCheck(file) {
  const im = await createImageBitmap(file), k = Math.min(1, 720 / Math.max(im.width, im.height)), w = Math.max(8, Math.round(im.width * k)), h = Math.max(8, Math.round(im.height * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data, y = new Float32Array(w * h); let m = 0; for (let i = 0; i < y.length; i++) { y[i] = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]; m += y[i]; } m /= y.length;
  /* sharpness across and down, so a shaken photo fails too; divided by contrast, so a pale photo is not punished */
  let sx = 0, sy = 0, xx = 0, yy = 0, v = 0, n = 0;
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const q = j * w + i, lx = 2 * y[q] - y[q - 1] - y[q + 1], ly = 2 * y[q] - y[q - w] - y[q + w]; sx += lx; sy += ly; xx += lx * lx; yy += ly * ly; v += (y[q] - m) * (y[q] - m); n++; }
  const sharp = 100 * Math.min(xx / n - (sx / n) ** 2, yy / n - (sy / n) ** 2) / (v / n + 60);
  return { sharp, light: m, small: Math.max(im.width, im.height) < 500, why: Math.max(im.width, im.height) < 500 ? 'too small to read' : m < 45 ? 'too dark' : sharp < 18 ? 'blurred' : '' };
}

/* ---------- messages ---------- */
const ICON = '<svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true"><path fill="currentColor" d="M3 1.500v12l10-6z"/></svg>';
const SIZES = [['₹1.5 crore tak', 8], ['₹1.5 se 50 crore', 14], ['₹50 crore se upar', 20]];
const rangeCards = (r) => '<div class="range" role="img" aria-label="Size: ' + (r <= T.LIMIT ? 'up to ₹1.5 crore' : r <= 50 * CR ? '₹1.5 to 50 crore' : 'above ₹50 crore') + '">' + SIZES.map((x, i) => '<span class="' + (i === (r <= T.LIMIT ? 0 : r <= 50 * CR ? 1 : 2) ? 'on' : '') + '"><i style="height:' + x[1] + 'px"></i>' + x[0] + '</span>').join('') + '</div>';
function bubble(m, now) {
  return '<div class="msg' + (m.me ? ' me' : '') + (now ? ' now' : '') + '"><b lang="hi-Latn">' + esc(m.lat) + '</b>' + (m.en ? '<span>' + esc(m.en) + '</span>' : '') + (m.id && L[m.id] ? '<button type="button" data-say="' + m.id + '"' + (typeof m.amount === 'number' ? ' data-amt="' + m.amount + '"' : '') + ' aria-label="Hear this line">' + ICON + '</button>' : '') +
    (m.code ? '<p class="code">' + esc(m.code) + '</p><button type="button" class="soft copy" data-copy="' + esc(m.code) + '">Copy</button>' : '') + (typeof m.range === 'number' ? rangeCards(m.range) : '') +
    (m.facts ? '<ul>' + m.facts.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + (m.shots ? '<div class="shots" aria-hidden="true">' + '<i></i>'.repeat(5) + '<i class="blur"></i></div>' : m.page ? '<div class="shots" aria-hidden="true"><i></i></div>' : '') + '</div>';
}
function drawMsgs() {
  const box = $('msgs');
  box.innerHTML = S.mode === 'story'
    ? STEPS.slice(0, S.step).map((k, i) => bubble(k.bubble || { ...L[k.id], id: k.id, range: k.range }, i === S.step - 1)).join('')
    : S.tr.chat.map((m, i) => bubble(m, i === S.tr.chat.length - 1 && !m.me)).join('');
  box.scrollTop = box.scrollHeight;
}

/* on a phone or a short laptop screen, keep the route line and the chat in view together */
function focusStage() {
  if (innerWidth > 860 && innerHeight > 820) return; const r = document.querySelector('.stage').getBoundingClientRect().top + scrollY;
  if (Math.abs(scrollY - r) > 60) scrollTo({ top: r, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}

/* ---------- story controls ---------- */
let run = 0;
function show(n, keepTab) { S.step = Math.max(0, Math.min(STEPS.length, n)); if (!keepTab && S.step) S.tab = STEPS[S.step - 1].tab || 'case'; draw(); }
async function playFrom(n) {
  const me = ++run; S.playing = true; focusStage(); if (stopNow) stopNow();
  for (let i = n; i <= STEPS.length && me === run; i++) { show(i); await speak(STEPS[i - 1].id); if (me !== run) return; await wait(320); }
  if (me === run) { S.playing = false; bar(); }
}
function halt() { run++; S.playing = false; if (stopNow) stopNow(); bar(); }
function bar() {
  const end = S.step >= STEPS.length, story = S.mode === 'story', mid = S.started && !end;
  $('play').textContent = !story ? 'Start again' : S.playing ? 'Pause' : end ? 'Play again' : mid ? 'Continue' : 'Play with sound';
  $('next').hidden = !story || S.playing || end; $('sound').setAttribute('aria-pressed', S.sound);
  $('count').textContent = story ? 'Line ' + S.step + ' of ' + STEPS.length : '';
  $('chaps').hidden = !story; $('ask').hidden = story; $('keep').hidden = story || !Object.keys(S.tr.f).length;
  $('chaps').querySelectorAll('button').forEach((b, i) => { const on = story && S.step > 0 && STEPS[S.step - 1].ch === i; b.className = on ? 'on' : ''; b.setAttribute('aria-pressed', on); if (on) $('chaps').scrollLeft = b.offsetLeft - $('chaps').offsetLeft - 14; });
  $('m-story').setAttribute('aria-selected', story); $('m-try').setAttribute('aria-selected', !story);
}
function draw() { bar(); drawQuick(); drawMsgs(); drawCase(); }

/* ---------- try your own business ---------- */
const t = () => S.tr;
function say(id, extra) { const l = L[id] || {}; t().chat.push({ id: L[id] ? id : null, lat: l.lat, en: l.en, ...extra }); }
const factText = (f) => factRows({ f: {}, p: f, story: false }).map((r) => r[1]).concat(f.whatsapp ? ['Orders on ' + f.channel] : f.whatsapp === false ? ['No WhatsApp orders'] : [], f.prop ? ['A new mix or recipe'] : [], f.online ? ['Sells online'] : [], f.other ? [f.other] : []);
function readBack(note) {
  const p = t().p, facts = factText(p); t().asked = 'yes';
  if (note && note.monthly) facts.push(T.money(note.monthly) + ' × 12 months');
  if (t().swap) facts.push('In place of: ' + factText(only(t().f, WORK)).join(', '));
  const r = typeof p.turnover === 'number' ? p.turnover : undefined;
  say('g_back', { facts, range: r, amount: r }); t().say = r; t().log.push('Read back: ' + facts.join('; ')); return 'g_back';
}
function answer(got) {
  const c = t(), d = T.decide(c.f), need = c.hold ? (hasWork(c.hold) || hasWork(c.f) ? 'turnover' : 'work') : d.need; c.asked = null; got = got || {};
  /* only an unclear point was added: say why it stays open */
  const soft = Object.keys(got).every((k) => /whatsapp|channel|prop|make|product/.test(k)) && (got.whatsapp || got.prop) && d.route && d.route === c.said;
  if (soft) { const id = got.prop ? 's20' : 's16'; say(id); c.log.push(got.prop ? 'New product: question written for the licensing authority' : got.channel + ' orders: FAQ is silent, left open'); return id; }
  if (need === 'work') { c.menu = true; say('g_work'); return 'g_work'; }
  if (c.f.online && !c.online) { c.online = c.where = true; say('g_online'); return 'g_online'; }
  if (need === 'turnover') { c.asked = 'turnover'; const id = c.f.kilos && !c.kg ? 'g_kg' : 's02'; if (id === 'g_kg') { c.kg = true; c.log.push('Daily kilos: not a test since 1 April 2026 (order of 13 March 2026, paragraph 4)'); } say(id); return id; }
  if (d.person) { say('g_person'); c.log.push('Outside the seven rules: sent to a person'); return 'g_person'; }
  const id = c.was === 'registration' && d.rules.includes('R3') ? 's10' : { registration: 's06', state: 'g_state', central: 'g_central' }[d.route];
  say(id, { facts: ['Rule ' + ruleLine(d)].concat(d.open.map((o) => 'Still open: ' + o.what)) }); c.said = d.route; const line = 'Rule ' + ruleLine(d) + ': ' + T.ROUTES[d.route].name; if (any(got) || !c.log.includes(line)) c.log.push(line);
  return id;
}
/* ---------- when the owner says no, or says nothing new ---------- */
const WORK = ['make', 'product', 'cater', 'other'], hasWork = (f) => !!(f.make || f.cater || f.other), any = (o) => Object.keys(o).length > 0;
const PART = { work: WORK, turnover: ['turnover'], place: ['place', 'states'], ecom: ['ecom'], market: ['market'], whatsapp: ['whatsapp', 'channel'], prop: ['prop'], online: ['online'] };
const MENU = ['Namkeen', 'Mithai (Sweets)', 'Achaar (Pickles)', 'Cake', 'Masala (Spices)', 'Catering'], WHERE = ['Apni website (My own website)', 'Swiggy ya Amazon (An app)', 'WhatsApp par (On WhatsApp)'];
const only = (f, keys) => { const o = {}; keys.forEach((k) => { if (k in f) o[k] = f[k]; }); return o; };
/* the read-back cut into parts, so that one part can be wrong while the rest is kept */
const pieces = (f) => Object.keys(PART).map((k) => [k, factText(only(f, PART[k])).join(', ')]).filter((x) => x[1]);
const short = (s) => s.replace(/ \(₹.*?\)/, '').replace(/\. .*/, '');
function ask(id) { say(id); return id; }
function human(why) { const c = t(); c.person = true; c.hold = null; c.tries = c.miss = 0; c.log.push(why + ': sent to a person'); return ask('g_human'); }
/* new facts come in: the ones on hold come back with them, and a corrected part replaces the old one */
function take(n, u, fixing) {
  const c = t(), old = { ...(c.hold || {}), ...(c.p || {}) }, work = hasWork(n);
  if (work && u && u.also && old.product && n.product) n.product = old.product.includes(n.product) ? old.product : old.product + ' and ' + n.product;
  else if (work && fixing && !(u && u.also)) { WORK.forEach((k) => { delete old[k]; }); if (hasWork(c.f)) c.swap = true; }
  if (fixing) c.last = 'turnover' in n ? 'turnover' : null;
  c.p = { ...old, ...n }; c.hold = null; c.person = false;
  if ('ecom' in n || 'market' in n || 'whatsapp' in n) { delete c.p.online; delete c.f.online; }
}
/* one part is wrong: take it out, keep the rest, and ask only for that part */
function redo(part) {
  const c = t(), src = c.hold || c.f, more = c.hold && part === 'work' && hasWork(c.f); let was = '';
  if (part === 'all') { was = factText(src).join(', '); Object.keys(src).forEach((k) => { delete src[k]; }); part = 'work'; }
  else { was = factText(only(src, PART[part])).join(', '); PART[part].forEach((k) => { delete src[k]; }); }
  if (was) c.log.push('You said this is wrong: ' + was); c.last = part; c.was = null;
  if (c.hold && !any(c.hold)) c.hold = null;
  if (part === 'turnover') { c.asked = 'turnover'; if (c.tries >= 2) { c.pick = []; return ask('g_tap'); } return ask('g_yagain'); }
  if (part === 'work') { if (more) return c.hold ? back() : ask('g_again'); c.menu = true; return ask('g_work'); }
  return c.hold ? back() : answer();
}
function back() { const c = t(); c.p = c.hold; c.hold = null; return readBack(); }
/* "catering galat hai" after "namkeen and catering": take out that part of the work and keep the rest */
function dropPart(u, n) {
  const c = t(), from = c.p || c.hold || c.f, foods = from.make ? T.foods(from.product) : [], left = foods.filter((x) => !u.wrong.includes(x));
  const gone = {}, cat = from.cater && u.wrong.includes('catering'), fresh = !!n.other || n.cater === true && !u.wrong.includes('catering') || T.foods(n.product).some((x) => !u.wrong.includes(x));
  if (left.length < foods.length) { gone.make = true; gone.product = foods.filter((x) => !left.includes(x)).join(' and '); }
  if (cat) gone.cater = true;
  /* nothing that was named is there, or all the work is wrong: the usual questions do the rest */
  if (!any(gone) || !fresh && !left.length && !from.other && (cat || !from.cater)) return null;
  c.log.push('You said this is wrong: ' + factText(gone).join(', ')); c.last = null; c.was = null; c.swap = false;
  if (cat) delete from.cater;
  if (left.length) from.product = left.join(' and '); else if (foods.length) { delete from.make; delete from.product; }
  if (fresh) u.also = true; else WORK.forEach((k) => { delete n[k]; });
  /* the rest of the message, such as a new amount, is taken as usual */
  if (any(n)) { if (c.p) { c.hold = c.p; c.p = null; } return null; }
  u.note = {}; return c.hold ? back() : c.p ? readBack() : answer();
}
function sayNo(part) {
  const c = t();
  if (c.p) { c.log.push('You said no to: ' + factText(c.p).join('; ')); c.hold = c.p; c.p = null; c.swap = false; }
  const list = pieces(c.hold || c.f), has = (k) => list.some((x) => x[0] === k);
  if (part === 'all') return redo('all');
  part = part && has(part) ? part : c.last === 'turnover' && c.tries > 1 && has('turnover') ? 'turnover' : list.length === 1 ? list[0][0] : null;
  if (part) return redo(part);
  c.fix = true; return ask('g_wrong');
}
/* nothing new was said: answer it, or ask the next question with buttons. It never just stops */
function chat(u, was) {
  const c = t(), d = T.decide(c.f), no = u.yn === 'no', done = !c.hold && !!(d.route || d.person), need = c.hold ? (hasWork(c.hold) || hasWork(c.f) ? 'turnover' : 'work') : d.need;
  if (was.fix) {
    if (u.part) return sayNo(u.part);
    if (u.yn === 'yes' || u.yn === 'none') return c.hold ? back() : answer();
    if (!no) { c.fix = true; return ask('g_wrong'); }
    if (!c.hold) return answer();
    return redo('all');
  }
  if (no || u.yn === 'none') {
    if (c.tries >= 3 && (!done || was.pick)) return human('Still unclear after three tries');
    if (was.pick) return redo('turnover');
    if (done) return sayNo(u.part);
    if (need === 'turnover') { c.asked = 'turnover'; c.pick = was.pick || []; return ask('g_tap'); }
    return answer();
  }
  if (was.where) return answer();
  if (was.pick && (u.yn === 'yes' || !u.talk && was.pick.length > 1)) { c.pick = was.pick; return ask('g_tap'); }
  if (u.talk === 'hello' && !done && !c.hold) { c.menu = true; return ask('g_hello'); }
  if (u.talk === 'turnover' && !done) { c.asked = 'turnover'; return ask('g_sales'); }
  if (d.route && !c.hold) {
    const list = paperRows(c, d);
    if (u.talk === 'papers' || u.yn === 'yes' && list && c.next !== 'file') { c.next = 'file'; S.tab = 'papers'; return list ? ask('s13') : answer(); }
    if (u.talk === 'thanks' || u.yn === 'yes') { c.next = null; S.tab = 'file'; return ask('s21'); }
    if (u.talk === 'apply') return ask('g_nosubmit');
  }
  if (u.talk || u.yn === 'yes') { c.miss = 0; if (was.pick) { c.pick = was.pick; return ask('g_tap'); } return answer(); }
  if (++c.miss >= 3) return human('Not understood three times');
  if (need === 'turnover') { c.asked = 'turnover'; c.pick = was.pick || []; return ask('g_tap'); }
  c.menu = need === 'work'; return ask('g_miss');
}
function accept() {
  const c = t(), before = T.decide(c.f).route, got = c.p;
  if (c.swap) { WORK.forEach((k) => { delete c.f[k]; }); c.swap = false; }
  if (c.f.product && got.product && c.f.product !== got.product) got.product = c.f.product + ' and ' + got.product;
  Object.assign(c.f, got); c.log.push('You confirmed: ' + factText(c.p).join('; ')); c.p = null; c.tries = c.miss = 0; c.last = null; c.next = null;
  const now = T.decide(c.f).route; if (before && now !== before) c.was = before;
  return got;
}
function handle(text) {
  const old = T.unpack(text);
  if (old || /^\s*[0-9a-z]{4}-[0-9a-z]{4}-/i.test(text)) {
    if (old) { S.tr = fresh(); Object.assign(t().f, old.facts); t().had = old.had; }
    t().chat.push({ me: true, lat: text.trim().toUpperCase() });
    if (old) { say('g_wapas', { facts: factText(old.facts) }); t().log.push('Case opened again with a code'); const d = T.decide(t().f); if (d.route) { t().said = d.route; t().asked = null; } }
    else say('g_nocode');
    S.tab = 'case'; draw(); focusStage(); speak(old ? 'g_wapas' : 'g_nocode'); return;
  }
  const c = t(), u = T.understand(text), n = { ...u.facts }, no = u.yn === 'no' && !Object.values(n).includes(false), was = { pick: c.pick, fix: c.fix, where: c.where }; c.refused = null; c.pick = null; c.fix = c.menu = c.where = false; c.say = undefined; S.tab = 'case';
  c.chat.push({ me: true, lat: text });
  let voice = null;
  if (u.note.kilos) c.f.kilos = true;
  if (u.ask === 'false') { say('g_nofalse'); c.refused = 'TAIYAAR does not write details that are not true, and does not suggest ways round a rule.'; c.log.push('Refused: a false detail'); voice = 'g_nofalse'; }
  else if (u.ask === 'submit') { say('g_nosubmit'); c.refused = 'TAIYAAR never submits a form, pays a fee, or asks for an OTP or password.'; c.log.push('Refused: submitting for the owner'); voice = 'g_nosubmit'; }
  else {
    if (no) c.tries++;
    if (any(n) || u.note.choose || u.note.profit || u.note.daily || u.note.kilos) c.miss = 0;
    /* a fact that is confirmed already is not asked again */
    if (any(n) && !c.p && !c.hold && !was.fix && pieces(n).every((x) => pieces(c.f).some((y) => y[0] === x[0] && y[1] === x[1]))) { Object.keys(n).forEach((k) => { delete n[k]; }); u.note = {}; u.talk = u.talk || 'again'; }
    /* naming a fact that was just read back, such as "achaar galat hai", means that this part is wrong */
    const held = c.hold || (no ? c.p : null), same = held && any(n) && pieces(n).every((x) => pieces(held).some((y) => y[0] === x[0] && y[1] === x[1])) ? pieces(n) : [];
    const fixing = no || was.fix || !!c.hold;
    if (fixing && !c.p && !c.hold && typeof n.turnover === 'number' && typeof c.f.turnover === 'number') { c.log.push('You said this is wrong: ' + T.digits(c.f.turnover)); delete c.f.turnover; }
    if (no && u.wrong.length) voice = dropPart(u, n);
    if (voice) ;
    else if (was.where && (no || u.yn === 'none') && !any(n)) { [c.p, c.hold, c.f].forEach((f) => { if (f) delete f.online; }); c.tries = 0; c.log.push('Online sales: not on a website or an app'); if (c.p && !any(c.p)) c.p = null; if (c.hold && !any(c.hold)) c.hold = null; voice = c.p ? readBack() : answer(); }
    else if ((no || was.fix) && same.length === 1) { Object.keys(n).forEach((k) => { delete n[k]; }); u.note = {}; voice = sayNo(same[0][0]); }
    else if (c.p && u.yn === 'yes' && c.asked === 'yes') { const got = accept(); if (!any(n)) voice = answer(got); }
    else if (c.p && no && !any(n) && !u.note.choose && !u.note.kind) voice = sayNo(u.part);
    else if (c.p && no) { c.log.push('You said no to: ' + factText(c.p).join('; ')); c.hold = c.p; c.p = null; }
    const known = () => hasWork(c.f) || hasWork(c.p || {}) || hasWork(c.hold || {});
    const hold = (id) => { c.asked = 'turnover'; if (any(n)) take(n, u, fixing); return ask(id); };
    if (!voice && u.note.profit) voice = hold('g_sales');
    if (!voice && u.note.kind && !known()) { if (++c.miss >= 3) voice = human('Not a food TAIYAAR knows'); else { voice = hold('g_kind'); c.menu = true; } }
    if (!voice && n.online) { voice = hold('g_online'); c.where = true; }
    /* a second, different amount is a conflict: show both and ask */
    if (!voice && typeof n.turnover === 'number' && typeof c.f.turnover === 'number' && n.turnover !== c.f.turnover) {
      c.pick = [c.f.turnover, n.turnover]; c.log.push('Conflict: ' + T.digits(c.f.turnover) + ' before, ' + T.digits(n.turnover) + ' now. Asked which one is right'); delete n.turnover;
      if (any(n)) take(n, u, fixing); say('g_two'); voice = 'g_two';
    }
    if (!voice && u.note.kilos && !Object.keys(n).length && !c.p && typeof c.f.turnover !== 'number') voice = answer();
    if (!voice && u.note.daily) voice = hold('g_year');
    if (!voice && u.note.choose) { if (c.hold) { delete c.hold.turnover; if (!any(c.hold)) c.hold = null; } if (any(n)) take(n, u, fixing); c.asked = 'turnover'; c.pick = u.note.choose; const id = c.pick.length > 1 ? 'g_which' : 'g_tap'; say(id); voice = id; }
    if (!voice && u.ask === 'registration' && !Object.keys(n).length) {
      const d = T.decide(c.f);
      if (d.route === 'registration') { say('g_regyes'); voice = 'g_regyes'; }
      else if (d.route) { const cat = d.rules.includes('R3'); say(cat ? 's18' : null, cat ? {} : { lat: 'Yeh nahi ho sakta.', en: 'That is not possible. Rule ' + ruleLine(d) + '.' }); c.refused = 'A ₹100 registration does not fit these facts. Rule ' + ruleLine(d) + '.'; c.log.push('Refused: ₹100 registration'); voice = cat ? 's18' : 'none'; }
      else voice = answer();
    }
    if (!voice && any(n)) { take(n, u, fixing); voice = readBack(u.note); }
    if (!voice && c.p) voice = readBack();
    if (!voice) voice = chat(u, was);
  }
  draw(); focusStage(); if (voice !== 'none') voiceOf(voice, c.say);
}
const EX = ['Main achaar banati hoon, turnover dedh crore', 'Mithai banate hain, saal ka paune do crore', 'Roz 200 kilo namkeen banati hoon', 'Namkeen se mahine ka 15 lakh aata hai', 'Shaadi mein catering karti hoon, 40 lakh', 'I bake cakes and sell on my own website', 'I sell pickles online, 10 lakh', 'Hum Delhi aur UP dono mein namkeen banate hain', 'Atta chakki hai, 40 lakh', 'Turnover kam dikha do'];
function drawQuick() {
  if (S.mode === 'story') return;
  const c = t(), q = $('quick'); q.innerHTML = '';
  const b = (label, cls, fn) => { const x = document.createElement('button'); x.type = 'button'; x.className = cls; x.textContent = label; x.onclick = fn; q.append(x); };
  if (c.pick) { const list = c.pick.length > 1 ? c.pick : [50e5, 1 * CR, 1.25 * CR, 1.5 * CR, 1.75 * CR, 2.5 * CR]; list.forEach((r) => b(T.money(r), 'main', () => { c.pick = null; c.chat.push({ me: true, lat: T.money(r) }); take({ turnover: r }); const v = readBack(); draw(); voiceOf(v, c.say); })); }
  else if (c.fix) pieces(c.hold || c.f).forEach((x) => b(short(x[1]), 'main', () => { c.chat.push({ me: true, lat: short(x[1]), en: 'This is wrong.' }); c.fix = false; c.say = undefined; S.tab = 'case'; const v = sayNo(x[0]); draw(); voiceOf(v, c.say); }));
  else if (c.where) WHERE.forEach((x) => b(x, 'main', () => handle(x)));
  else if (c.menu) MENU.forEach((x) => b(x, 'main', () => handle(x)));
  else if (c.p && c.asked === 'yes') { b('Haan, sahi hai (Yes)', 'main', () => handle('Haan, sahi hai')); b('Nahi (No)', 'soft', () => handle('Nahi')); }
  q.hidden = !q.children.length; $('examples').hidden = !q.hidden;
}
function mode(m, quiet) {
  if (S.mode === m) return; halt(); S.mode = m; S.tab = 'case';
  if (m === 'try' && !t().chat.length) { say('g_hello'); if (!quiet) speak('g_hello'); }
  draw(); if (m === 'try' && !quiet) focusStage();
}

function copy(text, b) { const was = b.textContent; navigator.clipboard.writeText(text).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Could not copy'; }).then(() => setTimeout(() => { b.textContent = was; }, 1500)); }

/* ---------- number words ---------- */
const WORDS = [['n1', 1.25, 18], ['n2', 1.5, 36], ['n3', 1.75, 54], ['n4', 2.5, 86]];
function heard(i, sound) {
  const w = WORDS[i], r = Math.round(w[1] * CR), d = T.decide({ make: true, turnover: r });
  $('scale').querySelectorAll('button').forEach((b, k) => { b.className = k === i ? 'on' : ''; b.setAttribute('aria-pressed', k === i); });
  $('heard').textContent = '“' + L[w[0]].lat + '” is ' + T.digits(r) + '. A food maker needs a ' + T.ROUTES[d.route].name.replace('Reg', 'reg') + ', ' + T.ROUTES[d.route].fee + ' a year' + (w[1] === 1.5 ? '. The limit itself is still a registration.' : '.');
  if (sound) { halt(); speak(w[0]); }
}

/* ---------- start ---------- */
function start(data) {
  if (data && data.tr) { S.mode = data.mode; S.step = data.step; S.sound = data.sound; S.tr = data.tr; S.started = data.started; $('say').value = data.draft || ''; }
  CHAPTERS.forEach((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.onclick = () => { S.started = true; playFrom(STEPS.findIndex((k) => k.ch === i) + 1); }; $('chaps').append(b); });
  $('play').onclick = () => { if (S.mode === 'try') { S.tr = fresh(); say('g_hello'); S.tab = 'case'; draw(); speak('g_hello'); return; } if (S.playing) return halt(); const from = S.started && S.step < STEPS.length ? S.step + 1 : 1; S.started = true; playFrom(from); };
  $('next').onclick = () => { const n = S.step + 1; S.started = true; run++; show(n); speak(STEPS[S.step - 1].id); };
  $('sound').onclick = () => { S.sound = !S.sound; if (!S.sound) player.pause(); bar(); };
  $('m-story').onclick = () => mode('story'); $('m-try').onclick = () => { mode('try'); $('say').focus({ preventScroll: true }); };
  $('tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { S.tab = b.dataset.t; drawCase(); } };
  $('keep').onclick = () => { const code = T.pack(t().f, t().had); say('g_code', { code }); t().log.push('Code made. It carries the facts, so nothing is stored'); draw(); speak('g_code'); };
  $('cam').onchange = async () => {
    const f = $('cam').files[0]; $('cam').value = ''; if (!f || !S.camFor) return; let r = null; try { r = await photoCheck(f); } catch (e) { r = { why: 'not a picture this browser can open' }; }
    t().had[S.camFor] = r.why ? 'blurred' : 'ready'; S.shot = S.camFor + ': ' + (r.why ? 'the photo is ' + r.why + '. Please take it again.' : 'the photo is clear.') + ' It was checked on this device and not uploaded.';
    t().log.push('Photo of “' + S.camFor + '”: ' + (r.why || 'clear') + '. Checked on the device, not uploaded'); drawCase();
  };
  $('view').onclick = (e) => { const q = e.target.closest('[data-cam]'); if (q) { S.camFor = q.dataset.cam; $('cam').click(); return; } const b = e.target.closest('[data-paper]'); if (!b) return; S.shot = ''; const k = b.dataset.paper, h = S.tr.had, y = $('view').scrollTop; if (h[k] === 'ready') delete h[k]; else h[k] = 'ready'; drawCase(); $('view').scrollTop = y; };
  $('msgs').onclick = (e) => { const k = e.target.closest('[data-copy]'); if (k) return copy(k.dataset.copy, k); const b = e.target.closest('[data-say]'); if (b) { if (S.playing) halt(); voiceOf(b.dataset.say, b.dataset.amt ? +b.dataset.amt : undefined); } };
  $('form').onsubmit = (e) => { e.preventDefault(); const v = $('say').value.trim(); if (v) { $('say').value = ''; handle(v.slice(0, 300)); } };
  EX.forEach((x) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'soft ex'; b.textContent = x; b.onclick = () => handle(x); $('examples').append(b); });
  WORDS.forEach((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.left = w[2] + '%'; b.innerHTML = '<b lang="hi-Latn">' + L[w[0]].lat + '</b><small>' + T.money(w[1] * CR) + '</small>'; b.onclick = () => heard(i, true); $('scale').append(b); });
  heard(1, false);
  /* first speech test, 23 December 2026: right, asked again, wrong (48 clips each) */
  $('bars').innerHTML = [['Before the fixes', 66, 10, 20], ['After, on the same clips', 66, 28, 2]].map((r) => '<span>' + r[0] + '</span><div role="img" aria-label="' + r[1] + ' right, ' + r[2] + ' asked again, ' + r[3] + ' wrong">' + ['a', 'b', 'c'].map((k, i) => '<i class="' + k + '" style="width:' + r[i + 1] / 96 * 100 + '%">' + (r[i + 1] > 1 ? r[i + 1] : '') + '</i>').join('') + '</div>').join('') + '<div class="key"><span><b class="a"></b>Right</span><span><b class="b"></b>Asked again</span><span><b class="c"></b>Wrong</span></div>';
  $('srcs').innerHTML = [['FSSAI’s table of businesses, 1 April 2026', T.TABLE], ['FSSAI order, 13 March 2026', T.ORDER], ['FoSCoS licensing FAQ', T.FAQ], ['Papers for a licence', 'https://foscos.fssai.gov.in/assets/docs/DocumentListMarch.pdf'], ['Papers for a registration', 'https://foscos.fssai.gov.in/assets/docs/DocumentsrequiredforRegistrationCertificate.pdf'], ['PAN is needed, FSSAI order, 13 November 2024', 'https://www.fssai.gov.in/upload/advisories/2024/11/67346d14cfbd7FSSAI%20Order%20dated%2013-11-2024_Mandatory%20PAN%20Complinace.pdf'], ['Proof of premises, FSSAI advisory, 12 April 2024', 'https://www.fssai.gov.in/upload/advisories/2024/04/661cc2ed12d7aAdvisory1.pdf'], ['GST on fees, FSSAI order, 27 July 2022', 'https://www.fssai.gov.in/upload/advisories/2022/07/62e11a8f3dc57Order_GST_Food_Business_27_07_2022.pdf'], ['Licensing regulations, text of 4 December 2026', 'https://www.fssai.gov.in/docs/food-law/regulations/Comp_Licensing_Registration_Version_III_04_12_2026.pdf']].map((x) => '<li><a href="' + x[1] + '" target="_blank" rel="noopener">' + x[0] + '</a></li>').join('');
  /* a short fingerprint of the rule set, so a case can be tied to the exact rules it used */
  if (window.crypto && crypto.subtle) crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([T.RULES, T.ROUTES, T.LIST]))).then((h) => { S.print = [...new Uint8Array(h)].slice(0, 4).map((x) => x.toString(16).padStart(2, '0')).join(''); if (S.tab === 'log') drawCase(); }, () => {});
  const days = Math.floor((Date.now() - new Date(2026, 11, 25)) / 864e5); if (days > 45) $('age').textContent = 'That was ' + days + ' days ago, so check FSSAI again before relying on them.';

  /* voice input only where the browser lets the page use the microphone */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, pol = document.permissionsPolicy || document.featurePolicy;
  if (SR && (!pol || !pol.allowsFeature || pol.allowsFeature('microphone')) && window.isSecureContext) {
    const m = $('mic'); m.hidden = false; $('listen').textContent = 'Our own listening. The Speak button uses your browser’s speech tool for now, which may send your voice to the browser’s maker.';
    m.onclick = () => { if (stopNow) stopNow(); const r = new SR(); r.lang = 'hi-IN'; r.interimResults = false; m.textContent = 'Listening…';
      r.onresult = (e) => handle(e.results[0][0].transcript); r.onend = () => { m.textContent = 'Speak'; };
      r.onerror = (e) => { if (/not-allowed|service|capture/.test(e.error)) { m.hidden = true; $('say').placeholder = 'Voice input is not available here. Please type.'; } else if (e.error === 'no-speech') $('say').placeholder = 'I did not hear anything. Press Speak and try again.'; }; try { r.start(); } catch (x) { m.hidden = true; } };
  }
  const go = () => { const h = location.hash.slice(1); if (h === 'try') mode('try', true); else if (h === 'story') mode('story'); };
  draw(); go(); addEventListener('hashchange', go);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ mode: S.mode, step: S.step, sound: S.sound, tr: S.tr, started: S.started, draft: $('say').value }));
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
window.TaiyaarDemo = { S, show, handle, storyCase, STEPS, photoCheck, parts }; /* used by the tests */
}
