import './style.css';
import { worlds } from './lessons.js';
import { runPython } from './python.js';
import { checkOutput } from './checker.js';
import { Capacitor } from '@capacitor/core';

const $ = (id) => document.getElementById(id);
let saved;
try { saved = JSON.parse(localStorage.getItem('code-progress') || '{}'); } catch { saved = {}; }
const state = { completed: Math.max(0, Number(saved.completed) || 0), xp: Math.max(0, Number(saved.xp) || 0) };
let worldIndex = 0;
let current = 0;
let lastRun = null;
const app = document.querySelector('#app');
const totalLessons = worlds.reduce((sum, world) => sum + world.lessons.length, 0);
const worldStart = (index) => worlds.slice(0, index).reduce((sum, world) => sum + world.lessons.length, 0);
const unlockedWorld = () => {
  let index = 0;
  while (index < worlds.length - 1 && state.completed >= worldStart(index + 1)) index++;
  return index;
};
function save() { localStorage.setItem('code-progress', JSON.stringify(state)); }
function currentTask() { return worlds[worldIndex].lessons[current]; }
let audioContext;
function playSuccessSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioContext ||= new AudioCtx();
    if (audioContext.state === 'suspended') audioContext.resume();
    const now = audioContext.currentTime;
    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now + index * 0.105);
      gain.gain.exponentialRampToValueAtTime(0.11, now + index * 0.105 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.105 + 0.23);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(now + index * 0.105); oscillator.stop(now + index * 0.105 + 0.24);
    });
  } catch { /* Audio is an optional local enhancement. */ }
}
function playTransition() {
  const panel = document.querySelector('.mission');
  panel?.classList.remove('task-enter');
  void panel?.offsetWidth;
  panel?.classList.add('task-enter');
}
function globalIndex() { return worldStart(worldIndex) + current; }

app.innerHTML = `
  <div class="splash" id="splash" aria-label="كود، تم التطوير بواسطة جعفر ماجد">
    <div class="splash-orbit orbit-one"></div><div class="splash-orbit orbit-two"></div>
    <div class="splash-logo"><span>&lt;</span><i></i><span>/&gt;</span></div>
    <div class="splash-name">كــــود</div><div class="splash-english">C O D E</div>
    <div class="splash-line"></div><div class="splash-credit">تم التطوير بواسطة <b>جعفر ماجد</b></div>
  </div>
  <header class="topbar">
    <div class="brand"><div class="brand-mark">&lt;/&gt;</div><div><b>كــــود</b><small>رحلتك لإتقان Python</small></div></div>
    <div class="xp">✦ <span id="xp">${state.xp}</span> XP</div>
  </header>
  <main>
    <section class="hero panel">
      <div class="eyebrow">رحلة البرمجة · Python</div>
      <h1>كل محترف بدأ<br><em>بسطر كود.</em></h1>
      <p>اكتب الكود بنفسك، شغّله، وتعلّم من أخطائك. بدون إنترنت.</p>
      <div class="progress"><span id="progress"></span></div>
      <small id="progressText"></small>
    </section>
    <section class="mission panel">
      <div class="mission-top"><span class="tag" id="challengeNo"></span><span class="difficulty" id="worldName"></span></div>
      <h2 id="taskTitle"></h2><p id="taskDesc"></p>
      <div class="expected"><small>الناتج المطلوب</small><strong id="expected"></strong></div>
      <div class="task-nav"><button id="prevBtn" class="secondary">السابق</button><span id="taskCount"></span><button id="nextBtn" class="secondary">التالي</button></div>
    </section>
    <section class="editor panel">
      <div class="editor-head"><span><i></i> محرر Python الحقيقي</span><span>main.py</span></div>
      <div class="code-wrap"><div class="line-numbers" id="lineNumbers">1</div><textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" dir="ltr" placeholder="# اكتب الحل هنا..."></textarea></div>
      <div class="editor-actions"><button class="secondary" id="hintBtn">تلميح ؟</button><button class="run" id="runBtn">▶ تشغيل الكود</button></div>
    </section>
    <section class="output panel"><div class="output-head"><span>نافذة النتائج</span><span id="status">Python حقيقي مدمج · Offline</span></div><pre id="output">اكتب كودك واضغط تشغيل.</pre></section>
    <button class="check" id="checkBtn">تحقق من الحل ←</button>
    <div id="feedback" aria-live="polite"></div>
    <section class="worlds panel"><div class="section-title"><div><small>خارطة التعلّم</small><h2>عوالم كود</h2></div><span id="worldCount">${worlds.length} عالماً · ${totalLessons} تحدياً</span></div><div id="worldList" class="world-list"></div></section>
    <footer class="credit">© تطوير جعفر ماجد</footer>
  </main>
  <nav><div class="navitem active">⌂<small>الرئيسية</small></div><div class="navitem">▦<small>المراحل</small></div><div class="navitem">♜<small>إنجازاتي</small></div><div class="navitem">⚙<small>الإعدادات</small></div></nav>`;

function updateLines() {
  $('lineNumbers').textContent = $('code').value.split('\n').map((_, i) => i + 1).join('\n');
}
function renderWorlds() {
  const open = unlockedWorld();
  $('worldList').innerHTML = worlds.map((world, i) => {
    const done = Math.max(0, Math.min(world.lessons.length, state.completed - worldStart(i)));
    const locked = i > open;
    return `<button class="world-row ${locked ? 'locked' : 'unlocked'} ${i === worldIndex ? 'selected' : ''}" data-world="${i}" ${locked ? 'disabled' : ''}>
      <div class="world-icon">${world.icon}</div><div class="world-info"><b>${world.title}</b><small>${world.subtitle} · ${done}/${world.lessons.length}</small></div>
      <span>${locked ? '🔒' : done === world.lessons.length ? '✓ مكتمل' : 'دخول'}</span>
    </button>`;
  }).join('');
  document.querySelectorAll('[data-world]').forEach(button => button.addEventListener('click', () => {
    worldIndex = Number(button.dataset.world);
    current = Math.min(Math.max(0, state.completed - worldStart(worldIndex)), worlds[worldIndex].lessons.length - 1);
    loadTask();
  }));
}
function loadTask() {
  const task = currentTask();
  $('challengeNo').textContent = `التحدي ${String(current + 1).padStart(2, '0')}`;
  $('worldName').textContent = worlds[worldIndex].title;
  $('taskTitle').textContent = task.title;
  $('taskDesc').textContent = task.description;
  $('expected').textContent = task.expected;
  $('code').value = '';
  $('output').textContent = 'اكتب كودك واضغط تشغيل.';
  $('status').textContent = 'Python حقيقي مدمج · Offline';
  $('feedback').textContent = '';
  $('feedback').className = '';
  $('taskCount').textContent = `${current + 1} / ${worlds[worldIndex].lessons.length}`;
  $('prevBtn').disabled = current === 0;
  $('nextBtn').disabled = current === worlds[worldIndex].lessons.length - 1;
  $('progress').style.width = (state.completed / totalLessons * 100) + '%';
  $('progressText').textContent = `${state.completed} من ${totalLessons} تحدياً · ${Math.round(state.completed / totalLessons * 100)}٪`;
  updateLines();
  renderWorlds();
  playTransition();
}
async function execute() {
  const code = $('code').value;
  if (!code.trim()) {
    $('output').textContent = 'المحرر فارغ. اكتب كود Python أولاً.';
    $('status').textContent = 'بانتظار الكود';
    lastRun = null;
    return;
  }
  $('runBtn').disabled = true;
  $('status').textContent = 'يتم تجهيز محرك Python...';
  $('output').textContent = 'تهيئة مفسّر Python المدمج...';
  try {
    const result = await runPython(code, 30000);
    lastRun = result;
    if (result.ok) {
      $('output').textContent = result.output || '(لم ينتج الكود أي مخرجات)';
      $('status').textContent = 'اكتمل التنفيذ بنجاح';
    } else {
      $('output').textContent = [result.output, result.error].filter(Boolean).join('\n') || 'خطأ غير معروف أثناء التنفيذ.';
      $('status').textContent = result.timedOut ? 'تجاوز الوقت' : 'فشل التنفيذ · التفاصيل بالأسفل';
    }
  } catch (error) {
    lastRun = { ok: false, error: error?.stack || error?.message || String(error) };
    $('output').textContent = lastRun.error;
    $('status').textContent = 'تعذّر تشغيل المحرك';
  } finally {
    $('runBtn').disabled = false;
  }
}
$('runBtn').addEventListener('click', execute);
$('hintBtn').addEventListener('click', () => $('feedback').textContent = '💡 ' + currentTask().hint);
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
$('prevBtn').addEventListener('click', () => { if (current > 0) { current--; loadTask(); } });
$('nextBtn').addEventListener('click', () => { if (current < worlds[worldIndex].lessons.length - 1) { current++; loadTask(); } });
$('checkBtn').addEventListener('click', async () => {
  if (globalIndex() > state.completed) {
    $('feedback').textContent = 'أكمل التحديات السابقة أولاً حتى تفتح لك المراحل بالتسلسل.';
    return;
  }
  await execute();
  if (!lastRun?.ok) {
    $('output').textContent = 'خطأ في الحل';
    $('status').textContent = 'لم ينجح التحدي';
    $('feedback').textContent = 'خطأ في الحل';
    $('feedback').className = 'feedback-error';
    return;
  }
  const expected = currentTask().expected.trim();
  if (!checkOutput(lastRun.output || '', expected)) {
    $('output').textContent = 'خطأ في الحل';
    $('status').textContent = 'لم ينجح التحدي';
    $('feedback').textContent = 'خطأ في الحل';
    $('feedback').className = 'feedback-error';
    return;
  }
  if (globalIndex() >= state.completed) {
    state.completed = globalIndex() + 1;
    state.xp += 20;
    save();
  }
  $('xp').textContent = state.xp;
  $('feedback').className = 'feedback-success';
  $('feedback').textContent = 'أحسنت! إجابة صحيحة  +20 XP';
  document.querySelector('.mission')?.classList.add('challenge-success');
  document.querySelector('.check')?.classList.add('check-success');
  playSuccessSound();
  renderWorlds();
  $('progress').style.width = (state.completed / totalLessons * 100) + '%';
  $('progressText').textContent = `${state.completed} من ${totalLessons} تحدياً · ${Math.round(state.completed / totalLessons * 100)}٪`;
  if (current < worlds[worldIndex].lessons.length - 1) {
    current++;
    setTimeout(() => { document.querySelector('.mission')?.classList.remove('challenge-success'); document.querySelector('.check')?.classList.remove('check-success'); loadTask(); }, 1050);
  } else if (worldIndex < worlds.length - 1 && state.completed >= worldStart(worldIndex + 1)) {
    setTimeout(() => { document.querySelector('.mission')?.classList.remove('challenge-success'); document.querySelector('.check')?.classList.remove('check-success'); worldIndex++; current = 0; loadTask(); }, 1050);
  } else if (state.completed === totalLessons) {
    $('feedback').textContent = '🎉 أنهيت جميع عوالم كود! أصبحت رحلتك البرمجية موثّقة هنا.';
  } else {
    $('feedback').textContent = 'أكملت هذا العالم! التحديات التالية ستُفتح بعد إكماله.';
  }
});
renderWorlds();
const resume = unlockedWorld();
worldIndex = resume;
current = Math.min(Math.max(0, state.completed - worldStart(worldIndex)), worlds[worldIndex].lessons.length - 1);
loadTask();
window.setTimeout(() => $('splash')?.classList.add('splash-hidden'), 1900);

// Verify the real Python engine in the app's actual runtime on first launch.
// This is also used by the Android emulator CI test; it does not rely on Node tests.
async function verifyPythonEngineOnDevice() {
  $('runBtn').disabled = true;
  $('checkBtn').disabled = true;
  $('status').textContent = 'اختبار محرك Python المحلي...';
  $('output').textContent = 'يتم التأكد من جاهزية Python داخل التطبيق...';
  const result = await runPython('print("CODE_ANDROID_RUNTIME_OK")', 15000);
  console.info('[CODE_ANDROID_RUNTIME]', JSON.stringify(result));
  const ready = result.ok && result.output.trim() === 'CODE_ANDROID_RUNTIME_OK';
  $('status').textContent = ready ? 'Python جاهز · Offline' : 'فشل اختبار محرك Python';
  $('output').textContent = ready
    ? 'مفسّر Python الحقيقي يعمل داخل التطبيق دون إنترنت. اكتب كودك وابدأ التحدي.'
    : [result.output, result.error].filter(Boolean).join('\\n') || 'تعذّر تهيئة محرك Python.';
  $('runBtn').disabled = false;
  $('checkBtn').disabled = false;
}
verifyPythonEngineOnDevice().catch((error) => {
  const detail = error?.stack || error?.message || String(error);
  console.error('[CODE_ANDROID_RUNTIME]', detail);
  $('status').textContent = 'فشل اختبار محرك Python';
  $('output').textContent = detail;
  $('runBtn').disabled = false;
  $('checkBtn').disabled = false;
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', async () => {
    if (Capacitor.isNativePlatform()) {
      // Native APK assets are already bundled. A persistent browser cache can
      // keep serving an old app shell after an APK update, so remove it.
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      return;
    }
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
