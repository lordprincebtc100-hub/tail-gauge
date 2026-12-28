import type { Reply, RequestData } from "./worker.js";
const form = document.querySelector("form")!,
  input = document.querySelector("textarea")!,
  parameter = document.querySelector<HTMLInputElement>("#parameter")!,
  status = document.querySelector("output")!,
  results = document.querySelector("dl")!,
  download = document.querySelector<HTMLAnchorElement>("a")!;
let worker: Worker | undefined;
function clear() {
  worker?.terminate();
  results.replaceChildren();
  status.textContent = "";
  if (download.href) URL.revokeObjectURL(download.href);
  download.removeAttribute("href");
  download.hidden = true;
}
form.oninput = clear;
form.onreset = clear;
form.onsubmit = (e) => {
  e.preventDefault();
  clear();
  status.textContent = "Calculating…";
  worker = new Worker(new URL("./worker.js", import.meta.url), {
    type: "module",
  });
  worker.onerror = () => {
    clear();
    status.textContent = "Worker unavailable. Check your server settings.";
  };
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    clear();
    if ("error" in data) {
      status.textContent = data.error;
      return;
    }
    status.textContent = "Analysis complete";
    for (const [key, value] of Object.entries(data.report)) {
      const term = document.createElement("dt"),
        metric = document.createElement("dd");
      term.textContent = key.replace(/([A-Z])/g, " $1");
      metric.textContent = value.toLocaleString();
      results.append(term, metric);
    }
    download.href = URL.createObjectURL(
      new Blob([JSON.stringify(data.report, null, 2)], {
        type: "application/json",
      }),
    );
    download.hidden = false;
  };
  worker.postMessage({
    text: input.value,
    parameter: parameter.valueAsNumber,
  } satisfies RequestData);
};
