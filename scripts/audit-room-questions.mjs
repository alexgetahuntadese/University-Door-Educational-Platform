import { readdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const directory = join(dirname(fileURLToPath(import.meta.url)), "../src/data");
const files = (await readdir(directory)).filter((name) =>
  /^(grade(9Questions|10.*Questions|11.*Questions|11Biology|11Chemistry|11Physics|12.*Questions|12Mathematics)|matric20.*Questions|predicted2018MatricQuestions)\.ts$/.test(name));
const totals = {};
const normalize = (value) => value.trim().replace(/\s+/g, " ").toLowerCase();
for (const file of files) {
  const module = await import(pathToFileURL(join(directory, file)).href);
  const seen = new Set();
  const visited = new Set();
  const problems = {};
  const record = (kind, q) => {
    (problems[kind] ??= []).push({ id: q.id, question: process.argv.includes("--review") ? q.question : String(q.question).slice(0, 120),
      ...(kind === "invalidAnswer" && { answer: q.correct ?? q.correctAnswer, options: q.options }) });
    totals[kind] = (totals[kind] ?? 0) + 1;
  };
  function walk(value) {
    if (!value || typeof value !== "object" || visited.has(value)) return;
    visited.add(value);
    if ("question" in value && "options" in value) {
      const q = value;
      totals.questions = (totals.questions ?? 0) + 1;
      if (typeof q.question !== "string" || !q.question.trim()) { record("emptyStem", q); return; }
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.some((o) => typeof o !== "string" || !o.trim())) { record("invalidOptions", q); return; }
      if (new Set(q.options.map(normalize)).size !== q.options.length) record("duplicateOptions", q);
      const answer = q.correct ?? q.correctAnswer;
      if (typeof answer === "number" ? !Number.isInteger(answer) || answer < 0 || answer >= q.options.length : typeof answer !== "string" || !q.options.includes(answer)) record("invalidAnswer", q);
      const key = normalize(q.question);
      if (seen.has(key)) record("duplicateStem", q);
      seen.add(key);
      return;
    }
    for (const child of Object.values(value)) walk(child);
  }
  for (const value of Object.values(module)) walk(value);
  if (Object.keys(problems).length) console.log(file, JSON.stringify(Object.fromEntries(
    Object.entries(problems).map(([kind, items]) => [kind, { count: items.length, examples: process.argv.includes("--review") ? items : items.slice(0, 2) }]))));
}
console.log("TOTAL", JSON.stringify(totals));
