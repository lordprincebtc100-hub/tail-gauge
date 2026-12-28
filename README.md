# TailGauge

Check latency percentiles against a service objective. This local web application and strict TypeScript library use three-way rank selection. The browser processes each batch in a dedicated worker. No server, API credentials or runtime packages are required.

## Quickstart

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
