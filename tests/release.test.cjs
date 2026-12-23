const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../js/release.js"), "utf8");

test("release script reads latest GitHub release and supports tar.gz and tar.xz", () => {
  assert.match(source, /releases\/latest/);
  assert.match(source, /tar\\\.gz\|tar\\\.xz/);
  assert.match(source, /data-release-download/);
});

test("release script has a fallback when GitHub fails", () => {
  assert.match(source, /catch\s*\{/);
});
