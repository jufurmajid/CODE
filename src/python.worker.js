let runtimePromise;

const baseURL = new URL('/pyodide/', self.location.href).href;
const requiredFiles = [
  'pyodide.mjs',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json'
];

async function verifyRuntimeFiles() {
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
      // Load Pyodide's own loader from the bundled app assets. Do not use
      // the copy bundled into the hashed Vite worker chunk.
      const runtimeModule = await import(new URL('pyodide.mjs', baseURL).href);
      return runtimeModule.loadPyodide({ indexURL: baseURL });
    })().catch((error) => {
      runtimePromise = null;
      const detail = error?.stack || error?.message || String(error);
      throw new Error(
        'تعذّر تشغيل محرك Python المضمّن داخل التطبيق:\\n' + detail
      );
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
      error: String(error?.stack || error?.message || error).replace(/^PythonError:\\s*/, '')
    });
  }
};

self.addEventListener('error', (event) => {
  self.postMessage({ id: null, ok: false, error: 'Worker error: ' + (event.message || 'unknown') });
});
