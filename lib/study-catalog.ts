import { courses } from './courses';
import { i18n, localePath } from './i18n';
import { source } from './source';

export function studyCatalog(lang: string) {
  const lessons = source.getPages(lang).filter((page) => page.slugs.length >= 2);
  return courses.map(({ id, name }) => ({
    id,
    name,
    url: localePath(lang, '/docs/' + id),
    lessons: lessons.filter((page) => page.slugs[0] === id).map((page) => ({
      id: page.slugs.join('/'),
      title: page.data.title,
      url: page.url,
    })),
  })).filter((course) => course.lessons.length > 0);
}

let validIds: Set<string> | undefined;

export function validLessonIds() {
  return (validIds ??= new Set(
    i18n.languages.flatMap((lang) => studyCatalog(lang).flatMap(({ lessons }) => lessons.map(({ id }) => id))),
  ));
}
