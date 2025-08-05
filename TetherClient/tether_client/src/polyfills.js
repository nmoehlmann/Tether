// Browser polyfills for Node.js modules required by simple-peer
if (typeof global === 'undefined') {
  window.global = window;
}

if (typeof process === 'undefined') {
  window.process = {
    env: {},
    browser: true,
    version: '16.0.0',
    platform: 'browser',
    argv: [],
    title: 'browser',
    pid: 1,
    nextTick: function(callback, ...args) {
      setTimeout(() => callback.apply(null, args), 0);
    },
    exit: function() {
      // Do nothing in browser
    },
    stdout: {
      write: function() { /* no-op */ }
    },
    stderr: {
      write: function() { /* no-op */ }
    }
  };
}

if (typeof Buffer === 'undefined') {
  // Simple Buffer polyfill for basic operations
  window.Buffer = {
    isBuffer: function() { return false; },
    from: function(data) { 
      if (typeof data === 'string') {
        return new TextEncoder().encode(data);
      }
      return data;
    },
    alloc: function(size) {
      return new Uint8Array(size);
    }
  };
}

// Export for use in other modules
export {};
