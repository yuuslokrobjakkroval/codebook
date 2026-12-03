'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { courses } from '@/lib/courses';
import { localePath } from '@/lib/i18n';

const HEIGHT = '2.75rem';

/** W3Schools-style horizontal bar with one tab per course. */
export function CourseBar({ lang }: { lang: string }) {
  const pathname = usePathname();
  const activeRef = useRef<HTMLAnchorElement>(null);

  // keep the active tab visible on small screens
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);

  return (
    <nav
      aria-label="Courses"
      className="sticky top-0 z-40 w-full border-b bg-neutral-900 text-neutral-100 dark:bg-neutral-950"
      style={{ height: HEIGHT }}
    >
      {/* push the Fumadocs layout (sidebar, header, TOC) below this bar */}
      <style>{`:root { --fd-banner-height: ${HEIGHT}; }`}</style>
      <div className="flex h-full items-stretch overflow-x-auto px-2 [scrollbar-width:none] md:px-4">
        {courses.map((course) => {
          const href = localePath(lang, `/docs/${course.id}`);
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={course.id}
              ref={active ? activeRef : undefined}
              href={href}
              className={[
                'flex shrink-0 items-center px-4 text-sm font-semibold tracking-wide uppercase transition-colors',
                active ? 'bg-emerald-600 text-white' : 'text-neutral-300 hover:bg-neutral-700 hover:text-white',
              ].join(' ')}
            >
              {course.name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
