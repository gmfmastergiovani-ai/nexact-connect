import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

async function walk(dir) { return (await readdir(dir, { withFileTypes: true })).flatMap((entry) => entry.isDirectory() ? [walk(join(dir, entry.name))] : entry.name.endsWith(".md") ? [join(dir, entry.name)] : []); }
const files = (await Promise.all((await walk("docs")).flat(Infinity))).flat(Infinity);
const broken = [];
for (const file of files) {
  const source = await readFile(file, "utf8");
  for (const match of source.matchAll(/\[[^\]]+\]\((?!https?:|#)([^)]+)\)/g)) {
    const target = resolve(dirname(file), decodeURIComponent(match[1].split("#")[0]));
    try { await stat(target); } catch { broken.push(`${file}: ${match[1]}`); }
  }
}
if (broken.length) throw new Error(`Broken documentation links:\n${broken.join("\n")}`);
console.log(`${files.length} documentation files: links OK`);
