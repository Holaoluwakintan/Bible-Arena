import type { Express } from "express";

// Google AdMob app-ads.txt authorization line for Chever (com.holaoluwakintan.biblearena).
export const APP_ADS_TXT = "google.com, pub-1282831461622449, DIRECT, f08c47fec0942fa0\n";

export function registerAppAdsTxt(app: Express) {
  app.get("/app-ads.txt", (_req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.status(200).send(APP_ADS_TXT);
  });
}
