let runtimePromise;
let runtimeStage = 'بدء محرك Python';
let bootDiagnostics = [];

const baseURL = new URL('/pyodide/', self.location.href).href;
const requiredFiles = [
  'pyodide.js',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json'
];

async function verifyRuntimeFiles() {
  runtimeStage = 'فحص ملفات المحرك';
  const checks = await Promise.all(requiredFiles.map(async (file) => {
    const url = new URL(file, baseURL).href;
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) {
        await response.body?.cancel();
        return file + ': HTTP ' + response.status;
      }
      await response.body?.cancel();
      return null;
    } catch (error) {
      return file + ': ' + (error?.message || String(error));
    }
  }));
  const failures = checks.filter(Boolean);
  if (failures.length) {
    throw new Error('ملفات Python غير موجودة داخل التطبيق:\n' + failures.join('\n'));
  }
}

async function getRuntime() {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      await verifyRuntimeFiles();
      runtimeStage = 'تحميل ملف Pyodide JavaScript';
      importScripts(new URL('pyodide.js', baseURL).href);
      if (typeof loadPyodide !== 'function') {
        throw new Error('لم يتم تحميل واجهة تشغيل Pyodide من الملف المحلي.');
      }
      runtimeStage = 'تهيئة WebAssembly وPython';
      const py = await loadPyodide({
        indexURL: baseURL,
        stdout: (line) => bootDiagnostics.push('stdout: ' + String(line)),
        stderr: (line) => bootDiagnostics.push('stderr: ' + String(line))
      });
      runtimeStage = 'فحص جاهزية Python';
      const version = py.runPython('import sys; sys.version.split()[0]');
      self.postMessage({ type: 'runtime-ready', version });
      return py;
    })().catch((error) => {
      runtimePromise = null;
      const detail = (error?.name || 'Error') + ': ' + (error?.message || String(error)) + (error?.stack ? '\n' + error.stack : '');
      const logs = bootDiagnostics.length ? '\nسجل تهيئة المحرك:\n' + bootDiagnostics.join('\n') : '';
      throw new Error('مرحلة الفشل: ' + runtimeStage + '\n' + detail + logs);
    });
  }
  return runtimePromise;
}

self.onmessage = async (event) => {
  const { id, code } = event.data || {};
  let output = '';
  try {
    const py = await getRuntime();
    py.setStdout({ batched: (line) => { output += line + '\n'; } });
    py.setStderr({ batched: (line) => { output += line + '\n'; } });
    await py.runPythonAsync(code);
    self.postMessage({ id, ok: true, output: output.replace(/\n$/, '') });
  } catch (error) {
    self.postMessage({
      id,
      ok: false,
      output,
      error: (error?.name || 'Error') + ': ' + (error?.message || String(error)) + (error?.stack ? '\n' + error.stack : '')
    });
  }
};

self.addEventListener('error', (event) => {
  self.postMessage({ id: null, ok: false, error: 'Worker error: ' + (event.message || 'unknown') + ' | ' + (event.filename || '') + ':' + (event.lineno || 0) + ':' + (event.colno || 0) });
});
