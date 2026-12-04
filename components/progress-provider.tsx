'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { authClient } from '@/lib/auth-client';
import { readCompletedLessons, writeCompletedLessons } from '@/lib/lesson-progress';

type Remote = { userId: string; lessonIds: string[]; importedIds?: string[] };

type Progress = {
  lessonIds: string[];
  guestIds: string[];
  ready: boolean;
  saving: boolean;
  error: boolean;
  setCompleted: (lessonId: string, completed: boolean) => Promise<boolean>;
  importGuest: () => Promise<boolean>;
};

const ProgressContext = createContext<Progress | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const session = authClient.useSession();
  const userId = session.data?.user.id;
  const [guestIds, setGuestIds] = useState<string[] | null>(null);
  const [remote, setRemote] = useState<Remote | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const savingRef = useRef<string | null>(null);
  const sequence = useRef(0);

  useEffect(() => {
    const update = () => setGuestIds(readCompletedLessons());
    update();
    window.addEventListener('storage', update);
    window.addEventListener('lesson-progress-change', update);
    return () => {
      window.removeEventListener('storage', update);
      window.removeEventListener('lesson-progress-change', update);
    };
  }, []);

  useEffect(() => {
    setRemote(null);
    setError(false);
    sequence.current++;
    if (!userId) return;
    const controller = new AbortController();

    async function refresh() {
      if (savingRef.current === userId) return;
      const current = ++sequence.current;
      try {
        const response = await fetch('/api/progress', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Progress could not be read.');
        const data: Remote = await response.json();
        if (data.userId !== userId) throw new Error('Account changed.');
        if (!controller.signal.aborted && current === sequence.current) {
          setRemote(data);
          setError(false);
        }
      } catch {
        if (!controller.signal.aborted && current === sequence.current) setError(true);
      }
    }

    void refresh();
    window.addEventListener('focus', refresh);
    return () => {
      controller.abort();
      window.removeEventListener('focus', refresh);
    };
  }, [userId]);

  const save = useCallback(async (
    update: { lessonId: string; completed: boolean } | { lessonIds: string[] },
  ) => {
    if (!userId || savingRef.current) return false;
    savingRef.current = userId;
    setSaving(true);
    setError(false);
    const current = ++sequence.current;
    try {
      const response = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...update, userId }),
      });
      if (!response.ok) throw new Error('Progress could not be saved.');
      const data: Remote = await response.json();
      if (current !== sequence.current || data.userId !== userId) return false;
      // Import is opt-in, additive, and only clears IDs confirmed by the server.
      if (data.importedIds?.length) {
        const imported = new Set(data.importedIds);
        writeCompletedLessons(readCompletedLessons().filter((id) => !imported.has(id)));
      }
      setRemote(data);
      return true;
    } catch {
      if (current === sequence.current) setError(true);
      return false;
    } finally {
      savingRef.current = null;
      setSaving(false);
    }
  }, [userId]);

  const ready = !session.isPending && !session.error && (userId ? remote?.userId === userId : guestIds !== null);

  async function setCompleted(lessonId: string, completed: boolean) {
    if (!ready) return false;
    if (userId) return save({ lessonId, completed });
    const ids = new Set(readCompletedLessons());
    if (completed) ids.add(lessonId);
    else ids.delete(lessonId);
    writeCompletedLessons([...ids]);
    return true;
  }

  return (
    <ProgressContext.Provider value={{
      lessonIds: userId ? (remote?.userId === userId ? remote.lessonIds : []) : (guestIds ?? []),
      guestIds: guestIds ?? [],
      ready,
      saving,
      error: error || Boolean(session.error),
      setCompleted,
      importGuest: () => save({ lessonIds: readCompletedLessons() }),
    }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const progress = useContext(ProgressContext);
  if (!progress) throw new Error('Learning progress requires a ProgressProvider.');
  return progress;
}
