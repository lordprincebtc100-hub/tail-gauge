import { latencyObjectiveReport, operationalReport } from "./engine.js";
export function handle({ text, parameter, objectivePercent }) {
    try {
        return { report: objectivePercent === undefined ? operationalReport(text, parameter) : latencyObjectiveReport(text, parameter, objectivePercent) };
    }
    catch (e) {
        return {
            error: e instanceof SyntaxError
                ? "Invalid JSON. Check brackets and commas."
                : e instanceof Error
                    ? e.message
                    : "Analysis failed",
        };
    }
}
self.onmessage = (event) => self.postMessage(handle(event.data));
