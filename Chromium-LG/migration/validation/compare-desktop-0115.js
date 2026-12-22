"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");
const { createHls, runHls } = require("../lab/desktop-hls.js");

const evidence = path.resolve(process.argv[2]);
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "epic-comparison-"));
const notes = {
  environment: "Linux x86-64, Chromium desktop, 320x180 H.264/AAC fMP4 via MSE on localhost",
  runs: [],
};

async function trial(variant, number, origin, hls, warmup) {
  const ext = path.join(evidence, variant);
  const dir = path.join(scratch, variant + "-" + number);
  const context = await chromium.launchPersistentContext(dir, {
    channel: "chromium",
    headless: true,
    args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
  });
  const result = { variant, number, warmup };
  let checkpoints = 0;
  let phase = "prepare-profile";
  let page;
  let worker;
  const pageErrors = [];
  try {
    context.setDefaultTimeout(10000);
    await context.route(/^https?:\/\//, route =>
      [origin, hls.origin].some(base => route.request().url().startsWith(base + "/")) ? route.continue() : route.abort());
    const isExtension = worker => worker.url().startsWith("chrome-extension://");
    worker = context.serviceWorkers().find(isExtension) ||
      await context.waitForEvent("serviceworker", { predicate: isExtension, timeout: 10000 });
    hls.requests.length = 0;
    page = await context.newPage();
    page.on("pageerror", error => pageErrors.push(String(error.message).slice(0, 150)));
    await page.goto(origin + "/");
    // Use the same disposable storage fixture even when the options page
    // handles messages differently in the two published extensions.
    await worker.evaluate(async () => {
      await chrome.storage.local.set({
        settings: {
          settingsVersion: 8, profile: "performance", maxRes: 720,
          maxFps: 30, maxBitrate: 5, codec: "auto",
        },
      });
    });
    phase = "playback";
    await runHls(page, hls, () => { checkpoints++; });
    const first = await page.evaluate(() => window.firstFrame);
    assert(Number.isFinite(first) && first >= 0);
    await page.waitForFunction(() => document.querySelector("video").currentTime >= 1.75);
    const played = await page.evaluate(() => {
      const video = document.querySelector("video");
      const q = video.getVideoPlaybackQuality();
      return { total: q.totalVideoFrames, dropped: q.droppedVideoFrames, waiting: window.waits };
    });
    assert(played.total >= 15);
    phase = "seek";
    const seek = await page.evaluate(async () => {
      const video = document.querySelector("video");
      video.pause();
      const when = performance.now();
      const finished = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(Error("seek timeout")), 4000);
        video.addEventListener("seeked", () => { clearTimeout(timeout); resolve(performance.now() - when); }, { once: true });
      });
      video.currentTime = 3;
      return finished;
    });
    assert(Number.isFinite(seek) && seek >= 0);
    await page.locator("#play").click();
    await page.waitForFunction(() => {
      const v = document.querySelector("video");
      return !v.error && v.currentTime >= 3.45;
    });
    Object.assign(result, { success: true, checkpoints, firstFrameMs: first, seekMs: seek, ...played });
  } catch (error) {
    Object.assign(result, { success: false, phase, checkpoints, error: String(error.message).slice(0, 250) });
    if (page) {
      result.pageErrors = pageErrors.slice(0, 5);
      result.playbackConfig = await page.evaluate(() => {
        const config = JSON.parse(localStorage.getItem("__tvtools_cfg"));
        return config && {
          profile: config.profile, enabled: config.enabled, hardware: config.hardware,
          maxBitrate: config.maxBitrate, h264Only: config.h264Only,
        };
      }).catch(() => null);
    }
    if (worker) {
      result.storedProfile = await worker.evaluate(async () =>
        (await chrome.storage.local.get("settings")).settings?.profile ?? null).catch(() => null);
    }
  } finally {
    await context.close();
  }
  return result;
}

const videoPage = `<!doctype html><meta charset="utf-8"><video muted></video><button id="play">Play</button>
<script>
const v = document.querySelector("video");
window.firstFrame = null; window.waits = 0;
v.addEventListener("waiting", () => { if (!v.seeking && v.currentTime > .1) window.waits++; });
document.querySelector("button").onclick = () => {
  if (window.firstFrame === null) {
    const t = performance.now();
    v.requestVideoFrameCallback(() => { window.firstFrame = performance.now() - t; });
  }
  v.play().catch(() => {});
};
</script>`;

async function main() {
  let local, hls;
  try {
    for (const variant of ["blue", "lab"]) {
      const folder = path.join(evidence, variant);
      fs.writeFileSync(path.join(folder, "hw.json"), JSON.stringify({
        hardware: false, h264: true, lowmem: false, freeMB: 300, labMaintenance: "classic",
      }));
      fs.writeFileSync(path.join(folder, "keepscreen.json"), '{"keepScreenOn":false}');
    }
    local = http.createServer((_, response) => {
      response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      response.end(videoPage);
    });
    await new Promise(resolve => local.listen(0, "127.0.0.1", resolve));
    const origin = "http://127.0.0.1:" + local.address().port;
    hls = await createHls(origin);
    for (let pair = 0; pair <= 5; pair++) {
      const order = pair % 2 === 0 ? ["blue", "lab"] : ["lab", "blue"];
      for (const variant of order) {
        const result = await trial(variant, pair, origin, hls, pair === 0);
        notes.runs.push(result);
        console.log(JSON.stringify(result));
      }
      if (pair === 0 && notes.runs.some(result => !result.success)) break;
    }
    notes.success = notes.runs.every(result => result.success);
    assert(notes.success, "A playback trial failed");
  } finally {
    fs.writeFileSync(path.join(evidence, "desktop-comparison.json"), JSON.stringify(notes, null, 2) + "\n");
    if (hls) await new Promise(resolve => hls.server.close(resolve));
    if (local) await new Promise(resolve => local.close(resolve));
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
