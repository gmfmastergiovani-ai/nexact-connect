import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

async function files(dir) { return (await readdir(dir, { withFileTypes: true })).flatMap((entry) => entry.isDirectory() ? [] : [join(dir, entry.name)]); }
const violations = [];
const moduleNames = await readdir("app/modules");
const dependencies = new Map(moduleNames.map((name) => [name, new Set()]));
async function recursiveFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? recursiveFiles(join(dir, entry.name)) : [join(dir, entry.name)]))).flat();
}
for (const moduleName of moduleNames) {
  for (const layer of ["domain", "application"]) {
    const dir = join("app/modules", moduleName, layer);
    try {
      for (const file of await files(dir)) {
        const source = await readFile(file, "utf8");
        if (/from\s+["'][^"']*(?:\/infrastructure|cloudflare:workers|\/api\/)|\bD1Database\b/.test(source)) violations.push(file);
      }
    } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
  for (const file of await recursiveFiles(join("app/modules", moduleName))) {
    const source = await readFile(file, "utf8");
    for (const match of source.matchAll(/@\/app\/modules\/([^/]+)/g)) if (match[1] !== moduleName) dependencies.get(moduleName).add(match[1]);
  }
}
if (violations.length) throw new Error(`Architecture boundary violations: ${violations.join(", ")}`);
const visited = new Set(), active = new Set();
function visit(moduleName, path = []) {
  if (active.has(moduleName)) throw new Error(`Module dependency cycle: ${[...path, moduleName].join(" -> ")}`);
  if (visited.has(moduleName)) return;
  active.add(moduleName);
  for (const dependency of dependencies.get(moduleName) ?? []) visit(dependency, [...path, moduleName]);
  active.delete(moduleName); visited.add(moduleName);
}
for (const moduleName of moduleNames) visit(moduleName);
console.log(`Architecture boundaries and ${moduleNames.length}-module dependency graph: OK`);
