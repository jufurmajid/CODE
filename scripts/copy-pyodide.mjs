import { cp, mkdir, access } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const packageEntry = fileURLToPath(import.meta.resolve('pyodide'));
const source = dirname(packageEntry);
const destination = resolve(here, '../public/pyodide');
await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true, force: true });
await access(resolve(destination, 'pyodide.mjs'));
console.log('Pyodide runtime copied into public/pyodide for offline packaging.');