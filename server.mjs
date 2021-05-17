import process from "process";
import stream from "stream/promises";
import url from "url";

import express from "express";
import fetch from "node-fetch";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.sendFile("static/index.html", { root: process.cwd() });
});

app.use(express.static("static/assets"));

app.post("/proxy", async (req, res, next) => {
  try {
    const proxyRes = await fetch(req.body.url, req.body.opts);
    res.status(proxyRes.status);
    res.set(Object.fromEntries(proxyRes.headers.entries()));
    res.removeHeader("X-Powered-By");
    res.removeHeader("Content-Encoding");
    await stream.pipeline(proxyRes.body, res);
  } catch (err) {
    next(err);
  }
});

if (process.argv[1] === url.fileURLToPath(import.meta.url)) {
  app.listen(8000, "localhost", () => {
    console.log("Listening on http://localhost:8000...");
  });
}
