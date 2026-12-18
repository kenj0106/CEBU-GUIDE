const test = require("node:test");
const assert = require("node:assert/strict");
const { createHash, randomUUID } = require("node:crypto");
const key = randomUUID();
process.env.ADMIN_KEY_HASH = createHash("sha256").update(key).digest("hex");
process.env.PORT = "0";
process.env.SQLITE_FILE = ":memory:";
delete process.env.RENDER;
delete process.env.NODE_ENV;
delete process.env.DATABASE_URL;
const start = require("./server");
let server, base, cookie, id;
test.before(async () => {
  server = await start();
  await new Promise((resolve) => server.once("listening", resolve));
  base = "http://127.0.0.1:" + server.address().port + "/api/";
});
test.after(() => server?.close());
const call = (path, method = "GET", body, session = cookie) =>
  fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Cebu-Admin": "1",
      cookie: session || "",
    },
    body: JSON.stringify(body),
  });
const get = async (path) => (await call(path)).json();
const place = { ...require("./destinations.json")[0], name: "Sample place" };
test("nine seeded destinations and accent-insensitive search", async () => {
  assert.equal((await get("destinations")).length, 9);
  assert.deepEqual(
    (await get("destinations?search=osmena&category=nature")).map(
      (p) => p.name,
    ),
    ["Osmeña Peak"],
  );
  assert.equal(
    (await get("destinations?search=osmena&category=beaches")).length,
    0,
  );
  assert.equal((await get("destinations?search=%25")).length, 0);
});
test("reject unauthorised dashboard and writes", async () => {
  for (const [path, method] of [
    ["dashboard", "GET"],
    ["destinations", "POST"],
    ["destinations/x", "DELETE"],
    ["destinations/x", "PUT"],
    ["reviews/x", "PATCH"],
  ])
    assert.equal((await call("admin/" + path, method)).status, 401);
  assert.equal(
    (await call("admin/login", "POST", { key: "wrong" })).status,
    401,
  );
});
test("login and session cookie", async () => {
  const r = await call("admin/login", "POST", { key });
  assert.equal(r.status, 204);
  const header = r.headers.get("set-cookie");
  assert.match(header, /HttpOnly/);
  assert.match(header, /SameSite=Strict/);
  cookie = header.split(";")[0];
});
test("create, validate and edit a place", async () => {
  const r = await call("admin/destinations", "POST", place);
  assert.equal(r.status, 201);
  id = (await r.json()).id;
  assert.equal((await call("admin/destinations", "POST", place)).status, 409);
  assert.equal(
    (
      await call("admin/destinations", "POST", {
        ...place,
        image: "../server.js",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call("admin/destinations/" + id, "PUT", {
        ...place,
        name: "Sample's Cove",
      })
    ).status,
    200,
  );
  assert.equal((await get("destinations?search=cove"))[0].id, id);
});
test("invalid reviews and unknown places are refused", async () => {
  for (const bad of [
    { rating: 0 },
    { rating: 6 },
    { rating: 2.2 },
    { comment: " " },
    { comment: "a".repeat(501) },
  ])
    assert.equal(
      (
        await call("feedback", "POST", {
          place_id: id,
          rating: 4,
          comment: "Tip",
          ...bad,
        })
      ).status,
      400,
    );
  assert.equal(
    (
      await call("feedback", "POST", {
        place_id: "missing",
        rating: 4,
        comment: "Tip",
      })
    ).status,
    404,
  );
});
test("only approved reviews contribute to ratings", async () => {
  for (const rating of [4, 5])
    assert.equal(
      (await call("feedback", "POST", { place_id: id, rating, comment: "Tip" }))
        .status,
      201,
    );
  assert.equal((await get("feedback")).length, 0);
  const { reviews } = await get("admin/dashboard");
  assert.equal(reviews.length, 2);
  for (const r of reviews)
    assert.equal(
      (await call("admin/reviews/" + r.id, "PATCH", { status: "approved" }))
        .status,
      204,
    );
  assert.equal((await get("destinations?search=cove"))[0].score, 4.5);
  await call("admin/reviews/" + reviews[0].id, "PATCH", { status: "rejected" });
  assert.equal((await get("feedback")).length, 1);
});
test("delete removes associated reviews", async () => {
  assert.equal((await call("admin/destinations/" + id, "DELETE")).status, 204);
  assert.equal((await get("admin/dashboard")).reviews.length, 0);
  assert.equal((await get("destinations")).length, 9);
});
test("cross-origin admin requests refused, public Pages allowed", async () => {
  for (const [path, status] of [
    ["admin/dashboard", 403],
    ["feedback", 204],
  ])
    assert.equal(
      (
        await fetch(base + path, {
          method: "OPTIONS",
          headers: { Origin: "https://kenj0106.github.io" },
        })
      ).status,
      status,
    );
});
test("logout invalidates previous session", async () => {
  assert.equal((await call("admin/logout", "POST")).status, 204);
  assert.equal((await call("admin/dashboard")).status, 401);
});
