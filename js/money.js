// Money rules shared by the guest app and the dashboard.
export const SIZE_EXTRA = 25, ADDON_EXTRA = 20;
// Only money the staff actually collected counts as sales and earns points.
export const paidSum = l => l.reduce((a, o) => a + (o.paid && o.status !== 'Cancelled' ? o.paidAmount || 0 : 0), 0);
export const unpaid = o => !o.paid && o.status !== 'Cancelled';

// Recompute an order from the real menu. Prices sent by a guest's phone are never trusted.
export function checkOrder(o, menu, promos, st) {
  let sub = 0, bad = false, gifts = 0;
  for (const l of o.lines || []) {
    if (!Number.isInteger(l.q) || l.q < 1) { bad = true; continue; }
    if (l.id === 'gift') { gifts += l.q; continue; }
    const [id, size, ex] = String(l.key || '').split('|'), m = menu.find(x => x.id === id);
    if (!m) { bad = true; sub += (l.price || 0) * l.q; continue; }
    sub += (m.price + (+size ? SIZE_EXTRA : 0) + (+ex ? ADDON_EXTRA : 0)) * l.q;
  }
  if (gifts > 1 || (gifts && sub < (st.giftMin || 300))) bad = true;
  if ((o.lines || []).reduce((a, l) => a + (l.id === 'gift' ? 0 : l.q), 0) > (st.maxOrder || 20)) bad = true;
  const p = o.promo && promos.find(x => x.code === o.promo && (!x.until || x.until >= o.createdAt));
  const disc = p ? Math.min(sub, p.type === 'pct' ? Math.round(sub * p.value) / 100 : p.value) : 0;
  const expected = Math.max(0, Math.round((sub - disc) * 100) / 100);
  return { expected, mismatch: bad || Math.abs(expected - (o.total || 0)) > 0.5 };
}
