// Builds docs/app.js (the page), or with --tests the tests into out/tests/ (run by node --test).
import { build } from "esbuild";
import { readdirSync } from "node:fs";

// The tests run in Node and read their fixtures with the real node:fs; node:path is the page's in both.
const alias = { "node:path": "./src/shim/path.ts", "node:fs": "./src/shim/fs.ts" };
const common = { bundle: true, loader: { ".inc": "text" }, define: { "process.platform": '"linux"' }, logLevel: "warning", charset: "utf8" };
if (process.argv.includes("--tests")) {
  await build({ ...common, alias: { "node:path": alias["node:path"] }, entryPoints: readdirSync("tests").filter(f => f.endsWith(".test.ts")).map(f => "tests/" + f), outdir: "out/tests", platform: "node", format: "esm", outExtension: { ".js": ".mjs" } });
} else {
  await build({ ...common, alias, entryPoints: ["src/app.ts"], outfile: "docs/app.js", format: "esm", target: "es2022", minify: true, sourcemap: false });
}
