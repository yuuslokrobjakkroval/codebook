"use client";

import { useEffect } from "react";
import { useProgress } from "./progress-provider";
import { allExercisesDone, useExerciseProgress } from "./exercise-progress";

type Lesson = { id: string };

const copy = {
  en: {
    label: "Course progress",
    lessons: (done: number, total: number) =>
      `${done} of ${total} lessons complete`,
  },
  km: {
    label: "វឌ្ឍនភាពវគ្គសិក្សា",
    lessons: (done: number, total: number) => `${done}/${total} មេរៀនបានបញ្ចប់`,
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
  const { lessonIds: completedIds, ready, setCompleted } = useProgress();
  const text = copy[lang === "km" ? "km" : "en"];

  const completed = lessons.filter((lesson) =>
    completedIds.includes(lesson.id),
  ).length;
  const percent = lessons.length
    ? Math.round((completed / lessons.length) * 100)
    : 0;
  // A lesson counts as complete only once every exercise on the page is correct.
  const lessonDone = allExercisesDone(useExerciseProgress());
  useEffect(() => {
    if (!lessonId || !ready || !lessonDone || completedIds.includes(lessonId))
      return;
    void setCompleted(lessonId, true);
  }, [lessonId, ready, lessonDone, completedIds, setCompleted]);

  return (
    <div className="w-full border-b bg-fd-background py-3">
      <div className="mx-auto flex max-w-7xl flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-fd-muted-foreground">
          <span>
            {courseName} · {text.label}
          </span>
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
      </div>
    </div>
  );
}
