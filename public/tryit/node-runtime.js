/*
 * Code Book — "Try it Yourself" for Node.js.
 *
 * A small imitation of Node.js that runs in the browser (inside the Try-it iframe).
 * It is NOT real Node.js:
 *   - files live in memory (a few sample files are created for every run),
 *   - http servers receive simulated test requests instead of real ones,
 *   - npm packages are not available, except a small built-in imitation of Express,
 *   - some modules (child_process, net, worker_threads, ...) are missing.
 *
 * API:  CodeBookNode.prepare(source, ts?) -> program   (split files, read directives, ESM -> CommonJS)
 *       CodeBookNode.run(program, { send, prompt }) -> Promise   (resolves when the program is idle)
 *       CodeBookNode.uncaught(error)                  (the host reports unhandled rejections here)
 * send(type, text): type is 'log' | 'warn' | 'error' | 'http' | 'note'.
 *
 * Used by components/try-it.tsx; plain JavaScript so it can also be tested in Node's vm.
 */
(function (global) {
  'use strict';

  const NODE_VERSION = '24.11.0';
  const HOME = '/home/student';
  const INSPECT = Symbol.for('nodejs.util.inspect.custom');

  /* =========================== util.inspect / util.format =========================== */

  const isIdent = (k) => /^[A-Za-z_$][\w$]*$/.test(k);
  const quote = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";

  function inspect(value, opts) {
    const depth = opts && opts.depth !== undefined ? (opts.depth === null ? Infinity : opts.depth) : 2;
    return fmt(value, 0, [], depth);
  }

  function fmt(v, depth, seen, maxDepth) {
    if (v === null) return 'null';
    if (v === undefined) return 'undefined';
    const t = typeof v;
    if (t === 'string') return quote(v);
    if (t === 'number') return Object.is(v, -0) ? '-0' : String(v);
    if (t === 'bigint') return v + 'n';
    if (t === 'boolean') return String(v);
    if (t === 'symbol') return v.toString();
    if (t === 'function') {
      let src = '';
      try { src = Function.prototype.toString.call(v); } catch (e) { /* ignore */ }
      if (/^class[\s{]/.test(src)) return '[class ' + (v.name || '(anonymous)') + ']';
      return v.name ? '[Function: ' + v.name + ']' : '[Function (anonymous)]';
    }
    if (typeof v[INSPECT] === 'function') return v[INSPECT](maxDepth - depth, {});
    if (v instanceof Error) {
      const s = v.name + ': ' + v.message;
      return depth === 0 ? s + (v.code ? " { code: '" + v.code + "' }" : '') : '[' + s + ']';
    }
    if (v instanceof Date) return isNaN(v) ? 'Invalid Date' : v.toISOString();
    if (v instanceof RegExp) return String(v);
    if (typeof Promise !== 'undefined' && v instanceof Promise) return 'Promise { <pending> }';
    if (v instanceof WeakMap) return 'WeakMap { <items unknown> }';
    if (v instanceof WeakSet) return 'WeakSet { <items unknown> }';
    if (seen.includes(v)) return '[Circular *1]';

    let parts;
    let open = '{';
    let close = '}';
    let prefix = '';
    const isArr = Array.isArray(v);
    if (depth > maxDepth) {
      if (isArr) return '[Array]';
      const c = Object.getPrototypeOf(v);
      const n = c && c.constructor && c.constructor.name;
      return '[' + (n && n !== 'Object' ? n : 'Object') + ']';
    }
    seen.push(v);
    try {
      if (isArr) {
        open = '[';
        close = ']';
        parts = [];
        for (let i = 0; i < v.length && i < 100; i++) parts.push(i in v ? fmt(v[i], depth + 1, seen, maxDepth) : '<1 empty item>');
        if (v.length > 100) parts.push('... ' + (v.length - 100) + ' more items');
        for (const k of Object.keys(v)) if (!/^\d+$/.test(k)) parts.push(k + ': ' + fmt(v[k], depth + 1, seen, maxDepth));
      } else if (v instanceof Map) {
        prefix = 'Map(' + v.size + ') ';
        parts = [...v].map(([k, x]) => fmt(k, depth + 1, seen, maxDepth) + ' => ' + fmt(x, depth + 1, seen, maxDepth));
      } else if (v instanceof Set) {
        prefix = 'Set(' + v.size + ') ';
        parts = [...v].map((x) => fmt(x, depth + 1, seen, maxDepth));
      } else if (ArrayBuffer.isView(v)) {
        prefix = v.constructor.name + '(' + v.length + ') ';
        open = '[';
        close = ']';
        parts = Array.from(v).slice(0, 100).map(String);
      } else {
        const proto = Object.getPrototypeOf(v);
        if (proto === null) prefix = '[Object: null prototype] ';
        else if (proto.constructor && proto.constructor.name && proto.constructor.name !== 'Object') prefix = proto.constructor.name + ' ';
        parts = Object.keys(v).map((k) => {
          const d = Object.getOwnPropertyDescriptor(v, k);
          const val = d && d.get ? (d.set ? '[Getter/Setter]' : '[Getter]') : fmt(v[k], depth + 1, seen, maxDepth);
          return (isIdent(k) ? k : quote(k)) + ': ' + val;
        });
      }
    } finally {
      seen.pop();
    }
    if (parts.length === 0) return prefix + open + close;
    const oneLine = prefix + open + ' ' + parts.join(', ') + ' ' + close;
    if (oneLine.length <= 72 && !parts.some((p) => p.includes('\n'))) return oneLine;
    return prefix + open + '\n' + parts.map((p) => '  ' + p.replace(/\n/g, '\n  ')).join(',\n') + '\n' + close;
  }

  function format(...args) {
    let i = 0;
    let out = '';
    if (typeof args[0] === 'string') {
      const f = args[0];
      i = 1;
      out = f.replace(/%([sdifjoOc%])/g, (m, c) => {
        if (c === '%') return '%';
        if (i >= args.length) return m;
        const a = args[i++];
        switch (c) {
          case 's':
            return typeof a === 'string' ? a : typeof a === 'bigint' ? a + 'n' : a !== null && typeof a === 'object' ? inspect(a, { depth: 1 }) : String(a);
          case 'd':
            return typeof a === 'bigint' ? a + 'n' : a !== null && typeof a === 'object' ? 'NaN' : String(Number(a));
          case 'i':
            return typeof a === 'bigint' ? a + 'n' : String(parseInt(a, 10));
          case 'f':
            return String(parseFloat(a));
          case 'j':
            try { return JSON.stringify(a); } catch (e) { return '[Circular]'; }
          case 'c':
            return '';
          default:
            return inspect(a, { depth: 4 });
        }
      });
    }
    for (; i < args.length; i++) {
      const a = args[i];
      out += (out || i > 0 ? ' ' : '') + (typeof a === 'string' ? a : inspect(a));
    }
    return out;
  }

  /* =========================== EventEmitter =========================== */

  const store = new WeakMap();
  const listenersOf = (em) => {
    let m = store.get(em);
    if (!m) store.set(em, (m = new Map()));
    return m;
  };

  class EventEmitter {
    on(name, fn) { return this.addListener(name, fn); }
    addListener(name, fn) {
      if (typeof fn !== 'function') throw new TypeError('The "listener" argument must be of type function');
      const m = listenersOf(this);
      if (!m.has(name)) m.set(name, []);
      m.get(name).push(fn);
      return this;
    }
    prependListener(name, fn) {
      const m = listenersOf(this);
      if (!m.has(name)) m.set(name, []);
      m.get(name).unshift(fn);
      return this;
    }
    once(name, fn) {
      const self = this;
      function wrapper(...args) {
        self.removeListener(name, wrapper);
        return fn.apply(self, args);
      }
      wrapper.listener = fn;
      return this.on(name, wrapper);
    }
    prependOnceListener(name, fn) {
      const self = this;
      function wrapper(...args) {
        self.removeListener(name, wrapper);
        return fn.apply(self, args);
      }
      wrapper.listener = fn;
      return this.prependListener(name, wrapper);
    }
    off(name, fn) { return this.removeListener(name, fn); }
    removeListener(name, fn) {
      const list = listenersOf(this).get(name);
      if (!list) return this;
      const i = list.findIndex((l) => l === fn || l.listener === fn);
      if (i >= 0) list.splice(i, 1);
      return this;
    }
    removeAllListeners(name) {
      if (name === undefined) listenersOf(this).clear();
      else listenersOf(this).delete(name);
      return this;
    }
    emit(name, ...args) {
      const list = listenersOf(this).get(name);
      if (!list || list.length === 0) {
        if (name === 'error') {
          const e = args[0];
          throw e instanceof Error ? e : new Error('Unhandled error. (' + inspect(e) + ')');
        }
        return false;
      }
      for (const fn of [...list]) fn.apply(this, args);
      return true;
    }
    listenerCount(name) { return (listenersOf(this).get(name) || []).length; }
    listeners(name) { return (listenersOf(this).get(name) || []).map((l) => l.listener || l); }
    rawListeners(name) { return [...(listenersOf(this).get(name) || [])]; }
    eventNames() { return [...listenersOf(this).keys()].filter((k) => listenersOf(this).get(k).length); }
    setMaxListeners() { return this; }
    getMaxListeners() { return EventEmitter.defaultMaxListeners; }
  }
  EventEmitter.defaultMaxListeners = 10;
  EventEmitter.EventEmitter = EventEmitter;
  EventEmitter.once = (em, name) =>
    new Promise((resolve, reject) => {
      em.once(name, (...a) => resolve(a));
      if (name !== 'error') em.once('error', reject);
    });

  /* =========================== path (POSIX) =========================== */

  let cwd = '/app';
  const checkPath = (p, name) => {
    if (typeof p !== 'string') throw new TypeError('The "' + (name || 'path') + '" argument must be of type string. Received ' + inspect(p));
  };
  const path = {
    sep: '/',
    delimiter: ':',
    isAbsolute: (p) => (checkPath(p), p.startsWith('/')),
    normalize(p) {
      checkPath(p);
      if (p === '') return '.';
      const abs = p.startsWith('/');
      const trail = p.endsWith('/');
      const out = [];
      for (const s of p.split('/')) {
        if (!s || s === '.') continue;
        if (s === '..') {
          if (out.length && out[out.length - 1] !== '..') out.pop();
          else if (!abs) out.push('..');
        } else out.push(s);
      }
      let r = (abs ? '/' : '') + out.join('/');
      if (!r) r = abs ? '/' : '.';
      if (trail && r !== '/') r += '/';
      return r;
    },
    join(...ps) {
      ps.forEach((p) => checkPath(p));
      const j = ps.filter((x) => x !== '').join('/');
      return j ? path.normalize(j) : '.';
    },
    resolve(...ps) {
      let r = '';
      for (let i = ps.length - 1; i >= -1 && !r.startsWith('/'); i--) {
        const s = i >= 0 ? ps[i] : cwd;
        checkPath(s, 'paths[' + i + ']');
        if (!s) continue;
        r = r ? s + '/' + r : s;
      }
      r = path.normalize(r);
      return r.length > 1 && r.endsWith('/') ? r.slice(0, -1) : r;
    },
    dirname(p) {
      checkPath(p);
      if (!p) return '.';
      const t = p.replace(/\/+$/, '') || '/';
      if (t === '/') return '/';
      const i = t.lastIndexOf('/');
      if (i === -1) return '.';
      return i === 0 ? '/' : t.slice(0, i);
    },
    basename(p, ext) {
      checkPath(p);
      const t = p.replace(/\/+$/, '');
      let b = t.slice(t.lastIndexOf('/') + 1);
      if (ext && b.endsWith(ext) && b !== ext) b = b.slice(0, -ext.length);
      return b;
    },
    extname(p) {
      const b = path.basename(p);
      const i = b.lastIndexOf('.');
      return i <= 0 ? '' : b.slice(i);
    },
    parse(p) {
      checkPath(p);
      const root = p.startsWith('/') ? '/' : '';
      const base = path.basename(p);
      const ext = path.extname(p);
      let dir = path.dirname(p);
      if (dir === '.' && !p.includes('/')) dir = '';
      return { root, dir, base, ext, name: ext ? base.slice(0, -ext.length) : base };
    },
    format(o) {
      const dir = o.dir || o.root || '';
      const base = o.base || (o.name || '') + (o.ext ? (o.ext.startsWith('.') ? '' : '.') + o.ext : '');
      if (!dir) return base;
      return dir === o.root ? dir + base : dir + '/' + base;
    },
    relative(from, to) {
      const f = path.resolve(from).split('/').filter(Boolean);
      const t = path.resolve(to).split('/').filter(Boolean);
      let i = 0;
      while (i < f.length && i < t.length && f[i] === t[i]) i++;
      return [...Array(f.length - i).fill('..'), ...t.slice(i)].join('/');
    },
    toNamespacedPath: (p) => p,
  };
  path.posix = path;

  /* =========================== Buffer =========================== */

  const enc = (e) => String(e || 'utf8').toLowerCase().replace('-', '');
  class Buffer extends Uint8Array {
    static from(v, encoding) {
      if (typeof v === 'string') return Buffer.fromString(v, encoding);
      if (v instanceof ArrayBuffer) return new Buffer(v);
      if (ArrayBuffer.isView(v) || Array.isArray(v)) {
        const b = new Buffer(v.length);
        b.set(v);
        return b;
      }
      if (v && v.type === 'Buffer' && Array.isArray(v.data)) return Buffer.from(v.data);
      throw new TypeError('The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array.');
    }
    static fromString(s, encoding) {
      const e = enc(encoding);
      let bytes;
      if (e === 'hex') {
        bytes = new Uint8Array(s.length >> 1);
        for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(s.substr(i * 2, 2), 16);
      } else if (e === 'base64' || e === 'base64url') {
        let b = s.replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+/]/g, '');
        while (b.length % 4) b += '=';
        const bin = atob(b);
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } else if (e === 'latin1' || e === 'binary' || e === 'ascii') {
        bytes = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i) & 255;
      } else bytes = new TextEncoder().encode(s);
      const b = new Buffer(bytes.length);
      b.set(bytes);
      return b;
    }
    static alloc(n, fill) {
      const b = new Buffer(n);
      if (typeof fill === 'string') {
        const f = Buffer.from(fill);
        for (let i = 0; i < n; i++) b[i] = f[i % f.length];
      } else if (fill) b.fill(fill);
      return b;
    }
    static allocUnsafe(n) { return new Buffer(n); }
    static isBuffer(b) { return b instanceof Buffer; }
    static isEncoding(e) { return ['utf8', 'hex', 'base64', 'base64url', 'latin1', 'binary', 'ascii'].includes(enc(e)); }
    static byteLength(s, e) { return typeof s === 'string' ? Buffer.from(s, e).length : s.byteLength; }
    static concat(list, total) {
      if (total === undefined) total = list.reduce((n, b) => n + b.length, 0);
      const out = new Buffer(total);
      let o = 0;
      for (const b of list) {
        if (o >= total) break;
        out.set(b.subarray(0, Math.min(b.length, total - o)), o);
        o += b.length;
      }
      return out;
    }
    static compare(a, b) {
      for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
      return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
    }
    toString(encoding, start, end) {
      const s = this.subarray(start || 0, end === undefined ? this.length : end);
      const e = enc(encoding);
      if (e === 'hex') return Array.from(s, (x) => x.toString(16).padStart(2, '0')).join('');
      if (e === 'base64' || e === 'base64url') {
        let bin = '';
        for (const x of s) bin += String.fromCharCode(x);
        const r = btoa(bin);
        return e === 'base64' ? r : r.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      }
      if (e === 'latin1' || e === 'binary' || e === 'ascii') {
        let r = '';
        for (const x of s) r += String.fromCharCode(e === 'ascii' ? x & 127 : x);
        return r;
      }
      return new TextDecoder().decode(s);
    }
    toJSON() { return { type: 'Buffer', data: Array.from(this) }; }
    equals(o) { return Buffer.compare(this, o) === 0; }
    compare(o) { return Buffer.compare(this, o); }
    write(str, offset) {
      offset = offset || 0;
      const b = Buffer.from(str);
      const n = Math.min(b.length, this.length - offset);
      this.set(b.subarray(0, n), offset);
      return n;
    }
    slice(s, e) { return this.subarray(s, e); }
    readUInt8(o) { return this[o || 0]; }
    [INSPECT]() {
      const hex = Array.from(this.subarray(0, 50), (x) => x.toString(16).padStart(2, '0')).join(' ');
      return '<Buffer' + (hex ? ' ' + hex : '') + (this.length > 50 ? ' ... ' + (this.length - 50) + ' more bytes' : '') + '>';
    }
  }

  /* =========================== crypto (SHA-256, HMAC, random) =========================== */

  function sha256(data) {
    const K = [];
    const H = [];
    const frac = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
    for (let n = 2, c = 0; c < 64; n++) {
      let prime = true;
      for (let i = 2; i * i <= n; i++) if (n % i === 0) { prime = false; break; }
      if (prime) {
        if (c < 8) H[c] = frac(Math.pow(n, 1 / 2));
        K[c] = frac(Math.pow(n, 1 / 3));
        c++;
      }
    }
    const l = data.length;
    const words = new Uint8Array(((l + 9 + 63) >> 6) << 6);
    words.set(data);
    words[l] = 0x80;
    const dv = new DataView(words.buffer);
    const bits = l * 8;
    dv.setUint32(words.length - 4, bits >>> 0);
    dv.setUint32(words.length - 8, Math.floor(bits / 4294967296));
    const W = new Int32Array(64);
    let h = H.slice();
    for (let off = 0; off < words.length; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getInt32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const a = W[i - 15];
        const b = W[i - 2];
        const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
        const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, k] = h;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const t1 = (k + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h = [h[0] + a, h[1] + b, h[2] + c, h[3] + d, h[4] + e, h[5] + f, h[6] + g, h[7] + k].map((x) => x | 0);
    }
    const out = new Buffer(32);
    const odv = new DataView(out.buffer);
    h.forEach((x, i) => odv.setInt32(i * 4, x));
    return out;
  }
  const toBytes = (d, e) => (typeof d === 'string' ? Buffer.from(d, e) : Buffer.from(d));
  function hashObject(update, digestFn) {
    const parts = [];
    const obj = {
      update(d, e) { parts.push(toBytes(d, e)); return obj; },
      digest(e) {
        const out = digestFn(Buffer.concat(parts));
        return e ? out.toString(e) : out;
      },
    };
    return obj;
  }
  const notSupportedHash = (alg) =>
    new Error('Digest method "' + alg + '" is not available in Try it Yourself (only sha256). Run this example on your computer with Node.js.');
  function hmac(key, msg) {
    let k = key.length > 64 ? sha256(key) : key;
    const block = new Buffer(64);
    block.set(k);
    const ipad = block.map((x) => x ^ 0x36);
    const opad = block.map((x) => x ^ 0x5c);
    return sha256(Buffer.concat([opad, sha256(Buffer.concat([ipad, msg]))]));
  }
  const cryptoModule = () => ({
    createHash(alg) {
      if (String(alg).toLowerCase() !== 'sha256') throw notSupportedHash(alg);
      return hashObject(null, sha256);
    },
    createHmac(alg, key) {
      if (String(alg).toLowerCase() !== 'sha256') throw notSupportedHash(alg);
      return hashObject(null, (m) => hmac(toBytes(key), m));
    },
    randomBytes(n) {
      const b = new Buffer(n);
      global.crypto.getRandomValues(b);
      return b;
    },
    randomUUID: () => global.crypto.randomUUID(),
    randomInt(min, max) {
      if (max === undefined) { max = min; min = 0; }
      return min + Math.floor(Math.random() * (max - min));
    },
    getHashes: () => ['sha256'],
    webcrypto: global.crypto,
    subtle: global.crypto && global.crypto.subtle,
  });

  /* =========================== the program run =========================== */

  const EXIT = { exit: true };
  let run = null; // state of the current run

  function makeRun(program, host) {
    const st = {
      host,
      exited: false,
      pending: 0,
      mainDone: false,
      resolve: null,
      servers: new Map(),
      firstServer: null,
      requestsStarted: false,
      cache: new Map(),
      stdoutBuf: '',
      groupIndent: '',
      counts: new Map(),
      timersById: new Map(),
      ticks: [],
      tickScheduled: false,
      immediates: [],
      immediateScheduled: false,
      nextTimer: 1,
    };
    st.send = (type, text) => {
      if (st.exited) return;
      if (type !== 'stdout' && st.stdoutBuf) {
        host.send('log', st.stdoutBuf);
        st.stdoutBuf = '';
      }
      const t = st.groupIndent ? String(text).replace(/^/gm, st.groupIndent) : String(text);
      host.send(type, t);
    };
    return st;
  }

  // Run fn later (real timer), as one tracked "pending" task. Exceptions become uncaught errors.
  function later(fn, ms) {
    const st = run;
    st.pending++;
    return setTimeout(() => {
      st.pending--;
      if (st !== run || st.exited) return;
      st.inIO = true;
      guard(fn);
      st.inIO = false;
      checkIdle();
    }, ms || 0);
  }
  // Runs a callback of the program. Like Node, the process.nextTick queue runs right after it,
  // before any promise callbacks.
  let depth = 0;
  function guard(fn, ...args) {
    if (depth === 0) drainTicks();
    depth++;
    try {
      return fn(...args);
    } catch (e) {
      uncaught(e);
    } finally {
      depth--;
      if (depth === 0) drainTicks();
    }
  }
  function drainTicks() {
    const st = run;
    if (!st) return;
    while (st.ticks.length && !st.exited) {
      const [fn, args] = st.ticks.shift();
      depth++;
      try {
        fn(...args);
      } catch (e) {
        uncaught(e);
      } finally {
        depth--;
      }
    }
  }
  function nextTick(fn, ...args) {
    const st = run;
    st.ticks.push([fn, args]);
    // outside a callback (e.g. inside a promise callback): like Node, run the queue after all
    // promise callbacks have finished (a new task runs only when the microtask queue is empty)
    if (depth === 0 && !st.tickScheduled) {
      st.tickScheduled = true;
      setTimeout(() => {
        st.tickScheduled = false;
        drainTicks();
      }, 0);
    }
  }
  function checkIdle() {
    const st = run;
    // wait two short turns, so the browser can report unhandled promise rejections first (Node does that before exiting)
    const idle = () => st === run && !st.exited && st.mainDone && st.pending === 0;
    setTimeout(() => {
      if (idle()) setTimeout(() => idle() && finish(0), 4);
    }, 0);
  }
  function finish(code) {
    const st = run;
    if (!st || st.exited) return;
    if (st.stdoutBuf) {
      st.host.send('log', st.stdoutBuf);
      st.stdoutBuf = '';
    }
    try {
      st.process.exitCode = st.process.exitCode === undefined ? code : st.process.exitCode;
      st.process.emit('beforeExit', st.process.exitCode);
      st.process.emit('exit', st.process.exitCode);
    } catch (e) { /* ignore errors in exit handlers */ }
    st.exited = true;
    for (const t of st.timersById.values()) clearTimeout(t.handle), clearInterval(t.handle);
    if (st.resolve) st.resolve();
  }
  function uncaught(e) {
    const st = run;
    if (!st || st.exited) return;
    if (e === EXIT) return finish(st.process.exitCode || 0);
    if (st.process.listenerCount('uncaughtException') > 0) {
      try {
        st.process.emit('uncaughtException', e, 'uncaughtException');
        return;
      } catch (e2) {
        e = e2;
      }
    }
    let msg;
    if (e instanceof Error) {
      msg = e.name + ': ' + e.message;
      if (e.code && !e.message.startsWith(e.code)) msg += "  (code: '" + e.code + "')";
    } else msg = 'Uncaught ' + inspect(e);
    st.send('error', msg);
    finish(1);
  }

  /* ---------- timers given to the program (tracked, so we know when it is finished) ---------- */
  function makeTimers(st) {
    function add(kind, fn, ms, args) {
      if (typeof fn !== 'function') throw new TypeError('The "callback" argument must be of type function');
      const id = st.nextTimer++;
      const t = { kind };
      st.pending++;
      const tick = () => {
        if (st.exited || st !== run) return;
        // after an I/O callback Node runs the check phase (immediates) before the timers phase
        if (st.immediates.some((r) => r.fromIO)) flushImmediates();
        if (st.exited) return;
        if (kind === 'timeout' || kind === 'immediate') {
          st.timersById.delete(id);
          st.pending--;
        }
        guard(fn, ...args);
        checkIdle();
      };
      if (kind === 'immediate') {
        t.fn = () => guard(fn, ...args);
        t.id = id;
        t.fromIO = !!st.inIO;
        st.immediates.push(t);
        if (!st.immediateScheduled) {
          st.immediateScheduled = true;
          setTimeout(flushImmediates, 1); // same delay as setTimeout(fn, 0), so due timers run first, as in Node's main module
        }
      } else t.handle = kind === 'interval' ? setInterval(tick, ms || 1) : setTimeout(tick, ms || 1);
      st.timersById.set(id, t);
      const timeout = {
        id,
        ref() { return timeout; },
        unref() { return timeout; },
        hasRef: () => true,
        refresh() { return timeout; },
        [Symbol.toPrimitive]: () => id,
        [INSPECT]: () => 'Timeout { id: ' + id + ' }',
      };
      return timeout;
    }
    function flushImmediates() {
      st.immediateScheduled = false;
      if (st.exited || st !== run) return;
      for (const rec of st.immediates.splice(0)) {
        if (!st.timersById.has(rec.id) || st.exited) continue;
        st.timersById.delete(rec.id);
        st.pending--;
        rec.fn();
      }
      checkIdle();
    }
    function clear(t) {
      if (t === undefined || t === null) return;
      const id = typeof t === 'object' ? t.id : t;
      const rec = st.timersById.get(id);
      if (!rec) return;
      clearTimeout(rec.handle);
      clearInterval(rec.handle);
      st.timersById.delete(id);
      st.pending--;
      checkIdle();
    }
    const timers = {
      setTimeout: (fn, ms, ...a) => add('timeout', fn, ms, a),
      setInterval: (fn, ms, ...a) => add('interval', fn, ms, a),
      setImmediate: (fn, ...a) => add('immediate', fn, 0, a),
      clearTimeout: clear,
      clearInterval: clear,
      clearImmediate: clear,
    };
    timers.setTimeout[Symbol.for('nodejs.util.promisify.custom')] = (ms, v) => new Promise((r) => timers.setTimeout(r, ms, v));
    timers.promises = {
      setTimeout: (ms, v) => new Promise((r) => timers.setTimeout(r, ms, v)),
      setImmediate: (v) => new Promise((r) => timers.setImmediate(r, v)),
    };
    return timers;
  }

  /* ---------- in-memory file system ---------- */
  const SAMPLE_FILES = {
    '/app/notes.txt': 'Hello from Phnom Penh!\nNode.js can read and write files.\n',
    '/app/data.json':
      '{\n  "school": "Code Book",\n  "city": "Phnom Penh",\n  "students": [\n    { "name": "Dara", "age": 20 },\n    { "name": "Sokha", "age": 22 },\n    { "name": "Vanna", "age": 19 }\n  ]\n}\n',
    '/app/students.csv': 'name,age,city\nDara,20,Phnom Penh\nSokha,22,Siem Reap\nVanna,19,Battambang\n',
    '/app/public/index.html':
      '<!DOCTYPE html>\n<html>\n<head><title>Code Book</title></head>\n<body>\n  <h1>Welcome to Code Book</h1>\n  <p>Served by Node.js</p>\n</body>\n</html>\n',
    '/app/public/style.css': 'body { font-family: sans-serif; color: #064e3b; }\n',
    '/app/package.json': '{\n  "name": "my-app",\n  "version": "1.0.0",\n  "main": "index.js"\n}\n',
  };

  function makeFs(st) {
    const files = new Map();
    const dirs = new Set(['/', '/app', '/app/public', '/home', HOME, '/tmp']);
    const now = () => new Date();
    for (const [p, c] of Object.entries(SAMPLE_FILES)) files.set(p, { data: Buffer.from(c), mtime: now(), birthtime: now() });

    const abs = (p) => {
      if (p instanceof URL) p = p.pathname;
      if (p instanceof Uint8Array) p = Buffer.from(p).toString();
      if (typeof p !== 'string') throw new TypeError('The "path" argument must be of type string or an instance of Buffer or URL. Received ' + inspect(p));
      return path.resolve(p);
    };
    const ERR = {
      ENOENT: [-2, 'no such file or directory'],
      EEXIST: [-17, 'file already exists'],
      ENOTDIR: [-20, 'not a directory'],
      EISDIR: [-21, 'illegal operation on a directory'],
      ENOTEMPTY: [-39, 'directory not empty'],
    };
    const err = (code, syscall, p, dest) => {
      const e = new Error(code + ': ' + ERR[code][1] + ', ' + syscall + " '" + p + "'" + (dest ? " -> '" + dest + "'" : ''));
      e.errno = ERR[code][0];
      e.code = code;
      e.syscall = syscall;
      e.path = String(p);
      if (dest) e.dest = dest;
      return e;
    };
    const encOf = (o) => (typeof o === 'string' ? o : o && o.encoding);
    const toBuf = (d, e) => (d instanceof Uint8Array ? Buffer.from(d) : Buffer.from(String(d), e));
    const parentOk = (a, sys, orig) => {
      const d = path.dirname(a);
      if (files.has(d)) throw err('ENOTDIR', sys, orig);
      if (!dirs.has(d)) throw err('ENOENT', sys, orig);
    };
    const output = (buf, o) => {
      const e = encOf(o);
      return e ? buf.toString(e) : Buffer.from(buf);
    };
    const childrenOf = (a) => {
      const pre = a === '/' ? '/' : a + '/';
      const names = new Set();
      for (const k of [...files.keys(), ...dirs]) if (k !== a && k.startsWith(pre)) names.add(k.slice(pre.length).split('/')[0]);
      return [...names].sort();
    };
    const removeTree = (a) => {
      const pre = a + '/';
      for (const k of [...files.keys()]) if (k.startsWith(pre)) files.delete(k);
      for (const k of [...dirs]) if (k === a || k.startsWith(pre)) dirs.delete(k);
    };
    const stats = (f, isDir) => {
      const t = f ? f.mtime : new Date(Date.now() - 86400000);
      return {
        size: f ? f.data.length : 4096,
        mode: isDir ? 16877 : 33188,
        uid: 1000,
        gid: 1000,
        mtime: t,
        mtimeMs: +t,
        ctime: t,
        atime: t,
        birthtime: f ? f.birthtime : t,
        isFile: () => !isDir,
        isDirectory: () => isDir,
        isSymbolicLink: () => false,
      };
    };
    const dirent = (name, parent, isDir) => ({
      name,
      parentPath: parent,
      isFile: () => !isDir,
      isDirectory: () => isDir,
      isSymbolicLink: () => false,
      [INSPECT]: () => 'Dirent { name: ' + quote(name) + ", parentPath: '" + parent + "' }",
    });

    const sync = {
      readFileSync(p, o) {
        const a = abs(p);
        if (dirs.has(a)) throw err('EISDIR', 'read', p);
        const f = files.get(a);
        if (!f) throw err('ENOENT', 'open', p);
        return output(f.data, o);
      },
      writeFileSync(p, d, o) {
        const a = abs(p);
        if (dirs.has(a)) throw err('EISDIR', 'open', p);
        parentOk(a, 'open', p);
        const flag = o && typeof o === 'object' ? o.flag : undefined;
        if (flag === 'a') return sync.appendFileSync(p, d, o);
        if (flag === 'wx' && files.has(a)) throw err('EEXIST', 'open', p);
        const old = files.get(a);
        files.set(a, { data: toBuf(d, encOf(o)), mtime: now(), birthtime: old ? old.birthtime : now() });
      },
      appendFileSync(p, d, o) {
        const a = abs(p);
        const f = files.get(a);
        if (!f) return sync.writeFileSync(p, d, typeof o === 'object' ? { ...o, flag: 'w' } : o);
        f.data = Buffer.concat([f.data, toBuf(d, encOf(o))]);
        f.mtime = now();
      },
      existsSync(p) {
        try {
          const a = abs(p);
          return files.has(a) || dirs.has(a);
        } catch (e) {
          return false;
        }
      },
      accessSync(p) {
        if (!sync.existsSync(p)) throw err('ENOENT', 'access', p);
      },
      mkdirSync(p, o) {
        const a = abs(p);
        const recursive = o && o.recursive;
        if (files.has(a) || dirs.has(a)) {
          if (recursive && dirs.has(a)) return undefined;
          throw err('EEXIST', 'mkdir', p);
        }
        if (recursive) {
          let cur = '';
          let first;
          for (const s of a.split('/').filter(Boolean)) {
            cur += '/' + s;
            if (files.has(cur)) throw err('ENOTDIR', 'mkdir', p);
            if (!dirs.has(cur)) {
              dirs.add(cur);
              if (!first) first = cur;
            }
          }
          return first;
        }
        parentOk(a, 'mkdir', p);
        dirs.add(a);
        return undefined;
      },
      readdirSync(p, o) {
        const a = abs(p === undefined ? '.' : p);
        if (!dirs.has(a)) throw err(files.has(a) ? 'ENOTDIR' : 'ENOENT', 'scandir', p);
        const names = childrenOf(a);
        if (o && o.withFileTypes) return names.map((n) => dirent(n, a, dirs.has((a === '/' ? '' : a) + '/' + n)));
        return names;
      },
      statSync(p) {
        const a = abs(p);
        const f = files.get(a);
        if (!f && !dirs.has(a)) throw err('ENOENT', 'stat', p);
        return stats(f, dirs.has(a));
      },
      lstatSync(p) {
        return sync.statSync(p);
      },
      unlinkSync(p) {
        const a = abs(p);
        if (dirs.has(a)) throw err('EISDIR', 'unlink', p);
        if (!files.delete(a)) throw err('ENOENT', 'unlink', p);
      },
      rmdirSync(p, o) {
        const a = abs(p);
        if (files.has(a)) throw err('ENOTDIR', 'rmdir', p);
        if (!dirs.has(a)) throw err('ENOENT', 'rmdir', p);
        if (childrenOf(a).length && !(o && o.recursive)) throw err('ENOTEMPTY', 'rmdir', p);
        removeTree(a);
      },
      rmSync(p, o) {
        o = o || {};
        const a = abs(p);
        if (files.has(a)) return void files.delete(a);
        if (dirs.has(a)) {
          if (!o.recursive) {
            const e = new Error('Path is a directory: rm returned EISDIR (is a directory) ' + p);
            e.code = 'ERR_FS_EISDIR';
            throw e;
          }
          return removeTree(a);
        }
        if (!o.force) throw err('ENOENT', 'lstat', p);
      },
      renameSync(from, to) {
        const a = abs(from);
        const b = abs(to);
        if (files.has(a)) {
          parentOk(b, 'rename', from);
          files.set(b, files.get(a));
          files.delete(a);
        } else if (dirs.has(a)) {
          parentOk(b, 'rename', from);
          const pre = a + '/';
          for (const k of [...files.keys()]) if (k.startsWith(pre)) files.set(b + k.slice(a.length), files.get(k)), files.delete(k);
          for (const k of [...dirs]) if (k === a || k.startsWith(pre)) dirs.add(b + k.slice(a.length)), dirs.delete(k);
        } else throw err('ENOENT', 'rename', from, to);
      },
      copyFileSync(from, to) {
        const f = files.get(abs(from));
        if (!f) throw err('ENOENT', 'copyfile', from, to);
        sync.writeFileSync(to, f.data);
      },
      cpSync(from, to) {
        sync.copyFileSync(from, to);
      },
    };

    const fs = { ...sync, constants: { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1 } };
    const promises = { constants: fs.constants };
    for (const name of Object.keys(sync)) {
      const base = name.slice(0, -4);
      fs[base] = (...args) => {
        const cb = typeof args[args.length - 1] === 'function' ? args.pop() : null;
        if (!cb) throw new TypeError('The "cb" argument must be of type function. Received undefined');
        later(() => {
          let r;
          try {
            r = sync[name](...args);
          } catch (e) {
            return cb(e);
          }
          if (name === 'existsSync') return cb(r);
          cb(null, r);
        }, 1);
      };
      if (name !== 'existsSync')
        promises[base] = (...args) =>
          new Promise((resolve, reject) =>
            later(() => {
              try {
                resolve(sync[name](...args));
              } catch (e) {
                reject(e);
              }
            }, 1),
          );
    }
    fs.promises = promises;

    // ---- streams ----
    fs.createReadStream = (p, o) => {
      const s = new Readable();
      const encoding = encOf(o);
      if (encoding) s.setEncoding(encoding);
      s.path = p;
      const size = (o && o.highWaterMark) || 65536;
      later(() => {
        let data;
        try {
          data = sync.readFileSync(p);
        } catch (e) {
          s.destroy(e);
          return;
        }
        s.emit('open', 3);
        s.emit('ready');
        for (let i = 0; i < data.length; i += size) s.push(data.subarray(i, i + size));
        s.push(null);
      });
      return s;
    };
    fs.createWriteStream = (p, o) => {
      const append = o && o.flags === 'a';
      if (!append || !sync.existsSync(p)) sync.writeFileSync(p, '');
      const w = new Writable({
        write(chunk, e, cb) {
          sync.appendFileSync(p, chunk);
          cb();
        },
      });
      w.path = p;
      return w;
    };
    st.fsFiles = files;
    return fs;
  }

  /* ---------- streams (a small subset) ---------- */
  class Readable extends EventEmitter {
    constructor(opts) {
      super();
      this._buf = [];
      this._ended = false;
      this._flowing = false;
      this._encoding = null;
      this.readable = true;
      this.destroyed = false;
      this._objectMode = !!(opts && opts.objectMode);
      if (opts && opts.read) this._read = opts.read.bind(this);
    }
    _read() {}
    setEncoding(e) {
      this._encoding = e;
      return this;
    }
    on(name, fn) {
      super.on(name, fn);
      if (name === 'data' && !this._flowing) this.resume();
      return this;
    }
    push(chunk) {
      if (chunk === null) {
        this._ended = true;
      } else {
        if (!this._objectMode && typeof chunk === 'string') chunk = Buffer.from(chunk);
        this._buf.push(chunk);
      }
      if (this._flowing) this._flush();
      return true;
    }
    _flush() {
      if (this._flushing) return;
      this._flushing = true;
      later(() => {
        this._flushing = false;
        while (this._flowing && this._buf.length) {
          let c = this._buf.shift();
          if (this._encoding && c instanceof Uint8Array) c = Buffer.from(c).toString(this._encoding);
          this.emit('data', c);
        }
        if (this._ended && !this._buf.length && !this._endEmitted) {
          this._endEmitted = true;
          this.readable = false;
          this.emit('end');
          this.emit('close');
        }
      });
    }
    resume() {
      this._flowing = true;
      this._read();
      this._flush();
      return this;
    }
    pause() {
      this._flowing = false;
      return this;
    }
    pipe(dest) {
      this.on('data', (c) => dest.write(c));
      this.on('end', () => {
        if (dest.end && !dest._isStdout) dest.end();
      });
      return dest;
    }
    destroy(e) {
      this.destroyed = true;
      if (e) later(() => this.emit('error', e));
      return this;
    }
    async *[Symbol.asyncIterator]() {
      const chunks = [];
      let done = false;
      let error = null;
      let wake = null;
      this.on('data', (c) => { chunks.push(c); if (wake) wake(); });
      this.on('end', () => { done = true; if (wake) wake(); });
      this.on('error', (e) => { error = e; if (wake) wake(); });
      while (true) {
        if (error) throw error;
        if (chunks.length) { yield chunks.shift(); continue; }
        if (done) return;
        await new Promise((r) => (wake = r));
        wake = null;
      }
    }
    static from(iterable, opts) {
      const r = new Readable({ objectMode: true, ...opts });
      (async () => {
        for await (const x of iterable) r.push(x);
        r.push(null);
      })();
      return r;
    }
  }
  class Writable extends EventEmitter {
    constructor(opts) {
      super();
      this._write = (opts && opts.write) || ((c, e, cb) => cb());
      this._final = opts && opts.final;
      this.writable = true;
      this.writableEnded = false;
      this.writableFinished = false;
    }
    write(chunk, encoding, cb) {
      if (typeof encoding === 'function') { cb = encoding; encoding = undefined; }
      if (this.writableEnded) {
        const e = new Error('write after end');
        e.code = 'ERR_STREAM_WRITE_AFTER_END';
        later(() => this.emit('error', e));
        return false;
      }
      this._write.call(this, chunk, encoding || 'utf8', (e) => {
        if (e) later(() => this.emit('error', e));
        if (cb) cb(e);
      });
      return true;
    }
    end(chunk, encoding, cb) {
      if (typeof chunk === 'function') { cb = chunk; chunk = undefined; }
      if (typeof encoding === 'function') { cb = encoding; }
      if (chunk !== undefined && chunk !== null) this.write(chunk);
      if (this.writableEnded) return this;
      this.writableEnded = true;
      const done = () =>
        later(() => {
          this.writableFinished = true;
          this.emit('finish');
          this.emit('close');
          if (cb) cb();
        });
      if (this._final) this._final.call(this, done);
      else done();
      return this;
    }
  }
  class Transform extends Readable {
    constructor(opts) {
      super(opts);
      this._transform = (opts && opts.transform) || ((c, e, cb) => cb(null, c));
      this._flushFn = opts && opts.flush;
      this.writable = true;
    }
    write(chunk, encoding, cb) {
      if (typeof encoding === 'function') { cb = encoding; encoding = undefined; }
      this._transform.call(this, chunk, encoding || 'utf8', (e, out) => {
        if (e) return later(() => this.emit('error', e));
        if (out !== undefined && out !== null) this.push(out);
        if (cb) cb();
      });
      return true;
    }
    end(chunk) {
      if (chunk !== undefined && chunk !== null) this.write(chunk);
      const fin = () => {
        this.push(null);
        later(() => this.emit('finish'));
      };
      if (this._flushFn) this._flushFn.call(this, (e, out) => { if (out != null) this.push(out); fin(); });
      else fin();
      return this;
    }
  }
  function pipeline(...streams) {
    const cb = typeof streams[streams.length - 1] === 'function' ? streams.pop() : null;
    for (let i = 0; i < streams.length - 1; i++) streams[i].pipe(streams[i + 1]);
    const last = streams[streams.length - 1];
    let called = false;
    const done = (e) => {
      if (called) return;
      called = true;
      if (cb) cb(e);
    };
    streams.forEach((s) => s.on('error', done));
    last.on(last instanceof Writable ? 'finish' : 'end', () => done());
    return last;
  }
  const streamModule = () => {
    const m = { Readable, Writable, Transform, PassThrough: Transform, pipeline, Stream: EventEmitter };
    m.promises = { pipeline: (...s) => new Promise((res, rej) => pipeline(...s, (e) => (e ? rej(e) : res()))) };
    return m;
  };

  /* ---------- http (servers get simulated requests) ---------- */
  const STATUS_CODES = {
    200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other',
    304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect', 400: 'Bad Request', 401: 'Unauthorized',
    403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 413: 'Payload Too Large',
    415: 'Unsupported Media Type', 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Internal Server Error',
    501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable',
  };
  const METHODS = ['DELETE', 'GET', 'HEAD', 'OPTIONS', 'PATCH', 'POST', 'PUT'];

  class IncomingMessage extends Readable {
    constructor(method, url, headers, body) {
      super();
      this.method = method;
      this.url = url;
      this.headers = headers;
      this.httpVersion = '1.1';
      this.socket = { remoteAddress: '127.0.0.1', remotePort: 52344 };
      this.connection = this.socket;
      this._body = body || '';
      if (body) this.push(Buffer.from(body));
      this.push(null);
    }
  }
  class ServerResponse extends EventEmitter {
    constructor(req) {
      super();
      this.req = req;
      this.statusCode = 200;
      this.statusMessage = undefined;
      this._headers = {};
      this._chunks = [];
      this.headersSent = false;
      this.writableEnded = false;
      this.finished = false;
      this.locals = {};
    }
    setHeader(n, v) {
      if (this.headersSent) {
        const e = new Error('Cannot set headers after they are sent to the client');
        e.code = 'ERR_HTTP_HEADERS_SENT';
        throw e;
      }
      this._headers[n.toLowerCase()] = [n, v];
      return this;
    }
    getHeader(n) { const h = this._headers[n.toLowerCase()]; return h && h[1]; }
    getHeaders() { const o = {}; for (const k in this._headers) o[k] = this._headers[k][1]; return o; }
    getHeaderNames() { return Object.keys(this._headers); }
    hasHeader(n) { return n.toLowerCase() in this._headers; }
    removeHeader(n) { delete this._headers[n.toLowerCase()]; }
    writeHead(code, msg, headers) {
      if (typeof msg === 'object') { headers = msg; msg = undefined; }
      this.statusCode = code;
      if (msg) this.statusMessage = msg;
      if (headers) {
        const list = Array.isArray(headers) ? headers : Object.entries(headers);
        for (const [k, v] of list) this.setHeader(k, v);
      }
      this.headersSent = true;
      return this;
    }
    write(chunk, encoding, cb) {
      if (typeof encoding === 'function') cb = encoding;
      if (this.writableEnded) {
        const e = new Error('write after end');
        e.code = 'ERR_STREAM_WRITE_AFTER_END';
        throw e;
      }
      this.headersSent = true;
      if (chunk !== undefined && chunk !== null) this._chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : Buffer.from(chunk));
      if (cb) cb();
      return true;
    }
    end(chunk, encoding, cb) {
      if (typeof chunk === 'function') { cb = chunk; chunk = undefined; }
      if (typeof encoding === 'function') cb = encoding;
      if (this.writableEnded) return this;
      if (chunk !== undefined && chunk !== null) this.write(chunk);
      this.writableEnded = this.finished = this.headersSent = true;
      if (this._done) this._done(this);
      later(() => {
        this.emit('finish');
        this.emit('close');
        if (cb) cb();
      });
      return this;
    }
    get body() { return Buffer.concat(this._chunks).toString(); }
  }

  function makeHttp(st, timers) {
    class Server extends EventEmitter {
      constructor(opts, handler) {
        super();
        if (typeof opts === 'function') handler = opts;
        if (handler) this.on('request', handler);
        this.listening = false;
        this._port = null;
      }
      listen(...args) {
        const cb = typeof args[args.length - 1] === 'function' ? args.pop() : null;
        let port = args[0];
        if (port && typeof port === 'object') port = port.port;
        port = port === undefined || port === null || Number(port) === 0 ? 3000 : Number(port);
        if (cb) this.once('listening', cb);
        if (st.servers.has(port)) {
          later(() => {
            const e = new Error('listen EADDRINUSE: address already in use :::' + port);
            e.code = 'EADDRINUSE';
            this.emit('error', e);
          });
          return this;
        }
        st.servers.set(port, this);
        this._port = port;
        this.listening = true;
        later(() => {
          this.emit('listening');
          if (!st.firstServer) {
            st.firstServer = this;
            startRequests(st, this);
          }
        });
        return this;
      }
      address() { return this.listening ? { address: '::', family: 'IPv6', port: this._port } : null; }
      close(cb) {
        if (this.listening) {
          st.servers.delete(this._port);
          this.listening = false;
        }
        later(() => {
          this.emit('close');
          if (cb) cb();
        });
        return this;
      }
      _handle(method, url, headers, body) {
        return new Promise((resolve) => {
          const req = new IncomingMessage(method, url, headers, body);
          const res = new ServerResponse(req);
          const timer = setTimeout(() => resolve(null), 3000);
          res._done = () => {
            clearTimeout(timer);
            resolve(res);
          };
          try {
            this.emit('request', req, res);
          } catch (e) {
            clearTimeout(timer);
            resolve({ error: e });
          }
        });
      }
    }
    // client side: requests to our own servers are answered in memory; other URLs use fetch()
    function request(input, opts, cb) {
      if (typeof opts === 'function') { cb = opts; opts = {}; }
      let u;
      if (typeof input === 'string' || input instanceof URL) u = new URL(String(input));
      else {
        opts = input;
        u = new URL('http://' + (opts.hostname || opts.host || 'localhost') + ':' + (opts.port || 80) + (opts.path || '/'));
      }
      opts = opts || {};
      const method = (opts.method || 'GET').toUpperCase();
      const req = new Writable();
      const bodyParts = [];
      req.write = (c) => (bodyParts.push(String(c)), true);
      req.setHeader = () => req;
      req.end = (c) => {
        if (c) bodyParts.push(String(c));
        st.pending++;
        clientFetch(u, method, opts.headers || {}, bodyParts.join(''))
          .then(({ status, headers, body }) => {
            const res = new IncomingMessage(method, u.pathname, headers, body);
            res.statusCode = status;
            res.statusMessage = STATUS_CODES[status] || '';
            if (cb) guard(cb, res);
            req.emit('response', res);
          })
          .catch((e) => {
            if (req.listenerCount('error')) req.emit('error', e);
            else uncaught(e);
          })
          .finally(() => {
            st.pending--;
            checkIdle();
          });
        return req;
      };
      return req;
    }
    const http = {
      createServer: (opts, handler) => new Server(opts, handler),
      Server,
      IncomingMessage,
      ServerResponse,
      STATUS_CODES,
      METHODS,
      request,
      get(input, opts, cb) {
        const r = request(input, opts, cb);
        r.end();
        return r;
      },
    };
    return http;
  }

  async function clientFetch(u, method, headers, body) {
    const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    const port = Number(u.port || (u.protocol === 'https:' ? 443 : 80));
    if (local) {
      const server = run.servers.get(port);
      if (!server) {
        const e = new Error('connect ECONNREFUSED 127.0.0.1:' + port);
        e.code = 'ECONNREFUSED';
        throw e;
      }
      const res = await server._handle(method, u.pathname + u.search, { host: u.host, ...lowerKeys(headers) }, body || '');
      if (!res) throw new Error('The server did not answer in 3 seconds. Did it forget to call res.end()?');
      if (res.error) throw res.error;
      return { status: res.statusCode, headers: res.getHeaders(), body: res.body };
    }
    const r = await realFetch(u.href, { method, headers, body: body || undefined });
    const h = {};
    r.headers.forEach((v, k) => (h[k] = v));
    return { status: r.status, headers: h, body: await r.text() };
  }
  const realFetch = typeof global.fetch === 'function' ? global.fetch.bind(global) : null;
  // headers may be a plain object, a Headers instance or a list of [name, value] pairs
  const lowerKeys = (o) => {
    const r = {};
    if (!o) return r;
    if (typeof o.forEach === 'function' && !Array.isArray(o)) o.forEach((v, k) => (r[k.toLowerCase()] = String(v)));
    else if (Array.isArray(o)) for (const [k, v] of o) r[String(k).toLowerCase()] = String(v);
    else for (const k in o) r[k.toLowerCase()] = String(o[k]);
    return r;
  };
  // fetch() for the program: localhost goes to our in-memory servers
  function makeFetch(st) {
    return async function fetch(input, init) {
      init = init || {};
      const u = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url);
      st.pending++;
      try {
        if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
          const { status, headers, body } = await clientFetch(u, (init.method || 'GET').toUpperCase(), init.headers || {}, init.body);
          return new Response(status === 204 || status === 304 ? null : body, { status, statusText: STATUS_CODES[status] || '', headers });
        }
        if (!realFetch) throw new Error('fetch is not available');
        return await realFetch(input, init);
      } finally {
        st.pending--;
        checkIdle();
      }
    };
  }

  // after the first server starts listening, send it the test requests from the "// request:" lines
  function startRequests(st, server) {
    const list = st.program.requests;
    if (list === 'none') {
      return; // the example talks to its own server (for example with fetch)
    }
    const requests = list.length ? list : [{ method: 'GET', url: '/' }];
    st.pending++;
    (async () => {
      await new Promise((r) => setTimeout(r, 30));
      for (const { method, url, body } of requests) {
        if (st.exited || !server.listening) break;
        const headers = { host: 'localhost:' + server._port, 'user-agent': 'Code Book Try-it', accept: '*/*' };
        if (body) {
          headers['content-type'] = /^\s*[[{]/.test(body) ? 'application/json' : 'application/x-www-form-urlencoded';
          headers['content-length'] = String(Buffer.byteLength(body));
        }
        st.send('http', '▶ ' + method + ' ' + url + (body ? '  ' + body : ''));
        const res = await server._handle(method, url, headers, body);
        await new Promise((r) => setTimeout(r, 5));
        if (st.exited) break;
        if (!res) {
          st.send('error', '◀ No response after 3 seconds. Did you forget to call res.end()?');
          continue;
        }
        if (res.error) {
          uncaught(res.error);
          break;
        }
        const status = res.statusCode;
        const head = ['◀ ' + status + ' ' + (res.statusMessage || STATUS_CODES[status] || '')];
        for (const k in res._headers) head.push('  ' + res._headers[k][0] + ': ' + res._headers[k][1]);
        st.send('http', head.join('\n'));
        const text = method === 'HEAD' ? '' : res.body;
        if (text) st.send('log', text);
      }
      if (!st.exited && server.listening) {
        st.send('note', '(Try it Yourself stopped the server after the test requests.)');
        server.close();
      }
    })()
      .catch(uncaught)
      .finally(() => {
        st.pending--;
        checkIdle();
      });
  }

  /* ---------- a small imitation of Express ---------- */
  const MIME = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  };
  function makeExpress(http, fs) {
    function compile(p, prefix) {
      if (p instanceof RegExp) return { match: (path) => (p.test(path) ? { params: {} } : null), mount: '' };
      const keys = [];
      const src = String(p)
        .replace(/\/+$/, '')
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/:(\w+)/g, (m, k) => (keys.push(k), '([^/]+?)'))
        .replace(/\*(\w*)/g, (m, k) => (keys.push(k || '0'), '(.*)'));
      const re = new RegExp('^' + src + (prefix ? '(?=/|$)' : '/?$'), 'i');
      return {
        mount: prefix ? String(p).replace(/\/+$/, '') : '',
        match(path) {
          const m = re.exec(path);
          if (!m) return null;
          const params = {};
          keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
          return { params };
        },
      };
    }
    function enhance(req, res, app) {
      if (req._enhanced) return;
      req._enhanced = true;
      req.app = res.app = app;
      req.originalUrl = req.url;
      req.baseUrl = '';
      Object.defineProperty(req, 'path', { get() { return this.url.split('?')[0]; }, configurable: true });
      const q = req.url.includes('?') ? req.url.slice(req.url.indexOf('?') + 1) : '';
      req.query = {};
      new URLSearchParams(q).forEach((v, k) => {
        if (k in req.query) req.query[k] = [].concat(req.query[k], v);
        else req.query[k] = v;
      });
      req.params = {};
      req.get = req.header = (h) => req.headers[String(h).toLowerCase()];
      req.hostname = 'localhost';
      req.ip = '127.0.0.1';
      req.protocol = 'http';
      req.secure = false;
      req.is = (t) => (req.headers['content-type'] || '').includes(t.replace(/^\./, ''));
      res.status = (c) => ((res.statusCode = c), res);
      res.set = res.header = (k, v) => {
        if (typeof k === 'object') for (const x in k) res.setHeader(x, k[x]);
        else res.setHeader(k, v);
        return res;
      };
      res.get = (k) => res.getHeader(k);
      res.type = (t) => res.set('Content-Type', MIME['.' + t.replace(/^\./, '')] || (t.includes('/') ? t : 'text/plain; charset=utf-8'));
      res.send = (body) => {
        if (body === undefined || body === null) body = '';
        if (typeof body === 'number') { res.statusCode = body; body = STATUS_CODES[body] || String(body); }
        if (typeof body === 'object' && !(body instanceof Uint8Array)) return res.json(body);
        if (!res.hasHeader('content-type'))
          res.setHeader('Content-Type', body instanceof Uint8Array ? 'application/octet-stream' : 'text/html; charset=utf-8');
        res.end(body);
        return res;
      };
      res.json = (o) => {
        if (!res.hasHeader('content-type')) res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(o));
        return res;
      };
      res.sendStatus = (c) => res.status(c).type('txt').send(STATUS_CODES[c] || String(c));
      res.redirect = (a, b) => {
        const [code, url] = typeof a === 'number' ? [a, b] : [302, a];
        res.statusCode = code;
        res.setHeader('Location', url);
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end((STATUS_CODES[code] || 'Found') + '. Redirecting to ' + url);
        return res;
      };
      res.sendFile = (p, opts, cb) => {
        if (typeof opts === 'function') {
          cb = opts;
          opts = undefined;
        }
        if (opts && opts.root) p = path.join(opts.root, p);
        try {
          const data = fs.readFileSync(p);
          res.setHeader('Content-Type', MIME[path.extname(p)] || 'application/octet-stream');
          res.end(data);
          if (cb) cb();
        } catch (e) {
          e.status = 404;
          if (cb) cb(e);
          else res._next(e);
        }
      };
      res.cookie = (name, value) => {
        const prev = res.getHeader('Set-Cookie');
        const c = name + '=' + encodeURIComponent(typeof value === 'object' ? 'j:' + JSON.stringify(value) : value) + '; Path=/';
        res.setHeader('Set-Cookie', prev ? [].concat(prev, c) : c);
        return res;
      };
      res.clearCookie = (name) => res.cookie(name, '');
      res.render = () => {
        throw new Error('res.render() needs a template engine. Template engines are not available in Try it Yourself.');
      };
    }
    function createRouter(isApp) {
      const stack = [];
      const router = function (req, res, done) {
        router.handle(req, res, done);
      };
      const add = (method, p, handlers, isUse) => {
        if (typeof p === 'function' || Array.isArray(p)) {
          handlers = [p, ...handlers];
          p = '/';
        }
        const c = compile(p, isUse);
        handlers.flat(Infinity).forEach((fn) => stack.push({ method, isUse, fn, ...c }));
        return router;
      };
      router.use = (p, ...h) => add(null, p, h, true);
      router.all = (p, ...h) => add('*', p, h, false);
      for (const m of ['get', 'post', 'put', 'patch', 'delete', 'options', 'head'])
        router[m] = (p, ...h) => {
          if (isApp && m === 'get' && h.length === 0 && typeof p === 'string') return router.settings[p];
          return add(m.toUpperCase(), p, h, false);
        };
      router.route = (p) => {
        const chain = {};
        for (const m of ['get', 'post', 'put', 'patch', 'delete', 'all']) chain[m] = (...h) => (router[m](p, ...h), chain);
        return chain;
      };
      router.handle = (req, res, done) => {
        enhance(req, res, router.app || router);
        let i = 0;
        const next = (err) => {
          if (err === 'route' || err === 'router') err = undefined;
          while (i < stack.length) {
            const layer = stack[i++];
            if (layer.method && layer.method !== '*' && layer.method !== req.method && !(layer.method === 'GET' && req.method === 'HEAD')) continue;
            const m = layer.match(req.path);
            if (!m) continue;
            const isErrHandler = layer.fn.length === 4;
            if (err ? !isErrHandler : isErrHandler) continue;
            if (!layer.isUse) req.params = m.params;
            res._next = next;
            let callNext = next;
            if (layer.isUse && layer.mount) {
              const savedUrl = req.url;
              const savedBase = req.baseUrl;
              req.url = req.url.slice(layer.mount.length) || '/';
              if (!req.url.startsWith('/')) req.url = '/' + req.url;
              req.baseUrl = savedBase + layer.mount;
              callNext = (e) => {
                req.url = savedUrl;
                req.baseUrl = savedBase;
                next(e);
              };
            }
            try {
              const r = err ? layer.fn(err, req, res, callNext) : layer.fn(req, res, callNext);
              if (r && typeof r.then === 'function') r.then(null, callNext);
            } catch (e) {
              callNext(e);
            }
            return;
          }
          if (done) return done(err);
          if (err) {
            run.send('error', err.name + ': ' + err.message);
            if (!res.headersSent) {
              res.statusCode = err.status || err.statusCode || 500;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end('<pre>' + (err.expose || res.statusCode < 500 ? err.message : 'Internal Server Error') + '</pre>');
            }
          } else if (!res.headersSent) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end('<pre>Cannot ' + req.method + ' ' + req.path + '</pre>');
          }
        };
        next();
      };
      return router;
    }
    function express() {
      const app = createRouter(true);
      app.settings = {};
      app.locals = {};
      app.set = (k, v) => ((app.settings[k] = v), app);
      app.enable = (k) => app.set(k, true);
      app.disable = (k) => app.set(k, false);
      app.listen = (...a) => {
        const server = http.createServer((req, res) => app.handle(req, res));
        return server.listen(...a);
      };
      return app;
    }
    const readBody = (req) => req._body || '';
    express.json = () => (req, res, next) => {
      if (req.body === undefined) req.body = {};
      if (!(req.headers['content-type'] || '').includes('json')) return next();
      try {
        req.body = readBody(req) ? JSON.parse(readBody(req)) : {};
        next();
      } catch (e) {
        const err = new Error('Unexpected token in JSON: ' + e.message);
        err.status = 400;
        err.expose = true;
        next(err);
      }
    };
    express.urlencoded = () => (req, res, next) => {
      if (req.body === undefined) req.body = {};
      if ((req.headers['content-type'] || '').includes('urlencoded')) req.body = Object.fromEntries(new URLSearchParams(readBody(req)));
      next();
    };
    express.text = () => (req, res, next) => {
      if (req.body === undefined) req.body = (req.headers['content-type'] || '').startsWith('text/') ? readBody(req) : {};
      next();
    };
    express.static = (root) => (req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      let p = path.join(path.resolve(root), decodeURIComponent(req.path));
      if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
      if (!fs.existsSync(p)) return next();
      res.setHeader('Content-Type', MIME[path.extname(p)] || 'application/octet-stream');
      res.end(fs.readFileSync(p));
    };
    express.Router = () => createRouter(false);
    return express;
  }

  /* ---------- small modules ---------- */
  function makeOs() {
    const cpus = Array.from({ length: 4 }, () => ({
      model: 'Virtual CPU @ 2.40GHz',
      speed: 2400,
      times: { user: 120000, nice: 0, sys: 45000, idle: 900000, irq: 0 },
    }));
    return {
      EOL: '\n',
      platform: () => 'linux',
      type: () => 'Linux',
      arch: () => 'x64',
      release: () => '6.8.0-codebook',
      version: () => '#1 SMP',
      machine: () => 'x86_64',
      hostname: () => 'codebook',
      homedir: () => HOME,
      tmpdir: () => '/tmp',
      cpus: () => cpus,
      availableParallelism: () => 4,
      totalmem: () => 8589934592,
      freemem: () => 3221225472 + Math.floor(Math.random() * 1e8),
      uptime: () => 86400 + Math.floor(performance.now() / 1000),
      loadavg: () => [0.42, 0.35, 0.3],
      networkInterfaces: () => ({ lo: [{ address: '127.0.0.1', family: 'IPv4', internal: true }] }),
      userInfo: () => ({ uid: 1000, gid: 1000, username: 'student', homedir: HOME, shell: '/bin/bash' }),
      endianness: () => 'LE',
      constants: { signals: { SIGINT: 2, SIGTERM: 15 } },
    };
  }

  function makeUtil() {
    const custom = Symbol.for('nodejs.util.promisify.custom');
    const util = {
      format,
      inspect,
      promisify(fn) {
        if (fn[custom]) return fn[custom];
        return (...a) => new Promise((res, rej) => fn(...a, (e, v) => (e ? rej(e) : res(v))));
      },
      callbackify: (fn) => (...a) => {
        const cb = a.pop();
        fn(...a).then((v) => cb(null, v), (e) => cb(e));
      },
      inherits(ctor, superCtor) {
        Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
        Object.setPrototypeOf(ctor, superCtor);
      },
      deprecate(fn, msg) {
        let warned = false;
        return function (...a) {
          if (!warned) {
            warned = true;
            run.send('warn', '(node:4242) DeprecationWarning: ' + msg);
          }
          return fn.apply(this, a);
        };
      },
      isDeepStrictEqual: (a, b) => deepEqual(a, b, true),
      types: {
        isPromise: (v) => v instanceof Promise,
        isDate: (v) => v instanceof Date,
        isRegExp: (v) => v instanceof RegExp,
        isMap: (v) => v instanceof Map,
        isSet: (v) => v instanceof Set,
      },
      styleText: (style, text) => text,
      parseArgs: undefined,
      TextEncoder,
      TextDecoder,
    };
    util.promisify.custom = custom;
    util.inspect.custom = INSPECT;
    return util;
  }

  function deepEqual(a, b, strict) {
    if (strict ? Object.is(a, b) : a == b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
    if (strict && Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    if (a instanceof Date && b instanceof Date) return +a === +b;
    if (a instanceof Map && b instanceof Map) return a.size === b.size && [...a].every(([k, v]) => b.has(k) && deepEqual(v, b.get(k), strict));
    if (a instanceof Set && b instanceof Set) return a.size === b.size && [...a].every((v) => b.has(v));
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k], strict));
  }

  function makeAssert() {
    class AssertionError extends Error {
      constructor(o) {
        super(o.message);
        this.name = 'AssertionError';
        this.code = 'ERR_ASSERTION';
        this.actual = o.actual;
        this.expected = o.expected;
        this.operator = o.operator;
      }
    }
    const fail = (msg, actual, expected, operator, def) => {
      if (msg instanceof Error) throw msg;
      throw new AssertionError({ message: msg || def, actual, expected, operator });
    };
    const assert = (v, msg) => assert.ok(v, msg);
    Object.assign(assert, {
      AssertionError,
      ok: (v, msg) => v || fail(msg, v, true, '==', 'The expression evaluated to a falsy value:\n\n  assert.ok(' + inspect(v) + ')\n'),
      equal: (a, b, msg) => a == b || fail(msg, a, b, '==', inspect(a) + ' == ' + inspect(b)),
      notEqual: (a, b, msg) => a != b || fail(msg, a, b, '!=', inspect(a) + ' != ' + inspect(b)),
      strictEqual: (a, b, msg) =>
        Object.is(a, b) || fail(msg, a, b, 'strictEqual', 'Expected values to be strictly equal:\n\n' + inspect(a) + ' !== ' + inspect(b) + '\n'),
      notStrictEqual: (a, b, msg) => !Object.is(a, b) || fail(msg, a, b, 'notStrictEqual', 'Expected "actual" to be strictly unequal to: ' + inspect(b)),
      deepEqual: (a, b, msg) => deepEqual(a, b, false) || fail(msg, a, b, 'deepEqual', 'Expected values to be loosely deep-equal'),
      deepStrictEqual: (a, b, msg) =>
        deepEqual(a, b, true) || fail(msg, a, b, 'deepStrictEqual', 'Expected values to be strictly deep-equal:\n' + inspect(a) + '\n\nshould equal\n\n' + inspect(b)),
      notDeepStrictEqual: (a, b, msg) => !deepEqual(a, b, true) || fail(msg, a, b, 'notDeepStrictEqual', 'Expected "actual" not to be strictly deep-equal to: ' + inspect(b)),
      throws(fn, expected, msg) {
        try {
          fn();
        } catch (e) {
          if (typeof expected === 'function' && expected.prototype !== undefined && !(e instanceof expected)) throw e;
          if (expected instanceof RegExp && !expected.test(String(e && e.message))) fail(msg, e, expected, 'throws', 'The error message did not match');
          return;
        }
        fail(typeof expected === 'string' ? expected : msg, undefined, expected, 'throws', 'Missing expected exception.');
      },
      async rejects(p, expected, msg) {
        try {
          await (typeof p === 'function' ? p() : p);
        } catch (e) {
          return;
        }
        fail(msg, undefined, expected, 'rejects', 'Missing expected rejection.');
      },
      doesNotThrow(fn) {
        fn();
      },
      match: (s, re, msg) => re.test(s) || fail(msg, s, re, 'match', 'The input did not match the regular expression ' + re + '. Input:\n\n' + inspect(s) + '\n'),
      fail: (msg) => fail(msg, undefined, undefined, 'fail', 'Failed'),
    });
    assert.strict = assert;
    return assert;
  }

  function makeUrl() {
    function parse(str, parseQuery) {
      const relative = !/^[a-z][a-z0-9+.-]*:/i.test(str);
      const u = new URL(str, 'http://localhost');
      const search = u.search || null;
      const q = u.search.slice(1);
      return {
        protocol: relative ? null : u.protocol,
        slashes: relative ? null : true,
        auth: u.username ? u.username + (u.password ? ':' + u.password : '') : null,
        host: relative ? null : u.host,
        port: relative ? null : u.port || null,
        hostname: relative ? null : u.hostname,
        hash: u.hash || null,
        search,
        query: parseQuery ? Object.fromEntries(new URLSearchParams(q)) : q || null,
        pathname: u.pathname,
        path: u.pathname + u.search,
        href: relative ? u.pathname + u.search + u.hash : u.href,
      };
    }
    return {
      URL,
      URLSearchParams,
      parse,
      format: (o) =>
        typeof o === 'string' || o instanceof URL
          ? String(o)
          : (o.protocol ? o.protocol + '//' : '') + (o.host || o.hostname || '') + (o.pathname || '') + (o.search || ''),
      fileURLToPath: (u) => decodeURIComponent(new URL(String(u)).pathname),
      pathToFileURL: (p) => new URL('file://' + path.resolve(p)),
    };
  }

  const querystring = {
    parse(s) {
      const o = {};
      new URLSearchParams(s).forEach((v, k) => {
        if (k in o) o[k] = [].concat(o[k], v);
        else o[k] = v;
      });
      return o;
    },
    stringify(o) {
      const p = new URLSearchParams();
      for (const k in o) [].concat(o[k]).forEach((v) => p.append(k, v));
      return p.toString();
    },
    escape: encodeURIComponent,
    unescape: decodeURIComponent,
  };
  querystring.decode = querystring.parse;
  querystring.encode = querystring.stringify;

  function makeReadline(st) {
    function createInterface() {
      const rl = new EventEmitter();
      let promptText = '> ';
      rl.question = (q, opts, cb) => {
        if (typeof opts === 'function') cb = opts;
        later(() => {
          const answer = st.host.prompt ? st.host.prompt(q) : null;
          st.send('log', q + (answer || ''));
          cb(answer === null || answer === undefined ? '' : String(answer));
        });
      };
      rl.setPrompt = (p) => (promptText = p);
      rl.prompt = () => st.send('log', promptText);
      rl.close = () => later(() => rl.emit('close'));
      rl.write = (s) => st.send('log', s);
      rl[Symbol.asyncIterator] = async function* () {};
      return rl;
    }
    const promises = {
      createInterface() {
        const rl = createInterface();
        const q = rl.question;
        rl.question = (text) => new Promise((resolve) => q(text, resolve));
        return rl;
      },
    };
    return { createInterface, promises };
  }

  function makeProcess(st, program) {
    const p = new EventEmitter();
    const start = performance.now();
    let stdoutTimer = null;
    const stdoutWrite = (s) => {
      st.stdoutBuf += String(s);
      const nl = st.stdoutBuf.lastIndexOf('\n');
      if (nl >= 0) {
        const lines = st.stdoutBuf.slice(0, nl);
        st.stdoutBuf = st.stdoutBuf.slice(nl + 1);
        st.host.send('log', lines);
      }
      if (st.stdoutBuf && !stdoutTimer)
        stdoutTimer = setTimeout(() => {
          stdoutTimer = null;
          if (st.stdoutBuf && !st.exited) {
            st.host.send('log', st.stdoutBuf);
            st.stdoutBuf = '';
          }
        }, 0);
      return true;
    };
    const hrtime = (prev) => {
      const t = performance.now() * 1e6;
      let s = Math.floor(t / 1e9);
      let ns = Math.floor(t % 1e9);
      if (prev) {
        s -= prev[0];
        ns -= prev[1];
        if (ns < 0) { s--; ns += 1e9; }
      }
      return [s, ns];
    };
    hrtime.bigint = () => BigInt(Math.round(performance.now() * 1e6));
    Object.assign(p, {
      argv: ['/usr/local/bin/node', '/app/' + program.main, ...program.args],
      argv0: 'node',
      execArgv: [],
      execPath: '/usr/local/bin/node',
      env: {
        NODE_ENV: 'development',
        USER: 'student',
        HOME,
        PATH: '/usr/local/bin:/usr/bin:/bin',
        LANG: 'en_US.UTF-8',
        PORT: '3000',
        ...program.env,
      },
      version: 'v' + NODE_VERSION,
      versions: { node: NODE_VERSION, v8: '13.6.233.10-node.30', uv: '1.51.0', modules: '137' },
      release: { name: 'node', lts: 'Krypton' },
      platform: 'linux',
      arch: 'x64',
      pid: 4242,
      ppid: 4200,
      title: 'node',
      exitCode: undefined,
      cwd: () => cwd,
      chdir(d) {
        const a = path.resolve(d);
        if (!st.fs.existsSync(a)) throw new Error("ENOENT: no such file or directory, chdir '" + d + "'");
        cwd = a;
      },
      uptime: () => (performance.now() - start) / 1000,
      hrtime,
      memoryUsage: () => ({ rss: 45875200, heapTotal: 12582912, heapUsed: 8126464 + Math.floor(Math.random() * 500000), external: 1572864, arrayBuffers: 10507 }),
      cpuUsage: () => ({ user: 38000, system: 9000 }),
      nextTick,
      exit(code) {
        if (code !== undefined) p.exitCode = code;
        throw EXIT;
      },
      abort() {
        throw EXIT;
      },
      kill() {},
      umask: () => 18,
      emitWarning(msg) {
        st.send('warn', '(node:4242) Warning: ' + (msg instanceof Error ? msg.message : msg));
      },
      stdout: { write: stdoutWrite, isTTY: false, columns: 80, _isStdout: true, on() { return this; }, once() { return this; } },
      stderr: { write: (s) => (st.send('error', String(s).replace(/\n$/, '')), true), isTTY: false, _isStdout: true, on() { return this; } },
      stdin: Object.assign(new EventEmitter(), { isTTY: false, setEncoding() { return this; }, resume() { return this; }, pause() { return this; } }),
    });
    return p;
  }

  function makeConsole(st) {
    const out = (type) => (...a) => st.send(type, format(...a));
    const timers = new Map();
    const c = {
      log: out('log'),
      info: out('log'),
      debug: out('log'),
      warn: out('warn'),
      error: out('error'),
      trace: (...a) => st.send('error', 'Trace: ' + format(...a)),
      dir: (o, opts) => st.send('log', inspect(o, opts)),
      table(data, cols) {
        if (data === null || typeof data !== 'object') return c.log(data);
        const rows = Array.isArray(data) ? data.map((v, i) => [String(i), v]) : Object.entries(data);
        const keys = [];
        let hasValues = false;
        for (const [, v] of rows) {
          if (v !== null && typeof v === 'object') for (const k of Object.keys(v)) { if (!keys.includes(k)) keys.push(k); }
          else hasValues = true;
        }
        const headers = ['(index)', ...(cols || keys), ...(hasValues ? ['Values'] : [])];
        const cell = (v) => (v === undefined ? '' : fmt(v, 1, [], 0));
        const body = rows.map(([i, v]) => [
          i,
          ...(cols || keys).map((k) => (v !== null && typeof v === 'object' && k in v ? cell(v[k]) : '')),
          ...(hasValues ? [v !== null && typeof v === 'object' ? '' : cell(v)] : []),
        ]);
        const w = headers.map((h, i) => Math.max(h.length, ...body.map((r) => r[i].length)) + 2);
        const line = (l, m, r) => l + w.map((n) => '─'.repeat(n)).join(m) + r;
        const row = (r) => '│' + r.map((x, i) => ' ' + x.padEnd(w[i] - 1)).join('│') + '│';
        st.send('log', [line('┌', '┬', '┐'), row(headers), line('├', '┼', '┤'), ...body.map(row), line('└', '┴', '┘')].join('\n'));
      },
      group: (...a) => {
        if (a.length) c.log(...a);
        st.groupIndent += '  ';
      },
      groupEnd: () => {
        st.groupIndent = st.groupIndent.slice(2);
      },
      count(label) {
        label = label === undefined ? 'default' : label;
        const n = (st.counts.get(label) || 0) + 1;
        st.counts.set(label, n);
        c.log(label + ': ' + n);
      },
      countReset: (label) => st.counts.delete(label === undefined ? 'default' : label),
      time: (label) => timers.set(label === undefined ? 'default' : label, performance.now()),
      timeEnd(label) {
        label = label === undefined ? 'default' : label;
        const t = timers.get(label);
        if (t === undefined) return c.warn("(node:4242) Warning: No such label '" + label + "' for console.timeEnd()");
        timers.delete(label);
        c.log(label + ': ' + (performance.now() - t).toFixed(3) + 'ms');
      },
      timeLog(label, ...a) {
        label = label === undefined ? 'default' : label;
        const t = timers.get(label);
        if (t !== undefined) c.log(label + ': ' + (performance.now() - t).toFixed(3) + 'ms', ...a);
      },
      assert: (v, ...a) => {
        if (!v) st.send('error', 'Assertion failed' + (a.length ? ': ' + format(...a) : ''));
      },
      clear() {},
    };
    c.groupCollapsed = c.group;
    return c;
  }

  const UNAVAILABLE = ['child_process', 'cluster', 'dgram', 'dns', 'net', 'tls', 'worker_threads', 'zlib', 'vm', 'v8', 'inspector', 'repl', 'tty', 'sqlite', 'test', 'async_hooks', 'diagnostics_channel', 'wasi'];

  /* ---------- prepare: split files, read directives, convert ES modules to CommonJS ---------- */
  function prepare(source, ts) {
    const files = [];
    let cur = null;
    for (const line of source.replace(/\r\n/g, '\n').split('\n')) {
      const m = line.match(/^\s*\/\/\s*file:\s*(\S+)\s*$/);
      if (m) {
        cur = { name: m[1].replace(/^\.\//, ''), lines: [] };
        files.push(cur);
      } else {
        if (!cur) {
          cur = { name: null, lines: [] };
          files.push(cur);
        }
        cur.lines.push(line);
      }
    }
    const list = files
      .map((f) => ({ name: f.name, content: f.lines.join('\n').replace(/^\n+/, '').replace(/\s+$/, '') + '\n' }))
      .filter((f) => f.name || f.content.trim());
    if (list.length && !list[0].name) list[0].name = list.length > 1 && list.some((f) => f.name === 'index.js') ? 'main.js' : 'index.js';
    const scripts = list.filter((f) => /\.(c|m)?js$/.test(f.name));
    const main = (scripts[scripts.length - 1] || list[list.length - 1] || { name: 'index.js' }).name;

    const requests = [];
    let noRequests = false;
    let args = [];
    const env = {};
    for (const line of source.split('\n')) {
      let m = line.match(/^\s*\/\/\s*request:\s*(none|GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b\s*(\S*)\s*(.*)$/i);
      if (m) {
        if (m[1].toLowerCase() === 'none') noRequests = true;
        else requests.push({ method: m[1].toUpperCase(), url: m[2] || '/', body: m[3].trim() || undefined });
        continue;
      }
      m = line.match(/^\s*\/\/\s*args:\s*(.*)$/);
      if (m) args = (m[1].match(/"[^"]*"|'[^']*'|\S+/g) || []).map((a) => a.replace(/^["']|["']$/g, ''));
      m = line.match(/^\s*\/\/\s*env:\s*(\w+)=(.*)$/);
      if (m) env[m[1]] = m[2].trim();
    }

    const compiled = {};
    let needsTs = false;
    for (const f of list) {
      if (!/\.(c|m)?js$/.test(f.name)) continue;
      const isEsm = /^\s*(import\s*[\w{*'"]|import\s*\(|export\s)/m.test(f.content) || /\bimport\.meta\b/.test(f.content);
      if (!isEsm) continue;
      if (!ts) {
        needsTs = true;
        continue;
      }
      const src = f.content
        .replace(/import\.meta\.url/g, '__importMetaUrl')
        .replace(/import\.meta\.dirname/g, '__dirname')
        .replace(/import\.meta\.filename/g, '__filename');
      compiled[f.name] = ts.transpileModule(src, {
        fileName: f.name.replace(/\.(c|m)js$/, '.js'),
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, allowJs: true },
      }).outputText;
    }
    return { files: list, main, compiled, requests: noRequests ? 'none' : requests, args, env, needsTs };
  }

  /* ---------- run ---------- */
  function runProgram(program, host) {
    cwd = '/app';
    const st = makeRun(program, host);
    st.program = program;
    run = st;
    const timers = makeTimers(st);
    const fs = makeFs(st);
    st.fs = fs;
    for (const f of program.files) {
      const a = path.resolve(f.name);
      fs.mkdirSync(path.dirname(a), { recursive: true });
      fs.writeFileSync(a, f.content);
    }
    const proc = makeProcess(st, program);
    st.process = proc;
    const console = makeConsole(st);
    const http = makeHttp(st, timers);
    let express;
    const cache = {};
    const builtins = {
      fs: () => fs,
      'fs/promises': () => fs.promises,
      path: () => path,
      'path/posix': () => path,
      events: () => EventEmitter,
      os: makeOs,
      util: makeUtil,
      'util/types': () => makeUtil().types,
      url: makeUrl,
      querystring: () => querystring,
      buffer: () => ({ Buffer, constants: { MAX_LENGTH: 4294967296 } }),
      crypto: cryptoModule,
      assert: makeAssert,
      'assert/strict': makeAssert,
      timers: () => timers,
      'timers/promises': () => timers.promises,
      stream: streamModule,
      'stream/promises': () => streamModule().promises,
      http: () => http,
      https: () => http,
      readline: () => makeReadline(st),
      'readline/promises': () => makeReadline(st).promises,
      process: () => proc,
      perf_hooks: () => ({ performance }),
      string_decoder: () => ({ StringDecoder: class { constructor(e) { this.e = e; } write(b) { return Buffer.from(b).toString(this.e); } end() { return ''; } } }),
      module: () => ({ createRequire: () => makeRequire('/app') }),
    };
    const fetch = makeFetch(st);
    const npm = {
      express: () => (express = express || makeExpress(http, fs)),
    };

    function makeRequire(dir) {
      const require = (id) => {
        if (typeof id !== 'string') throw new TypeError('The "id" argument must be of type string. Received ' + inspect(id));
        const name = id.startsWith('node:') ? id.slice(5) : id;
        if (builtins[name]) return (cache['builtin:' + name] = cache['builtin:' + name] || builtins[name]());
        if (UNAVAILABLE.includes(name)) {
          const e = new Error(
            "The '" + name + "' module is not available in Try it Yourself, which imitates Node.js in your browser. Run this example on your computer with Node.js.",
          );
          throw e;
        }
        if (/^(\.{1,2})?\//.test(name)) return load(resolveFile(path.resolve(dir, name), id, dir));
        if (npm[name]) return npm[name]();
        const e = new Error(
          "Cannot find module '" + id + "'\nTry it Yourself has no npm packages (only a small built-in Express). Install it on your computer with: npm install " +
            (name.startsWith('@') ? name.split('/').slice(0, 2).join('/') : name.split('/')[0]),
        );
        e.code = 'MODULE_NOT_FOUND';
        throw e;
      };
      require.resolve = (id) => (/^(\.{1,2})?\//.test(id) ? resolveFile(path.resolve(dir, id), id, dir) : id);
      require.cache = cache;
      return require;
    }
    function resolveFile(a, id, dir) {
      for (const c of [a, a + '.js', a + '.cjs', a + '.mjs', a + '.json', a + '/index.js']) if (st.fsFiles.has(c)) return c;
      const e = new Error("Cannot find module '" + id + "'\nRequire stack:\n- " + dir + '/' + program.main);
      e.code = 'MODULE_NOT_FOUND';
      throw e;
    }
    function compile(file, isMain) {
      const rel = path.relative('/app', file);
      const code = program.compiled[rel] !== undefined ? program.compiled[rel] : fs.readFileSync(file, 'utf8');
      const names = ['exports', 'require', 'module', '__filename', '__dirname', '__importMetaUrl', 'process', 'Buffer', 'global', 'console', 'fetch',
        'setTimeout', 'setInterval', 'setImmediate', 'clearTimeout', 'clearInterval', 'clearImmediate'];
      const body = isMain
        ? 'return (async () => {\n' + code + '\n})();'
        : code;
      return new Function(...names, body + '\n//# sourceURL=' + file);
    }
    function load(file) {
      if (cache[file]) return cache[file].exports;
      if (file.endsWith('.json')) {
        const m = { exports: JSON.parse(fs.readFileSync(file, 'utf8')) };
        cache[file] = m;
        return m.exports;
      }
      const module = { exports: {}, id: file, filename: file, loaded: false, children: [], paths: [] };
      cache[file] = module;
      exec(file, module, false);
      module.loaded = true;
      return module.exports;
    }
    function exec(file, module, isMain) {
      const fn = compile(file, isMain);
      const g = global;
      return fn(
        module.exports, makeRequire(path.dirname(file)), module, file, path.dirname(file), 'file://' + file, proc, Buffer, g, console, fetch,
        timers.setTimeout, timers.setInterval, timers.setImmediate, timers.clearTimeout, timers.clearInterval, timers.clearImmediate,
      );
    }

    return new Promise((resolve) => {
      st.resolve = resolve;
      const mainFile = path.resolve(program.main);
      const module = { exports: {}, id: '.', filename: mainFile, loaded: false, children: [], paths: [] };
      cache[mainFile] = module;
      let result;
      depth++;
      try {
        result = exec(mainFile, module, true);
      } catch (e) {
        // a syntax error in the code, found while compiling
        depth--;
        uncaught(e);
        return;
      }
      depth--;
      drainTicks();
      Promise.resolve(result).then(
        () => {
          st.mainDone = true;
          checkIdle();
        },
        (e) => {
          st.mainDone = true;
          uncaught(e);
        },
      );
    });
  }

  global.CodeBookNode = {
    prepare,
    run: runProgram,
    uncaught: (e) => uncaught(e),
    inspect,
    format,
    sha256,
    Buffer,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
