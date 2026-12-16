// Finds every t("...") call in the code and writes the list of sentences to lib/i18n/catalogue.json.
// Run with: npm run i18n:extract
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["app", "components", "lib", "data"];
const CALL = /\bt\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|`([^`$\\]*)`)/g;
const found = new Set();

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== "node_modules" && !name.startsWith(".")) walk(path);
    } else if (/\.(tsx?|jsx?)$/.test(name) && !/catalogue\.ts$/.test(name)) {
      for (const m of readFileSync(path, "utf8").matchAll(CALL)) {
        const text = (m[1] ?? m[2] ?? m[3] ?? "").replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n");
        if (text.trim()) found.add(text);
      }
    }
  }
}
const sources = [];
function collect(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== "node_modules" && !name.startsWith(".")) collect(path);
    } else if (/\.(tsx?|jsx?)$/.test(name) && !/catalogue\.ts$/.test(name)) sources.push(readFileSync(path, "utf8"));
  }
}
for (const root of ROOTS) {
  walk(root);
  collect(root);
}

// Text that reaches t() through a variable (t(label), t(item.title)) can't be found by the pattern above. The French built into the
// code (messages/fr.json) lists those sentences, so each one that still appears in the code as a quoted string is included too.
const code = sources.join("\n");
const builtIn = JSON.parse(readFileSync("messages/fr.json", "utf8"));
for (const group of Object.values(builtIn)) {
  for (const sentence of Object.keys(group)) {
    const quoted = [`"${sentence}"`, `'${sentence}'`, `\`${sentence}\``, `"${sentence.replace(/"/g, '\\"')}"`];
    if (quoted.some((q) => code.includes(q))) found.add(sentence);
  }
}

const list = [...found].sort((a, b) => a.localeCompare(b, "en"));
writeFileSync("lib/i18n/catalogue.json", JSON.stringify(list, null, 2) + "\n");
console.log(`${list.length} sentence${list.length === 1 ? "" : "s"} written to lib/i18n/catalogue.json`);
