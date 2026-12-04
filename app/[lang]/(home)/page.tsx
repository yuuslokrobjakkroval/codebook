import Link from "next/link";
import { courses, groupNames, type Course } from "@/lib/courses";
import { localePath } from "@/lib/i18n";
import { source } from "@/lib/source";
import { docsRoute } from "@/lib/shared";
import { CourseProgress } from "@/components/course-progress";

const dictionary = {
  en: {
    badge: "Free coding courses · English & Khmer",
    title: "Learn to code, step by step",
    subtitle:
      'Beginner-friendly tutorials with copy-ready examples, live "Try it Yourself" editors and exercises — in English and Khmer.',
    start: "Browse all courses",
    cta: "Start learning",
  },
  km: {
    badge: "វគ្គសិក្សាសរសេរកូដឥតគិតថ្លៃ · អង់គ្លេស និង ខ្មែរ",
    title: "រៀនសរសេរកូដ ម្តងមួយជំហាន",
    subtitle:
      "មេរៀនងាយយល់សម្រាប់អ្នកចាប់ផ្តើម ជាមួយឧទាហរណ៍ដែលអាចចម្លងបាន កម្មវិធីកែកូដ «សាកល្បងដោយខ្លួនឯង» និងលំហាត់ — ជាភាសាអង់គ្លេស និងខ្មែរ។",
    start: "មើលវគ្គសិក្សាទាំងអស់",
    cta: "ចាប់ផ្តើមរៀន →",
  },
};

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  const l = lang === "km" ? "km" : "en";
  const t = dictionary[l];

  const groups = Object.keys(groupNames)
    .map((g) => ({
      id: g as Course["group"],
      items: courses.filter((c) => c.group === g),
    }))
    .filter((g) => g.items.length > 0);

  const lessonsByCourse = new Map<string, { id: string; href: string; title: string }[]>();
  for (const page of source.getPages(lang)) {
    if (page.slugs.length < 2) continue;
    const [courseId] = page.slugs;
    const lessons = lessonsByCourse.get(courseId) ?? [];
    lessons.push({
      id: page.slugs.join('/'),
      href: localePath(lang, `${docsRoute}/${page.slugs.join('/')}`),
      title: page.data.title,
    });
    lessonsByCourse.set(courseId, lessons);
  }

  return (
    <main className="flex flex-1 flex-col">
      <section className="mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-20 pb-14 text-center">
        <span className="mb-6 rounded-full border bg-fd-secondary px-3 py-1 text-sm text-fd-muted-foreground">
          {t.badge}
        </span>
        <h1 className="mb-5 text-4xl font-bold tracking-tight md:text-5xl md:leading-tight">
          {t.title}
        </h1>
        <p className="mb-8 max-w-2xl text-lg text-fd-muted-foreground">
          {t.subtitle}
        </p>
        <Link
          href={localePath(lang, "/docs")}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 font-medium text-white transition hover:bg-emerald-700"
        >
          {t.start}
        </Link>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 pb-24">
        {groups.map((group) => (
          <section key={group.id}>
            <h2 className="mb-4 text-xl font-semibold">
              {groupNames[group.id][l]}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((course) => (
                <article
                  key={course.id}
                  className="flex flex-col rounded-xl border bg-fd-card p-6 transition-colors hover:border-emerald-600/60"
                >
                  <Link href={localePath(lang, `/docs/${course.id}`)} className="group rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-primary">
                    <h3 className={`mb-2 text-2xl font-bold ${course.color}`}>
                      {course.name}
                    </h3>
                    <p className="mb-4 text-sm text-fd-muted-foreground">
                      {course.description[l]}
                    </p>
                    <span className="text-sm font-medium text-emerald-600 group-hover:underline">
                      {t.cta}
                    </span>
                  </Link>
                  <CourseProgress
                    courseName={course.name}
                    lessons={lessonsByCourse.get(course.id) ?? []}
                    lang={lang}
                  />
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
