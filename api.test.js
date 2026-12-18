const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const seed = require("./destinations.json");
test("seed IDs and images match the guide", () => {
  assert.equal(new Set(seed.map((p) => p.id)).size, 9);
  for (const p of seed) {
    assert.match(p.image, /^images\/[a-z0-9-]+\.jpg$/);
    assert.ok(fs.existsSync(p.image));
  }
});
test("static navigation works under a repository subpath", () => {
  for (const file of ["index.html", "admin.html"]) {
    const page = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(page, /(href|src)="\//);
    assert.match(page, /type="module"/);
  }
});
test("review and admin controls start hidden", () => {
  const page = fs.readFileSync("index.html", "utf8");
  assert.match(page, /id="reviews" hidden/);
  assert.match(page, /id="admin-link" hidden/);
});
