// Revy AI agent: a look-only demo. It sends nothing and reads nothing.
import { t } from './i18n.js';

const admin = location.pathname.includes('/admin');
const bot = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="4"/><path d="M12 8V4M9.5 17h5"/><circle cx="12" cy="3.5" r="1"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/></svg>';
const questions = admin
  ? ['How much did we sell today?', 'What are the best sellers?', 'Which hours are busiest?', 'Which items are not selling?']
  : ['What do you recommend?', 'Something without caffeine', 'What goes well with coffee?'];

const fab = document.createElement('button');
fab.type = 'button';
fab.className = 'rv-fab ' + (admin ? 'rv-admin' : 'rv-guest');
fab.innerHTML = bot;
fab.setAttribute('aria-label', 'Revy AI');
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
