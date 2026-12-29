export type Observation = number;
export interface Batch {
  values: readonly Observation[];
  parameter?: number;
}
function integer(x: unknown): x is number {
  return typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
}
function validRow(v: unknown): v is Observation {
  return integer(v);
}
export function analyze(a: readonly Observation[], k = 50000) {
  if (!Array.isArray(a) || a.length === 0 || a.length > 1000000)
    throw new RangeError("Provide 1 to 1,000,000 observations");
  if (!Number.isSafeInteger(k) || k < 1 || k > 2147483647)
    throw new RangeError("Parameter must be an integer from 1 to 2147483647");
  for (let i = 0; i < a.length; i++)
    if (!validRow(a[i]))
      throw new TypeError("Invalid observation at index " + i);
  // Three-way rank selection

  const values = a.slice();
  const ranks = [50, 95, 99].map((p) => Math.ceil((a.length * p) / 100) - 1);
  function partition(lo: number, hi: number, depth: number): void {
    if (lo >= hi || !ranks.some((r) => r >= lo && r <= hi)) return;
    if (depth === 0) {
      const ordered = values.slice(lo, hi + 1).sort((x, y) => x - y);
      ordered.forEach((v, i) => (values[lo + i] = v));
      return;
    }
    const pivot = values[(lo + hi) >> 1]!;
    let lt = lo,
      gt = hi,
      i = lo;
    while (i <= gt) {
      const v = values[i]!;
      if (v < pivot) {
        values[i++] = values[lt]!;
        values[lt++] = v;
      } else if (v > pivot) {
        values[i] = values[gt]!;
        values[gt--] = v;
      } else i++;
    }
    partition(lo, lt - 1, depth - 1);
    partition(gt + 1, hi, depth - 1);
  }
  partition(0, a.length - 1, 2 * Math.ceil(Math.log2(a.length)));
  return {
    p50: values[ranks[0]!]!,
    p95: values[ranks[1]!]!,
    p99: values[ranks[2]!]!,
    breaches: a.reduce((s, v) => s + Number(v > k), 0),
  };
}
export type Report = ReturnType<typeof analyze>;
function parseBatch(text: string) {
  if (text.length > 32000000)
    throw new RangeError("Input exceeds 32 million characters");
  // Reject lossy coercions such as 1e-400 becoming zero or a fraction
  // near MAX_SAFE_INTEGER silently rounding to a whole number.
  if (/[.eE]/.test(text))
    throw new TypeError("Use whole numbers without decimals or exponents.");
  const values: unknown = JSON.parse(text);
  if (!Array.isArray(values)) throw new TypeError("Expected a JSON array");
  return values;
}

export function run(text: string, parameter?: number): Report {
  return analyze(parseBatch(text), parameter);
}

// Keep the core API stable while making the browser export self-describing.
export function operationalReport(text: string, parameter: number) {
  const values = parseBatch(text);
  const report = analyze(values, parameter);
  const count = values.length;
  return { ...report, observations: count, targetMicroseconds: parameter, breachPercent: 100 * report.breaches / count, withinTarget: count - report.breaches };
}

/**
 * Compare the raw observations against a request-based latency SLO.
 * Target is an exact decimal percentage (0–100, up to two places), not a
 * percentile rank. The count budget is exact; floating percentages are
 * descriptive only and are never used for the objective decision.
 */
export function latencyObjectiveReport(text: string, parameter: number, objectivePercent: string) {
  if (typeof objectivePercent !== "string" || !/^(?:100(?:\.0{1,2})?|(?:0|[1-9]\d?)(?:\.\d{1,2})?)$/.test(objectivePercent))
    throw new RangeError("Objective must be 0 to 100 percent, with up to two decimal places");
  const [whole = "0", fractional = ""] = objectivePercent.split(".");
  const basisPoints = Number(whole) * 100 + Number(fractional.padEnd(2, "0"));
  const report = operationalReport(text, parameter);
  // observations <= 1 million, product <= 10 billion is an exact integer.
  const allowedBreaches = Math.floor(report.observations * (10000 - basisPoints) / 10000);
  return {
    ...report,
    objectivePercent: basisPoints / 100,
    actualWithinTargetPercent: 100 * report.withinTarget / report.observations,
    minimumWithinTarget: report.observations - allowedBreaches,
    allowedBreaches,
    remainingBreaches: Math.max(0, allowedBreaches - report.breaches),
    excessBreaches: Math.max(0, report.breaches - allowedBreaches),
    sampleResolutionPercent: 100 / report.observations,
  };
}
