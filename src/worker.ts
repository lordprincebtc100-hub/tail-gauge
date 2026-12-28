import { run, type Report } from "./engine.js";
export type RequestData = { text: string; parameter: number };
export type Reply = { report: Report } | { error: string };
export function handle({ text, parameter }: RequestData): Reply {
  try {
    return { report: run(text, parameter) };
  } catch (e) {
    return {
      error:
        e instanceof SyntaxError
          ? "Invalid JSON. Check brackets and commas."
          : e instanceof Error
            ? e.message
            : "Analysis failed",
    };
  }
}
self.onmessage = (event: MessageEvent<RequestData>) =>
  self.postMessage(handle(event.data));
