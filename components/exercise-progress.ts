'use client';

import { useSyncExternalStore } from 'react';

/**
 * Tracks every exercise (<Quiz>) mounted on the current lesson page, so the
 * lesson is only marked complete once all of them are answered correctly.
 */
export type ExerciseProgress = {
  /** Exercises on the page. */
  total: number;
  /** Exercises answered correctly. */
  done: number;
  /** The exercise answered correctly most recently. */
  last?: string;
};

const exercises = new Map<string, boolean>();
const listeners = new Set<() => void>();
let last: string | undefined;
let snapshot: ExerciseProgress = { total: 0, done: 0 };
const serverSnapshot: ExerciseProgress = { total: 0, done: 0 };

function emit() {
  let done = 0;
  for (const correct of exercises.values()) if (correct) done++;
  snapshot = { total: exercises.size, done, last };
  for (const listener of listeners) listener();
}

/** Register an exercise on mount; call the returned function on unmount. */
export function registerExercise(id: string) {
  exercises.set(id, false);
  emit();
  return () => {
    exercises.delete(id);
    if (last === id) last = undefined;
    emit();
  };
}

export function completeExercise(id: string) {
  if (!exercises.has(id) || exercises.get(id)) return;
  exercises.set(id, true);
  last = id;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useExerciseProgress() {
  return useSyncExternalStore(subscribe, () => snapshot, () => serverSnapshot);
}

export function allExercisesDone({ total, done }: ExerciseProgress) {
  return total > 0 && done === total;
}
