"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  LogOut,
  PlayCircle,
  Settings,
  Trophy,
  Upload,
} from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/arc/avatar/avatar";
import { Button } from "@/components/arc/button/button";
import { courses as courseMeta } from "@/lib/courses";
import { localePath } from "@/lib/i18n";

type Lesson = { id: string; title: string; url: string };
export type ProfileCourse = {
  id: string;
  name: string;
  url: string;
  lessons: Lesson[];
};

const copy = {
  en: {
    title: "My account",
    welcome: (name: string) => `Welcome back, ${name}`,
    subtitle: "Pick up where you left off, or start something new.",
    overview: "Overview",
    courses: "My courses",
    browse: "Browse courses",
    settings: "Settings",
    signOut: "Log out",
    working: "Please wait…",
    loading: "Loading…",
    lessonsDone: "Lessons completed",
    inProgress: "Courses in progress",
    finished: "Courses finished",
    continueTitle: "Continue learning",
    nextLesson: "Next lesson",
    continue: "Continue",
    start: "Start course",
    review: "Review",
    complete: "Completed",
    notStarted: "Not started",
    nothingYet: "You have not started a course yet. Choose one below to begin.",
    lessonCount: (done: number, total: number) =>
      `${done} of ${total} lessons`,
    progressError: "Could not load or save your progress. Try again.",
    importLabel: "Import progress",
    importTitle: "Progress found in this browser",
    importDescription:
      "Only import if these guest lessons are yours. This won’t overwrite your saved progress.",
    imported: "Browser progress imported.",
  },
  km: {
    title: "គណនីរបស់ខ្ញុំ",
    welcome: (name: string) => `សូមស្វាគមន៍ការត្រឡប់មកវិញ ${name}`,
    subtitle: "បន្តពីកន្លែងដែលអ្នកបានឈប់ ឬចាប់ផ្តើមអ្វីថ្មី។",
    overview: "ទិដ្ឋភាពទូទៅ",
    courses: "វគ្គសិក្សារបស់ខ្ញុំ",
    browse: "រកមើលវគ្គសិក្សា",
    settings: "ការកំណត់",
    signOut: "ចាកចេញពីគណនី",
    working: "សូមរង់ចាំ…",
    loading: "កំពុងផ្ទុក…",
    lessonsDone: "មេរៀនដែលបានបញ្ចប់",
    inProgress: "វគ្គកំពុងរៀន",
    finished: "វគ្គដែលបានបញ្ចប់",
    continueTitle: "បន្តការសិក្សា",
    nextLesson: "មេរៀនបន្ទាប់",
    continue: "បន្តរៀន",
    start: "ចាប់ផ្តើមវគ្គសិក្សា",
    review: "រំលឹកឡើងវិញ",
    complete: "បានបញ្ចប់",
    notStarted: "មិនទាន់ចាប់ផ្តើម",
    nothingYet:
      "អ្នកមិនទាន់បានចាប់ផ្តើមវគ្គសិក្សាណាមួយនៅឡើយទេ។ ជ្រើសរើសវគ្គមួយខាងក្រោមដើម្បីចាប់ផ្តើម។",
    lessonCount: (done: number, total: number) => `${done}/${total} មេរៀន`,
    progressError: "មិនអាចផ្ទុក ឬរក្សាទុកវឌ្ឍនភាពបានទេ។ សូមសាកល្បងម្តងទៀត។",
    importLabel: "នាំចូលវឌ្ឍនភាព",
    importTitle: "រកឃើញវឌ្ឍនភាពនៅក្នុងកម្មវិធីរុករកនេះ",
    importDescription:
      "នាំចូលតែបើមេរៀនទាំងនេះជារបស់អ្នក។ វាមិនសរសេរជាន់លើវឌ្ឍនភាពដែលបានរក្សាទុកទេ។",
    imported: "បាននាំចូលវឌ្ឍនភាពពីកម្មវិធីរុករក។",
  },
};

const card = "rounded-2xl border bg-fd-card text-fd-card-foreground";
const navItem =
  "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground";

type Summary = ProfileCourse & {
  done: number;
  total: number;
  percent: number;
  next?: Lesson;
  color: string;
};

export function AccountProfile({
  lang,
  user,
  courses,
  completed,
  progress,
  busy,
  onSignOut,
  importState,
  message,
}: {
  lang: keyof typeof copy;
  user: { name: string; email: string; image?: string | null };
  courses: ProfileCourse[];
  completed: Set<string>;
  progress: { ready: boolean; error: boolean };
  busy: boolean;
  onSignOut: () => void;
  importState: {
    available: boolean;
    disabled: boolean;
    imported: boolean;
    onImport: () => void;
  };
  message?: ReactNode;
}) {
  const text = copy[lang];

  const summaries: Summary[] = courses.map((course) => {
    const total = course.lessons.length;
    const done = course.lessons.filter(({ id }) => completed.has(id)).length;
    return {
      ...course,
      done,
      total,
      percent: total ? Math.round((done / total) * 100) : 0,
      next: course.lessons.find(({ id }) => !completed.has(id)),
      color:
        courseMeta.find(({ id }) => id === course.id)?.color ??
        "text-fd-primary",
    };
  });

  // In-progress courses first (most complete on top), then untouched, then finished.
  const rank = (c: Summary) =>
    c.done > 0 && c.done < c.total ? 0 : c.done === 0 ? 1 : 2;
  const sorted = [...summaries].sort(
    (a, b) => rank(a) - rank(b) || b.percent - a.percent,
  );

  const lessonsDone = summaries.reduce((sum, c) => sum + c.done, 0);
  const inProgress = summaries.filter((c) => c.done > 0 && c.done < c.total);
  const finished = summaries.filter((c) => c.total > 0 && c.done === c.total);
  const current = inProgress[0] ? sorted[0] : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
      {/* Sidebar */}
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className={`${card} p-5`}>
          <div className="flex items-center gap-4 lg:flex-col lg:items-start">
            <Avatar name={user.name} src={user.image ?? undefined} size="xl" />
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{user.name}</p>
              <p className="truncate text-sm text-fd-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-3 gap-2 border-t pt-4 text-center">
            <SideStat value={lessonsDone} label={text.lessonsDone} />
            <SideStat value={inProgress.length} label={text.inProgress} />
            <SideStat value={finished.length} label={text.finished} />
          </dl>

          <nav
            aria-label={text.title}
            className="mt-4 flex flex-col gap-1 border-t pt-4"
          >
            <a href="#overview" className={navItem}>
              <LayoutDashboard aria-hidden className="size-4" />
              {text.overview}
            </a>
            <a href="#courses" className={navItem}>
              <BookOpen aria-hidden className="size-4" />
              {text.courses}
            </a>
            <Link href={localePath(lang, "/")} className={navItem}>
              <Compass aria-hidden className="size-4" />
              {text.browse}
            </Link>
            <Link href={localePath(lang, "/account/settings")} className={navItem}>
              <Settings aria-hidden className="size-4" />
              {text.settings}
            </Link>
          </nav>

          <div className="mt-4 border-t pt-4">
            <Button
              variant="secondary"
              className="w-full"
              loading={busy}
              onClick={onSignOut}
            >
              <LogOut aria-hidden className="size-4" />
              {busy ? text.working : text.signOut}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-col gap-8">
        <section id="overview" className="scroll-mt-20">
          <p className="text-sm font-medium text-fd-muted-foreground">
            {text.title}
          </p>
          <h1 className="mt-1 text-3xl font-semibold md:text-4xl">
            {text.welcome(user.name.split(/\s+/)[0] || user.name)}
          </h1>
          <p className="mt-2 text-fd-muted-foreground">{text.subtitle}</p>

          {message}

          {importState.available && !importState.imported && (
            <div
              className={`${card} mt-6 flex flex-wrap items-center justify-between gap-4 p-5`}
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium">{text.importTitle}</p>
                <p className="mt-1 text-sm text-fd-muted-foreground">
                  {text.importDescription}
                </p>
              </div>
              <Button
                variant="secondary"
                disabled={importState.disabled}
                onClick={importState.onImport}
              >
                <Upload aria-hidden className="size-4" />
                {text.importLabel}
              </Button>
            </div>
          )}
          {importState.imported && (
            <p
              className="mt-6 flex items-center gap-2 text-sm text-fd-success"
              role="status"
            >
              <CheckCircle2 aria-hidden className="size-4" />
              {text.imported}
            </p>
          )}

          {progress.ready && !progress.error && (
            <div
              className={`${card} mt-6 overflow-hidden`}
              style={{ background: "var(--arc-gradient-soft)" }}
            >
              {current?.next ? (
                <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium text-fd-muted-foreground">
                      <PlayCircle aria-hidden className="size-4" />
                      {text.continueTitle}
                    </p>
                    <p className="mt-2 text-xl font-semibold">
                      <span className={current.color}>{current.name}</span>
                    </p>
                    <p className="mt-1 truncate text-sm text-fd-muted-foreground">
                      {text.nextLesson}: {current.next.title}
                    </p>
                    <ProgressBar
                      className="mt-4 max-w-sm"
                      label={current.name}
                      percent={current.percent}
                    />
                  </div>
                  <Link
                    href={current.next.url}
                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-fd-primary px-4 text-sm font-medium text-fd-primary-foreground transition-opacity hover:opacity-90"
                  >
                    {text.continue}
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </div>
              ) : (
                <p className="p-6 text-sm text-fd-muted-foreground">
                  {text.nothingYet}
                </p>
              )}
            </div>
          )}
        </section>

        <section id="courses" className="scroll-mt-20">
          <h2 className="mb-4 text-xl font-semibold">{text.courses}</h2>
          {progress.error ? (
            <p role="alert" className="text-sm text-fd-error">
              {text.progressError}
            </p>
          ) : !progress.ready ? (
            <p role="status" className="text-sm text-fd-muted-foreground">
              {text.loading}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {sorted.map((course) => (
                <CourseCard key={course.id} course={course} text={text} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function SideStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col-reverse gap-1">
      <dt className="text-xs leading-tight text-fd-muted-foreground">
        {label}
      </dt>
      <dd className="text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function ProgressBar({
  percent,
  label,
  className = "",
}: {
  percent: number;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={`h-2 w-full overflow-hidden rounded-full bg-fd-muted ${className}`}
    >
      <div
        className="h-full rounded-full bg-fd-primary transition-[width] duration-500"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function CourseCard({
  course,
  text,
}: {
  course: Summary;
  text: (typeof copy)[keyof typeof copy];
}) {
  const isDone = course.total > 0 && course.done === course.total;
  const started = course.done > 0;
  const href = started && course.next ? course.next.url : course.url;

  return (
    <article
      className={`${card} group flex flex-col p-5 transition-colors hover:border-fd-primary/40`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className={`text-lg font-semibold ${course.color}`}>
          <Link href={course.url} className="hover:underline">
            {course.name}
          </Link>
        </h3>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
            isDone
              ? "bg-fd-success/10 text-fd-success"
              : started
                ? "bg-fd-primary/10 text-fd-primary"
                : "bg-fd-muted text-fd-muted-foreground"
          }`}
        >
          {isDone ? (
            <>
              <Trophy aria-hidden className="size-3" />
              {text.complete}
            </>
          ) : started ? (
            `${course.percent}%`
          ) : (
            text.notStarted
          )}
        </span>
      </div>

      <p className="mt-1 text-sm text-fd-muted-foreground">
        {text.lessonCount(course.done, course.total)}
      </p>
      <ProgressBar
        className="mt-3"
        label={course.name}
        percent={course.percent}
      />

      {course.next && started && (
        <p className="mt-3 line-clamp-1 text-sm text-fd-muted-foreground">
          {text.nextLesson}: {course.next.title}
        </p>
      )}

      <Link
        href={href}
        className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-fd-primary hover:underline"
      >
        {isDone ? text.review : started ? text.continue : text.start}
        <ArrowRight
          aria-hidden
          className="size-4 transition-transform group-hover:translate-x-0.5"
        />
      </Link>
    </article>
  );
}
