// Data layer. One API, two engines: Firebase (when config.js has keys) or an offline demo store in the browser.
import { CONFIG } from './config.js';
import { seedMenu, DEFAULT_SETTINGS } from './seed.js';

// Demo or real database, remembered per browser tab. ?demo=1 and ?demo=0 switch it.
const forceDemo = (() => {
  const q = new URLSearchParams(location.search).get('demo');
  try {
    localStorage.removeItem('qr-force-demo');
    if (q === '1' || q === '0') sessionStorage.setItem('qr-demo-tab', q);
    return (q || sessionStorage.getItem('qr-demo-tab') || (CONFIG.demoByDefault ? '1' : '0')) === '1';
  } catch (e) { return q ? q === '1' : !!CONFIG.demoByDefault; }
})();
// ?c=name selects one cafe when several share this website. Without it, the first cafe is used.
export const cafe = (() => { const c = (new URLSearchParams(location.search).get('c') || '').toLowerCase(); return /^[a-z0-9-]{2,30}$/.test(c) ? c : ''; })();
export const demo = forceDemo;
const qs = [forceDemo ? (CONFIG.demoByDefault ? '' : 'demo=1') : (CONFIG.demoByDefault ? 'demo=0' : ''), cafe ? 'c=' + cafe : ''].filter(Boolean).join('&');
export const demoQuery = qs ? '?' + qs : '';
export const live = !forceDemo && !!(CONFIG.firebase && CONFIG.firebase.apiKey && CONFIG.firebase.projectId);
export const db = {};
const withDefaults = s => ({ ...DEFAULT_SETTINGS, ...(s || {}) });

/* ---------------------------- demo engine ---------------------------- */
function makeDemo() {
  const KEY = 'qr3-demo' + (cafe ? '-' + cafe : '');
  let st;
  const subs = [];
  const uid = (() => { let u = localStorage.getItem('qr3-uid'); if (!u) { u = 'g' + Math.random().toString(36).slice(2, 10); localStorage.setItem('qr3-uid', u); } return u; })();
  const fresh = () => ({ menu: seedMenu(), settings: { ...DEFAULT_SETTINGS }, promos: [], orders: [], members: [], admins: [], counter: 100, requests: [], cafes: [], keys: {}, private: {} });
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  st = read() || fresh();
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { console.warn('demo storage full', e); } bc && bc.postMessage(st); };
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(KEY) : null;
  const data = { menu: () => st.menu, settings: () => withDefaults(st.settings), promos: () => st.promos, admins: () => st.admins, keys: () => st.keys || {}, requests: () => st.requests || [], cafes: () => st.cafes || [], private: () => st.private || {}, members: () => st.members, me: () => st.members.find(m => m.uid === uid) || null };
  const mine = () => st.orders.filter(o => o.uid === uid);
  const run = s => s.cb(s.kind === 'orders' ? (s.all ? st.orders : mine()) : data[s.kind]());
  const emit = () => subs.forEach(run);
  // The message carries the data itself: reading storage here could still return the old copy.
  if (bc) bc.onmessage = e => { st = e.data; emit(); };
  if (typeof window !== 'undefined') window.addEventListener('storage', e => { if (e.key === KEY) { st = read() || st; emit(); } });
  write();
  const staffEmail = () => localStorage.getItem('qr3-staff');
  const commit = () => { write(); emit(); };
  return {
    mode: 'demo',
    async init() { return { uid }; },
    watch(kind, cb, opts = {}) { const s = { kind, cb, all: !!opts.all }; subs.push(s); setTimeout(() => run(s), 0); return () => subs.splice(subs.indexOf(s), 1); },
    async saveItem(it) { const i = st.menu.findIndex(m => m.id === it.id); if (i < 0) st.menu.push(it); else st.menu[i] = it; commit(); },
    async deleteItem(id) { st.menu = st.menu.filter(m => m.id !== id); commit(); },
    async seed() { st.menu = seedMenu(); commit(); },
    async saveSettings(p) { st.settings = { ...st.settings, ...p }; commit(); },
    async savePrivate(p) { st.private = { ...st.private, ...p }; delete st.settings.ownerWa; delete st.settings.ownerMail; commit(); },
    async saveKeys(k) { st.keys = { ...(st.keys || {}), ...k }; commit(); },
    async savePromo(p) { st.promos = st.promos.filter(x => x.code !== p.code).concat(p); commit(); },
    async deletePromo(c) { st.promos = st.promos.filter(x => x.code !== c); commit(); },
    async placeOrder(o) { if (st.settings.tableLock && (st.keys || {})[o.qrTable] !== o.key) throw new Error('table'); st.counter += 1; const x = { ...o, no: st.counter }; st.orders.push(x); commit(); return x; },
    async addRequest(r) { if (st.settings.tableLock && (st.keys || {})[r.qrTable] !== r.key) throw new Error('table'); st.requests = (st.requests || []).filter(x => x.id !== r.id).concat(r); commit(); },
    async clearRequest(id) { st.requests = (st.requests || []).filter(x => x.id !== id); commit(); },
    isSaved() { return false; },
    async ordersOf(u) { return st.orders.filter(o => o.uid === u); },
    async addCafe(id, name, email) {
      const k = 'qr3-demo-' + id; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ ...fresh(), settings: { ...DEFAULT_SETTINGS, cafeName: name }, admins: [{ email, role: 'owner', name: '' }] }));
      st.cafes = (st.cafes || []).filter(x => x.id !== id).concat({ id, name, email }); commit();
    },
    async updateOrder(id, patch) { const o = st.orders.find(x => x.id === id); if (o) Object.assign(o, patch); commit(); },
    async rateOrder(id, rating, comment) { const o = st.orders.find(x => x.id === id && x.uid === uid); if (o) { o.rating = rating; o.comment = comment || ''; } commit(); },
    async saveMe(m) { const i = st.members.findIndex(x => x.uid === uid); const v = { ...m, uid }; if (i < 0) st.members.push(v); else st.members[i] = v; commit(); },
    async googleGuest() { throw new Error('demo'); },
    async guestSignOut() { st.members = st.members.filter(m => m.uid !== uid); commit(); },
    async staffInfo() { const email = staffEmail(); if (!email) return { user: null }; const a = st.admins.find(x => x.email === email); return a ? { user: { email, name: a.name }, role: a.role } : { user: { email }, role: null, canClaim: st.admins.length === 0 }; },
    async resendVerify() {}, async resetPassword() {},
    async signInStaff(email) { email = String(email || '').trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('email'); localStorage.setItem('qr3-staff', email); return this.staffInfo(); },
    async signOutStaff() { localStorage.removeItem('qr3-staff'); },
    async claimOwner() { const email = staffEmail(); if (st.admins.length) throw new Error('taken'); st.admins.push({ email, role: 'owner', name: '' }); commit(); },
    async addAdmin(email, role, name) { email = email.trim().toLowerCase(); st.admins = st.admins.filter(a => a.email !== email).concat({ email, role, name: name || '' }); commit(); },
    async removeAdmin(email) { st.admins = st.admins.filter(a => a.email !== email); commit(); }
  };
}

/* --------------------------- firebase engine --------------------------- */
async function makeLive() {
  const base = 'https://www.gstatic.com/firebasejs/10.14.1/';
  const [A, Au, F] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  const app = A.initializeApp(CONFIG.firebase), auth = Au.getAuth(app), fs = F.getFirestore(app);
  const { doc, collection, onSnapshot, setDoc, getDoc, deleteDoc, updateDoc, writeBatch, runTransaction, query, where, orderBy, getDocs } = F;
  const base_ = cafe ? ['cafes', cafe] : [];
  const dref = (...p) => doc(fs, ...base_, ...p), cref = p => collection(fs, ...base_, p);
  const clean = o => JSON.parse(JSON.stringify(o));
  const ready = new Promise(res => { const un = Au.onAuthStateChanged(auth, async u => { if (!u) { try { await Au.signInAnonymously(auth); } catch (e) { console.error(e); res(null); } return; } un(); res(u); }); });
  const colWatch = (path, cb, q) => onSnapshot(q || cref(path), s => cb(s.docs.map(d => d.data())), e => console.warn(path, e.code));
  const emailOf = () => { const u = auth.currentUser; return u && !u.isAnonymous && u.email ? u.email.toLowerCase() : null; };
  return {
    mode: 'live',
    async init() { const u = await ready; return { uid: u && u.uid }; },
    watch(kind, cb, opts = {}) {
      const uid = auth.currentUser && auth.currentUser.uid;
      if (kind === 'menu') return colWatch('menu', l => cb(l.sort((a, b) => (a.order || 0) - (b.order || 0))));
      if (kind === 'promos') return colWatch('promos', cb);
      if (kind === 'members') return colWatch('members', cb);
      if (kind === 'admins') return colWatch('admins', cb);
      if (kind === 'cafes') return onSnapshot(collection(fs, 'cafes'), s => cb(s.docs.map(d => d.data())), e => console.warn('cafes', e.code));
      if (kind === 'requests') return colWatch('requests', cb);
      if (kind === 'keys') return colWatch('tableKeys', l => cb(Object.fromEntries(l.map(x => [x.n, x.k]))));
      if (kind === 'private') return onSnapshot(dref('private', 'owner'), s => cb(s.exists() ? s.data() : {}), e => console.warn(e.code));
      if (kind === 'settings') return onSnapshot(dref('config', 'settings'), s => cb(withDefaults(s.exists() ? s.data() : {})), e => console.warn(e.code));
      if (kind === 'me') return onSnapshot(dref('members', uid), s => cb(s.exists() ? s.data() : null), e => console.warn(e.code));
      if (kind === 'orders') return opts.all
        ? colWatch('orders', cb, query(cref('orders'), where('createdAt', '>=', Date.now() - 32 * 864e5), orderBy('createdAt', 'desc')))
        : colWatch('orders', cb, query(cref('orders'), where('uid', '==', uid)));
    },
    async saveItem(it) { await setDoc(dref('menu', it.id), clean(it)); },
    async deleteItem(id) { await deleteDoc(dref('menu', id)); },
    async seed() { const items = seedMenu(); for (let i = 0; i < items.length; i += 400) { const b = writeBatch(fs); items.slice(i, i + 400).forEach(it => b.set(dref('menu', it.id), it)); await b.commit(); } },
    async saveSettings(p) { await setDoc(dref('config', 'settings'), clean(p), { merge: true }); },
    async savePromo(p) { await setDoc(dref('promos', p.code), clean(p)); },
    async savePrivate(p) { await setDoc(dref('private', 'owner'), clean(p), { merge: true }); await setDoc(dref('config', 'settings'), { ownerWa: F.deleteField(), ownerMail: F.deleteField() }, { merge: true }); },
    async saveKeys(k) { const b = writeBatch(fs); Object.entries(k).forEach(([n, v]) => b.set(dref('tableKeys', n), { n, k: v })); await b.commit(); },
    async deletePromo(c) { await deleteDoc(dref('promos', c)); },
    async placeOrder(o) {
      const ref = dref('counters', 'orders'); let no;
      await runTransaction(fs, async tx => { const s = await tx.get(ref), n = s.exists() ? s.data().n + 1 : 1; tx.set(ref, { n }); no = 100 + n; tx.set(dref('orders', o.id), clean({ ...o, no })); });
      return { ...o, no };
    },
    async addRequest(r) { await setDoc(dref('requests', r.id), clean(r)); },
    async clearRequest(id) { await deleteDoc(dref('requests', id)); },
    isSaved() { const u = auth.currentUser; return !!u && !u.isAnonymous; },
    async ordersOf(u) { const s = await getDocs(query(cref('orders'), where('uid', '==', u))); return s.docs.map(d => d.data()); },
    async addCafe(id, name, email) {
      const at = Date.now(), b = writeBatch(fs);
      b.set(doc(fs, 'cafes', id), { id, name, email, createdAt: at });
      b.set(doc(fs, 'cafes', id, 'admins', email), { email, role: 'owner', name: '', addedAt: at });
      b.set(doc(fs, 'cafes', id, 'config', 'settings'), { cafeName: name }, { merge: true });
      await b.commit();
    },
    async updateOrder(id, patch) { await updateDoc(dref('orders', id), clean(patch)); },
    async rateOrder(id, rating, comment) { await updateDoc(dref('orders', id), { rating, comment: comment || '' }); },
    async saveMe(m) { await setDoc(dref('members', auth.currentUser.uid), clean({ ...m, uid: auth.currentUser.uid })); },
    async googleGuest() {
      const p = new Au.GoogleAuthProvider(), u = auth.currentUser; let r;
      try { r = u && u.isAnonymous ? await Au.linkWithPopup(u, p) : await Au.signInWithPopup(auth, p); }
      catch (e) { if (e.code === 'auth/credential-already-in-use') r = await Au.signInWithPopup(auth, p); else throw e; }
      return { name: r.user.displayName || '', email: r.user.email || '' };
    },
    async guestSignOut() { await Au.signOut(auth); },
    async staffInfo() {
      let email = emailOf(); if (!email) return { user: null };
      const u = auth.currentUser, user = { email, name: u.displayName || '' };
      if (!u.emailVerified) { try { await u.reload(); await u.getIdToken(true); } catch (e) { /* offline */ } if (!auth.currentUser.emailVerified) return { user, role: null, unverified: true }; }
      const s = await getDoc(dref('admins', email));
      if (s.exists()) return { user, role: s.data().role };
      const setup = await getDoc(dref('setup', 'state'));
      return { user, role: null, canClaim: !cafe && !setup.exists() };
    },
    async signInStaff(email, pw, create) {
      if (email && pw) {
        email = String(email).trim();
        if (create) { const c = await Au.createUserWithEmailAndPassword(auth, email, pw); try { await Au.sendEmailVerification(c.user); } catch (e) { /* resend later */ } }
        else await Au.signInWithEmailAndPassword(auth, email, pw);
      } else await Au.signInWithPopup(auth, new Au.GoogleAuthProvider());
      return this.staffInfo();
    },
    async resendVerify() { await Au.sendEmailVerification(auth.currentUser); },
    async resetPassword(email) { await Au.sendPasswordResetEmail(auth, String(email).trim()); },
    async signOutStaff() { await Au.signOut(auth); },
    async claimOwner() { const email = emailOf(), b = writeBatch(fs); b.set(dref('admins', email), { email, role: 'owner', name: auth.currentUser.displayName || '', addedAt: Date.now() }); b.set(dref('setup', 'state'), { owner: email, at: Date.now() }); await b.commit(); },
    async addAdmin(email, role, name) { email = email.trim().toLowerCase(); await setDoc(dref('admins', email), { email, role, name: name || '', addedAt: Date.now() }); },
    async removeAdmin(email) { await deleteDoc(dref('admins', email)); }
  };
}

let started;
export function init() {
  if (!started) started = (async () => { const impl = live ? await makeLive() : makeDemo(); Object.assign(db, impl); return db.init(); })();
  return started;
}
