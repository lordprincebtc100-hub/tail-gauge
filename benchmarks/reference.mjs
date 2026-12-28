export function reference(a, k = 50000) {
  const s = [...a].sort((x, y) => x - y),
    q = (p) => s[Math.ceil(p * a.length) - 1];
  return {
    p50: q(0.5),
    p95: q(0.95),
    p99: q(0.99),
    breaches: a.filter((x) => x > k).length,
  };
}
export function generate(n, seed = 17) {
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % 10000;
  }
  return Array.from({ length: n }, () => rnd() * 10);
}
