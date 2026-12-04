export const LESSON_PROGRESS_STORAGE_KEY = 'code-book:completed-lessons:v1';

export function readCompletedLessons(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(LESSON_PROGRESS_STORAGE_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function writeCompletedLessons(lessonIds: string[]) {
  try {
    window.localStorage.setItem(LESSON_PROGRESS_STORAGE_KEY, JSON.stringify(lessonIds));
  } catch {
    // Keep lesson reading available when browser storage is disabled or full.
  }
  window.dispatchEvent(new Event('lesson-progress-change'));
}
