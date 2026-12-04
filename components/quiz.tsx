'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle2, CircleDashed, CircleHelp, XCircle } from 'lucide-react';
import { allExercisesDone, completeExercise, registerExercise, useExerciseProgress } from './exercise-progress';

const text = {
  en: {
    exercise: 'Exercise',
    check: 'Check answer',
    retry: 'Try again',
    correct: 'Correct!',
    completed: 'Lesson completed',
    wrong: 'Not quite. Try again.',
    remaining: (done: number, total: number) =>
      `${done} of ${total} exercises done. Finish them all to complete the lesson.`,
  },
  km: {
    exercise: 'លំហាត់',
    check: 'ពិនិត្យចម្លើយ',
    retry: 'សាកម្តងទៀត',
    correct: 'ត្រឹមត្រូវ!',
    completed: 'មេរៀនបានបញ្ចប់',
    wrong: 'មិនទាន់ត្រឹមត្រូវទេ។ សាកម្តងទៀត។',
    remaining: (done: number, total: number) =>
      `បានធ្វើ ${done}/${total} លំហាត់។ សូមធ្វើលំហាត់ទាំងអស់ឱ្យបានត្រឹមត្រូវ ដើម្បីបញ្ចប់មេរៀន។`,
  },
};

/** Code options (e.g. `git add .`, `<h1>`, `true`) use a monospace font; sentences don't. */
function looksLikeCode(option: string) {
  if (/[ក-៿]/.test(option)) return false; // contains Khmer text
  return !option.includes(' ') || /[<>(){}[\]=.;:"'_/\\-]/.test(option);
}

/**
 * Multiple-choice exercise.
 * <Quiz question="..." options={['a', 'b', 'c']} answer={1}>Optional explanation shown after a correct answer.</Quiz>
 * `answer` is the 0-based index of the correct option.
 */
export function Quiz({
  question,
  options,
  answer,
  children,
}: {
  question: string;
  options: string[];
  answer: number;
  children?: ReactNode;
}) {
  const params = useParams<{ lang?: string }>();
  const t = text[(params?.lang as keyof typeof text) ?? 'en'] ?? text.en;
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = checked && selected === answer;
  const id = useId();
  const exercises = useExerciseProgress();
  // Lesson status is shown only under the exercise answered most recently.
  const showStatus = correct && exercises.last === id;

  useEffect(() => registerExercise(id), [id]);
  useEffect(() => {
    if (correct) completeExercise(id);
  }, [correct, id]);

  return (
    <div className="not-prose my-6 rounded-xl border bg-fd-card p-5">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-600">
        <CircleHelp className="size-4" />
        {t.exercise}
      </div>
      <p className="mb-4 font-medium">{question}</p>

      <div className="flex flex-col gap-2">
        {options.map((option, i) => {
          const state =
            checked && i === selected ? (i === answer ? 'right' : 'wrong') : selected === i ? 'selected' : 'idle';
          return (
            <button
              key={i}
              type="button"
              disabled={correct}
              onClick={() => {
                setSelected(i);
                setChecked(false);
              }}
              className={[
                'rounded-lg border px-4 py-2.5 text-left text-sm transition',
                state === 'right' && 'border-emerald-500 bg-emerald-500/10',
                state === 'wrong' && 'border-red-500 bg-red-500/10',
                state === 'selected' && 'border-fd-primary bg-fd-accent',
                state === 'idle' && 'hover:bg-fd-accent',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {looksLikeCode(option) ? <code className="font-mono">{option}</code> : option}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!correct && (
          <button
            type="button"
            disabled={!checked && selected === null}
            onClick={() => {
              if (checked) {
                setChecked(false);
                setSelected(null);
              } else setChecked(true);
            }}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {checked ? t.retry : t.check}
          </button>
        )}
        {checked && (
          <span
            className={`inline-flex items-center gap-1.5 text-sm font-medium ${correct ? 'text-emerald-600' : 'text-red-500'}`}
          >
            {correct ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
            {correct ? t.correct : t.wrong}
          </span>
        )}
      </div>

      {correct && children && <div className="mt-3 text-sm text-fd-muted-foreground">{children}</div>}
      {showStatus &&
        (allExercisesDone(exercises) ? (
          <div className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600" role="status">
            <CheckCircle2 aria-hidden="true" className="size-4" />
            {t.completed}
          </div>
        ) : (
          <div className="mt-3 inline-flex items-center gap-1.5 text-sm text-fd-muted-foreground" role="status">
            <CircleDashed aria-hidden="true" className="size-4" />
            {t.remaining(exercises.done, exercises.total)}
          </div>
        ))}
    </div>
  );
}
