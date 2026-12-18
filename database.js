// One set of queries for the local demo and the hosted PostgreSQL service.
const seed = require("./destinations.json");
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
const fields = [
  "name",
  "category",
  "location",
  "description",
  "details",
  "image",
  "alt",
];
const values = (place) => [
  ...fields.map((k) => place[k]),
  normalize(place.name),
];
const insert =
  "INSERT INTO places (id," +
  fields.join(",") +
  ",search_name) VALUES (?,?,?,?,?,?,?,?,?)";

async function openDatabase() {
  const postgres = process.env.DATABASE_URL;
  let db, query;
  if (postgres) {
    const { Client } = require("pg");
    db = new Client({
      connectionString: postgres,
      connectionTimeoutMillis: 15000,
    });
    await db.connect();
    db.on("error", () => {
      console.error("Database disconnected. Restart required.");
      process.exit(1);
    });
    query = async (sql, params = []) => {
      let n = 0;
      return (
        await db.query(
          sql.replace(/\?/g, () => "$" + ++n),
          params,
        )
      ).rows;
    };
  } else {
    if (process.env.RENDER) throw Error("DATABASE_URL required");
    const { DatabaseSync } = require("node:sqlite");
    db = new DatabaseSync(
      process.env.SQLITE_FILE || __dirname + "/feedback.sqlite",
    );
    db.exec("PRAGMA foreign_keys=ON");
    query = async (sql, params = []) => db.prepare(sql).all(...params);
  }
  const close = () => (postgres ? db.end() : db.close());
  await query("BEGIN");
  try {
    await query(
      "CREATE TABLE IF NOT EXISTS versions (version INTEGER PRIMARY KEY)",
    );
    await query(`CREATE TABLE IF NOT EXISTS places (id TEXT PRIMARY KEY,
      name TEXT NOT NULL, category TEXT NOT NULL, location TEXT NOT NULL, description TEXT NOT NULL,
      details TEXT NOT NULL, image TEXT NOT NULL, alt TEXT NOT NULL, search_name TEXT NOT NULL UNIQUE)`);
    await query(`CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY,
      place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), comment TEXT NOT NULL,
      created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending'
      CHECK(status IN ('pending','approved','rejected')))`);
    if (!(await query("SELECT version FROM versions WHERE version=1")).length) {
      for (const p of seed) await query(insert, [p.id, ...values(p)]);
      // Import the prototype's reviews once, keeping the old table untouched.
      const old = await query(
        postgres
          ? "SELECT to_regclass('feedback') AS legacy"
          : "SELECT name AS legacy FROM sqlite_master WHERE type='table' AND name='feedback'",
      );
      if (old[0]?.legacy)
        await query(`INSERT INTO reviews (id,place_id,rating,comment,created_at)
        SELECT 'legacy-' || CAST(f.id AS TEXT),p.id,f.rating,f.comment,f.created_at
        FROM feedback f JOIN places p ON p.name=f.destination`);
      await query("INSERT INTO versions VALUES (1)");
    }
    await query("COMMIT");
  } catch (e) {
    await query("ROLLBACK");
    await close();
    throw e;
  }
  return { query, close };
}
module.exports = { openDatabase, fields, insert, values, normalize };
