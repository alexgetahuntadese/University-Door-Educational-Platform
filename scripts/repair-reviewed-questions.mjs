// Reviewed corrections for questions whose answer follows from the text and choices.
import { readFile, writeFile } from "node:fs/promises";
const corrections = {
  matric2014ChemistryQuestions: {
    22: [2, "The list contains the Dalton, Thomson, Rutherford and Bohr models."],
    23: [1, "Copper has the ground-state configuration [Ar] 3d10 4s1."],
    24: [3, "Mendeleev arranged elements by atomic mass."],
    27: [1, "In the balanced equation, 2 moles of ethane produce 4 moles of carbon dioxide."],
    28: [1, "Temperature, concentration and surface area can affect the reaction rate."],
    29: [0, "A catalyst provides a pathway with lower activation energy."],
    30: [3, "At constant temperature and amount of gas, PV is constant."],
    31: [2, "Intermolecular forces act between molecules."],
    33: [0, "The central sulfur in SO2 has three electron domains and is sp2 hybridized."],
    35: [2, "Half-life is the time for the reactant concentration to fall to half its initial value."],
    37: [1, "A hypothesis is a testable proposed explanation or prediction."],
    38: [0, "Cathode rays consist of negatively charged electrons."],
    39: [2, "Photon energy is E = h times frequency."],
    41: [3, "H3PO4 can donate more than one proton."],
    42: [2, "Strong bases dissociate into ions, making their solutions good conductors."],
    44: [2, "Electrolysis uses electrical energy to drive chemical decomposition."],
    45: [2, "Lead-acid cells are connected in series to provide the battery voltage."],
    48: [2, "The carbonate ion, from a weak acid, hydrolyzes to make the solution basic."],
    49: [0, "An acid-base titration quantitatively determines an unknown concentration."],
    50: [2, "Heat absorbed and work done on the system are positive: 650 J + 125 J = 775 J."],
    51: [0, "A covalent bond involves a shared electron pair."],
  },
  matric2017SocialMathQuestions: {
    37: [2, "The sum is 1 + 3 + 5 + 7 = 16."],
    38: [1, "The highest power is 3, its coefficient is -1 and the constant is -sqrt(2)."],
    40: [2, "The inverse is the adjugate divided by the determinant, -6."],
    41: [2, "The sum of the first four odd positive integers is 16."],
    42: [1, "The polynomial has degree 3, leading coefficient -1 and constant -sqrt(2)."],
    43: [0, "The height difference is 14 m. Divide by tan(30 degrees) to get 14 sqrt(3) m."],
    44: [1, "Systematic sampling uses an interval calculated from population and sample size."],
    45: [1, "The left sides are proportional with factor -2, but the constants are not."],
    46: [3, "Subtract A from B to obtain (1, 3)."],
    47: [2, "The coefficient rows in x, y, z order are (1,0,1), (2,1,0), (1,2,1)."],
    49: [2, "A combination selects objects without regard to order."],
    50: [2, "Dispersion measures the spread of the data."],
    51: [2, "Writing both sides as powers of 2 gives 2x - 2 = -8x - 12, so x = -1."],
    52: [3, "There are 5 times 4 times 3 ordered choices, giving 60."],
    53: [3, "307 degrees equals 360 minus 53 degrees, so its sine equals sin(-53 degrees)."],
    54: [0, "For x nonzero, multiply by x squared to obtain (x + 1)(x - 4) <= 0."],
    55: [3, "The slope is (1 - (-1)) / (0 - 1) = -2."],
    56: [3, "The sign function takes values -1, 0 and 1, giving -1, 1 and 3."],
    58: [1, "The midpoint of 51-60 is 55.5, so the stated midpoint is false."],
    59: [3, "The derivative at 2 is 12 and f(2) = 5, giving y = 12x - 19."],
  },
};

for (const [file, entries] of Object.entries(corrections)) {
  const path = new URL(`../src/data/${file}.ts`, import.meta.url);
  let source = await readFile(path, "utf8");
  for (const [number, [answer, explanation]] of Object.entries(entries)) {
    const id = file.includes("Chemistry") ? `m2014-chem-${number}` : `m2017-social-math-${number}`;
    const start = source.indexOf(`id: "${id}"`);
    if (start < 0) throw new Error(`Missing ${id}`);
    const next = source.indexOf('id: "', start + 5);
    const end = next < 0 ? source.length : next;
    let block = source.slice(start, end);
    if (!block.includes("correctAnswer: -1")) {
      if (block.includes(`correctAnswer: ${answer},`)) continue;
      throw new Error(`Unexpected answer for ${id}`);
    }
    block = block.replace("correctAnswer: -1", `correctAnswer: ${answer}`)
      .replace(/explanation: "No explanation was provided in the source\."/, `explanation: ${JSON.stringify(explanation)}`);
    if (id === "m2014-chem-22") block = block.replace("Which of the following includes all of the known atomic models?", "Which list includes the Dalton, Thomson, Rutherford and Bohr atomic models?");
    if (id === "m2014-chem-23") block = block.replace("[Ar]4s^2 3d^10", "[Ar]3d^10 4s^1");
    if (id === "m2014-chem-27") block = block.replace("C2H6 (g) + 7O2", "2C2H6 (g) + 7O2");
    source = source.slice(0, start) + block + source.slice(end);
  }
  await writeFile(path, source);
}
