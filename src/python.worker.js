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

function recordDiagnostic(level, args) {
  const message = Array.from(args, (value) => {
    if (typeof value === 'string') return value;
    try { return JSON.stringify(value); } catch { return String(value); }
  }).join(' ');
  bootDiagnostics.push(level + ': ' + message);
  if (bootDiagnostics.length > 80) bootDiagnostics.shift();
}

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
    throw new Error('ملفات Python غير موجودة داخل التطبيق:\\n' + failures.join('\\n'));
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

      // Read and validate the bundled standard library ourselves. Passing it
      // through a Blob URL avoids a second relative-URL lookup by the loader.
      runtimeStage = 'تحميل المكتبة القياسية والتحقق منها';
      const stdlibResponse = await fetch(new URL('python_stdlib.zip', baseURL).href, { cache: 'no-store' });
      if (!stdlibResponse.ok) {
        throw new Error('تعذّر قراءة python_stdlib.zip: HTTP ' + stdlibResponse.status);
      }
      const stdlibBytes = await stdlibResponse.arrayBuffer();
      const signature = new Uint8Array(stdlibBytes, 0, Math.min(4, stdlibBytes.byteLength));
      if (stdlibBytes.byteLength < 100000 || signature[0] !== 0x50 || signature[1] !== 0x4b) {
        throw new Error('ملف المكتبة القياسية تالف أو ليس ZIP صالحاً. الحجم: ' + stdlibBytes.byteLength);
      }
      bootDiagnostics.push('stdlib: ZIP صالح، الحجم ' + stdlibBytes.byteLength + ' bytes');

      runtimeStage = 'تهيئة WebAssembly وPython';
      const stdLibURL = URL.createObjectURL(new Blob([stdlibBytes], { type: 'application/zip' }));
      const originalConsoleError = console.error;
      const originalConsoleWarn = console.warn;
      console.error = (...args) => {
        recordDiagnostic('console.error', args);
        originalConsoleError.apply(console, args);
      };
      console.warn = (...args) => {
        recordDiagnostic('console.warn', args);
        originalConsoleWarn.apply(console, args);
      };

      let py;
      try {
        py = await loadPyodide({
          indexURL: baseURL,
          stdLibURL,
          stdout: (line) => bootDiagnostics.push('stdout: ' + String(line)),
          stderr: (line) => bootDiagnostics.push('stderr: ' + String(line))
        });
      } finally {
        console.error = originalConsoleError;
        console.warn = originalConsoleWarn;
        URL.revokeObjectURL(stdLibURL);
      }

      runtimeStage = 'فحص جاهزية Python';
      const version = py.runPython('import sys; sys.version.split()[0]');
      self.postMessage({ type: 'runtime-ready', version });
      return py;
    })().catch((error) => {
      runtimePromise = null;
      const detail = (error?.name || 'Error') + ': ' + (error?.message || String(error)) + (error?.stack ? '\\n' + error.stack : '');
      const logs = bootDiagnostics.length ? '\\nسجل تهيئة المحرك:\\n' + bootDiagnostics.join('\\n') : '';
      throw new Error('مرحلة الفشل: ' + runtimeStage + '\\n' + detail + logs);
    });
  }
  return runtimePromise;
}

self.onmessage = async (event) => {
  const { id, code } = event.data || {};
  let output = '';
  try {
    const py = await getRuntime();
    py.setStdout({ batched: (line) => { output += line + '\\n'; } });
    py.setStderr({ batched: (line) => { output += line + '\\n'; } });
    await py.runPythonAsync(code);
    self.postMessage({ id, ok: true, output: output.replace(/\\n$/, '') });
  } catch (error) {
    self.postMessage({
      id,
      ok: false,
      output,
      error: (error?.name || 'Error') + ': ' + (error?.message || String(error)) + (error?.stack ? '\\n' + error.stack : '')
    });
  }
};

self.addEventListener('error', (event) => {
  self.postMessage({ id: null, ok: false, error: 'Worker error: ' + (event.message || 'unknown') + ' | ' + (event.filename || '') + ':' + (event.lineno || 0) + ':' + (event.colno || 0) });
});
