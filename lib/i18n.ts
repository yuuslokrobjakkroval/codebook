import { defineI18n } from 'fumadocs-core/i18n';

export const i18n = defineI18n({
  defaultLanguage: 'en',
  languages: ['en', 'km'],
  // Every language has its own prefix: /en/docs and /km/docs.
  // Visiting "/" redirects to the visitor's browser language.
  // content/docs/en/*.mdx and content/docs/km/*.mdx
  parser: 'dir',
});

/** Build a locale-aware URL, e.g. localePath('km', '/docs') -> '/km/docs' */
export function localePath(lang: string, path: string) {
  return path === '/' ? `/${lang}` : `/${lang}${path}`;
}
