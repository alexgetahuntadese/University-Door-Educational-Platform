import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { getSeoCatalog } from './seo-catalog.mjs';

const origin = 'https://www.ethiomatric.com.et';
const template = await readFile('dist/index.html', 'utf8');
const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const topPages = [
  ['grades', 'Grade 9–12 Lessons and Quizzes', 'Explore Ethiopian curriculum subjects, chapter lessons and interactive quizzes for Grades 9–12.'],
  ['notes', 'Study Notes by Grade', 'Read study notes by grade and subject to revise Ethiopian curriculum topics.'],
  ['matric', 'Ethiopian Matric Past Papers', 'Practise Ethiopian university entrance exams with past papers organised by year, stream and subject.'],
  ['predicted-matric', 'Predicted Ethiopian Matric Questions', 'Practise predicted matric questions by stream and subject.'],
  ['exam-room', 'Online Exam Room', 'Create or join a timed online practice exam room with classmates.'],
  ['career-simulator', 'Career Guidance for Students', 'Explore career paths and plan your next steps after secondary school.'],
  ['books', 'Ethiopian Textbooks by Grade', 'Browse student textbooks by grade and subject, with book previews and PDF access.'],
  ['contact', 'Contact Simple Road', 'Find contact information for help with study notes, quizzes, matric past papers and your account.'],
  ['ethiopian-matric-exam', 'Ethiopian Matric Exam Guide', 'Learn about the Ethiopian university entrance exam and prepare with past papers.'],
  ['grade-12-euee-exam', 'Grade 12 EUEE Exam Guide', 'Explore the Grade 12 Ethiopian University Entrance Examination structure, subjects and preparation advice.'],
  ['past-papers-ethiopia', 'Ethiopian Past Papers Guide', 'Find Ethiopian matric past papers by year, stream and subject.'],
];
const catalog = await getSeoCatalog();
const grades = [9, 10, 11, 12];
const coreSubjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Geography', 'History', 'Economics'];
const pages = new Map(topPages.map(([slug, title, description]) => [`/${slug}`, { title, description }]));
for (const grade of grades) {
  pages.set(`/notes/${grade}`, {
    title: `Grade ${grade} Study Notes`,
    description: `Browse Ethiopian Grade ${grade} study notes by subject and revise chapter concepts for school exams.`,
  });
  pages.set(`/grade/${grade}/subjects`, {
    title: `Grade ${grade} Subjects and Quizzes`,
    description: `Explore Ethiopian Grade ${grade} subjects, chapter quizzes and practice questions.`,
  });
  for (const subject of coreSubjects) {
    const curriculum = catalog.get(grade)?.find((item) => item.name === subject);
    if (!curriculum?.chapters.length) continue;
    pages.set(`/notes/${grade}/${subject}`, {
      title: `Grade ${grade} ${subject} Study Notes`,
      description: `Review Ethiopian Grade ${grade} ${subject} study notes covering ${curriculum.chapters.length} chapters. ${curriculum.description}`,
      chapters: curriculum.chapters,
    });
    pages.set(`/grade/${grade}/subject/${subject}/chapters`, {
      title: `Grade ${grade} ${subject} Chapters and Quizzes`,
      description: `Explore ${curriculum.chapters.length} Ethiopian Grade ${grade} ${subject} chapters and practise with interactive quizzes. ${curriculum.description}`,
      chapters: curriculum.chapters,
    });
  }
}
const link = (url, label) => `<li><a href="${escape(url)}">${escape(label)}</a></li>`;
const relatedLinks = (url) => {
  const grade = url.match(/^\/(?:notes|grade)\/(\d+)/)?.[1];
  if (grade) {
    return [
      link('/notes', 'Study notes by grade'),
      link(`/grade/${grade}/subjects`, `Grade ${grade} quizzes`),
      ...coreSubjects.filter((subject) => pages.has(`/notes/${grade}/${subject}`)).map((subject) => link(`/notes/${grade}/${subject}`, `Grade ${grade} ${subject} notes`)),
      ...coreSubjects.filter((subject) => pages.has(`/grade/${grade}/subject/${subject}/chapters`)).map((subject) => link(`/grade/${grade}/subject/${subject}/chapters`, `Grade ${grade} ${subject} quizzes`)),
    ].join('');
  }
  return [
    ...topPages.filter(([slug]) => `/${slug}` !== url).map(([slug, title]) => link(`/${slug}`, title)),
    ...grades.map((grade) => link(`/notes/${grade}`, `Grade ${grade} study notes`)),
  ].join('');
};
const replaceRoot = (html, content) => html.replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root">${content}</div>`);
const rootContent = (title, description, url, chapters = []) => `<main class="seo-preview"><div class="seo-preview__content"><a class="seo-preview__brand" href="/"><img src="/logo.svg" alt="" />Simple Road</a><h1>${escape(title)}</h1><p>${escape(description)}</p>${chapters.length ? `<section class="seo-preview__chapters"><h2>Chapters in this subject</h2><ul>${chapters.map((chapter) => `<li>${escape(chapter)}</li>`).join('')}</ul></section>` : ''}<nav aria-label="Study resources"><ul>${relatedLinks(url)}</ul></nav></div></main>`;
for (const [url, { title, description, chapters }] of pages) {
  const canonical = `${origin}${url}`;
  const fullTitle = `${title} | Simple Road`;
  let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(fullTitle)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escape(description)}" />`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${canonical}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escape(fullTitle)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escape(description)}" />`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${canonical}" />`)
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${escape(fullTitle)}" />`)
    .replace(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${escape(description)}" />`)
    .replace(/<meta name="twitter:url"[^>]*>/, `<meta name="twitter:url" content="${canonical}" />`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const data = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url: canonical, isPartOf: { '@type': 'WebSite', name: 'Simple Road', url: `${origin}/` } }).replaceAll('<', '\\u003c');
  html = html.replace('</head>', `<script type="application/ld+json">${data}</script></head>`);
  html = replaceRoot(html, rootContent(title, description, url, chapters));
  const file = path.join('dist/seo-pages', `${url.slice(1)}.html`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
}
await writeFile('dist/index.html', replaceRoot(template, rootContent('Online Exam Room and Ethiopian Study Resources', 'Create or join an online exam room, practise with classmates and explore Grade 9–12 study notes, quizzes and matric past papers.', '/')));
// Serve private and interactive routes with noindex in the initial HTML as well.
const noindexHtml = replaceRoot(template
  .replace(/<title>[\s\S]*?<\/title>/, '<title>Simple Road</title>')
  .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, nofollow" />')
  .replace(/<link rel="canonical"[^>]*>/, '')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ''),
  '<main class="seo-preview"><div class="seo-preview__content"><p>Loading Simple Road…</p></div></main>');
await writeFile('dist/noindex.html', noindexHtml);
const urls = ['/', ...pages.keys()];
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${escape(origin + url)}</loc></url>`).join('\n')}\n</urlset>\n`);
const redirects = [...pages.keys()].map((url) => `${url} /seo-pages${url}.html 200`).join('\n');
await writeFile('dist/_redirects', `${redirects}\n/* /index.html 200\n`);
