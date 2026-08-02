import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

async function files(dir) { return (await readdir(dir, { withFileTypes: true })).flatMap((entry) => entry.isDirectory() ? [] : [join(dir, entry.name)]); }
const violations = [];
for (const moduleName of await readdir("app/modules")) {
  for (const layer of ["domain", "application"]) {
    const dir = join("app/modules", moduleName, layer);
    try {
      for (const file of await files(dir)) {
        const source = await readFile(file, "utf8");
        if (/infrastructure|cloudflare:workers|D1Database|\/api\//.test(source)) violations.push(file);
      }
    } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
}
if (violations.length) throw new Error(`Architecture boundary violations: ${violations.join(", ")}`);
console.log("Architecture boundaries: OK");
