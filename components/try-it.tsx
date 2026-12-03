'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { Loader2, Play, RotateCcw, X } from 'lucide-react';

type Lang = 'html' | 'js' | 'python';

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
    noOutput: '(no output)',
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
    noOutput: '(គ្មានលទ្ធផល)',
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

/* ---------- JavaScript runner: sandboxed iframe that reports console output ---------- */
function jsDocument(code: string) {
  const safe = code.replace(/<\/script/gi, '<\\/script');
  return `<!DOCTYPE html><html><body><script>
const send = (type, args) => parent.postMessage({ __tryit: true, type, text: args.map(a => {
  if (typeof a === 'string') return a;
  try { return JSON.stringify(a, null, 2); } catch { return String(a); }
}).join(' ') }, '*');
for (const m of ['log', 'info', 'warn', 'error']) {
  const orig = console[m];
  console[m] = (...a) => { send(m, a); orig.apply(console, a); };
}
window.onerror = (msg, src, line) => { send('error', [String(msg) + (line ? ' (line ' + (line - 1) + ')' : '')]); };
<\/script><script>
${safe}
<\/script><script>parent.postMessage({ __tryit: true, type: 'done' }, '*');<\/script></body></html>`;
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
  const [output, setOutput] = useState<{ type: string; text: string }[]>([]);
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (source: string) => {
      if (lang === 'html') {
        setHtml(source);
        return;
      }
      setOutput([]);
      if (lang === 'js') {
        setHtml(jsDocument(source));
        return;
      }
      // python
      setBusy(true);
      const lines: { type: string; text: string }[] = [];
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
    if (lang !== 'js' || !open) return;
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
                {lang === 'html' ? t.result : t.output}
              </div>
              {lang === 'html' ? (
                <iframe
                  ref={iframeRef}
                  title={t.result}
                  srcDoc={html}
                  sandbox="allow-scripts allow-modals allow-forms"
                  className="m-3 mt-2 flex-1 rounded-md border bg-white"
                />
              ) : (
                <>
                  {lang === 'js' && (
                    <iframe
                      ref={iframeRef}
                      title="runner"
                      srcDoc={html}
                      sandbox="allow-scripts allow-modals"
                      className="hidden"
                    />
                  )}
                  <pre data-tryit="output" className="m-3 mt-2 flex-1 overflow-auto rounded-md border bg-fd-background p-3 font-mono text-sm whitespace-pre-wrap">
                    {busy && lang === 'python' && output.length === 0 ? (
                      <span className="text-fd-muted-foreground">{t.loadingPython}</span>
                    ) : output.length === 0 ? (
                      <span className="text-fd-muted-foreground">{t.noOutput}</span>
                    ) : (
                      output.map((l, i) => (
                        <div
                          key={i}
                          className={
                            l.type === 'error'
                              ? 'text-red-500'
                              : l.type === 'warn'
                                ? 'text-amber-500'
                                : undefined
                          }
                        >
                          {l.text}
                        </div>
                      ))
                    )}
                  </pre>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
