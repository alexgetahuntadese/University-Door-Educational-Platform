type QuestionLike = { question: string; options: string[]; correct?: string; correctAnswer?: string | number };

/** Check that a question can be answered and scored using the material on the page. */
export function isScoreableQuestion(question: QuestionLike, allowImageUrls = false): boolean {
  if (!question || typeof question.question !== "string" || !question.question.trim() ||
      !Array.isArray(question.options) || question.options.length < 2 ||
      question.options.some((option) => typeof option !== "string" || !option.trim())) return false;
  // Preserve case because capitalization can be the subject of an English question.
  const options = question.options.map((option) => option.trim().replace(/\s+/g, " "));
  if (new Set(options).size !== options.length) return false;
  const answer = question.correct ?? question.correctAnswer;
  if (typeof answer === "number") {
    if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return false;
  } else if (typeof answer !== "string" || !question.options.includes(answer)) return false;
  const text = [question.question, ...question.options].join("\n");
  if (/see original (?:exam )?(?:figure|diagram|graph)/i.test(text)) return false;
  for (const match of text.matchAll(/\[Image:\s*([^\]]+)\]/gi)) {
    if (!allowImageUrls || !/^https?:\/\//i.test(match[1].trim())) return false;
  }
  return true;
}
