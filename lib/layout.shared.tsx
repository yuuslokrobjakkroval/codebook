import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { uiTranslations } from 'fumadocs-ui/i18n';
import { BookOpen } from 'lucide-react';
import { i18n, localePath } from './i18n';
import { appName, gitConfig } from './shared';
import { HeaderAccountLink, HeaderProfileMenu } from '@/components/header-account';

export const githubUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;

// UI strings for the Fumadocs interface (search, sidebar, table of contents, ...)
export const translations = i18n
  .translations()
  .extend(uiTranslations())
  .add({
    en: {
      displayName: 'English',
    },
    km: {
      displayName: 'ខ្មែរ',
      'Search(search trigger)': 'ស្វែងរក',
      'Search(search dialog)': 'ស្វែងរកឯកសារ',
      'No results found(search dialog)': 'រកមិនឃើញលទ្ធផល',
      'Search failed(search dialog)': 'ការស្វែងរកបរាជ័យ',
      'Open Search(search trigger)(aria-label)': 'បើកការស្វែងរក',
      'Close Search(search dialog)(aria-label)': 'បិទការស្វែងរក',
      'On this page(table of contents)': 'នៅលើទំព័រនេះ',
      'No Headings(table of contents)': 'គ្មានចំណងជើង',
      'Table of Contents(inline table of contents)': 'មាតិកា',
      'Next Page(pagination)': 'ទំព័របន្ទាប់',
      'Previous Page(pagination)': 'ទំព័រមុន',
      'Last updated on(page footer)': 'កែប្រែចុងក្រោយនៅ',
      'Edit on GitHub(edit page)': 'កែសម្រួលនៅលើ GitHub',
      'Choose a language(language switcher)': 'ជ្រើសរើសភាសា',
      'Language(language switcher)': 'ភាសា',
      'Theme(site menu)': 'រចនាប័ទ្ម',
      'Toggle Theme(theme switcher)(aria-label)': 'ប្តូររចនាប័ទ្ម',
      'Light(theme switcher)(aria-label)': 'ភ្លឺ',
      'Dark(theme switcher)(aria-label)': 'ងងឹត',
      'System(theme switcher)(aria-label)': 'តាមប្រព័ន្ធ',
      'Open Sidebar(aria-label)': 'បើករបារចំហៀង',
      'Close Sidebar(aria-label)': 'បិទរបារចំហៀង',
      'Open Sidebar(sidebar)(aria-label)': 'បើករបារចំហៀង',
      'Close Sidebar(sidebar)(aria-label)': 'បិទរបារចំហៀង',
      'Collapse Sidebar(sidebar)(aria-label)': 'បង្រួមរបារចំហៀង',
      'Show Sidebar(sidebar)': 'បង្ហាញរបារចំហៀង',
      'Hide Sidebar(sidebar)': 'លាក់របារចំហៀង',
      'Toggle Menu(home layout header)(aria-label)': 'បើក/បិទម៉ឺនុយ',
      'Copy Text(code block)(aria-label)': 'ចម្លងអត្ថបទ',
      'Copied Text(code block)(aria-label)': 'បានចម្លងអត្ថបទ',
      'Copy Anchor Link(heading anchor)(aria-label)': 'ចម្លងតំណ',
      'Copied Anchor Link(heading anchor)(aria-label)': 'បានចម្លងតំណ',
      'Skip to Content(skip link)': 'រំលងទៅខ្លឹមសារ',
      'Page Not Found(404 not found page)': 'រកមិនឃើញទំព័រ',
      'Back to Home(404 not found page)': 'ត្រឡប់ទៅទំព័រដើម',
      'The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.(404 not found page)':
        'ទំព័រដែលអ្នកកំពុងស្វែងរក ប្រហែលជាត្រូវបានលុប ប្តូរឈ្មោះ ឬមិនអាចប្រើបានជាបណ្តោះអាសន្ន។',
    },
  });

export function baseOptions(lang: string): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          <BookOpen className="size-5 text-orange-600" />
          <span className="font-semibold">{appName}</span>
        </>
      ),
      url: localePath(lang, '/'),
    },
    links: [
      // "My account" for signed-out visitors; hidden once signed in.
      { type: 'custom', children: <HeaderAccountLink lang={lang} /> },
      {
        type: 'icon',
        url: githubUrl,
        text: 'GitHub',
        label: 'GitHub',
        external: true,
        icon: (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
        ),
      },
      // Avatar profile menu, right of GitHub, once signed in.
      { type: 'custom', secondary: true, children: <HeaderProfileMenu lang={lang} /> },
    ],
  };
}
