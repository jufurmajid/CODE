let worker;
let nextId = 1;
const pending = new Map();

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./python.worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    const task = pending.get(data.id);
    if (!task) return;
    clearTimeout(task.timer);
    pending.delete(data.id);
    task.resolve(data);
  };
  worker.onerror = (event) => {
    for (const task of pending.values()) {
      clearTimeout(task.timer);
      task.resolve({ ok: false, error: event.message || 'تعذّر تشغيل محرك Python.' });
    }
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

export function runPython(code, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const id = nextId++;
    const w = getWorker();
    const timer = setTimeout(() => {
      pending.delete(id);
      w.terminate();
      worker = null;
      resolve({ ok: false, timeout: true, error: 'انتهى الوقت المسموح. ربما يحتوي الكود على حلقة لا نهائية.' });
    }, timeoutMs);
    pending.set(id, { resolve, timer });
    w.postMessage({ id, code });
  });
}