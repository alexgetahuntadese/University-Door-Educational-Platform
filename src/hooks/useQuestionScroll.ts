import { useEffect, useRef } from 'react';

export const useQuestionScroll = (questionIndex: number) => {
  const questionRef = useRef<HTMLDivElement>(null);
  const previousIndex = useRef(questionIndex);

  useEffect(() => {
    if (previousIndex.current === questionIndex) return;
    previousIndex.current = questionIndex;
    questionRef.current?.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [questionIndex]);

  return questionRef;
};
