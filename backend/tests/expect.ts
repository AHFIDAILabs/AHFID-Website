import assert from 'node:assert/strict';

/** Minimal assertion helper so tests read naturally without a heavy framework. */
export function expect<T>(actual: T) {
  const api = {
    toBe: (v: unknown) => assert.strictEqual(actual, v),
    toBeNull: () => assert.strictEqual(actual, null),
    toBeUndefined: () => assert.strictEqual(actual, undefined),
    toBeTruthy: () => assert.ok(actual),
    toHaveLength: (n: number) => assert.strictEqual((actual as unknown as { length: number }).length, n),
    toBeGreaterThan: (n: number) => assert.ok((actual as unknown as number) > n, `${String(actual)} is not > ${n}`),
    toMatch: (re: RegExp) => assert.match(String(actual), re),
    not: {
      toMatch: (re: RegExp) => assert.doesNotMatch(String(actual), re),
    },
  };
  return api;
}
