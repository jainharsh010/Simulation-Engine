'use strict';

const APP_NAME = 'PARSE by Harsh';
const APP_FULL_NAME = 'Predictive Analysis, Reporting & Simulation Engine';
const EXPORT_PREFIX = 'PARSE_export_';
const STORAGE_KEYS = {
  sessions: 'parse_v1_sessions',
  sessionsLegacy: 'delta_v8',
  apiKey: 'parse_anthropic_api_key',
  apiKeyLegacy: 'delta_ak',
  theme: 'parse_theme',
  themeLegacy: 'delta_theme',
  note: 'parse_note',
  noteLegacy: 'delta_note'
};

const el = (id) => document.getElementById(id);
const g = (id) => parseFloat(el(id)?.value) || 0;
const set = (id, value) => {
  const node = el(id);
  if (node) {
    node.value = value;
  }
};

const DS = '#3CD7FF';
const MS = '#FFB787';
const WS = '#3CE36A';
const MTH = '#FFB4AB';
const POS = '#3CE36A';
const NEG = '#FFB4AB';
const MN = "'Space Grotesk','JetBrains Mono','Roboto Mono',monospace";

const fC = (n) => {
  if (!isFinite(n) || isNaN(n)) {
    return '—';
  }

  const abs = Math.abs(n);
  if (abs >= 1e7) {
    return '₹' + (n / 1e7).toFixed(2) + ' Cr';
  }
  if (abs >= 1e5) {
    return '₹' + (n / 1e5).toFixed(2) + ' L';
  }
  return '₹' + Math.round(n).toLocaleString('en-IN');
};

const fN = (n) => (!isFinite(n) || isNaN(n) ? '—' : Math.round(n).toLocaleString('en-IN'));
const f2 = (n) => (!isFinite(n) || isNaN(n) ? '—' : n.toFixed(2));
const pct = (n) => (!isFinite(n) || isNaN(n) ? '—' : (n * 100).toFixed(1) + '%');
const dc = (d) => (d > 0.0001 ? POS : d < -0.0001 ? NEG : '#888888');

function readStored(primaryKey, legacyKey) {
  try {
    const next = localStorage.getItem(primaryKey);
    if (next !== null) {
      return next;
    }
    if (legacyKey) {
      return localStorage.getItem(legacyKey);
    }
  } catch (error) {
    return null;
  }
  return null;
}

function writeStored(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    return;
  }
}

function tick() {
  const now = new Date();
  const clock = el('clock');
  if (clock) {
    clock.textContent = now.toLocaleTimeString('en-IN', { hour12: false }) + ' IST';
  }
}

tick();
setInterval(tick, 1000);

function renderDateDuration(targetId, from, to) {
  const display = el(targetId);
  if (!display) {
    return;
  }

  if (from && to) {
    const start = new Date(from);
    const end = new Date(to);
    const days = Math.round((end - start) / (1000 * 60 * 60 * 24));

    if (days < 0) {
      display.textContent = targetId === 'date-period' ? 'INVALID' : '⚠ INVALID RANGE';
      display.style.color = 'var(--dn)';
      return;
    }

    display.textContent = `${days} DAYS (${(days / 30.44).toFixed(1)} MONTHS)`;
    display.style.color = 'var(--up)';
    return;
  }

  display.textContent = '— SELECT RANGE —';
  display.style.color = 'var(--tx-4)';
}

function syncDateInputs(sourceFromId, sourceToId) {
  const from = el(sourceFromId)?.value || '';
  const to = el(sourceToId)?.value || '';

  if (sourceFromId !== 'data-date-from' && el('data-date-from')) {
    el('data-date-from').value = from;
  }
  if (sourceToId !== 'data-date-to' && el('data-date-to')) {
    el('data-date-to').value = to;
  }
  if (sourceFromId !== 'data-date-from-summary' && el('data-date-from-summary')) {
    el('data-date-from-summary').value = from;
  }
  if (sourceToId !== 'data-date-to-summary' && el('data-date-to-summary')) {
    el('data-date-to-summary').value = to;
  }

  renderDateDuration('date-period', from, to);
  renderDateDuration('date-period-display', from, to);
}

function updateDateDisplay() {
  syncDateInputs('data-date-from', 'data-date-to');
}

function updateDatePeriodFromSummary() {
  syncDateInputs('data-date-from-summary', 'data-date-to-summary');
}

function applyDefaultDateRange() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const from = new Date(year, month, 1).toISOString().split('T')[0];
  const to = new Date(year, month + 1, 0).toISOString().split('T')[0];

  setTimeout(() => {
    if (el('data-date-from')) el('data-date-from').value = from;
    if (el('data-date-to')) el('data-date-to').value = to;
    if (el('data-date-from-summary')) el('data-date-from-summary').value = from;
    if (el('data-date-to-summary')) el('data-date-to-summary').value = to;
    updateDateDisplay();
  }, 100);
}

const SK = STORAGE_KEYS.sessions;
const AK = STORAGE_KEYS.apiKey;
let sessions = [];
let active = null;

const EDS = [
  'nfa',
  'ds_ft_ats',
  'ds_act',
  'ds_total_u',
  'ds_upd_freq',
  'ds_upd_ats',
  'ds_ur1',
  'ds_ur7',
  'ds_ur30',
  'ds_nu_freq',
  'ds_nu_ats',
  'ms_u',
  'ms_freq',
  'ms_ft_ats',
  'ms_m0_ats',
  'ms_act',
  'ws_u',
  'ws_freq',
  'ws_ft_ats',
  'ws_m0_ats',
  'ws_act',
  'mth_u',
  'mth_freq',
  'mth_ft_ats',
  'mth_m0_ats',
  'mth_act'
];

const DEF = {
  nfa: 100000,
  ds_ft_ats: 55,
  ds_act: 30,
  ds_total_u: 3911574,
  ds_upd_freq: 12.98,
  ds_upd_ats: 91.85,
  ds_ur1: 2.1,
  ds_ur7: 5.3,
  ds_ur30: 7.2,
  ds_nu_freq: 19.48,
  ds_nu_ats: 58.56,
  ms_u: 1200000,
  ms_freq: 2,
  ms_ft_ats: 100,
  ms_m0_ats: 120,
  ms_act: 24,
  ws_u: 500000,
  ws_freq: 4,
  ws_ft_ats: 180,
  ws_m0_ats: 200,
  ws_act: 10,
  mth_u: 300000,
  mth_freq: 1,
  mth_ft_ats: 450,
  mth_m0_ats: 500,
  mth_act: 6
};

function mkSess(name) {
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    name: name || ('ANALYSIS-' + (sessions.length + 1).toString().padStart(2, '0')),
    data: Object.assign({}, DEF)
  };
}

function persist() {
  writeStored(SK, JSON.stringify(sessions));
  el('sdot')?.classList.remove('dirty');
}

function saveSession(id) {
  const session = sessions.find((item) => item.id === id);
  if (!session) {
    return;
  }

  EDS.forEach((key) => {
    session.data[key] = parseFloat(el(key)?.value) || 0;
  });
}

function loadSessions() {
  try {
    const raw = readStored(SK, STORAGE_KEYS.sessionsLegacy);
    sessions = raw ? JSON.parse(raw) : [];
  } catch (error) {
    sessions = [];
  }

  if (!sessions.length) {
    sessions = [mkSess()];
  }
}

function loadFields(session) {
  EDS.forEach((key) => {
    const node = el(key);
    if (node) {
      node.value = session.data[key] ?? DEF[key] ?? 0;
    }
  });
  computeDsSplit();
}

function switchSess(id) {
  if (active) {
    saveSession(active.id);
  }

  const next = sessions.find((item) => item.id === id);
  if (!next) {
    return;
  }

  active = next;
  loadFields(active);
  calcAll();
  renderDerived();
  renderTabs();

  if (el('status-sess')) {
    el('status-sess').textContent = 'SESSION: ' + active.name;
  }
}

function newSess() {
  if (active) {
    saveSession(active.id);
  }
  persist();
  const session = mkSess();
  sessions.push(session);
  active = session;
  loadFields(active);
  calcAll();
  renderDerived();
  renderTabs();
}

function delSess(id) {
  if (sessions.length <= 1) {
    return;
  }

  if (active?.id === id) {
    const index = sessions.findIndex((item) => item.id === id);
    sessions = sessions.filter((item) => item.id !== id);
    active = sessions[Math.max(0, index - 1)];
    loadFields(active);
    calcAll();
    renderDerived();
  } else {
    sessions = sessions.filter((item) => item.id !== id);
  }

  persist();
  renderTabs();
}

function renderTabs() {
  const tabs = el('s-tabs');
  if (!tabs) {
    return;
  }

  tabs.innerHTML = sessions.map((session) => {
    return `<div class="sess-tab${session.id === active?.id ? ' on' : ''}" onclick="switchSess('${session.id}')"><span>${session.name}</span><button class="sess-x" onclick="event.stopPropagation();delSess('${session.id}')">×</button></div>`;
  }).join('');
}

function computeDsSplit() {
  const total = g('ds_total_u');
  const rate = g('ds_ur30');
  const updaterUsers = Math.round(total * rate / 100);
  const nonUpdaterUsers = total - updaterUsers;

  set('ds_upd_u', updaterUsers);
  set('ds_nu_u', nonUpdaterUsers);

  if (el('ds_upd_u_disp')) {
    el('ds_upd_u_disp').value = fN(updaterUsers) + ' (' + rate.toFixed(1) + '% of ' + fN(total) + ')';
  }
  if (el('ds_nu_u_disp')) {
    el('ds_nu_u_disp').value = fN(nonUpdaterUsers) + ' (' + (100 - rate).toFixed(1) + '% of ' + fN(total) + ')';
  }
}

function onInput() {
  computeDsSplit();
  calcAll();
  renderDerived();
  if (active) {
    saveSession(active.id);
    persist();
  }

  const pip = el('sdot');
  if (pip) {
    pip.classList.add('dirty');
    setTimeout(() => pip.classList.remove('dirty'), 800);
  }
}

let C = {};

function calcAll() {
  const du = g('ds_upd_u') * g('ds_upd_freq');
  const dnu = g('ds_nu_u') * g('ds_nu_freq');
  const duGmv = du * g('ds_upd_ats');
  const dnuGmv = dnu * g('ds_nu_ats');

  const dsTxns = du + dnu;
  const dsGmv = duGmv + dnuGmv;
  const dsAts = dsTxns > 0 ? dsGmv / dsTxns : 0;
  const dsUsers = g('ds_upd_u') + g('ds_nu_u');
  const dsFreq = dsUsers > 0 ? dsTxns / dsUsers : 0;

  const msTxns = g('ms_u') * g('ms_freq');
  const msGmv = msTxns * g('ms_m0_ats');

  const wsTxns = g('ws_u') * g('ws_freq');
  const wsGmv = wsTxns * g('ws_m0_ats');

  const mthTxns = g('mth_u') * g('mth_freq');
  const mthGmv = mthTxns * g('mth_m0_ats');

  const totalTxns = dsTxns + msTxns + wsTxns + mthTxns;
  const totalGmv = dsGmv + msGmv + wsGmv + mthGmv;
  const avgAts = totalTxns > 0 ? totalGmv / totalTxns : 0;
  const txnContribution = (value) => totalTxns > 0 ? value / totalTxns : 0;

  const dsTc = txnContribution(dsTxns);
  const msTc = txnContribution(msTxns);
  const wsTc = txnContribution(wsTxns);
  const mthTc = txnContribution(mthTxns);

  const dsAcn = dsTc * dsAts;
  const msAcn = msTc * g('ms_m0_ats');
  const wsAcn = wsTc * g('ws_m0_ats');
  const mthAcn = mthTc * g('mth_m0_ats');
  const nfa = g('nfa');

  C = {
    nfa,
    T: totalTxns,
    G: totalGmv,
    A: avgAts,
    ds: {
      t: dsTxns,
      g: dsGmv,
      a: dsAts,
      fa: dsFreq,
      u: dsUsers,
      tc: dsTc,
      acn: dsAcn,
      acp: avgAts > 0 ? dsAcn / avgAts : 0,
      gc: totalGmv > 0 ? dsGmv / totalGmv : 0,
      upd_t: du,
      upd_g: duGmv,
      nu_t: dnu,
      nu_g: dnuGmv,
      o1: nfa * g('ds_act') / 100
    },
    ms: {
      t: msTxns,
      g: msGmv,
      a: g('ms_m0_ats'),
      tc: msTc,
      acn: msAcn,
      acp: avgAts > 0 ? msAcn / avgAts : 0,
      gc: totalGmv > 0 ? msGmv / totalGmv : 0,
      o1: nfa * g('ms_act') / 100
    },
    ws: {
      t: wsTxns,
      g: wsGmv,
      a: g('ws_m0_ats'),
      tc: wsTc,
      acn: wsAcn,
      acp: avgAts > 0 ? wsAcn / avgAts : 0,
      gc: totalGmv > 0 ? wsGmv / totalGmv : 0,
      o1: nfa * g('ws_act') / 100
    },
    mth: {
      t: mthTxns,
      g: mthGmv,
      a: g('mth_m0_ats'),
      tc: mthTc,
      acn: mthAcn,
      acp: avgAts > 0 ? mthAcn / avgAts : 0,
      gc: totalGmv > 0 ? mthGmv / totalGmv : 0,
      o1: nfa * g('mth_act') / 100
    },
    o1: nfa * (g('ds_act') + g('ms_act') + g('ws_act') + g('mth_act')) / 100
  };
}

function renderDerived() {
  computeDsSplit();

  set('c_total_txns', Math.round(C.T));
  set('c_total_gmv', Math.round(C.G));

  set('ds_users', Math.round(C.ds.u));
  set('ds_repeat_txns', Math.round(C.ds.t));
  set('ds_txns', Math.round(C.ds.t));
  set('ds_txn_c', (C.ds.tc * 100).toFixed(2));
  set('ds_freq', C.ds.fa.toFixed(2));
  set('ds_m0_ats', C.ds.a.toFixed(2));
  set('ds_ats_cn', C.ds.acn.toFixed(2));
  set('ds_ats_cp', (C.ds.acp * 100).toFixed(2));
  set('ds_gmv', Math.round(C.ds.g));
  set('ds_gmv_c', (C.ds.gc * 100).toFixed(2));
  set('ds_1txn', Math.round(C.ds.o1));
  set('ds_upd_txns', Math.round(C.ds.upd_t));
  set('ds_upd_gmv', Math.round(C.ds.upd_g));
  set('ds_nu_txns', Math.round(C.ds.nu_t));
  set('ds_nu_gmv', Math.round(C.ds.nu_g));

  set('ms_txns', Math.round(C.ms.t));
  set('ms_txn_c', (C.ms.tc * 100).toFixed(2));
  set('ms_ats_cn', C.ms.acn.toFixed(2));
  set('ms_ats_cp', (C.ms.acp * 100).toFixed(2));
  set('ms_gmv', Math.round(C.ms.g));
  set('ms_gmv_c', (C.ms.gc * 100).toFixed(2));
  set('ms_1txn', Math.round(C.ms.o1));

  set('ws_txns', Math.round(C.ws.t));
  set('ws_txn_c', (C.ws.tc * 100).toFixed(2));
  set('ws_ats_cn', C.ws.acn.toFixed(2));
  set('ws_ats_cp', (C.ws.acp * 100).toFixed(2));
  set('ws_gmv', Math.round(C.ws.g));
  set('ws_gmv_c', (C.ws.gc * 100).toFixed(2));
  set('ws_1txn', Math.round(C.ws.o1));

  set('mth_txns', Math.round(C.mth.t));
  set('mth_txn_c', (C.mth.tc * 100).toFixed(2));
  set('mth_ats_cn', C.mth.acn.toFixed(2));
  set('mth_ats_cp', (C.mth.acp * 100).toFixed(2));
  set('mth_gmv', Math.round(C.mth.g));
  set('mth_gmv_c', (C.mth.gc * 100).toFixed(2));
  set('mth_1txn', Math.round(C.mth.o1));
}

const charts = {};

function mkc(id, config) {
  if (charts[id]) {
    charts[id].destroy();
  }
  const ctx = el(id)?.getContext('2d');
  if (!ctx) {
    return;
  }
  charts[id] = new Chart(ctx, config);
}

const TT = {
  backgroundColor: '#0E0E0E',
  borderColor: '#484848',
  borderWidth: 1,
  titleColor: '#3CD7FF',
  bodyColor: '#CCCCCC',
  padding: 8,
  cornerRadius: 0,
  titleFont: { family: MN, size: 10 },
  bodyFont: { family: MN, size: 10 }
};

const isLM = () => document.documentElement.classList.contains('light');
const AX = (callback) => ({
  grid: { color: isLM() ? 'rgba(0,0,0,0.06)' : 'rgba(72,72,72,0.2)' },
  ticks: {
    color: isLM() ? '#4A5568' : '#484848',
    font: { size: 9, family: MN },
    ...(callback ? { callback } : {})
  }
});

const LEG = {
  display: true,
  labels: { color: '#666', font: { size: 9, family: MN }, boxWidth: 8, padding: 8 }
};

function updateDashboard() {
  calcAll();

  el('d-gmv').textContent = fC(C.G);
  el('d-ats').textContent = '₹' + f2(C.A);
  el('d-1txn').textContent = fN(C.o1);

  const rows = [
    { l: 'NFA USERS', ds: fN(g('nfa')), ms: fN(g('nfa')), ws: fN(g('nfa')), mth: fN(g('nfa')), tot: fN(g('nfa')) },
    { l: 'TOTAL USERS', ds: fN(C.ds.u), ms: fN(g('ms_u')), ws: fN(g('ws_u')), mth: fN(g('mth_u')), tot: fN(C.ds.u + g('ms_u') + g('ws_u') + g('mth_u')) },
    { l: 'TOTAL M0 TXNS', ds: fN(C.ds.t), ms: fN(C.ms.t), ws: fN(C.ws.t), mth: fN(C.mth.t), tot: fN(C.T) },
    { l: 'TXN CONTRIBUTION %', ds: pct(C.ds.tc), ms: pct(C.ms.tc), ws: pct(C.ws.tc), mth: pct(C.mth.tc), tot: '100%' },
    { l: 'FREQUENCY', ds: f2(C.ds.fa), ms: f2(g('ms_freq')), ws: f2(g('ws_freq')), mth: f2(g('mth_freq')), tot: '—' },
    { l: 'FT_ATS (₹)', ds: '₹' + f2(g('ds_ft_ats')), ms: '₹' + f2(g('ms_ft_ats')), ws: '₹' + f2(g('ws_ft_ats')), mth: '₹' + f2(g('mth_ft_ats')), tot: '—' },
    { l: 'M0_ATS (₹)', ds: '₹' + f2(C.ds.a), ms: '₹' + f2(g('ms_m0_ats')), ws: '₹' + f2(g('ws_m0_ats')), mth: '₹' + f2(g('mth_m0_ats')), tot: '₹' + f2(C.A), total: true },
    { l: 'ATS CONTRIBUTION (#)', ds: '₹' + f2(C.ds.acn), ms: '₹' + f2(C.ms.acn), ws: '₹' + f2(C.ws.acn), mth: '₹' + f2(C.mth.acn), tot: '₹' + f2(C.ds.acn + C.ms.acn + C.ws.acn + C.mth.acn) },
    { l: 'ATS CONTRIBUTION (%)', ds: pct(C.ds.acp), ms: pct(C.ms.acp), ws: pct(C.ws.acp), mth: pct(C.mth.acp), tot: '100%' },
    { l: '1ST TRANSACTIONS', ds: fN(C.ds.o1), ms: fN(C.ms.o1), ws: fN(C.ws.o1), mth: fN(C.mth.o1), tot: fN(C.o1) },
    { l: 'GMV', ds: fC(C.ds.g), ms: fC(C.ms.g), ws: fC(C.ws.g), mth: fC(C.mth.g), tot: fC(C.G), total: true },
    { l: 'GMV CONTRIBUTION %', ds: pct(C.ds.gc), ms: pct(C.ms.gc), ws: pct(C.ws.gc), mth: pct(C.mth.gc), tot: '100%' }
  ];

  el('dt-body').innerHTML = rows.map((row) => {
    return `<tr class="${row.total ? 'tr-tot' : ''}"><td>${row.l}</td><td class="c-ds">${row.ds}</td><td class="c-ms">${row.ms}</td><td class="c-ws">${row.ws}</td><td class="c-mth">${row.mth}</td><td>${row.tot}</td></tr>`;
  }).join('');

  const gmvData = [
    { l: 'DS', v: C.ds.gc, c: DS },
    { l: 'MANUAL', v: C.ms.gc, c: MS },
    { l: 'WEEKLY', v: C.ws.gc, c: WS },
    { l: 'MONTHLY', v: C.mth.gc, c: MTH }
  ];
  el('gmv-cbars').innerHTML = gmvData.map((item) => {
    return `<div class="cbar"><div class="cbar-top"><span class="cbar-name">${item.l}</span><span class="cbar-pct">${(item.v * 100).toFixed(1)}%</span></div><div class="cbar-track"><div class="cbar-fill" style="width:${item.v * 100}%;background:${item.c}"></div></div></div>`;
  }).join('');

  const atsMax = Math.max(C.ds.acn, C.ms.acn, C.ws.acn, C.mth.acn) || 1;
  const atsData = [
    { l: 'DS', v: C.ds.acn, c: DS },
    { l: 'MANUAL', v: C.ms.acn, c: MS },
    { l: 'WEEKLY', v: C.ws.acn, c: WS },
    { l: 'MONTHLY', v: C.mth.acn, c: MTH }
  ];
  el('ats-cbars').innerHTML = atsData.map((item) => {
    return `<div class="cbar"><div class="cbar-top"><span class="cbar-name">${item.l}</span><span class="cbar-pct">₹${item.v.toFixed(2)}</span></div><div class="cbar-track"><div class="cbar-fill" style="width:${item.v / atsMax * 100}%;background:${item.c}"></div></div></div>`;
  }).join('');

  mkc('ch-gmv', {
    type: 'bar',
    data: {
      labels: ['DS', 'MANUAL', 'WEEKLY', 'MONTHLY'],
      datasets: [{ data: [C.ds.g, C.ms.g, C.ws.g, C.mth.g], backgroundColor: ['#3CD7FF', '#FFB787', '#4AF6C3', '#FFB4AB'], borderWidth: 0, borderRadius: 3 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { ...TT, callbacks: { label: (ctx) => ' ' + fC(ctx.raw) } } },
      scales: { x: AX(), y: AX((value) => fC(value)) }
    }
  });

  mkc('ch-ats', {
    type: 'bar',
    data: {
      labels: ['ATS ₹' + f2(C.A)],
      datasets: [
        { label: 'DS', data: [C.ds.acn], backgroundColor: '#3CD7FF', borderWidth: 0 },
        { label: 'MS', data: [C.ms.acn], backgroundColor: '#FFB787', borderWidth: 0 },
        { label: 'WS', data: [C.ws.acn], backgroundColor: '#4AF6C3', borderWidth: 0 },
        { label: 'MTH', data: [C.mth.acn], backgroundColor: '#FFB4AB', borderWidth: 0 }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: true, position: 'bottom', labels: { color: isLM() ? '#4A5568' : '#666', font: { size: 9, family: MN }, boxWidth: 10, padding: 8 } },
        tooltip: { ...TT, callbacks: { label: (ctx) => ' ' + ctx.dataset.label + ': ₹' + ctx.raw.toFixed(2) + ' (' + ((ctx.raw / Math.max(C.A, 1e-9)) * 100).toFixed(1) + '%)' } }
      },
      scales: {
        x: { stacked: true, ...AX((value) => '₹' + value) },
        y: { stacked: true, ticks: { color: isLM() ? '#0B8A5A' : '#4AF6C3', font: { family: MN, size: 10, weight: 'bold' } } }
      }
    }
  });

  mkc('ch-1txn', {
    type: 'bar',
    data: {
      labels: ['DS', 'MANUAL', 'WEEKLY', 'MONTHLY'],
      datasets: [{ label: '1st Transactions', data: [C.ds.o1, C.ms.o1, C.ws.o1, C.mth.o1], backgroundColor: ['#3CD7FF', '#FFB787', '#4AF6C3', '#FFB4AB'], borderWidth: 0, borderRadius: 3 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { ...TT, callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + fN(ctx.raw) } } },
      scales: { x: AX(), y: AX((value) => fN(value)) }
    }
  });

  mkc('ch-dsur', {
    type: 'bar',
    data: {
      labels: ['D0', 'W0', 'M0'],
      datasets: [{ data: [g('ds_ur1'), g('ds_ur7'), g('ds_ur30')], backgroundColor: ['#00FFFF50', '#00FFFFAA', '#3CD7FF'], borderWidth: 0, borderRadius: 3 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { ...TT, callbacks: { label: (ctx) => ' Update rate: ' + ctx.raw + '%' } } },
      scales: { x: AX(), y: AX((value) => value + '%') }
    }
  });

  mkc('ch-ats-pie', {
    type: 'doughnut',
    data: {
      labels: ['DS', 'MS', 'WS', 'MTH'],
      datasets: [{ data: [C.ds.acp * 100, C.ms.acp * 100, C.ws.acp * 100, C.mth.acp * 100], backgroundColor: ['#3CD7FF', '#FFB787', '#4AF6C3', '#FFB4AB'], borderColor: isLM() ? '#EAF4F8' : '#0E0E0E', borderWidth: 2 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '58%',
      plugins: {
        legend: { display: true, position: 'right', labels: { color: isLM() ? '#4A5568' : '#666', font: { size: 9, family: MN }, boxWidth: 8, padding: 6 } },
        tooltip: { ...TT, callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + ctx.raw.toFixed(1) + '%' } }
      }
    }
  });

  mkc('ch-gmv-pie', {
    type: 'doughnut',
    data: {
      labels: ['DS', 'MS', 'WS', 'MTH'],
      datasets: [{ data: [C.ds.gc * 100, C.ms.gc * 100, C.ws.gc * 100, C.mth.gc * 100], backgroundColor: ['#3CD7FF', '#FFB787', '#4AF6C3', '#FFB4AB'], borderColor: isLM() ? '#EAF4F8' : '#0E0E0E', borderWidth: 2 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '58%',
      plugins: {
        legend: { display: true, position: 'right', labels: { color: isLM() ? '#4A5568' : '#666', font: { size: 9, family: MN }, boxWidth: 8, padding: 6 } },
        tooltip: { ...TT, callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + ctx.raw.toFixed(1) + '%' } }
      }
    }
  });

  mkc('ch-users-pie', {
    type: 'doughnut',
    data: {
      labels: ['DS', 'MS', 'WS', 'MTH'],
      datasets: [{ data: [C.ds.u, g('ms_u'), g('ws_u'), g('mth_u')], backgroundColor: ['#3CD7FF', '#FFB787', '#4AF6C3', '#FFB4AB'], borderColor: isLM() ? '#EAF4F8' : '#0E0E0E', borderWidth: 2 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '58%',
      plugins: {
        legend: { display: true, position: 'right', labels: { color: isLM() ? '#4A5568' : '#666', font: { size: 9, family: MN }, boxWidth: 8, padding: 6 } },
        tooltip: { ...TT, callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + fN(ctx.raw) } }
      }
    }
  });

  const updUsers = g('ds_upd_u');
  const nonUpdUsers = g('ds_nu_u');
  const totalDsUsers = updUsers + nonUpdUsers || 1;
  const updPct = updUsers / totalDsUsers * 100;

  const updCards = [
    { l: 'UPDATER USERS', v: fN(updUsers), pct: updPct.toFixed(1) + '%', col: '#3CD7FF' },
    { l: 'UPD TXNS', v: fN(C.ds.upd_t), pct: (C.ds.t > 0 ? C.ds.upd_t / C.ds.t * 100 : 0).toFixed(1) + '%', col: '#3CD7FF' },
    { l: 'UPD ATS', v: '₹' + f2(g('ds_upd_ats')), pct: 'nu ₹' + f2(g('ds_nu_ats')), col: '#3CD7FF' },
    { l: 'NON-UPD USERS', v: fN(nonUpdUsers), pct: (100 - updPct).toFixed(1) + '%', col: isLM() ? '#8A96A8' : '#666' },
    { l: 'NON-UPD TXNS', v: fN(C.ds.nu_t), pct: (C.ds.t > 0 ? C.ds.nu_t / C.ds.t * 100 : 0).toFixed(1) + '%', col: isLM() ? '#8A96A8' : '#666' }
  ];

  if (el('ds-split-cards')) {
    el('ds-split-cards').innerHTML = updCards.map((card) => {
      return `<div style="background:${isLM() ? '#EAF4F8' : '#0A0A0A'};border:1px solid ${isLM() ? '#BCC6D5' : '#222'};padding:7px 10px;"><div style="font-size:8px;color:${card.col};letter-spacing:0.08em;font-weight:600;margin-bottom:3px">${card.l}</div><div style="font-size:13px;font-family:var(--mono);color:${isLM() ? '#0B0E14' : '#EEE'};font-weight:600">${card.v}</div><div style="font-size:9px;color:${card.col};margin-top:2px;font-family:var(--mono)">${card.pct}</div></div>`;
    }).join('');
  }

  mkc('ch-dssplit', {
    type: 'bar',
    data: {
      labels: ['TXNS', 'GMV', 'USERS'],
      datasets: [
        { label: 'UPDATERS', data: [C.ds.t > 0 ? C.ds.upd_t / C.ds.t * 100 : 0, C.ds.g > 0 ? C.ds.upd_g / C.ds.g * 100 : 0, updUsers / totalDsUsers * 100], backgroundColor: '#3CD7FF', borderWidth: 0 },
        { label: 'NON-UPD', data: [C.ds.t > 0 ? C.ds.nu_t / C.ds.t * 100 : 0, C.ds.g > 0 ? C.ds.nu_g / C.ds.g * 100 : 0, nonUpdUsers / totalDsUsers * 100], backgroundColor: isLM() ? '#CDD2DB' : 'rgba(255,255,255,0.15)', borderWidth: 0 }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: true, position: 'bottom', labels: { color: isLM() ? '#4A5568' : '#666', font: { size: 9, family: MN }, boxWidth: 10, padding: 8 } },
        tooltip: { ...TT, callbacks: { label: (ctx) => ' ' + ctx.dataset.label + ': ' + ctx.raw.toFixed(1) + '%' } }
      },
      scales: { x: { stacked: true, min: 0, max: 100, ...AX((value) => value + '%') }, y: { stacked: true, ...AX() } }
    }
  });
}

let SS = {};
let simType = 'ds';
let LOCKS = {};
let totalUsersLocked = { ds: false, ms: false, ws: false, mth: false };

function initSim() {
  SS = {
    nfa: g('nfa'),
    ds_conv: (() => {
      const total = g('ds_upd_u') + g('ds_nu_u');
      return total > 0 ? g('ds_upd_u') / total * 100 : 0;
    })(),
    ds_upd_u: g('ds_upd_u'),
    ds_upd_freq: g('ds_upd_freq'),
    ds_upd_ats: g('ds_upd_ats'),
    ds_nu_u: g('ds_nu_u'),
    ds_nu_freq: g('ds_nu_freq'),
    ds_nu_ats: g('ds_nu_ats'),
    ds_act: g('ds_act'),
    ms_u: g('ms_u'),
    ms_freq: g('ms_freq'),
    ms_ats: g('ms_m0_ats'),
    ms_act: g('ms_act'),
    ws_u: g('ws_u'),
    ws_freq: g('ws_freq'),
    ws_ats: g('ws_m0_ats'),
    ws_act: g('ws_act'),
    mth_u: g('mth_u'),
    mth_freq: g('mth_freq'),
    mth_ats: g('mth_m0_ats'),
    mth_act: g('mth_act')
  };
  LOCKS = {};
  totalUsersLocked = { ds: false, ms: false, ws: false, mth: false };
}

function calcSim(state) {
  const du = state.ds_upd_u * state.ds_upd_freq;
  const dnu = state.ds_nu_u * state.ds_nu_freq;
  const ds_t = du + dnu;
  const ds_g = du * state.ds_upd_ats + dnu * state.ds_nu_ats;
  const ds_a = ds_t > 0 ? ds_g / ds_t : 0;

  const ms_t = state.ms_u * state.ms_freq;
  const ms_g = ms_t * state.ms_ats;
  const ms_a = state.ms_ats;

  const ws_t = state.ws_u * state.ws_freq;
  const ws_g = ws_t * state.ws_ats;
  const ws_a = state.ws_ats;

  const mth_t = state.mth_u * state.mth_freq;
  const mth_g = mth_t * state.mth_ats;
  const mth_a = state.mth_ats;

  const ds_1 = state.nfa * state.ds_act / 100;
  const ms_1 = state.nfa * state.ms_act / 100;
  const ws_1 = state.nfa * state.ws_act / 100;
  const mth_1 = state.nfa * state.mth_act / 100;
  const o1 = ds_1 + ms_1 + ws_1 + mth_1;

  const T = ds_t + ms_t + ws_t + mth_t;
  const G = ds_g + ms_g + ws_g + mth_g;

  return {
    ds_t, ms_t, ws_t, mth_t,
    ds_g, ms_g, ws_g, mth_g,
    ds_a, ms_a, ws_a, mth_a,
    ds_1, ms_1, ws_1, mth_1,
    o1,
    T,
    G,
    A: T > 0 ? G / T : 0,
    nfa: state.nfa
  };
}

function getBase(key) {
  if (key === 'ds_conv') {
    const total = g('ds_upd_u') + g('ds_nu_u');
    return total > 0 ? g('ds_upd_u') / total * 100 : 0;
  }
  const mapping = { ms_ats: 'ms_m0_ats', ws_ats: 'ws_m0_ats', mth_ats: 'mth_m0_ats' };
  return parseFloat(el(mapping[key] || key)?.value) || 0;
}

function getSS(key) {
  return SS[key] !== undefined ? SS[key] : getBase(key);
}

const LDEFS = {
  ds: {
    colHex: '#3CD7FF',
    title: 'DAILY SAVINGS (DS)',
    levers: [
      { k: 'ds_conv', l: 'UPDATE CONV RATE %', min: 0, max: 100, step: 0.1, fmt: (value) => value.toFixed(2) + '%', isConv: true, dep: '→ drives UPDATER/NON-UPD split' },
      { k: 'ds_act', l: 'ACTIVATION RATE %', min: 0, max: 100, step: 0.1, fmt: (value) => value.toFixed(1) + '%' },
      { k: 'ds_upd_u', l: 'UPDATER USERS', min: 10000, max: 5000000, step: 10000, fmt: (value) => fN(value) },
      { k: 'ds_upd_freq', l: 'UPDATER FREQ', min: 1, max: 40, step: 0.1, fmt: (value) => value.toFixed(2) },
      { k: 'ds_upd_ats', l: 'UPDATER ATS (₹)', min: 50, max: 500, step: 0.5, fmt: (value) => '₹' + value.toFixed(2) },
      { k: 'ds_nu_u', l: 'NON-UPD USERS', min: 100000, max: 20000000, step: 10000, fmt: (value) => fN(value) },
      { k: 'ds_nu_freq', l: 'NON-UPD FREQ', min: 1, max: 40, step: 0.1, fmt: (value) => value.toFixed(2) },
      { k: 'ds_nu_ats', l: 'NON-UPD ATS (₹)', min: 10, max: 300, step: 0.5, fmt: (value) => '₹' + value.toFixed(2) }
    ]
  },
  ms: {
    colHex: '#FFB787',
    title: 'MANUAL SAVINGS (MS)',
    levers: [
      { k: 'ms_act', l: 'ACTIVATION RATE %', min: 0, max: 100, step: 0.1, fmt: (value) => value.toFixed(1) + '%' },
      { k: 'ms_u', l: 'ACTIVE USERS', min: 10000, max: 10000000, step: 10000, fmt: (value) => fN(value) },
      { k: 'ms_freq', l: 'FREQUENCY', min: 1, max: 20, step: 0.1, fmt: (value) => value.toFixed(2) },
      { k: 'ms_ats', l: 'M0 ATS (₹)', min: 10, max: 2000, step: 5, fmt: (value) => '₹' + value.toFixed(0) }
    ]
  },
  ws: {
    colHex: '#3CE36A',
    title: 'WEEKLY SAVINGS (WS)',
    levers: [
      { k: 'ws_act', l: 'ACTIVATION RATE %', min: 0, max: 100, step: 0.1, fmt: (value) => value.toFixed(1) + '%' },
      { k: 'ws_u', l: 'ACTIVE USERS', min: 10000, max: 10000000, step: 10000, fmt: (value) => fN(value) },
      { k: 'ws_freq', l: 'FREQUENCY', min: 1, max: 10, step: 0.1, fmt: (value) => value.toFixed(2) },
      { k: 'ws_ats', l: 'M0 ATS (₹)', min: 10, max: 5000, step: 10, fmt: (value) => '₹' + value.toFixed(0) }
    ]
  },
  mth: {
    colHex: '#FFB4AB',
    title: 'MONTHLY SAVINGS (MTH)',
    levers: [
      { k: 'mth_act', l: 'ACTIVATION RATE %', min: 0, max: 100, step: 0.1, fmt: (value) => value.toFixed(1) + '%' },
      { k: 'mth_u', l: 'ACTIVE USERS', min: 10000, max: 5000000, step: 5000, fmt: (value) => fN(value) },
      { k: 'mth_freq', l: 'FREQUENCY', min: 1, max: 5, step: 0.1, fmt: (value) => value.toFixed(2) },
      { k: 'mth_ats', l: 'M0 ATS (₹)', min: 50, max: 10000, step: 50, fmt: (value) => '₹' + value.toFixed(0) }
    ]
  }
};

function allLevers() {
  return Object.values(LDEFS).flatMap((definition) => definition.levers).concat([
    { k: 'nfa', fmt: fN, step: 1000, min: 10000, max: 2000000 },
    { k: 'ds_upd_u', fmt: fN, step: 10000, min: 0, max: 5000000 },
    { k: 'ds_nu_u', fmt: fN, step: 50000, min: 0, max: 20000000 }
  ]);
}

function mkSlider(lever, colorHex) {
  const value = getSS(lever.k);
  const base = getBase(lever.k);
  const delta = value - base;
  const show = Math.abs(delta) > 0.001;
  const decimals = lever.step < 1 ? 2 : 0;
  const isLocked = !!LOCKS[lever.k];
  const isConv = !!lever.isConv;
  const isATS = lever.k.endsWith('_ats');
  const bgBorder = isConv
    ? 'border-left:3px solid var(--acc);padding-left:9px;background:rgba(0,255,255,0.04);'
    : isATS
      ? 'border-left:2px solid rgba(0,255,255,0.3);padding-left:9px;'
      : '';

  return `<div class="sg" id="sg-wrap-${lever.k}" style="${bgBorder}">
    <div class="sg-top">
      <div style="display:flex;align-items:center;gap:5px;flex:1;min-width:0;overflow:hidden;">
        ${!isConv ? `<button id="sg-lock-${lever.k}" onclick="toggleLock('${lever.k}')" title="${isLocked ? 'Unlock' : 'Lock'}" style="width:16px;height:16px;flex-shrink:0;background:${isLocked ? colorHex : 'none'};border:1px solid ${isLocked ? colorHex : 'var(--bdr-3)'};color:${isLocked ? '#001122' : 'var(--tx-4)'};font-size:8px;cursor:pointer;padding:0;font-family:var(--mono);transition:all 0.1s">${isLocked ? '■' : '□'}</button>` : ''}
        <span class="sg-lbl" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${isConv ? 'color:var(--acc);font-weight:600' : isATS ? 'color:var(--acc)' : ''}">${lever.l}${lever.dep ? `<span style="font-size:8px;color:var(--tx-4);margin-left:3px">${lever.dep}</span>` : ''}</span>
      </div>
      <div class="sg-right">
        <span id="sg-badge-${lever.k}" class="sg-badge${show ? ' ' + (delta >= 0 ? 'up' : 'dn') : ''}">${show ? (delta >= 0 ? '+' : '') + lever.fmt(delta) : ''}</span>
        <button id="sg-rst-${lever.k}" onclick="levReset('${lever.k}')" style="display:${show ? 'inline-flex' : 'none'};align-items:center;justify-content:center;width:18px;height:18px;background:none;border:1px solid var(--bdr-3);color:var(--tx-4);font-size:9px;font-family:var(--mono);cursor:pointer;padding:0;">↺</button>
        <input id="sg-num-${lever.k}" class="sg-num" type="number" min="${lever.min}" max="${lever.max}" step="${lever.step}" value="${parseFloat(value).toFixed(decimals)}" ${isLocked ? 'readonly style="opacity:0.55;cursor:not-allowed"' : ''} oninput="levN('${lever.k}',this.value,'${lever.min}','${lever.max}')" onkeydown="if(event.key==='Enter'){levN('${lever.k}',this.value,'${lever.min}','${lever.max}');this.blur();}" onblur="levN('${lever.k}',this.value,'${lever.min}','${lever.max}')">
      </div>
    </div>
    <input id="sg-range-${lever.k}" type="range" min="${lever.min}" max="${lever.max}" step="${lever.step}" value="${value}" oninput="levR('${lever.k}',this.value)" ${isLocked ? 'disabled' : ''} style="accent-color:${isConv ? 'var(--acc)' : colorHex};${isLocked ? 'opacity:0.3;cursor:not-allowed;' : ''}">
    <div class="sg-bounds"><span>${lever.fmt(lever.min)}</span><span>BASELINE ${lever.fmt(base)}</span><span>${lever.fmt(lever.max)}</span></div>
  </div>`;
}

function toggleLock(key) {
  LOCKS[key] = !LOCKS[key];
  renderLevers();
  updateSim();
}

function patchLeverDisplay(key) {
  const lever = allLevers().find((item) => item.k === key);
  if (!lever) {
    return;
  }

  const value = getSS(key);
  const base = getBase(key);
  const delta = value - base;
  const show = Math.abs(delta) > 0.001;
  const badge = document.getElementById('sg-badge-' + key);
  const range = document.getElementById('sg-range-' + key);
  const number = document.getElementById('sg-num-' + key);
  const reset = document.getElementById('sg-rst-' + key);

  if (badge) {
    badge.className = 'sg-badge' + (show ? ' ' + (delta >= 0 ? 'up' : 'dn') : '');
    badge.textContent = show ? (delta >= 0 ? '+' : '') + lever.fmt(delta) : '';
  }
  if (reset) {
    reset.style.display = show ? 'inline-flex' : 'none';
  }
  if (range && document.activeElement !== range) {
    range.value = value;
  }
  if (number && document.activeElement !== number) {
    number.value = parseFloat(value).toFixed((lever.step || 1) < 1 ? 2 : 0);
  }
}

function applyCascade(key) {
  const dsTotal = g('ds_upd_u') + g('ds_nu_u');
  if (key === 'ds_conv') {
    const rate = Math.max(0, Math.min(100, SS.ds_conv || 0));
    SS.ds_upd_u = Math.round(dsTotal * rate / 100);
    SS.ds_nu_u = dsTotal - SS.ds_upd_u;
    ['ds_upd_u', 'ds_nu_u'].forEach((leverKey) => {
      const number = document.getElementById('sg-num-' + leverKey);
      const range = document.getElementById('sg-range-' + leverKey);
      if (number && document.activeElement !== number) number.value = Math.round(SS[leverKey]);
      if (range && document.activeElement !== range) range.value = SS[leverKey];
    });
  } else if (key === 'ds_upd_u' || key === 'ds_nu_u') {
    SS.ds_conv = dsTotal > 0 ? SS.ds_upd_u / dsTotal * 100 : 0;
    const number = document.getElementById('sg-num-ds_conv');
    const range = document.getElementById('sg-range-ds_conv');
    if (number && document.activeElement !== number) number.value = (SS.ds_conv || 0).toFixed(2);
    if (range && document.activeElement !== range) range.value = SS.ds_conv;
  }
}

function levR(key, value) {
  if (LOCKS[key]) {
    return;
  }
  const parsed = parseFloat(value);
  if (isNaN(parsed)) {
    return;
  }
  SS[key] = parsed;
  applyCascade(key);
  updateSim();
  patchLeverDisplay(key);
}

function levN(key, value, min, max) {
  if (LOCKS[key]) {
    return;
  }
  const parsed = parseFloat(value);
  if (isNaN(parsed) || value === '' || value === '-') {
    return;
  }
  SS[key] = Math.max(parseFloat(min), Math.min(parseFloat(max), parsed));
  applyCascade(key);
  updateSim();
  patchLeverDisplay(key);
}

function levCommit(key, value, min, max) {
  levN(key, value, min, max);
}

function levReset(key) {
  SS[key] = getBase(key);
  LOCKS[key] = false;
  applyCascade(key);
  renderLevers();
  updateSim();
}

function updateSim() {
  const sim = calcSim(SS);

  function ns(valueId, deltaId, baseId, simulatedValue, actualValue, formatter) {
    el(valueId).textContent = formatter(simulatedValue);
    const delta = simulatedValue - actualValue;
    const percent = actualValue > 0 ? delta / actualValue * 100 : 0;
    el(deltaId).innerHTML = `<span style="color:${dc(delta)}">${delta >= 0 ? '+' : ''}${formatter(delta)} (${delta >= 0 ? '+' : ''}${percent.toFixed(1)}%)</span>`;
    el(baseId).textContent = 'ACTUAL: ' + formatter(actualValue);
  }

  ns('s-gmv-v', 's-gmv-d', 's-gmv-b', sim.G, C.G, fC);
  ns('s-ats-v', 's-ats-d', 's-ats-b', sim.A, C.A, (value) => '₹' + f2(value));
  ns('s-nfa-v', 's-nfa-d', 's-nfa-b', sim.o1, C.o1, fN);
  updateRTResults();

  const baseline = C;
  const dRow = (label, act, simV, formatter, isATS) => ({ label, act, simV, delta: simV - act, fmt: formatter, isATS: !!isATS });
  const rows = [
    dRow('DS Updater Users', baseline.ds.upd_t / Math.max(1, g('ds_upd_freq')), getSS('ds_upd_u'), fN),
    dRow('DS Non-Upd Users', g('ds_nu_u'), getSS('ds_nu_u'), fN),
    dRow('DS 1st Txns', baseline.ds.o1, sim.ds_1, fN),
    dRow('DS Repeat Txns', baseline.ds.upd_t + baseline.ds.nu_t, sim.ds_t, fN),
    dRow('DS TOTAL Txns', baseline.ds.t, sim.ds_t, fN),
    dRow('DS GMV', baseline.ds.g, sim.ds_g, fC),
    dRow('DS ATS (₹)', baseline.ds.a, sim.ds_a, (value) => '₹' + f2(value), true),
    null,
    dRow('Manual 1st Txns', baseline.ms.o1, sim.ms_1, fN),
    dRow('Manual Repeat Txns', baseline.ms.t, sim.ms_t, fN),
    dRow('Manual TOTAL Txns', baseline.ms.t, sim.ms_t, fN),
    dRow('Manual GMV', baseline.ms.g, sim.ms_g, fC),
    dRow('Manual ATS (₹)', baseline.ms.a, sim.ms_a, (value) => '₹' + f2(value), true),
    null,
    dRow('Weekly 1st Txns', baseline.ws.o1, sim.ws_1, fN),
    dRow('Weekly TOTAL Txns', baseline.ws.t, sim.ws_t, fN),
    dRow('Weekly GMV', baseline.ws.g, sim.ws_g, fC),
    dRow('Weekly ATS (₹)', baseline.ws.a, sim.ws_a, (value) => '₹' + f2(value), true),
    null,
    dRow('Monthly 1st Txns', baseline.mth.o1, sim.mth_1, fN),
    dRow('Monthly TOTAL Txns', baseline.mth.t, sim.mth_t, fN),
    dRow('Monthly GMV', baseline.mth.g, sim.mth_g, fC),
    dRow('Monthly ATS (₹)', baseline.mth.a, sim.mth_a, (value) => '₹' + f2(value), true)
  ];

  const totRows = [
    dRow('TOTAL GMV', baseline.G, sim.G, fC),
    dRow('TOTAL TXNS', baseline.T, sim.T, fN),
    dRow('OVERALL ATS (₹)', baseline.A, sim.A, (value) => '₹' + f2(value), true),
    dRow('TOTAL 1ST TXNS (NFA×act%)', baseline.o1, sim.o1, fN)
  ];

  const mkTr = (row, isSep) => {
    const delta = row.delta;
    const deltaColor = delta > 0.0001 ? POS : delta < -0.0001 ? NEG : 'var(--tx-3)';
    const atsClass = row.isATS ? 'class="casc-ats"' : '';
    return `<tr ${atsClass} ${isSep ? 'class="tr-sep"' : ''}>
      <td style="${row.isATS ? 'color:var(--acc);font-weight:700' : ''}">${row.label}${row.isATS ? ' <span class="ats-hl" style="font-size:8px">★ATS</span>' : ''}</td>
      <td style="${row.isATS ? 'color:var(--acc)' : ''}">${row.fmt(row.act)}</td>
      <td style="${row.isATS ? 'color:var(--acc);font-weight:700' : ''}">${row.fmt(row.simV)}</td>
      <td style="color:${deltaColor};font-weight:${Math.abs(delta) > 0.0001 ? '700' : '400'}">${delta >= 0 ? '+' : ''}${row.fmt(delta)}</td>
    </tr>`;
  };

  el('sim-cascade').innerHTML = `<div class="ccard">
    <div class="ccard-hdr" style="display:flex;justify-content:space-between;align-items:center">
      <span>DEPENDENCY CASCADE — DOWNSTREAM IMPACT</span>
      <span style="font-size:9px;color:var(--tx-4)"><span class="ats-hl">★ATS</span> rows highlighted · Activation rate tracked separately</span>
    </div>
    <div style="padding:0;overflow-x:auto">
      <table class="casc-tbl">
        <thead><tr><th>METRIC</th><th>ACTUAL (BASELINE)</th><th>SIMULATED</th><th>DELTA</th></tr></thead>
        <tbody>
          ${rows.map((row) => row === null ? '<tr><td colspan="4" style="height:4px;background:var(--bdr);padding:0"></td></tr>' : mkTr(row, false)).join('')}
          ${totRows.map((row) => mkTr(row, true)).join('')}
        </tbody>
      </table>
    </div>
  </div>`;

  mkc('ch-sim', {
    type: 'bar',
    data: {
      labels: ['DS', 'MANUAL', 'WEEKLY', 'MONTHLY'],
      datasets: [
        { label: 'ACTUAL', data: [baseline.ds.g, baseline.ms.g, baseline.ws.g, baseline.mth.g], backgroundColor: ['#00FFFF40', '#7C6FFF40', '#4AF6C340', '#FF6EC740'], borderColor: ['#3CD7FF', '#FFB787', '#4AF6C3', '#FFB4AB'], borderWidth: 1.5 },
        { label: 'SIMULATED', data: [sim.ds_g, sim.ms_g, sim.ws_g, sim.mth_g], backgroundColor: ['#3CD7FF', '#FFB787', '#4AF6C3', '#FFB4AB'], borderWidth: 2 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: LEG, tooltip: { ...TT, callbacks: { label: (ctx) => ' ' + ctx.dataset.label + ': ' + fC(ctx.raw) } } },
      scales: { x: AX(), y: AX((value) => fC(value)) }
    }
  });
}

function resetSim() {
  initSim();
  LOCKS = {};
  totalUsersLocked = { ds: false, ms: false, ws: false, mth: false };
  coreFixedTypes = { ds: false, ms: false, ws: false, mth: false };
  coreTgtATS = '';
  coreTgtGMV = '';
  renderLevers();
  updateSim();
}

function updateRTResults() {
  const targetGmv = parseFloat(el('rt-gmv')?.value) || 0;
  const targetAts = parseFloat(el('rt-ats')?.value) || 0;
  const reqTxns = C.A > 0 && targetGmv > 0 ? targetGmv / C.A : 0;
  const gmvDelta = targetGmv > 0 ? targetGmv - C.G : 0;
  const reqGmvAts = targetAts > 0 ? targetAts * C.T : 0;
  const atsGmvDelta = targetAts > 0 ? reqGmvAts - C.G : 0;

  if (el('rt-gmv-results')) {
    el('rt-gmv-results').innerHTML = targetGmv > 0
      ? `<div class="rt-row"><label>CURRENT GMV</label><span class="rt-val">${fC(C.G)}</span></div>
         <div class="rt-row"><label>DELTA NEEDED</label><span class="rt-val" style="color:${dc(gmvDelta)}">${gmvDelta >= 0 ? '+' : ''}${fC(gmvDelta)}</span></div>
         <div class="rt-row"><label>REQUIRED TXNS</label><span class="rt-val">${fN(reqTxns)} at ATS ₹${f2(C.A)}</span></div>
         <div class="rt-row"><label>TXNS DELTA</label><span class="rt-val" style="color:${dc(reqTxns - C.T)}">${reqTxns >= C.T ? '+' : ''}${fN(reqTxns - C.T)}</span></div>`
      : '<div style="font-size:10px;color:var(--tx-4);padding:4px 0">ENTER TARGET GMV TO ANALYZE</div>';
  }

  if (el('rt-ats-results')) {
    el('rt-ats-results').innerHTML = targetAts > 0
      ? `<div class="rt-row"><label>CURRENT <span class="ats-hl">ATS</span></label><span class="rt-val"><span class="ats-hl">₹${f2(C.A)}</span></span></div>
         <div class="rt-row"><label>ATS DELTA</label><span class="rt-val" style="color:${dc(targetAts - C.A)}">${(targetAts - C.A) >= 0 ? '+' : ''}₹${f2(targetAts - C.A)}</span></div>
         <div class="rt-row"><label>REQUIRED GMV</label><span class="rt-val">${fC(reqGmvAts)} at ${fN(C.T)} txns</span></div>
         <div class="rt-row"><label>GMV DELTA</label><span class="rt-val" style="color:${dc(atsGmvDelta)}">${atsGmvDelta >= 0 ? '+' : ''}${fC(atsGmvDelta)}</span></div>`
      : '<div style="font-size:10px;color:var(--tx-4);padding:4px 0">ENTER TARGET ATS TO ANALYZE</div>';
  }
}

let coreFixedTypes = { ds: false, ms: false, ws: false, mth: false };
let coreTgtATS = '';
let coreTgtGMV = '';

function renderCoreLevers() {
  const baseNfa = getBase('nfa');
  const currentNfa = getSS('nfa');
  const deltaNfa = currentNfa - baseNfa;
  const show = Math.abs(deltaNfa) > 0.001;
  const isLocked = !!LOCKS.nfa;

  const typeATS = { ds: C.ds.a, ms: C.ms.a || g('ms_m0_ats'), ws: C.ws.a || g('ws_m0_ats'), mth: C.mth.a || g('mth_m0_ats') };
  const typeTc = { ds: C.ds.tc, ms: C.ms.tc, ws: C.ws.tc, mth: C.mth.tc };
  const tATS = parseFloat(coreTgtATS) || 0;
  const tGMV = parseFloat(coreTgtGMV) || 0;
  const effectiveTarget = tATS > 0 ? tATS : (tGMV > 0 && C.T > 0 ? tGMV / C.T : 0);
  const solved = { ds: null, ms: null, ws: null, mth: null };

  if (effectiveTarget > 0) {
    const fixed = ['ds', 'ms', 'ws', 'mth'].reduce((sum, type) => coreFixedTypes[type] ? sum + typeTc[type] * typeATS[type] : sum, 0);
    const freeTypes = ['ds', 'ms', 'ws', 'mth'].filter((type) => !coreFixedTypes[type]);
    const freeCurrent = freeTypes.reduce((sum, type) => sum + typeTc[type] * typeATS[type], 0);
    const needed = effectiveTarget - fixed;
    const multiplier = freeCurrent > 0 ? needed / freeCurrent : 0;
    freeTypes.forEach((type) => {
      solved[type] = Math.max(0, typeATS[type] * multiplier);
    });
  }

  const TCOLS = { ds: '#3CD7FF', ms: '#FFB787', ws: '#4AF6C3', mth: '#FFB4AB' };
  const TLBL = { ds: 'Daily Savings', ms: 'Manual', ws: 'Weekly', mth: 'Monthly' };
  const lightMode = isLM();

  el('sim-levers').innerHTML = `
    <div class="lv-panel" style="margin-bottom:1px">
      <div class="lv-panel-hdr">
        <div class="dot" style="background:#888"></div>
        <span class="ttl">NFA USERS LEVER</span>
        <span style="margin-left:auto;font-size:9px;color:var(--tx-4)">Drives all 1st Transaction counts</span>
      </div>
      <div class="lv-panel-body">
        <div class="sg" id="sg-wrap-nfa">
          <div class="sg-top">
            <div style="display:flex;align-items:center;gap:5px;flex:1">
              <button id="sg-lock-nfa" onclick="toggleLock('nfa')" style="width:16px;height:16px;flex-shrink:0;background:${isLocked ? '#3CD7FF' : 'none'};border:1px solid ${isLocked ? '#3CD7FF' : 'var(--bdr-3)'};color:${isLocked ? '#001122' : 'var(--tx-4)'};font-size:8px;cursor:pointer;padding:0;font-family:var(--mono);">${isLocked ? '■' : '□'}</button>
              <span class="sg-lbl">NFA USERS</span>
            </div>
            <div class="sg-right">
              <span id="sg-badge-nfa" class="sg-badge${show ? ' ' + (deltaNfa >= 0 ? 'up' : 'dn') : ''}">${show ? (deltaNfa >= 0 ? '+' : '') + fN(deltaNfa) : ''}</span>
              <button id="sg-rst-nfa" onclick="levReset('nfa')" style="display:${show ? 'inline-flex' : 'none'};align-items:center;justify-content:center;width:18px;height:18px;background:none;border:1px solid var(--bdr-3);color:var(--tx-4);font-size:9px;font-family:var(--mono);cursor:pointer;padding:0;">↺</button>
              <input id="sg-num-nfa" class="sg-num" type="number" min="10000" max="2000000" step="1000" value="${Math.round(currentNfa)}" ${isLocked ? 'readonly style="opacity:0.55"' : ''} oninput="levN('nfa',this.value,'10000','2000000')" onkeydown="if(event.key==='Enter'){levN('nfa',this.value,'10000','2000000');this.blur();}" onblur="levN('nfa',this.value,'10000','2000000')">
            </div>
          </div>
          <input id="sg-range-nfa" type="range" min="10000" max="2000000" step="1000" value="${currentNfa}" oninput="levR('nfa',this.value)" ${isLocked ? 'disabled' : ''} style="accent-color:#00C8E8;${isLocked ? 'opacity:0.3;' : ''}">
          <div class="sg-bounds"><span>10K</span><span>BASELINE ${fN(baseNfa)}</span><span>20L</span></div>
        </div>
      </div>
    </div>

    <div class="lv-panel">
      <div class="lv-panel-hdr">
        <div class="dot" style="background:var(--acc)"></div>
        <span class="ttl"><span class="ats-hl">ATS SOLVER</span> — SET TARGET, SOLVE PER TYPE</span>
      </div>
      <div style="background:${lightMode ? '#EAF4F8' : 'rgba(0,255,255,0.05)'};border-bottom:1px solid var(--bdr-2);padding:6px 12px;font-size:9px;color:var(--tx-3);line-height:1.7">
        Set a target <span class="ats-hl">ATS</span> or GMV. Mark types FIXED to hold them — PARSE solves the free types.
        Current <span class="ats-hl">ATS</span>: <span class="ats-hl">₹${f2(C.A)}</span> · GMV: ${fC(C.G)} · Txns: ${fN(C.T)}
      </div>
      <div class="lv-panel-body">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">
          <div>
            <div style="font-size:9px;color:var(--acc);font-weight:600;margin-bottom:5px">TARGET <span class="ats-hl">ATS</span> (₹)</div>
            <div style="display:flex;align-items:center;gap:6px">
              <span style="font-size:11px;color:var(--tx-3)">₹</span>
              <input class="rt-inp" type="number" placeholder="e.g. 75.00" step="0.5" value="${coreTgtATS}" style="flex:1" onchange="coreTgtATS=this.value;coreTgtGMV='';renderCoreLevers()" oninput="coreTgtATS=this.value;">
            </div>
            <div style="font-size:9px;color:var(--tx-4);margin-top:3px;font-family:var(--mono)">
              Current <span class="ats-hl">₹${f2(C.A)}</span> · Need: <span style="color:${effectiveTarget > 0 ? dc(effectiveTarget - C.A) : 'var(--tx-4)'};">${effectiveTarget > 0 ? (effectiveTarget >= C.A ? '+' : '') + '₹' + f2(effectiveTarget - C.A) : '—'}</span>
            </div>
          </div>
          <div>
            <div style="font-size:9px;color:var(--acc);font-weight:600;margin-bottom:5px">TARGET GMV (₹) — OR</div>
            <div style="display:flex;align-items:center;gap:6px">
              <span style="font-size:11px;color:var(--tx-3)">₹</span>
              <input class="rt-inp" type="number" placeholder="e.g. 6000000000" value="${coreTgtGMV}" style="flex:1" onchange="coreTgtGMV=this.value;coreTgtATS='';renderCoreLevers()" oninput="coreTgtGMV=this.value;">
            </div>
            <div style="font-size:9px;color:var(--tx-4);margin-top:3px;font-family:var(--mono)">
              Implies ATS: <span class="ats-hl">${effectiveTarget > 0 && tGMV > 0 ? '₹' + f2(effectiveTarget) : '—'}</span>
            </div>
          </div>
        </div>

        <div style="font-size:9px;color:var(--tx-3);font-weight:600;letter-spacing:0.07em;margin-bottom:8px">
          TYPE CONTROLS — FIXED keeps current <span class="ats-hl">ATS</span>, FREE will be solved
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px">
          ${['ds', 'ms', 'ws', 'mth'].map((type) => {
            const isFixedType = coreFixedTypes[type];
            const required = solved[type];
            const current = typeATS[type];
            const delta = required !== null ? required - current : 0;
            const pctChange = current > 0 ? delta / current * 100 : 0;
            const feasibilityBg = Math.abs(pctChange) <= 5 ? 'rgba(74,246,195,0.1)' : Math.abs(pctChange) <= 20 ? 'rgba(0,255,255,0.08)' : 'rgba(255,67,61,0.08)';
            const feasibilityCol = Math.abs(pctChange) <= 5 ? '#4AF6C3' : Math.abs(pctChange) <= 20 ? '#3CD7FF' : '#FF433D';
            return `<div style="background:${isFixedType ? 'rgba(0,255,255,0.07)' : (lightMode ? '#EAF4F8' : 'var(--bg-3)')};border:1px solid ${isFixedType ? 'var(--acc)' : (lightMode ? '#BCC6D5' : 'var(--bdr-2)')};padding:9px 10px">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
                <div style="display:flex;align-items:center;gap:4px">
                  <div style="width:6px;height:6px;background:${TCOLS[type]}"></div>
                  <span style="font-size:9px;color:${TCOLS[type]};font-weight:700">${TLBL[type]}</span>
                </div>
                <button onclick="coreFixedTypes['${type}']=!coreFixedTypes['${type}'];renderCoreLevers()" style="font-size:8px;padding:2px 7px;background:${isFixedType ? TCOLS[type] : 'none'};border:1px solid ${isFixedType ? TCOLS[type] : 'var(--bdr-3)'};color:${isFixedType ? '#001122' : 'var(--tx-4)'};cursor:pointer;font-family:var(--mono);font-weight:600">${isFixedType ? 'FIXED' : 'FREE'}</button>
              </div>
              <div style="font-size:9px;color:var(--tx-3);font-family:var(--mono);margin-bottom:4px">tc: ${(typeTc[type] * 100).toFixed(1)}%</div>
              <div style="font-size:15px;font-family:var(--mono);color:var(--acc);font-weight:700">₹${f2(current)}</div>
              ${isFixedType
                ? `<div style="font-size:8px;color:var(--acc);margin-top:4px;padding:2px 5px;background:rgba(0,255,255,0.08)">HELD FIXED</div>`
                : required !== null
                  ? `<div style="background:${feasibilityBg};padding:5px 7px;margin-top:4px">
                      <div style="font-size:10px;font-family:var(--mono);color:${feasibilityCol};font-weight:700">→ <span class="ats-hl">₹${f2(required)}</span></div>
                      <div style="font-size:9px;font-family:var(--mono);color:${dc(delta)}">${delta >= 0 ? '+' : ''}₹${f2(delta)} (${pctChange >= 0 ? '+' : ''}${pctChange.toFixed(1)}%)</div>
                    </div>`
                  : effectiveTarget > 0
                    ? '<div style="font-size:8px;color:var(--tx-4);margin-top:4px">— no change —</div>'
                    : '<div style="font-size:8px;color:var(--tx-4);margin-top:4px">set target</div>'}
            </div>`;
          }).join('')}
        </div>

        ${effectiveTarget > 0 ? `<div style="background:${lightMode ? '#EAF4F8' : 'rgba(0,255,255,0.05)'};border:1px solid ${lightMode ? '#BCC6D5' : 'rgba(0,255,255,0.2)'};padding:10px 12px">
          <div style="color:var(--acc);font-weight:700;letter-spacing:0.08em;margin-bottom:8px;font-size:9px">SOLUTION SUMMARY</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 16px">
            ${['ds', 'ms', 'ws', 'mth'].map((type) => {
              if (coreFixedTypes[type]) {
                return `<div style="display:flex;justify-content:space-between"><span style="color:${TCOLS[type]}">${TLBL[type]}</span><span style="color:var(--tx-4)">FIXED ₹${f2(typeATS[type])}</span></div>`;
              }
              if (solved[type] === null) {
                return '';
              }
              const delta = solved[type] - typeATS[type];
              const percent = typeATS[type] > 0 ? delta / typeATS[type] * 100 : 0;
              return `<div style="display:flex;justify-content:space-between;align-items:center">
                <span style="color:${TCOLS[type]}">${TLBL[type]}</span>
                <span>₹${f2(typeATS[type])} → <span class="ats-hl">₹${f2(solved[type])}</span> <span style="color:${dc(delta)}">${delta >= 0 ? '+' : ''}${percent.toFixed(1)}%</span></span>
              </div>`;
            }).join('')}
          </div>
          <div style="border-top:1px solid ${lightMode ? '#BCC6D5' : 'rgba(0,255,255,0.2)'};padding-top:7px;margin-top:7px;display:flex;justify-content:space-between;font-weight:700">
            <span style="color:var(--acc)">RESULTING <span class="ats-hl">ATS</span></span>
            <span class="ats-hl" style="font-size:14px">₹${f2(effectiveTarget)}</span>
          </div>
        </div>` : ''}
      </div>
    </div>`;

  el('rt-static').style.display = 'block';
  updateRTResults();
}

function renderLevers() {
  el('rt-static').style.display = 'none';
  if (simType === 'core') {
    renderCoreLevers();
    return;
  }

  const definition = LDEFS[simType];
  const dsTotal = g('ds_upd_u') + g('ds_nu_u');
  const simUpdU = getSS('ds_upd_u');
  const simNuU = getSS('ds_nu_u');
  const currentConv = dsTotal > 0 ? g('ds_upd_u') / dsTotal * 100 : 0;
  const lightMode = isLM();

  const totalLocked = totalUsersLocked[simType] || false;
  const totalLockHtml = `<div style="display:flex;align-items:center;gap:8px;background:${lightMode ? '#EAF4F8' : 'rgba(255,255,255,0.03)'};border:1px solid ${totalLocked ? definition.colHex : 'var(--bdr-2)'};padding:6px 12px;margin-bottom:1px">
    <button onclick="totalUsersLocked['${simType}']=!totalUsersLocked['${simType}'];renderLevers()" style="background:${totalLocked ? definition.colHex : 'none'};border:1px solid ${totalLocked ? definition.colHex : 'var(--bdr-3)'};color:${totalLocked ? '#001122' : 'var(--tx-4)'};font-size:8px;padding:3px 10px;cursor:pointer;font-family:var(--mono);font-weight:700">${totalLocked ? '■ TOTAL USERS LOCKED' : '□ LOCK TOTAL USERS'}</button>
    <span style="font-size:9px;color:var(--tx-4);font-family:var(--mono)">${totalLocked ? 'Total users fixed — splits will adjust freely' : 'By default DS updater+non-updater total is conserved'}</span>
  </div>`;

  el('sim-levers').innerHTML = `
    <div class="lv-panel">
      <div class="lv-panel-hdr">
        <div class="dot" style="background:${definition.colHex}"></div>
        <span class="ttl">${definition.title}</span>
        <span style="margin-left:auto;font-size:9px;color:var(--tx-4)">□=LOCK  ↺=RESET</span>
      </div>
      ${simType === 'ds' ? `
      <div style="background:rgba(0,255,255,0.05);border-bottom:1px solid var(--bdr-2);padding:8px 12px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">
        <div>
          <div style="font-size:8px;color:var(--acc);letter-spacing:0.08em;font-weight:600;margin-bottom:3px">CONV RATE</div>
          <div style="font-size:15px;font-family:var(--mono);font-weight:700;color:var(--acc)">${(getSS('ds_conv') || 0).toFixed(2)}%</div>
          <div style="font-size:8px;color:var(--tx-4);font-family:var(--mono)">base: ${currentConv.toFixed(2)}%</div>
        </div>
        <div>
          <div style="font-size:8px;color:#00C8E8;letter-spacing:0.08em;font-weight:600;margin-bottom:3px">UPDATER USERS</div>
          <div style="font-size:15px;font-family:var(--mono);font-weight:700;color:#00C8E8">${fN(simUpdU)}</div>
          <div style="font-size:8px;color:var(--tx-4);font-family:var(--mono)">base: ${fN(g('ds_upd_u'))}</div>
        </div>
        <div>
          <div style="font-size:8px;color:var(--tx-3);letter-spacing:0.08em;font-weight:600;margin-bottom:3px">NON-UPD USERS</div>
          <div style="font-size:15px;font-family:var(--mono);font-weight:700;color:var(--tx-2)">${fN(simNuU)}</div>
          <div style="font-size:8px;color:var(--tx-4);font-family:var(--mono)">base: ${fN(g('ds_nu_u'))}</div>
        </div>
        <div>
          <div style="font-size:8px;color:var(--acc);letter-spacing:0.08em;font-weight:600;margin-bottom:3px">DS TOTAL</div>
          <div style="font-size:15px;font-family:var(--mono);font-weight:700;color:var(--tx-2)">${fN(dsTotal)}</div>
          <div style="font-size:8px;color:${lightMode ? '#0B8A5A' : '#4AF6C3'};font-family:var(--mono)">${totalLocked ? 'can change' : 'conserved ✓'}</div>
        </div>
      </div>` : ''}
      ${totalLockHtml}
      <div class="lv-panel-body">${definition.levers.map((lever) => mkSlider(lever, definition.colHex)).join('')}</div>
    </div>`;
}

let _notebarVisible = true;

function toggleNote() {
  _notebarVisible = !_notebarVisible;
  const noteBar = el('notebar');
  if (noteBar) {
    noteBar.style.display = _notebarVisible ? 'flex' : 'none';
  }
}

function collapseNote() {
  const noteBar = el('notebar');
  const body = noteBar ? noteBar.querySelector('.notebar-body') : null;
  if (!noteBar || !body) {
    return;
  }
  const isCollapsed = body.style.display === 'none';
  body.style.display = isCollapsed ? 'flex' : 'none';
  if (el('notebar-toggle')) {
    el('notebar-toggle').textContent = isCollapsed ? '−' : '+';
  }
}

function clearNote() {
  if (confirm('Clear all notes?')) {
    const text = el('notebar-ta');
    if (text) {
      text.value = '';
      writeStored(STORAGE_KEYS.note, '');
    }
  }
}

function exportNote() {
  const text = el('notebar-ta');
  if (text) {
    navigator.clipboard?.writeText(text.value).then(() => alert('Notes copied!')).catch(() => alert(text.value));
  }
}

function initNotebar() {
  const header = el('notebar-hdr');
  const noteBar = el('notebar');
  if (!header || !noteBar) {
    return;
  }

  let drag = false;
  let offsetX = 0;
  let offsetY = 0;

  header.addEventListener('mousedown', (event) => {
    if (event.target.tagName === 'BUTTON') {
      return;
    }
    drag = true;
    const rect = noteBar.getBoundingClientRect();
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    noteBar.style.right = '';
    noteBar.style.bottom = '';
    noteBar.style.left = rect.left + 'px';
    noteBar.style.top = rect.top + 'px';
    noteBar.style.position = 'fixed';
    event.preventDefault();
  });

  document.addEventListener('mousemove', (event) => {
    if (!drag) {
      return;
    }
    const x = Math.max(0, Math.min(window.innerWidth - 100, event.clientX - offsetX));
    const y = Math.max(0, Math.min(window.innerHeight - 32, event.clientY - offsetY));
    noteBar.style.left = x + 'px';
    noteBar.style.top = y + 'px';
  });

  document.addEventListener('mouseup', () => {
    drag = false;
  });
}

function openExport() {
  el('export-overlay').style.display = 'block';
  el('export-panel').style.display = 'block';
}

function closeExport() {
  el('export-overlay').style.display = 'none';
  el('export-panel').style.display = 'none';
}

function exportCSV() {
  calcAll();
  const rows = [
    ['METRIC', 'ACTUAL', 'UNIT'],
    ['NFA Users', C.nfa, 'users'],
    ['Total GMV', C.G, 'INR'],
    ['Overall ATS', C.A, 'INR'],
    ['Total Txns', C.T, 'txns'],
    ['Total 1st Txns', C.o1, 'txns'],
    ['', '', ''],
    ['DS Users', C.ds.u, 'users'],
    ['DS Updater Users', g('ds_upd_u'), 'users'],
    ['DS Non-Upd Users', g('ds_nu_u'), 'users'],
    ['DS Conv Rate%', (g('ds_upd_u') / Math.max(g('ds_upd_u') + g('ds_nu_u'), 1) * 100).toFixed(2), '%'],
    ['DS Txns', C.ds.t, 'txns'],
    ['DS GMV', C.ds.g, 'INR'],
    ['DS ATS', C.ds.a, 'INR'],
    ['DS Txn Contribution%', (C.ds.tc * 100).toFixed(2), '%'],
    ['DS ATS Contribution', C.ds.acn, 'INR'],
    ['DS 1st Txns', C.ds.o1, 'txns'],
    ['DS Updater Freq', g('ds_upd_freq'), ''],
    ['DS Updater ATS', g('ds_upd_ats'), 'INR'],
    ['DS Non-Upd Freq', g('ds_nu_freq'), ''],
    ['DS Non-Upd ATS', g('ds_nu_ats'), 'INR'],
    ['DS Update Rate D0', g('ds_ur1'), '%'],
    ['DS Update Rate W0', g('ds_ur7'), '%'],
    ['DS Update Rate M0', g('ds_ur30'), '%'],
    ['', '', ''],
    ['Manual Users', g('ms_u'), 'users'],
    ['Manual Freq', g('ms_freq'), ''],
    ['Manual M0 ATS', g('ms_m0_ats'), 'INR'],
    ['Manual Txns', C.ms.t, 'txns'],
    ['Manual GMV', C.ms.g, 'INR'],
    ['Manual ATS', C.ms.a, 'INR'],
    ['Manual 1st Txns', C.ms.o1, 'txns'],
    ['', '', ''],
    ['Weekly Users', g('ws_u'), 'users'],
    ['Weekly Freq', g('ws_freq'), ''],
    ['Weekly M0 ATS', g('ws_m0_ats'), 'INR'],
    ['Weekly Txns', C.ws.t, 'txns'],
    ['Weekly GMV', C.ws.g, 'INR'],
    ['Weekly ATS', C.ws.a, 'INR'],
    ['Weekly 1st Txns', C.ws.o1, 'txns'],
    ['', '', ''],
    ['Monthly Users', g('mth_u'), 'users'],
    ['Monthly Freq', g('mth_freq'), ''],
    ['Monthly M0 ATS', g('mth_m0_ats'), 'INR'],
    ['Monthly Txns', C.mth.t, 'txns'],
    ['Monthly GMV', C.mth.g, 'INR'],
    ['Monthly ATS', C.mth.a, 'INR'],
    ['Monthly 1st Txns', C.mth.o1, 'txns']
  ];

  const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
  dlFile(EXPORT_PREFIX + Date.now() + '.csv', csv, 'text/csv');
  closeExport();
}

function exportXLSX() {
  calcAll();
  const rows = [
    { h: true, cells: [APP_NAME + ' — M0 Export', '', ''] },
    { h: true, cells: ['METRIC', 'VALUE', 'UNIT'] },
    { cells: ['NFA Users', C.nfa, 'users'] },
    { cells: ['Total GMV (₹)', C.G, 'INR'] },
    { ats: true, cells: ['Overall ATS (₹)', C.A, 'INR'] },
    { cells: ['Total Txns', C.T, 'txns'] },
    { cells: ['Total 1st Txns', C.o1, 'txns'] },
    { sep: true },
    { h: true, cells: ['Daily Savings (DS)', '', ''] },
    { cells: ['DS Updater Users', g('ds_upd_u'), ''] },
    { cells: ['DS Non-Upd Users', g('ds_nu_u'), ''] },
    { cells: ['DS Conv Rate%', (g('ds_upd_u') / Math.max(g('ds_upd_u') + g('ds_nu_u'), 1) * 100).toFixed(2), '%'] },
    { cells: ['DS Total Txns', C.ds.t, 'txns'] },
    { cells: ['DS GMV', C.ds.g, 'INR'] },
    { ats: true, cells: ['DS ATS (₹)', C.ds.a, 'INR'] },
    { cells: ['DS 1st Txns', C.ds.o1, 'txns'] },
    { sep: true },
    { h: true, cells: ['Manual Savings', '', ''] },
    { cells: ['MS Txns', C.ms.t, 'txns'] },
    { cells: ['MS GMV', C.ms.g, 'INR'] },
    { ats: true, cells: ['MS ATS (₹)', C.ms.a, 'INR'] },
    { cells: ['MS 1st Txns', C.ms.o1, 'txns'] },
    { sep: true },
    { h: true, cells: ['Weekly Savings', '', ''] },
    { cells: ['WS Txns', C.ws.t, 'txns'] },
    { cells: ['WS GMV', C.ws.g, 'INR'] },
    { ats: true, cells: ['WS ATS (₹)', C.ws.a, 'INR'] },
    { cells: ['WS 1st Txns', C.ws.o1, 'txns'] },
    { sep: true },
    { h: true, cells: ['Monthly Savings', '', ''] },
    { cells: ['MTH Txns', C.mth.t, 'txns'] },
    { cells: ['MTH GMV', C.mth.g, 'INR'] },
    { ats: true, cells: ['MTH ATS (₹)', C.mth.a, 'INR'] },
    { cells: ['MTH 1st Txns', C.mth.o1, 'txns'] }
  ];

  const htmlStr = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">' +
    '<head><meta charset="UTF-8"></head>' +
    '<body><table border="1">' +
    rows.map((row) => {
      if (row.sep) {
        return '<tr><td colspan="3" style="background:#eee"></td></tr>';
      }
      const bg = row.h ? 'background:#005F77;color:white;font-weight:bold' : row.ats ? 'background:#E0F7FA;color:#006080;font-weight:bold' : '';
      return '<tr>' + row.cells.map((cell) => `<td style="${bg}">${cell}</td>`).join('') + '</tr>';
    }).join('') +
    '</table></body></html>';

  dlFile(EXPORT_PREFIX + Date.now() + '.xls', htmlStr, 'application/vnd.ms-excel');
  closeExport();
}

function exportPDF() {
  closeExport();
  setTimeout(() => window.print(), 200);
}

function dlFile(name, content, type) {
  const anchor = document.createElement('a');
  anchor.style.display = 'none';
  anchor.href = 'data:' + type + ';charset=utf-8,' + encodeURIComponent(content);
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  setTimeout(() => document.body.removeChild(anchor), 100);
}

let chatH = [];

function saveKey() {
  const key = el('api-key').value.trim();
  if (!key) {
    return;
  }
  writeStored(AK, key);
  el('key-st').textContent = 'KEY SAVED ✓';
  setTimeout(() => {
    el('key-st').textContent = '';
  }, 2000);
}

function getKey() {
  const value = el('api-key').value.trim();
  if (value) {
    return value;
  }
  return readStored(AK, STORAGE_KEYS.apiKeyLegacy) || '';
}

async function sendChat() {
  const msg = el('cinput').value.trim();
  if (!msg) {
    return;
  }

  const key = getKey();
  el('cinput').value = '';
  el('s-btn').disabled = true;
  addMsg('user', msg);
  const thinking = addThink();
  calcAll();

  const sys = `You are PARSE by Harsh (${APP_FULL_NAME}), an analytical operating terminal. Be concise, numerical, step-by-step. Use ₹, Indian number formatting, and plain text only.
M0: NFA=${fN(C.nfa)} GMV=${fC(C.G)} ATS=₹${f2(C.A)} Txns=${fN(C.T)} 1stTxns=${fN(C.o1)}
DS: u=${fN(C.ds.u)} t=${fN(C.ds.t)} fa=${f2(C.ds.fa)} ats=₹${f2(C.ds.a)} gmv=${fC(C.ds.g)} tc=${pct(C.ds.tc)} acn=₹${f2(C.ds.acn)} gc=${pct(C.ds.gc)} act=${g('ds_act')}% o1=${fN(C.ds.o1)} | Upd:u=${fN(g('ds_upd_u'))} f=${g('ds_upd_freq')} ats=₹${g('ds_upd_ats')} ur1d=${g('ds_ur1')}% ur7d=${g('ds_ur7')}% ur30d=${g('ds_ur30')}% | Nu:u=${fN(g('ds_nu_u'))} f=${g('ds_nu_freq')} ats=₹${g('ds_nu_ats')}
MS: u=${fN(g('ms_u'))} f=${g('ms_freq')} ats=₹${g('ms_m0_ats')} gmv=${fC(C.ms.g)} tc=${pct(C.ms.tc)} act=${g('ms_act')}%
WS: u=${fN(g('ws_u'))} f=${g('ws_freq')} ats=₹${g('ws_m0_ats')} gmv=${fC(C.ws.g)} tc=${pct(C.ws.tc)} act=${g('ws_act')}%
MTH: u=${fN(g('mth_u'))} f=${g('mth_freq')} ats=₹${g('mth_m0_ats')} gmv=${fC(C.mth.g)} tc=${pct(C.mth.tc)} act=${g('mth_act')}%
Formulas: GMV=Txns×ATS | ATS=G/T=Σ(tc×ats) | DS_ATS=(upd_t×upd_ats+nu_t×nu_ats)/ds_t | 1stTxn=NFA×act%`;

  chatH.push({ role: 'user', content: msg });

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey: key || undefined,
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: sys,
        messages: chatH
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Chat request failed.');
    }

    const reply = data.content?.[0]?.text || 'NO RESPONSE';
    chatH.push({ role: 'assistant', content: reply });
    thinking.remove();
    addMsg('ai', reply);
  } catch (error) {
    thinking.remove();
    addMsg('ai', 'ERROR: ' + error.message);
  }

  el('s-btn').disabled = false;
}

function addMsg(role, txt) {
  const wrap = el('chat-msgs');
  const div = document.createElement('div');
  div.className = 'cmsg' + (role === 'user' ? ' user' : '');
  div.innerHTML = `<div class="cbub ${role === 'user' ? 'user' : 'ai'}">${txt.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>`;
  wrap.appendChild(div);
  wrap.scrollTop = wrap.scrollHeight;
  return div;
}

function addThink() {
  const wrap = el('chat-msgs');
  const div = document.createElement('div');
  div.className = 'cmsg';
  div.innerHTML = '<div class="cbub ai"><span class="thinker"><span></span><span></span><span></span></span></div>';
  wrap.appendChild(div);
  wrap.scrollTop = wrap.scrollHeight;
  return div;
}

function toggleTheme() {
  const isLight = document.documentElement.classList.toggle('light');
  writeStored(STORAGE_KEYS.theme, isLight ? 'light' : 'dark');
  const btn = el('theme-btn');
  if (btn) {
    btn.textContent = isLight ? '● DARK' : '◑ LIGHT';
  }
}

let calcState = { display: '0', expr: '', freshResult: false };

function cDisp() {
  el('calc-display').textContent = calcState.display;
  el('calc-expr').textContent = calcState.expr || '';
}

function cBtn(value) {
  const state = calcState;

  if (value === 'AC') {
    calcState = { display: '0', expr: '', freshResult: false };
  } else if (value === '+/-') {
    if (state.display !== '0') {
      calcState.display = state.display.startsWith('-') ? state.display.slice(1) : '-' + state.display;
    }
  } else if (value === '%') {
    calcState.display = String(parseFloat(state.display) / 100);
  } else if (value === '=') {
    try {
      const expr = (state.expr + state.display).replace(/×/g, '*').replace(/÷/g, '/');
      const result = Function('"use strict";return(' + expr + ')')();
      const formatted = isFinite(result) ? parseFloat(result.toFixed(10)).toString() : 'ERROR';
      calcState = { display: formatted, expr: state.expr + state.display + ' =', freshResult: true };
    } catch (error) {
      calcState = { display: 'ERROR', expr: '', freshResult: true };
    }
  } else if (['+', '-', '*', '/'].includes(value)) {
    if (state.display === 'ERROR') {
      calcState = { display: '0', expr: '', freshResult: false };
    } else {
      calcState.expr = (state.freshResult ? state.display : state.expr + state.display) + value;
      calcState.display = '0';
      calcState.freshResult = false;
    }
  } else if (value === '.') {
    if (state.freshResult) {
      calcState = { display: '0.', expr: '', freshResult: false };
    } else if (!state.display.includes('.')) {
      calcState.display += '.';
    }
  } else {
    if (state.freshResult) {
      calcState = { display: value, expr: '', freshResult: false };
    } else {
      calcState.display = state.display === '0' ? value : state.display + value;
    }
  }

  cDisp();
}

document.addEventListener('keydown', (event) => {
  const sidebar = document.querySelector('.sidebar');
  if (!sidebar || sidebar.classList.contains('collapsed')) {
    return;
  }

  const focus = document.activeElement;
  if (focus && ['INPUT', 'TEXTAREA'].includes(focus.tagName)) {
    return;
  }

  const map = { Enter: '=', Backspace: 'AC', Escape: 'AC' };
  const key = map[event.key] || event.key;
  if ('0123456789.+-*/=ACac%'.includes(key)) {
    event.preventDefault();
    cBtn(key === 'AC' || key === 'ac' ? 'AC' : key);
  }
});

function toggleSidebar() {
  const sidebar = el('sidebar-el');
  const row = document.querySelector('.body-row');
  if (!sidebar) {
    return;
  }
  const collapsed = sidebar.classList.toggle('collapsed');
  if (row) {
    row.classList.toggle('sb-collapsed', collapsed);
  }
}

function goTo(page) {
  document.querySelectorAll('.page').forEach((node) => node.classList.remove('on'));
  document.querySelectorAll('.nav-item').forEach((node) => node.classList.remove('on'));
  el('page-' + page)?.classList.add('on');
  document.querySelector(`.nav-item[data-pg="${page}"]`)?.classList.add('on');

  if (page === 'dashboard') {
    updateDashboard();
  }
  if (page === 'simulator') {
    calcAll();
    initSim();
    renderLevers();
    updateSim();
  }
  if (page === 'chat') {
    const key = readStored(AK, STORAGE_KEYS.apiKeyLegacy);
    if (key && el('api-key')) {
      el('api-key').value = key;
    }
  }
}

document.querySelectorAll('.nav-item').forEach((button) => {
  button.addEventListener('click', () => goTo(button.dataset.pg));
});

document.querySelectorAll('#sim-tabs .tabbtn').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('#sim-tabs .tabbtn').forEach((item) => item.classList.remove('on'));
    button.classList.add('on');
    simType = button.dataset.st;
    renderLevers();
  });
});

document.querySelectorAll('#page-inputs .fi').forEach((input) => {
  if (input.type !== 'date') {
    input.addEventListener('input', onInput);
  }
});

(function init() {
  const theme = readStored(STORAGE_KEYS.theme, STORAGE_KEYS.themeLegacy);
  if (theme === 'light') {
    document.documentElement.classList.add('light');
    if (el('theme-btn')) {
      el('theme-btn').textContent = '● DARK';
    }
  }

  loadSessions();
  active = sessions[0];
  loadFields(active);
  computeDsSplit();
  calcAll();
  renderDerived();
  renderTabs();

  if (el('status-sess')) {
    el('status-sess').textContent = 'SESSION: ' + active.name;
  }

  const savedKey = readStored(AK, STORAGE_KEYS.apiKeyLegacy);
  if (savedKey && el('api-key')) {
    el('api-key').value = savedKey;
  }

  cDisp();
  initNotebar();
  applyDefaultDateRange();

  const savedNote = readStored(STORAGE_KEYS.note, STORAGE_KEYS.noteLegacy);
  if (savedNote && el('notebar-ta')) {
    el('notebar-ta').value = savedNote;
  }

  el('notebar-ta')?.addEventListener('input', function onNoteInput() {
    writeStored(STORAGE_KEYS.note, this.value);
  });
})();
