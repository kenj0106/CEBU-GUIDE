const express = require("express");
const { rateLimit } = require("express-rate-limit");
const {
  randomUUID,
  randomBytes,
  createHash,
  timingSafeEqual,
} = require("node:crypto");
const fs = require("node:fs");
const {
  openDatabase,
  fields,
  insert,
  values,
  normalize,
} = require("./database");
const categories = ["historical", "nature", "beaches", "attractions"];
const photos = fs
  .readdirSync(__dirname + "/images")
  .filter((n) => /^[\w-]+\.jpe?g$/i.test(n))
  .map((n) => "images/" + n);
const valid = (s, n) =>
  typeof s === "string" && s.trim() && s.length <= n && !s.includes("\0");
const fail = (res, status, error) => res.status(status).json({ error });
const limit = (max) =>
  rateLimit({
    windowMs: 60000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many attempts. Try again in a minute." },
  });

async function start() {
  const hosted = !!process.env.RENDER || process.env.NODE_ENV === "production";
  const file = __dirname + "/.admin-hash";
  const hash =
    process.env.ADMIN_KEY_HASH ||
    (!hosted && fs.existsSync(file) && fs.readFileSync(file, "utf8").trim());
  if (!hash || !/^[a-f0-9]{64}$/.test(hash))
    throw Error("Run npm run setup or configure ADMIN_KEY_HASH.");
  const { query, close } = await openDatabase();
  const app = express();
  app.disable("x-powered-by");
  if (process.env.RENDER) app.set("trust proxy", 1);
  app.use((req, res, next) => {
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    res.set("X-Content-Type-Options", "nosniff");
    next();
  });
  for (const file of [
    "index.html",
    "index.css",
    "index.js",
    "admin.html",
    "admin.css",
    "admin.js",
  ]) {
    app.get("/" + file, (_, res) => res.sendFile(__dirname + "/" + file));
  }
  app.get("/", (_, res) => res.sendFile(__dirname + "/index.html"));
  app.get("/admin", (_, res) => res.sendFile(__dirname + "/admin.html"));
  app.use("/images", express.static(__dirname + "/images"));
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const origin = req.get("origin");
    const admin = req.path.startsWith("/admin");
    const own = (hosted ? "https" : "http") + "://" + req.get("host");
    if (
      origin &&
      origin !== own &&
      (admin || origin !== "https://kenj0106.github.io")
    )
      return res.sendStatus(403);
    if (admin && req.method !== "GET" && req.get("X-Cebu-Admin") !== "1")
      return res.sendStatus(403);
    res.vary("Origin");
    if (origin && !admin) res.set("Access-Control-Allow-Origin", origin);
    res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.set("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });
  app.use("/api", express.json({ limit: "16kb" }));

  const list = `SELECT p.id,p.name,p.category,p.location,p.description,p.details,p.image,p.alt,
    (SELECT COUNT(*) FROM reviews r WHERE r.place_id=p.id AND status='approved') AS total,
    (SELECT AVG(rating) FROM reviews r WHERE r.place_id=p.id AND status='approved') AS score FROM places p`;
  const reviews =
    "SELECT r.*,p.name AS destination FROM reviews r JOIN places p ON r.place_id=p.id";
  app.get("/api/destinations", async (req, res) => {
    const { search = "", category = "all" } = req.query;
    if (
      typeof search !== "string" ||
      search.length > 120 ||
      search.includes("\0") ||
      (category !== "all" && !categories.includes(category))
    )
      return fail(res, 400, "Invalid search or category.");
    const pattern = "%" + normalize(search).replace(/[!%_]/g, "!$&") + "%";
    const rows = await query(
      list +
        " WHERE search_name LIKE ? ESCAPE '!' AND (?='all' OR category=?) ORDER BY name",
      [pattern, category, category],
    );
    res.json(
      rows.map((r) => ({
        ...r,
        total: Number(r.total),
        score: r.score === null ? null : Number(r.score),
      })),
    );
  });
  app.get("/api/feedback", async (_, res) =>
    res.json(
      await query(
        reviews + " WHERE status='approved' ORDER BY created_at DESC LIMIT 10",
      ),
    ),
  );
  app.post("/api/feedback", limit(12), async (req, res) => {
    const { place_id, rating, comment } = req.body || {};
    if (
      !valid(place_id, 80) ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      !valid(comment, 500)
    )
      return fail(
        res,
        400,
        "Select a destination, score 1–5 and write up to 500 characters.",
      );
    const saved = await query(
      `INSERT INTO reviews (id,place_id,rating,comment,created_at)
      SELECT ?,id,?,?,? FROM places WHERE id=? RETURNING status`,
      [
        randomUUID(),
        rating,
        comment.trim(),
        new Date().toISOString(),
        place_id,
      ],
    );
    if (!saved.length)
      return fail(res, 404, "Destination unavailable. Refresh the guide.");
    res.status(201).json(saved[0]);
  });

  const sessions = new Map(),
    lifetime = 3600000;
  const cookie = {
    httpOnly: true,
    sameSite: "strict",
    secure: hosted,
    path: "/api/admin",
  };
  app.post("/api/admin/login", limit(8), (req, res) => {
    const key = req.body?.key;
    if (
      !valid(key, 128) ||
      !timingSafeEqual(
        createHash("sha256").update(key).digest(),
        Buffer.from(hash, "hex"),
      )
    )
      return fail(res, 401, "Incorrect admin key.");
    for (const [id, expiry] of sessions)
      if (expiry <= Date.now()) sessions.delete(id);
    const id = randomBytes(32).toString("hex");
    sessions.set(id, Date.now() + lifetime);
    res
      .cookie("cebu_session", id, { ...cookie, maxAge: lifetime })
      .sendStatus(204);
  });
  app.use("/api/admin", (req, res, next) => {
    req.sessionId = req
      .get("cookie")
      ?.match(/(?:^|; *)cebu_session=([a-f0-9]{64})(?:;|$)/)?.[1];
    if (!(sessions.get(req.sessionId) > Date.now()))
      return fail(res, 401, "Sign in to continue.");
    next();
  });
  app.post("/api/admin/logout", (req, res) => {
    sessions.delete(req.sessionId);
    res.clearCookie("cebu_session", cookie).sendStatus(204);
  });
  app.get("/api/admin/dashboard", async (_, res) => {
    res.json({
      places: await query(list + " ORDER BY name"),
      reviews: await query(reviews + " ORDER BY created_at DESC"),
      photos,
    });
  });
  async function save(req, res) {
    const p = req.body || {};
    const sizes = {
      name: 90,
      location: 100,
      description: 400,
      details: 1200,
      alt: 160,
    };
    if (
      !categories.includes(p.category) ||
      !photos.includes(p.image) ||
      !Object.entries(sizes).every(([k, n]) => valid(p[k], n))
    )
      return fail(res, 400, "Check all fields and select a local photograph.");
    for (const k of Object.keys(sizes)) p[k] = p[k].trim();
    const id = req.params.id;
    const rows = id
      ? await query(
          "UPDATE places SET " +
            fields.map((k) => k + "=?").join(",") +
            ",search_name=? WHERE id=? RETURNING id",
          [...values(p), id],
        )
      : await query(insert + " RETURNING id", [randomUUID(), ...values(p)]);
    if (!rows.length) return fail(res, 404, "Destination no longer exists.");
    res.status(id ? 200 : 201).json(rows[0]);
  }
  app.post("/api/admin/destinations", save);
  app.put("/api/admin/destinations/:id", save);
  app.delete("/api/admin/destinations/:id", async (req, res) => {
    const rows = await query("DELETE FROM places WHERE id=? RETURNING id", [
      req.params.id,
    ]);
    res.sendStatus(rows.length ? 204 : 404);
  });
  app.patch("/api/admin/reviews/:id", async (req, res) => {
    const status = req.body?.status;
    if (!["approved", "rejected", "pending"].includes(status))
      return fail(res, 400, "Invalid review status.");
    const rows = await query(
      "UPDATE reviews SET status=? WHERE id=? RETURNING id",
      [status, req.params.id],
    );
    res.sendStatus(rows.length ? 204 : 404);
  });
  app.use((err, req, res, next) => {
    if (err.code === "23505" || err.errcode === 2067)
      return fail(res, 409, "That destination already exists.");
    fail(
      res,
      err.status || 503,
      err.status ? "Invalid request." : "Database unavailable.",
    );
  });
  const server = app.listen(
    Number(process.env.PORT || 3000),
    hosted ? "0.0.0.0" : "127.0.0.1",
    () => {
      console.log("Discover Cebu running on port " + server.address().port);
    },
  );
  server.once("close", close);
  return server;
}
if (require.main === module)
  start().catch((e) => {
    console.error(
      "Startup failed. Run npm run setup locally or check the server configuration.",
      e.code || "",
    );
    process.exit(1);
  });
module.exports = start;
