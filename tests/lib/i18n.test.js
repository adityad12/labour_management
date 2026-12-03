// Every translation key the UI uses must exist in English, Hindi and Marathi.
// (On main, `common.perMonth` was used but never defined, so users saw the
// raw text "common.perMonth"; this test would have caught it.)
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import en from "@/locales/en/translation.json";
import hi from "@/locales/hi/translation.json";
import mr from "@/locales/mr/translation.json";

const flatten = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "api" ? [] : sourceFiles(p);
    return /\.(js|jsx)$/.test(name) ? [p] : [];
  });
}

const usedKeys = new Set();
for (const file of sourceFiles(join(process.cwd(), "src", "app"))) {
  const src = readFileSync(file, "utf8");
  // t("a.b"), t('a.b'), and key/title/desc: "a.b" entries passed to t() later
  for (const m of src.matchAll(/\bt\(\s*["'`]([a-zA-Z_]+\.[a-zA-Z_.]+)["'`]/g)) usedKeys.add(m[1]);
  for (const m of src.matchAll(/(?:key|title|desc|empty|textKey):\s*"([a-zA-Z_]+\.[a-zA-Z_.]+)"/g)) usedKeys.add(m[1]);
}
// Built dynamically as t(`attendance.${status}`)
for (const s of ["present", "half", "absent"]) usedKeys.add(`attendance.${s}`);

describe("translations", () => {
  const enKeys = new Set(flatten(en));

  it("finds the keys used by the UI", () => {
    expect(usedKeys.size).toBeGreaterThan(100);
  });

  it("every key used in the UI exists in English", () => {
    const missing = [...usedKeys].filter((k) => !enKeys.has(k));
    expect(missing).toEqual([]);
  });

  for (const [name, dict] of [["Hindi", hi], ["Marathi", mr]]) {
    it(`${name} has every English key`, () => {
      const keys = new Set(flatten(dict));
      expect([...enKeys].filter((k) => !keys.has(k))).toEqual([]);
    });
  }
});
