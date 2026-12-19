import { loadPyodide } from 'pyodide';

let runtime;
async function getRuntime() {
  if (!runtime) {
    runtime = await loadPyodide({ indexURL: new URL('../pyodide/', import.meta.url).href });
  }
  return runtime;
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
    self.postMessage({ id, ok: false, output, error: String(error).replace(/^PythonError:\\s*/, '') });
  }
};