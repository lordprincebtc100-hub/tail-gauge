import { run } from "../dist/engine.js";
import { readFileSync } from "node:fs";
console.log(
  JSON.stringify(
    run(
      readFileSync(0, "utf8"),
      process.argv[2] === undefined ? undefined : Number(process.argv[2]),
    ),
  ),
);
