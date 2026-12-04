'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { authClient } from '@/lib/auth-client';
import { useProgress } from './progress-provider';

type Course = {
  id: string;
  name: string;
  url: string;
  lessons: { id: string; title: string; url: string }[];
};

const copy = {
  en: {
    title: 'My account', signIn: 'Log in', signUp: 'Create account', signOut: 'Log out',
    name: 'Name', email: 'Email', password: 'Password', newPassword: 'Use at least 12 characters.',
    prompt: 'Log in to save your progress across devices. You can also study without an account.',
    loading: 'Loading…', working: 'Please wait…', courses: 'My courses',
    authError: 'Could not complete that request. Check your details and try again.',
    unavailable: 'Accounts are not available right now. You can still study as a guest.',
    progressError: 'Could not load or save your progress. Try again.',
    importLabel: 'Import progress from this browser',
    importDescription: 'Only import if these guest lessons are yours. This won’t overwrite your saved progress.',
    imported: 'Browser progress imported.', continue: 'Continue', start: 'Start course',
    lessonCount: (done: number, total: number) => `${done} of ${total} lessons complete`,
  },
  km: {
    title: 'គណនីរបស់ខ្ញុំ', signIn: 'ចូលគណនី', signUp: 'បង្កើតគណនី', signOut: 'ចាកចេញពីគណនី',
    name: 'ឈ្មោះ', email: 'អ៊ីមែល', password: 'ពាក្យសម្ងាត់', newPassword: 'ប្រើយ៉ាងតិច ១២ តួអក្សរ។',
    prompt: 'ចូលគណនីដើម្បីរក្សាទុកវឌ្ឍនភាពនៅលើឧបករណ៍ផ្សេងៗ។ អ្នកក៏អាចរៀនដោយមិនចាំបាច់មានគណនីដែរ។',
    loading: 'កំពុងផ្ទុក…', working: 'សូមរង់ចាំ…', courses: 'វគ្គសិក្សារបស់ខ្ញុំ',
    authError: 'មិនអាចបំពេញសំណើបានទេ។ សូមពិនិត្យព័ត៌មាន ហើយសាកល្បងម្តងទៀត។',
    unavailable: 'មិនអាចប្រើគណនីបាននៅពេលនេះទេ។ អ្នកនៅតែអាចរៀនជាភ្ញៀវ។',
    progressError: 'មិនអាចផ្ទុក ឬរក្សាទុកវឌ្ឍនភាពបានទេ។ សូមសាកល្បងម្តងទៀត។',
    importLabel: 'នាំចូលវឌ្ឍនភាពពីកម្មវិធីរុករកនេះ',
    importDescription: 'នាំចូលតែបើមេរៀនទាំងនេះជារបស់អ្នក។ វាមិនសរសេរជាន់លើវឌ្ឍនភាពដែលបានរក្សាទុកទេ។',
    imported: 'បាននាំចូលវឌ្ឍនភាពពីកម្មវិធីរុករក។', continue: 'បន្តរៀន', start: 'ចាប់ផ្តើមវគ្គសិក្សា',
    lessonCount: (done: number, total: number) => `បានបញ្ចប់ ${done}/${total} មេរៀន`,
  },
};

const input = 'mt-1 w-full rounded-md border bg-fd-background px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-primary';
const button = 'inline-flex min-h-10 items-center rounded-md border px-4 py-2 text-sm font-medium hover:bg-fd-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-primary disabled:opacity-60';

export function Account({ lang, courses }: { lang: keyof typeof copy; courses: Course[] }) {
  const text = copy[lang];
  const session = authClient.useSession();
  const progress = useProgress();
  const user = session.data?.user;
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [imported, setImported] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    setBusy(true);
    setMessage('');
    try {
      const result = register
        ? await authClient.signUp.email({ name: String(data.get('name') ?? '').trim(), email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) setMessage(result.error.status === 503 ? text.unavailable : text.authError);
    } catch {
      setMessage(text.authError);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setMessage('');
    setImported(false);
    try {
      const result = await authClient.signOut();
      if (result.error) setMessage(text.authError);
      else setRegister(false);
    } catch {
      setMessage(text.authError);
    } finally {
      setBusy(false);
    }
  }

  const completed = new Set(progress.lessonIds);
  const catalogIds = new Set(courses.flatMap(({ lessons }) => lessons.map(({ id }) => id)));
  const hasGuestProgress = progress.guestIds.some((id) => catalogIds.has(id));

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8">
      <h1 className="text-3xl font-semibold">{text.title}</h1>
      {session.isPending ? (
        <p className="mt-4" role="status">{text.loading}</p>
      ) : user ? (
        <>
          <section aria-label={text.title} className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5">
            <div className="min-w-0 break-words">
              <h2 className="text-lg font-semibold">{user.name}</h2>
              <p className="text-sm text-fd-muted-foreground">{user.email}</p>
            </div>
            <button className={button} type="button" disabled={busy} onClick={() => void signOut()}>
              {busy ? text.working : text.signOut}
            </button>
          </section>
          {hasGuestProgress && (
            <section className="mt-4 rounded-xl border p-5">
              <p className="mb-3 text-sm text-fd-muted-foreground">{text.importDescription}</p>
              <button className={button} type="button" disabled={!progress.ready || progress.saving}
                onClick={async () => setImported(await progress.importGuest())}>
                {text.importLabel}
              </button>
            </section>
          )}
          {imported && <p className="mt-4 text-sm" role="status">{text.imported}</p>}
          <h2 className="mb-4 mt-8 text-xl font-semibold">{text.courses}</h2>
          {progress.error ? (
            <p role="alert">{text.progressError}</p>
          ) : !progress.ready ? (
            <p role="status">{text.loading}</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => {
                const done = course.lessons.filter(({ id }) => completed.has(id)).length;
                const next = course.lessons.find(({ id }) => !completed.has(id));
                return (
                  <section key={course.id} className="rounded-xl border p-5">
                    <h3 className="font-semibold"><Link href={course.url}>{course.name}</Link></h3>
                    <p className="my-2 text-sm text-fd-muted-foreground">{text.lessonCount(done, course.lessons.length)}</p>
                    <progress aria-label={course.name} className="block w-full accent-emerald-600" max={course.lessons.length} value={done} />
                    {next && (
                      <Link className="mt-3 inline-block text-sm underline" href={done ? next.url : course.url}>
                        {done ? `${text.continue}: ${next.title}` : text.start}
                      </Link>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <section className="mt-4 max-w-md">
          <p className="mb-5 text-fd-muted-foreground">{text.prompt}</p>
          <div className="mb-4 flex gap-2">
            <button type="button" className={button} aria-pressed={!register} disabled={busy}
              onClick={() => { setRegister(false); setMessage(''); }}>{text.signIn}</button>
            <button type="button" className={button} aria-pressed={register} disabled={busy}
              onClick={() => { setRegister(true); setMessage(''); }}>{text.signUp}</button>
          </div>
          <form onSubmit={submit} className="grid gap-4 rounded-xl border p-5">
            {register && (
              <label>{text.name}<input name="name" className={input} required maxLength={100} autoComplete="name" /></label>
            )}
            <label>{text.email}<input name="email" type="email" className={input} required maxLength={254} autoComplete="email" /></label>
            <label>{text.password}
              <input key={String(register)} name="password" type="password" className={input} required
                minLength={register ? 12 : undefined} maxLength={128}
                autoComplete={register ? 'new-password' : 'current-password'}
                aria-describedby={register ? 'new-password-hint' : undefined} />
              {register && <span id="new-password-hint" className="text-xs text-fd-muted-foreground">{text.newPassword}</span>}
            </label>
            <button className={button} disabled={busy} type="submit">{busy ? text.working : register ? text.signUp : text.signIn}</button>
          </form>
        </section>
      )}
      {(message || session.error) && <p className="mt-4 text-sm text-red-600" role="alert">{message || text.unavailable}</p>}
    </main>
  );
}
