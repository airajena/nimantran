// Colours, font names and text sizes belong in src/styles/design.css and nowhere else.
// Artwork colours are allowed in the design catalogue, because they describe a picture, not the site.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const allowed = new Set(["src/content/faces.json"]);
const rules = [
  [/#[0-9a-f]{3,8}\b(?!["']?\s*(\/|>))/i, "a colour"],
  [/\b(rgb|hsl|oklch)a?\(/, "a colour"],
  [/font-family|fontFamily/, "a font"],
  [/text-\[\d/, "a text size"],
];
const files = readdirSync("src", { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(tsx?|css|json)$/.test(f.name)).map((f) => join(f.parentPath, f.name).replaceAll("\\", "/"));
let failed = 0;
for (const file of files) {
  if (file === "src/styles/design.css" || allowed.has(file)) continue;
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    for (const [rule, what] of rules) if (rule.test(line)) { console.error(`${file}:${i + 1} contains ${what}: ${line.trim().slice(0, 100)}`); failed++; }
  });
}
if (failed) { console.error(`\nMove these to src/styles/design.css (${failed}).`); process.exit(1); }
console.log(`Design check passed: ${files.length} files.`);
