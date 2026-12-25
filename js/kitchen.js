// Ready-time logic shared by the owner dashboard. Orders carry lines [{place,min,q}].
export const stTimes = o => [0, 1, 2].map(p => {
  const L = (o.lines || []).filter(l => l.place === p); if (!L.length) return 0;
  const mx = Math.max(...L.map(l => l.min)), sum = L.reduce((a, l) => a + l.min * l.q, 0);
  return mx + .4 * (sum - mx);
});
export const cooking = orders => orders.filter(o => o.status === 'Preparing');
const frac = x => (x.eta ? Math.max(0, Math.min(1, (x.ready - Date.now()) / (x.eta * 60000))) : 1);
export function eta(o, orders, st) {
  const t = stTimes(o), a = cooking(orders);
  return Math.max(2, Math.ceil(Math.max(...[0, 1, 2].map(p => (t[p] ? a.reduce((n, x) => n + stTimes(x)[p] * frac(x), 0) / st.staff[p] + t[p] : 0))) + 1));
}
export function busy(o, orders, st) {
  const t = stTimes(o), a = cooking(orders);
  return [0, 1, 2].some(p => t[p] && a.filter(x => stTimes(x)[p] > 0).length >= st.staff[p] * st.perStaff);
}
export function load(orders, st) {
  const a = cooking(orders);
  return [0, 1, 2].map(p => ({ used: a.filter(x => stTimes(x)[p] > 0).length, cap: st.staff[p] * st.perStaff }));
}
export function accept(o, orders, st) { const m = eta(o, orders, st); return { status: 'Preparing', eta: m, ready: Date.now() + m * 60000, acceptedAt: Date.now() }; }
