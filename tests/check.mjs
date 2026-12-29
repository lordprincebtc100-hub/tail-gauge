import test from "node:test";
import assert from "node:assert/strict";
import { analyze, run } from "../dist/engine.js";
import { generate, reference } from "../benchmarks/reference.mjs";
const sample = [1200, 3590, 7400, 52000, 90100];
test("input contract", () => {
  for (const bad of [
    [],
    [null],
    [Infinity],
    [1.2],
    [{}],
    new Array(1000001),
    new Array(2),
    [-1],
  ])
    assert.throws(() => analyze(bad));
  for (const k of [0, -1, 1.2, Infinity, 2147483648])
    assert.throws(() => analyze(sample, k));
  for (const text of ["null", "{", "[]", " ".repeat(32000001)])
    assert.throws(() => run(text));
});
test("differential replay and immutability", () => {
  for (let seed = 1; seed <= 500; seed++) {
    const a = generate((seed % 150) + 1, seed),
      k = (seed % 40) + 1;
    const before = structuredClone(a);
    assert.deepEqual(analyze(a, k), reference(a, k));
    assert.deepEqual(a, before);
  }
});
test("ties, boundaries, reversed order and singleton", () => {
  for (const a of [
    sample,
    [...sample].reverse(),
    [sample[0]],
    Array(101).fill(sample[0]),
  ])
    for (const k of [1, 2, 1000, 2147483647])
      assert.deepEqual(run(JSON.stringify(a), k), reference(a, k));
});
test("worker integration", async () => {
  globalThis.self = globalThis;
  await import("../dist/worker.js");
  for (const text of ["{", "[]", JSON.stringify(sample)]) {
    let result;
    globalThis.postMessage = (x) => (result = x);
    self.onmessage({ data: { text, parameter: 50000 } });
    if (text.length > 2) {
      assert.equal(result.report.observations, sample.length);
      for (const [field, value] of Object.entries(reference(sample)))
        assert.equal(result.report[field], value);
    }
    else assert.ok(result.error);
  }
});

test("form lifecycle and download", async () => {
  const nodes = new Map();
  const element = () => ({
    remove() {},
    replaceChildren() {},
    append() {},
    removeAttribute(key) {
      delete this[key];
    },
  });
  globalThis.document = {
    createElement: element,
    querySelector(key) {
      if (!nodes.has(key)) nodes.set(key, element());
      return nodes.get(key);
    },
  };
  let active;
  globalThis.Worker = class {
    constructor() {
      active = this;
    }
    terminate() {}
    postMessage(msg) {
      this.message = msg;
    }
  };
  await import("../dist/app.js");
  const form = nodes.get("form"),
    submit = () => form.onsubmit({ preventDefault() {} });
  nodes.get("textarea").value = JSON.stringify(sample);
  nodes.get("#parameter").valueAsNumber = 1;
  submit();
  assert.equal(active.message.parameter, 1);
  active.onmessage({ data: { report: analyze(sample, 1) } });
  assert.equal(nodes.get("a").hidden, false);
  form.onreset();
  assert.equal(nodes.get("a").hidden, true);
  submit();
  active.onmessage({ data: { error: "Invalid" } });
  assert.equal(nodes.get("output").textContent, "Invalid");
  submit();
  const old = active;
  submit();
  old.onerror();
  assert.match(nodes.get("output").textContent, /Calculating/);
  active.onerror();
  assert.match(nodes.get("output").textContent, /unavailable/);
  globalThis.Worker = class {
    constructor() {
      throw Error("disabled");
    }
  };
  submit();
  assert.match(nodes.get("output").textContent, /Unable/);
});

test("reject decimal and exponent coercion", () => {
  for (const s of ["[1e-400]", "[9007199254740990.1]"])
    assert.throws(() => run(s), /whole numbers/);
});

test("A breach hidden by p99", () => {
  assert.deepEqual(analyze([...Array(99).fill(50), 500], 50), { p50: 50, p95: 50, p99: 50, breaches: 1 });
});

test("operational report includes the decision context", async () => {
  const { operationalReport } = await import("../dist/engine.js");
  const report = operationalReport("[10,10,11,12]", 10);
  assert.equal(report.breachPercent, 50);
  assert.throws(() => operationalReport("[1e-400]", 1));
});
