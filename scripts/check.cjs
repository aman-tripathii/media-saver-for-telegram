// Syntax-checks every content script listed in the manifest, then runs the
// manifest checks in build.cjs without writing anything.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "extension", "manifest.json"), "utf8"));
for (const file of manifest.content_scripts.flatMap((s) => s.js)) {
  execFileSync(process.execPath, ["--check", path.join(root, "extension", file)], { stdio: "inherit" });
}
const core = fs.readFileSync(path.join(root, "extension", "src", "core.js"), "utf8");
const coreVersion = /MS\.version = "([^"]+)"/.exec(core)?.[1];
if (coreVersion !== manifest.version) {
  console.error(`check: core.js version ${coreVersion} does not match manifest.json version ${manifest.version}`);
  process.exit(1);
}
// The package carries its own copy of the licence (GPL-3.0 section 4); keep it identical.
if (fs.readFileSync(path.join(root, "LICENSE"), "utf8") !== fs.readFileSync(path.join(root, "extension", "LICENSE"), "utf8")) {
  console.error("check: extension/LICENSE differs from LICENSE; copy LICENSE into extension/");
  process.exit(1);
}
execFileSync(process.execPath, [path.join(__dirname, "build.cjs"), "--verify"], { stdio: "inherit" });
