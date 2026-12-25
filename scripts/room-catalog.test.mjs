import test from "node:test";
import assert from "node:assert/strict";
import { loadRoomQuestions, roomSubjects, selectRoomQuestions, filterRoomQuestions, emptyRoomFilters, roomFilterOptions } from "../src/lib/roomQuestionCatalog.ts";

test("grade and chapter banks include valid multiple-choice questions", async () => {
  for (const [grade, subject] of [["9", "Mathematics"], ["10", "Biology"], ["11", "Mathematics"], ["12", "Mathematics"]]) {
    const questions = await loadRoomQuestions(grade, subject, "chapter");
    assert.ok(questions.length > 0, `${grade} ${subject}`);
    assert.ok(questions.every((q) => q.options.includes(q.correctAnswer) && q.chapter));
  }
});

test("matric, predicted and mixed sources can be selected", async () => {
  assert.deepEqual(roomSubjects("10", "matric"), []);
  const matric = await loadRoomQuestions("12", "Mathematics", "matric");
  const predicted = await loadRoomQuestions("12", "Mathematics", "predicted");
  const mixed = await loadRoomQuestions("12", "Mathematics", "mixed");
  assert.ok(matric.length && predicted.length);
  const selected = selectRoomQuestions(mixed, "TEST01");
  assert.equal(selected.length, 10);
  assert.deepEqual(new Set(selected.map((q) => q.source)), new Set(["chapter", "matric", "predicted"]));
  assert.deepEqual(selected, selectRoomQuestions(mixed, "TEST01"));
});

test("every offered grade chapter subject has questions", async () => {
  const empty = [];
  for (const grade of ["9", "10", "11", "12"]) {
    for (const subject of roomSubjects(grade, "chapter")) {
      if (!(await loadRoomQuestions(grade, subject, "chapter")).length) empty.push(`${grade}: ${subject}`);
    }
  }
  assert.deepEqual(empty, []);
});

test("paper year, stream and question format filters select matching questions", async () => {
  const questions = await loadRoomQuestions("12", "Mathematics", "mixed");
  assert.ok(roomFilterOptions(questions, "year").includes("2017"));
  assert.ok(roomFilterOptions(questions, "year").includes("2018"));
  const selected = filterRoomQuestions(questions, { ...emptyRoomFilters, year: "2017", stream: "social", questionType: "multiple-choice" });
  assert.ok(selected.length > 0);
  assert.ok(selected.every((q) => q.year === "2017" && q.stream === "social" && q.questionType === "multiple-choice"));
  const chapter = await loadRoomQuestions("9", "Mathematics", "chapter");
  assert.ok(roomFilterOptions(chapter, "questionType").length > 0);
});
