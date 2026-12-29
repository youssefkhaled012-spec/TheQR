// Revy AI agent: a look-only demo. It sends nothing and reads nothing.
import { t } from './i18n.js';

const admin = location.pathname.includes('/admin');
const bot = '<svg class="rv-bot" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#fff"/><path d="M24 9C25.800 18.600 29.400 22.200 39 24C29.400 25.800 25.800 29.400 24 39C22.200 29.400 18.600 25.800 9 24C18.600 22.200 22.200 18.600 24 9Z" fill="#0a0a0a"/></svg>';
const questions = admin
  ? ['How much did we sell today?', 'What are the best sellers?', 'Which hours are busiest?', 'Which items are not selling?']
  : ['What do you recommend?', 'Something without caffeine', 'What goes well with coffee?'];

const fab = document.createElement('button');
fab.type = 'button';
fab.className = 'rv-fab ' + (admin ? 'rv-admin' : 'rv-guest');
const label = () => { fab.innerHTML = `${bot}<span>${t('Ask Revy')}</span>`; };
label();
new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
const box = document.createElement('div');
box.className = 'rv-box ' + (admin ? 'rv-admin' : 'rv-guest');
box.hidden = true;
box.setAttribute('role', 'dialog');
box.setAttribute('aria-label', 'Revy AI');

function draw() {
  box.innerHTML = `<div class="rv-head">${bot}<div><b>Revy AI</b><small>${t(admin ? 'Ask about your sales and orders' : 'Your ordering assistant')}</small></div><button type="button" class="rv-x" aria-label="${t('Close')}">×</button></div>
<div class="rv-body"><p class="rv-msg">${t(admin ? 'Hi! I will analyse your sales, orders and menu, and answer your questions.' : 'Hi! I will help you choose from the menu.')}</p>
<div class="rv-qs">${questions.map(q => `<button type="button" disabled>${t(q)}</button>`).join('')}</div>
<p class="rv-soon">${t('Preview only. The AI agent is not working yet and will be added at launch.')}</p></div>
<div class="rv-in"><input disabled placeholder="${t('Type your question')}"><button type="button" disabled aria-label="${t('Send')}">➤</button></div>`;
  box.querySelector('.rv-x').onclick = () => { box.hidden = true; };
}
fab.onclick = () => { if (box.hidden) draw(); box.hidden = !box.hidden; };
addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });
// close it when the page behind changes (language, screen)
addEventListener('click', e => { if (!box.hidden && !box.contains(e.target) && !fab.contains(e.target) && box.isConnected) box.hidden = true; });
document.body.append(box, fab);
// on the guest menu it shrinks to the star while scrolling, so it covers less of the list
if (!admin) addEventListener('scroll', () => fab.classList.toggle('rv-min', scrollY > 80), { passive: true });
