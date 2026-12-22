import { useEffect } from 'react';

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

/**
 * Hook to set the document title for SEO
 * @param title - The page title (will be appended with " | Simple Road")
 */
export const usePageTitle = (title: string, pageDescription?: string) => {
  useEffect(() => {
    const fullTitle = `${title} | Simple Road`;
    const description = pageDescription ?? pageDescriptions[title] ?? `${title} on Simple Road, a free Ethiopian student learning platform for study notes, quizzes, and matric exam preparation.`;
    const canonicalUrl = `${SITE_URL}${window.location.pathname === '/' ? '/' : window.location.pathname.replace(/\/$/, '')}`;

    document.title = fullTitle;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:url', canonicalUrl);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    return () => {
      // Reset to default title when component unmounts
      document.title = 'Simple Road: Ethiopian Student Learning Platform';
    };
  }, [title, pageDescription]);
};

/**
 * Hook to set the document title without appending brand name
 * @param title - The full page title
 */
export const useFullPageTitle = (title: string) => {
  useEffect(() => {
    document.title = title;
    return () => {
      // Reset to default title when component unmounts
      document.title = 'Simple Road: Ethiopian Student Learning Platform';
    };
  }, [title]);
};
