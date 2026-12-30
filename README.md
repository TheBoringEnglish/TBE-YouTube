# TheBoringEnglish (v1.2) — YouTube Dual Subtitles Pro

[English] | [中文](./README_zh.md)

**TheBoringEnglish** turns every YouTube video into an effortless language lesson with compact real-time bilingual subtitles, instant hover dictionary, optional AI context explanations, and a clean study sidebar — now supporting **20 languages**.

## ✨ Features

### 🎬 Compact, Cinema-Grade Dual Subtitles
Seamlessly embed bilingual subtitles right on YouTube with smart clause-level segmentation and 3 size presets (`Standard` / `Large` / `Cinema`).
- **Auto-bottom & vertical drag**: Subtitles automatically slide to the bottom when the YouTube control bar hides and lift back up when it appears. Drag vertically anywhere; double-click to reset.
- **One-click disable**: Toggle off anytime from the popup or player menu to immediately restore native YouTube captions without reloading.

![Hero — Dual Subtitles](./screenshots_webstore/screenshot_1.png)

### 📖 Instant Hover Dictionary + AI Context Explain
Hover over any word in the subtitles to instantly view UK/US phonetics, part-of-speech definitions, bilingual example sentences, and the exact video sentence highlighted in context. Powered by Bing Dictionary with Wiktionary (`dictionaryapi.dev`) fallback.
- **✨ AI Context Explain**: Connect your own Gemini or OpenAI API key for contextual nuance explanations and common collocations.
- **Smart playback sync**: The video pauses automatically while you inspect a word and resumes smoothly when you leave.

![Hover Dictionary & AI Context Explain](./screenshots_webstore/screenshot_2.png)

### 📋 Compact Transcript & Numbered Vocab Sidebar
- **Clean bilingual transcript**: Scrollable transcript with clickable timestamps and zero clutter.
- **Collapsed numbered vocab cards**: Looked-up words automatically save as collapsible numbered cards (`01`, `02`, `03`…) so long lists stay effortless to scan.
- **One-click export**: Export your vocabulary in **JSON**, **CSV**, **TXT**, or **Markdown** — ready for Anki and Notion.

![Transcript & Vocabulary Sidebar](./screenshots_webstore/screenshot_3.png)

### 🌐 Zero-Setup Free Engines & 20 Languages
Built-in **Google Translate** and **Volcengine Translate** free engines with automatic failover and a one-click **Test** button in the popup. Optional BYOK support for **Gemini** and **OpenAI**.

![20 Languages & Free Engines](./screenshots_webstore/screenshot_4.png)

### 🌍 20 Target Languages & Automatic UI Localization
Supports **Simplified Chinese, Traditional Chinese, English, Japanese, Korean, French, German, Spanish, Portuguese, Italian, Russian, Vietnamese, Thai, Indonesian, Turkish, Arabic, Hindi, Dutch, Polish, and Ukrainian** (plus **21 Chrome Web Store locales**).
- The UI language automatically follows your chosen **Target Language** — no manual setup required.

![Web Sync & Learning Loop](./screenshots_webstore/screenshot_5.png)

### 🔄 TheBoringEnglish Web Platform Integration
**TheBoringEnglish** is an AI-driven, immersive English learning platform designed to make language practice natural and engaging through AI-powered intensive reading, smart vocabulary retention, and spoken practice.
- **Complete Learning Loop**: Combine this extension with the Web platform to create a powerful learning loop: "Watch YouTube videos -> Accumulate vocabulary -> Export transcript -> Deep review on the Web platform".
- **Vocabulary Sync**: Words you look up on YouTube are automatically synchronized to your personal word book on the Web platform in real time.
- **One-Click Intensive Reading**: Easily export current video subtitles and their contexts directly to the Web platform to generate immersive intensive reading articles for deep learning, sentence shadowing, and listening reinforcement.
- **Get Started**: Visit [TheBoringEnglish Official Website](https://www.theboringenglish.com) (or host your own community edition [TBE-web](https://github.com/TheBoringEnglish/TBE-web)) to start your journey.

### 🔒 Secure CSP Bypass
Based on the Manifest V3 standard, the extension utilizes native Main World content script injection (`world: "MAIN"`) to load the subtitle request interceptors at the earliest possible stage (`document_start`). This securely and 100% bypasses YouTube's strict CSP (Content Security Policy) restrictions, ensuring stable dual subtitle rendering in both local and production environments.

## 🗂️ Project Structure

| Directory | Description |
|---|---|
| `src/subtitle/` | Core subtitle renderer, sidebar UI, and YouTube caption provider |
| `src/apis/` | Translation & Microsoft Dictionary API integrations |
| `src/injectors/` | Low-level request interception and Shadow DOM mapping scripts |
| `src/libs/` | Lightweight utilities (logging, caching, storage) |
| `src/config/` | Internationalization (i18n) and configuration |

## 📦 Download & Installation

### 📥 Option 1: Install from Chrome Web Store (Recommended)

You can install the extension directly from the Chrome Web Store:
👉 **[Chrome Web Store - TheBoringEnglish](https://chromewebstore.google.com/detail/theboringenglish/mdofepbdjfkkpogeemdlgnhadgbigdjh)**

---

### 📥 Option 2: Direct Installation (Offline package)

If you cannot access the Chrome Web Store, you can manually install the offline package:
1. Go to the GitHub [Releases](https://github.com/TheBoringEnglish/TBE-YouTube/releases) page and download the latest `.zip` package (e.g., `TBE-YouTube-v1.0.0.zip`).
2. Unzip the downloaded archive to any folder on your local computer.
3. Open Google Chrome and navigate to `chrome://extensions/` in the address bar.
4. Toggle the **"Developer mode"** switch in the top-right corner.
5. Click the **"Load unpacked"** button in the top-left corner, and select the folder you unzipped.

---

### 💻 Option 2: Build from Source (For developers)

#### Prerequisites
- Node.js 18+
- npm or yarn

#### Steps
1. Clone this repository:
   ```bash
   git clone https://github.com/TheBoringEnglish/TBE-YouTube.git
   cd TBE-YouTube
   ```
2. Install dependencies:
   ```bash
   bun install # or npm install
   ```
3. Run development mode (with HMR):
   ```bash
   bun start
   ```
4. Run automated test suites:
   ```bash
   bun run test:all   # Runs both Vitest unit tests and Playwright E2E browser tests
   bun run test:e2e   # Runs real-browser Chromium E2E tests (Popup + YouTube Subtitles)
   ```
5. Build for production:
   ```bash
   bun run build
   ```
6. Open the Chrome Extensions page (`chrome://extensions/`), enable **"Developer mode"**, click **"Load unpacked"**, and select the `dist/` directory generated in the root of the project.

---

## 🔄 Setting Up Web Platform Integration (Token Binding)

To link the TheBoringEnglish extension with your **TheBoringEnglish** Web platform account:

1. **Get your API Token**: Log in to your TheBoringEnglish platform, go to **"Settings"** -> **"General"**, and copy the API Token from the bottom of the page (**“API Token (绑定密钥)”**).
2. **Bind in the Extension**:
   - Click the TheBoringEnglish extension icon in your browser to open the popup settings panel.
   - Switch to the **"Sync"** (or **"联动"**) tab.
   - Enter your **TheBoringEnglish Server URL** (e.g., `http://localhost:6400` or your deployed public domain).
   - Paste the copied token into the **"API Token (绑定密钥)"** input field.
   - Click **"Connect & Save"**. Once verified, the connection status will show as successful, and your vocabulary sync and article exports will be automated.


## 📜 License & Credits

This project is based on [fishjar/kiss-translator](https://github.com/fishjar/kiss-translator) and is licensed under the [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html) License.

---

Built with ❤️ by **TheBoringEnglish Team**
