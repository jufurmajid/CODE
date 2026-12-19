import { cp, mkdir, access } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const packageEntry = fileURLToPath(import.meta.resolve('pyodide'));
const source = dirname(packageEntry);
const destination = resolve(here, '../public/pyodide');

await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true, force: true });

const requiredFiles = [
  'pyodide.js',
  'pyodide.mjs',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json'
];

for (const file of requiredFiles) {
  const path = resolve(destination, file);
  await access(path);
  console.log('Bundled:', file);
}

console.log('Complete Pyodide package copied into public/pyodide.');
