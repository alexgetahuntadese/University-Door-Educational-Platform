// Load the Vite question catalog in Node's test runner.
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve as resolvePath, dirname } from "node:path";
import ts from "typescript";

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/")) specifier = new URL("../src/" + specifier.slice(2), import.meta.url).href;
  if ((specifier.startsWith(".") || specifier.startsWith("file:")) && !/\.[a-z]+$/i.test(specifier)) {
    const url = new URL(specifier + ".ts", context.parentURL);
    try { await readFile(url); return { url: url.href, shortCircuit: true }; } catch {}
  }
  return next(specifier, context);
}

export async function load(url, context, next) {
  if (!url.endsWith(".ts")) return next(url, context);
  let source = await readFile(fileURLToPath(url), "utf8");
  if (url.endsWith("/roomQuestionCatalog.ts")) {
    const dir = resolvePath(dirname(fileURLToPath(url)), "../data");
    const files = await readdir(dir);
    for (const [glob, pattern] of [
      ['import.meta.glob("../data/grade{9Questions,10*Questions,11*Questions,11Biology,11Chemistry,11Physics,12*Questions,12Mathematics}.ts")', /^grade(9Questions|10.*Questions|11.*Questions|11Biology|11Chemistry|11Physics|12.*Questions|12Mathematics)\.ts$/],
      ['import.meta.glob("../data/matric20*Questions.ts")', /^matric20.*Questions\.ts$/],
    ]) {
      const entries = files.filter((name) => pattern.test(name)).map((name) =>
        `"${"../data/" + name}": () => import("${"../data/" + name}")`);
      source = source.replace(glob, `({${entries.join(",")}})`);
    }
  }
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return { format: "module", source: output, shortCircuit: true };
}
