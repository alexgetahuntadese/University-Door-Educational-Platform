import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const origin = 'https://www.ethiomatric.com.et';
const pages = [
  ['grades', 'Grade 9–12 Lessons and Quizzes', 'Explore Ethiopian curriculum subjects, chapter lessons and interactive quizzes for Grades 9, 10, 11 and 12.'],
  ['notes', 'Study Notes by Grade', 'Read study notes by grade and subject to revise Ethiopian curriculum topics and prepare for exams.'],
  ['matric', 'Ethiopian Matric Past Papers', 'Practise Ethiopian university entrance exams with past papers organised by year, stream and subject.'],
  ['predicted-matric', 'Predicted Ethiopian Matric Questions', 'Practise predicted matric questions by stream and subject as part of your exam preparation.'],
  ['exam-room', 'Online Exam Room', 'Create or join a timed online practice exam room with classmates.'],
  ['career-simulator', 'Career Guidance for Students', 'Explore career paths and plan your next steps after secondary school.'],
  ['books', 'Ethiopian Textbooks by Grade', 'Browse student textbooks by grade and subject, with book previews and PDF access.'],
  ['contact', 'Contact Simple Road', 'Find contact information for help with study notes, quizzes, matric past papers and your account.'],
  ['ethiopian-matric-exam', 'Ethiopian Matric Exam Guide', 'Learn about the Ethiopian university entrance exam and find ways to prepare with past papers.'],
  ['grade-12-euee-exam', 'Grade 12 EUEE Exam Guide', 'Explore the Grade 12 Ethiopian University Entrance Examination structure, subjects and preparation advice.'],
  ['past-papers-ethiopia', 'Ethiopian Past Papers Guide', 'Find Ethiopian matric past papers by year, stream and subject and learn how to practise with them.'],
];
const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const template = await readFile('dist/index.html', 'utf8');
const linkList = (current) => pages.filter(([slug]) => slug !== current)
  .map(([slug, title]) => `<li><a href="/${slug}">${escapeHtml(title)}</a></li>`).join('');
const staticContent = (title, description, current) => `<main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p><nav aria-label="Study resources"><ul>${current ? '<li><a href="/">Simple Road Home</a></li>' : ''}${linkList(current)}</ul></nav></main>`;
const replaceRoot = (html, content) => html.replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root">${content}</div>`);
await mkdir('dist/seo-pages', { recursive: true });
for (const [slug, title, description] of pages) {
  const url = `${origin}/${slug}`;
  const fullTitle = `${title} | Simple Road`;
  let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(fullTitle)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(description)}" />`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escapeHtml(fullTitle)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escapeHtml(description)}" />`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${escapeHtml(fullTitle)}" />`)
    .replace(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${escapeHtml(description)}" />`)
    .replace(/<meta name="twitter:url"[^>]*>/, `<meta name="twitter:url" content="${url}" />`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const data = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url, isPartOf: { '@type': 'WebSite', name: 'Simple Road', url: `${origin}/` } }).replaceAll('<', '\\u003c');
  html = html.replace('</head>', `<script type="application/ld+json">${data}</script></head>`);
  html = replaceRoot(html, staticContent(title, description, slug));
  await writeFile(path.join('dist/seo-pages', `${slug}.html`), html);
}
await writeFile('dist/index.html', replaceRoot(template, staticContent('Simple Road Ethiopian Matric Exam Preparation', 'Study notes, quizzes and matric past papers for Ethiopian students in Grades 9–12.', '')));
const redirects = pages.map(([slug]) => `/${slug} /seo-pages/${slug}.html 200`).join('\n');
await writeFile('dist/_redirects', `${redirects}\n/* /index.html 200\n`);
