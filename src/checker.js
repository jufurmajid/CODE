export function normalizeOutput(value) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

export function checkOutput(actual, expected) {
  return normalizeOutput(actual) === normalizeOutput(expected);
}
