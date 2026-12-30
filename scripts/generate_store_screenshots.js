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
const OUT_DIR = path.join(ROOT, "screenshots_webstore");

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

const brandSvg = (size = 34) => `
<svg width="${size}" height="${size}" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="tbeGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FF9A2E"/>
      <stop offset="100%" stop-color="#EA580C"/>
    </linearGradient>
  </defs>
  <rect width="36" height="36" rx="9" fill="url(#tbeGrad)"/>
  <text x="18" y="20.5" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', sans-serif" font-size="13.5" font-weight="900" letter-spacing="0.4">TBE</text>
  <rect x="9" y="24.5" width="18" height="2.4" rx="1.2" fill="#FFFFFF"/>
  <rect x="12.5" y="28.6" width="11" height="2.0" rx="1" fill="#FDE68A" opacity="0.92"/>
</svg>`;

const baseCss = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px;
    height: 800px;
    overflow: hidden;
    background: #07080C;
    color: #F8FAFC;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, "PingFang SC", "Hiragino Sans GB", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    position: relative;
    width: 1280px;
    height: 800px;
    padding: 52px 64px;
    overflow: hidden;
    background:
      radial-gradient(900px 520px at 82% 18%, rgba(255, 122, 0, 0.20), transparent 62%),
      radial-gradient(640px 420px at 14% 90%, rgba(245, 158, 11, 0.12), transparent 60%),
      linear-gradient(180deg, #090B10 0%, #07080C 100%);
  }
  .grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse at center, rgba(0,0,0,0.65), transparent 78%);
    pointer-events: none;
  }
  .top-bar {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 30px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #FFFFFF;
  }
  .brand span { color: #FDBA74; font-weight: 600; font-size: 14px; margin-left: 4px; }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-radius: 999px;
    background: rgba(255, 122, 0, 0.14);
    border: 1px solid rgba(255, 154, 46, 0.35);
    color: #FED7AA;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.01em;
  }
  .pill .dot {
    width: 7px; height: 7px; border-radius: 50%;
    background: #FF7A00;
    box-shadow: 0 0 10px #FF7A00;
  }
  .headline {
    position: relative;
    z-index: 2;
    font-size: 52px;
    line-height: 1.08;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #FFFFFF;
  }
  .headline em {
    font-style: normal;
    background: linear-gradient(95deg, #FDBA74 0%, #FF7A00 60%, #F59E0B 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .subhead {
    position: relative;
    z-index: 2;
    margin-top: 14px;
    font-size: 19px;
    line-height: 1.45;
    color: #CBD5E1;
    max-width: 740px;
  }
  .glass {
    background: rgba(15, 20, 30, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 20px;
    box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 122, 0, 0.08);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 14px;
    border-radius: 10px;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.11);
    color: #E2E8F0;
    font-size: 13px;
    font-weight: 600;
  }
  .chip.active {
    background: rgba(255,122,0,0.18);
    border-color: rgba(255,122,0,0.55);
    color: #FED7AA;
  }
`;

const slides = [
  // SLIDE 1: HERO DUAL SUBTITLES
  {
    file: "screenshot_1.png",
    html: `
      <div class="canvas">
        <div class="grid-bg"></div>
        <div class="top-bar">
          <div class="brand">${brandSvg(34)} TheBoringEnglish <span>for YouTube</span></div>
          <div class="pill"><span class="dot"></span> 20 Languages · Free & Open Source</div>
        </div>
        <div style="text-align:center; position:relative; z-index:2; margin-top: 4px;">
          <h1 class="headline" style="font-size:56px;">Dual Subtitles for <em>YouTube.</em><br/>Built for Effortless Flow.</h1>
          <p class="subhead" style="margin:14px auto 0; max-width:760px;">Compact cinema-grade bilingual captions, hover dictionary, AI context explain, and one-click toggle to restore native YouTube subtitles.</p>
        </div>

        <div class="glass" style="position:relative; z-index:2; width:1080px; height:400px; margin:34px auto 0; overflow:hidden; background:#0F131B;">
          <!-- Fake tasteful video stage -->
          <div style="position:absolute; inset:0; background:
            radial-gradient(500px 280px at 66% 36%, rgba(255,122,0,0.22), transparent 70%),
            radial-gradient(480px 300px at 26% 65%, rgba(56,189,248,0.12), transparent 72%),
            linear-gradient(135deg, #161B26 0%, #0D1118 55%, #120E0B 100%);"></div>
          <!-- Stage speaker card silhouette -->
          <div style="position:absolute; top:28px; left:36px; display:flex; align-items:center; gap:10px;">
            <span style="background:rgba(220,38,38,0.9); color:#fff; font-size:11px; font-weight:800; padding:3px 9px; border-radius:6px; letter-spacing:0.06em;">TALK</span>
            <span style="color:#E2E8F0; font-size:15px; font-weight:600;">Building the Future of AI & Human Creativity</span>
          </div>
          <!-- Floating subtle slide graphic inside player -->
          <div style="position:absolute; top:68px; right:58px; width:270px; padding:18px 20px; border-radius:14px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08);">
            <div style="font-size:11px; font-weight:700; color:#FDBA74; letter-spacing:0.08em; margin-bottom:8px;">KEY IDEA</div>
            <div style="font-size:15px; font-weight:600; color:#F1F5F9; line-height:1.4;">"Small daily choices shape the future landscape we live in."</div>
            <div style="margin-top:12px; display:flex; gap:6px;">
              <div style="height:4px; flex:2; background:#FF7A00; border-radius:2px;"></div>
              <div style="height:4px; flex:1; background:rgba(255,255,255,0.16); border-radius:2px;"></div>
              <div style="height:4px; flex:1; background:rgba(255,255,255,0.10); border-radius:2px;"></div>
            </div>
          </div>
          <!-- Stylized lecture bars -->
          <div style="position:absolute; top:96px; left:68px; width:540px;">
            <div style="font-size:13px; color:#94A3B8; font-weight:600; letter-spacing:0.08em; margin-bottom:10px;">CHAPTER 02 · PERSPECTIVE</div>
            <div style="font-size:32px; font-weight:800; color:#F8FAFC; line-height:1.18; letter-spacing:-0.02em;">Why Immersion Beats<br/>Memorizing Word Lists</div>
          </div>

          <!-- TBE Dual Subtitle Overlay -->
          <div style="position:absolute; left:50%; transform:translateX(-50%); bottom:76px; background:rgba(10,13,20,0.90); border:1px solid rgba(255,255,255,0.14); border-radius:12px; padding:12px 26px; text-align:center; box-shadow:0 16px 40px rgba(0,0,0,0.55); max-width:900px; width:max-content;">
            <div style="font-size:23px; font-weight:700; color:#FFFFFF; line-height:1.28; letter-spacing:-0.01em;">
              Some are serious about <span style="color:#FDE68A; text-decoration:underline; text-decoration-color:#FF7A00; text-underline-offset:4px;">transitioning</span> to solar, others just dabble in it.
            </div>
            <div style="margin-top:4px; font-size:18px; font-weight:500; color:#FDE68A; line-height:1.3;">
              有些人真心想要完全转向太阳能，而另一些人只是浅尝辄止。
            </div>
          </div>

          <!-- Mini YouTube control bar -->
          <div style="position:absolute; left:0; right:0; bottom:0; height:52px; padding:0 24px; background:linear-gradient(0deg, rgba(0,0,0,0.85), rgba(0,0,0,0)); display:flex; align-items:center; justify-content:space-between;">
            <div style="position:absolute; top:0; left:24px; right:24px; height:3px; background:rgba(255,255,255,0.22); border-radius:2px;">
              <div style="width:42%; height:100%; background:#FF0033; border-radius:2px;"></div>
            </div>
            <div style="display:flex; align-items:center; gap:16px; color:#E2E8F0; font-size:13px; font-weight:600;">
              <span>▶</span><span>12:50 / 30:40</span>
            </div>
            <div style="display:flex; align-items:center; gap:14px;">
              ${brandSvg(22)}
              <span style="padding:2px 7px; border:1px solid rgba(255,255,255,0.45); border-radius:4px; font-size:11px; font-weight:700; color:#fff;">CC</span>
              <span style="font-size:13px; color:#CBD5E1;">⚙</span>
              <span style="font-size:13px; color:#CBD5E1;">⛶</span>
            </div>
          </div>
        </div>

        <!-- Bottom feature pills -->
        <div style="position:relative; z-index:2; display:flex; justify-content:center; gap:12px; margin-top:20px;">
          <div class="chip active">⇅ Drag Anywhere · Auto-Bottom</div>
          <div class="chip">Aa Standard / Large / Cinema</div>
          <div class="chip">⏻ One-Click Native Captions</div>
          <div class="chip">⚡ Zero Setup Required</div>
        </div>
      </div>
    `
  },

  // SLIDE 2: HOVER DICTIONARY + AI CONTEXT EXPLAIN
  {
    file: "screenshot_2.png",
    html: `
      <div class="canvas">
        <div class="grid-bg"></div>
        <div class="top-bar">
          <div class="brand">${brandSvg(32)} TheBoringEnglish</div>
          <div class="pill"><span class="dot"></span> Hover Dictionary + AI Context Explain</div>
        </div>
        <div style="display:flex; gap:44px; align-items:center; height:600px; position:relative; z-index:2;">
          <!-- Left copy -->
          <div style="flex:0 0 460px;">
            <h1 class="headline" style="font-size:48px;">Hover Any Word.<br/><em>Understand</em><br/>in Context.</h1>
            <p class="subhead" style="font-size:18px;">Instant UK/US phonetics, definitions, bilingual examples, and the current video sentence highlighted right where you paused.</p>
            <div style="display:flex; flex-direction:column; gap:14px; margin-top:32px;">
              <div style="display:flex; align-items:center; gap:12px; font-size:15px; color:#E2E8F0;">
                <span style="width:28px; height:28px; border-radius:8px; background:rgba(255,122,0,0.18); color:#FDBA74; display:flex; align-items:center; justify-content:center; font-weight:800;">✓</span>
                Auto-pauses video while looking up a word
              </div>
              <div style="display:flex; align-items:center; gap:12px; font-size:15px; color:#E2E8F0;">
                <span style="width:28px; height:28px; border-radius:8px; background:rgba(255,122,0,0.18); color:#FDBA74; display:flex; align-items:center; justify-content:center; font-weight:800;">✓</span>
                Bing Dictionary + Wiktionary fallback
              </div>
              <div style="display:flex; align-items:center; gap:12px; font-size:15px; color:#E2E8F0;">
                <span style="width:28px; height:28px; border-radius:8px; background:rgba(255,122,0,0.18); color:#FDBA74; display:flex; align-items:center; justify-content:center; font-weight:800;">✨</span>
                Optional Gemini / OpenAI deep explanation
              </div>
            </div>
          </div>

          <!-- Right mockup: Rich dictionary popup -->
          <div style="flex:1; position:relative; display:flex; flex-direction:column; align-items:center;">
            <div class="glass" style="width:520px; padding:26px 28px; background:linear-gradient(180deg, rgba(20,25,36,0.98) 0%, rgba(12,16,24,0.98) 100%); border-color:rgba(255,154,46,0.32);">
              <div style="display:flex; align-items:center; justify-content:space-between;">
                <div style="display:flex; align-items:center; gap:12px;">
                  <span style="font-size:32px; font-weight:800; color:#FBBF24; letter-spacing:-0.02em;">dabble</span>
                  <span style="width:32px; height:32px; border-radius:50%; background:rgba(255,255,255,0.08); display:flex; align-items:center; justify-content:center; font-size:15px;">🔊</span>
                </div>
                <span style="font-size:12px; font-weight:700; color:#34D399; background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.3); padding:4px 10px; border-radius:999px;">✓ Added to Vocab</span>
              </div>
              <div style="display:flex; gap:10px; margin-top:10px;">
                <span style="font-size:12px; color:#CBD5E1; background:rgba(255,255,255,0.07); padding:4px 10px; border-radius:6px; font-family:ui-monospace, monospace;">UK /ˈdæb.əl/</span>
                <span style="font-size:12px; color:#CBD5E1; background:rgba(255,255,255,0.07); padding:4px 10px; border-radius:6px; font-family:ui-monospace, monospace;">US /ˈdæb.əl/</span>
              </div>

              <!-- Definitions -->
              <div style="margin-top:18px; display:flex; flex-direction:column; gap:8px;">
                <div style="font-size:14.5px; color:#F1F5F9; line-height:1.45;">
                  <span style="display:inline-block; background:rgba(255,122,0,0.2); color:#FDBA74; font-size:11px; font-weight:800; padding:2px 7px; border-radius:5px; margin-right:8px;">v.</span>
                  涉猎；浅尝辄止；略微尝试（不甚认真地做某事）
                </div>
              </div>

              <!-- In this video highlight -->
              <div style="margin-top:18px; padding:12px 15px; border-radius:12px; background:rgba(255,122,0,0.09); border-left:3px solid #FF7A00;">
                <div style="font-size:10.5px; font-weight:800; color:#FDBA74; letter-spacing:0.08em; text-transform:uppercase; margin-bottom:5px;">In this video</div>
                <div style="font-size:14px; color:#FFFFFF; line-height:1.45;">…and some are just <span style="color:#FDE68A; font-weight:700; text-decoration:underline; text-decoration-color:#FF7A00;">dabbling</span> in it.</div>
                <div style="font-size:12.5px; color:#CBD5E1; margin-top:4px;">……而另一些人只是浅尝辄止。</div>
              </div>

              <!-- AI Explain panel -->
              <div style="margin-top:16px; padding:14px 16px; border-radius:12px; background:linear-gradient(135deg, rgba(255,122,0,0.16), rgba(245,158,11,0.08)); border:1px solid rgba(255,154,46,0.38);">
                <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
                  <span style="font-size:13px; font-weight:700; color:#FED7AA;">✨ AI Context Explain</span>
                  <span style="font-size:10.5px; color:#FDBA74; font-weight:600;">Gemini / OpenAI</span>
                </div>
                <div style="font-size:13px; color:#F1F5F9; line-height:1.5;">
                  Here <b>dabble in</b> contrasts sharply with “serious about transitioning”—it implies trying something casually without full commitment.
                </div>
                <div style="margin-top:9px; display:flex; gap:8px; flex-wrap:wrap;">
                  <span style="font-size:11.5px; padding:3px 9px; border-radius:6px; background:rgba(0,0,0,0.32); color:#FDE68A;">dabble in + noun</span>
                  <span style="font-size:11.5px; padding:3px 9px; border-radius:6px; background:rgba(0,0,0,0.32); color:#FDE68A;">dabble with an idea</span>
                </div>
              </div>
            </div>

            <!-- Anchor subtitle strip below -->
            <div style="margin-top:16px; width:560px; padding:11px 18px; border-radius:10px; background:rgba(10,13,20,0.92); border:1px solid rgba(255,255,255,0.12); text-align:center;">
              <div style="font-size:15px; font-weight:600; color:#fff;">Some are serious about electric, and some just <span style="background:rgba(255,122,0,0.28); color:#FDE68A; padding:1px 6px; border-radius:4px;">dabble</span> in it.</div>
            </div>
          </div>
        </div>
      </div>
    `
  },

  // SLIDE 3: COMPACT TRANSCRIPT & NUMBERED VOCAB SIDEBAR
  {
    file: "screenshot_3.png",
    html: `
      <div class="canvas">
        <div class="grid-bg"></div>
        <div class="top-bar">
          <div class="brand">${brandSvg(32)} TheBoringEnglish</div>
          <div class="pill"><span class="dot"></span> Smart Transcript & Vocabulary Sidebar</div>
        </div>
        <div style="display:flex; gap:40px; align-items:center; height:600px; position:relative; z-index:2;">
          <!-- Left sidebar pair -->
          <div style="display:flex; gap:20px; flex:0 0 690px;">
            <!-- Transcript sidebar -->
            <div class="glass" style="width:335px; height:520px; overflow:hidden; display:flex; flex-direction:column;">
              <div style="padding:12px 14px; background:linear-gradient(90deg, #1E130B 0%, #2A1608 100%); border-bottom:1px solid rgba(255,122,0,0.22); display:flex; align-items:center; justify-content:space-between;">
                <div style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:800;">${brandSvg(20)} TheBoringEnglish</div>
                <span style="font-size:11px; color:#FDBA74; font-weight:700;">Web ↗</span>
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between; padding:0 12px; border-bottom:1px solid rgba(255,255,255,0.08); height:42px;">
                <div style="display:flex; gap:16px; height:100%; align-items:center;">
                  <span style="font-size:12.5px; font-weight:700; color:#FDBA74; border-bottom:2px solid #FF7A00; height:100%; display:flex; align-items:center;">Subtitles</span>
                  <span style="font-size:12.5px; font-weight:600; color:#94A3B8;">Vocabulary (12)</span>
                </div>
                <span style="font-size:11px; font-weight:700; padding:4px 9px; border-radius:6px; background:#EA580C; color:#fff;">Import</span>
              </div>
              <div style="padding:10px; display:flex; flex-direction:column; gap:6px; font-size:12.5px;">
                <div style="padding:8px 10px; border-radius:8px; background:rgba(255,122,0,0.14); border-left:3px solid #FF7A00;">
                  <div style="display:flex; gap:8px;">
                    <span style="color:#FDBA74; font-family:ui-monospace,monospace; font-size:11px;">12:40</span>
                    <div>
                      <div style="color:#FFFFFF; font-weight:600; line-height:1.32;">Small individual choices determine our future landscape.</div>
                      <div style="color:#FDE68A; font-size:11.5px; margin-top:2px;">每一个小小的个人选择都将决定未来格局。</div>
                    </div>
                  </div>
                </div>
                <div style="padding:7px 10px; border-radius:8px; color:#CBD5E1;">
                  <div style="display:flex; gap:8px;">
                    <span style="color:#64748B; font-family:ui-monospace,monospace; font-size:11px;">12:46</span>
                    <div>
                      <div style="line-height:1.32;">What research problem do you work on?</div>
                      <div style="color:#94A3B8; font-size:11.5px; margin-top:2px;">你正在研究什么样的核心问题？</div>
                    </div>
                  </div>
                </div>
                <div style="padding:7px 10px; border-radius:8px; color:#CBD5E1;">
                  <div style="display:flex; gap:8px;">
                    <span style="color:#64748B; font-family:ui-monospace,monospace; font-size:11px;">12:52</span>
                    <div>
                      <div style="line-height:1.32;">Do you call it a capability or a risk?</div>
                      <div style="color:#94A3B8; font-size:11.5px; margin-top:2px;">你把某件事称为能力还是风险？</div>
                    </div>
                  </div>
                </div>
                <div style="padding:7px 10px; border-radius:8px; color:#CBD5E1;">
                  <div style="display:flex; gap:8px;">
                    <span style="color:#64748B; font-family:ui-monospace,monospace; font-size:11px;">12:59</span>
                    <div>
                      <div style="line-height:1.32;">Some are serious about transitioning to electric.</div>
                      <div style="color:#94A3B8; font-size:11.5px; margin-top:2px;">有些人认真地想要全面转向电动化。</div>
                    </div>
                  </div>
                </div>
                <div style="padding:7px 10px; border-radius:8px; color:#CBD5E1;">
                  <div style="display:flex; gap:8px;">
                    <span style="color:#64748B; font-family:ui-monospace,monospace; font-size:11px;">13:06</span>
                    <div>
                      <div style="line-height:1.32;">And some are still pursuing fuel cells.</div>
                      <div style="color:#94A3B8; font-size:11.5px; margin-top:2px;">还有一些人仍在追求燃料电池。</div>
                    </div>
                  </div>
                </div>
                <div style="padding:7px 10px; border-radius:8px; color:#CBD5E1;">
                  <div style="display:flex; gap:8px;">
                    <span style="color:#64748B; font-family:ui-monospace,monospace; font-size:11px;">13:12</span>
                    <div>
                      <div style="line-height:1.32;">It is surprisingly high leverage work.</div>
                      <div style="color:#94A3B8; font-size:11.5px; margin-top:2px;">这是杠杆率高得惊人的工作。</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Vocab sidebar -->
            <div class="glass" style="width:335px; height:520px; overflow:hidden; display:flex; flex-direction:column; margin-top:34px; border-color:rgba(255,154,46,0.28);">
              <div style="padding:12px 14px; background:linear-gradient(90deg, #1E130B 0%, #2A1608 100%); border-bottom:1px solid rgba(255,122,0,0.22); display:flex; align-items:center; justify-content:space-between;">
                <div style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:800;">${brandSvg(20)} TheBoringEnglish</div>
                <span style="font-size:11px; color:#FDBA74; font-weight:700;">Web ↗</span>
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between; padding:0 12px; border-bottom:1px solid rgba(255,255,255,0.08); height:42px;">
                <div style="display:flex; gap:16px; height:100%; align-items:center;">
                  <span style="font-size:12.5px; font-weight:600; color:#94A3B8;">Subtitles</span>
                  <span style="font-size:12.5px; font-weight:700; color:#FDBA74; border-bottom:2px solid #FF7A00; height:100%; display:flex; align-items:center;">Vocabulary (12)</span>
                </div>
              </div>
              <!-- Single-row compact toolbar -->
              <div style="padding:10px 12px; display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid rgba(255,255,255,0.06);">
                <span style="font-size:11.5px; font-weight:700; padding:5px 10px; border-radius:7px; background:rgba(255,122,0,0.16); border:1px solid rgba(255,122,0,0.35); color:#FED7AA;">☁ Sync Words</span>
                <div style="display:flex; gap:6px;">
                  <span style="font-size:11.5px; font-weight:600; padding:5px 10px; border-radius:7px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); color:#E2E8F0;">↓ Export ▾</span>
                  <span style="font-size:11.5px; padding:5px 8px; border-radius:7px; background:rgba(255,255,255,0.05); color:#94A3B8;">🗑</span>
                </div>
              </div>
              <!-- Numbered collapsed cards + 1 expanded -->
              <div style="padding:10px 12px; display:flex; flex-direction:column; gap:8px;">
                <div style="padding:10px 12px; border-radius:10px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); display:flex; justify-content:space-between; align-items:center;">
                  <div style="display:flex; align-items:center; gap:9px;">
                    <span style="font-size:11px; font-weight:800; color:#FDBA74; font-family:ui-monospace,monospace;">01</span>
                    <span style="font-size:13.5px; font-weight:700; color:#fff;">landscape</span>
                  </div>
                  <span style="font-size:11px; color:#94A3B8;">12:40 ▸</span>
                </div>
                <div style="padding:10px 12px; border-radius:10px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); display:flex; justify-content:space-between; align-items:center;">
                  <div style="display:flex; align-items:center; gap:9px;">
                    <span style="font-size:11px; font-weight:800; color:#FDBA74; font-family:ui-monospace,monospace;">02</span>
                    <span style="font-size:13.5px; font-weight:700; color:#fff;">capability</span>
                  </div>
                  <span style="font-size:11px; color:#94A3B8;">12:52 ▸</span>
                </div>
                <div style="padding:12px; border-radius:10px; background:rgba(255,122,0,0.09); border:1px solid rgba(255,154,46,0.34);">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="display:flex; align-items:center; gap:9px;">
                      <span style="font-size:11px; font-weight:800; color:#FDBA74; font-family:ui-monospace,monospace;">03</span>
                      <span style="font-size:14px; font-weight:800; color:#FDE68A;">leverage</span>
                      <span style="font-size:11px; color:#CBD5E1; font-family:ui-monospace,monospace;">/ˈlev.ər.ɪdʒ/</span>
                    </div>
                    <span style="font-size:11px; color:#FDBA74;">▾</span>
                  </div>
                  <div style="font-size:12px; color:#F1F5F9; margin-top:7px; line-height:1.4;">n. 杠杆作用；影响力；手段</div>
                  <div style="font-size:11.5px; color:#CBD5E1; margin-top:7px; padding-left:9px; border-left:2px solid #FF7A00;">“It is surprisingly high leverage work.”</div>
                </div>
                <div style="padding:10px 12px; border-radius:10px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); display:flex; justify-content:space-between; align-items:center;">
                  <div style="display:flex; align-items:center; gap:9px;">
                    <span style="font-size:11px; font-weight:800; color:#FDBA74; font-family:ui-monospace,monospace;">04</span>
                    <span style="font-size:13.5px; font-weight:700; color:#fff;">pursuing</span>
                  </div>
                  <span style="font-size:11px; color:#94A3B8;">13:06 ▸</span>
                </div>
                <div style="margin-top:8px; padding:9px 12px; border-radius:9px; background:rgba(15,23,42,0.9); border:1px solid rgba(255,255,255,0.12); display:flex; justify-content:space-around; font-size:11.5px; font-weight:700; color:#FDE68A;">
                  <span>JSON</span><span>CSV</span><span>TXT</span><span>Markdown</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Right copy -->
          <div style="flex:1;">
            <h1 class="headline" style="font-size:46px;">Zero-Clutter<br/><em>Transcript &</em><br/>Vocab Cards.</h1>
            <p class="subhead" style="font-size:17.5px;">No noisy search box. No messy cards. Collapsed, numbered vocabulary entries keep even 100+ words easy to browse.</p>
            <div style="display:flex; flex-direction:column; gap:13px; margin-top:28px;">
              <div class="chip">🕒 Click any timestamp to jump instantly</div>
              <div class="chip">🔢 Numbered, collapsed-by-default word cards</div>
              <div class="chip">📤 One-click export for Anki & Notion</div>
            </div>
          </div>
        </div>
      </div>
    `
  },

  // SLIDE 4: 20 LANGUAGES + FREE AUTO-FALLBACK
  {
    file: "screenshot_4.png",
    html: `
      <div class="canvas">
        <div class="grid-bg"></div>
        <div class="top-bar">
          <div class="brand">${brandSvg(32)} TheBoringEnglish</div>
          <div class="pill"><span class="dot"></span> 20 Languages · Auto-Fallback Engines</div>
        </div>
        <div style="display:flex; gap:50px; align-items:center; height:600px; position:relative; z-index:2;">
          <!-- Left: Language grid & headline -->
          <div style="flex:1;">
            <h1 class="headline" style="font-size:48px;"><em>20 Languages.</em><br/>Free & Zero-Setup.</h1>
            <p class="subhead" style="font-size:18px;">Built-in Google & Volcengine free translation engines with automatic failover. UI adapts automatically to your target language.</p>
            <div style="display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:10px; margin-top:30px;">
              ${[
                "简体中文", "繁體中文", "English", "日本語",
                "한국어", "Français", "Deutsch", "Español",
                "Português", "Italiano", "Русский", "Tiếng Việt",
                "ไทย", "Indonesia", "Türkçe", "العربية",
                "हिन्दी", "Nederlands", "Polski", "Українська",
              ].map((l, i) => `
                <div style="padding:10px 8px; border-radius:10px; text-align:center; font-size:13px; font-weight:600;
                  background:${i < 4 ? "rgba(255,122,0,0.16)" : "rgba(255,255,255,0.05)"};
                  border:1px solid ${i < 4 ? "rgba(255,154,46,0.42)" : "rgba(255,255,255,0.10)"};
                  color:${i < 4 ? "#FED7AA" : "#E2E8F0"};">${l}</div>
              `).join("")}
            </div>
          </div>

          <!-- Right: Popup mockup -->
          <div class="glass" style="flex:0 0 380px; padding:22px; background:#0F141F; border-color:rgba(255,154,46,0.3);">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px;">
              ${brandSvg(30)}
              <div>
                <div style="font-size:16px; font-weight:800; color:#FF7A00;">TheBoringEnglish</div>
                <div style="font-size:11px; color:#94A3B8;">Bilingual Reading Assistant for YouTube</div>
              </div>
            </div>
            <div style="display:flex; gap:6px; padding:4px; border-radius:10px; background:rgba(255,255,255,0.05); margin-bottom:16px; font-size:12px; font-weight:700;">
              <div style="flex:1; text-align:center; padding:7px; border-radius:7px; background:rgba(255,122,0,0.2); color:#FDBA74;">🌐 Translation</div>
              <div style="flex:1; text-align:center; padding:7px; color:#94A3B8;">🔗 Sync</div>
              <div style="flex:1; text-align:center; padding:7px; color:#94A3B8;">📖 About</div>
            </div>
            <div style="padding:14px; border-radius:12px; background:rgba(255,122,0,0.09); border:1px solid rgba(255,122,0,0.32); display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;">
              <div>
                <div style="font-size:13.5px; font-weight:700; color:#fff;">⚡ Enable Plugin</div>
                <div style="font-size:11px; color:#CBD5E1; margin-top:2px;">Turn off to restore native captions</div>
              </div>
              <div style="width:44px; height:24px; border-radius:999px; background:#FF7A00; position:relative;">
                <div style="width:18px; height:18px; border-radius:50%; background:#fff; position:absolute; top:3px; right:3px;"></div>
              </div>
            </div>
            <div style="font-size:11.5px; color:#94A3B8; font-weight:600; margin-bottom:6px;">Target Language</div>
            <div style="padding:10px 12px; border-radius:10px; background:#161C28; border:1px solid rgba(255,255,255,0.12); font-size:13px; color:#fff; margin-bottom:14px; display:flex; justify-content:space-between;">
              <span>Simplified Chinese (简体中文)</span><span style="color:#94A3B8;">▾</span>
            </div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
              <span style="font-size:11.5px; color:#94A3B8; font-weight:600;">Translate Service</span>
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="font-size:10.5px; color:#34D399; font-weight:700; background:rgba(16,185,129,0.14); padding:2px 8px; border-radius:999px;">● Ready</span>
                <span style="font-size:10.5px; color:#FDBA74; font-weight:700; border:1px solid rgba(255,154,46,0.45); padding:2px 8px; border-radius:999px;">Test</span>
              </div>
            </div>
            <div style="padding:10px 12px; border-radius:10px; background:#161C28; border:1px solid rgba(255,255,255,0.12); font-size:13px; color:#fff; margin-bottom:16px; display:flex; justify-content:space-between;">
              <span>Google Translate (Recommended)</span><span style="color:#94A3B8;">▾</span>
            </div>
            <div style="text-align:center; padding:11px; border-radius:10px; background:linear-gradient(90deg, #FF7A00, #EA580C); color:#fff; font-size:13.5px; font-weight:800;">Save and Refresh</div>
            <div style="margin-top:12px; font-size:11px; color:#94A3B8; text-align:center;">Auto-fallback: Google → Volcengine · Optional BYOK Gemini / OpenAI</div>
          </div>
        </div>
      </div>
    `
  },

  // SLIDE 5: LEARNING LOOP & PRIVACY
  {
    file: "screenshot_5.png",
    html: `
      <div class="canvas">
        <div class="grid-bg"></div>
        <div class="top-bar">
          <div class="brand">${brandSvg(34)} TheBoringEnglish</div>
          <div class="pill"><span class="dot"></span> Complete Learning Loop · Manifest V3</div>
        </div>

        <div style="text-align:center; position:relative; z-index:2; margin-top: 26px;">
          <h1 class="headline" style="font-size:54px;">From Watching YouTube<br/>to <em>Deep Mastery.</em></h1>
          <p class="subhead" style="margin:14px auto 0; max-width:700px;">Turn passive video time into a structured, lasting vocabulary habit—with optional sync to theboringenglish.com.</p>
        </div>

        <div style="position:relative; z-index:2; display:grid; grid-template-columns:repeat(3, 1fr); gap:24px; margin-top:52px;">
          <div class="glass" style="padding:32px 28px; position:relative;">
            <div style="font-size:13px; font-weight:800; color:#FF7A00; letter-spacing:0.08em;">STEP 01</div>
            <div style="font-size:40px; margin:14px 0 12px;">🎬</div>
            <div style="font-size:22px; font-weight:800; color:#fff; margin-bottom:10px;">Watch & Comprehend</div>
            <div style="font-size:15px; color:#CBD5E1; line-height:1.55;">Enjoy compact dual subtitles on TED talks, podcasts, and tutorials in any of 20 languages.</div>
          </div>
          <div class="glass" style="padding:32px 28px; border-color:rgba(255,154,46,0.42); background:linear-gradient(180deg, rgba(255,122,0,0.10) 0%, rgba(15,20,30,0.92) 100%);">
            <div style="font-size:13px; font-weight:800; color:#FDBA74; letter-spacing:0.08em;">STEP 02</div>
            <div style="font-size:40px; margin:14px 0 12px;">📖</div>
            <div style="font-size:22px; font-weight:800; color:#fff; margin-bottom:10px;">Lookup & Collect</div>
            <div style="font-size:15px; color:#CBD5E1; line-height:1.55;">Hover any word for phonetics, examples, and AI Context Explain. Export to Anki or Notion in one click.</div>
          </div>
          <div class="glass" style="padding:32px 28px;">
            <div style="font-size:13px; font-weight:800; color:#FF7A00; letter-spacing:0.08em;">STEP 03</div>
            <div style="font-size:40px; margin:14px 0 12px;">🚀</div>
            <div style="font-size:22px; font-weight:800; color:#fff; margin-bottom:10px;">Sync & Intensive Read</div>
            <div style="font-size:15px; color:#CBD5E1; line-height:1.55;">Optionally import transcripts into theboringenglish.com (or self-hosted TBE-web) for deep review.</div>
          </div>
        </div>

        <div style="position:relative; z-index:2; display:flex; justify-content:center; gap:14px; margin-top:46px;">
          <div class="chip active">🔒 Zero Tracking & Zero Ads</div>
          <div class="chip">🧩 Shadow DOM Isolated</div>
          <div class="chip">💚 Open Source (GPL-3.0)</div>
          <div class="chip">🌐 theboringenglish.com</div>
        </div>
      </div>
    `
  },
];

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const executablePath = findChromiumExecutable();
  console.log("Using Chromium:", executablePath || "default playwright");
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    for (const s of slides) {
      const html = `<!doctype html><html><head><meta charset="utf-8"/><style>${baseCss}</style></head><body>${s.html}</body></html>`;
      await page.setContent(html, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(150);
      const outPath = path.join(OUT_DIR, s.file);
      await page.screenshot({ path: outPath, fullPage: false, type: "png" });
      const stat = fs.statSync(outPath);
      console.log(`Generated ${s.file} (${(stat.size / 1024).toFixed(1)} KB)`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
