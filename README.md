# Code Book — learn to code in English & ខ្មែរ

A W3Schools-style learning site built with [Fumadocs](https://fumadocs.dev) + Next.js.
Courses: **HTML, CSS, JavaScript, Python, Git**, each in English and Khmer, with
live "Try it Yourself" editors and end-of-lesson exercises.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start
```

## URLs

| | English | Khmer |
|---|---|---|
| Home | `/en` | `/km` |
| All courses | `/en/docs` | `/km/docs` |
| A lesson | `/en/docs/html/forms` | `/km/docs/html/forms` |

Visiting `/` redirects to the visitor's browser language.

## Content layout

```text
content/docs/
├── en/
│   ├── meta.json          order of courses
│   ├── index.mdx          "All courses" page
│   ├── html/              one folder per course
│   │   ├── meta.json      "root": true makes it a course tab; "pages" sets lesson order
│   │   └── *.mdx
│   ├── css/  javascript/  python/  git/
└── km/                    same structure and file names, in Khmer
```

### Add a lesson

1. Create `content/docs/en/<course>/my-lesson.mdx` with `title`, `description` and an optional `icon` ([Lucide](https://lucide.dev/icons) name) in the frontmatter.
2. Create `content/docs/km/<course>/my-lesson.mdx` with the **same file name**, so the language switcher links the two.
3. Add `"my-lesson"` to `pages` in both `<course>/meta.json` files.

If a Khmer page is missing, the English one is shown.

### Add a course

Create `content/docs/{en,km}/<course>/` with `meta.json` (`"root": true`, `title`, `description`, `icon`, `pages`) and an `index.mdx`, add the folder name to both top-level `meta.json` files, and add it to the navbar links in `lib/layout.shared.tsx` and the home page in `app/[lang]/(home)/page.tsx`.

Link between pages with absolute URLs including the language: `/en/docs/css/flexbox`, `/km/docs/css/flexbox`.

## Components for lessons

All of these work in any `.mdx` file without imports.

**Try it Yourself**: wrap a code block. `lang` is `html` (live preview), `js` (console output) or `python` (runs in the browser with Pyodide).

````mdx
<TryIt lang="python">

```python
print("Hello, Cambodia!")
```

</TryIt>
````

**Exercise**: a multiple-choice question. `answer` is the 0-based index of the correct option; the children are shown after a correct answer.

```mdx
<Quiz
  question={"Which tag creates a link?"}
  options={['<link>', '<a>', '<href>']}
  answer={1}
>
  `<a>` with an `href` attribute creates a link.
</Quiz>
```

Also available: `Callout`, `Cards`/`Card`, `Steps`/`Step`, `Tabs`/`Tab`.

## Key files

| File | Purpose |
|---|---|
| `lib/i18n.ts` | Languages (`en`, `km`) |
| `lib/layout.shared.tsx` | Navbar course links, Khmer translations of the UI |
| `lib/shared.ts` | Site name and GitHub link |
| `app/[lang]/(home)/page.tsx` | Home page text for both languages |
| `app/[lang]/layout.tsx` | Fonts (Inter + Noto Sans Khmer) |
| `components/try-it.tsx` | Try it Yourself editor |
| `components/quiz.tsx` | Exercise component |
| `proxy.ts` | Language detection and redirects |

Python in Try-it is loaded from the jsDelivr CDN the first time a visitor runs Python code, so it needs an internet connection.
