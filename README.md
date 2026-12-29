# Response Time Checker

[Open the calculator](https://lordprincebtc100-hub.github.io/tail-gauge/) · [Technical design](docs/ARCHITECTURE.md)

## How long do people wait for a reply?

A shop might answer most requests quickly while a few customers wait much longer. This tool shows typical waits, slower waits and how often the service misses your target.

## How it works

Enter one waiting time per request in microseconds. There are 1,000 microseconds in a millisecond. Imagine lining up the waits from shortest to longest. P50, P95 and P99 show the times by which at least 50%, 95% and 99% of requests finished.

## Try it in your browser

1. Copy `[1200,3590,7400,52000,90100]` into the box, including the square brackets.
2. Set the target to 50,000 microseconds (50 milliseconds).
3. Select **Analyze**. Your browser does the calculation on your device.

**Reading the report** — P50 is 7,400 microseconds (7.4 milliseconds). Both P95 and P99 are 90,100 because the list has only five entries. Breaches is 2 because the last two waits exceeded the target. A wait exactly on target passes.

Use many requests from a typical period before judging service quality. With a short list, one slow reply can determine both upper figures.

Choose **Download JSON** to save a copy of the results as a text file, or **Clear** to start again.

---

## A breach hidden by p99

With 99 observations at 50 and one at 500, the nearest-rank p99 is still 50. The breach count flags the one observation above the limit.

[Calculation](src/engine.ts) · [Regression test](tests/check.mjs) · [Related work: Downtime Calculator](https://github.com/lordprincebtc100-hub/outage-atlas) · [Portfolio](https://github.com/lordprincebtc100-hub/data-analysis-portfolio)

## Developer quickstart

Install Node.js 24 and run from the repository root.

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8080 in a modern browser. On Windows use `py -3` for Python. Paste `[1200,3590,7400,52000,90100]` and choose **Analyze** with default settings. Expect `{"p50": 7400, "p95": 90100, "p99": 90100, "breaches": 2}`. Download the report as JSON or clear the form.

## Contract

Request durations in whole microseconds. Use nonnegative JavaScript safe integers. Target (µs) defaults to 50000. Use an integer from 1 through 2,147,483,647. Supply 1 through 1,000,000 entries and at most 32 million characters to the text interface. Send integer literals without decimals or exponents. JSON numbers are parsed as IEEE 754 doubles before validation.

Partition a private array around its middle element into smaller, equal and larger bands. Recurse only into bands containing requested nearest ranks. Equal values resolve together. Subarrays beyond twice the logarithmic depth budget use numeric sort to bound adversarial work. Typical O(n) for three ranks, O(n log n) worst time assuming comparison sort and O(n) memory. Breaches strictly exceed target. Percentiles apply to raw observations and cannot be averaged across hosts.

## Integration

```js
import { analyze } from "./dist/engine.js"
console.log(analyze([1200,3590,7400,52000,90100]))
```

Use `run(text)` for JSON. Invalid inputs throw synchronously. Both functions leave caller arrays unchanged. Use `npm run build` before importing. The package exports the engine and its declarations.

**Batch pipeline** — feed a single JSON array from an export job. The optional argument overrides the default parameter where applicable.

```sh
node examples/batch.mjs < batch.json > report.json
```

**Observability pipeline** — extract `durationUs` from each newline-delimited JSON record and emit Prometheus text samples at default settings. Use one independent batch per invocation. Stage the output in a temporary file and rename on success for a node_exporter textfile collector.

```sh
node examples/telemetry.mjs < events.ndjson > report.tmp && mv report.tmp report.prom
```

Example events.ndjson

```jsonl
{"durationUs": 1200}
{"durationUs": 3590}
{"durationUs": 7400}
{"durationUs": 52000}
{"durationUs": 90100}
```

## Benchmark

Run `npm run bench`. This snapshot uses 50,000 synthetic observations, seed 17, default settings, five warmups and 31 timed calls per isolated Node process. Throughput uses median time. Peak resident memory includes the runtime, input generation and warmups. The engine validates input while the independent reference assumes valid data. Parsing and rendering are excluded. Hardware and scheduler load affect these numbers.

v24.22.3 linux x64 INTEL(R) XEON(R) PLATINUM 8573C

| Method | Median ms | p95 ms | Rows/s | Peak RSS MiB |
|---|---:|---:|---:|---:|
| Three-way rank selection | 6.212 | 9.414 | 8049510 | 48.9 |
| Native numeric sort | 36.993 | 84.840 | 1351606 | 64.5 |

## Deployment and maintenance

Run `npm run build` and publish only `dist/` on an HTTPS static host with JavaScript MIME types and module workers enabled. [Live application](https://lordprincebtc100-hub.github.io/tail-gauge/). GitHub Pages publishes the root of main on push. Run `npm test` and commit the refreshed root HTML, JavaScript and CSS alongside source changes. CI checks those files on three operating systems. Branch publishing runs independently of CI. The manual deploy job is for installations configured with GitHub Actions as the Pages source. See [architecture](docs/ARCHITECTURE.md), [contributing](CONTRIBUTING.md), [security](SECURITY.md) and [MIT license](LICENSE).

## Release and privacy

Use raw samples with consistent units. Never average percentiles across hosts. See the [deployment, data handling and recovery checklist](RELEASE.md).

## Operational report

Breach percentage counts waits strictly above the target. Read the sample count alongside p99. A small sample can hide rare delays.

### Optional request-based latency objective
Enter an objective percentage (0–100%, up to two decimal places) in addition to the latency threshold. The tool reports how many requests must be within the target, the exact allowed/remaining/excess breaches, actual percent meeting target, and sample resolution. For a batch of 99 requests at 50 µs plus one at 500 µs, a threshold of 50 µs and objective of 99.9% produce p99=50, one breach, zero allowed and one excess: the percentile alone looks good but the objective is missed. An objective of 99% permits exactly one breach. The report concerns only observed samples; use raw representative data with consistent units and count missing requests separately. It does not certify continuing service-level performance or contractual compliance.

Node integrations can call `latencyObjectiveReport(text, targetMicroseconds, "99.9")`. The original `run`, `analyze` and `operationalReport` contracts remain unchanged. Exact integer basis-point arithmetic, rather than the rounded descriptive percentage, drives budget decisions. The browser JSON export includes the observation count. The existing run and analyze functions retain their original result shape.
