import { latencyObjectiveReport, operationalReport } from "./engine.js";
export type RequestData = { text: string; parameter: number; objectivePercent?: string };
export type Reply = { report: ReturnType<typeof operationalReport> | ReturnType<typeof latencyObjectiveReport> } | { error: string };
export function handle({ text, parameter, objectivePercent }: RequestData): Reply {
  try {
    return { report: objectivePercent === undefined ? operationalReport(text, parameter) : latencyObjectiveReport(text, parameter, objectivePercent) };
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
