'use client';

import { Check } from 'lucide-react';
import { useProgress } from './progress-provider';

const copy = {
  en: {
    complete: 'Mark this lesson complete',
    completed: 'Lesson completed',
    undo: 'Undo',
    error: 'Could not load or save progress. Try again.',
  },
  km: {
    complete: 'សម្គាល់មេរៀននេះថាបានបញ្ចប់',
    completed: 'មេរៀនបានបញ្ចប់',
    undo: 'មិនសម្គាល់ទៀត',
    error: 'មិនអាចផ្ទុក ឬរក្សាទុកវឌ្ឍនភាពបានទេ។ សូមសាកល្បងម្តងទៀត។',
  },
};

export function LessonProgress({ lessonId, lang }: { lessonId: string; lang: string }) {
  const { lessonIds, ready, saving, error, setCompleted } = useProgress();
  const completed = lessonIds.includes(lessonId);
  const text = copy[lang === 'km' ? 'km' : 'en'];
  const toggleCompleted = () => void setCompleted(lessonId, !completed);

  return (
    <div className="mt-10 border-t pt-5">
      <button
        type="button"
        aria-pressed={completed}
        disabled={!ready || saving}
        onClick={toggleCompleted}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-fd-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-primary disabled:opacity-60"
      >
        {completed && <Check aria-hidden="true" className="size-4 text-emerald-600" />}
        <span>{completed ? text.completed : text.complete}</span>
      </button>
      {completed && (
        <button
          type="button"
          disabled={!ready || saving}
          onClick={toggleCompleted}
          className="ml-3 rounded px-2 py-2 text-sm text-fd-muted-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-primary"
        >
          {text.undo}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{text.error}</p>}
    </div>
  );
}
