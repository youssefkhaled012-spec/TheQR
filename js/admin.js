import { db, init, live, cafe, demoQuery } from './db.js';
import { paidSum, unpaid, checkOrder, points, hasReward, SIZE_EXTRA, ADDON_EXTRA } from './money.js';
import { t, lang, setLang, applyDir } from './i18n.js';
import { $, $$, esc, money, mmss, nm, toast, alarm, unlockSound, soundReady, debounce, loadScript, download, resizeImage, logoSvg, STATUS, num, orderText } from './ui.js';
import { PLACES } from './seed.js';
import * as K from './kitchen.js';

const A = { unverified: false, authMsg: '', user: null, role: null, canClaim: false, page: 'overview', menu: [], settings: {}, promos: [], orders: [], members: [], admins: [], ready: false, filter: 'Received', range: 'today', edit: null, ticket: null, cancel: null, requests: [], cafes: [], hist: {}, tbl: null, draft: null, pay: null, keys: {}, priv: {}, mq: '', mc: null, cq: '', baseUrl: '' };
const root = () => $('#app');
const ST = () => ({ staff: [1, 2, 1], perStaff: 4, ...A.settings });
const NAV = [['cashier', '💵', 'Cashier', 0], ['tables', '🪑', 'Tables', 0], ['overview', '📊', 'Overview', 1], ['orders', '🧾', 'Orders', 0], ['kitchen', '👨‍🍳', 'Kitchen screen', 0], ['menu', '📖', 'Menu', 1], ['promos', '🏷️', 'Promos', 1], ['customers', '👥', 'Customers', 1], ['reports', '📈', 'Reports', 1], ['qr', '🔳', 'QR codes', 2], ['settings', '⚙️', 'Settings', 2]];
const AI = {
  cashier: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',
  tables: '<path d="M3 9h18M5 9l-1 11M19 9l1 11M8 9v5h8V9"/>',
  overview: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  kitchen: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1.5-3 4-3 7 0 2 1 3 3 3v8"/>',
  menu: '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M9 8h6"/>',
  promos: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.500" cy="8.500" r="1.200"/>',
  customers: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.6-3.500 3.200-5.500 6.500-5.500s5.900 2 6.500 5.500"/><path d="M16 4.500a3.500 3.500 0 0 1 0 7M18 14.800c2 .7 3.300 2.400 3.700 5.200"/>',
  reports: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h3M20 18v3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.400 15a1.700 1.700 0 0 0 .3 1.800l.1.1a2 2 0 1 1-2.800 2.800l-.1-.1a1.700 1.700 0 0 0-1.800-.3 1.700 1.700 0 0 0-1 1.500V21a2 2 0 1 1-4 0v-.1a1.700 1.700 0 0 0-1-1.500 1.700 1.700 0 0 0-1.800.3l-.1.1a2 2 0 1 1-2.800-2.800l.1-.1a1.700 1.700 0 0 0 .3-1.800 1.700 1.700 0 0 0-1.500-1H3a2 2 0 1 1 0-4h.1a1.700 1.700 0 0 0 1.500-1 1.700 1.700 0 0 0-.3-1.800l-.1-.1a2 2 0 1 1 2.800-2.800l.1.1a1.700 1.700 0 0 0 1.800.3h0a1.700 1.700 0 0 0 1-1.500V3a2 2 0 1 1 4 0v.1a1.700 1.700 0 0 0 1 1.500h0a1.700 1.700 0 0 0 1.800-.3l.1-.1a2 2 0 1 1 2.800 2.800l-.1.1a1.700 1.700 0 0 0-.3 1.800v0a1.700 1.700 0 0 0 1.500 1H21a2 2 0 1 1 0 4h-.1a1.700 1.700 0 0 0-1.500 1z"/>'
};
const RANK = { owner: 2, manager: 1, cashier: 0 };
const rank = () => RANK[A.role] ?? 0;
const allowed = () => NAV.filter(n => rank() >= (n[3] === 0 ? 0 : n[3] === 2 ? 2 : 1));
const roleName = r => t(r === 'owner' ? 'Owner' : r === 'manager' ? 'Manager' : 'Cashier');
const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
const live_ = o => o.status !== 'Cancelled';
const inRange = (days) => A.orders.filter(o => live_(o) && o.createdAt >= dayStart() - (days - 1) * 864e5);
const sum = l => paidSum(l);
// A guest's full history is loaded only when needed, for points and free desserts.
function history(uid) {
  if (!(uid in A.hist)) { A.hist[uid] = null; db.ordersOf(uid).then(l => { A.hist[uid] = l; soft(); }).catch(e => { console.warn(e); delete A.hist[uid]; }); }
  const m = new Map((A.hist[uid] || []).map(o => [o.id, o])); A.orders.filter(o => o.uid === uid).forEach(o => m.set(o.id, o));
  return [...m.values()];
}
const rewardOk = o => points(history(o.uid).filter(x => x.id !== o.id && x.createdAt < o.createdAt), ST()) >= (ST().rewardAt || 100);
const check = o => checkOrder(o, A.menu, A.promos, ST(), hasReward(o) ? rewardOk(o) : true);
const payName = p => t(p === 'visa' ? 'Visa (test mode)' : p === 'insta' ? 'InstaPay' : 'Cash at table');
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
const avgPaid = l => { const p = l.filter(o => o.paid); return p.length ? money(sum(p) / p.length) : '-'; };
const pts = uid => Math.max(0, points(history(uid), ST()));
const phoneIntl = p => { let d = String(p).replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = '20' + d.slice(1); return d; };
const isToday = b => { if (!b) return false; const n = new Date(); return b.slice(5) === String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
const topSellers = (orders, n = 5) => { const c = {}; orders.forEach(o => (o.lines || []).forEach(l => { if (l.id !== 'gift') c[l.name] = (c[l.name] || 0) + l.q; })); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n); };
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

function bars(vals, labels, label) {
  const mx = Math.max(1, ...vals), w = 100 / vals.length;
  return `<svg class="chart" viewBox="0 0 300 120" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">${vals.map((v, i) => { const h = v / mx * 90; return `<rect x="${i * 300 / vals.length + 2}" y="${100 - h}" width="${300 / vals.length - 4}" height="${Math.max(h, v ? 1 : 0)}" rx="2" fill="currentColor"><title>${esc(labels[i])}: ${num(v)}</title></rect>`; }).join('')}</svg><div class="chart-l"><span>${esc(labels[0])}</span><span>${esc(labels[labels.length - 1])}</span></div>`;
}
function summaryText() {
  const o = A.orders.filter(x => live_(x) && x.createdAt >= dayStart()), r = o.filter(x => x.rating), avg = r.length ? (r.reduce((a, x) => a + x.rating, 0) / r.length).toFixed(1) : '-';
  return `${A.settings.cafeName || 'QR'} · ${new Date().toLocaleDateString()}\n${t('Orders')}: ${o.length}\n${t('Sales')}: ${money(sum(o))}\n${t('Best sellers')}: ${topSellers(o, 3).map(([n, k]) => n + ' (' + k + ')').join(', ') || '-'}\n${t('Average rating')}: ${avg}`;
}

/* ------------------------------- tables -------------------------------- */
// A table stays occupied from its first order until staff close it (old leftovers expire after 18 hours).
const openOrders = n => A.orders.filter(o => String(o.table) === String(n) && !o.closed && live_(o) && Date.now() - o.createdAt < 18 * 36e5).sort((a, b) => a.createdAt - b.createdAt);
const reqs = (n, type) => A.requests.filter(r => String(r.table) === String(n) && (!type || r.type === type));
const due = l => l.filter(unpaid).reduce((a, o) => a + check(o).expected, 0);
const CLEAN_MS = 10000;
const allPaid = l => l.length > 0 && l.every(o => o.paid);
// Cleaning starts once everything is both paid and on the table.
const cleanAt = l => (allPaid(l) && l.every(o => o.status === 'Served') ? Math.max(...l.map(o => Math.max(o.paidAt || 0, o.servedAt || 0))) + CLEAN_MS : 0);
const tableState = n => { const l = openOrders(n); return allPaid(l) ? 'paid' : reqs(n, 'bill').length ? 'bill' : l.length ? 'busy' : 'free'; };
const secs = at => Math.max(0, Math.ceil((at - Date.now()) / 1000));
const closing = new Set();
async function closeTable(n) {
  for (const o of openOrders(n)) await db.updateOrder(o.id, { closed: true });
  for (const r of reqs(n)) await db.clearRequest(r.id);
}
function autoClose() {
  for (const n of new Set(A.orders.filter(o => !o.closed && o.paid).map(o => String(o.table)))) {
    const at = cleanAt(openOrders(n));
    if (at && Date.now() >= at && !closing.has(n) && !reqs(n, 'waiter').length) { closing.add(n); closeTable(n).catch(e => console.warn(e)).finally(() => closing.delete(n)); }
  }
}
const ago = at => mmss(Date.now() - at);
function requestStrip() {
  return A.requests.slice().sort((a, b) => a.at - b.at).map(r => `<div class="req-card ${r.type}"><b>${r.type === 'bill' ? '🧾' : '🙋'} ${t('Table')} ${esc(r.table)}</b><span>${t(r.type === 'bill' ? 'wants the bill' : 'is calling a waiter')} · <span data-ago="${r.at}">${ago(r.at)}</span></span><button class="btn sm" data-act="opentable" data-n="${esc(r.table)}">${t('Open table')}</button><button class="btn sm primary" data-act="reqdone" data-id="${esc(r.id)}">${t('Done')}</button></div>`).join('');
}
const payload = n => {
  const L = openOrders(n), c = L.map(check), add = k => c.reduce((a, x) => a + x[k], 0);
  return { L, sub: add('sub'), disc: add('disc'), service: add('service'), tax: add('tax'), total: L.reduce((a, o, i) => a + (o.paid ? o.paidAmount : c[i].expected), 0), paid: sum(L), due: due(L) };
};
function billHtml(n) {
  const b = payload(n), row = (l, v) => `<div class="row2"><span>${l}</span><b>${v}</b></div>`;
  return `<div class="billbody"><b>${esc(A.settings.cafeName || 'QR')} · ${t('Table')} ${esc(n)}</b>${b.L.map(o => `<div class="billorder"><div class="mute sm">#${o.no} · ${t(o.status)}${o.paid ? ' · ✓ ' + t('Paid') : ''}</div>${(o.lines || []).map(l => row(l.q + ' × ' + esc(lang === 'ar' && l.nameAr ? l.nameAr : l.name), money(l.price * l.q))).join('')}</div>`).join('')}
  ${row(t('Subtotal'), money(b.sub))}${b.disc ? row(t('Discount'), '−' + money(b.disc)) : ''}${b.service ? row(t('Service'), money(b.service)) : ''}${b.tax ? row(t('Tax'), money(b.tax)) : ''}<div class="row2 big"><span>${t('Total')}</span><b>${money(b.total)}</b></div>${b.paid ? row(t('Paid'), money(b.paid)) : ''}${b.paid && b.due ? row(t('Left to pay'), money(b.due)) : ''}</div>`;
}
function tablePanel() {
  const n = A.tbl, b = payload(n);
  if (!b.L.length) return `<div class="card tpanel"><div class="row2"><h3>${t('Table')} ${esc(n)}</h3><button class="btn ghost sm" data-act="closetbl">✕</button></div><p class="mute">${t('This table is free.')}</p></div>`;
  return `<div class="card tpanel"><div class="row2"><h3>${t('Table bill')}</h3><button class="btn ghost sm" data-act="closetbl">✕</button></div>${billHtml(n)}
  ${b.due ? `<div class="paybox"><b>${t('Collect {n}', { n: money(b.due) })}</b>${['cash', 'insta', 'visa'].map(m => `<button class="btn" data-act="collecttable" data-m="${m}">${payName(m)}</button>`).join('')}</div>` : ''}
  <label>${t('Move to table')}<select id="moveto"><option value="">…</option>${Array.from({ length: +A.settings.tables || 20 }, (_, i) => i + 1).filter(k => String(k) !== String(n) && !openOrders(k).length).map(k => `<option>${k}</option>`).join('')}</select></label>
  <button class="btn wide" data-act="printbill">${t('Print bill')}</button><button class="btn primary wide" data-act="freetable" ${b.due ? 'disabled' : ''}>${t('Close table')}</button>${b.due ? `<p class="mute sm">${t('Collect the money before closing the table.')}</p>` : ''}</div>`;
}

/* ----------------------------- edit order ------------------------------ */
function editOrderModal() {
  $('#modal')?.remove();
  const d = A.draft, c = check({ ...d, editedBy: A.user.email });
  const h = document.createElement('div'); h.id = 'modal'; h.className = 'modal';
  h.innerHTML = `<div class="sheet stack"><h2>${t('Edit order')} #${d.no}</h2>${d.lines.map((l, i) => `<div class="row2"><span>${esc(lang === 'ar' && l.nameAr ? l.nameAr : l.name)}</span><span class="qty"><button class="btn" data-act="eqty" data-i="${i}" data-d="-1">−</button> <b>${l.q}</b> <button class="btn" data-act="eqty" data-i="${i}" data-d="1" ${l.id === 'gift' ? 'disabled' : ''}>+</button></span></div>`).join('') || `<p class="mute">${t('No items left. Cancel the order instead.')}</p>`}
  <label>${t('Add item')}<select id="eadd"><option value="">…</option>${A.menu.filter(m => !m.sold).map(m => `<option value="${m.id}">${esc(nm(m))} · ${money(m.price)}</option>`).join('')}</select></label>
  <div class="row2 big"><span>${t('New total')}</span><b>${money(c.expected)}</b></div><div class="acts"><button class="btn primary" data-act="esave" ${d.lines.length ? '' : 'disabled'}>${t('Save')}</button><button class="btn ghost" data-act="closemodal">${t('Cancel')}</button></div></div>`;
  document.body.append(h);
}

/* ------------------------------ auth gate ------------------------------ */
function gate() {
  const demo = !live;
  let body;
  if (A.user && A.unverified) body = `<h2>${t('Verify your email')}</h2><p>${t('We sent a verification link to {email}. Open it, then press the button below.', { email: `<b>${esc(A.user.email)}</b>` })}</p><button class="btn primary wide" data-act="recheck">${t('I verified my email')}</button><button class="btn wide" data-act="resend">${t('Send the link again')}</button>`;
  else if (A.user && !A.role) body = A.canClaim
    ? `<h2>${t('Set up your dashboard')}</h2><p>${t('You are the first person here. Claim this dashboard as the owner with {email}.', { email: `<b>${esc(A.user.email)}</b>` })}</p><button class="btn primary wide" data-act="claim">${t('Claim as owner')}</button>`
    : `<h2>${t('No access')}</h2><p>${t('{email} is not on the team. Ask the owner to add this Gmail address.', { email: `<b>${esc(A.user.email)}</b>` })}</p>`;
  else body = `<h2>${t('Owner sign in')}</h2>${demo ? `<p class="mute sm">${t('Demo mode: any email and password work. The first email becomes the owner.')}</p>` : ''}
    <form id="stafform" class="stack" autocomplete="on"><label>${t('Email')}<input id="s_email" type="email" autocomplete="username" required></label><label>${t('Password')}<input id="s_pw" type="password" autocomplete="current-password" minlength="6" ${demo ? '' : 'required'}></label>
    ${A.authMsg ? `<p class="warn sm" role="alert">${esc(A.authMsg)}</p>` : ''}
    <button class="btn primary wide" type="submit" data-mode="in">${t('Sign in')}</button><button class="btn wide" type="button" data-act="signup">${t('Create owner account')}</button>${demo ? '' : `<button class="btn ghost wide" type="button" data-act="forgot">${t('Forgot password?')}</button>`}</form>
    ${demo ? '' : `<p class="mute center sm">${t('or')}</p><button class="btn google wide" data-act="signin"><b>G</b> ${t('Continue with Google')}</button>`}`;
  return `<div class="gate"><div class="gate-card"><div class="brand big">${logoSvg(44)}<b>QR</b></div>${demo ? `<div class="banner">${t('Demo mode: data stays in this browser.')}</div>` : ''}${body}<div class="gate-foot"><button class="btn ghost sm" data-act="lang">${lang === 'ar' ? 'English' : 'العربية'}</button>${A.user ? `<button class="btn ghost sm" data-act="signout">${t('Sign out')}</button>` : ''}<a href="../${demoQuery}">${t('Customer app')}</a></div></div></div>`;
}

/* -------------------------------- pages -------------------------------- */
const pages = {
  cashier() {
    const col = (st, title) => { const L = A.orders.filter(o => o.status === st).sort((a, b) => a.since - b.since); return `<section class="col"><h2>${t(title)} <span class="count">${L.length}</span></h2>${L.map(ocard).join('') || `<p class="mute center">—</p>`}</section>`; };
    const quiet = A.sound !== false && !soundReady();
    return `${quiet ? `<button class="btn wide soundon" data-act="soundon">🔔 ${t('Tap once to turn on the order alarm')}</button>` : ''}${ST().paused ? `<div class="banner">${t('Ordering is paused')} <button class="btn sm" data-act="pause">${t('Resume ordering')}</button></div>` : ''}<div class="reqs">${requestStrip()}</div><div class="board">${col('Received', 'New')}${col('Preparing', 'Cooking')}${col('On its way', 'Ready')}</div>`;
  },
  tables() {
    const n = +A.settings.tables || 20, label = { free: 'Free', busy: 'Occupied', bill: 'Wants the bill', paid: 'Paid ✓' };
    return `<div class="reqs">${requestStrip()}</div><div class="tlayout ${A.tbl ? 'open' : ''}"><div class="tmap">${Array.from({ length: n }, (_, i) => { const k = i + 1, s = tableState(k), l = openOrders(k), d = due(l), at = cleanAt(l); return `<button class="tcell ${s} ${String(A.tbl) === String(k) ? 'sel' : ''}" data-act="opentable" data-n="${k}"><b>${k}</b><span>${t(label[s])}</span>${d ? `<em>${money(d)}</em>` : ''}${s === 'paid' ? (at ? `<em data-clean="${at}">${t('Cleaning {s}', { s: secs(at) })}</em>` : `<em>${t('Food on the way')}</em>`) : ''}${reqs(k, 'waiter').length ? '<i>🙋</i>' : ''}</button>`; }).join('')}</div>${A.tbl ? tablePanel() : ''}</div>`;
  },
  overview() {
    const today = A.orders.filter(o => live_(o) && o.createdAt >= dayStart()), waiting = A.orders.filter(o => o.status === 'Received').length;
    const hrs = Array.from({ length: 24 }, (_, h) => sum(today.filter(o => new Date(o.createdAt).getHours() === h))), h0 = 6;
    const rated = A.orders.filter(o => o.rating).sort((a, b) => b.createdAt - a.createdAt).slice(0, 5), L = K.load(A.orders, ST());
    const st = ST();
    const due = A.orders.filter(o => unpaid(o) && o.createdAt >= dayStart()).reduce((a, o) => a + check(o).expected, 0);
    return `<div class="kpis">${kpi(t('Collected today'), money(sum(today)))}${kpi(t('Not collected yet'), money(due), due ? 'warn' : '')}${kpi(t('Orders'), today.length)}${kpi(t('Average order'), avgPaid(today))}${kpi(t('Waiting now'), waiting, waiting ? 'warn' : '')}</div>
    <div class="grid2"><div class="card"><h3>${t('Sales by hour')}</h3>${bars(hrs.slice(h0), Array.from({ length: 24 - h0 }, (_, i) => String(i + h0) + ':00'), t('Sales by hour'))}</div>
    <div class="card"><h3>${t('Kitchen load')}</h3>${['Drinks', 'Kitchen', 'Desserts'].map((n, p) => `<div class="meter"><span>${t(n)}</span><div class="bar"><i style="width:${Math.min(100, L[p].used / L[p].cap * 100)}%"></i></div><b>${L[p].used}/${L[p].cap}</b></div>`).join('')}
    <button class="btn ${st.paused ? 'primary' : ''} wide" data-act="pause">${st.paused ? t('Resume ordering') : t('Pause ordering')}</button></div></div>
    <div class="grid2"><div class="card"><h3>${t('Best sellers')}</h3>${topSellers(today).map(([n, k]) => `<div class="row2"><span>${esc(n)}</span><b>${k}</b></div>`).join('') || `<p class="mute">${t('No orders yet.')}</p>`}</div>
    <div class="card"><h3>${t('Guest ratings')}</h3>${rated.map(o => `<div class="row2"><span>#${o.no} ${stars(o.rating)}</span><span class="mute sm">${esc(o.comment || '')}</span></div>`).join('') || `<p class="mute">${t('No ratings yet.')}</p>`}</div></div>`;
  },
  orders() {
    const f = [['Received', 'Waiting'], ['Preparing', 'Cooking'], ['On its way', 'On its way'], ['done', 'Done'], ['unpaid', 'Unpaid'], ['all', 'All']];
    const m = (o, k) => k === 'all' || (k === 'unpaid' && unpaid(o)) || (k === 'done' ? ['Served', 'Cancelled'].includes(o.status) : o.status === k);
    const L = A.orders.filter(o => m(o, A.filter)).sort((a, b) => A.filter === 'done' || A.filter === 'all' ? b.createdAt - a.createdAt : a.since - b.since);
    return `<div class="tabs scroll">${f.map(([k, l]) => `<button class="${A.filter === k ? 'on' : ''}" data-act="filter" data-k="${k}">${t(l)} <span class="count">${A.orders.filter(o => m(o, k)).length}</span></button>`).join('')}</div>${ST().paused ? `<div class="banner">${t('Ordering is paused')} <button class="btn sm" data-act="pause">${t('Resume ordering')}</button></div>` : ''}<div class="ocards">${L.map(ocard).join('') || `<p class="mute center">${t('No orders right now.')}</p>`}</div>`;
  },
  kitchen() {
    const L = A.orders.filter(o => o.status === 'Received' || o.status === 'Preparing').sort((a, b) => a.since - b.since);
    return `<div class="kitchen">${L.map(o => `<div class="kt ${o.status === 'Received' ? (Date.now() - o.since > 120000 ? 'late' : 'new') : ''}"><div class="row2"><b>#${o.no} · ${t('Table')} ${esc(o.table)}</b>${clock(o)}</div><div class="ki">${(o.lines || []).map(l => `<div>${l.q} × ${esc(lang === 'ar' && l.nameAr ? l.nameAr : l.name)}</div>`).join('')}</div>${o.status === 'Received' ? `<button class="btn primary wide" data-act="accept" data-id="${o.id}" ${K.busy(o, A.orders, ST()) ? 'disabled' : ''}>${K.busy(o, A.orders, ST()) ? t('Kitchen at capacity') : t('Accept and start')}</button>` : `<button class="btn wide" data-act="next" data-id="${o.id}">${t('Send to table')}</button>`}</div>`).join('') || `<p class="mute center">${t('No orders right now.')}</p>`}</div>`;
  },
  menu() {
    const cs = [...new Set(A.menu.map(m => m.cat))], q = A.mq.toLowerCase();
    return `<div class="toolbar"><input id="mq" type="search" placeholder="${t('Search the whole menu')}" value="${esc(A.mq)}"><select id="mc"><option value="">${t('All categories')}</option>${cs.map(c => `<option ${(A.mc ?? cs[0]) === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><button class="btn primary" data-act="newitem">+ ${t('Add item')}</button>${A.menu.length ? '' : `<button class="btn" data-act="seed">${t('Load starter menu')}</button>`}</div><div id="mtable">${menuRows()}</div>`;
  },
  promos() {
    return `<div class="card"><h3>${t('New code')}</h3><form data-form="promo" class="grid-form"><input name="code" placeholder="${t('Code, for example WELCOME10')}" required><select name="type"><option value="pct">${t('Percent off')}</option><option value="fix">${t('Amount off (EGP)')}</option></select><input name="value" type="number" min="1" step="any" placeholder="${t('Value')}" required><label class="sm">${t('Expires')}<input name="until" type="date"></label><button class="btn primary">${t('Add code')}</button></form></div>
    ${A.promos.map(p => `<div class="card row2"><div><b>${esc(p.code)}</b><div class="mute sm">${p.type === 'pct' ? p.value + '%' : money(p.value)} ${t('off')}${p.until ? ' · ' + new Date(p.until).toLocaleDateString() : ''}</div></div><span><button class="btn sm ${p.on ? 'primary' : ''}" data-act="ptog" data-c="${esc(p.code)}">${p.on ? t('Active') : t('Paused')}</button> <button class="btn ghost sm" data-act="pdel" data-c="${esc(p.code)}">${t('Remove')}</button></span></div>`).join('') || `<p class="mute center">${t('No codes yet.')}</p>`}`;
  },
  customers() {
    const q = A.cq.toLowerCase(), L = A.members.filter(m => !q || (m.name + ' ' + m.contact).toLowerCase().includes(q));
    return `<div class="toolbar"><input id="cq" type="search" placeholder="${t('Search')}" value="${esc(A.cq)}"></div><p class="mute">${A.members.length} ${t('members')} · ${A.members.filter(m => isToday(m.birthday)).length} ${t('birthdays today')}</p><div id="clist">${custRows(L)}</div>`;
  },
  reports() {
    const days = A.range === 'today' ? 1 : A.range === '7' ? 7 : 30, o = inRange(days), tot = sum(o);
    const per = Array.from({ length: days }, (_, i) => { const s = dayStart() - (days - 1 - i) * 864e5; return sum(o.filter(x => x.createdAt >= s && x.createdAt < s + 864e5)); });
    const lbl = Array.from({ length: days }, (_, i) => new Date(dayStart() - (days - 1 - i) * 864e5).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
    const pc = k => money(sum(o.filter(x => x.paid && x.paidMethod === k))), rated = o.filter(x => x.rating), avg = rated.length ? (rated.reduce((a, x) => a + x.rating, 0) / rated.length).toFixed(1) : '-';
    return `<div class="tabs">${[['today', 'Today'], ['7', '7 days'], ['30', '30 days']].map(([k, l]) => `<button class="${A.range === k ? 'on' : ''}" data-act="range" data-k="${k}">${t(l)}</button>`).join('')}<button class="btn sm" data-act="csv">${t('Export orders as CSV')}</button></div>
    <div class="kpis">${kpi(t('Collected'), money(tot))}${kpi(t('Orders'), o.length)}${kpi(t('Average order'), avgPaid(o))}${kpi(t('Average rating'), avg)}</div>
    ${days > 1 ? `<div class="card"><h3>${t('Sales per day')}</h3>${bars(per, lbl, t('Sales per day'))}</div>` : ''}
    <div class="grid2"><div class="card"><h3>${t('Best sellers')}</h3>${topSellers(o, 8).map(([n, k]) => `<div class="row2"><span>${esc(n)}</span><b>${k}</b></div>`).join('') || `<p class="mute">${t('No orders yet.')}</p>`}</div>
    <div class="card"><h3>${t('Payments')}</h3><div class="row2"><span>Visa</span><b>${pc('visa')}</b></div><div class="row2"><span>InstaPay</span><b>${pc('insta')}</b></div><div class="row2"><span>${t('Cash at table')}</span><b>${pc('cash')}</b></div></div></div>
    ${rated.filter(x => x.rating <= 3).length ? `<div class="card"><h3>${t('Needs your attention')}</h3>${rated.filter(x => x.rating <= 3).map(x => `<p>#${x.no} · ${t('Table')} ${esc(x.table)} · ${stars(x.rating)} ${esc(x.comment || '')}</p>`).join('')}</div>` : ''}
    <div class="card"><h3>${t('Order history')}</h3><p class="mute sm">${t('Every order stays saved. The file export has the full list.')}</p>${o.slice().sort((x, y) => y.createdAt - x.createdAt).slice(0, 200).map(x => `<div class="row2 hrow"><span>#${x.no} · ${new Date(x.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${t('Table')} ${esc(x.table)}</span><span><b>${money(x.paid ? x.paidAmount : x.total)}</b> <span class="badge">${x.paid ? t('Paid') : t('Unpaid')}</span></span></div>`).join('') || `<p class="mute">${t('No orders yet.')}</p>`}</div>
    <div class="card"><h3>${t('Daily summary')}</h3><pre class="sum">${esc(summaryText())}</pre><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${phoneIntl(A.priv.ownerWa || A.settings.ownerWa || '')}?text=${encodeURIComponent(summaryText())}">${t('Send by WhatsApp')}</a> <a class="btn" href="mailto:${esc(A.priv.ownerMail || A.settings.ownerMail || '')}?subject=${encodeURIComponent('Daily summary')}&body=${encodeURIComponent(summaryText())}">${t('Send by email')}</a></div>`;
  },
  qr() {
    const n = A.settings.tables || 20;
    return `<div class="card no-print"><label>${t('Website address')}<input id="base" value="${esc(A.baseUrl)}"></label><p class="mute sm">${t('Each table gets its own code. Print the sheet and place one on every table.')}</p><button class="btn primary" data-act="printqr">${t('Print all codes')}</button>
    <div class="lockrow"><b>${t('Table protection')}</b><p class="mute sm">${A.settings.tableLock ? t('On: guests can only order by scanning a printed table code.') : t('Off: anyone with the link can order. Turn it on, then print the new codes.')}</p><button class="btn ${A.settings.tableLock ? '' : 'primary'}" data-act="lock">${A.settings.tableLock ? t('Turn protection off') : t('Turn protection on')}</button></div></div><div class="qrgrid">${Array.from({ length: n }, (_, i) => `<div class="qrcard"><div class="qrbox" data-n="${i + 1}"></div><b>${t('Table')} ${i + 1}</b><small>${t('Scan to order')}</small><a class="no-print sm" href="${esc(tableUrl(i + 1))}" target="_blank" rel="noopener">${t('Open link')}</a></div>`).join('')}</div>`;
  },
  settings() {
    const v = { ...ST() }, owner = A.role === 'owner';
    const ck = (n, l, on) => `<label class="check"><input type="checkbox" name="${n}" ${on ? 'checked' : ''}> ${t(l)}</label>`;
    const f = (n, l, val, type = 'text', extra = '') => `<label>${t(l)}<input name="${n}" type="${type}" value="${esc(val ?? '')}" ${extra}></label>`;
    return `<form class="card stack" data-form="biz"><h3>${t('Business')}</h3>${f('cafeName', 'Café name', v.cafeName)}${f('insta', 'InstaPay address or payment link', v.insta)}${ck('payVisa', 'Visa', v.payVisa !== false)}${ck('payInsta', 'InstaPay', v.payInsta !== false)}${ck('payCash', 'Cash at table', v.payCash !== false)}${f('ownerWa', 'Owner WhatsApp number (with country code)', A.priv.ownerWa ?? v.ownerWa)}${f('ownerMail', 'Owner email', A.priv.ownerMail ?? v.ownerMail, 'email')}<button class="btn primary">${t('Save settings')}</button></form>
    <form class="card stack" data-form="ord"><h3>${t('Ordering')}</h3>${f('servicePct', 'Service charge (%)', v.servicePct || 0, 'number', 'min=0 max=30 step=any')}${f('taxPct', 'Tax (%)', v.taxPct || 0, 'number', 'min=0 max=30 step=any')}${f('tables', 'Number of tables', v.tables, 'number', 'min=1')}${f('maxOrder', 'Maximum items per order', v.maxOrder, 'number', 'min=1')}${f('giftMin', 'Free cookie reward above (EGP)', v.giftMin, 'number', 'min=0')}${ck('paused', 'Pause ordering', v.paused)}${ck('hoursOn', 'Enforce opening hours', v.hoursOn)}${f('openFrom', 'Opens at', v.openFrom, 'time')}${f('openTo', 'Closes at', v.openTo, 'time')}<button class="btn primary">${t('Save settings')}</button></form>
    <form class="card stack" data-form="kit"><h3>${t('Kitchen staff')}</h3>${f('s0', 'Staff on drinks', v.staff[0], 'number', 'min=1')}${f('s1', 'Staff in the kitchen', v.staff[1], 'number', 'min=1')}${f('s2', 'Staff on desserts', v.staff[2], 'number', 'min=1')}${f('perStaff', 'Orders each person can handle at once', v.perStaff, 'number', 'min=1')}<p class="mute sm">${t('Estimates use how long each dish takes, how many orders are cooking now, and how many staff you have. An order can only be accepted while there is room.')}</p><button class="btn primary">${t('Save settings')}</button></form>
    <form class="card stack" data-form="loy"><h3>${t('Loyalty')}</h3>${f('pointsPer', 'EGP per point', v.pointsPer, 'number', 'min=1')}${f('rewardAt', 'Points for a free dessert', v.rewardAt, 'number', 'min=1')}<button class="btn primary">${t('Save settings')}</button></form>
    ${owner && !cafe ? `<div class="card"><h3>${t('Other cafés')}</h3><p class="mute sm">${t('Each café gets its own menu, orders, team and table codes on this same website.')}</p>${A.cafes.map(c => `<div class="row2"><span><b>${esc(c.name)}</b> <span class="mute sm">${esc(c.email)}</span></span><span><a class="btn sm" href="./?${live ? 'demo=0&' : ''}c=${esc(c.id)}" target="_blank" rel="noopener">${t('Dashboard')}</a> <a class="btn ghost sm" href="../?${live ? 'demo=0&' : ''}c=${esc(c.id)}" target="_blank" rel="noopener">${t('Customer app')}</a></span></div>`).join('')}<form data-form="cafe" class="grid-form"><input name="name" placeholder="${t('Café name')}" required><input name="code" placeholder="${t('Short code, for example joes')}" pattern="[a-z0-9-]{2,30}" required><input name="email" type="email" placeholder="${t('Owner email')}" required><button class="btn primary">${t('Add café')}</button></form></div>` : ''}
    ${owner ? `<div class="card"><h3>${t('Team')}</h3><p class="mute sm">${t('Everyone signs in with their own email. Owners see everything. Managers run the cafe but cannot change settings or the team. Cashiers see only orders and the kitchen screen.')}</p>${A.admins.map(a => `<div class="row2"><span><b>${esc(a.email)}</b> <span class="badge">${roleName(a.role)}</span></span>${a.email === A.user.email ? '' : `<button class="btn ghost sm" data-act="rmadmin" data-e="${esc(a.email)}">${t('Remove')}</button>`}</div>`).join('')}<form data-form="admin" class="grid-form"><input name="email" type="email" placeholder="Gmail" required><select name="role"><option value="cashier">${t('Cashier')}</option><option value="manager">${t('Manager')}</option><option value="owner">${t('Owner')}</option></select><button class="btn primary">${t('Add person')}</button></form></div>` : ''}`;
  }
};
const kpi = (l, v, c = '') => `<div class="kpi ${c}"><span>${l}</span><b>${v}</b></div>`;
function menuRows() {
  const q = A.mq.toLowerCase(), mc = A.mc ?? A.menu[0]?.cat, L = A.menu.filter(m => (q || !mc || m.cat === mc) && (!q || (m.name + ' ' + (m.nameAr || '')).toLowerCase().includes(q)));
  if (!A.menu.length) return `<div class="empty"><p>${t('The menu is empty. Load the starter menu or add your first item.')}</p></div>`;
  return `<div class="mrows">${L.map(m => `<div class="mrow"><div class="pic">${m.img ? `<img alt="" src="${m.img}">` : `<span>${m.icon || '🍽️'}</span>`}</div><div class="mn"><b>${esc(m.name)}</b><div class="mute sm">${esc(m.nameAr || '')} · ${esc(m.cat)}</div></div><label class="inl">${t('Price')}<input type="number" min="0" step="any" value="${m.price}" data-f="price" data-id="${m.id}"></label><label class="inl">${t('Min')}<input type="number" min="1" value="${m.min}" data-f="min" data-id="${m.id}"></label><button class="btn sm ${m.sold ? '' : 'primary'}" data-act="sold" data-id="${m.id}">${m.sold ? t('Sold out') : t('Available')}</button><button class="btn sm" data-act="edit" data-id="${m.id}">${t('Edit')}</button><button class="btn ghost sm" data-act="del" data-id="${m.id}">${t('Remove')}</button></div>`).join('')}</div>`;
}
function custRows(L) {
  return L.map(m => { const bd = isToday(m.birthday), msg = t('Happy birthday, {name}! A free dessert is waiting for you at {cafe} this week.', { name: m.name || m.contact || '', cafe: A.settings.cafeName || 'QR' }), em = /@/.test(m.contact || ''); return `<div class="card row2"><div><b>${esc(m.name || m.contact || '')}</b> ${bd ? '🎂' : ''}<div class="mute sm">${esc(m.contact || '')} · ${t('Birthday')} ${esc(m.birthday || '-')} · ⭐ ${pts(m.uid)}</div></div>${m.offers ? `<a class="btn sm ${bd ? 'primary' : ''}" target="_blank" rel="noopener" href="${em ? 'mailto:' + esc(m.contact) + '?subject=' + encodeURIComponent('Happy birthday') + '&body=' + encodeURIComponent(msg) : 'https://wa.me/' + phoneIntl(m.contact || '') + '?text=' + encodeURIComponent(msg)}">${t('Send message')}</a>` : `<span class="mute sm">${t('Did not agree to texts.')}</span>`}</div>`; }).join('') || `<p class="mute center">${t('No members yet. Guests appear here after joining.')}</p>`;
}
function clock(o) {
  return o.status === 'Received' ? `<span data-since="${o.since}">${t('Waiting')} ${mmss(Date.now() - o.since)}</span>` : `<span data-ready="${o.ready}">${t('Ready in {n}', { n: mmss(o.ready - Date.now()) })}</span>`;
}
function tick() {
  $$('[data-clean]').forEach(e => { e.textContent = t('Cleaning {s}', { s: secs(+e.dataset.clean) }); });
  $$('[data-ago]').forEach(e => { e.textContent = mmss(Date.now() - +e.dataset.ago); });
  $$('[data-since]').forEach(e => { e.textContent = t('Waiting') + ' ' + mmss(Date.now() - +e.dataset.since); });
  $$('[data-ready]').forEach(e => { e.textContent = t('Ready in {n}', { n: mmss(+e.dataset.ready - Date.now()) }); });
}
function payBox(o) {
  if (o.status === 'Cancelled') return '';
  if (o.paid) return `<div class="paidline">✓ ${t('Collected')} ${money(o.paidAmount)} · ${payName(o.paidMethod)}</div>`;
  const c = check(o);
  return A.pay === o.id ? `<div class="paybox"><b>${t('Collect {n}', { n: money(c.expected) })}</b>${['cash', 'insta', 'visa'].map(m => `<button class="btn sm ${o.pay === m ? 'primary' : ''}" data-act="collect" data-id="${o.id}" data-m="${m}">${payName(m)}</button>`).join('')}<button class="btn ghost sm" data-act="payclose">✕</button></div>` : `<button class="btn wide collect" data-act="paymenu" data-id="${o.id}">${t('Collect {n}', { n: money(c.expected) })}</button>`;
}
const REASONS = ['An item ran out', 'Wrong or fake order', 'Guest changed their mind'];
function ocard(o) {
  const st = ST(), late = o.status === 'Received' && Date.now() - o.since > 120000, bsy = o.status === 'Received' && K.busy(o, A.orders, st);
  const act = o.status === 'Received' ? `<button class="btn primary" data-act="accept" data-id="${o.id}" ${bsy ? 'disabled' : ''}>${bsy ? t('Kitchen at capacity') : t('Accept and start')} <small>(${K.eta(o, A.orders, st)} ${t('min')})</small></button>` : o.status === 'Preparing' ? `<button class="btn primary" data-act="next" data-id="${o.id}">${t('Send to table')}</button>` : o.status === 'On its way' ? `<button class="btn primary" data-act="next" data-id="${o.id}">${t('Mark served')}</button>` : '';
  const canc = !['Served', 'Cancelled'].includes(o.status);
  return `<div class="ocard ${o.status === 'Received' ? (late ? 'late' : 'new') : ''}"><div class="row2"><b>#${o.no} · ${t('Table')} ${esc(o.table)}</b><span class="${late ? 'warn' : 'mute'}">${o.status === 'Received' || o.status === 'Preparing' ? clock(o) : t(o.status)}</span></div>${o.qrTable && o.qrTable !== o.table ? `<div class="warn sm">${t('Guest moved from table {n}', { n: esc(o.qrTable) })}</div>` : ''}
  <ul>${(o.lines || []).map(l => `<li>${l.q} × ${esc(lang === 'ar' && l.nameAr ? l.nameAr : l.name)}</li>`).join('')}</ul>
  <div class="row2 sm"><span class="badge">${o.pay === 'visa' ? t('Visa (test mode)') : o.pay === 'insta' ? t('check InstaPay transfer') : t('cash, bring the bill')}</span><b>${money(o.total)}</b></div>${check(o).mismatch ? `<div class="pricewarn" role="alert">${t('Price does not match the menu. Correct total: {n}', { n: money(check(o).expected) })}</div>` : ''}${o.cancelReason ? `<div class="mute sm">${t('Reason: {r}', { r: t(o.cancelReason) })}</div>` : ''}${o.name ? `<div class="mute sm">${esc(o.name)}</div>` : ''}
  <div class="acts">${act}${canc && !o.paid ? `<button class="btn sm" data-act="editorder" data-id="${o.id}">${t('Edit order')}</button>` : ''}<button class="btn sm" data-act="ticket" data-id="${o.id}">${t('Kitchen ticket')}</button>${canc && A.cancel !== o.id ? `<button class="btn ghost sm" data-act="cancel" data-id="${o.id}">${t('Cancel order')}</button>` : ''}</div>
  ${canc && A.cancel === o.id ? `<div class="paybox"><b>${t('Why cancel?')}</b>${REASONS.map(r => `<button class="btn sm danger" data-act="cancel2" data-id="${o.id}" data-r="${r}">${t(r)}</button>`).join('')}<button class="btn ghost sm" data-act="cancelclose">✕</button></div>` : ''}
  ${payBox(o)}
  ${A.ticket === o.id ? `<div class="rcpt"><b>#${o.no} · ${t('Table')} ${esc(o.table)}</b><br>${(o.lines || []).map(l => '• ' + l.q + ' × ' + esc(l.name)).join('<br>')}<br>${o.pay === 'cash' ? t('CASH: bring the bill,') + ' ' + money(o.total) : o.pay === 'insta' ? t('INSTAPAY: confirm transfer') : t('VISA (TEST MODE)')}<br>${new Date(o.createdAt).toLocaleTimeString()}<br><button class="btn sm" data-act="printticket">${t('Print')}</button></div>` : ''}</div>`;
}

/* ---------------------------- shell & render ---------------------------- */
function shell() {
  const items = allowed(), title = (items.find(n => n[0] === A.page) || items[0]);
  const badge = { orders: A.orders.filter(o => o.status === 'Received').length, cashier: A.orders.filter(o => o.status === 'Received').length, tables: A.requests.length };
  const navHtml = items.map(n => `<button class="${A.page === n[0] ? 'on' : ''}" data-act="page" data-p="${n[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${AI[n[0]]}</svg><em>${t(n[2])}</em>${badge[n[0]] ? `<i class="dot">${badge[n[0]]}</i>` : ''}</button>`).join('');
  return `<div class="shell ${title[0] === 'cashier' ? 'focus' : ''}"><aside class="side"><div class="brand">${logoSvg(30, true)}<b>${esc(A.settings.cafeName || 'QR')}</b></div><nav>${navHtml}</nav><div class="me"><div class="mute sm">${esc(A.user.email)}</div><span class="badge">${roleName(A.role)}</span><button class="btn ghost sm" data-act="signout">${t('Sign out')}</button></div></aside>
  <div class="main"><header class="topbar"><h1>${t(title[2])}</h1><div class="top-r">${live ? '' : `<span class="pill">${t('Demo mode')}</span>`}<button class="btn sm" data-act="sound">${A.sound === false ? '🔕' : '🔔'}</button><button class="btn ghost sm" data-act="lang">${lang === 'ar' ? 'English' : 'العربية'}</button><a class="btn ghost sm" href="../${demoQuery}" target="_blank" rel="noopener">${t('Customer app')}</a></div></header><div id="page" class="content">${pages[title[0]]()}</div></div><nav class="mnav">${navHtml}</nav></div>`;
}
function render() {
  applyDir();
  if (!A.ready) return;
  if (!A.user || !A.role) { root().innerHTML = gate(); return; }
  if (!allowed().find(n => n[0] === A.page)) A.page = allowed()[0][0];
  const keep = ['.mnav', '.tabs.scroll', '.board'].map(q => [q, $(q)?.scrollLeft || 0]);
  root().innerHTML = shell();
  keep.forEach(([q, x]) => { const el = $(q); if (el && x) el.scrollLeft = x; });
  afterRender();
}
const tableUrl = n => (A.baseUrl || '').replace(/[?#].*$/, '') + demoQuery + '#table-' + n + (A.settings.tableLock && A.keys[n] ? '-' + A.keys[n] : '');
function afterRender() {
  if (A.page === 'qr') {
    const box = $$('.qrbox'); if (!box.length) return;
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js').then(() => box.forEach(b => { if (!b.firstChild) new QRCode(b, { text: tableUrl(b.dataset.n), width: 150, height: 150 }); })).catch(() => { box.forEach(b => b.textContent = '⚠'); });
  }
}
const typing = () => { const a = document.activeElement; return a && a.matches && a.matches('input,select,textarea') && $('#page') && $('#page').contains(a); };
function soft() { if (!A.ready || !A.user || !A.role) return; if (typing() && !['cashier', 'tables', 'orders', 'kitchen', 'overview'].includes(A.page)) return; if (typing()) return; render(); }

/* ------------------------------ data wiring ------------------------------ */
let unsubs = [], seen = null;
function subscribe() {
  unsubs.forEach(u => u && u()); unsubs = [];
  const w = (k, cb, o) => unsubs.push(db.watch(k, cb, o));
  w('menu', l => { A.menu = l; soft(); }); w('settings', s => { A.settings = s; soft(); }); w('promos', l => { A.promos = l; soft(); });
  w('orders', l => { A.orders = l; const ids = new Set(l.map(o => o.id)); if (seen) { const fresh = l.filter(o => !seen.has(o.id) && o.status === 'Received'); if (fresh.length) { if (A.sound !== false) alarm(); toast('New order #{n}', { n: fresh[0].no }); } } seen = ids; soft(); }, { all: true });
  let seenReq = null;
  w('requests', l => { A.requests = l; if (seenReq && l.some(r => !seenReq.has(r.id + r.at)) && A.sound !== false) alarm(); seenReq = new Set(l.map(r => r.id + r.at)); soft(); });
  if (rank() >= 1) w('members', l => { A.members = l; soft(); });
  if (rank() >= 1) w('private', p => { A.priv = p; soft(); });
  if (rank() >= 2) w('keys', k => { A.keys = k; soft(); });
  if (A.role === 'owner' && !cafe) w('cafes', l => { A.cafes = l; soft(); });
  if (A.role === 'owner') w('admins', l => { A.admins = l; soft(); });
}
async function refreshAuth() {
  const s = await db.staffInfo(); A.user = s.user; A.role = s.role || null; A.canClaim = !!s.canClaim; A.unverified = !!s.unverified;
  if (A.user && A.role) subscribe(); else { unsubs.forEach(u => u && u()); unsubs = []; }
  render();
}

/* -------------------------------- events -------------------------------- */
const save = (id, patch) => { const m = A.menu.find(x => x.id === id); if (m) db.saveItem({ ...m, ...patch }); };
const ACT = {
  soundon() { unlockSound(); setTimeout(() => { alarm(); render(); }, 60); },
  opentable(e, el) { A.tbl = el.dataset.n; A.page = 'tables'; render(); },
  closetbl() { A.tbl = null; render(); },
  async reqdone(e, el) { await db.clearRequest(el.dataset.id); },
  async collecttable(e, el) {
    for (const o of openOrders(A.tbl).filter(unpaid)) await db.updateOrder(o.id, { paid: true, paidAmount: check(o).expected, paidMethod: el.dataset.m, paidAt: Date.now(), paidBy: A.user.email });
    for (const r of reqs(A.tbl, 'bill')) await db.clearRequest(r.id);
    toast('Payment recorded');
  },
  async freetable() {
    const L = openOrders(A.tbl); if (due(L)) return;
    if (L.some(o => o.status !== 'Served') && !confirmAsk(t('Some items are not served yet. Close the table anyway?'))) return;
    const n = A.tbl; A.tbl = null;
    await closeTable(n);
    toast('Table closed'); render();
  },
  printbill() { printHtml(billHtml(A.tbl)); },
  editorder(e, el) { const o = A.orders.find(x => x.id === el.dataset.id); if (!o || o.paid) return; A.draft = { ...o, lines: o.lines.map(l => ({ ...l })) }; editOrderModal(); },
  eqty(e, el) { const l = A.draft.lines[+el.dataset.i]; l.q += +el.dataset.d; if (l.q < 1) A.draft.lines.splice(+el.dataset.i, 1); editOrderModal(); },
  async esave() {
    const d = A.draft, o = A.orders.find(x => x.id === d.id);
    if (!o || o.paid || !d.lines.length) return;
    const c = check({ ...d, editedBy: A.user.email });
    await db.updateOrder(d.id, { lines: d.lines, subtotal: c.sub, disc: c.disc, service: c.service, tax: c.tax, total: c.expected, editedBy: A.user.email, editedAt: Date.now() });
    ACT.closemodal(); toast('Order updated');
  },
  lang() { setLang(lang === 'ar' ? 'en' : 'ar'); render(); },
  sound() { A.sound = A.sound === false ? true : false; render(); },
  page(e, el) { A.page = el.dataset.p; render(); window.scrollTo(0, 0); },
  async signup() { const f = $('#stafform'); if (!f.reportValidity()) return; await login($('#s_email').value, $('#s_pw').value, true); },
  async recheck() { await refreshAuth(); if (A.unverified) toast('Not verified yet. Open the link in your email first.'); },
  async resend() { try { await db.resendVerify(); toast('Verification link sent'); } catch (e) { toast('Could not send the link. Try again in a minute.'); } },
  async forgot() { const e = $('#s_email').value.trim(); if (!e) return toast('Type your email first'); try { await db.resetPassword(e); toast('Password reset link sent to your email'); } catch (err) { toast('Could not send the link'); } },
  async signin() { try { await db.signInStaff($('#demo_email') ? $('#demo_email').value : ''); await refreshAuth(); } catch (err) { console.error(err); toast(live ? 'Google sign-in did not work' : 'Enter a valid email'); } },
  async signout() { await db.signOutStaff(); A.user = null; A.role = null; seen = null; unsubs.forEach(u => u && u()); unsubs = []; render(); },
  async claim() { try { await db.claimOwner(); await refreshAuth(); } catch (err) { console.error(err); toast('Could not claim the dashboard'); } },
  filter(e, el) { A.filter = el.dataset.k; render(); },
  async accept(e, el) { const o = A.orders.find(x => x.id === el.dataset.id); if (!o) return; if (K.busy(o, A.orders, ST())) return toast('Kitchen at capacity'); await db.updateOrder(o.id, K.accept(o, A.orders, ST())); },
  async next(e, el) { const o = A.orders.find(x => x.id === el.dataset.id); const n = { Preparing: 'On its way', 'On its way': 'Served' }[o.status]; if (n) await db.updateOrder(o.id, n === 'Served' ? { status: n, servedAt: Date.now() } : { status: n }); },
  cancel(e, el) { A.cancel = el.dataset.id; render(); },
  async cancel2(e, el) { A.cancel = null; await db.updateOrder(el.dataset.id, { status: 'Cancelled', cancelReason: el.dataset.r || '' }); },
  cancelclose() { A.cancel = null; render(); },
  paymenu(e, el) { A.pay = el.dataset.id; render(); },
  payclose() { A.pay = null; render(); },
  async collect(e, el) { const o = A.orders.find(x => x.id === el.dataset.id); if (!o || o.paid) return; A.pay = null; await db.updateOrder(o.id, { paid: true, paidAmount: check(o).expected, paidMethod: el.dataset.m, paidAt: Date.now(), paidBy: A.user.email }); toast('Payment recorded'); if (!due(openOrders(o.table))) for (const r of reqs(o.table, 'bill')) await db.clearRequest(r.id); },
  printticket(e, el) { const c = el.closest('.rcpt').cloneNode(true); c.querySelector('button')?.remove(); printHtml(c.innerHTML); },
  ticket(e, el) { A.ticket = A.ticket === el.dataset.id ? null : el.dataset.id; render(); },
  async pause() { await db.saveSettings({ paused: !ST().paused }); },
  newitem() { A.edit = { id: 'm' + Date.now(), place: 0, cat: '', name: '', nameAr: '', price: 0, min: 5, desc: '', descAr: '', icon: '🍽️', sold: false, order: Date.now(), isNew: true }; modal(); },
  edit(e, el) { A.edit = { ...A.menu.find(m => m.id === el.dataset.id) }; modal(); },
  async del(e, el) { const m = A.menu.find(x => x.id === el.dataset.id); if (m && confirmAsk(t('Remove {n}?', { n: m.name }))) await db.deleteItem(m.id); },
  sold(e, el) { const m = A.menu.find(x => x.id === el.dataset.id); save(m.id, { sold: !m.sold }); },
  async seed() { await db.seed(); toast('Starter menu loaded'); },
  async ptog(e, el) { const p = A.promos.find(x => x.code === el.dataset.c); await db.savePromo({ ...p, on: !p.on }); },
  async pdel(e, el) { await db.deletePromo(el.dataset.c); },
  range(e, el) { A.range = el.dataset.k; render(); },
  csv() {
    const days = A.range === 'today' ? 1 : A.range === '7' ? 7 : 30, q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"';
    const rows = [['Order', 'Date', 'Table', 'Customer', 'Payment', 'Status', 'Items', 'Subtotal', 'Discount', 'Promo', 'Total', 'Collected', 'Method', 'Rating'].join(','), ...inRange(days).map(o => [o.no, q(new Date(o.createdAt).toLocaleString()), o.table, q(o.name), o.pay, o.status, q(orderText(o)), o.subtotal ?? o.total, o.disc || 0, q(o.promo), o.total, o.paid ? o.paidAmount : 0, o.paidMethod || '', o.rating || ''].join(','))];
    download('orders-' + new Date().toISOString().slice(0, 10) + '.csv', rows.join('\n'));
  },
  printqr() { window.print(); },
  async lock() {
    const on = !A.settings.tableLock;
    if (on) { const miss = {}; for (let n = 1; n <= (A.settings.tables || 20); n++) if (!A.keys[n]) miss[n] = newKey(); await db.saveKeys(miss); }
    await db.saveSettings({ tableLock: on });
  },
  async rmadmin(e, el) { if (confirmAsk(t('Remove {n}?', { n: el.dataset.e }))) await db.removeAdmin(el.dataset.e); },
  closemodal() { A.edit = null; A.draft = null; $('#modal')?.remove(); },
  async photo() { $('#ph').click(); },
  nophoto() { A.edit.img = ''; $('#pv').innerHTML = `<span>${A.edit.icon || '🍽️'}</span>`; }
};
function printHtml(html) {
  $('#printbox')?.remove();
  const box = document.createElement('div'); box.id = 'printbox'; box.innerHTML = html; document.body.append(box); document.body.classList.add('printing-ticket');
  window.addEventListener('afterprint', () => { box.remove(); document.body.classList.remove('printing-ticket'); }, { once: true }); window.print();
}
const confirmAsk = m => (typeof window.confirm === 'function' ? window.confirm(m) : true);
function modal() {
  const m = A.edit, cs = [...new Set(A.menu.map(x => x.cat))];
  const h = document.createElement('div'); h.id = 'modal'; h.className = 'modal';
  h.innerHTML = `<form class="sheet stack" data-form="item"><h2>${t(m.isNew ? 'Add item' : 'Edit')}</h2><div class="photo"><div id="pv" class="pic">${m.img ? `<img alt="" src="${m.img}">` : `<span>${m.icon || '🍽️'}</span>`}</div><div><input type="file" id="ph" accept="image/*" hidden><button type="button" class="btn sm" data-act="photo">${t('Add photo')}</button> <button type="button" class="btn ghost sm" data-act="nophoto">${t('Remove photo')}</button></div></div>
  <label>${t('Name')} (English)<input name="name" value="${esc(m.name)}" required></label><label>${t('Name')} (العربية)<input name="nameAr" value="${esc(m.nameAr || '')}" dir="rtl"></label>
  <div class="grid-form"><label>${t('Category')}<input name="cat" list="cats" value="${esc(m.cat)}" required><datalist id="cats">${cs.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label><label>${t('Section')}<select name="place">${PLACES.map(p => `<option value="${p.id}" ${m.place === p.id ? 'selected' : ''}>${t(p.en)}</option>`).join('')}</select></label></div>
  <div class="grid-form"><label>${t('Price')}<input name="price" type="number" min="0" step="any" value="${m.price}" required></label><label>${t('Minutes to prepare')}<input name="min" type="number" min="1" value="${m.min}" required></label></div>
  <label>${t('Description')} (English)<input name="desc" value="${esc(m.desc || '')}"></label><label>${t('Description')} (العربية)<input name="descAr" value="${esc(m.descAr || '')}" dir="rtl"></label>
  <div class="acts"><button class="btn primary">${t('Save')}</button><button type="button" class="btn ghost" data-act="closemodal">${t('Cancel')}</button></div></form>`;
  document.body.append(h);
}
document.addEventListener('click', unlockSound, { capture: true });
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el) return; if (el.id === 'modal' ) return; const f = ACT[el.dataset.act]; if (f) f(e, el); });
async function login(email, pw, create) {
  try { A.authMsg = ''; await db.signInStaff(email, pw, create); await refreshAuth(); }
  catch (err) { console.error(err); const c = err && err.code || ''; A.authMsg = t(c.includes('email-already') ? 'This email already has an account. Press Sign in.' : c.includes('weak') ? 'Password must be at least 6 characters.' : c.includes('invalid-email') ? 'Enter a valid email.' : c.includes('operation-not-allowed') ? 'Email sign-in is not turned on yet.' : c.includes('too-many') ? 'Too many tries. Wait a minute and try again.' : 'Wrong email or password.'); render(); }
}
document.addEventListener('submit', async e => {
  if (e.target.id === 'stafform') { e.preventDefault(); return login($('#s_email').value, $('#s_pw').value, false); }
  const f = e.target.dataset.form; if (!f) return; e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target)), has = n => e.target.elements[n] && e.target.elements[n].type === 'checkbox' ? e.target.elements[n].checked : d[n];
  try {
    if (f === 'biz') await db.saveSettings({ cafeName: d.cafeName.trim() || 'QR', insta: d.insta.trim(), payVisa: has('payVisa'), payInsta: has('payInsta'), payCash: has('payCash') });
    if (f === 'biz') await db.savePrivate({ ownerWa: d.ownerWa.trim(), ownerMail: d.ownerMail.trim() });
    if (f === 'ord' && A.settings.tableLock) { const miss = {}; for (let n = 1; n <= Math.max(1, +d.tables || 1); n++) if (!A.keys[n]) miss[n] = newKey(); await db.saveKeys(miss); }
    if (f === 'ord') {
      // Orders placed before a rate change keep the rates they were quoted.
      const sp = Math.min(30, Math.max(0, +d.servicePct || 0)), tp = Math.min(30, Math.max(0, +d.taxPct || 0)), v = ST();
      if (sp !== (+v.servicePct || 0) || tp !== (+v.taxPct || 0)) await db.saveSettings({ servicePct: sp, taxPct: tp, oldServicePct: +v.servicePct || 0, oldTaxPct: +v.taxPct || 0, feesSince: Date.now() });
    }
    if (f === 'ord') await db.saveSettings({ tables: Math.max(1, +d.tables || 1), maxOrder: Math.max(1, +d.maxOrder || 1), giftMin: Math.max(0, +d.giftMin || 0), paused: has('paused'), hoursOn: has('hoursOn'), openFrom: d.openFrom, openTo: d.openTo });
    if (f === 'kit') await db.saveSettings({ staff: [Math.max(1, +d.s0 || 1), Math.max(1, +d.s1 || 1), Math.max(1, +d.s2 || 1)], perStaff: Math.max(1, +d.perStaff || 1) });
    if (f === 'loy') await db.saveSettings({ pointsPer: Math.max(1, +d.pointsPer || 30), rewardAt: Math.max(1, +d.rewardAt || 100) });
    if (f === 'promo') { const code = d.code.trim().toUpperCase(); if (A.promos.some(p => p.code === code)) return toast('That code already exists'); await db.savePromo({ code, type: d.type, value: +d.value, on: true, until: d.until ? new Date(d.until + 'T23:59:59').getTime() : 0 }); e.target.reset(); }
    if (f === 'cafe') {
      const code = d.code.trim().toLowerCase(); if (A.cafes.some(c => c.id === code)) return toast('That code already exists');
      await db.addCafe(code, d.name.trim(), d.email.trim().toLowerCase()); e.target.reset();
    }
    if (f === 'admin') { await db.addAdmin(d.email, d.role, ''); e.target.reset(); }
    if (f === 'item') { const m = { ...A.edit, name: d.name.trim(), nameAr: d.nameAr.trim(), cat: d.cat.trim(), place: +d.place, price: +d.price, min: Math.max(1, +d.min), desc: d.desc.trim(), descAr: d.descAr.trim() }; const sib = A.menu.find(x => x.cat === m.cat && x.catAr); if (sib) m.catAr = sib.catAr; delete m.isNew; if (!m.img) delete m.img; await db.saveItem(m); ACT.closemodal(); }
    toast('Settings saved');
  } catch (err) { console.error(err); toast('Could not save. Check your connection and try again.'); }
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.f) { const v = +el.value; if (el.dataset.f === 'price' && v >= 0) save(el.dataset.id, { price: v }); if (el.dataset.f === 'min' && v >= 1) save(el.dataset.id, { min: v }); toast('Saved'); }
  if (el.id === 'eadd' && el.value) {
    const m = A.menu.find(x => x.id === el.value), key = m.id + '|0|0', have = A.draft.lines.find(l => l.key === key);
    if (have) have.q += 1; else A.draft.lines.push({ key, id: m.id, name: m.name, nameAr: m.nameAr || '', q: 1, place: m.place, min: m.min, price: m.price });
    editOrderModal();
  }
  if (el.id === 'moveto' && el.value) {
    const from = A.tbl, to = el.value; el.blur(); A.tbl = to;
    for (const o of openOrders(from)) await db.updateOrder(o.id, { table: to, qrTable: to });
    for (const r of reqs(from)) await db.clearRequest(r.id);
    toast('Table moved'); render();
  }
  if (el.id === 'mc') { A.mc = el.value; $('#mtable').innerHTML = menuRows(); }
  if (el.id === 'base') { A.baseUrl = el.value.trim(); render(); }
  if (el.id === 'ph' && el.files[0]) { try { A.edit.img = await resizeImage(el.files[0]); $('#pv').innerHTML = `<img alt="" src="${A.edit.img}">`; } catch (err) { toast('Could not read that image'); } }
});
document.addEventListener('input', debounce(e => {
  if (e.target.id === 'mq') { A.mq = e.target.value; $('#mtable').innerHTML = menuRows(); }
  if (e.target.id === 'cq') { A.cq = e.target.value; const q = A.cq.toLowerCase(); $('#clist').innerHTML = custRows(A.members.filter(m => !q || (m.name + ' ' + m.contact).toLowerCase().includes(q))); }
}, 90));

/* --------------------------------- boot --------------------------------- */
async function boot() {
  A.baseUrl = location.origin + location.pathname.replace(/admin\/?(index\.html)?$/, '');
  applyDir(); await init();
  A.ready = true; await refreshAuth();
  let lateSeen = '', beat = 0;
  setInterval(() => {
    if (!A.user || !A.role) return;
    autoClose();
    // The alarm repeats until every new order is accepted and every table call is answered.
    if (++beat % 6 === 0 && A.sound !== false && (A.requests.length || A.orders.some(o => o.status === 'Received'))) alarm();
    if (!['cashier', 'tables', 'orders', 'kitchen'].includes(A.page)) return;
    tick();
    const late = A.orders.filter(o => o.status === 'Received' && Date.now() - o.since > 120000).map(o => o.id).join();
    if (late !== lateSeen && !typing() && !$('#modal')) { lateSeen = late; render(); }
  }, 1000);
}
boot().catch(err => { console.error(err); root().innerHTML = `<div class="gate"><div class="gate-card"><p>${t('Something went wrong. Please refresh the page.')}</p></div></div>`; });
export { A, ACT, render };
