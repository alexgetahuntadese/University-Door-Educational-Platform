import test from "node:test";
import assert from "node:assert/strict";
import { isScoreableQuestion } from "../src/lib/questionIntegrity.ts";
import { matric2014ChemistryQuestions } from "../src/data/matric2014ChemistryQuestions.ts";
import { matric2017SocialMathQuestions } from "../src/data/matric2017SocialMathQuestions.ts";

test("incomplete and duplicate-choice questions cannot be scored", () => {
  const q = { question: "Choose a number", options: ["1", "2"], correctAnswer: 1 };
  assert.equal(isScoreableQuestion(q), true);
  assert.equal(isScoreableQuestion({ ...q, correctAnswer: -1 }), false);
  assert.equal(isScoreableQuestion({ ...q, options: ["2", "2"] }), false);
  assert.equal(isScoreableQuestion({ ...q, options: ["", "2"] }), false);
  assert.equal(isScoreableQuestion({ ...q, question: "See [Image: exam question image]" }, true), false);
  assert.equal(isScoreableQuestion({ ...q, question: "See [Image: https://example.com/figure.png]" }), false);
  assert.equal(isScoreableQuestion({ ...q, question: "See [Image: https://example.com/figure.png]" }, true), true);
});

test("reviewed chemistry and mathematics answers are scoreable", () => {
  const chemistry = matric2014ChemistryQuestions.find((q) => q.id === "m2014-chem-50");
  assert.equal(chemistry.options[chemistry.correctAnswer], "775 J");
  const math = matric2017SocialMathQuestions.find((q) => q.id === "m2017-social-math-37");
  assert.equal(math.options[math.correctAnswer], "16");
  assert.equal(isScoreableQuestion(chemistry), true);
  assert.equal(isScoreableQuestion(math), true);
});
