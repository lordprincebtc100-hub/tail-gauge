import { cpSync } from "node:fs";
cpSync("web", "dist", { recursive: true });
