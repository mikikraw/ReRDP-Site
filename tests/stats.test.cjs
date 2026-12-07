const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../js/stats.js"), "utf8");

async function run(fetch) {
  const elements = Object.fromEntries(["downloads", "stars", "forks", "version"]
    .map(key => [key, { textContent: "Loading..." }]));
  await vm.runInNewContext(source, {
    fetch, AbortSignal,
    document: { getElementById: key => elements[key] }
  });
  return Object.fromEntries(Object.entries(elements).map(([key, el]) => [key, el.textContent]));
}
const ok = data => ({ ok: true, json: async () => data });

test("keeps the existing cached download counter", async () => {
  let calls = 0;
  const values = await run(async url => {
    calls++;
    assert.match(url, /workers\.dev/);
    return ok({ downloads: 28, stars: 2, forks: 0, version: "Beta2.1.0.0" });
  });
  assert.equal(calls, 1);
  assert.deepEqual(values, { downloads: "28", stars: "2", forks: "0", version: "Beta2.1.0.0" });
});

test("falls back to GitHub and includes release asset downloads", async () => {
  const values = await run(async url => {
    if (url.includes("workers.dev")) throw new Error("offline");
    if (url.includes("/releases?")) return ok([
      { tag_name: "v1", assets: [{ download_count: 7 }, { download_count: 5 }] },
      { tag_name: "old", assets: [{ download_count: 3 }] }
    ]);
    return ok({ stargazers_count: 2, forks_count: 0 });
  });
  assert.deepEqual(values, { downloads: "15", stars: "2", forks: "0", version: "v1" });
});

test("does not turn a network error into a fake zero", async () => {
  const values = await run(async () => { throw new Error("offline"); });
  assert.ok(Object.values(values).every(value => value === "Unavailable"));
});

test("release failure does not erase successfully fetched stars", async () => {
  const values = await run(async url => {
    if (url.includes("workers.dev") || url.includes("/releases?")) return { ok: false, status: 403 };
    return ok({ stargazers_count: 9, forks_count: 1 });
  });
  assert.equal(values.stars, "9");
  assert.equal(values.downloads, "Unavailable");
});
