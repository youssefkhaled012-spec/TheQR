// Revy AI agent: a look-only demo. It sends nothing and reads nothing.
import { t } from './i18n.js';

const admin = location.pathname.includes('/admin');
const bot = '<svg class="rv-bot" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 13V8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle class="rv-dot" cx="24" cy="6.5" r="3" fill="#fff"/><rect x="3" y="23" width="6" height="11" rx="3" fill="#bdbdbd"/><rect x="39" y="23" width="6" height="11" rx="3" fill="#bdbdbd"/><rect x="7" y="13" width="34" height="29" rx="13" fill="#fff"/><rect x="11.5" y="19" width="25" height="16" rx="8" fill="#0a0a0a"/><g class="rv-eyes" fill="#fff"><ellipse cx="18.5" cy="25.5" rx="2.6" ry="3.2"/><ellipse cx="29.5" cy="25.5" rx="2.6" ry="3.2"/></g><path d="M20.5 31q3.500 2.600 7 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>';
const questions = admin
  ? ['How much did we sell today?', 'What are the best sellers?', 'Which hours are busiest?', 'Which items are not selling?']
  : ['What do you recommend?', 'Something without caffeine', 'What goes well with coffee?'];

const fab = document.createElement('button');
fab.type = 'button';
fab.className = 'rv-fab ' + (admin ? 'rv-admin' : 'rv-guest');
fab.innerHTML = bot + '<span class="rv-tag">AI</span>';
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
