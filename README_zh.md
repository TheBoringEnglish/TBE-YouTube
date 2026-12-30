# TheBoringEnglish (v1.2) — YouTube 双语字幕专业版

[English](./README.md) | [中文]

**TheBoringEnglish** 把每一个 YouTube 视频变成你的沉浸式语言精读课：紧凑双语字幕、悬停查词与 AI 语境精讲、编号生词本与一键导出同步，现已支持 **20 种语言**。

## ✨ 特性

### 🎬 影院级紧凑双语字幕
在 YouTube 播放器上无缝嵌入紧凑双语字幕，智能按意群断句，支持 **标准 / 大号 / 影院** 三档字号。
- **自动避让与自由拖动**：进度条隐藏时自动下沉到底部，出现时自动抬高；支持上下自由拖动，双击复位。
- **一键关闭**：弹窗或播放器菜单一键关闭，立即恢复 YouTube 官方原生字幕，无需刷新页面。

![双语字幕效果](./screenshots_webstore/screenshot_1.png)

### 📖 悬停查词 + AI 语境精讲
鼠标悬停任意单词，即刻弹出英美音标、多词性释义、双语例句，并高亮当前视频原句；查词自动暂停，移开继续播放。
- **✨ AI 语境精讲**：填入自己的 Gemini 或 OpenAI API Key，即可深度拆解当前语境含义与常用搭配。

![悬停查词与 AI 语境精讲](./screenshots_webstore/screenshot_2.png)

### 📋 极简双语字幕列表与编号生词本
- **实时双语字幕列表**：无冗余搜索框，点击时间戳即刻跳转。
- **折叠编号生词本**：自动收集查过的生词，默认折叠并自带序号（`01`、`02`、`03`…），长列表清爽好翻。
- **一键导出**：支持 **JSON**、**CSV**、**TXT**、**Markdown**，直接导入 Anki 或 Notion。

![字幕列表与生词本侧边栏](./screenshots_webstore/screenshot_3.png)

### 🌐 零配置免费双引擎与 20 种语言
内置 **Google 翻译** 与 **火山翻译** 免费引擎，异常时自动容灾切换；弹窗内置「测试」按钮一键检测连通性，同时支持自配 **Gemini / OpenAI**。

![20 种语言与免费双引擎](./screenshots_webstore/screenshot_4.png)

### 🌍 支持 20 种语言与界面自动本地化
原生支持简体中文、繁体中文、英语、日语、韩语、法语、德语、西班牙语、葡萄牙语、意大利语、俄语、越南语、泰语、印度尼西亚语、土耳其语、阿拉伯语、印地语、荷兰语、波兰语、乌克兰语（共 **21 个 Chrome 商店语言包**）。
- 界面语言会随所选「目标语言」自动切换，无需手动配置。

![主站联动与学习闭环](./screenshots_webstore/screenshot_5.png)

### 🔄 TheBoringEnglish 主站学习平台联动
**TheBoringEnglish** 是一个 AI 驱动的沉浸式英语学习平台。在这里，您可以通过 AI 驱动的精读训练、智能背单词以及口语练习等功能，让英语学习不再枯燥：
- **完整学习闭环**：结合 YouTube 插件，形成“看视频积累生词 -> 导出精读 -> 主站深度复习 -> 彻底掌握”的黄金学习链路。
- **生词实时同步**：在 YouTube 视频中悬停或划词查询的生词，会自动、实时同步至 TheBoringEnglish 网页端主站的个人生词本中。
- **一键导出精读**：在 YouTube 视频侧边栏，支持一键将当前视频的完整字幕及上下文情境导出到主站，智能生成一篇“精读训练文章”，支持在主站进行 AI 朗读、逐句跟读与听力专项强化。
- **快速开启**：您可以直接访问 [TheBoringEnglish 官方网站](https://www.theboringenglish.com)（或部署您自己的社区版 [TBE-web](https://github.com/TheBoringEnglish/TBE-web)）开启学习。

### 🔒 安全绕过 CSP 限制
基于 Manifest V3 标准，利用浏览器原生的主页面世界（`world: "MAIN"`）内容脚本注入技术，在最早时机挂载字幕网络请求与 Shadow DOM 拦截器。这能彻底且 100% 安全地绕过 YouTube 页面严格的 CSP（Content Security Policy）拦截，确保本地和线上环境均能稳定解析到双语字幕。

## 🗂️ 项目结构

| 目录 | 描述 |
|---|---|
| `src/subtitle/` | 核心字幕渲染器、侧边栏 UI 和 YouTube 字幕提供程序 |
| `src/apis/` | 翻译和微软词典 API 集成 |
| `src/injectors/` | 低层请求拦截和 Shadow DOM 映射脚本 |
| `src/libs/` | 轻量级工具库 (日志、缓存、存储) |
| `src/config/` | 国际化 (i18n) 和全局配置 |

## 📦 下载与安装

### 📥 方式一：从 Chrome 应用商店官方安装（推荐）

您可以直接在 Chrome 应用商店一键安装：
👉 **[Chrome 应用商店 - TheBoringEnglish](https://chromewebstore.google.com/detail/theboringenglish/mdofepbdjfkkpogeemdlgnhadgbigdjh)**

---

### 📥 方式二：下载发布包直接离线安装

如果您无法访问 Chrome 应用商店，也可以手动安装离线包：
1. 前往 GitHub 的 [Releases](https://github.com/TheBoringEnglish/TBE-YouTube/releases) 页面下载最新版本的 `.zip` 安装包（例如 `TBE-YouTube-v1.0.0.zip`）。
2. 将下载的压缩包解压到本地任意目录（解压后请勿删除或移动该目录）。
3. 打开 Chrome 浏览器，访问 `chrome://extensions/` 进入扩展程序管理页面。
4. 开启页面右上角的**“开发者模式”**开关。
5. 点击左上角的**“加载已解压的扩展程序”**按钮，选择刚才解压出来的文件夹即可完成安装。

---

### 💻 方式二：从源码编译开发安装（适合开发者）

#### 前提条件
- Node.js 18+
- npm 或 yarn

#### 步骤说明
1. 克隆本项目代码：
   ```bash
   git clone https://github.com/TheBoringEnglish/TBE-YouTube.git
   cd TBE-YouTube
   ```
2. 安装项目依赖：
   ```bash
   bun install # 或 npm install
   ```
3. 开发模式运行（支持热更新）：
   ```bash
   bun start
   ```
4. 运行全自动化测试矩阵：
   ```bash
   bun run test:all   # 同时运行 Vitest 单元测试与 Playwright E2E 真实浏览器前端测试
   bun run test:e2e   # 单独运行 Chromium E2E 真机前端测试（包含 Popup 面板与 YouTube 播放器字幕挂载）
   ```
5. 编译打包生产版本：
   ```bash
   bun run build
   ```
6. 打开 Chrome 扩展程序页面（`chrome://extensions/`），开启右上角**“开发者模式”**，点击左上角**“加载已解压的扩展程序”**，选择项目根目录中生成的 `dist/` 文件夹。

---

## 🔄 配置主站联动 (关联码绑定)

为了将 TheBoringEnglish 插件与您的 **TheBoringEnglish** 主站账号进行关联，请按以下步骤操作：

1. **获取 API Token**：登录您的 TheBoringEnglish 主站系统，点击进入 **“个人设置”** -> **“常规”**，在页面最下方的 **“API Token (绑定密钥)”** 一栏，点击复制您的专属 Token。
2. **在插件中绑定**：
   - 在浏览器中点击 TheBoringEnglish 插件图标打开设置面板。
   - 切换到 **“联动”** 标签页。
   - 输入您的 **TheBoringEnglish 服务器地址**（如：`http://localhost:6400` 或您的公网部署地址）。
   - 在 **“API Token (绑定密钥)”** 输入框中，粘贴刚才复制的 Token 密钥。
   - 点击 **“连接并保存”**。连接成功后，状态将显示为已成功登录，之后在 YouTube 的所有查词和精读导出都将自动同步。


## 📜 开源协议与致谢

本项目基于 [fishjar/kiss-translator](https://github.com/fishjar/kiss-translator) 开发，并采用 [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html) 协议开源。

---

由 **TheBoringEnglish 团队** 用 ❤️ 构建
