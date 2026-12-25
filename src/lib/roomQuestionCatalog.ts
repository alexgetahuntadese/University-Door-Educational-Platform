import { grade9Subjects } from "@/data/grade9Subjects";
import { isScoreableQuestion } from "@/lib/questionIntegrity";

export type RoomSource = "chapter" | "matric" | "predicted" | "mixed";
export type RoomQuestion = {
  question: string;
  options: string[];
  correctAnswer: string;
  chapter?: string;
  difficulty?: string;
  source?: "chapter" | "matric" | "predicted";
  year?: string;
  stream?: "natural" | "social";
  questionType?: string;
};
export type RoomFilters = { year: string; stream: string; chapter: string; difficulty: string; questionType: string };
export const emptyRoomFilters: RoomFilters = { year: "all", stream: "all", chapter: "all", difficulty: "all", questionType: "all" };
export const questionTypeLabels: Record<string, string> = {
  "multiple-choice": "Multiple choice", "true-false": "True or false", "fill-blank": "Fill in the blank",
  matching: "Matching", "word-puzzle": "Word puzzle", "drag-drop": "Drag and drop",
};
const filterValue = (q: RoomQuestion, key: keyof RoomFilters) => q[key] || "unlabeled";
export function filterRoomQuestions(pool: RoomQuestion[], filters: RoomFilters): RoomQuestion[] {
  return pool.filter((q) => (Object.keys(filters) as (keyof RoomFilters)[])
    .every((key) => filters[key] === "all" || filterValue(q, key) === filters[key]));
}
export function roomFilterOptions(pool: RoomQuestion[], key: keyof RoomFilters): string[] {
  return [...new Set(pool.map((q) => filterValue(q, key)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}
export function roomQuestionId(q: RoomQuestion): string {
  return JSON.stringify([q.source, q.year, q.stream, q.chapter, q.question, q.options]);
}
export function roomQuestionContentId(q: RoomQuestion): string {
  return JSON.stringify([q.question.trim(), [...q.options].sort()]);
}

const gradeFiles: Record<string, Record<string, string>> = {
  "10": { Mathematics: "MathematicsQuestions", Physics: "PhysicsQuestions", Chemistry: "ChemistryQuestions", Biology: "BiologyQuestions", English: "EnglishQuestions", "Civic Education": "CivicsQuestions", Geography: "GeographyQuestions", History: "HistoryQuestions", Amharic: "AmharicQuestions", Economics: "EconomicsQuestions" },
  "11": { Mathematics: "MathematicsQuestions", Agriculture: "AgricultureQuestions", Biology: "Biology", Chemistry: "Chemistry", Physics: "Physics", English: "EnglishQuestions", Geography: "GeographyQuestions", History: "HistoryQuestions", Amharic: "AmharicQuestions", Civics: "CivicsQuestions", Economics: "EconomicsQuestions" },
  "12": { Mathematics: "Mathematics", Agriculture: "AgricultureQuestions", Biology: "BiologyQuestions", Chemistry: "ChemistryQuestions", Physics: "PhysicsQuestions", English: "EnglishQuestions", Geography: "GeographyQuestions", History: "HistoryQuestions", Civics: "CivicsQuestions", Economics: "EconomicsQuestions", IT: "ITQuestions", Amharic: "AmharicQuestions" },
};
const modules = import.meta.glob("../data/grade{9Questions,10*Questions,11*Questions,11Biology,11Chemistry,11Physics,12*Questions,12Mathematics}.ts");
const matricModules = import.meta.glob("../data/matric20*Questions.ts");
const subjectsForMatric = ["Mathematics", "Physics", "Chemistry", "Biology", "English", "Civics", "History", "Geography", "Economics", "Scholastic Aptitude Test"];
const subjectKey = (value: string) => ["Civic Education", "Citizenship Education"].includes(value) ? "Civics" : value === "Information Technology" ? "IT" : value;

export function roomSubjects(grade: string, source: RoomSource): string[] {
  const chapter = grade === "9" ? grade9Subjects.map((s) => s.name) : Object.keys(gradeFiles[grade] ?? {});
  if (source === "matric" || source === "predicted") return grade === "12" ? subjectsForMatric : [];
  return [...new Set([...chapter, ...(source === "mixed" && grade === "12" ? subjectsForMatric : [])])].sort();
}

function collect(value: unknown, chapter = "", difficulty = ""): RoomQuestion[] {
  if (Array.isArray(value)) return value.flatMap((item) => collect(item, chapter, difficulty));
  if (!value || typeof value !== "object") return [];
  const item = value as Record<string, any>;
  if (typeof item.question === "string" && Array.isArray(item.options)) {
    const answer = item.correct ?? item.correctAnswer;
    const correctAnswer = typeof answer === "number" ? item.options[answer] : answer;
    if (!item.question.trim() || item.question.length > 2000 || typeof correctAnswer !== "string" || !correctAnswer || !item.options.includes(correctAnswer) || item.options.length < 2 || item.options.length > 10 || !item.options.every((o: unknown) => typeof o === "string" && o.length <= 500)) return [];
    const normalized: RoomQuestion = {
      question: item.question, options: item.options, correctAnswer,
      chapter: chapter || (typeof item.chapter === "string" ? item.chapter : ""),
      difficulty: String(item.difficulty ?? difficulty).toLowerCase(),
      questionType: typeof item.questionType === "string" && item.questionType ? item.questionType
        : item.options.length === 2 && item.options.every((o: string) => /^(true|false)$/i.test(o.trim())) ? "true-false" : "multiple-choice",
    };
    return isScoreableQuestion(normalized, true) ? [normalized] : [];
  }
  return Object.entries(item).flatMap(([key, child]) => {
    const level = ["easy", "medium", "hard"].includes(key.toLowerCase());
    return collect(child, level ? chapter : key, level ? key : difficulty);
  });
}

export async function loadRoomQuestions(grade: string, subject: string, source: RoomSource): Promise<RoomQuestion[]> {
  const chapter = async () => {
    const file = grade === "9" ? "grade9Questions" : gradeFiles[grade]?.[subject] && `grade${grade}${gradeFiles[grade][subject]}`;
    const load = file && modules[`../data/${file}.ts`];
    if (!load) return [];
    const data = await load() as Record<string, any>;
    const bank = grade === "9" ? data.bank?.[subject] : data[file as string] ?? data[(file as string).replace(/Questions$/, "")];
    return collect(bank);
  };
  const matric = async () => {
    if (grade !== "12") return [];
    const suffix = subjectKey(subject).replace("Mathematics", "Math").replace("Scholastic Aptitude Test", "ScholasticAptitude").replace(/\s/g, "");
    const paperSuffix = suffix === "ScholasticAptitude" ? "(ScholasticAptitude|Sat)" : suffix;
    const files = Object.entries(matricModules).filter(([path]) =>
      new RegExp(`/matric20\\d{2}(Social)?${paperSuffix}Questions\\.ts$`).test(path));
    return (await Promise.all(files.map(async ([path, load]) => {
      const name = path.split("/").pop()!.replace(".ts", "");
      const year = name.slice(6, 10);
      const stream = name.includes("Social") ? "social" : "natural";
      const data = await load() as Record<string, unknown>;
      return collect(data[name]).map((q) => ({ ...q, year, stream: stream as "natural" | "social" }));
    }))).flat();
  };
  const predicted = async () => {
    if (grade !== "12") return [];
    const data = await import("@/data/predicted2018MatricQuestions");
    const suffix = subjectKey(subject).replace("Mathematics", "Math").replace("Scholastic Aptitude Test", "ScholasticAptitude").replace(/\s/g, "");
    return ["Natural", "Social"].flatMap((stream) => collect(
      (data as Record<string, unknown>)[`predicted2018${stream}${suffix}Questions`])
      .map((q) => ({ ...q, year: "2018", stream: stream.toLowerCase() as "natural" | "social" })));
  };
  const names: ("chapter" | "matric" | "predicted")[] = source === "mixed" ? ["chapter", "matric", "predicted"] : [source];
  const groups = await Promise.all(names.map(async (name) =>
    (await (name === "chapter" ? chapter() : name === "matric" ? matric() : predicted())).map((q) => ({ ...q, source: name }))));
  // Interleave sources so a mixed room can include each available bank.
  const result: RoomQuestion[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < Math.max(0, ...groups.map((g) => g.length)); i++) {
    for (const group of groups) {
      const q = group[i];
      const key = q && JSON.stringify([q.source, q.year, q.stream, q.chapter, q.question.trim(), [...q.options].sort()]);
      if (q && !seen.has(key)) { seen.add(key); result.push(q); }
    }
  }
  return result;
}

export function selectRoomQuestions(pool: RoomQuestion[], seed: string, count = 10): RoomQuestion[] {
  const hash = (value: string) => {
    let h = 2166136261;
    for (let i = 0; i < value.length; i++) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  const seen = new Set<string>();
  const unique = pool.filter((q) => {
    const key = roomQuestionContentId(q);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const ordered = unique.sort((a, b) => hash(seed + a.question) - hash(seed + b.question) || a.question.localeCompare(b.question));
  const first = [...new Set(ordered.map((q) => q.source))].map((source) => ordered.find((q) => q.source === source)!);
  return [...first, ...ordered.filter((q) => !first.includes(q))].slice(0, count);
}
