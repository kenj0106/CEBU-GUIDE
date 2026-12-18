// Optional local preview only. GitHub Pages serves these same static files.
const http = require("node:http"),
  fs = require("node:fs");
const types = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  json: "application/json",
  jpg: "image/jpeg",
};
http
  .createServer((req, res) => {
    const file = req.url.split("?")[0].slice(1) || "index.html";
    if (
      !/^(index|admin)\.(html|js|css)$|^(database|firebase-config)\.js$|^destinations\.json$|^images\/[a-z0-9-]+\.jpg$/.test(
        file,
      )
    )
      return res.writeHead(404).end();
    fs.readFile(__dirname + "/" + file, (e, data) => {
      if (e) return res.writeHead(404).end();
      res
        .writeHead(200, { "Content-Type": types[file.split(".").pop()] })
        .end(data);
    });
  })
  .listen(3000, "127.0.0.1", () =>
    console.log("Preview http://127.0.0.1:3000/"),
  );
