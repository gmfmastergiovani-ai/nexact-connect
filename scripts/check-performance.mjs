import { performance } from "node:perf_hooks";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("performance", String(Date.now()));
const { default: worker } = await import(workerUrl.href);
const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
const context = { waitUntil() {}, passThroughOnException() {} };
for (let index = 0; index < 5; index += 1) {
  await worker.fetch(new Request("http://localhost/api/v1/health"), env, context);
}
const timings = [];
for (let index = 0; index < 40; index += 1) {
  const started = performance.now();
  const response = await worker.fetch(new Request("http://localhost/api/v1/health"), env, context);
  if (response.status !== 200) throw new Error(`Health performance probe returned ${response.status}`);
  timings.push(performance.now() - started);
}
timings.sort((left, right) => left - right);
const p95 = timings[Math.ceil(timings.length * 0.95) - 1];
if (p95 > 100) throw new Error(`Warm health p95 exceeded budget: ${p95.toFixed(1)}ms`);
console.log(`Warm health p95: ${p95.toFixed(1)}ms (budget 100ms, 40 samples after 5 warm-ups)`);
