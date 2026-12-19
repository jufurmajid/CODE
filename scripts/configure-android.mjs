import { mkdir, readFile, writeFile, rm, copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const appGradlePath = resolve(root, 'android/app/build.gradle');
const rootGradlePath = resolve(root, 'android/build.gradle');
const variablesPath = resolve(root, 'android/variables.gradle');
const manifestPath = resolve(root, 'android/app/src/main/AndroidManifest.xml');
const appJavaDir = resolve(root, 'android/app/src/main/java/com/jufurmajid/code');
const pythonDir = resolve(root, 'android/app/src/main/python');

async function read(path) {
  try { return await readFile(path, 'utf8'); }
  catch (error) { throw new Error('Android project file missing: ' + path + ' (' + error.message + ')'); }
}

let rootGradle = await read(rootGradlePath);
if (!rootGradle.includes('com.chaquo.python:gradle')) {
  if (/dependencies\s*\{/.test(rootGradle)) {
    rootGradle = rootGradle.replace(/dependencies\s*\{/, (match) =>
      match + '\n        classpath "com.chaquo.python:gradle:17.2.0"');
  } else {
    rootGradle = 'buildscript {\n    repositories { google(); mavenCentral() }\n    dependencies { classpath "com.chaquo.python:gradle:17.2.0" }\n}\n' + rootGradle;
  }
  await writeFile(rootGradlePath, rootGradle);
}

let appGradle = await read(appGradlePath);
if (!appGradle.includes("apply plugin: 'com.chaquo.python'")) {
  const androidPlugin = /apply plugin:\s*['"]com\.android\.application['"]/;
  if (androidPlugin.test(appGradle)) {
    appGradle = appGradle.replace(androidPlugin, (match) => match + "\napply plugin: 'com.chaquo.python'");
  } else {
    const pluginsBlock = /plugins\s*\{[\s\S]*?\}/;
    if (pluginsBlock.test(appGradle)) {
      appGradle = appGradle.replace(pluginsBlock, (match) => match + "\napply plugin: 'com.chaquo.python'");
    } else {
      appGradle = "apply plugin: 'com.chaquo.python'\n" + appGradle;
    }
  }
}
if (!/minSdkVersion\s+24/.test(appGradle)) {
  appGradle = appGradle.replace(/defaultConfig\s*\{/, (match) =>
    match + "\n        minSdkVersion 24\n        ndk { abiFilters 'arm64-v8a', 'x86_64' }");
}
if (!appGradle.includes('version = "3.12"')) {
  appGradle += '\n\nchaquopy {\n    defaultConfig {\n        version = "3.12"\n    }\n}\n';
}
await writeFile(appGradlePath, appGradle);

try {
  let variables = await readFile(variablesPath, 'utf8');
  variables = variables.replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 24');
  await writeFile(variablesPath, variables);
} catch { /* App-level minSdkVersion is authoritative. */ }

let manifest = await read(manifestPath);
manifest = manifest.replace(/\s*<uses-permission[^>]*android:name=["']android\.permission\.INTERNET["'][^>]*\/>/g, '');
if (!manifest.includes('xmlns:tools=')) {
  manifest = manifest.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ');
}
if (!manifest.includes('tools:node="remove"') || !manifest.includes('android.permission.INTERNET')) {
  manifest = manifest.replace(/<manifest[^>]*>/, (tag) =>
    tag + '\n    <uses-permission android:name="android.permission.INTERNET" tools:node="remove" />');
}
await writeFile(manifestPath, manifest);

await mkdir(appJavaDir, { recursive: true });
await mkdir(pythonDir, { recursive: true });
await copyFile(resolve(root, 'python/code_runner.py'), resolve(pythonDir, 'code_runner.py'));
await copyFile(resolve(root, 'android-template/MainActivity.java'), resolve(appJavaDir, 'MainActivity.java'));
await copyFile(resolve(root, 'android-template/NativePythonPlugin.java'), resolve(appJavaDir, 'NativePythonPlugin.java'));
await rm(resolve(root, 'public/pyodide'), { recursive: true, force: true });

console.log('Configured embedded CPython 3.12 (Chaquopy 17.2.0), ARM64 + x86_64, offline manifest and native bridge.');
