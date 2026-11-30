import { describe, expect, it } from "vitest";
import express from "express";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { APP_ADS_TXT, registerAppAdsTxt } from "../server/_core/app-ads";

const EXPECTED_LINE = "google.com, pub-1282831461622449, DIRECT, f08c47fec0942fa0\n";

describe("GET /app-ads.txt and v3.13.12 production readiness", () => {
  it("serves plain-text /app-ads.txt with the verified AdMob publisher line (and not SPA index.html)", async () => {
    const app = express();
    registerAppAdsTxt(app);
    // Simulate SPA catch-all after registerAppAdsTxt to ensure /app-ads.txt wins first.
    app.get("*", (_req, res) => res.type("text/html").send("<!doctype html><html><body>SPA</body></html>"));

    const server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    try {
      const addr = server.address();
      if (!addr || typeof addr === "string") throw new Error("Missing ephemeral address");
      const res = await fetch(`http://127.0.0.1:${addr.port}/app-ads.txt`);
      const body = await res.text();
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type") || "").toMatch(/^text\/plain\b/i);
      expect(res.headers.get("cache-control") || "").toContain("max-age=3600");
      expect(body).toBe(EXPECTED_LINE);
      expect(APP_ADS_TXT).toBe(EXPECTED_LINE);
      expect(body.toLowerCase()).not.toContain("<html");
      expect(body.toLowerCase()).not.toContain("<!doctype");
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("registers registerAppAdsTxt right after /.well-known/assetlinks.json and before v3/SPA routes", () => {
    const src = readFileSync(join(__dirname, "..", "server", "_core", "index.ts"), "utf8");
    const assetIdx = src.indexOf('/.well-known/assetlinks.json');
    const adsIdx = src.indexOf("registerAppAdsTxt(app)");
    const v3Idx = src.indexOf("registerV3(");
    expect(assetIdx).toBeGreaterThan(-1);
    expect(adsIdx).toBeGreaterThan(assetIdx);
    expect(v3Idx).toBeGreaterThan(adsIdx);
  });

  it("keeps production profile-avatar copy free of preview wording", () => {
    const appJs = readFileSync(join(__dirname, "..", "web-v3", "app.js"), "utf8");
    expect(appJs).not.toMatch(/in this preview/i);
    expect(appJs).not.toMatch(/On-device preview only/i);
  });
});
