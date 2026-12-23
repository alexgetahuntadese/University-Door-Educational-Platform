import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://www.ethiomatric.com.et';

const pageDescriptions: Record<string, string> = {
  'Career Simulator': 'Explore career paths, compare interests, and plan possible next steps after secondary school with Simple Road career guidance.',
  'Contact Us': 'Contact Simple Road for help with Ethiopian student study notes, quizzes, matric past papers, or your account.',
  'Ethiopian Matric Exam Guide': 'Learn how Ethiopia’s university entrance exam works, how to prepare by subject, and where to practise with matric past papers.',
  'Virtual Exam Room': 'Join or create a timed online practice exam room to prepare with classmates for Ethiopian school and entrance exams.',
  'Grade 12 EUEE Exam Guide': 'Explore the Grade 12 Ethiopian University Entrance Examination structure, subjects, scoring, and preparation advice.',
  Grades: 'Choose Grade 9, 10, 11, or 12 to explore Ethiopian curriculum subjects, lessons, and interactive practice quizzes.',
  'Create an Exam Room': 'Create a live, timed online exam room for students to practise together and review their answers.',
  'Join an Exam Room': 'Join a live online exam room with your session code and practise with classmates.',
  'Matric Exams': 'Practise Ethiopian university entrance exams with past papers organised by year, stream, and subject.',
  'Study Notes': 'Read concise study notes by grade and subject to review Ethiopian curriculum topics and prepare for exams.',
  'Past Papers Ethiopia': 'Find Ethiopian matric and university entrance exam past papers by year, stream, and subject, with practice tools.',
  'Predicted Matric Exams': 'Practise predicted Ethiopian matric exam questions by stream and subject, alongside past paper preparation.',
  'Books by Grade': 'Browse Ethiopian student textbooks by grade and subject, with book previews and PDF access.',
};

const setMeta = (attribute: 'name' | 'property', key: string, content: string) => {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
};

const isIndexablePath = (pathname: string) => {
  const path = pathname.replace(/\/$/, "") || "/";
  return path === "/" ||
    /^\/(grades|notes|matric|predicted-matric|exam-room|career-simulator|books|contact|ethiopian-matric-exam|grade-12-euee-exam|past-papers-ethiopia)$/.test(path) ||
    /^\/(notes|books)\/\d+(\/[^/]+)?$/.test(path) ||
    /^\/grade\/\d+\/(subjects|subject\/[^/]+\/chapters)$/.test(path) ||
    /^\/matric\/\d+(\/[^/]+)?$/.test(path);
};

const applyMetadata = (title: string, description: string, pathname: string) => {
  const canonicalUrl = `${SITE_URL}${pathname.replace(/\/$/, "") || "/"}`;
  const indexable = isIndexablePath(pathname);
  document.title = title;
  setMeta('name', 'description', description);
  setMeta('name', 'robots', indexable ? 'index, follow, max-image-preview:large' : 'noindex, nofollow');
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', indexable ? canonicalUrl : SITE_URL);
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setMeta('name', 'twitter:url', indexable ? canonicalUrl : SITE_URL);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!indexable) {
    canonical?.remove();
  } else {
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }
};

const routeTitles: Record<string, string> = {
  '/': 'Ethiopian Matric Exam Prep, Notes & Past Papers',
  '/grades': 'Grade 9–12 Lessons and Quizzes',
  '/notes': 'Study Notes by Grade',
  '/matric': 'Ethiopian Matric Past Papers',
  '/predicted-matric': 'Predicted Ethiopian Matric Questions',
  '/exam-room': 'Timed Online Exam Room',
  '/books': 'Ethiopian Textbooks by Grade',
  '/career-simulator': 'Career Guidance for Students',
  '/contact': 'Contact Simple Road',
  '/ethiopian-matric-exam': 'Ethiopian Matric Exam Guide',
  '/grade-12-euee-exam': 'Grade 12 EUEE Exam Guide',
  '/past-papers-ethiopia': 'Ethiopian Past Papers Guide',
};

const decodeSegment = (value: string) => {
  try { return decodeURIComponent(value); } catch { return value; }
};

// Sets a fresh default on every navigation, including while lazy pages load.
export const RouteMetadata = () => {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const path = pathname.replace(/\/$/, "") || "/";
    const parts = path.split('/').filter(Boolean).map(decodeSegment);
    const title = routeTitles[path] ??
      (parts[0] === 'notes' && parts[1] ? `Grade ${parts[1]} ${parts[2] ? parts[2] + ' ' : ''}Study Notes` :
       parts[0] === 'grade' && parts[1] ? `Grade ${parts[1]} ${parts[3] ? parts[3] + ' ' : ''}Subjects and Quizzes` :
       'Simple Road');
    applyMetadata(`${title} | Simple Road`, pageDescriptions[title] ?? 'Ethiopian study notes, quizzes, matric past papers and exam preparation on Simple Road.', pathname);
  }, [pathname]);
  return null;
};

export const usePageTitle = (title: string, pageDescription?: string) => {
  const { pathname } = useLocation();
  useEffect(() => {
    const description = pageDescription ?? pageDescriptions[title] ?? `${title} on Simple Road, a free Ethiopian student learning platform for study notes, quizzes, and matric exam preparation.`;
    applyMetadata(`${title} | Simple Road`, description, pathname);
  }, [title, pageDescription, pathname]);
};

export const useFullPageTitle = (title: string) => {
  const { pathname } = useLocation();
  useEffect(() => {
    applyMetadata(title, pageDescriptions[title] ?? 'Simple Road Ethiopian student learning platform.', pathname);
  }, [title, pathname]);
};
