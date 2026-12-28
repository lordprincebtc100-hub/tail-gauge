import { cpSync } from "node:fs";
cpSync("web", "dist", { recursive: true });

// Keep the branch-based Pages site aligned with the standalone distribution.
for (const file of ["app.js", "worker.js", "engine.js", "style.css", "index.html"]) {
  cpSync("dist/" + file, file);
}
