let worker;
let nextId = 1;
const pending = new Map();

function failAll(message) {
  for (const task of pending.values()) {
    clearTimeout(task.timer);
    task.resolve({ ok: false, error: message });
  }
  pending.clear();
}

function getWorker() {
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./python.worker.js', import.meta.url), { type: 'module', name: 'code-python-engine' });
  } catch (error) {
    worker = null;
    throw new Error('تعذّر إنشاء بيئة تشغيل Python: ' + (error?.stack || error?.message || error));
  }
  worker.onmessage = ({ data }) => {
    if (data?.id == null) {
      failAll(data?.error || 'تعطّل محرك Python.');
      return;
    }
    const task = pending.get(data.id);
    if (!task) return;
    clearTimeout(task.timer);
    pending.delete(data.id);
    task.resolve(data);
  };
  worker.onerror = (event) => {
    failAll('تعطّل محرك Python: ' + (event.message || 'تأكد من ملفات المحرك داخل التطبيق.'));
    worker?.terminate();
    worker = null;
  };
  worker.onmessageerror = () => {
    failAll('تعذّر استقبال نتيجة Python من المحرك.');
    worker?.terminate();
    worker = null;
  };
  return worker;
}

export function runPython(code, timeoutMs = 30000) {
  return new Promise((resolve) => {
    try {
      const w = getWorker();
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        w.terminate();
        worker = null;
        failAll('انتهت مهلة تشغيل محرك Python. أعد المحاولة بعد إغلاق الحلقة أو تقليل العمليات.');
        resolve({ ok: false, timeout: true, error: 'انتهى الوقت المسموح للتنفيذ. ربما يحتوي الكود على حلقة لا نهائية.' });
      }, timeoutMs);
      pending.set(id, { resolve, timer });
      w.postMessage({ id, code });
    } catch (error) {
      resolve({ ok: false, error: error?.stack || error?.message || 'تعذّر تشغيل محرك Python.' });
    }
  });
}
