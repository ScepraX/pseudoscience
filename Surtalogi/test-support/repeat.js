// Every Veld runs by chance, so one pass of a test says little. This runs each
// test by itself, over and over, and says how often it failed (Node 22.15+):
//
//   npm run repeat                every test, three seconds each
//   npm run repeat -- 30 Gevoel   thirty seconds each, those named so
//
// What fails here fails by a state its Veld comes to now and then: find that
// state. A longer wait or a wider tolerance only hides it.
import { fork } from "node:child_process";
import { readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

const LEAST = 20;
const [seconds = "3", named = "", part] = process.argv.slice(2);

// The tests, as their files hand them to a stand-in for node:test.
async function gather() {
  const tests = [];
  let file;
  globalThis.keepTest = (name, ...rest) => { tests.push({ file, name, run: rest.at(-1) }); };
  registerHooks({
    resolve: (name, context, next) => (name === "node:test"
      ? { url: "data:text/javascript,export default globalThis.keepTest", format: "module", shortCircuit: true }
      : next(name, context))
  });
  const folder = new URL("../test/", import.meta.url);
  for (file of readdirSync(folder).filter((name) => name.endsWith(".test.js")).sort()) await import(new URL(file, folder));
  return tests.filter((test) => `${test.file} ${test.name}`.includes(named));
}

async function repeat({ file, name, run }) {
  const until = performance.now() + 1000 * seconds;
  const told = { file, name, runs: 0, failed: 0, first: null };
  while (told.runs < LEAST || performance.now() < until) {
    told.runs += 1;
    try {
      await run();
    } catch (error) {
      told.failed += 1;
      told.first ??= error.stack;
    }
  }
  return told;
}

if (part === undefined) {
  // Half of what the machine can run at once, so it stays free for the rest.
  const parts = Math.max(1, availableParallelism() >> 1);
  const told = [];
  await Promise.all(Array.from({ length: parts }, (_, k) => new Promise((done, fail) => {
    fork(fileURLToPath(import.meta.url), [seconds, named, `${k}/${parts}`])
      .on("message", (one) => told.push(one))
      .on("exit", (code) => (code === 0 ? done() : fail(new Error(`A part stopped with code ${code}.`))));
  })));
  const failed = told.filter((one) => one.failed > 0).sort((a, b) => b.failed / b.runs - a.failed / a.runs);
  for (const { file, name, runs, failed: times, first } of failed) console.log(`${times} of ${runs} runs failed: ${file}, ${name}\n${first}\n`);
  console.log(`${told.length} tests, each run ${Math.min(...told.map(({ runs }) => runs))} times or more: ${failed.length === 0 ? "none failed" : `${failed.length} failed`}.`);
  process.exitCode = failed.length === 0 && told.length > 0 ? 0 : 1;
} else {
  const [k, parts] = part.split("/").map(Number);
  for (const test of (await gather()).filter((_, at) => at % parts === k)) process.send(await repeat(test));
  process.disconnect();
}
