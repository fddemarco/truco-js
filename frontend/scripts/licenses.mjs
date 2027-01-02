#!/usr/bin/env node
/**
 * Writes static/licenses.json (gitignored): the notices of everything in the app that others made,
 * which their licences ask us to give with it. The app shows them at /licenses. They are:
 *
 * - The ones written by hand, each beside what it is about: NOTICES below.
 * - The licence of every npm package that ships: `dependencies` with all they need, and BUILT_IN.
 *
 *   pnpm licenses-file       (`pnpm dev` and every build run it too)
 *
 * It fails on a package whose licence isn't in ALLOWED or has no text: docs/licensing.md says what
 * to do then. src/lib/licenses.test.ts makes the same check in CI.
 */
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const NOTICES = {
  "Fonts, models and Android": "licenses/others.md",
  Python: "licenses/python.txt",
  "Music and sounds": "static/audio/LICENSES.md",
  "Word lists": "../backend/app/wordboard/words/LICENSES.md",
};
/** Development packages that leave code or styles of theirs in what is built. */
const BUILT_IN = [
  "svelte",
  "@sveltejs/kit",
  "tailwindcss",
  "@tailwindcss/typography",
  // Svelte's own, the ones that run in the page.
  "clsx",
  "devalue",
  "esm-env",
];
/** Licences that let us ship a closed app, as long as we give their notice. */
export const ALLOWED = new Set([
  "MIT",
  "ISC",
  "0BSD",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "Apache-2.0",
  "MPL-2.0",
  "OFL-1.1",
]);
/** Licences whose text names nobody, so another package's copy will do. */
const SAME_FOR_ALL = ["Apache-2.0", "MPL-2.0"];

/** @typedef {{ name: string, license: string, text: string }} Package */

/** @param {string} path */
const read = (path) => readFileSync(path, "utf8").trim();

/**
 * The folder of package `name` as `from` would import it, or null (an optional one).
 * @param {string} name
 * @param {string} from
 */
function find(name, from) {
  for (let dir = from; ; dir = dirname(dir)) {
    const path = join(dir, "node_modules", name);
    if (existsSync(join(path, "package.json"))) return realpathSync(path);
    if (dir === dirname(dir)) return null;
  }
}

/**
 * Every npm package that ships. A package's own notices are part of its text.
 * @returns {Package[]}
 */
export function packages() {
  /** @type {Map<string, { name: string, license: string, terms: string, notice: string }>} */
  const found = new Map();
  /** @type {(name: string, from: string, withItsOwn: boolean) => void} */
  const add = (name, from, withItsOwn) => {
    const dir = find(name, from);
    if (!dir || name.startsWith("@types/")) return;
    const pkg = JSON.parse(read(join(dir, "package.json")));
    const id = `${pkg.name} ${pkg.version}`;
    if (found.has(id) || pkg.private) return; // private: ours, from packages/
    const files = readdirSync(dir);
    const text = (/** @type {RegExp} */ what) =>
      files
        .filter((f) => what.test(f))
        .map((f) => read(join(dir, f)))
        .join("\n\n");
    found.set(id, {
      name: id,
      license: pkg.license,
      terms: text(/^licen[cs]e/i),
      notice: text(/^notice/i),
    });
    if (withItsOwn) for (const dep of Object.keys(pkg.dependencies ?? {})) add(dep, dir, true);
  };
  const { dependencies } = JSON.parse(read(join(root, "package.json")));
  for (const name of Object.keys(dependencies)) add(name, root, true);
  const svelte = find("svelte", root) ?? root;
  for (const name of BUILT_IN) add(name, find(name, root) ? root : svelte, false);

  const all = [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
  const common = Object.fromEntries(
    SAME_FOR_ALL.map((id) => [id, all.find((p) => p.license === id && p.terms)?.terms]),
  );
  return all.map(({ name, license, terms, notice }) => {
    const own = terms || common[license];
    return { name, license, text: own ? [own, notice].filter(Boolean).join("\n\n") : "" };
  });
}

/**
 * What stops us from shipping a package, or null.
 * @param {Package} pkg
 */
export function problem({ name, license, text }) {
  if (!ALLOWED.has(license)) return `${name}: its licence (${license}) isn't in ALLOWED`;
  return text ? null : `${name}: there is no licence text in the package`;
}

function main() {
  const all = packages();
  const problems = all.map(problem).filter(Boolean);
  if (problems.length) {
    console.error(`licenses: see docs/licensing.md\n  ${problems.join("\n  ")}`);
    process.exit(1);
  }
  const written = Object.entries(NOTICES).map(([name, path]) => ({
    name,
    text: read(join(root, path)),
    markdown: path.endsWith(".md"),
  }));
  writeFileSync(join(root, "static", "licenses.json"), JSON.stringify([...written, ...all]));
  console.log(`licenses: ${all.length} packages in static/licenses.json`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
