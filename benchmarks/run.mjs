import { analyze } from "../dist/engine.js";
import { reference, generate } from "./reference.mjs";
import { execFileSync } from "node:child_process";
import { deepStrictEqual } from "node:assert";
import { cpus } from "node:os";
const n = 50000,
  input = generate(n),
  mode = process.argv[2];
if (mode) {
  const fn = mode === "engine" ? analyze : reference;
  for (let i = 0; i < 5; i++) fn(input);
  const times = [];
  for (let i = 0; i < 31; i++) {
    const start = performance.now();
    fn(input);
    times.push(performance.now() - start);
  }
  times.sort((x, y) => x - y);
  console.log(
    [
      times[15].toFixed(3),
      times[29].toFixed(3),
      Math.round((n * 1000) / times[15]),
      (process.resourceUsage().maxRSS / 1024).toFixed(1),
    ].join(" | "),
  );
} else {
  deepStrictEqual(analyze(input), reference(input));
  console.log(process.version, process.platform, process.arch, cpus()[0].model);
  console.log(
    "\n| Method | Median ms | p95 ms | Rows/s | Peak RSS MiB |\n|---|---:|---:|---:|---:|",
  );
  for (const key of ["engine", "baseline"])
    console.log(
      "|",
      key === "engine" ? "Three-way rank selection" : "Native numeric sort",
      "|",
      execFileSync(process.execPath, [process.argv[1], key], {
        encoding: "utf8",
      }).trim(),
      "|",
    );
}
