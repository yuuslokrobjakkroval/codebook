'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { Loader2, Play, RotateCcw, X } from 'lucide-react';

type Lang = 'html' | 'js' | 'ts' | 'react' | 'node' | 'python' | 'sql';
export type SqlTable = { columns: string[]; values: unknown[][] };

const text = {
  en: {
    tryIt: 'Try it Yourself »',
    run: 'Run',
    reset: 'Reset',
    close: 'Close',
    code: 'Code',
    result: 'Result',
    output: 'Output',
    loadingPython: 'Loading Python (first run takes a few seconds)…',
    loadingSql: 'Loading the database…',
    loadingTs: 'Loading the TypeScript compiler (first run only)…',
    loadingNode: 'Starting Node.js…',
    noOutput: '(no output)',
    records: 'Number of records',
    rowsAffected: 'row(s) affected',
    noResult: 'The statement ran. It returns no rows.',
  },
  km: {
    tryIt: 'សាកល្បងដោយខ្លួនឯង »',
    run: 'ដំណើរការ',
    reset: 'កំណត់ឡើងវិញ',
    close: 'បិទ',
    code: 'កូដ',
    result: 'លទ្ធផល',
    output: 'លទ្ធផល',
    loadingPython: 'កំពុងផ្ទុក Python (ការដំណើរការលើកដំបូងចំណាយពេលពីរបីវិនាទី)…',
    loadingSql: 'កំពុងផ្ទុកមូលដ្ឋានទិន្នន័យ…',
    loadingTs: 'កំពុងផ្ទុក TypeScript compiler (តែលើកដំបូងប៉ុណ្ណោះ)…',
    loadingNode: 'កំពុងចាប់ផ្តើម Node.js…',
    noOutput: '(គ្មានលទ្ធផល)',
    records: 'ចំនួនជួរ',
    rowsAffected: 'ជួរត្រូវបានប៉ះពាល់',
    noResult: 'Statement បានដំណើរការ។ វាមិនបញ្ចេញជួរណាមួយទេ។',
  },
};

const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/';

/* ---------- Python runtime (loaded once, on demand) ---------- */
type Pyodide = {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (o: { batched: (s: string) => void }) => void;
  setStderr: (o: { batched: (s: string) => void }) => void;
  setStdin: (o: { stdin: () => string | null }) => void;
  loadPackagesFromImports: (code: string) => Promise<unknown>;
};
let pyodidePromise: Promise<Pyodide> | null = null;

function loadPython(): Promise<Pyodide> {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${PYODIDE_URL}pyodide.js`;
    script.onload = async () => {
      try {
        const w = window as unknown as { loadPyodide: (o: { indexURL: string }) => Promise<Pyodide> };
        resolve(await w.loadPyodide({ indexURL: PYODIDE_URL }));
      } catch (e) {
        reject(e);
      }
    };
    script.onerror = () => {
      pyodidePromise = null;
      reject(new Error('Could not load Python. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });
  return pyodidePromise;
}

/* ---------- Scripts from the CDN, each loaded once ---------- */
const scriptPromises = new Map<string, Promise<void>>();
function loadScript(src: string): Promise<void> {
  let p = scriptPromises.get(src);
  if (p) return p;
  p = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromises.delete(src);
      script.remove();
      reject(new Error('Could not load ' + src + '. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });
  scriptPromises.set(src, p);
  return p;
}

type OutputLine = { type: string; text: string; table?: SqlTable };

/* ---------- SQL runtime: SQLite compiled to WebAssembly (sql.js) ---------- */
const SQLJS_URL = 'https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/';
type SqlDb = { run: (sql: string) => void; exec: (sql: string) => SqlTable[]; close: () => void };
type SqlJs = { Database: new () => SqlDb };
let sqlPromise: Promise<SqlJs> | null = null;

function loadSql(): Promise<SqlJs> {
  sqlPromise ??= loadScript(SQLJS_URL + 'sql-wasm.js')
    .then(() => {
      const w = window as unknown as {
        initSqlJs: (o: { locateFile: (f: string) => string }) => Promise<SqlJs>;
      };
      return w.initSqlJs({ locateFile: (file) => SQLJS_URL + file });
    })
    .catch((e) => {
      sqlPromise = null;
      throw e;
    });
  return sqlPromise;
}

/** Run SQL against a fresh copy of the sample database, so edits never leak between runs. */
async function runSql(source: string): Promise<OutputLine[]> {
  const [SQL, { SAMPLE_DB }] = await Promise.all([loadSql(), import('@/lib/sample-db')]);
  const db = new SQL.Database();
  try {
    db.run(SAMPLE_DB);
    const changes = () => Number(db.exec('SELECT total_changes()')[0].values[0][0]);
    const before = changes();
    const results = db.exec(source);
    const affected = changes() - before;
    const lines: OutputLine[] = results.map((table) => ({ type: 'table', text: '', table }));
    if (affected > 0) lines.push({ type: 'affected', text: String(affected) });
    return lines;
  } catch (e) {
    return [{ type: 'error', text: e instanceof Error ? e.message : String(e) }];
  } finally {
    db.close();
  }
}

/* ---------- TypeScript: transpiled in the browser, then run like JavaScript ---------- */
const TS_URL = 'https://cdn.jsdelivr.net/npm/typescript@5.9.3/lib/typescript.js';
type TsDiagnostic = {
  file?: { getLineAndCharacterOfPosition: (p: number) => { line: number; character: number } };
  start?: number;
  messageText: unknown;
};
type TsApi = {
  transpileModule: (
    code: string,
    o: { fileName?: string; compilerOptions: Record<string, unknown>; reportDiagnostics: boolean },
  ) => { outputText: string; diagnostics?: TsDiagnostic[] };
  flattenDiagnosticMessageText: (m: unknown, newLine: string) => string;
  ScriptTarget: { ES2022: number };
  ModuleKind: { ESNext: number };
  ModuleDetectionKind: { Force: number };
  JsxEmit: { React: number };
};
const loadTs = () => loadScript(TS_URL).then(() => (window as unknown as { ts: TsApi }).ts);

async function transpileTs(source: string, jsx = false): Promise<{ js: string; errors: string[] }> {
  const ts = await loadTs();
  const out = ts.transpileModule(source, {
    fileName: jsx ? 'App.tsx' : 'index.ts',
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleDetection: ts.ModuleDetectionKind.Force,
      ...(jsx ? { jsx: ts.JsxEmit.React } : {}),
    },
    reportDiagnostics: true,
  });
  const errors = (out.diagnostics ?? []).map((d) => {
    const msg = ts.flattenDiagnosticMessageText(d.messageText, '\n');
    if (!d.file || d.start === undefined) return msg;
    const { line } = d.file.getLineAndCharacterOfPosition(d.start);
    return `${msg} (line ${line + 1})`;
  });
  return { js: out.outputText, errors };
}

/* ---------- JavaScript runner: sandboxed iframe that reports console output ---------- */
/** Sends console output and errors from inside an iframe to the Try-it panel. */
const CONSOLE_CAPTURE = `<script>
const send = (type, args) => parent.postMessage({ __tryit: true, type, text: args.map(a => {
  if (typeof a === 'string') return a;
  if (a instanceof Error) return a.name + ': ' + a.message;
  try { return JSON.stringify(a, null, 2) ?? String(a); } catch { return String(a); }
}).join(' ') }, '*');
for (const m of ['log', 'info', 'warn', 'error']) {
  const orig = console[m];
  console[m] = (...a) => { send(m, a); orig.apply(console, a); };
}
window.onerror = (msg, src, line) => { send('error', [String(msg) + (line ? ' (line ' + (line - 1) + ')' : '')]); };
<\/script>`;

function jsDocument(code: string, module = false) {
  const safe = code.replace(/<\/script/gi, '<\\/script');
  return `<!DOCTYPE html><html><body>${CONSOLE_CAPTURE}<script${module ? ' type="module"' : ''}>
${safe}
<\/script><script>parent.postMessage({ __tryit: true, type: 'done' }, '*');<\/script></body></html>`;
}

/* ---------- React: JSX compiled with TypeScript, React 19 from esm.sh, rendered live ---------- */
const REACT = 'https://esm.sh/react@19.2.0';
const REACT_DOM = 'https://esm.sh/react-dom@19.2.0';
const reactImportMap = JSON.stringify({
  imports: {
    react: REACT,
    'react-dom': REACT_DOM + '?external=react',
    'react-dom/client': REACT_DOM + '/client?external=react',
  },
});

/** Prepare a React example: add `import React` (classic JSX) and render <App /> if the code doesn't render itself. */
function reactSource(source: string) {
  let src = source;
  if (!/import\s+React\b/.test(src)) src = "import React from 'react';\n" + src;
  if (!/createRoot|hydrateRoot/.test(src) && /\b(function|const|let|class)\s+App\b/.test(src))
    src +=
      "\nimport { createRoot as __createRoot } from 'react-dom/client';\n" +
      "__createRoot(document.getElementById('root')).render(<App />);\n";
  return src;
}

function reactDocument(js: string) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<script type="importmap">${reactImportMap}<\/script>
<style>body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:12px;line-height:1.5;color:#1f2937}button{font:inherit;padding:4px 12px;margin:2px;cursor:pointer}input,select,textarea{font:inherit;padding:4px 6px}</style>
</head><body><div id="root"></div>${CONSOLE_CAPTURE}<script type="module">
${js.replace(/<\/script/gi, '<\\/script')}
<\/script></body></html>`;
}

/* ---------- Node.js: an imitation of Node that runs in the browser (public/tryit/node-runtime.js) ---------- */
const NODE_RUNTIME = '/tryit/node-runtime.js?v=1';
type NodeApi = {
  prepare: (source: string, ts?: unknown) => { needsTs: boolean };
};

let nodeRuntimePromise: Promise<string> | null = null;
function loadNodeRuntime(): Promise<string> {
  nodeRuntimePromise ??= fetch(NODE_RUNTIME)
    .then((r) => {
      if (!r.ok) throw new Error('Could not load the Node.js runtime.');
      return r.text();
    })
    .catch((e) => {
      nodeRuntimePromise = null;
      throw e;
    });
  return nodeRuntimePromise;
}

async function prepareNode(source: string) {
  const runtime = await loadNodeRuntime();
  const w = window as unknown as { CodeBookNode?: NodeApi };
  if (!w.CodeBookNode) {
    const script = document.createElement('script');
    script.textContent = runtime;
    document.head.appendChild(script);
  }
  const api = w.CodeBookNode as NodeApi;
  let program = api.prepare(source);
  if (program.needsTs) program = api.prepare(source, await loadTs()); // ES modules -> CommonJS
  return { program, runtime };
}

/**
 * The runtime is inlined, not loaded with <script src>: the sandboxed iframe has its own origin, and
 * browsers hide errors and promise rejections that come from another origin's scripts.
 */
function nodeDocument({ program, runtime }: { program: unknown; runtime: string }) {
  const json = JSON.stringify(program).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html><body><script>
const send = (type, text) => parent.postMessage({ __tryit: true, type, text }, '*');
window.onerror = (msg) => { send('error', String(msg)); };
<\/script><script>${runtime.replace(/<\/script/gi, '<\\/script')}<\/script><script>
window.addEventListener('unhandledrejection', (e) => { e.preventDefault(); CodeBookNode.uncaught(e.reason); });
CodeBookNode.run(${json}, { send, prompt: (q) => window.prompt(q) }).then(() => send('done', ''));
<\/script></body></html>`;
}

export function TryIt({ lang = 'html', children }: { lang?: Lang; children: ReactNode }) {
  const params = useParams<{ lang?: string }>();
  const t = text[(params?.lang as keyof typeof text) ?? 'en'] ?? text.en;

  const exampleRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [open, setOpen] = useState(false);
  const [original, setOriginal] = useState('');
  const [code, setCode] = useState('');
  const [html, setHtml] = useState('');
  const [output, setOutput] = useState<OutputLine[]>([]);
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (source: string) => {
      if (lang === 'html') {
        setHtml(source);
        return;
      }
      setOutput([]);
      if (lang === 'js') {
        setHtml(jsDocument(source) + `<!-- ${Date.now()} -->`); // reload even if unchanged
        return;
      }
      if (lang === 'ts') {
        setBusy(true);
        try {
          const { js, errors } = await transpileTs(source);
          if (errors.length) {
            setOutput(errors.map((text) => ({ type: 'error', text })));
            setHtml('');
          } else {
            // a fresh document each run, even when the code is unchanged
            setHtml(jsDocument(js, true) + `<!-- ${Date.now()} -->`);
          }
        } catch (e) {
          setOutput([{ type: 'error', text: e instanceof Error ? e.message : String(e) }]);
        } finally {
          setBusy(false);
        }
        return;
      }
      if (lang === 'react' || lang === 'node') {
        setBusy(true);
        try {
          if (lang === 'react') {
            const { js, errors } = await transpileTs(reactSource(source), true);
            if (errors.length) setOutput(errors.map((text) => ({ type: 'error', text })));
            else setHtml(reactDocument(js) + `<!-- ${Date.now()} -->`);
          } else {
            setHtml(nodeDocument(await prepareNode(source)) + `<!-- ${Date.now()} -->`);
          }
        } catch (e) {
          setOutput([{ type: 'error', text: e instanceof Error ? e.message : String(e) }]);
        } finally {
          setBusy(false);
        }
        return;
      }
      if (lang === 'sql') {
        setBusy(true);
        try {
          setOutput(await runSql(source));
        } catch (e) {
          setOutput([{ type: 'error', text: e instanceof Error ? e.message : String(e) }]);
        } finally {
          setBusy(false);
        }
        return;
      }
      // python
      setBusy(true);
      const lines: OutputLine[] = [];
      try {
        const py = await loadPython();
        py.setStdout({ batched: (s) => lines.push({ type: 'log', text: s }) });
        py.setStderr({ batched: (s) => lines.push({ type: 'error', text: s }) });
        py.setStdin({ stdin: () => window.prompt('input()') });
        await py.loadPackagesFromImports(source); // e.g. numpy, pandas
        await py.runPythonAsync(source);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        // keep only the useful end of the Python traceback
        const tb = msg.split('\n').filter(Boolean);
        const start = tb.findIndex((l) => l.includes('File "<exec>"'));
        lines.push({ type: 'error', text: (start >= 0 ? tb.slice(start) : tb.slice(-3)).join('\n') });
      } finally {
        setOutput(lines);
        setBusy(false);
      }
    },
    [lang],
  );

  // receive console output from the JavaScript iframe
  useEffect(() => {
    if (lang === 'html' || lang === 'python' || lang === 'sql' || !open) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow || !e.data?.__tryit) return;
      if (e.data.type === 'done') return;
      setOutput((o) => [...o, { type: e.data.type, text: e.data.text }]);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [lang, open]);

  function openEditor() {
    const pre = exampleRef.current?.querySelector('pre');
    const source = (pre?.innerText ?? '').replace(/\n$/, '');
    setOriginal(source);
    setCode(source);
    setOpen(true);
    void run(source);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const { selectionStart: s, selectionEnd: end } = el;
      const next = code.slice(0, s) + '  ' + code.slice(end);
      setCode(next);
      requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void run(code);
    }
  }

  return (
    <div className="my-6">
      <div ref={exampleRef} className="[&_figure]:my-0">
        {children}
      </div>

      {!open && (
        <button
          type="button"
          onClick={openEditor}
          className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
        >
          {t.tryIt}
        </button>
      )}

      {open && (
        <div data-tryit="panel" className="not-prose mt-3 overflow-hidden rounded-xl border bg-fd-card shadow-sm">
          <div className="flex flex-wrap items-center gap-2 border-b bg-fd-secondary px-3 py-2">
            <button
              type="button"
              onClick={() => run(code)}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
              {t.run}
            </button>
            <button
              type="button"
              onClick={() => {
                setCode(original);
                void run(original);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition hover:bg-fd-accent"
            >
              <RotateCcw className="size-4" />
              {t.reset}
            </button>
            <span className="hidden text-xs text-fd-muted-foreground sm:inline">Ctrl + Enter</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.close}
              className="ml-auto rounded-md p-1.5 transition hover:bg-fd-accent"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid md:grid-cols-2">
            <div className="flex flex-col border-b md:border-r md:border-b-0">
              <div className="px-3 pt-2 text-xs font-medium text-fd-muted-foreground">{t.code}</div>
              <textarea data-tryit="editor"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={onKeyDown}
                spellCheck={false}
                className="min-h-72 flex-1 resize-y bg-transparent p-3 font-mono text-sm leading-relaxed outline-none"
              />
            </div>

            <div className="flex min-h-72 flex-col">
              <div className="px-3 pt-2 text-xs font-medium text-fd-muted-foreground">
                {lang === 'html' || lang === 'react' ? t.result : t.output}
              </div>
              {lang === 'react' ? (
                <>
                  <iframe
                    ref={iframeRef}
                    title={t.result}
                    srcDoc={html}
                    sandbox="allow-scripts allow-modals allow-forms"
                    className="m-3 mt-2 min-h-60 flex-1 rounded-md border bg-white"
                  />
                  {(busy || output.length > 0) && (
                    <pre
                      data-tryit="output"
                      className="m-3 mt-0 max-h-40 overflow-auto rounded-md border bg-fd-background p-2 font-mono text-xs whitespace-pre-wrap"
                    >
                      {busy ? (
                        <span className="text-fd-muted-foreground">{t.loadingTs}</span>
                      ) : (
                        output.map((l, i) => (
                          <div key={i} className={lineClass(l.type)}>
                            {l.text}
                          </div>
                        ))
                      )}
                    </pre>
                  )}
                </>
              ) : lang === 'html' ? (
                <iframe
                  ref={iframeRef}
                  title={t.result}
                  srcDoc={html}
                  sandbox="allow-scripts allow-modals allow-forms"
                  className="m-3 mt-2 flex-1 rounded-md border bg-white"
                />
              ) : (
                <>
                  {(lang === 'js' || lang === 'ts' || lang === 'node') && (
                    <iframe
                      ref={iframeRef}
                      title="runner"
                      srcDoc={html}
                      sandbox="allow-scripts allow-modals"
                      className="hidden"
                    />
                  )}
                  {lang === 'sql' ? (
                    <div
                      data-tryit="output"
                      className="m-3 mt-2 max-h-[28rem] flex-1 overflow-auto rounded-md border bg-fd-background p-3 text-sm"
                    >
                      {busy ? (
                        <span className="text-fd-muted-foreground">{t.loadingSql}</span>
                      ) : output.length === 0 ? (
                        <span className="text-fd-muted-foreground">{t.noResult}</span>
                      ) : (
                        output.map((l, i) =>
                          l.table ? (
                            <SqlResult key={i} table={l.table} label={t.records} />
                          ) : (
                            <p key={i} className={l.type === 'error' ? 'font-mono text-red-500' : 'font-medium'}>
                              {l.type === 'affected' ? `${l.text} ${t.rowsAffected}` : l.text}
                            </p>
                          ),
                        )
                      )}
                    </div>
                  ) : (
                  <pre data-tryit="output" className="m-3 mt-2 flex-1 overflow-auto rounded-md border bg-fd-background p-3 font-mono text-sm whitespace-pre-wrap">
                    {busy && output.length === 0 ? (
                      <span className="text-fd-muted-foreground">
                        {lang === 'python' ? t.loadingPython : lang === 'node' ? t.loadingNode : t.loadingTs}
                      </span>
                    ) : output.length === 0 ? (
                      <span className="text-fd-muted-foreground">{t.noOutput}</span>
                    ) : (
                      output.map((l, i) => (
                        <div key={i} className={lineClass(l.type)}>
                          {l.text}
                        </div>
                      ))
                    )}
                  </pre>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Text color for one line of console output. */
function lineClass(type: string) {
  if (type === 'error') return 'text-red-500';
  if (type === 'warn') return 'text-amber-500';
  if (type === 'http') return 'mt-2 font-semibold text-sky-600 dark:text-sky-400';
  if (type === 'note') return 'mt-2 text-fd-muted-foreground italic';
  return undefined;
}

/** One SQL result set, shown as a table. */
function SqlResult({ table, label }: { table: SqlTable; label: string }) {
  return (
    <div className="mb-4 last:mb-0">
      <p className="mb-2 font-medium">
        {label}: {table.values.length}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              {table.columns.map((c, i) => (
                <th key={i} className="border-b-2 bg-fd-secondary px-2 py-1.5 font-semibold whitespace-nowrap">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.values.map((row, r) => (
              <tr key={r} className="even:bg-fd-secondary/50">
                {row.map((v, c) => (
                  <td key={c} className="border-b px-2 py-1 whitespace-nowrap">
                    {v === null ? <span className="text-fd-muted-foreground italic">NULL</span> : String(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
