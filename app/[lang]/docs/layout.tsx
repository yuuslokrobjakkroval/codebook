import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from '@/lib/source';
import { baseOptions } from '@/lib/layout.shared';
import { CourseBar } from '@/components/course-bar';

export default async function Layout({ params, children }: LayoutProps<'/[lang]/docs'>) {
  const { lang } = await params;
  return (
    <>
      <CourseBar lang={lang} />
      {/* tabs={false}: courses are switched from the top course bar instead of a sidebar dropdown */}
      <DocsLayout tree={source.getPageTree(lang)} tabs={false} {...baseOptions(lang)}>
        {children}
      </DocsLayout>
    </>
  );
}
