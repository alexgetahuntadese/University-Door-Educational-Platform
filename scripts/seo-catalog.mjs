import { readFile } from 'node:fs/promises';
import ts from 'typescript';

// Read curriculum declarations without loading the large question banks.
async function declaration(file, name) {
  const source = ts.createSourceFile(file, await readFile(file, 'utf8'), ts.ScriptTarget.Latest, true);
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    const entry = statement.declarationList.declarations.find((item) => item.name.getText(source) === name);
    if (entry?.initializer) return entry.initializer;
  }
  throw new Error(`Missing curriculum declaration: ${name}`);
}

const literal = (node) => node && ts.isStringLiteralLike(node) ? node.text : '';
const property = (object, name) => object.properties.find((item) =>
  ts.isPropertyAssignment(item) && item.name.getText().replace(/^['"]|['"]$/g, '') === name)?.initializer;
const strings = (array) => array && ts.isArrayLiteralExpression(array) ? array.elements.map(literal).filter(Boolean) : [];

export async function getSeoCatalog() {
  const catalog = new Map();
  for (const grade of [9, 10, 11]) {
    const array = await declaration(`src/data/grade${grade}Subjects.ts`, `grade${grade}Subjects`);
    const subjects = array.elements.filter(ts.isObjectLiteralExpression).map((item) => ({
      name: literal(property(item, 'name')),
      description: literal(property(item, 'description')),
      chapters: strings(property(item, 'chapters')),
    })).filter((item) => item.name && !(grade === 11 && item.name === 'Amharic'));
    catalog.set(grade, subjects);
  }

  const grade12 = [];
  for (const [name, file, variable, description] of [
    ['Mathematics', 'grade12Mathematics', 'grade12Mathematics', 'Advanced mathematics including sequences, calculus, vectors and probability.'],
    ['Biology', 'grade12BiologyQuestions', 'grade12BiologyQuestions', 'Biology applications, biotechnology, genetics, evolution and ecology.'],
    ['Physics', 'grade12PhysicsQuestions', 'grade12PhysicsQuestions', 'Motion, fluids, electromagnetism, electronics and modern physics.'],
    ['Chemistry', 'grade12ChemistryQuestions', 'grade12ChemistryQuestions', 'Acid-base equilibrium, electrochemistry, polymers and industrial chemistry.'],
    ['English', 'grade12EnglishQuestions', 'grade12EnglishQuestions', 'Reading, writing, communication and language units.'],
    ['History', 'grade12HistoryQuestions', 'grade12HistoryQuestions', 'History of capitalism, colonialism, world wars, Ethiopia and Africa.'],
  ]) {
    const object = await declaration(`src/data/${file}.ts`, variable);
    grade12.push({ name, description, chapters: object.properties.map((item) => literal(item.name)).filter(Boolean) });
  }
  for (const [name, variable, description] of [
    ['Geography', 'grade12GeographyChapters', 'Plate tectonics, climate change, development and geographical enquiry.'],
    ['Economics', 'grade12EconomicsChapters', 'Macroeconomics, policy, taxation, poverty and economic reform.'],
  ]) {
    const array = await declaration('src/lib/notesData.ts', variable);
    grade12.push({ name, description, chapters: strings(array) });
  }
  catalog.set(12, grade12);
  return catalog;
}
