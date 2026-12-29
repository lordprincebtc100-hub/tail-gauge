const form = document.querySelector("form"), input = document.querySelector("textarea"), parameter = document.querySelector("#parameter"), objective = document.querySelector("#objective"), status = document.querySelector("output"), results = document.querySelector("dl"), download = document.querySelector("a");
document.querySelector("#boot")?.remove();
let worker;
let timer;
function clear() {
    clearTimeout(timer);
    worker?.terminate();
    worker = undefined;
    results.replaceChildren();
    status.textContent = "";
    if (download.href)
        URL.revokeObjectURL(download.href);
    download.removeAttribute("href");
    download.hidden = true;
}
form.oninput = clear;
form.onreset = clear;
form.onsubmit = (e) => {
    e.preventDefault();
    clear();
    status.textContent = "Calculating…";
    try {
        const job = new Worker(new URL("./worker.js", import.meta.url), {
            type: "module",
        });
        worker = job;
        timer = setTimeout(() => {
            if (job === worker) {
                clear();
                status.textContent = "Analysis timed out. Try a smaller list.";
            }
        }, 30000);
        job.onerror = job.onmessageerror = () => {
            if (job !== worker)
                return;
            clear();
            status.textContent = "Worker unavailable. Check your server settings.";
        };
        job.onmessage = ({ data }) => {
            if (job !== worker)
                return;
            clear();
            if ("error" in data) {
                status.textContent = data.error;
                return;
            }
            status.textContent = "excessBreaches" in data.report
                ? (data.report.excessBreaches === 0 ? "Objective met in this sample" : "Objective missed in this sample")
                : "Analysis complete";
            for (const [key, value] of Object.entries(data.report)) {
                const term = document.createElement("dt"), metric = document.createElement("dd");
                term.textContent = key.replace(/([A-Z])/g, " $1");
                metric.textContent = value.toLocaleString(undefined, { maximumSignificantDigits: 16 });
                results.append(term, metric);
            }
            download.href = URL.createObjectURL(new Blob([JSON.stringify(data.report, null, 2)], {
                type: "application/json",
            }));
            download.hidden = false;
        };
        const request = { text: input.value, parameter: parameter.valueAsNumber };
        if (objective.value)
            request.objectivePercent = objective.value;
        worker.postMessage(request);
    }
    catch {
        clear();
        status.textContent =
            "Unable to start the analysis. Check browser support and reload.";
    }
};
export {};
