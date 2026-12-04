import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { uiTranslations } from 'fumadocs-ui/i18n';
import { BookOpen } from 'lucide-react';
import { i18n, localePath } from './i18n';
import { appName, gitConfig } from './shared';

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
    links: [{ text: lang === 'km' ? 'គណនី' : 'My account', url: localePath(lang, '/account') }],
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}
