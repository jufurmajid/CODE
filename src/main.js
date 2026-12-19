import './style.css';
import { worlds } from './lessons.js';
import { runPython } from './python.js';

const $ = (id) => document.getElementById(id);
const state = JSON.parse(localStorage.getItem('code-progress') || '{"completed":0,"xp":0}');
let current = Math.min(state.completed, worlds[0].lessons.length - 1);
let lastRun = null;
const app = document.querySelector('#app');

app.innerHTML = `
  <header class="topbar">
    <div class="brand"><div class="brand-mark">&lt;/&gt;</div><div><b>كــــود</b><small>رحلتك لإتقان Python</small></div></div>
    <div class="xp">✦ <span id="xp">${state.xp}</span> XP</div>
  </header>
  <main>
    <section class="hero panel">
      <div class="eyebrow">المستوى 01 · البداية</div>
      <h1>كل محترف بدأ<br><em>بسطر كود.</em></h1>
      <p>تعلّم Python بالتجربة. اكتب، شغّل، واكتشف.</p>
      <div class="progress"><span id="progress"></span></div>
      <small id="progressText"></small>
    </section>
    <section class="mission panel">
      <div class="mission-top"><span class="tag" id="challengeNo"></span><span class="difficulty">● سهل</span></div>
      <h2 id="taskTitle"></h2><p id="taskDesc"></p>
      <div class="expected"><small>الناتج المطلوب</small><strong id="expected"></strong></div>
    </section>
    <section class="editor panel">
      <div class="editor-head"><span><i></i> محرر Python</span><span>main.py</span></div>
      <div class="code-wrap"><div class="line-numbers" id="lineNumbers">1</div><textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" dir="ltr"></textarea></div>
      <div class="editor-actions"><button class="secondary" id="hintBtn">تلميح ؟</button><button class="run" id="runBtn">▶ تشغيل الكود</button></div>
    </section>
    <section class="output panel"><div class="output-head"><span>نافذة النتائج</span><span id="status">محرك Python جاهز للتحميل</span></div><pre id="output">شغّل كودك حتى تظهر النتيجة هنا.</pre></section>
    <button class="check" id="checkBtn">تحقق من الحل ←</button>
    <div id="feedback" aria-live="polite"></div>
    <section class="worlds panel"><div class="section-title"><div><small>خارطة التعلّم</small><h2>عوالم كود</h2></div><span>12 عالماً</span></div><div id="worldList" class="world-list"></div></section>
  </main>
  <nav><div class="navitem active">⌂<small>الرئيسية</small></div><div class="navitem">▦<small>المراحل</small></div><div class="navitem">♜<small>إنجازاتي</small></div><div class="navitem">⚙<small>الإعدادات</small></div></nav>`;

function save() { localStorage.setItem('code-progress', JSON.stringify(state)); }
function updateLines() { $('lineNumbers').textContent = $('code').value.split('\n').map((_, i) => i + 1).join('\n'); }
function renderWorlds() {
  $('worldList').innerHTML = worlds.map((world, i) => `
    <div class="world-row ${i === 0 ? 'unlocked' : 'locked'}">
      <div class="world-icon">${world.icon}</div><div class="world-info"><b>${world.title}</b><small>${world.subtitle}</small></div>
      <span>${i === 0 ? 'مفتوح' : '🔒'}</span>
    </div>`).join('');
}
function loadTask() {
  const task = worlds[0].lessons[current];
  $('challengeNo').textContent = `التحدي ${String(current + 1).padStart(2, '0')}`;
  $('taskTitle').textContent = task.title;
  $('taskDesc').textContent = task.description;
  $('expected').textContent = task.expected;
  $('code').value = task.starter;
  $('output').textContent = 'شغّل كودك حتى تظهر النتيجة هنا.';
  $('status').textContent = 'محرك Python جاهز للتحميل';
  $('feedback').textContent = '';
  $('progress').style.width = (state.completed / worlds[0].lessons.length * 100) + '%';
  $('progressText').textContent = `${state.completed} من ${worlds[0].lessons.length} تحديات مكتملة`;
  updateLines();
}
async function execute() {
  const code = $('code').value;
  $('runBtn').disabled = true;
  $('status').textContent = 'يتم تشغيل Python...';
  $('output').textContent = 'جارٍ تجهيز محرك Python المحلي...';
  try {
    const result = await runPython(code);
    lastRun = result;
    if (result.ok) {
      $('output').textContent = result.output || '(لم ينتج الكود أي مخرجات)';
      $('status').textContent = 'اكتمل التنفيذ بنجاح';
    } else {
      $('output').textContent = [result.output, result.error].filter(Boolean).join('\n');
      $('status').textContent = result.timeout ? 'تجاوز الوقت' : 'حدث خطأ';
    }
  } catch (error) {
    lastRun = { ok: false, error: error?.message || String(error) };
    $('output').textContent = lastRun.error;
    $('status').textContent = 'تعذّر تشغيل المحرك';
  } finally {
    $('runBtn').disabled = false;
  }
}
$('runBtn').addEventListener('click', execute);
$('hintBtn').addEventListener('click', () => $('feedback').textContent = '💡 ' + worlds[0].lessons[current].hint);
$('code').addEventListener('input', updateLines);
$('code').addEventListener('keydown', (event) => {
  if (event.key === 'Tab') {
    event.preventDefault();
    const start = event.target.selectionStart;
    const end = event.target.selectionEnd;
    event.target.setRangeText('    ', start, end, 'end');
    updateLines();
  }
});
$('checkBtn').addEventListener('click', async () => {
  await execute();
  if (!lastRun?.ok) { $('feedback').textContent = 'راجع رسالة الخطأ، أصلح الكود ثم حاول مجدداً.'; return; }
  const expected = worlds[0].lessons[current].expected.trim();
  if ((lastRun.output || '').trim() !== expected) {
    $('feedback').textContent = 'مو صحيح بعد. قارن الناتج المطلوب بنتيجة برنامجك وحاول مرة ثانية.';
    return;
  }
  if (current >= state.completed) { state.completed = current + 1; state.xp += 20; save(); }
  $('xp').textContent = state.xp;
  $('feedback').textContent = 'ممتاز! اجتزت التحدي وربحت 20 XP ✦';
  if (current < worlds[0].lessons.length - 1) {
    current += 1;
    setTimeout(loadTask, 900);
  } else {
    $('feedback').textContent = '🎉 أكملت عالم البداية! العوالم التالية ستفتح مع التحديثات.';
    $('progress').style.width = '100%';
  }
});
renderWorlds();
loadTask();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}