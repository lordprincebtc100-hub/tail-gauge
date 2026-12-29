# Response Time Checker architecture

## Decision and invariant

Check latency percentiles against a service objective. The library accepts request durations in whole microseconds. Partition a private array around its middle element into smaller, equal and larger bands. Recurse only into bands containing requested nearest ranks. Equal values resolve together. Subarrays beyond twice the logarithmic depth budget use numeric sort to bound adversarial work. Typical O(n) for three ranks, O(n log n) worst time assuming comparison sort and O(n) memory. Breaches strictly exceed target. Percentiles apply to raw observations and cannot be averaged across hosts.

The implementation specializes an established algorithm. The independent comparison path uses native numeric sort. Both must agree on the complete report. See [the test suite](../tests/check.mjs) for seeded differential checks and boundary cases.

## Data flow diagram

```mermaid
flowchart LR
    Analyst -->|JSON text| UI[Browser form]
    UI -->|structured clone| W[Dedicated worker]
    W -->|run| V[Parse and validate]
    V -->|accepted batch| A[Three-way rank selection]
    A -->|numeric report| W
    V -->|input error| W
    W -->|reply| UI
    UI -->|explicit download| File[(Local JSON)]
    Pipeline -->|typed observations| A
```

## Logical ERD

The model exists in memory for one invocation. Position is the array index. No persistent IDs, account records or server database are required.

```mermaid
erDiagram
    BATCH ||--|{ OBSERVATION : contains
    BATCH ||--o| REPORT : yields
    BATCH {
        int parameter
    }
    OBSERVATION {
        int position
        int durationUs
    }
    REPORT {
        int p50
        int p95
        int p99
        int breaches
    }
```

## Class diagram

These are module responsibilities and structural types. The engine exports pure functions and has no singleton state.

```mermaid
classDiagram
    class App {
        clear()
        onsubmit()
    }
    class Worker {
        handle(RequestData) Reply
    }
    class Engine {
        run(string, number) Report
        analyze(Observation[], number) Report
    }
    class Report {
        int p50
        int p95
        int p99
        int breaches
    }
    App --> Worker : postMessage
    Worker --> Engine : run
    Engine ..> Report : returns
```

## Workflow and failure handling

```mermaid
sequenceDiagram
    actor User
    participant Form
    participant Worker
    User->>Form: Submit batch
    Form->>Form: Release old URL and terminate prior job
    Form->>Worker: Text and settings
    alt Invalid batch
        Worker-->>Form: Validation error
    else Valid batch
        Worker-->>Form: Report
        Form-->>User: Metrics and download
    end
    Form->>Worker: Terminate
```

Editing or clearing cancels outstanding work. Worker startup and copying strings add overhead, especially on small inputs. Node callers bypass both. JSON parsing materializes the full input before checking row count. Budget for text, parsed values and working storage together. A 32 million character ceiling is a guardrail, not an assurance that a phone has sufficient memory. Treat untrusted network requests separately with byte limits before buffering, timeouts and process isolation.

## Operations

Serve version-consistent assets from one origin. Revalidate HTML and modules on deployment since names are stable. Roll back by restoring the prior dist artifact as a unit. Check a known batch after every release. The app makes no telemetry calls. Collect aggregate job duration and error counts at the calling process if monitoring is required.
