// Generate 192 random bits. Only the fingerprint is kept on the server.
const { randomBytes, createHash } = require("node:crypto");
const key = randomBytes(24).toString("base64url");
const hash = createHash("sha256").update(key).digest("hex");
if (process.argv.includes("--hosted")) {
  console.log(
    "Set this environment variable on your server only:\nADMIN_KEY_HASH=" +
      hash,
  );
} else {
  require("node:fs").writeFileSync(__dirname + "/.admin-hash", hash, {
    mode: 0o600,
    flag: process.argv.includes("--reset") ? "w" : "wx",
  });
}
console.log(
  "Save this private admin key now. It will only be shown once.\n" + key,
);
