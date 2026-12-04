if (typeof globalThis.Promise.withResolvers !== 'function') {
  Object.defineProperty(globalThis.Promise, 'withResolvers', {
    configurable: true,
    writable: true,
    value: function withResolvers() {
      let resolve;
      let reject;
      const promise = new this((resolvePromise, rejectPromise) => {
        resolve = resolvePromise;
        reject = rejectPromise;
      });
      return { promise, resolve, reject };
    },
  });
}

if (typeof globalThis.Uint8Array.prototype.toHex !== 'function') {
  const digits = '0123456789abcdef';
  Object.defineProperty(globalThis.Uint8Array.prototype, 'toHex', {
    configurable: true,
    writable: true,
    value: function toHex() {
      let hex = '';
      for (let index = 0; index < this.length; index += 1) {
        const byte = this[index];
        hex += digits[byte >> 4] + digits[byte & 15];
      }
      return hex;
    },
  });
}

if (typeof globalThis.URL.parse !== 'function') {
  Object.defineProperty(globalThis.URL, 'parse', {
    configurable: true,
    writable: true,
    value: function parse(url, base) {
      try {
        return new globalThis.URL(url, base);
      } catch {
        return null;
      }
    },
  });
}
