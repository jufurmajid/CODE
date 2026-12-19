import { loadPyodide } from 'pyodide';

let runtimePromise;

// Capacitor serves bundled files from https://localhost. Resolve the runtime
// from the app origin, not from the hashed worker URL under /assets/.
const baseURL = new URL('/pyodide/', self.location.href).href;

async function getRuntime() {
  if (!runtimePromise) {
    runtimePromise = loadPyodide({ indexURL: baseURL }).catch((error) => {
      runtimePromise = null;
      const detail = error?.stack || error?.message || String(error);
      throw new Error(
        'تعذّر تشغيل محرك Python من: ' + baseURL +
        '\nتأكد من وجود pyodide.mjs وملف WebAssembly داخل مجلد pyodide.\n' +
        detail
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
