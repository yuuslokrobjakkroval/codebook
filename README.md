# Code Book — learn to code in English & ខ្មែរ

A W3Schools-style learning site built with [Fumadocs](https://fumadocs.dev) + Next.js.
Courses: **HTML, CSS, JavaScript, TypeScript, React, Python, Node.js, SQL, Git**, each in English and Khmer, with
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
│   ├── css/  javascript/  typescript/  react/  python/  nodejs/  sql/  git/
└── km/                    same structure and file names, in Khmer
```

### Add a lesson

1. Create `content/docs/en/<course>/my-lesson.mdx` with `title`, `description` and an optional `icon` ([Lucide](https://lucide.dev/icons) name) in the frontmatter.
2. Create `content/docs/km/<course>/my-lesson.mdx` with the **same file name**, so the language switcher links the two.
3. Add `"my-lesson"` to `pages` in both `<course>/meta.json` files.

If a Khmer page is missing, the English one is shown.

### Add a course

Create `content/docs/{en,km}/<course>/` with `meta.json` (`"root": true`, `title`, `description`, `icon`, and `pages` with `---Section---` separators) and an `index.mdx`, add the folder name to both top-level `meta.json` files, and add the course to `lib/courses.ts`. That one list drives the course tab bar and the home page.

Writing rules for lesson pages (page shape, Try-it, exercises, MDX pitfalls, allowed icons) are in [CONTENT-GUIDE.md](CONTENT-GUIDE.md).

Link between pages with absolute URLs including the language: `/en/docs/css/flexbox`, `/km/docs/css/flexbox`.

## Components for lessons

All of these work in any `.mdx` file without imports.

**Try it Yourself**: wrap a code block. `lang` is `html` (live preview), `js` (console output), `ts` (TypeScript, transpiled in the browser, then run like `js`), `react` (JSX rendered live with React 19), `node` (an imitation of Node.js in the browser, with in-memory files, simulated HTTP requests and a small Express; see CONTENT-GUIDE.md), `python` (runs in the browser with Pyodide) or `sql` (SQLite in the browser with sql.js, on the sample database in `lib/sample-db.ts`, shown as a table).

````mdx
<TryIt lang="python">

```python
print("Hello, Cambodia!")
```

</TryIt>
````

**Exercise**: a multiple-choice question. `answer` is the 0-based index of the correct option; the children are shown after a correct answer.

**Progress**: answering a lesson exercise correctly marks that lesson complete. You can also mark a lesson complete manually at the end of its page. A course progress bar appears above the lesson and updates as you complete lessons. Progress is shared between the English and Khmer versions of a lesson. It is saved in your account when signed in and in this browser when studying as a guest. The home page shows each course's completion count and a link to the next unfinished lesson. Clearing this browser's site data clears guest progress, not signed-in progress.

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
| `lib/courses.ts` | Course list: tab bar and home page |
| `components/course-bar.tsx` | The course tab bar at the top |
| `CONTENT-GUIDE.md` | Rules for writing lesson pages |
| `lib/layout.shared.tsx` | Navbar, Khmer translations of the UI |
| `lib/shared.ts` | Site name and GitHub link |
| `app/[lang]/(home)/page.tsx` | Home page text for both languages |
| `app/[lang]/layout.tsx` | Fonts (Inter + Noto Sans Khmer) |
| `components/try-it.tsx` | Try it Yourself editor |
| `public/tryit/node-runtime.js` | The in-browser Node.js imitation used by Node Try-it |
| `lib/sample-db.ts` | The "Mekong Market" database used by SQL Try-it |
| `components/quiz.tsx` | Exercise component |
| `components/course-progress.tsx` | Home-page course progress and continue link |
| `components/course-progress-bar.tsx` | Progress bar above each lesson |
| `lib/lesson-progress.ts` | Browser-local progress storage |
| `proxy.ts` | Language detection and redirects |

The Python, SQL and TypeScript runtimes for Try-it are loaded from the jsDelivr CDN, and React from esm.sh, the first time a visitor runs that kind of code, so they need an internet connection.

## Accounts and study progress

Lessons are public. Guests can mark lessons complete using browser storage. The
**My account** page supports email/password registration, login and logout; it
shows the learner's name, email, and progress by course. Signed-in accounts and
progress are stored in MongoDB and use the same lesson IDs in both languages.
Existing browser progress is imported only when the learner chooses to import it.

### Enable accounts

1. Use Node.js 22.9+ and create a MongoDB database for Codebook. A standalone
   MongoDB server works; transactions are not required.
2. Copy `.env.example` to `.env.local`. Set `MONGODB_URI`, `BETTER_AUTH_URL`
   to the exact public site origin (no path), and generate `BETTER_AUTH_SECRET`
   with `openssl rand -hex 32`. Set `RESEND_API_KEY` from your Resend account
   and `EMAIL_FROM` to an address on a domain verified in Resend. For a test
   send, use `Code Book <onboarding@resend.dev>` and send only to the email
   address associated with your Resend account. Do not commit these values.
3. Run `npm ci`. Better Auth creates its MongoDB indexes automatically. The app
   creates a unique index for each learner's lesson progress on first use.
4. Run `npm run dev`, or set the same environment variables at runtime in your
   deployment and start the production build. In Dokploy, use the app's HTTPS
   public URL for `BETTER_AUTH_URL`, keep MongoDB private, and keep the same
   secret across restarts and replicas.
5. Open the **My account** link in either language to register or log in.

Existing PostgreSQL account and progress records are not copied automatically.
Keep the old database until you have migrated any records you want to preserve.

New accounts must verify their email using a six-digit code before they can
sign in. Existing accounts that have not verified their email must verify it
the next time they log in. Codes expire after five minutes and are delivered
through Resend. Password reset is not available yet, and the site does not
expose an admin list of learners. Better Auth's built-in rate limits are
in-memory by default; configure shared rate limiting if running multiple
replicas, and use a reverse proxy that overwrites forwarded client IP headers.

See [Better Auth's Next.js integration](https://better-auth.com/docs/integrations/next)
and [MongoDB adapter](https://better-auth.com/docs/adapters/mongo). See
[Resend's Node.js guide](https://resend.com/docs/send-with-nodejs) for API key
and sender-domain setup.

To smoke-test authentication and account isolation, configure Resend and run
`npm run test:auth` with a local server backed by a **disposable** database.
The test creates two learner accounts and checks that they cannot see or modify each other's
progress, then verifies that progress survives logout and login.
