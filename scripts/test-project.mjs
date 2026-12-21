import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { worlds } from '../src/lessons.js';
import { checkOutput, normalizeOutput } from '../src/checker.js';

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

assert.equal(normalizeOutput('  42  \r\n'), '42');
assert.equal(checkOutput('42\r\n', '42'), true);
assert.equal(checkOutput('42', '24'), false);
assert.equal(checkOutput('a\nb', 'a\nb'), true);
assert.equal(checkOutput('a\nb', 'a b'), false);

const appSource = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const runnerSource = await readFile(new URL('../src/python.js', import.meta.url), 'utf8');
const nativeConfig = await readFile(new URL('./configure-android.mjs', import.meta.url), 'utf8');
const pythonRunner = await readFile(new URL('../python/code_runner.py', import.meta.url), 'utf8');
assert.match(runnerSource, /registerPlugin\('NativePython'\)/, 'The editor must call the native CPython bridge.');
assert.doesNotMatch(runnerSource, /new Worker|pyodide/i, 'The JavaScript Pyodide worker must be removed.');
assert.match(nativeConfig, /com\.chaquo\.python:gradle:17\.2\.0/, 'Android must embed Chaquopy.');
assert.match(nativeConfig, /arm64-v8a/, 'The APK must support modern ARM Android phones.');
assert.match(nativeConfig, /INTERNET/, 'The Android setup must explicitly remove Internet permission.');
assert.match(pythonRunner, /compile\(source/, 'The embedded engine must compile real Python source.');
assert.match(pythonRunner, /exec\(compiled/, 'The embedded engine must execute real Python code.');
assert.match(pythonRunner, /ExecutionLimitExceeded/, 'The runner must enforce an execution limit.');
assert.match(appSource, /CODE_ANDROID_RUNTIME_OK/, 'The app must self-test the native Python runtime on startup.');
assert.match(appSource, /خطأ في الحل/, 'Wrong answers must use concise feedback.');
assert.match(appSource, /تم التطوير بواسطة/, 'The app must show the developer credit on launch.');
assert.match(appSource, /playSuccessSound/, 'Successful challenges must play a local success sound.');
assert.match(appSource, /splash-hidden/, 'The branded splash screen must dismiss after launch.');

console.log('PASS: ' + worlds.length + ' worlds, ' + allLessons.length + ' challenges, output checker, and native CPython integration checks.');
