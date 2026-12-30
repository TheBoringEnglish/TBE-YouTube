import fs from "fs";
import path from "path";
import os from "os";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");
const OUT_DIR = path.join(ROOT, "screenshots_webstore");
const FRAME_PATH = path.join(ROOT, "tests", "e2e", "ted_frame.jpg");

function findChromiumExecutable() {
  const cacheDir = path.join(os.homedir(), "Library", "Caches", "ms-playwright");
  if (!fs.existsSync(cacheDir)) return undefined;
  const dirs = fs
    .readdirSync(cacheDir)
    .filter((d) => d.startsWith("chromium-"))
    .sort()
    .reverse();
  for (const d of dirs) {
    const candidates = [
      path.join(cacheDir, d, "chrome-mac-arm64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"),
      path.join(cacheDir, d, "chrome-mac", "Chromium.app", "Contents", "MacOS", "Chromium"),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
  }
  return undefined;
}

const TED_EVENTS = [
  { tStartMs: 0, dDurationMs: 5500, segs: [{ utf8: "Small individual choices determine the future landscape we live in." }] },
  { tStartMs: 5500, dDurationMs: 5000, segs: [{ utf8: "Some are very serious about transitioning entirely to electric vehicles." }] },
  { tStartMs: 10500, dDurationMs: 4800, segs: [{ utf8: "Others are still just dabbling in it without full commitment." }] },
  { tStartMs: 15300, dDurationMs: 5200, segs: [{ utf8: "And some, amazingly, are still pursuing hydrogen fuel cells." }] },
  { tStartMs: 20500, dDurationMs: 4900, segs: [{ utf8: "I think almost every automaker has an electric vehicle program now." }] },
  { tStartMs: 25400, dDurationMs: 4600, segs: [{ utf8: "The affordability of shared autonomy will be better than a bus ticket." }] },
  { tStartMs: 30000, dDurationMs: 5000, segs: [{ utf8: "You can go point to point anywhere across the entire city." }] },
  { tStartMs: 35000, dDurationMs: 5200, segs: [{ utf8: "That turns out to be surprisingly high leverage engineering work." }] },
  { tStartMs: 40200, dDurationMs: 4800, segs: [{ utf8: "We should be aspiring to make the future much more exciting." }] },
];

function buildYouTubeHtml(frameDataUrl) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Elon Musk: The future we're building -- and boring | TED - YouTube</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      width: 1280px; height: 800px;
      overflow: hidden;
      background: #0f0f0f;
      color: #f1f1f1;
      font-family: "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
    }
    /* YouTube Masthead */
    #masthead {
      height: 56px;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #0f0f0f;
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .yt-logo-group { display: flex; align-items: center; gap: 18px; }
    .hamburger { width: 20px; height: 14px; display: flex; flex-direction: column; justify-content: space-between; opacity: 0.85; }
    .hamburger span { height: 2px; background: #fff; border-radius: 1px; }
    .yt-brand { display: flex; align-items: center; gap: 6px; font-size: 19px; font-weight: 700; letter-spacing: -0.04em; color: #fff; }
    .yt-play-badge { width: 28px; height: 20px; border-radius: 5px; background: #ff0033; display: flex; align-items: center; justify-content: center; }
    .yt-play-badge::after { content: ""; border-style: solid; border-width: 4px 0 4px 7px; border-color: transparent transparent transparent #fff; }
    .search-bar {
      width: 500px; height: 38px;
      border-radius: 20px;
      border: 1px solid #303030;
      background: #121212;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 4px 0 18px;
      color: #aaa; font-size: 14px;
    }
    .search-btn {
      width: 54px; height: 32px; border-radius: 16px;
      background: #222; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 14px;
    }
    .masthead-right { display: flex; align-items: center; gap: 14px; }
    .avatar {
      width: 32px; height: 32px; border-radius: 50%;
      background: linear-gradient(135deg, #ff7a00, #ea580c);
      display: flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 800; color: #fff;
    }

    /* Main Watch Layout */
    #page-layout {
      display: flex;
      gap: 20px;
      padding: 18px 24px 0 24px;
      height: calc(800px - 56px);
      align-items: flex-start;
    }
    #primary {
      flex: 0 0 854px;
      display: flex;
      flex-direction: column;
    }
    #movie_player {
      position: relative;
      width: 854px;
      height: 480px;
      border-radius: 12px;
      overflow: hidden;
      background: #000;
      box-shadow: 0 12px 36px rgba(0,0,0,0.45);
    }
    .frame-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    video.html5-main-video {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      pointer-events: none;
    }
    #ytp-caption-window-container {
      position: absolute; left: 0; right: 0; bottom: 72px; text-align: center; z-index: 35; pointer-events: none;
      display: none;
    }
    .ytp-chrome-bottom {
      position: absolute; left: 0; right: 0; bottom: 0; height: 52px; z-index: 60;
      display: flex; flex-direction: column; justify-content: flex-end;
      padding: 0 14px 4px 14px;
      background: linear-gradient(transparent, rgba(0,0,0,0.78));
    }
    .ytp-progress-bar {
      width: 100%; height: 3px; background: rgba(255,255,255,0.28); border-radius: 2px; margin-bottom: 4px; position: relative;
    }
    .ytp-progress-played {
      width: 38%; height: 100%; background: #ff0033; border-radius: 2px; position: relative;
    }
    .ytp-progress-played::after {
      content: ""; position: absolute; right: -5px; top: -4px; width: 11px; height: 11px; border-radius: 50%; background: #ff0033;
    }
    .ytp-controls-row {
      display: flex; align-items: center; justify-content: space-between; height: 42px;
    }
    .ytp-left-controls { display: flex; align-items: center; gap: 14px; font-size: 13px; color: #fff; font-weight: 500; }
    .ytp-right-controls {
      display: flex; align-items: center; height: 42px; line-height: 42px; font-size: 109%;
    }
    button.ytp-button {
      background: none; border: none; color: #fff; padding: 0 8px; height: 42px; line-height: 42px;
      cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
      font-size: 14px; font-weight: 700;
    }

    /* Video Meta */
    .video-title {
      margin: 14px 0 10px 0;
      font-size: 20px;
      font-weight: 700;
      color: #f1f1f1;
      letter-spacing: -0.01em;
    }
    .video-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .channel-left { display: flex; align-items: center; gap: 12px; }
    .ted-avatar {
      width: 40px; height: 40px; border-radius: 50%;
      background: #e62b1e; color: #fff;
      display: flex; align-items: center; justify-content: center;
      font-weight: 900; font-size: 13px; letter-spacing: -0.04em;
    }
    .ch-name { font-size: 15px; font-weight: 700; color: #fff; }
    .ch-sub { font-size: 12px; color: #aaa; margin-top: 1px; }
    .sub-btn {
      margin-left: 10px;
      padding: 8px 16px; border-radius: 18px; border: none;
      background: #f1f1f1; color: #0f0f0f; font-size: 13px; font-weight: 600;
    }
    .actions-right { display: flex; gap: 8px; }
    .act-pill {
      padding: 8px 14px; border-radius: 18px;
      background: rgba(255,255,255,0.10); color: #f1f1f1; font-size: 13px; font-weight: 500;
    }
    .desc-box {
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: 12px;
      background: rgba(255,255,255,0.08);
      font-size: 13px;
      line-height: 1.5;
      color: #e5e5e5;
    }
    .desc-box b { color: #fff; }

    /* Secondary column (TBE Sidebar mounts here!) */
    #secondary {
      flex: 1;
      height: 706px;
      min-width: 0;
      position: relative;
    }
    #secondary-inner {
      width: 100%;
      height: 100%;
    }
    #related { width: 100%; }
  </style>
</head>
<body>
  <div id="masthead">
    <div class="yt-logo-group">
      <div class="hamburger"><span></span><span></span><span></span></div>
      <div class="yt-brand"><div class="yt-play-badge"></div>YouTube</div>
    </div>
    <div class="search-bar">
      <span>Elon Musk TED talk future</span>
      <div class="search-btn">⌕</div>
    </div>
    <div class="masthead-right">
      <span style="font-size:13px; color:#ccc; padding:6px 12px; border-radius:16px; background:rgba(255,255,255,0.08);">+ Create</span>
      <div class="avatar">K</div>
    </div>
  </div>

  <div id="page-layout">
    <div id="primary">
      <div id="movie_player" class="html5-video-player">
        <div class="html5-video-container" style="position:relative; width:100%; height:100%;">
          <img class="frame-img" src="${frameDataUrl}" alt="TED video frame" />
          <video class="html5-main-video"></video>
        </div>
        <div id="ytp-caption-window-container">
          <span class="ytp-caption-segment">Native YouTube Caption</span>
        </div>
        <div class="ytp-chrome-bottom">
          <div class="ytp-progress-bar"><div class="ytp-progress-played"></div></div>
          <div class="ytp-controls-row">
            <div class="ytp-left-controls">
              <span style="font-size:16px;">▶</span>
              <span style="font-size:15px;">🔊</span>
              <span>12:50 / 40:50</span>
            </div>
            <div class="ytp-right-controls">
              <button class="ytp-subtitles-button ytp-button" aria-pressed="true" title="Subtitles">
                <span style="border:1.5px solid #fff; border-radius:3px; padding:0 4px; font-size:11px; line-height:16px;">CC</span>
              </button>
              <button class="ytp-button" title="Settings">⚙</button>
              <button class="ytp-button" title="Fullscreen">⛶</button>
            </div>
          </div>
        </div>
      </div>

      <h1 class="video-title">Elon Musk: The future we're building -- and boring | TED</h1>
      <div class="video-meta-row">
        <div class="channel-left">
          <div class="ted-avatar">TED</div>
          <div>
            <div class="ch-name">TED <span style="color:#aaa; font-size:12px;">✓</span></div>
            <div class="ch-sub">28.1M subscribers</div>
          </div>
          <button class="sub-btn">Subscribe</button>
        </div>
        <div class="actions-right">
          <div class="act-pill">👍 401K</div>
          <div class="act-pill">↗ Share</div>
          <div class="act-pill">🔖 Save</div>
        </div>
      </div>
      <div class="desc-box">
        <b>27M views · TED</b> — Elon Musk discusses building tunnels under LA, Tesla, SpaceX, and his motivation for building a more exciting future with Chris Anderson.
      </div>
    </div>

    <div id="secondary">
      <div id="secondary-inner">
        <div id="related"></div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const frameB64 = fs.readFileSync(FRAME_PATH).toString("base64");
  const frameDataUrl = `data:image/jpeg;base64,${frameB64}`;
  const html = buildYouTubeHtml(frameDataUrl);

  const executablePath = findChromiumExecutable();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "tbe-real-shots-"));
  console.log("Launching Chromium with unpacked extension:", DIST_DIR);

  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    executablePath,
    viewport: { width: 1280, height: 800 },
    args: [
      `--disable-extensions-except=${DIST_DIR}`,
      `--load-extension=${DIST_DIR}`,
      "--window-size=1280,880",
      "--mute-audio",
      "--no-sandbox",
      "--disable-dev-shm-usage",
    ],
  });

  try {
    let [sw] = context.serviceWorkers();
    if (!sw) sw = await context.waitForEvent("serviceworker", { timeout: 10000 });
    const extId = sw.url().split("/")[2];
    console.log("Extension ID:", extId);

    // Configure zh-CN + Google Translate + sidebar enabled
    const setupPage = context.pages()[0] || (await context.newPage());
    await setupPage.goto(`chrome-extension://${extId}/popup.html`, { waitUntil: "domcontentloaded" });
    await setupPage.waitForTimeout(500);
    await setupPage.evaluate(async () => {
      const data = await chrome.storage.local.get(null);
      const key = Object.keys(data).find((k) => k.includes("setting")) || "theboringenglish_setting";
      const cur = typeof data[key] === "string" ? JSON.parse(data[key]) : data[key] || {};
      const next = {
        ...cur,
        uiLang: "zh",
        subtitleSetting: {
          ...(cur.subtitleSetting || {}),
          enabled: true,
          isBilingual: true,
          showSubtitleList: true,
          toLang: "zh-CN",
          apiSlug: "Google",
        },
      };
      await chrome.storage.local.set({ [key]: JSON.stringify(next) });
    });

    const page = await context.newPage();
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.route("https://www.youtube.com/watch*", (route) => {
      route.fulfill({ status: 200, contentType: "text/html", body: html });
    });

    await page.goto("https://www.youtube.com/watch?v=zIwLWfaAg-8", { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".theboringenglish-subtitle-button", { timeout: 8000 });
    await page.waitForTimeout(600);

    // Send real timedtext events to TBE content script
    await page.evaluate((events) => {
      window.postMessage(
        {
          type: "THEBORINGENGLISH_XHR_DATA_YOUTUBE",
          url: "https://www.youtube.com/api/timedtext?v=zIwLWfaAg-8&lang=en",
          response: JSON.stringify({ events }),
        },
        window.location.origin
      );
    }, TED_EVENTS);

    // Wait for live Google Translate to populate bilingual lines
    await page.waitForTimeout(3500);

    // Set playback time to cue 2 (transitioning)
    await page.evaluate(() => {
      const v = document.querySelector("video");
      if (v) {
        v.currentTime = 7.0;
        v.dispatchEvent(new Event("timeupdate"));
      }
    });
    await page.waitForTimeout(1200);

    // Make sure sidebar fits nicely inside #secondary column
    const sidebarInfo = await page.evaluate(() => {
      const s = document.querySelector(".theboringenglish-subtitle-list, #theboringenglish-subtitle-list-container, [class*='tbe-sidebar']");
      const paper = document.querySelector(".theboringenglish-caption-window");
      return {
        hasSidebar: !!s,
        sidebarTag: s ? `${s.tagName}#${s.id}.${s.className}` : null,
        captionText: paper ? paper.innerText.trim() : null,
      };
    });
    console.log("Rendered state:", JSON.stringify(sidebarInfo));

    // === SCREENSHOT 1: Real YouTube Play Page + Dual Subtitles + Sidebar ===
    await page.screenshot({ path: path.join(OUT_DIR, "screenshot_1.png"), type: "png" });
    console.log("✓ Saved screenshot_1.png (YouTube player + dual subtitles + sidebar)");

    // === SCREENSHOT 2: Hover Dictionary Tooltip ===
    const wordEl =
      (await page.$(".theboringenglish-subtitle-word[data-word='transitioning']")) ||
      (await page.$(".theboringenglish-subtitle-word[data-word='electric']")) ||
      (await page.$(".theboringenglish-subtitle-word"));
    if (wordEl) {
      await wordEl.hover();
      await page.waitForSelector(".theboringenglish-word-footer", { timeout: 6000 }).catch(() => {});
      await page.waitForTimeout(600);
    }
    await page.screenshot({ path: path.join(OUT_DIR, "screenshot_2.png"), type: "png" });
    console.log("✓ Saved screenshot_2.png (hover dictionary tooltip)");

    // Move mouse away to dismiss tooltip cleanly
    await page.mouse.move(100, 100);
    await page.waitForTimeout(300);

    // === SCREENSHOT 4: Switch Sidebar to Vocabulary Tab ===
    // Hover two more words so Vocab tab has 3 realistic saved cards
    for (const wName of ["serious", "vehicles"]) {
      const w = await page.$(`.theboringenglish-subtitle-word[data-word='${wName}']`);
      if (w) {
        await w.hover();
        await page.waitForTimeout(1300);
        await page.mouse.move(100, 100);
        await page.waitForTimeout(250);
      }
    }
    const switchedVocab = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll("button, div, span")];
      const vocabTab = tabs.find((el) => /生词本|Vocabulary/i.test(el.textContent || "") && el.children.length === 0);
      if (vocabTab) {
        vocabTab.click();
        return true;
      }
      return false;
    });
    await page.waitForTimeout(600);
    // Expand the first vocab card to show rich definition + context inside the real sidebar
    await page.evaluate(() => {
      const headers = [...document.querySelectorAll("div")].filter(
        (el) => el.textContent && el.textContent.includes("01") && el.textContent.includes("transitioning") && el.offsetHeight > 20 && el.offsetHeight < 65
      );
      if (headers[0]) headers[0].click();
    });
    await page.waitForTimeout(400);
    console.log("Switched to Vocabulary tab:", switchedVocab);
    await page.screenshot({ path: path.join(OUT_DIR, "screenshot_4.png"), type: "png" });
    console.log("✓ Saved screenshot_4.png (Vocabulary tab)");

    // Switch back to Subtitles tab for Shot 3
    await page.evaluate(() => {
      const tabs = [...document.querySelectorAll("button, div, span")];
      const subTab = tabs.find((el) => /^(字幕|Subtitles)$/i.test((el.textContent || "").trim()) && el.children.length === 0);
      if (subTab) subTab.click();
    });
    await page.waitForTimeout(300);

    // === SCREENSHOT 3: Player Bar TBE Menu Open ===
    const tbeBtn = await page.$(".theboringenglish-subtitle-button");
    if (tbeBtn) {
      await tbeBtn.click();
      await page.waitForTimeout(500);
    }
    await page.screenshot({ path: path.join(OUT_DIR, "screenshot_3.png"), type: "png" });
    console.log("✓ Saved screenshot_3.png (TBE player menu open)");

    // === SCREENSHOT 5: Real Popup UI ===
    await setupPage.setViewportSize({ width: 1280, height: 800 });
    await setupPage.bringToFront();
    await setupPage.reload({ waitUntil: "domcontentloaded" });
    await setupPage.waitForTimeout(800);
    await setupPage.screenshot({ path: path.join(OUT_DIR, "screenshot_5.png"), type: "png" });
    console.log("✓ Saved screenshot_5.png (Extension popup)");
  } finally {
    await context.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
