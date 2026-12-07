import { RootProvider } from 'fumadocs-ui/provider/next';
import { i18nProvider } from 'fumadocs-ui/i18n';
import { Geist, Inter, Noto_Sans_Khmer } from 'next/font/google';
import type { Metadata } from 'next';
import { translations } from '@/lib/layout.shared';
import { i18n } from '@/lib/i18n';
import { appName } from '@/lib/shared';
import '../global.css';
import { ProgressProvider } from '@/components/progress-provider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const khmer = Noto_Sans_Khmer({ subsets: ['khmer'], variable: '--font-khmer' });
// UI Arc display face for large headings (--font-display in components/arc/foundation.css)
const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });

export const metadata: Metadata = {
  title: { template: `%s | ${appName}`, default: appName },
  description: 'Free coding courses — Git, HTML, CSS, JavaScript and Python — in English and Khmer.',
};

export function generateStaticParams() {
  return i18n.languages.map((lang) => ({ lang }));
}

export default async function Layout({ params, children }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;

  return (
    <html
      lang={lang}
      className={`${inter.variable} ${khmer.variable} ${geist.variable}`}
      suppressHydrationWarning
    >
      <body className="flex flex-col min-h-screen">
        {/* Write both `class="dark"` (Fumadocs) and `data-theme="dark"` (UI Arc) */}
        <RootProvider
          i18n={i18nProvider(translations, lang)}
          theme={{ attribute: ['class', 'data-theme'] }}
        >
          <ProgressProvider>{children}</ProgressProvider>
        </RootProvider>
      </body>
    </html>
  );
}
