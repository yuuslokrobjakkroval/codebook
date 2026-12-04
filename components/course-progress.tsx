'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { readCompletedLessons } from '@/lib/lesson-progress';

type Lesson = { id: string; href: string; title: string };

const copy = {
  en: {
    complete: 'complete',
    continue: 'Continue:',
    review: 'Review course',
    empty: 'No Khmer lessons are available for this course yet.',
    progress: 'Course progress',
  },
  km: {
    complete: 'បានបញ្ចប់',
    continue: 'បន្តរៀន៖',
    review: 'រៀនឡើងវិញ',
    empty: 'មិនទាន់មានមេរៀនជាភាសាខ្មែរសម្រាប់វគ្គនេះនៅឡើយទេ។',
    progress: 'វឌ្ឍនភាពវគ្គសិក្សា',
  },
};

export function CourseProgress({
  courseName,
  lessons,
  lang,
}: {
  courseName: string;
  lessons: Lesson[];
  lang: string;
}) {
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const text = copy[lang === 'km' ? 'km' : 'en'];

  useEffect(() => {
    const updateProgress = () => {
      setCompletedIds(readCompletedLessons());
      setReady(true);
    };

    updateProgress();
    window.addEventListener('storage', updateProgress);
    window.addEventListener('lesson-progress-change', updateProgress);
    return () => {
      window.removeEventListener('storage', updateProgress);
      window.removeEventListener('lesson-progress-change', updateProgress);
    };
  }, []);

  if (lessons.length === 0) {
    return <p className="mt-4 text-sm text-fd-muted-foreground">{text.empty}</p>;
  }

  const completed = lessons.filter((lesson) => completedIds.includes(lesson.id)).length;
  const nextLesson = lessons.find((lesson) => !completedIds.includes(lesson.id));
  const target = nextLesson ?? lessons[0];
  const percent = Math.round((completed / lessons.length) * 100);

  return (
    <div className="mt-4 border-t pt-4">
      <div className="flex items-center justify-between gap-3 text-xs text-fd-muted-foreground">
        <span>{ready ? `${completed}/${lessons.length} ${text.complete}` : text.progress}</span>
        {ready && completed === lessons.length && <Check aria-hidden="true" className="size-4 text-emerald-600" />}
      </div>
      <div
        role="progressbar"
        aria-label={`${courseName} ${text.progress}`}
        aria-valuemin={0}
        aria-valuemax={lessons.length}
        aria-valuenow={ready ? completed : 0}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-fd-muted"
      >
        <div className="h-full rounded-full bg-emerald-600 transition-[width]" style={{ width: `${ready ? percent : 0}%` }} />
      </div>
      {ready && <Link
        href={target.href}
        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-primary dark:text-emerald-400"
      >
        {ready && completed === lessons.length ? text.review : text.continue} {target.title}
        <ChevronRight aria-hidden="true" className="size-4" />
      </Link>}
    </div>
  );
}
