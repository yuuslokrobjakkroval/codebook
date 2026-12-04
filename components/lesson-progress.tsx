'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { readCompletedLessons, writeCompletedLessons } from '@/lib/lesson-progress';

const copy = {
  en: {
    complete: 'Mark this lesson complete',
    completed: 'Lesson completed',
    undo: 'Undo',
  },
  km: {
    complete: 'សម្គាល់មេរៀននេះថាបានបញ្ចប់',
    completed: 'មេរៀនបានបញ្ចប់',
    undo: 'មិនសម្គាល់ទៀត',
  },
};

export function LessonProgress({ lessonId, lang }: { lessonId: string; lang: string }) {
  const [completed, setCompleted] = useState(false);
  const [ready, setReady] = useState(false);
  const text = copy[lang === 'km' ? 'km' : 'en'];

  useEffect(() => {
    const updateProgress = () => {
      setCompleted(readCompletedLessons().includes(lessonId));
      setReady(true);
    };

    updateProgress();
    window.addEventListener('storage', updateProgress);
    window.addEventListener('lesson-progress-change', updateProgress);
    return () => {
      window.removeEventListener('storage', updateProgress);
      window.removeEventListener('lesson-progress-change', updateProgress);
    };
  }, [lessonId]);

  function toggleCompleted() {
    const completedIds = new Set(readCompletedLessons());
    if (completedIds.has(lessonId)) completedIds.delete(lessonId);
    else completedIds.add(lessonId);

    writeCompletedLessons([...completedIds]);
    setCompleted(completedIds.has(lessonId));
  }

  return (
    <div className="mt-10 border-t pt-5">
      <button
        type="button"
        aria-pressed={completed}
        disabled={!ready}
        onClick={toggleCompleted}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-fd-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-primary disabled:opacity-60"
      >
        {completed && <Check aria-hidden="true" className="size-4 text-emerald-600" />}
        <span>{completed ? text.completed : text.complete}</span>
      </button>
      {completed && (
        <button
          type="button"
          onClick={toggleCompleted}
          className="ml-3 rounded px-2 py-2 text-sm text-fd-muted-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-primary"
        >
          {text.undo}
        </button>
      )}
    </div>
  );
}
