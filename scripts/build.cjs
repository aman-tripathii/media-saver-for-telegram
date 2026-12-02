// Verifies the extension/ folder and zips it, unchanged, into dist/.
// There is no bundler or transpiler: the zip holds the same files as the repo,
// so anyone can compare a release with the tagged source.
//   node scripts/build.cjs           -> dist/media-saver-for-telegram-<version>.zip
//   node scripts/build.cjs --verify  -> checks only, writes nothing
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const extDir = path.join(root, "extension");
const manifest = JSON.parse(fs.readFileSync(path.join(extDir, "manifest.json"), "utf8"));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

const fail = (message) => { console.error(`build: ${message}`); process.exit(1); };
if (manifest.version !== pkg.version) {
  fail(`manifest.json version ${manifest.version} does not match package.json version ${pkg.version}`);
}
if (manifest.permissions?.length || manifest.host_permissions?.length || manifest.optional_permissions?.length) {
  fail("the extension must not request permissions; update README and PRIVACY.md first if this is intended");
}
for (const file of [...manifest.content_scripts.flatMap(s => s.js), ...Object.values(manifest.icons)]) {
  if (!fs.existsSync(path.join(extDir, file))) fail(`missing extension/${file}`);
}
console.log(`extension/ verified at version ${manifest.version}`);
if (process.argv.includes("--verify")) process.exit(0);

const dist = path.join(root, "dist");
fs.mkdirSync(dist, { recursive: true });
const zip = path.join(dist, `media-saver-for-telegram-${manifest.version}.zip`);
fs.rmSync(zip, { force: true });
execFileSync("zip", ["-r", "-X", "-q", zip, ".", "-x", ".*"], { cwd: extDir, stdio: "inherit" });
console.log(`wrote ${path.relative(root, zip)}`);
