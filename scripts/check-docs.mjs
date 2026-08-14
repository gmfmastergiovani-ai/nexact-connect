import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (entry.name.endsWith(".md")) files.push(path);
  }
  return files;
}
const files = await walk("docs");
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
