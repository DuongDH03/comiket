// Tiny polyfills for the iOS/Safari 15.0 floor (D18). Imported first by main.tsx,
// before any module that runs code at import time. Keep this list short: the
// build target lowers syntax, and scripts/compat-audit.mjs flags any other
// newer API in the bundle. tsconfig.app.json pins `lib` to ES2021 so TypeScript
// rejects newer built-ins in src; the declarations below re-allow what is
// polyfilled here.

declare global {
  interface Array<T> {
    at(index: number): T | undefined
  }
  interface ReadonlyArray<T> {
    at(index: number): T | undefined
  }
  interface String {
    at(index: number): string | undefined
  }
}

// Array/String.prototype.at: Safari 15.4.
function at<T>(this: ArrayLike<T>, index: number): T | undefined {
  const n = Math.trunc(index) || 0
  const i = n < 0 ? this.length + n : n
  return i < 0 || i >= this.length ? undefined : this[i]
}
for (const proto of [Array.prototype, String.prototype]) {
  if (!('at' in proto)) Object.defineProperty(proto, 'at', { value: at, writable: true, configurable: true })
}

export {}
