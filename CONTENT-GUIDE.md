# Content guide for lesson pages

Rules for writing lesson pages in `content/docs/<lang>/<course>/<slug>.mdx`.
Follow them exactly: the site is built with Fumadocs (MDX), and breaking an MDX rule fails the whole build.

## Page shape (W3Schools-style)

Every topic page:

1. Frontmatter:
   ```yaml
   ---
   title: HTML Headings
   description: One sentence describing the topic.
   icon: Heading1
   ---
   ```
   Quote the title if it contains a colon: `title: 'Forms: the basics'`.
2. A short intro paragraph (what it is, why it matters). No `# H1` in the body: the title is rendered automatically.
3. Several `##` sections. Each one has a short explanation and at least one example.
4. Examples are runnable with `<TryIt>` wherever the language supports it (see below).
5. Tables for attribute, property and method lists where useful (W3Schools-style "Property | Description").
6. `<Callout>` for tips and common mistakes.
7. It ends with `## Exercise` and **2** `<Quiz>` questions about this page.
8. Don't add "Next"/"Previous" links: the site adds page navigation automatically.

Length: about 80–200 lines per page. Reference pages (tag lists, property lists, built-ins) can be longer and are mostly tables.
Audience: complete beginners. Use plain English and short sentences. Use Cambodian-friendly example data where natural (names like Dara, Sokha, Vanna; places like Phnom Penh, Siem Reap, Battambang; prices in riel or dollars).

## Try it Yourself

Wrap a code block in `<TryIt>` with blank lines around the fence:

````mdx
<TryIt lang="html">

```html
<h1>Hello, Cambodia!</h1>
```

</TryIt>
````

| `lang` | Use for | Notes |
|---|---|---|
| `html` | HTML, and CSS examples | Shows a live page. For CSS, write a full small HTML snippet with a `<style>` block so there is something to see. |
| `js` | Plain JavaScript | Shows `console.log` output. No DOM here: for DOM examples use `lang="html"` with a `<script>` inside. |
| `python` | Python | Runs in the browser (Pyodide). `numpy` and `pandas` work. Don't wrap code that uses `requests`, `matplotlib`, `input()` loops, real files outside the current directory, `pip` or `venv`. |

Don't wrap shell commands, partial snippets that can't run on their own, or code that needs a server.

## Exercise

```mdx
## Exercise

<Quiz
  question={"Which tag creates the largest heading?"}
  options={['<h6>', '<h1>', '<head>', '<header>']}
  answer={1}
>
  `<h1>` is the most important heading.
</Quiz>
```

- `question={"..."}`: a double-quoted JS string. Escape `"` inside as `\"`.
- `options={[...]}`: single-quoted JS strings. Escape `'` inside as `\'`. No backticks.
- `answer`: 0-based index of the correct option. Vary its position across questions.
- 3 or 4 options, one clearly correct.
- The children are a short explanation (markdown), shown after a correct answer.

## Other components (no imports needed)

- `<Callout>`, `<Callout type="warn">`, `<Callout type="error">`, optional `title="..."`.
- `<Tabs items={['A', 'B']}>` with `<Tab value="A">...</Tab>`.
- `<Steps>` with `<Step>...</Step>`.
- `<Cards>` with `<Card title="..." href="..." description="..." />`.

## MDX rules (the build fails otherwise)

- **Never write a raw `<tag>`, `{` or `}` in prose, headings, table cells or list items.** Wrap them in backticks: `<p>`, `{ color: red }`, `${name}`. Outside code, MDX reads `<x>` as JSX and `{x}` as a JS expression.
- Anything inside fenced code blocks is fine.
- Code fence languages allowed: `html`, `css`, `js`, `javascript`, `ts`, `typescript`, `jsx`, `tsx`, `json`, `python`, `bash`, `sql`, `text`, `xml`, `yaml`, `java`, `c`, `cpp`, `php`, `vue`. Nothing else: `shell-session`, `console`, `gitignore`, `pycon` and `powershell` crash the build. Use `text` for terminal output or REPL sessions.
- Links between pages are **absolute and include the language**: `[CSS Colors](/en/docs/css/colors)`. Only link to topics that exist in the course outline (`meta.json`).

## Icons

The frontmatter `icon` must be one of:
BookOpen, Info, Code, FileCode, FileText, Type, Heading1, Pilcrow, Quote, Link, Image, Table, List, ListOrdered, Palette, Paintbrush, Brush, Box, Square, Circle, Columns3, LayoutGrid, LayoutTemplate, PanelTop, Smartphone, Monitor, Variable, Calculator, Repeat, Braces, Brackets, SquareFunction, MousePointerClick, Package, Terminal, Settings, Globe, Lock, Shield, Database, Folder, FolderOpen, Search, Star, Zap, Clock, Calendar, Hash, MessageSquare, Bug, CircleCheck, Layers, Move, RotateCw, Sparkles, Film, Video, Play, MapPin, Cookie, Timer, Server, Cloud, GitBranch, GitMerge, GitPullRequest, GitFork, Key, Tag, Eye, Keyboard, Sigma, Shuffle, Funnel, ArrowRightLeft, Puzzle, Wrench, Workflow, Network, Ruler, Contrast, Droplet, Frame, Highlighter, TextQuote, ToggleLeft, CaseSensitive, Binary, Hourglass, Send, Download, Upload, Trash, Pencil, Library, Lightbulb.

## Khmer pages

Not written now. English comes first, and Khmer visitors see the English page until a Khmer file with the same name exists in `content/docs/km/...`.
