import { notFound } from 'next/navigation';
import { Account } from '@/components/account';
import { studyCatalog } from '@/lib/study-catalog';

export default async function Page({ params }: PageProps<'/[lang]/account'>) {
  const { lang } = await params;
  if (lang !== 'en' && lang !== 'km') notFound();
  return <Account lang={lang} courses={studyCatalog(lang)} />;
}
