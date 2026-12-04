'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { readCompletedLessons, writeCompletedLessons } from '@/lib/lesson-progress';

type Lesson = { id: string };

const copy = {
  en: {
    label: 'Course progress',
    lessons: (done: number, total: number) => `${done} of ${total} lessons complete`,
    markComplete: 'Mark this lesson complete',
    completed: 'Lesson completed',
  },
  km: {
    label: 'វឌ្ឍនភាពវគ្គសិក្សា',
    lessons: (done: number, total: number) => `${done}/${total} មេរៀនបានបញ្ចប់`,
    markComplete: 'សម្គាល់មេរៀននេះថាបានបញ្ចប់',
    completed: 'មេរៀនបានបញ្ចប់',
  },
};

export function CourseProgressBar({
  courseName,
  lessonId,
  lessons,
  lang,
}: {
  courseName: string;
  lessonId?: string;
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
    const completeLessonFromExercise = () => {
      if (!lessonId) return;
      const updated = new Set(readCompletedLessons());
      if (updated.has(lessonId)) return;
      updated.add(lessonId);
      writeCompletedLessons([...updated]);
    };
    window.addEventListener('exercise-correct', completeLessonFromExercise);
    return () => {
      window.removeEventListener('storage', updateProgress);
      window.removeEventListener('lesson-progress-change', updateProgress);
      window.removeEventListener('exercise-correct', completeLessonFromExercise);
    };
  }, [lessonId]);

  const completed = lessons.filter((lesson) => completedIds.includes(lesson.id)).length;
  const percent = Math.round((completed / lessons.length) * 100);
  const currentLessonCompleted = lessonId ? completedIds.includes(lessonId) : false;

  function markCurrentLessonComplete() {
    if (!lessonId || currentLessonCompleted) return;
    const updated = new Set(readCompletedLessons());
    updated.add(lessonId);
    writeCompletedLessons([...updated]);
  }

  return (
    <div className="w-full border-b bg-fd-background px-6 py-3 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-fd-muted-foreground">
          <span>{courseName} · {text.label}</span>
          <span aria-live="polite">
            {ready ? text.lessons(completed, lessons.length) : text.label}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={`${courseName} ${text.label}`}
          aria-valuemin={0}
          aria-valuemax={lessons.length}
          aria-valuenow={ready ? completed : 0}
          className="h-1.5 overflow-hidden rounded-full bg-fd-muted"
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-[width] motion-reduce:transition-none"
            style={{ width: `${ready ? percent : 0}%` }}
          />
        </div>
        {lessonId && (
          <div className="flex justify-end">
            <button
              type="button"
              aria-pressed={currentLessonCompleted}
              disabled={!ready || currentLessonCompleted}
              onClick={markCurrentLessonComplete}
              className="inline-flex w-full items-center justify-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium text-fd-foreground transition-colors hover:bg-fd-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-primary disabled:cursor-default disabled:opacity-70 sm:w-auto"
            >
              {currentLessonCompleted && <Check aria-hidden="true" className="size-3.5 text-emerald-600" />}
              {currentLessonCompleted ? text.completed : text.markComplete}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
