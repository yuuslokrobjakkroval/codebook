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
| `ts` | TypeScript | Transpiled in the browser, then run like `js` (console output, no DOM). **Type errors are not reported**, only syntax errors: when a lesson shows a type error, use a plain `ts` fence (not TryIt) and show the compiler message in a `text` block. `import` from npm packages does not work; top-level `await` does. |
| `sql` | SQL | Runs on SQLite (sql.js) against the sample database below and shows the result as a table. Every run starts from a fresh copy, so `INSERT`, `UPDATE`, `DELETE`, `CREATE` and `DROP` are safe. Several statements can run together; each `SELECT` shows its own table, so for "change then check" examples put a `SELECT` after the change. |

| `react` | React (JSX) | Use a ` ```jsx ` fence. Compiled in the browser and rendered live with React 19 (preview on the right, console output below it). Define a component called `App` and it is rendered automatically, or call `createRoot(document.getElementById('root')).render(...)` yourself. `import { useState } from 'react'` works; `import React` is optional. Only `react` and `react-dom` can be imported: no React Router, no CSS imports, no other files. Use inline `style` objects or a `<style>` element in JSX for CSS. Always give list items a `key` (the checker reports missing keys). |
| `node` | Node.js | Use a ` ```js ` fence. Runs in an imitation of Node.js inside the browser (see below). |

Don't wrap shell commands, partial snippets that can't run on their own, or code that needs a server.

### The Node.js Try-it

The `node` runner imitates Node.js 24 in the browser. What works:
- `console.*` with Node-style output (`{ name: 'Dara' }`, `console.table`, `%s`/`%d` formats), `process` (`argv`, `env`, `cwd()`, `exit()`, `nextTick`, `stdout.write`, `memoryUsage()`), timers, `setImmediate`, `queueMicrotask`, the correct event-loop order, `fetch`, top-level `await` in ES modules.
- Both `require()` and `import` (any file with `import`/`export` is treated as an ES module), with or without the `node:` prefix.
- Modules: `fs` (sync, callback and `fs/promises`, streams), `path`, `events`, `os`, `util`, `url`, `querystring`, `buffer`, `crypto` (only `createHash('sha256')`, `createHmac('sha256')`, `randomBytes`, `randomUUID`, `randomInt`), `assert`, `stream` (basic), `readline` (`question()` asks with a browser prompt), `timers/promises`, `http`/`https`.
- **Files live in memory.** Every run starts with these files in `/app` (the current directory): `notes.txt` ("Hello from Phnom Penh!\nNode.js can read and write files.\n"), `data.json` (`{ school, city, students: [{ name: 'Dara', age: 20 }, { name: 'Sokha', age: 22 }, { name: 'Vanna', age: 19 }] }`), `students.csv` (header `name,age,city` + 3 rows), `public/index.html`, `public/style.css`, `package.json`. The main file is `/app/index.js`.
- **Several files in one example:** start each file with a `// file: name.js` line. The **last** `.js` file is the one that runs; the others can be `require`d or `import`ed (`./math.js`). Non-JS files (e.g. `// file: config.json`) are created too.
- **HTTP servers:** `http.createServer(...).listen(port)` works. After the server starts, Try-it sends it test requests and prints each request (`▶ GET /`), the response status and headers (`◀ 200 OK`) and the body. Choose the requests with comment lines anywhere in the code: `// request: GET /about`, `// request: POST /api/students {"name":"Sokha"}` (the body is sent as JSON if it starts with `{` or `[`, otherwise as a form). Without such lines it sends `GET /`. Use `// request: none` when the example calls its own server with `fetch('http://localhost:3000/...')`. The server is stopped after the requests.
- **Express:** `require('express')` / `import express from 'express'` gives a small built-in imitation of Express 5: `app.get/post/put/patch/delete/all/use`, route params, `req.query`, `req.body` with `express.json()`/`express.urlencoded()`, `express.static()`, `express.Router()`, `res.send/json/status/sendStatus/redirect/set/sendFile/cookie`, async handlers, error middleware with 4 arguments, `app.listen()`. No template engines (`res.render`), no other npm packages.
- Command-line arguments: `// args: Dara 20` sets `process.argv[2]`, `process.argv[3]`. Environment variables: `// env: API_KEY=abc123`.
- Errors print like Node (`TypeError: ...`) and stop the program; an unhandled promise rejection also stops it.

What doesn't work (use plain fences with a `text` block of the real output instead of TryIt): `child_process`, `worker_threads`, `cluster`, `net`, `dns`, `zlib`, `node:sqlite`, `node:test`, database drivers (`mysql2`, `mongodb`), any other npm package, real files on the student's computer, `npm`/`node` commands. A `setInterval` that is never cleared keeps printing in the browser; the checker flags it, so stop it with `clearInterval`.

### The SQL sample database ("Mekong Market")

All SQL examples use these tables (defined in `lib/sample-db.ts`). Use only these table and column names in runnable examples.

| Table | Rows | Columns |
|---|---|---|
| `customers` | 15 | `customer_id`, `customer_name`, `contact_name`, `address`, `city`, `postal_code`, `country` |
| `categories` | 6 | `category_id`, `category_name`, `description` |
| `suppliers` | 6 | `supplier_id`, `supplier_name`, `contact_name`, `city`, `country`, `phone` |
| `products` | 20 | `product_id`, `product_name`, `supplier_id`, `category_id`, `unit`, `price` |
| `employees` | 8 | `employee_id`, `first_name`, `last_name`, `birth_date`, `hire_date`, `city`, `salary`, `manager_id` |
| `shippers` | 3 | `shipper_id`, `shipper_name`, `phone` |
| `orders` | 20 | `order_id`, `customer_id`, `employee_id`, `order_date`, `shipper_id` |
| `order_details` | 45 | `order_detail_id`, `order_id`, `product_id`, `quantity` |

Useful facts for examples:
- Customers by country: Cambodia 8, Thailand 2, Vietnam 2, Laos 1, Singapore 1, Malaysia 1. Cambodian cities include Phnom Penh, Siem Reap, Kampot, Battambang, Sihanoukville.
- `postal_code` is NULL for customers 6 and 14; `address` is NULL for customer 14. Customer 14 (Tonle Sap Traders) has **no orders** (good for LEFT JOIN and NOT EXISTS).
- Prices are REAL dollars from 1.50 to 35.00. Categories: Beverages, Snacks, Rice and Noodles, Spices, Seafood, Handicrafts.
- Employee 1 has NULL `manager_id` (the boss); the others report to someone (good for self joins).
- Orders 1001–1020 are dated `2025-01-06` to `2025-06-12` (TEXT `YYYY-MM-DD`). Order 1020 has a NULL `shipper_id`.

SQLite dialect notes. The lessons teach standard SQL, but the runner is SQLite:
- Works: `SELECT`, `WHERE`, `ORDER BY`, `LIMIT`/`OFFSET`, `DISTINCT`, all joins including `RIGHT JOIN` and `FULL OUTER JOIN`, `UNION`, `GROUP BY`, `HAVING`, `EXISTS`, `CASE`, subqueries, `WITH` (CTEs), window functions, `IFNULL`/`COALESCE`/`NULLIF`, `IIF`, `CONCAT`/`CONCAT_WS` and `||`, `SUBSTRING`, `LENGTH`, `UPPER`/`LOWER`, `ROUND`, `CREATE TABLE`, `CREATE TABLE ... AS SELECT`, `INSERT INTO ... SELECT`, `ALTER TABLE ADD/RENAME/DROP COLUMN`, constraints (a failing `CHECK`/`NOT NULL`/`UNIQUE` shows its error message, which is a fine example), indexes, views, `RETURNING`, `date()`/`strftime()`/`julianday()`.
- Foreign keys are only enforced after `PRAGMA foreign_keys = ON;` — put that line first in a FOREIGN KEY example that should fail.
- Doesn't work in the runner: `TOP`, `SELECT INTO`, `ANY`/`ALL`, `TRUNCATE`, stored procedures, `ALTER COLUMN`/`MODIFY`, `CREATE DATABASE`, `AUTO_INCREMENT` (SQLite uses `INTEGER PRIMARY KEY`), `NOW()`, `ISNULL()`, `LEN()`, `UCASE()`, `MID()`, `DATEDIFF()`. Show these as plain `sql` fences (no TryIt), with a note on which database uses them (MySQL, SQL Server, PostgreSQL), and give a runnable SQLite equivalent where one exists.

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
BookOpen, Info, Code, FileCode, FileText, Type, Heading1, Pilcrow, Quote, Link, Image, Table, List, ListOrdered, Palette, Paintbrush, Brush, Box, Square, Circle, Columns3, LayoutGrid, LayoutTemplate, PanelTop, Smartphone, Monitor, Variable, Calculator, Repeat, Braces, Brackets, SquareFunction, MousePointerClick, Package, Terminal, Settings, Globe, Lock, Shield, Database, Folder, FolderOpen, Search, Star, Zap, Clock, Calendar, Hash, MessageSquare, Bug, CircleCheck, Layers, Move, RotateCw, Sparkles, Film, Video, Play, MapPin, Cookie, Timer, Server, Cloud, GitBranch, GitMerge, GitPullRequest, GitFork, Key, Tag, Eye, Keyboard, Sigma, Shuffle, Funnel, ArrowRightLeft, Puzzle, Wrench, Workflow, Network, Ruler, Contrast, Droplet, Frame, Highlighter, TextQuote, ToggleLeft, CaseSensitive, Binary, Hourglass, Send, Download, Upload, Trash, Pencil, Library, Lightbulb, Atom.

## Khmer pages

Not written now. English comes first, and Khmer visitors see the English page until a Khmer file with the same name exists in `content/docs/km/...`.
