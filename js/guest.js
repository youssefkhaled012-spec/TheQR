import { db, init, live, demo, cafe, demoQuery } from './db.js';
import { points, fees, SIZE_EXTRA, ADDON_EXTRA } from './money.js';
import { t, lang, setLang, applyDir } from './i18n.js';
import { $, $$, esc, money, mmss, nm, cat as catName, dsc, toast, beep, debounce, loadScript, logoSvg, STATUS, num } from './ui.js';
import { PLACES, seedMenu } from './seed.js';

const hash = (location.hash.match(/table-(\d+)/) || location.search.match(/table=(\d+)/) || [])[1] || '1';
const keyOf = () => (location.hash.match(/table-\d+-([a-z0-9]+)/) || [])[1] || '';
const S = { tkey: keyOf(), sample: false, view: 'home', hist: [], place: 0, cat: null, q: '', cart: {}, pay: 'visa', promo: '', table: hash, qrTable: hash, open: null, menu: [], settings: {}, promos: [], orders: [], me: null, uid: null, eye: null, rt: 0, rcv: '', last: null, gift: false, ready: false, busy: false, joinDraft: {}, asked: {}, reward: '', seated: false, picking: false, changed: false, warned: false };
const app = () => $('#app');
// One person sits at one table. The choice is shared by every tab, and an open order pins it.
const SEAT = 'qr-seat' + (cafe ? '-' + cafe : '') + (demo ? '-demo' : '');
const scanned = !!(location.hash.match(/table-\d+/) || location.search.match(/table=\d+/));
const readSeat = () => { try { const s = JSON.parse(localStorage.getItem(SEAT)); return s && Date.now() - s.at < 3 * 36e5 ? s : null; } catch (e) { return null; } };
const myOpen = () => S.orders.filter(o => !o.closed && o.status !== 'Cancelled' && !(o.paid && o.status === 'Served') && Date.now() - o.createdAt < 6 * 36e5).sort((a, b) => b.createdAt - a.createdAt)[0];
const tableCount = () => +S.settings.tables || 20;
function syncSeat() {
  const o = myOpen(), s = readSeat();
  if (o) { S.table = String(o.table); S.seated = true; return; }
  const valid = s && +s.table <= tableCount() && (!scanned || s.scanned === S.qrTable || S.changed);
  S.seated = !!valid; if (valid) { S.table = String(s.table); if (!scanned) S.qrTable = S.table; } else if (scanned) S.table = S.qrTable;
}
function takeSeat(n) {
  S.table = String(n); if (!scanned) S.qrTable = S.table; S.seated = true; S.picking = false;
  try { localStorage.setItem(SEAT, JSON.stringify({ table: S.table, scanned: S.qrTable, at: Date.now() })); } catch (e) { /* private mode */ }
}
function seatSheet() {
  if (S.view === 'join' || S.sample || S.eye || S.open || (scanned && (+S.qrTable < 1 || +S.qrTable > tableCount()))) return '';
  if (S.seated && !S.picking) {
    // Scanned another table's code while an order is still open.
    if (!myOpen() || !scanned || S.table === S.qrTable || S.warned) return '';
    return `<div class="modal"><div class="sheet seat"><h2>${t('You are at table {n}', { n: esc(S.table) })}</h2><p class="mute">${t('You have an open order there. To move to another table, ask a member of staff.')}</p><button class="btn primary wide" data-act="stay">${t('OK')}</button></div></div>`;
  }
  const last = readSeat(), pre = scanned ? S.qrTable : '';
  return `<div class="modal"><div class="sheet seat"><h2>${t('Which table are you at?')}</h2>
  ${last && pre && last.table !== pre ? `<p class="mute">${t('You were at table {n}. Choose where you are sitting now.', { n: esc(last.table) })}</p>` : ''}
  ${pre ? `<button class="btn primary wide big" data-act="seat" data-n="${esc(pre)}">${t('Table {n}, that is me', { n: esc(pre) })}</button><p class="mute sm center">${t('Or pick another table')}</p>` : `<p class="mute sm">${t('The number is written on your table.')}</p>`}
  <div class="seatgrid">${Array.from({ length: tableCount() }, (_, i) => `<button class="btn ${String(i + 1) === S.table && S.seated ? 'primary' : ''}" data-act="seat" data-n="${i + 1}">${i + 1}</button>`).join('')}</div></div></div>`;
}
const byId = id => S.menu.find(m => m.id === id);
const cats = p => [...new Set(S.menu.filter(m => m.place === p).map(m => m.cat))];
const cnt = () => Object.values(S.cart).reduce((a, b) => a + b, 0);
const extraLabel = m => (/coffee|drinks|Mocktails|Smoothies|Tea|Specialty/i.test(m.cat) ? 'extra shot' : /Cakes|Sweet|Ice|Pastries|Cookies/.test(m.cat) ? 'ice cream' : /Salads|Soups|Breakfast|Kids|Grill/.test(m.cat) ? 'extra side' : 'extra cheese');
const label = k => ({ 'extra shot': 'Extra shot', 'ice cream': 'Ice cream', 'extra side': 'Extra side', 'extra cheese': 'Extra cheese' }[k]);
const myPoints = () => Math.max(0, points(S.orders, S.settings));
const goal = () => S.settings.rewardAt || 100;
const lines = () => Object.entries(S.cart).flatMap(([k, q]) => { const [id, size, ex] = k.split('|'), m = byId(id); if (!m) return []; const price = m.price + (+size ? SIZE_EXTRA : 0) + (+ex ? ADDON_EXTRA : 0); const sfx = (+size ? ', ' + t('large') : '') + (+ex ? ', ' + t(extraLabel(m)) : ''); return [{ key: k, id, q, place: m.place, min: m.min, name: m.name + (+size ? ', large' : '') + (+ex ? ', ' + extraLabel(m) : ''), disp: nm(m) + sfx, price }]; });
const desserts = () => S.menu.filter(m => m.place === 2 && !m.sold);
const rewardItem = () => (S.me && myPoints() >= goal() ? desserts().find(m => m.id === S.reward) : null);
const rewardCard = () => (S.me && myPoints() >= goal() ? `<div class="card gift"><b>🍰 ${t('You have a free dessert')}</b><p class="mute sm">${t('Uses {n} points.', { n: goal() })}</p><select id="rw"><option value="">${t('Not now')}</option>${desserts().map(m => `<option value="${m.id}" ${S.reward === m.id ? 'selected' : ''}>${esc(nm(m))}</option>`).join('')}</select></div>` : '');
const subtotal = () => lines().reduce((a, l) => a + l.q * l.price, 0);
const promoObj = () => S.promos.find(p => p.on && p.code === S.promo && (!p.until || p.until >= Date.now()));
const disc = () => { const p = promoObj(); if (!p) return 0; const s = subtotal(); return Math.min(s, p.type === 'pct' ? num(s * p.value / 100) : p.value); };
const bill = () => fees(Math.max(0, num(subtotal() - disc())), S.settings);
const total = () => bill().total;
// Why this phone cannot act for a table at all (ordering or calling staff).
const tableProblem = () => S.sample || +S.qrTable < 1 || +S.qrTable > (S.settings.tables || 20) || (S.settings.tableLock && !S.tkey);
const asked = type => Date.now() - (S.asked[type + S.table] || 0) < 90000;
const service = () => tableProblem() ? '' : `<div class="callrow">${[['waiter', '🙋', 'Call waiter'], ['bill', '🧾', 'Ask for the bill']].map(([k, i, l]) => `<button class="btn ghost" data-act="ask" data-k="${k}" ${asked(k) ? 'disabled' : ''}>${i} ${asked(k) ? t('Staff notified ✓') : t(l)}</button>`).join('')}</div>`;
const closedMsg = () => {
  const v = S.settings;
  if (S.sample) return 'This is a sample menu. Ordering opens once the café adds its own menu.';
  if (+S.qrTable < 1 || +S.qrTable > (v.tables || 20)) return 'This table number does not exist. Please scan the code on your table.';
  if (v.tableLock && !S.tkey) return 'To order, scan the QR code on your table.';
  if (v.paused) return 'Ordering is paused. Please ask a member of staff.';
  if (v.hoursOn) { const n = new Date(), c = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'), a = v.openFrom, b = v.openTo, inn = a <= b ? (c >= a && c < b) : (c >= a || c < b); if (!inn) return 'We are closed right now. Opening hours {a} to {b}.'; }
  return '';
};
const closedText = () => { const m = closedMsg(); return m ? t(m, { a: S.settings.openFrom, b: S.settings.openTo }) : ''; };

/* ------------------------------ views ------------------------------ */
function header() {
  const back = S.hist.length && !['home', 'join'].includes(S.view) ? `<button class="btn ghost sm" data-act="back">${lang === 'ar' ? '→' : '←'} ${t('Back')}</button>` : '';
  return `${demo ? `<div class="demobar">${t('Demo: orders here are not real.')} <a href="?demo=0${cafe ? '&c=' + cafe : ''}">${t('Exit demo')}</a></div>` : ''}<header class="top"><div class="brand">${logoSvg(34, true)}<b>${esc(S.settings.cafeName || 'QR')}</b></div><div class="top-r">${back}<button class="pill seatpill" data-act="changeseat">${t('Table')} ${esc(S.table)}</button><button class="btn ghost sm" data-act="lang" aria-label="Language">${lang === 'ar' ? 'English' : 'العربية'}</button></div></header>`;
}
const ICON = {
  menu: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1.5-3 4-3 7 0 2 1 3 3 3v8"/>',
  home: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 13h18"/><path d="M12 8C9 8 8 4.5 10 4s2 4 2 4zm0 0c3 0 4-3.500 2-4s-2 4-2 4z"/>',
  orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'
};
function nav() {
  if (S.view === 'join') return '';
  const it = [['menu', 'Menu'], ['home', 'Offers'], ['orders', 'Orders'], ['profile', 'Profile']];
  return `<nav class="tabbar" aria-label="Main">${it.map(([v, l]) => `<button class="${S.view === v ? 'on' : ''}" data-act="go" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[v]}</svg><em>${t(l)}</em></button>`).join('')}</nav>`;
}
const tiles = act => `<div class="tiles">${PLACES.map(p => `<button class="tile ${act === 'place' && S.place === p.id && !S.q ? 'on' : ''}" data-act="${act}" data-p="${p.id}"><i>${p.icon}</i><b>${t(p.en)}</b></button>`).join('')}</div>`;
function cartBar() {
  if (!cnt() || ['join', 'cart', 'status'].includes(S.view)) return '';
  return `<div class="cartbar"><button class="btn primary wide" data-act="go" data-v="cart">${t('View cart')} · ${cnt()} · ${money(subtotal())}</button></div>`;
}
function rewards() {
  if (!S.me) return `<div class="card"><b>${t('Collect points')}</b><p class="mute">${t('Join the loyalty card to earn points toward a free dessert.')}</p><button class="btn primary" data-act="go" data-v="join">${t('Join now')}</button></div>`;
  const p = myPoints(), g = goal(), pc = Math.min(p, g);
  return `<div class="card loy"><div class="ring" style="--p:${pc / g * 100}"><b>${pc}</b><small>/${g}</small></div><div class="loyt"><b>${t('{n} of {g} points', { n: pc, g })}</b><span class="mute sm">⭐ ${p}</span><div class="bar"><i style="width:${pc / g * 100}%"></i></div><p class="mute sm">${p >= g ? t('Your free dessert is ready. Pick it in your cart.') : t('1 point for every EGP {n}. {g} points is a free dessert.', { n: S.settings.pointsPer || 30, g })}</p></div></div>${db.isSaved() || !live ? '' : `<button class="btn wide google" data-act="savepoints"><b>G</b> ${t('Save your points with Google')}</button>`}`;
}
const views = {
  join() {
    const d = S.joinDraft;
    return `<section class="hero"><h1>${t('Collect points, earn free dessert')}</h1><p>${t('Join with just your phone number.')}</p></section>
    <form id="joinform" class="stack" autocomplete="on"><label>${t('Phone number')}<input id="j_p" type="tel" autocomplete="tel" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(d.p || '')}"></label>
    <label>${t('Name (optional)')}<input id="j_n" autocomplete="name" value="${esc(d.n || '')}"></label>
    <label>${t('Birthday (optional)')}<input id="j_b" type="date" value="${esc(d.b || '')}"></label>
    <label class="check"><input type="checkbox" id="j_ok" ${d.ok === false ? '' : 'checked'}> ${t('Send me birthday offers')}</label>
    <button class="btn primary wide" type="submit">${t('Create my account')}</button>
    <button class="btn google wide" type="button" data-act="google"><b>G</b> ${t('Continue with Google')}</button>
    <button class="btn ghost wide" type="button" data-act="skip">${t('Back to the menu')}</button></form>`;
  },
  home() {
    const cm = closedText();
    const pr = S.promos.filter(p => p.on && (!p.until || p.until >= Date.now())).slice(0, 3);
    const slides = [`<div class="slide dark"><small>${t('Limited reward unlocked')}</small><b>🎁 ${t('A free chocolate chip cookie, while it lasts.')}</b><span>EGP ${S.settings.giftMin || 300}+</span></div>`, `<div class="slide"><small>${t('Collect points')}</small><b>⭐ ${t('1 point for every EGP {n}', { n: S.settings.pointsPer || 30 })}</b><span>${goal()} = 🍰</span></div>`, ...pr.map(p => `<div class="slide dark"><small>${t('Promo code')}</small><b>${esc(p.code)}</b><span>${p.type === 'pct' ? p.value + '%' : money(p.value)} ${t('off')}</span></div>`)];
    return `<section class="greet"><p class="eyebrow">${t('Your first visit treat')}</p><h1>${S.me ? (S.me.name ? t('Hello, {name} 👋', { name: esc(S.me.name.split(' ')[0]) }) : t('Welcome back 👋')) : t('Collect points, earn free dessert')}</h1></section><div class="slides">${slides.join('')}</div>
    ${cm ? `<div class="card warnbox">${esc(cm)}</div>` : ''}${rewards()}
    <h2>${t('What would you like?')}</h2>${tiles('sec')}`;
  },
  menu() {
    const cs = cats(S.place); if (!S.cat || (S.cat !== '★' && !cs.includes(S.cat))) S.cat = cs[0];
    const cm = closedText();
    return `${cm ? `<div class="card warnbox">${esc(cm)}</div>` : ''}${S.me ? '' : `<div class="joinbar"><div><b>${t('Collect points, earn free dessert')}</b></div><button class="btn primary sm" data-act="go" data-v="join">${t('Join now')}</button></div>`}${service()}${tiles('place')}
    <input id="q" class="search" type="search" placeholder="${t('Search the whole menu')}" value="${esc(S.q)}" autocomplete="off">
    <div class="chips stick">${S.me ? `<button class="chip ${S.cat === '★' ? 'on' : ''}" data-act="cat" data-c="★">♥ ${t('Favourites')}</button>` : ''}${cs.map(c => { const m = S.menu.find(x => x.cat === c); return `<button class="chip ${S.cat === c ? 'on' : ''}" data-act="cat" data-c="${esc(c)}">${esc(lang === 'ar' && m.catAr ? m.catAr : c)}</button>`; }).join('')}</div><div id="list">${list()}</div>`;
  },
  cart() {
    const L = lines(); if (!L.length) return `<div class="empty"><p>${t('Your cart is empty.')}</p><button class="btn primary" data-act="go" data-v="menu">${t('Browse the menu')}</button></div>`;
    const cm = closedText(), v = S.settings, d = disc(), pays = [['visa', v.payVisa !== false, 'Visa'], ['insta', v.payInsta !== false, 'InstaPay'], ['cash', v.payCash !== false, 'Cash at table']].filter(x => x[1]);
    if (!pays.find(p => p[0] === S.pay)) S.pay = pays[0] && pays[0][0];
    const gift = subtotal() >= (v.giftMin || 300);
    return `<h1>${t('Your order')}</h1>${cm ? `<div class="card warnbox">${esc(cm)}</div>` : ''}
    <div class="card">${L.map(l => `<div class="row2 line"><span>${l.q} × ${esc(l.disp)}</span><b>${money(l.q * l.price)}</b><span class="qty"><button class="btn ghost sm" data-act="dec" data-k="${esc(l.key)}" aria-label="${t('Remove one')}">−</button><button class="btn ghost sm" data-act="inc" data-k="${esc(l.key)}" aria-label="${t('Add one')}">+</button></span></div>`).join('')}</div>
    <div class="card row2"><span>${t('Your table')}: <b>${esc(S.table)}</b></span><button class="btn sm" data-act="changeseat">${t('Change')}</button></div>
    <div class="card"><div class="row2"><input id="pc" placeholder="${t('Promo code')}" value="${esc(S.promo)}"><button class="btn" data-act="promo">${t('Apply')}</button></div></div>
    ${rewardCard()}
    ${gift ? `<div class="card gift"><b>🎁 ${t('Limited reward unlocked')}</b><p class="mute">${t('A free chocolate chip cookie, while it lasts.')}</p><button class="btn ${S.gift ? 'primary' : ''}" data-act="gift">${S.gift ? t('Claimed ✓') : t('Claim')}</button></div>` : ''}
    <div class="card"><div class="row2"><span>${t('Subtotal')}</span><b>${money(subtotal())}</b></div>${d ? `<div class="row2"><span>${t('Discount')} (${esc(S.promo)})</span><b>−${money(d)}</b></div>` : ''}${bill().service ? `<div class="row2"><span>${t('Service')} ${S.settings.servicePct}%</span><b>${money(bill().service)}</b></div>` : ''}${bill().tax ? `<div class="row2"><span>${t('Tax')} ${S.settings.taxPct}%</span><b>${money(bill().tax)}</b></div>` : ''}<div class="row2 big"><span>${t('Total')}</span><b>${money(total())}</b></div><p class="mute sm">${t('Your time estimate appears once the kitchen accepts your order, usually within 2 minutes.')}</p></div>
    <div class="seg">${pays.map(p => `<button class="${S.pay === p[0] ? 'on' : ''}" data-act="pay" data-p="${p[0]}">${t(p[2])}</button>`).join('')}</div>
    ${S.pay === 'visa' ? `<div class="card mute sm">${t('Card payments are in test mode. No real money is taken.')}</div>` : ''}
    ${S.pay === 'insta' ? `<div class="card">${v.insta ? `<b>${t('Pay by InstaPay')}</b><p>${/^https?:/.test(v.insta) ? `<a href="${esc(v.insta)}" target="_blank" rel="noopener">${t('Open payment link')}</a>` : `<b class="sel">${esc(v.insta)}</b>`}</p><p class="mute sm">${t('Amount')}: ${money(total())}. ${t('Then tap the button below. Staff will confirm your transfer.')}</p>` : `<p class="mute">${t("The café's InstaPay details will appear here.")}</p>`}</div>` : ''}
    ${S.pay === 'cash' ? `<p class="mute sm">${t('Your bill arrives with your food.')}</p>` : ''}
    <button class="btn primary wide" data-act="order" ${S.busy ? 'disabled' : ''}>${S.pay === 'visa' ? t('Pay {n}', { n: money(total()) }) : S.pay === 'insta' ? t("I've sent it, place order") : t('Place order')} · ${t('Table')} ${esc(S.table)}</button><button class="btn ghost wide" data-act="go" data-v="menu">${t('Add more')}</button>`;
  },
  status() {
    const o = S.orders.find(x => x.id === S.last); if (!o) return `<div class="empty"><p>${t('No orders yet. Your orders will appear here.')}</p><button class="btn primary" data-act="go" data-v="menu">${t('Browse the menu')}</button></div>`;
    const i = STATUS.indexOf(o.status), left = o.ready - Date.now();
    const big = o.status === 'Cancelled' ? '✕' : o.status === 'Received' ? '⏳' : o.status === 'Served' ? t('Enjoy!') : mmss(left);
    return `<div class="card ticket"><h2>${t('Order')} #${o.no}</h2><div class="clock">${big}</div><p><b>${t(o.status)}</b> · ${t('Table')} ${esc(o.table)}</p>
    ${o.status === 'Received' ? `<p class="mute sm">${Date.now() - o.since > 120000 ? t('Taking a little longer than usual. A staff member will confirm very soon.') : t('Waiting for the kitchen to accept. Your time estimate appears as soon as they do, usually within 2 minutes.')}</p>` : ''}
    ${o.status === 'Cancelled' ? `<p class="mute sm">${t('Sorry, the staff could not accept this order. Please ask at the counter.')}${o.cancelReason ? ' ' + t('Reason: {r}', { r: t(o.cancelReason) }) : ''}</p>` : ''}
    <p class="mute sm">${o.paid ? t('Payment received') : o.pay === 'visa' ? t('Visa (test mode)') : o.pay === 'insta' ? t('InstaPay, staff will confirm') : t('Pay {n} cash when your food arrives', { n: money(o.total) })}</p></div>
    ${o.status !== 'Cancelled' ? `<div class="card steps">${STATUS.map((s, k) => `<div class="step ${k <= i ? 'done' : ''}"><i>${k < i ? '✓' : k + 1}</i>${t(s)}</div>`).join('')}</div>` : ''}
    ${service()}${o.status === 'Served' ? rating(o) : ''}<button class="btn wide" data-act="go" data-v="menu">${t('Order something else')}</button>`;
  },
  orders() {
    const l = S.orders.slice().sort((a, b) => b.createdAt - a.createdAt);
    return `<h1>${t('My orders')}</h1>${l.map(o => `<div class="card"><div class="row2"><b>${t('Order')} #${o.no}</b><span class="badge">${t(o.status)}</span></div><p class="mute sm">${esc((o.lines || []).map(x => x.q + ' × ' + x.name).join(', '))}</p><div class="row2"><b>${money(o.total)}</b><span><button class="btn sm" data-act="again" data-id="${o.id}">${t('Order again')}</button> <button class="btn sm" data-act="track" data-id="${o.id}">${t('Track')}</button></span></div></div>`).join('') || `<p class="mute">${t('No orders yet. Your orders will appear here.')}</p>`}`;
  },
  profile() {
    if (!S.me) return `<h1>${t('Profile')}</h1>${rewards()}<button class="btn wide" data-act="lang">${lang === 'ar' ? 'English' : 'العربية'}</button><p class="center mute sm"><a href="admin/${demoQuery}">${t('Staff sign in')}</a></p>`;
    return `<h1>${t('Profile')}</h1><div class="card"><h2>${t('Personal info')}</h2><div class="row2"><span>${t('Name')}</span><b>${esc(S.me.name)}</b></div><div class="row2"><span>${t('Phone or Gmail')}</span><b>${esc(S.me.contact)}</b></div><div class="row2"><span>${t('Birthday')}</span><b>${esc(S.me.birthday || '-')}</b></div></div>${rewards()}
    <div class="card"><label class="check"><input type="checkbox" id="notify" ${S.me.offers ? 'checked' : ''}> ${t('Birthday offers')}</label></div><button class="btn wide" data-act="lang">${lang === 'ar' ? 'English' : 'العربية'}</button><button class="btn ghost wide" data-act="logout">${t('Log out')}</button><p class="center mute sm"><a href="admin/${demoQuery}">${t('Staff sign in')}</a></p>`;
  }
};
function rating(o) {
  if (o.rating) return `<div class="card"><b>${t('Thank you for your feedback')}</b><p>${'★'.repeat(o.rating)}</p></div>`;
  return `<div class="card"><b>${t('How was your order?')}</b><div class="stars">${[1, 2, 3, 4, 5].map(n => `<button class="${S.rt >= n ? 'on' : ''}" data-act="rt" data-n="${n}" aria-label="${n}">★</button>`).join('')}</div><input id="rc" placeholder="${t('Tell us more (optional)')}" value="${esc(S.rcv)}"><button class="btn primary wide" data-act="rate">${t('Send feedback')}</button></div>`;
}
function list() {
  const q = S.q.trim().toLowerCase();
  let L = q ? S.menu.filter(m => (m.name + ' ' + (m.nameAr || '') + ' ' + m.cat + ' ' + (m.catAr || '')).toLowerCase().includes(q)) : S.cat === '★' ? S.menu.filter(m => (S.me?.favs || []).includes(m.id)) : S.menu.filter(m => m.place === S.place && m.cat === S.cat);
  if (!S.menu.length) return `<p class="mute center">${t('The menu is being set up. Please check back soon.')}</p>`;
  if (!L.length) return `<p class="mute center">${t('Nothing here yet.')}</p>`;
  const fav = S.me?.favs || [];
  return L.map(m => `<div class="item"><div class="ic2">${m.img ? `<img alt="" src="${m.img}">` : (m.icon || '🍽️')}</div><div class="im"><b>${esc(nm(m))}</b><div class="meta"><span class="pr">${money(m.price)}</span><span class="tm">◷ ${t('about {n} min', { n: m.min })}</span></div><div class="ds">${esc(dsc(m))}</div></div><div class="ia"><button class="mini" data-act="fav" data-id="${m.id}" aria-label="${t('Favourite')}">${fav.includes(m.id) ? '♥' : '♡'}</button><button class="mini" data-act="eye" data-id="${m.id}" aria-label="3D">👁</button>${m.sold ? `<span class="soldtag">${t('Sold out')}</span>` : `<button class="plus" data-act="open" data-id="${m.id}" aria-label="${t('Add')}">+</button>`}</div></div>`).join('');
}
function optSheet() {
  const m = S.open && byId(S.open); if (!m) return '';
  return `<div class="modal" data-act="closeopt"><div class="sheet"><div class="row2"><b class="st">${esc(nm(m))}</b><b class="pr">${money(m.price)}</b></div><p class="mute sm">${esc(dsc(m))}</p>
  ${m.place === 2 ? '' : `<div class="grp"><div class="row2"><b>${t('Size')}</b><span class="req">${t('Required')}</span></div><label class="opt on"><input type="radio" name="size" value="0" checked><span>${t('Regular')}</span></label><label class="opt"><input type="radio" name="size" value="1"><span>${t('Large')}</span><em>+25 EGP</em></label></div>`}
  <div class="grp"><b>${t('Extras')}</b><label class="opt"><input type="checkbox" id="ex"><span>${t(label(extraLabel(m)))}</span><em>+20 EGP</em></label></div>
  <div class="row2 foot"><button class="btn ghost" data-act="closeopt" aria-label="${t('Back')}">${lang === 'ar' ? '→' : '←'}</button><button class="btn gold grow" id="addbtn" data-act="addopt" data-id="${m.id}">${t('Add to cart')} · ${money(m.price)}</button></div></div></div>`;
}
function modal() {
  if (!S.eye) return '';
  const m = byId(S.eye); if (!m) return '';
  return `<div class="modal" data-act="closeeye"><div class="sheet"><h2>${esc(nm(m))}</h2>${m.img ? `<img class="bigphoto" alt="" src="${m.img}">` : `<canvas id="c3d"></canvas><p class="mute sm">${t('Drag to rotate. This is a stylized preview of the dish.')}</p>`}<button class="btn primary wide" data-act="closeeye">${t('Close')}</button></div></div>`;
}

/* ----------------------------- rendering ----------------------------- */
let raf = 0, rd = null;
let lastKey = '';
function render() {
  if (!S.ready) return;
  applyDir(); syncSeat();
  const key = S.view + (S.eye ? 'e' : '') + (S.open ? 'o' : ''); app().classList.toggle('still', key === lastKey); lastKey = key;
  app().innerHTML = header() + `<main class="page">${views[S.view]()}</main>` + cartBar() + nav() + modal() + optSheet() + seatSheet();
  if (S.eye) draw3d(); else { cancelAnimationFrame(raf); }
}
function go(v) { if (v !== S.view) { S.hist.push(S.view); if (S.hist.length > 20) S.hist.shift(); } S.view = v; render(); window.scrollTo(0, 0); }
const redrawList = () => { const l = $('#list'); if (l) l.innerHTML = list(); };

/* ------------------------------- events ------------------------------- */
const A = {
  back() { S.view = S.hist.pop() || 'home'; render(); },
  go(e, el) { go(el.dataset.v); },
  lang() { setLang(lang === 'ar' ? 'en' : 'ar'); render(); },
  skip() { S.hist = []; S.view = 'menu'; render(); window.scrollTo(0, 0); },
  async google() { try { const g = await db.googleGuest(); S.joinDraft = { ...S.joinDraft, n: g.name, p: g.email }; toast('Signed in with Google. Add your birthday to finish.'); render(); } catch (e) { toast(live ? 'Google sign-in did not work' : 'Google sign-in is available in the live version'); } },
  sec(e, el) { S.place = +el.dataset.p; S.cat = el.dataset.c || null; S.q = ''; S.open = null; go('menu'); },
  place(e, el) { S.place = +el.dataset.p; S.cat = null; S.q = ''; S.open = null; render(); },
  cat(e, el) { S.cat = el.dataset.c; S.q = ''; S.open = null; render(); },
  open(e, el) { if (closedMsg()) return toast(closedText()); S.open = el.dataset.id; render(); },
  closeopt(e, el) { if (el.classList.contains('modal') && e.target !== el) return; S.open = null; render(); },
  addopt(e, el) { if (closedMsg()) return toast(closedText()); if (cnt() >= S.settings.maxOrder) return toast('Order limit reached'); const sz = document.querySelector('input[name=size]:checked'); const k = el.dataset.id + '|' + (sz ? sz.value : 0) + '|' + ($('#ex').checked ? 1 : 0); S.cart[k] = (S.cart[k] || 0) + 1; S.open = null; toast('Added to cart'); render(); },
  inc(e, el) { if (cnt() >= S.settings.maxOrder) return toast('Order limit reached'); S.cart[el.dataset.k]++; render(); },
  dec(e, el) { if (!--S.cart[el.dataset.k]) delete S.cart[el.dataset.k]; render(); },
  pay(e, el) { S.pay = el.dataset.p; render(); },
  gift() { S.gift = !S.gift; render(); },
  promo() { const c = $('#pc').value.trim().toUpperCase(); if (!S.promos.find(p => p.on && p.code === c && (!p.until || p.until >= Date.now()))) { S.promo = ''; render(); return toast('Invalid or paused promo code'); } S.promo = c; toast('Promo code applied'); render(); },
  fav(e, el) { if (!S.me) return toast('Join the loyalty card to save favourites'); const f = S.me.favs = S.me.favs || [], i = f.indexOf(el.dataset.id); i < 0 ? f.push(el.dataset.id) : f.splice(i, 1); db.saveMe(S.me); redrawList(); },
  eye(e, el) { S.eye = el.dataset.id; render(); },
  closeeye() { S.eye = null; render(); },
  again(e, el) { const o = S.orders.find(x => x.id === el.dataset.id); S.cart = {}; (o.lines || []).forEach(l => { if (l.key && byId(l.key.split('|')[0]) && !byId(l.key.split('|')[0]).sold) S.cart[l.key] = l.q; }); go('cart'); },
  track(e, el) { S.last = el.dataset.id; S.late = false; go('status'); },
  rt(e, el) { S.rt = +el.dataset.n; render(); },
  async rate() { if (!S.rt) return toast('Choose a star rating'); await db.rateOrder(S.last, S.rt, S.rcv.trim()); S.rt = 0; S.rcv = ''; },
  async logout() { await db.guestSignOut(); S.me = null; S.orders = live ? [] : S.orders; if (live) location.reload(); else render(); },
  seat(e, el) { S.changed = true; takeSeat(el.dataset.n); S.warned = true; render(); },
  stay() { S.warned = true; render(); },
  changeseat() { if (myOpen()) return toast('You have an open order there. To move to another table, ask a member of staff.'); S.picking = true; render(); },
  async savepoints() {
    try { await db.googleGuest(); } catch (err) { console.warn(err); return toast('Google sign-in did not work'); }
    if (S.me) { try { await db.saveMe(S.me); } catch (err) { console.warn(err); } }
    toast('Your points are saved'); setTimeout(() => location.reload(), 900);
  },
  async ask(e, el) {
    const type = el.dataset.k; if (tableProblem() || asked(type)) return;
    syncSeat(); if (!S.seated) { S.picking = true; return render(); }
    const table = String(S.table);
    try { await db.addRequest({ id: table + '-' + type, type, table, qrTable: String(S.qrTable), key: S.tkey, uid: S.uid, at: Date.now() }); }
    catch (err) { console.warn(err); return toast('Could not send. Please ask a member of staff.'); }
    S.asked[type + table] = Date.now(); toast('Staff notified ✓'); render();
  },
  async order() {
    const m = closedMsg(); if (m) return toast(closedText());
    syncSeat(); if (!S.seated) { S.picking = true; return render(); }
    const L = lines(); if (!L.length || S.busy) return;
    S.busy = true; render();
    const o = { id: String(Date.now()), uid: S.uid, name: S.me?.name || '', contact: S.me?.contact || '', table: String(S.table), qrTable: String(S.qrTable), key: S.tkey, pay: S.pay, lines: L.map(l => ({ key: l.key, id: l.id, name: l.name, nameAr: byId(l.id)?.nameAr || '', q: l.q, place: l.place, min: l.min, price: l.price })), subtotal: subtotal(), disc: disc(), promo: promoObj() ? S.promo : '', service: bill().service, tax: bill().tax, total: total(), status: 'Received', createdAt: Date.now(), since: Date.now(), ready: 0, eta: 0 };
    if (S.gift && subtotal() >= (S.settings.giftMin || 300)) o.lines.push({ key: 'gift', id: 'gift', name: 'Free cookie (reward)', nameAr: 'كوكيز مجاني (مكافأة)', q: 1, place: 2, min: 1, price: 0 });
    const rw = rewardItem();
    if (rw) o.lines.push({ key: 'reward|' + rw.id, id: 'reward', name: 'Free dessert: ' + rw.name, nameAr: 'حلو مجاني: ' + (rw.nameAr || rw.name), q: 1, place: 2, min: rw.min, price: 0 });
    try { const saved = await db.placeOrder(o); S.last = saved.id; S.late = false; S.cart = {}; S.promo = ''; S.gift = false; S.reward = ''; S.busy = false; S.hist = []; S.view = 'status'; if (!S.orders.find(x => x.id === saved.id)) S.orders.push(saved); render(); }
    catch (err) { console.error(err); S.busy = false; render(); toast(S.settings.tableLock ? 'Could not send the order. Scan the QR code on your table again.' : 'Could not send the order. Check your connection and try again.'); }
  }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || !app().contains(el)) return;
  if (el.classList.contains('modal') && e.target !== el) return;
  const f = A[el.dataset.act]; if (f) f(e, el);
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'joinform') return; e.preventDefault();
  const n = $('#j_n').value.trim(), p = $('#j_p').value.trim(), b = $('#j_b').value, ok = $('#j_ok').checked;
  S.joinDraft = { n, p, b, ok };
  if (!p) return toast('Enter your phone number');
  if (!(/^\S+@\S+\.\S+$/.test(p) || p.replace(/\D/g, '').length >= 8)) return toast('Enter a valid phone number or email');
  S.me = { name: n, contact: p, birthday: b, offers: ok, favs: S.me?.favs || [] };
  await db.saveMe(S.me); S.hist = []; S.view = 'menu'; render();
});
document.addEventListener('input', debounce(e => { if (e.target.id === 'q') { S.q = e.target.value; redrawList(); } if (e.target.id === 'rc') S.rcv = e.target.value; }, 90));
document.addEventListener('change', e => {
  if (e.target.name === 'size' || e.target.id === 'ex') { const m = byId(S.open), sz = document.querySelector('input[name=size]:checked'); $$('.opt').forEach(o => o.classList.toggle('on', o.querySelector('input').checked)); if (m) $('#addbtn').textContent = t('Add to cart') + ' · ' + money(m.price + (sz && +sz.value ? 25 : 0) + ($('#ex').checked ? 20 : 0)); }
  if (e.target.id === 'rw') { S.reward = e.target.value; render(); }
  if (e.target.id === 'notify') { S.me.offers = e.target.checked; db.saveMe(S.me); }
});

/* --------------------------------- 3D --------------------------------- */
async function draw3d() {
  cancelAnimationFrame(raf);
  try { await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'); } catch (e) { return; }
  const cv = $('#c3d'), m = byId(S.eye); if (!cv || !m || !window.THREE) return;
  const T = THREE, c = m.cat, n = m.name, W = cv.clientWidth || 300, H = 240;
  rd && rd.dispose(); rd = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); rd.setPixelRatio(Math.min(devicePixelRatio, 2)); rd.setSize(W, H, false);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(38, W / H, .1, 50); cam.position.set(0, 4, 7.5); cam.lookAt(0, .7, 0);
  sc.add(new T.AmbientLight(0xffffff, .75)); const dl = new T.DirectionalLight(0xffffff, .9); dl.position.set(3, 6, 4); sc.add(dl);
  const f = new T.Group(); sc.add(f);
  const add = (g, k, x, y, z, o = {}) => { const e = new T.Mesh(g, new T.MeshStandardMaterial({ color: k, roughness: .55, ...o })); e.position.set(x, y, z); f.add(e); return e; }, cyl = (a, b, h) => new T.CylinderGeometry(a, b, h, 40), ball = r => new T.SphereGeometry(r, 20, 16);
  const tb = new T.Mesh(cyl(3, 3, .1), new T.MeshStandardMaterial({ color: 0xc99a63 })); tb.position.y = -.05; sc.add(tb);
  const col = new T.Color().setHSL([...n].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 360 / 360, .6, .5);
  if (/coffee|Hot drinks|Specialty|Tea/i.test(c) && !/Iced/.test(c)) { add(cyl(1.6, 1.6, .08), 0xffffff, 0, .04, 0); add(cyl(1, .7, 1.3), 0xffffff, 0, .75, 0); add(cyl(.92, .92, .05), 0x5b3a24, 0, 1.38, 0); add(new T.TorusGeometry(.42, .1, 12, 24), 0xffffff, 1.05, .8, 0); }
  else if (/Cold|Iced|Mocktails|Smoothies/.test(c)) { add(cyl(.85, .65, 2.2), 0xffffff, 0, 1.1, 0, { transparent: true, opacity: .3 }); add(cyl(.78, .6, 1.6), col, 0, .9, 0); [[-.3, 1.75, .1], [.3, 1.7, -.2], [0, 1.8, .3]].forEach(p => add(new T.BoxGeometry(.4, .4, .4), 0xffffff, ...p, { transparent: true, opacity: .6 })); add(cyl(.06, .06, 2.8), 0xe8453c, .3, 1.7, 0).rotation.z = -.15; }
  else if (/Pizza/.test(c)) { add(cyl(1.9, 1.9, .16), 0xe0a458, 0, .08, 0); add(cyl(1.7, 1.7, .06), 0xf3c34f, 0, .19, 0); for (let i = 0; i < 7; i++) { const a = i * .9, r = i ? 1 : 0; add(cyl(.22, .22, .05), 0xb3342a, Math.cos(a) * r, .25, Math.sin(a) * r); } }
  else if (/Burgers|Sandwiches|Wraps|Kids/.test(c)) { add(cyl(1.1, 1.1, .3), 0xd9913b, 0, .15, 0); add(cyl(1.15, 1.15, .32), 0x5a2e1a, 0, .46, 0); add(cyl(1.2, 1.2, .05), 0xf2c230, 0, .68, 0); add(cyl(1.3, 1.3, .1), 0x5fa84d, 0, .78, 0); add(cyl(1.1, 1.1, .12), 0xd23b2e, 0, .89, 0); add(new T.SphereGeometry(1.15, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), 0xd9913b, 0, .95, 0); }
  else if (/Cakes|Pastries|Ice|Sweet|Cookies/.test(c)) { add(cyl(1.8, 1.8, .08), 0xffffff, 0, .04, 0); [0xf3e3c6, 0x6b3b24, 0xf3e3c6].forEach((k, i) => add(cyl(1.2, 1.2, .4), k, 0, .28 + i * .4, 0)); add(ball(.2), 0xc4182b, 0, 1.65, 0); }
  else { add(cyl(1.8, 1.4, .15), 0xffffff, 0, .08, 0); add(cyl(1.35, 1.2, .2), 0xe9b872, 0, .22, 0); for (let i = 0; i < 8; i++) { const a = i * .8; add(ball(.25), col, Math.cos(a) * .7, .45, Math.sin(a) * .7); } add(ball(.4), col, 0, .55, 0); }
  let drag = 0, px = 0; cv.onpointerdown = e => { drag = 1; px = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (drag) { f.rotation.y += (e.clientX - px) * .012; px = e.clientX; } }; cv.onpointerup = () => { drag = 0; };
  const loop = () => { if (!drag) f.rotation.y += .008; rd.render(sc, cam); raf = requestAnimationFrame(loop); }; loop();
}

/* -------------------------------- boot -------------------------------- */
let prevStatus = {};
async function boot() {
  applyDir();
  const { uid } = await init(); S.uid = uid;
  db.watch('menu', l => { S.sample = live && !l.length; S.menu = l.length ? l : seedMenu(); if (S.ready && ['menu', 'home', 'cart'].includes(S.view) && !document.activeElement?.matches?.('input,select')) render(); });
  db.watch('settings', s => { S.settings = s; if (S.ready && !document.activeElement?.matches?.('input,select')) render(); });
  db.watch('promos', l => { S.promos = l; });
  db.watch('me', m => { S.me = m; });
  db.watch('orders', l => {
    S.orders = l;
    l.forEach(o => { const p = prevStatus[o.id]; if (p && p !== o.status && o.id === S.last) { beep(); toast(o.status === 'Preparing' ? 'Your order is being prepared' : o.status === 'On its way' ? 'Your order is on its way' : o.status === 'Served' ? 'Enjoy your order!' : o.status === 'Cancelled' ? 'Sorry, the staff could not accept this order. Please ask at the counter.' : '…'); } prevStatus[o.id] = o.status; });
    if (S.ready && ['status', 'orders', 'profile', 'home', 'menu', 'cart'].includes(S.view) && !document.activeElement?.matches?.('input')) render();
  });
  await new Promise(r => setTimeout(r, 30));
  S.view = 'menu'; S.ready = true; render();
  setInterval(() => {
    if (S.view !== 'status' || document.activeElement?.matches?.('input')) return;
    const o = S.orders.find(x => x.id === S.last), c = $('.clock'); if (!o || !c) return;
    if (o.status === 'Preparing' || o.status === 'On its way') c.textContent = mmss(o.ready - Date.now());
    else if (o.status === 'Received' && Date.now() - o.since > 120000 && !S.late) { S.late = true; render(); }
  }, 1000);
}
window.addEventListener('storage', e => { if (e.key === SEAT) { S.changed = true; render(); } });
window.addEventListener('hashchange', () => { const h = (location.hash.match(/table-(\d+)/) || [])[1]; if (h) { S.table = S.qrTable = h; S.tkey = keyOf(); render(); } });
boot().catch(err => { console.error(err); const a = app(); if (a) a.innerHTML = `<div class="empty"><p>${t('Something went wrong. Please refresh the page.')}</p></div>`; });
export { S, A, render };
