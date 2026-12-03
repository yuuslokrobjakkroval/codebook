/**
 * The list of courses, used by the course tab bar and the home page.
 * `id` must match the folder name in content/docs/{en,km}/<id>.
 */
export type Course = {
  id: string;
  name: string;
  /** Tailwind text color for the course icon/accent */
  color: string;
  group: 'web' | 'frameworks' | 'backend' | 'programming' | 'tools';
  description: { en: string; km: string };
};

export const courses: Course[] = [
  {
    id: 'html',
    name: 'HTML',
    color: 'text-red-500',
    group: 'web',
    description: {
      en: 'The language for building web pages: elements, links, images, tables, forms and more.',
      km: 'ភាសាសម្រាប់បង្កើតទំព័រវេប៖ element, link, រូបភាព, តារាង, form និងច្រើនទៀត។',
    },
  },
  {
    id: 'css',
    name: 'CSS',
    color: 'text-blue-500',
    group: 'web',
    description: {
      en: 'Style web pages with colors, fonts, the box model, Flexbox, Grid and animations.',
      km: 'តុបតែងទំព័រវេបដោយពណ៌ ពុម្ពអក្សរ box model, Flexbox, Grid និង animation។',
    },
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    color: 'text-yellow-500',
    group: 'web',
    description: {
      en: 'Program the behavior of web pages: variables, functions, objects, the DOM and async code.',
      km: 'សរសេរកម្មវិធីគ្រប់គ្រងឥរិយាបថទំព័រវេប៖ variable, function, object, DOM និង async។',
    },
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    color: 'text-blue-600',
    group: 'web',
    description: {
      en: 'JavaScript with types: interfaces, generics and safer code that catches mistakes early.',
      km: 'JavaScript ដែលមាន type៖ interface, generic និងកូដដែលសុវត្ថិភាពជាង ចាប់កំហុសបានមុន។',
    },
  },
  {
    id: 'react',
    name: 'React',
    color: 'text-cyan-500',
    group: 'frameworks',
    description: {
      en: 'Build user interfaces from components: JSX, props, state, hooks and forms, with live examples.',
      km: 'បង្កើតចំណុចប្រទាក់អ្នកប្រើពី component៖ JSX, props, state, hook និង form ជាមួយឧទាហរណ៍ផ្ទាល់។',
    },
  },
  {
    id: 'python',
    name: 'Python',
    color: 'text-emerald-500',
    group: 'programming',
    description: {
      en: 'A simple, powerful language for scripts, data, automation and back-end development.',
      km: 'ភាសាងាយ និងមានឥទ្ធិពល សម្រាប់ script, ទិន្នន័យ, ស្វ័យប្រវត្តិកម្ម និង back-end។',
    },
  },
  {
    id: 'nodejs',
    name: 'Node.js',
    color: 'text-green-600',
    group: 'backend',
    description: {
      en: 'Run JavaScript on the server: modules, files, events, HTTP servers and Express APIs.',
      km: 'ដំណើរការ JavaScript នៅលើ server៖ module, ឯកសារ, event, HTTP server និង Express API។',
    },
  },
  {
    id: 'sql',
    name: 'SQL',
    color: 'text-sky-600',
    group: 'backend',
    description: {
      en: 'Query and change data in databases: SELECT, joins, grouping, tables and constraints.',
      km: 'សួរ និងកែប្រែទិន្នន័យក្នុងមូលដ្ឋានទិន្នន័យ៖ SELECT, join, ការដាក់ក្រុម, តារាង និង constraint។',
    },
  },
  {
    id: 'git',
    name: 'Git',
    color: 'text-orange-600',
    group: 'tools',
    description: {
      en: 'Track changes, work with branches, undo mistakes and collaborate on GitHub.',
      km: 'តាមដានការផ្លាស់ប្តូរ ធ្វើការជាមួយ branch ត្រឡប់កំហុស និងសហការលើ GitHub។',
    },
  },
];

export const groupNames: Record<Course['group'], { en: string; km: string }> = {
  web: { en: 'Web development', km: 'ការអភិវឌ្ឍវេប' },
  frameworks: { en: 'Frameworks', km: 'Framework' },
  backend: { en: 'Back-end & databases', km: 'Back-end និងមូលដ្ឋានទិន្នន័យ' },
  programming: { en: 'Programming languages', km: 'ភាសាសរសេរកម្មវិធី' },
  tools: { en: 'Tools', km: 'ឧបករណ៍' },
};
