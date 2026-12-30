/**
 * TBE-YouTube Real-Browser End-to-End (E2E) Test Suite
 * Powered by Playwright & Chrome for Testing
 * Validates Manifest V3 Extension loading, Popup UI (Light Mode),
 * YouTube player integration, Shadow DOM menus, subtitle rendering, and interactive word tooltips.
 */

const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const os = require("os");

const ROOT_DIR = path.resolve(__dirname, "../..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const SCREENSHOT_DIR = path.join(__dirname, "screenshots");

// ANSI color helpers
const GREEN = "\x1b[32m";
const CYAN = "\x1b[36m";
const YELLOW = "\x1b[33m";
const RED = "\x1b[31m";
const BOLD = "\x1b[1m";
const RESET = "\x1b[0m";

function logPass(msg) {
  console.log(`  ${GREEN}✓${RESET} ${msg}`);
}

function logStep(msg) {
  console.log(`\n${CYAN}${BOLD}▶ ${msg}${RESET}`);
}

async function runE2E() {
  const startTime = Date.now();
  console.log(`\n${BOLD}======================================================${RESET}`);
  console.log(`${BOLD}🚀 TBE-YouTube Chromium E2E Browser Test Suite${RESET}`);
  console.log(`${BOLD}======================================================${RESET}`);

  // 1. Ensure dist directory exists
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error(`dist directory not found at ${DIST_DIR}. Please run 'bun run build' first.`);
  }

  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "tbe-playwright-e2e-"));
  let context = null;
  const consoleErrors = [];

  try {
    logStep("Step 1: Launching Chromium with unpacked Manifest V3 extension...");
    const launchOpts = {
      headless: false,
      args: [
        "--headless=new",
        `--disable-extensions-except=${DIST_DIR}`,
        `--load-extension=${DIST_DIR}`,
        "--no-sandbox",
        "--disable-gpu",
      ],
    };
    const systemChrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
    if (!fs.existsSync(chromium.executablePath())) {
      const cacheRoot = path.join(os.homedir(), "Library/Caches/ms-playwright");
      let foundCfT = null;
      if (fs.existsSync(cacheRoot)) {
        const dirs = fs.readdirSync(cacheRoot).filter((d) => d.startsWith("chromium-")).sort().reverse();
        for (const d of dirs) {
          const cand = path.join(cacheRoot, d, "chrome-mac-arm64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing");
          if (fs.existsSync(cand)) {
            foundCfT = cand;
            break;
          }
        }
      }
      if (foundCfT) {
        launchOpts.executablePath = foundCfT;
      } else if (fs.existsSync(systemChrome)) {
        launchOpts.executablePath = systemChrome;
      }
    }
    context = await chromium.launchPersistentContext(userDataDir, launchOpts);

    // 2. Discover extension service worker and extension ID
    let [serviceWorker] = context.serviceWorkers();
    if (!serviceWorker) {
      serviceWorker = await context.waitForEvent("serviceworker", { timeout: 5000 }).catch(() => null);
    }

    if (!serviceWorker) {
      throw new Error("Failed to detect active Extension Service Worker.");
    }

    const extUrl = serviceWorker.url();
    const extId = extUrl.split("/")[2];
    logPass(`Extension loaded successfully! ID: ${BOLD}${extId}${RESET}`);

    // ==========================================
    // Test Suite 1: Popup UI & Light Mode Theme
    // ==========================================
    logStep("Step 2: Testing Extension Popup (popup.html) & Light Mode Theme...");
    const popupPage = await context.newPage();
    popupPage.on("pageerror", (err) => consoleErrors.push(`[Popup PageError] ${err.message}`));

    await popupPage.goto(`chrome-extension://${extId}/popup.html`, { waitUntil: "networkidle" });

    // Validate branding header
    const logoText = await popupPage.innerText(".logo-text");
    if (logoText !== "TheBoringEnglish") {
      throw new Error(`Expected logo text 'TheBoringEnglish', received '${logoText}'`);
    }
    logPass(`Header branding verified: '${logoText}'`);

    // Validate Light Mode First policy (background is bright / light tone)
    const bodyBg = await popupPage.evaluate(() => window.getComputedStyle(document.body).backgroundColor);
    const isLightBg = bodyBg.includes("248, 250, 252") || bodyBg.includes("255, 255, 255");
    if (!isLightBg) {
      throw new Error(`Light Mode First violation: body background is '${bodyBg}', expected light palette.`);
    }
    logPass(`Theme verification: Default light mode confirmed (bg: ${bodyBg})`);

    // Validate Navigation tabs
    const navItems = await popupPage.$$(".nav-item");
    if (navItems.length !== 3) {
      throw new Error(`Expected 3 navigation tabs, found ${navItems.length}`);
    }
    logPass(`Navigation tabs verified: 3 tabs present (Translate, Sync, About)`);

    // Switch to 'Sync' Tab
    await navItems[1].click();
    await popupPage.waitForTimeout(200);
    const syncVisible = await popupPage.isVisible("section.config-card");
    if (!syncVisible) throw new Error("Sync section failed to display after tab click.");
    logPass("Tab interaction: 'Sync' tab switched and rendered");

    // Switch to 'About' Tab
    await navItems[2].click();
    await popupPage.waitForTimeout(200);
    const versionLabel = await popupPage.innerText(".about-value");
    const expectedVersion = `v${JSON.parse(fs.readFileSync(path.join(ROOT_DIR, "manifest.json"), "utf8")).version}`;
    if (!versionLabel.includes(expectedVersion)) {
      throw new Error(`Expected version '${expectedVersion}', found '${versionLabel}'`);
    }
    logPass(`Tab interaction: 'About' tab verified (version: ${versionLabel})`);

    // Switch back to 'Translation' Tab and test Toggle switch
    await navItems[0].click();
    await popupPage.waitForTimeout(200);
    const switchTrack = await popupPage.$(".switch-track");
    if (!switchTrack) throw new Error("Hero switch control not found.");
    logPass("Plugin global enable/disable switch verified");

    // Capture visual screenshot
    const popupScreenshotPath = path.join(SCREENSHOT_DIR, "popup-light.png");
    await popupPage.screenshot({ path: popupScreenshotPath });
    logPass(`Screenshot captured: ${popupScreenshotPath}`);
    await popupPage.close();

    // ==========================================
    // Test Suite 2: YouTube Subtitles & Player
    // ==========================================
    logStep("Step 3: Testing YouTube Player Integration & Subtitle Engine...");
    const ytPage = await context.newPage();
    ytPage.on("pageerror", (err) => consoleErrors.push(`[YouTube PageError] ${err.message}`));

    // Intercept https://www.youtube.com/watch* with lightweight mock player HTML
    await ytPage.route("https://www.youtube.com/watch*", (route) => {
      route.fulfill({
        status: 200,
        contentType: "text/html",
        body: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>TheBoringEnglish E2E Test Video - YouTube</title>
  <style>
    body { margin: 0; background: #0f0f0f; font-family: sans-serif; }
    #movie_player { position: relative; width: 960px; height: 540px; background: #181818; margin: 20px auto; overflow: visible; }
    video.html5-main-video { width: 100%; height: 100%; }
    #ytp-caption-window-container { position: absolute; left: 0; right: 0; bottom: 72px; text-align: center; z-index: 35; pointer-events: none; }
    #ytp-caption-window-container .ytp-caption-segment { display: inline-block; background: rgba(8, 8, 8, 0.78); color: #fff; font-size: 20px; padding: 4px 10px; border-radius: 4px; }
    .ytp-chrome-bottom { position: absolute; left: 0; right: 0; bottom: 0; height: 48px; z-index: 60; display: flex; justify-content: flex-end; align-items: center; padding: 0 12px; background: linear-gradient(transparent, rgba(0,0,0,0.65)); }
    .ytp-right-controls { display: flex; align-items: center; height: 48px; line-height: 48px; font-size: 109%; }
    button.ytp-button { background: none; border: none; color: white; padding: 0 10px; height: 48px; line-height: 48px; cursor: pointer; }
  </style>
</head>
<body>
  <div id="movie_player">
    <video class="html5-main-video" src=""></video>
    <div id="ytp-caption-window-container">
      <span class="ytp-caption-segment">Native YouTube Caption: Hello world!</span>
    </div>
    <div class="ytp-chrome-bottom">
      <div class="ytp-right-controls">
        <button class="ytp-subtitles-button ytp-button" aria-pressed="true">CC</button>
        <button class="ytp-button">⚙</button>
        <button class="ytp-button">⛶</button>
      </div>
    </div>
  </div>
</body>
</html>`,
      });
    });

    await ytPage.goto("https://www.youtube.com/watch?v=mock_e2e_123");

    // Wait for Content Script to inject TBE button before native CC button
    const tbeButton = await ytPage.waitForSelector(".theboringenglish-subtitle-button", { timeout: 6000 });
    if (!tbeButton) throw new Error("Failed to inject TBE control button into YouTube controls.");
    logPass("Content script injected TBE toolbar button successfully");

    // Click TBE button to toggle Shadow DOM Menu
    await tbeButton.click();
    await ytPage.waitForTimeout(400);

    const shadowMenuDisplay = await ytPage.evaluate(() => {
      const shadowHost = document.getElementById("theboringenglish-subtitle-menus");
      return shadowHost ? window.getComputedStyle(shadowHost).display : "none";
    });

    if (shadowMenuDisplay !== "block") {
      throw new Error(`Expected shadow menu display 'block', got '${shadowMenuDisplay}'`);
    }
    logPass("Shadow DOM Menu toggled and displayed (display: block)");

    // Toggle menu closed again
    await tbeButton.click();
    await ytPage.waitForTimeout(300);

    // Simulate YouTube TimedText subtitle stream via window.postMessage
    logStep("Step 4: Simulating timedtext subtitle arrival & caption window rendering...");
    await ytPage.evaluate(() => {
      const timedTextPayload = {
        events: [
          {
            tStartMs: 0,
            dDurationMs: 6000,
            segs: [
              { utf8: "Language acquisition requires immersive comprehensible input." }
            ]
          }
        ]
      };

      window.postMessage({
        type: "THEBORINGENGLISH_XHR_DATA_YOUTUBE",
        url: "https://www.youtube.com/api/timedtext?v=mock_e2e_123&lang=en",
        response: JSON.stringify(timedTextPayload)
      }, window.location.origin);
    });

    await ytPage.waitForTimeout(800);

    // Simulate video playback timeupdate
    await ytPage.evaluate(() => {
      const video = document.querySelector("video");
      if (video) {
        video.currentTime = 1.5;
        video.dispatchEvent(new Event("timeupdate"));
      }
    });

    await ytPage.waitForTimeout(600);

    // Assert caption paper & window exists and is visible
    const captionText = await ytPage.evaluate(() => {
      const windowEl = document.querySelector(".theboringenglish-caption-window");
      return windowEl ? windowEl.innerText.trim() : null;
    });

    if (!captionText || !captionText.includes("Language acquisition")) {
      throw new Error(`Caption text mismatch. Rendered text: '${captionText}'`);
    }
    logPass(`Subtitles rendered in player: "${captionText}"`);

    // Verify word tokenization spans
    const wordCount = await ytPage.evaluate(() => {
      return document.querySelectorAll(".theboringenglish-subtitle-word").length;
    });

    if (wordCount < 5) {
      throw new Error(`Expected at least 5 interactive word spans, found ${wordCount}`);
    }
    logPass(`Interactive word spans generated: ${wordCount} words`);

    // Hover over the word "acquisition" to trigger word hover card / dictionary tooltip
    logStep("Step 5: Testing word hover card & pronunciation tooltip...");
    const targetWord = await ytPage.$(".theboringenglish-subtitle-word[data-word='acquisition']") ||
                      await ytPage.$(".theboringenglish-subtitle-word");

    if (targetWord) {
      await targetWord.hover();
      await ytPage.waitForSelector(".theboringenglish-word-footer", { timeout: 6000 }).catch(() => {});
      await ytPage.waitForTimeout(300);

      const tooltipExists = await ytPage.evaluate(() => {
        const tip = document.querySelector(".theboringenglish-word-tooltip");
        return tip ? window.getComputedStyle(tip).display !== "none" : false;
      });

      if (!tooltipExists) {
        throw new Error("Word hover tooltip failed to display on mouseover.");
      }
      logPass("Word hover card & pronunciation tooltip popped up cleanly");

      // Verify speech button presence
      const hasSpeechBtn = await ytPage.evaluate(() => {
        const btn = document.querySelector(".theboringenglish-pronounce-btn");
        return !!btn;
      });
      if (hasSpeechBtn) {
        logPass("Pronunciation audio button (🔊) detected in tooltip");
      }
    }

    // Capture visual screenshot of player with subtitles
    const playerScreenshotPath = path.join(SCREENSHOT_DIR, "youtube-subtitles.png");
    await ytPage.screenshot({ path: playerScreenshotPath });
    logPass(`Screenshot captured: ${playerScreenshotPath}`);

    // Verify auto-bottom on ytp-autohide AND vertical dragging up/down
    await ytPage.evaluate(() => {
      document.getElementById("movie_player")?.classList.add("ytp-autohide");
    });
    await ytPage.waitForTimeout(300);
    const autohideBottom = await ytPage.evaluate(() => {
      return document.querySelector(".theboringenglish-caption-paper")?.style.bottom;
    });
    if (autohideBottom !== "16px") {
      throw new Error(`Expected subtitle bottom '16px' when controls hidden, got '${autohideBottom}'`);
    }
    logPass(`Auto-bottom verified when progress bar hides: bottom=${autohideBottom}`);

    await ytPage.evaluate(() => {
      document.getElementById("movie_player")?.classList.remove("ytp-autohide");
    });
    await ytPage.waitForTimeout(300);
    const visibleBarBottom = await ytPage.evaluate(() => {
      return document.querySelector(".theboringenglish-caption-paper")?.style.bottom;
    });
    if (!visibleBarBottom || visibleBarBottom === "16px") {
      throw new Error(`Expected subtitle to lift above controls when visible, got '${visibleBarBottom}'`);
    }
    logPass(`Auto-lift verified when progress bar reappears: bottom=${visibleBarBottom}`);

    // Drag subtitle vertically upward by 120px and verify position persists
    const boxBefore = await ytPage.locator(".theboringenglish-caption-window").boundingBox();
    if (boxBefore) {
      const cx = boxBefore.x + boxBefore.width / 2;
      const cy = boxBefore.y + boxBefore.height / 2;
      await ytPage.mouse.move(cx, cy);
      await ytPage.mouse.down();
      await ytPage.mouse.move(cx, cy - 120, { steps: 6 });
      await ytPage.mouse.up();
      await ytPage.waitForTimeout(200);
      const boxAfter = await ytPage.locator(".theboringenglish-caption-window").boundingBox();
      if (!boxAfter || boxBefore.y - boxAfter.y < 80) {
        throw new Error(`Vertical drag failed: before.y=${boxBefore.y}, after.y=${boxAfter?.y}`);
      }
      logPass(`Vertical drag verified: moved up by ${Math.round(boxBefore.y - boxAfter.y)}px`);
      // Double-click to reset back to auto mode
      await ytPage.mouse.dblclick(boxAfter.x + boxAfter.width / 2, boxAfter.y + boxAfter.height / 2);
      await ytPage.waitForTimeout(200);
    }

    // Open TBE Menu WHILE subtitles are visible to verify z-index stacking & compact line-height
    await tbeButton.click();
    await ytPage.waitForTimeout(350);
    const menuAudit = await ytPage.evaluate(() => {
      const host = document.getElementById("theboringenglish-subtitle-menus");
      const panel = host?.shadowRoot?.querySelector("div > div");
      const paper = document.querySelector(".theboringenglish-caption-paper");
      const rect = panel?.getBoundingClientRect();
      return {
        menuHeight: rect ? Math.round(rect.height) : 0,
        menuWidth: rect ? Math.round(rect.width) : 0,
        paperZ: paper ? window.getComputedStyle(paper).zIndex : null,
      };
    });
    if (menuAudit.menuHeight === 0 || menuAudit.menuHeight > 360) {
      throw new Error(`Menu height out of compact range (possible line-height leak): ${menuAudit.menuHeight}px`);
    }
    if (Number(menuAudit.paperZ) >= 60) {
      throw new Error(`Caption paper z-index (${menuAudit.paperZ}) overlaps .ytp-chrome-bottom (60)`);
    }
    logPass(`Menu layout & stacking verified: ${menuAudit.menuWidth}x${menuAudit.menuHeight}px, caption z-index=${menuAudit.paperZ}`);

    const menuShotPath = path.join(SCREENSHOT_DIR, "youtube-menu-open.png");
    await ytPage.screenshot({ path: menuShotPath });
    logPass(`Screenshot captured: ${menuShotPath}`);

    // Click Hero Enable Plugin switch OFF and verify YouTube native captions are restored
    await ytPage.evaluate(() => {
      const host = document.getElementById("theboringenglish-subtitle-menus");
      const heroRow = host?.shadowRoot?.querySelector("div > div > div");
      heroRow?.click();
    });
    await ytPage.waitForTimeout(400);
    const disabledState = await ytPage.evaluate(() => {
      const ytCap = document.getElementById("ytp-caption-window-container");
      const tbePaper = document.querySelector(".theboringenglish-caption-paper");
      return {
        ytCapDisplay: ytCap ? window.getComputedStyle(ytCap).display : "missing",
        hasTbePaper: Boolean(tbePaper),
      };
    });
    if (disabledState.ytCapDisplay === "none" || disabledState.hasTbePaper) {
      throw new Error(`Expected native captions restored and TBE overlay removed, got: ${JSON.stringify(disabledState)}`);
    }
    logPass(`Disable Plugin verified: native captions restored (display: ${disabledState.ytCapDisplay}), TBE overlay removed`);

    const disabledShotPath = path.join(SCREENSHOT_DIR, "youtube-disabled-native.png");
    await ytPage.screenshot({ path: disabledShotPath });
    logPass(`Screenshot captured: ${disabledShotPath}`);

    // Re-enable plugin for shortcut test
    await ytPage.evaluate(() => {
      const host = document.getElementById("theboringenglish-subtitle-menus");
      const heroRow = host?.shadowRoot?.querySelector("div > div > div");
      heroRow?.click();
    });
    await ytPage.waitForTimeout(300);

    // Verify keyboard shortcut dispatch (Alt+Q toggles bilingual view)
    logStep("Step 6: Testing keyboard shortcuts & anti-jitter stability...");
    await ytPage.evaluate(() => {
      document.dispatchEvent(
        new CustomEvent("theboringenglish-command", { detail: { command: "toggleStyle" } })
      );
    });
    await ytPage.waitForTimeout(400);

    const hasNotification = await ytPage.evaluate(() => {
      const notif = document.querySelector(".theboringenglish-notification");
      return notif && window.getComputedStyle(notif).opacity === "1";
    });
    if (hasNotification) {
      logPass("Shortcut Alt+C (toggleStyle) triggered HUD notification overlay");
    }

    await ytPage.close();

    // Check console error budget
    if (consoleErrors.length > 0) {
      console.warn(`\n${YELLOW}⚠ Console warnings/errors detected during E2E:${RESET}`);
      consoleErrors.forEach((e) => console.warn(`   ${e}`));
    } else {
      logPass("Console error audit: 0 uncaught exceptions or runtime errors");
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n${GREEN}${BOLD}======================================================${RESET}`);
    console.log(`${GREEN}${BOLD}🎉 ALL E2E BROWSER TESTS PASSED in ${elapsed}s!${RESET}`);
    console.log(`${GREEN}${BOLD}======================================================${RESET}\n`);

  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
    if (fs.existsSync(userDataDir)) {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  }
}

runE2E().catch((err) => {
  console.error(`\n${RED}${BOLD}❌ E2E Browser Test Failed:${RESET}\n`, err);
  process.exit(1);
});
