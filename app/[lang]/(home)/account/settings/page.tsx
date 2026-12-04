import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { SettingsPage } from '@/components/blocks/SettingsPage';
import { localePath } from '@/lib/i18n';

export const metadata: Metadata = { title: 'Settings' };

export default async function Page({ params }: PageProps<'/[lang]/account/settings'>) {
  const { lang } = await params;
  if (lang !== 'en' && lang !== 'km') notFound();

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8">
      <Link
        href={localePath(lang, '/account')}
        className="inline-flex items-center gap-1.5 text-sm text-fd-muted-foreground transition-colors hover:text-fd-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {lang === 'km' ? 'គណនីរបស់ខ្ញុំ' : 'My account'}
      </Link>
      <h1 className="mt-3 mb-6 text-3xl font-semibold md:text-4xl">
        {lang === 'km' ? 'ការកំណត់' : 'Settings'}
      </h1>
      <SettingsPage lang={lang} />
    </main>
  );
}
