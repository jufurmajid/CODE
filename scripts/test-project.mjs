import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { worlds } from '../src/lessons.js';
import { loadPyodide } from 'pyodide';

assert.equal(worlds.length, 13, 'Expected exactly 13 learning worlds.');
const allLessons = worlds.flatMap((world) => world.lessons);
assert.equal(allLessons.length, 104, 'Expected exactly 104 challenges.');

for (const [worldIndex, world] of worlds.entries()) {
  assert.equal(world.lessons.length, 8, 'World ' + (worldIndex + 1) + ' must contain 8 challenges.');
  assert.ok(world.title?.trim(), 'World ' + (worldIndex + 1) + ' is missing a title.');
  for (const [lessonIndex, lesson] of world.lessons.entries()) {
    const label = 'World ' + (worldIndex + 1) + ', challenge ' + (lessonIndex + 1);
    assert.ok(lesson.title?.trim(), label + ': missing title.');
    assert.ok(lesson.description?.trim(), label + ': missing description.');
    assert.ok(lesson.expected !== undefined && String(lesson.expected).length > 0, label + ': missing expected output.');
    assert.ok(lesson.hint?.trim(), label + ': missing hint.');
    assert.equal(lesson.starter, '', label + ': editor must start empty.');
  }
}


const workerSource = await readFile(new URL('../src/python.worker.js', import.meta.url), 'utf8');
const runnerSource = await readFile(new URL('../src/python.js', import.meta.url), 'utf8');
const viteSource = await readFile(new URL('../vite.config.js', import.meta.url), 'utf8');
const appSource = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const serviceWorkerSource = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
assert.match(workerSource, /importScripts\(new URL\('pyodide\.js'/, 'Worker must load the classic local Pyodide loader.');
assert.doesNotMatch(runnerSource, /type:\s*['"]module['"]/, 'Python worker must not be created as a module worker.');
assert.match(viteSource, /worker:\s*\{\s*format:\s*['"]iife['"]/, 'Vite must bundle the Python worker as a classic script.');
assert.match(appSource, /Capacitor\.isNativePlatform\(\)/, 'Native Android must bypass browser service-worker caching.');
assert.match(appSource, /getRegistrations\(\)/, 'Native Android must remove any previous service-worker registration.');
assert.match(serviceWorkerSource, /code-shell-v3/, 'Service worker cache version must be bumped to invalidate stale app shells.');
assert.match(serviceWorkerSource, /client\.navigate\(client\.url\)/, 'Service worker update must refresh already-open stale app shells.');
assert.match(appSource, /CODE_ANDROID_RUNTIME_OK/, 'The app must run a real Python startup self-test in its target runtime.');

const py = await loadPyodide();
const cases = [
  ['basic output', 'print("Hello, CODE!")', 'Hello, CODE!'],
  ['math standard library', 'import math; print(math.sqrt(81))', '9.0'],
  ['strings', 'print("python".upper())', 'PYTHON'],
  ['conditionals', 'print("Even" if 8 % 2 == 0 else "Odd")', 'Even'],
  ['loops', 'print("\\n".join(str(i) for i in range(1, 4)))', '1\n2\n3'],
  ['lists and sorting', 'print(sorted(set([3, 1, 1, 2])))', '[1, 2, 3]'],
  ['dictionaries', 'data={"x":1,"y":2}; print(list(data.keys()))', "['x', 'y']"],
  ['functions', 'def add(a,b): return a+b\nprint(add(7,8))', '15'],
  ['exceptions', 'try:\n  1/0\nexcept ZeroDivisionError:\n  print("Caught")', 'Caught'],
  ['StringIO', 'import io; s=io.StringIO(); s.write("CODE"); print(s.getvalue())', 'CODE'],
  ['classes', 'class Player: pass\nprint(type(Player()).__name__)', 'Player'],
  ['collections', 'from collections import Counter; print(Counter("banana")["a"])', '3'],
  ['JSON', 'import json; print(json.dumps({"name":"Ali"}))', '{"name": "Ali"}'],
  ['datetime', 'from datetime import date; print(date(2026,12,19))', '2026-12-19'],
  ['comprehensions', 'print([x for x in range(1,11) if x % 2 == 0])', '[2, 4, 6, 8, 10]']
];

for (const [name, code, expected] of cases) {
  let output = '';
  let stderr = '';
  py.setStdout({ batched: (line) => { output += line + '\n'; } });
  py.setStderr({ batched: (line) => { stderr += line + '\n'; } });
  await py.runPythonAsync(code);
  assert.equal(stderr, '', name + ': unexpected Python stderr: ' + stderr);
  assert.equal(output.replace(/\n$/, ''), expected, name + ': unexpected output.');
}
console.log('PASS: ' + worlds.length + ' worlds, ' + allLessons.length + ' challenges, and ' + cases.length + ' real Python runtime checks.');
