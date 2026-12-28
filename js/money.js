// Money rules shared by the guest app and the dashboard.
export const SIZE_EXTRA = 25, ADDON_EXTRA = 20;
// Only money the staff actually collected counts as sales and earns points.
export const paidSum = l => l.reduce((a, o) => a + (o.paid && o.status !== 'Cancelled' ? o.paidAmount || 0 : 0), 0);
export const unpaid = o => !o.paid && o.status !== 'Cancelled';

const r2 = n => Math.round(n * 100) / 100;
// Service charge and tax, both percentages set by the owner. Tax is charged on top of service.
export function fees(net, st) {
  const service = r2(net * (+st.servicePct || 0) / 100), tax = r2((net + service) * (+st.taxPct || 0) / 100);
  return { service, tax, total: r2(net + service + tax) };
}
export const hasReward = o => o.status !== 'Cancelled' && (o.lines || []).some(l => l.id === 'reward');
// Points earned from collected money, minus points already spent on free desserts.
export const points = (orders, st) => Math.floor(paidSum(orders) / (st.pointsPer || 30)) - orders.filter(hasReward).length * (st.rewardAt || 100);

// Recompute an order from the real menu. Prices sent by a guest's phone are never trusted.
export function checkOrder(o, menu, promos, st, rewardOk = true) {
  let sub = 0, bad = false, gifts = 0, rewards = 0;
  for (const l of o.lines || []) {
    if (!Number.isInteger(l.q) || l.q < 1) { bad = true; continue; }
    if (l.id === 'gift') { gifts += l.q; continue; }
    if (l.id === 'reward') {
      rewards += l.q; const d = menu.find(x => x.id === String(l.key || '').split('|')[1]);
      // Free only when it is a dessert and the guest really has the points; otherwise it is charged.
      if (!d || d.place !== 2) bad = true; else if (!rewardOk || rewards > 1) sub += d.price * l.q;
      continue;
    }
    const [id, size, ex] = String(l.key || '').split('|'), m = menu.find(x => x.id === id);
    if (!m) { bad = true; sub += (l.price || 0) * l.q; continue; }
    sub += (m.price + (+size ? SIZE_EXTRA : 0) + (+ex ? ADDON_EXTRA : 0)) * l.q;
  }
  if (gifts > 1 || (gifts && sub < (st.giftMin || 300))) bad = true;
  if (!o.editedBy && (o.lines || []).reduce((a, l) => a + (l.id === 'gift' || l.id === 'reward' ? 0 : l.q), 0) > (st.maxOrder || 20)) bad = true;
  const p = o.promo && promos.find(x => x.code === o.promo && (!x.until || x.until >= o.createdAt));
  const disc = p ? Math.min(sub, p.type === 'pct' ? Math.round(sub * p.value) / 100 : p.value) : 0;
  const net = Math.max(0, r2(sub - disc)), f = fees(net, o.createdAt < (st.feesSince || 0) ? { servicePct: st.oldServicePct, taxPct: st.oldTaxPct } : st);
  return { sub: r2(sub), disc: r2(disc), service: f.service, tax: f.tax, expected: f.total, mismatch: bad || Math.abs(f.total - (o.total || 0)) > 0.5 };
}
