import { loadPyodide } from 'pyodide';

let runtimePromise;
const baseURL = new URL('../pyodide/', import.meta.url).href;

async function getRuntime() {
  if (!runtimePromise) {
    runtimePromise = loadPyodide({
      indexURL: baseURL,
      locateFile: (file) => new URL(file, baseURL).href
    }).catch((error) => {
      runtimePromise = null;
      throw new Error('فشل تحميل ملفات محرك Python من: ' + baseURL + '\n' + (error?.stack || error?.message || String(error)));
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
      error: String(error?.stack || error?.message || error).replace(/^PythonError:\s*/, '')
    });
  }
};

self.addEventListener('error', (event) => {
  self.postMessage({ id: null, ok: false, error: 'Worker error: ' + (event.message || 'unknown') });
});
