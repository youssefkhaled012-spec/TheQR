import { t, lang } from './i18n.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = n => Math.round(n * 100) / 100;
export const money = n => (lang === 'ar' ? num(n) + ' ج.م' : 'EGP ' + num(n));
export const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const nm = o => (lang === 'ar' && o.nameAr ? o.nameAr : o.name);
export const cat = o => (lang === 'ar' && o.catAr ? o.catAr : o.cat);
export const dsc = o => (lang === 'ar' && o.descAr ? o.descAr : o.desc) || '';
export function toast(msg, vars) {
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status');
  el.textContent = t(msg, vars);
  document.body.append(el); setTimeout(() => el.remove(), 2400);
}
let actx;
export function beep() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination); o.frequency.value = 880; g.gain.value = .15; o.start(); setTimeout(() => o.stop(), 220); } catch (e) { /* no sound */ }
}
// Browsers only allow sound after the first tap, so staff screens unlock it on any click.
export function unlockSound() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { /* no sound */ } }
export const soundReady = () => !!actx && actx.state === 'running';
export function alarm() { [0, 260, 520].forEach(ms => setTimeout(beep, ms)); }
export const debounce = (f, ms = 120) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => f(...a), ms); }; };
export function loadScript(src) {
  return new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); });
}
export function download(name, text, type = 'text/csv') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type })); a.download = name; document.body.append(a); a.click(); a.remove();
}
export function resizeImage(file, max = 360, q = .72) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const sc = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', q)); }; im.onerror = rej; im.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
export const logoSvg = (s = 32, light = false) => { const bg = light ? '#ffffff' : '#0a0a0a', fg = light ? '#0a0a0a' : '#ffffff'; return `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="${bg}"/><g fill="none" stroke="${fg}" stroke-width="2.4"><rect x="6" y="6" width="8" height="8" rx="1.5"/><rect x="18" y="6" width="8" height="8" rx="1.5"/><rect x="6" y="18" width="8" height="8" rx="1.5"/></g><g fill="${fg}"><rect x="9" y="9" width="2" height="2"/><rect x="21" y="9" width="2" height="2"/><rect x="9" y="21" width="2" height="2"/><rect x="18" y="18" width="3.5" height="3.5"/><rect x="23" y="23" width="3" height="3"/><rect x="23" y="18" width="3" height="3"/></g></svg>`; };
export const STATUS = ['Received', 'Preparing', 'On its way', 'Served'];
export function orderText(o) { return (o.lines || []).map(l => l.q + ' × ' + l.name).join(', '); }
