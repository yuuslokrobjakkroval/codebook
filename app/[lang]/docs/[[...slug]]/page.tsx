import { source } from '@/lib/source';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { getMDXComponents } from '@/components/mdx';
import { courses } from '@/lib/courses';
import { LessonProgress } from '@/components/lesson-progress';
import { CourseProgressBar } from '@/components/course-progress-bar';

export default async function Page(props: PageProps<'/[lang]/docs/[[...slug]]'>) {
  const { slug, lang } = await props.params;
  const page = source.getPage(slug, lang);
  if (!page) notFound();

  const courseId = page.slugs[0];
  const courseLessons = courseId
    ? source
        .getPages(lang)
        .filter((candidate) => candidate.slugs.length >= 2 && candidate.slugs[0] === courseId)
        .map((lesson) => ({ id: lesson.slugs.join('/') }))
    : [];
  const MDX = page.data.body;

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      {courseLessons.length > 0 && (
        <CourseProgressBar
          courseName={courses.find((course) => course.id === courseId)?.name ?? courseId}
          lessonId={page.slugs.length >= 2 ? page.slugs.join('/') : undefined}
          lessons={courseLessons}
          lang={lang}
        />
      )}
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            // link to other pages with relative file paths, e.g. [Branches](./branches)
            a: createRelativeLink(source, page),
          })}
        />
        {page.slugs.length >= 2 && <LessonProgress lessonId={page.slugs.join('/')} lang={lang} />}
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(
  props: PageProps<'/[lang]/docs/[[...slug]]'>,
): Promise<Metadata> {
  const { slug, lang } = await props.params;
  const page = source.getPage(slug, lang);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description,
  };
}
