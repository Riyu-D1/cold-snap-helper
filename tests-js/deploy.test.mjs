import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

test("Vercel static routes and service-worker cache headers are configured", () => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8"));
  const rewrites = new Map(config.rewrites.map((rewrite) => [rewrite.source, rewrite.destination]));
  assert.equal(rewrites.get("/"), "/static/index.html");
  assert.equal(rewrites.get("/index.html"), "/static/index.html");
  assert.equal(rewrites.get("/styles.css"), "/static/styles.css");
  assert.equal(rewrites.get("/sw.js"), "/static/sw.js");
  assert.equal(rewrites.get("/js/:path*"), "/static/js/:path*");
  assert.equal(rewrites.get("/fonts/:path*"), "/static/fonts/:path*");
  assert.ok(config.headers.some((entry) => entry.source === "/sw.js" && entry.headers.some((header) => header.key === "cache-control" && header.value === "no-cache")));
});

test("deployment runbook covers verification, rollback, mirror, and API-base configuration", () => {
  const deploy = readFileSync("docs/DEPLOY.md", "utf8");
  for (const required of [
    "logged out",
    "Phone verification",
    "Rollback",
    "Render mirror",
    "DAYFIVE_API_BASE",
    "free-tier spin-down",
    "Pre-judging check routine",
  ]) {
    assert.match(deploy, new RegExp(required, "i"));
  }
});

test("README describes the finished app and keeps honest AI disclosure", () => {
  const readme = readFileSync("README.md", "utf8");
  assert.match(readme, /finished app is static files/);
  assert.match(readme, /Devin, an AI coding agent, implemented/);
  assert.match(readme, /Placeholder for Riyansh’s own submission wording/);
  assert.doesNotMatch(readme, /contains \*\*the idea and the build briefs only/);
  assert.doesNotMatch(readme, /personally wrote all code/i);
});

test("deployment support files exist and optional API base remains empty by default", () => {
  assert.equal(existsSync("render.yaml"), true);
  assert.match(readFileSync("render.yaml", "utf8"), /runtime: static/);
  assert.match(readFileSync("render.yaml", "utf8"), /staticPublishPath: static/);
  assert.match(readFileSync("static/js/config.js", "utf8"), /globalThis\.DAYFIVE_API_BASE = ""/);
});
