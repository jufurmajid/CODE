import { registerPlugin } from '@capacitor/core';

const NativePython = registerPlugin('NativePython');

export async function runPython(code, timeoutMs = 8000) {
  if (typeof code !== 'string' || !code.trim()) {
    return { ok: false, output: '', error: 'اكتب كود Python أولاً.' };
  }
  try {
    const result = await NativePython.run({
      code,
      timeoutMs: Math.min(Math.max(Number(timeoutMs) || 8000, 1000), 15000)
    });
    return {
      ok: Boolean(result?.ok),
      output: String(result?.output ?? ''),
      error: String(result?.error ?? ''),
      timedOut: Boolean(result?.timedOut)
    };
  } catch (error) {
    return {
      ok: false,
      output: '',
      error: error?.message || 'تعذّر الاتصال بمحرك Python الأصلي داخل التطبيق.'
    };
  }
}
