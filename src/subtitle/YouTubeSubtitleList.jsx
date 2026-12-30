import { logger } from "../libs/log";
import { syncWordToWeb } from "../apis/theboringenglish";
import { apiMicrosoftDict, apiTranslate } from "../apis/index";
import { newI18n } from "../config/i18n";
import { speakWord } from "../libs/speech";
import { getSettingWithDefault } from "../libs/storage";
import { createBrandMarkSVG } from "../libs/svg";

const ICON_SVG = {
  cloudUpload: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 13v8"/><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="m8 17 4-4 4 4"/></svg>`,
  download: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  chevronDown: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
  speaker: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  bookOpen: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
  close: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
};


/**
 * YouTube 字幕列表管理器
 * 负责在 YouTube 视频播放时显示同步滚动的字幕列表和生词本
 */
export class YouTubeSubtitleList {
  constructor(videoElement, provider) {
    this.videoEl = videoElement;
    this.provider = provider;
    this.subtitleData = [];
    this.subtitleDataTime = [];
    this.bilingualSubtitles = [];
    this.vocabulary = [];
    this._expandedWords = new Set();

    this.container = null;
    this.subtitleListEl = null;
    this.subtitleListUl = null;
    this.vocabularyListEl = null;
    this.loopAutoScroll = null;
    this.lastScrolledIndex = -1;
    this._resizeObserver = null;
    this._themeObserver = null;
    this._isDragging = false;
    this._dragStartY = 0;
    this._dragStartHeight = 0;

    this._theme = this._detectTheme();

    this.activeTab = "subtitles";
    this._vocabTabBtn = null;
    this._onExportDocClick = null;

    this.hoverTimeout = null;
    this.tooltipEl = null;
    this.isHoveringTooltip = false;
    this.activeWordEl = null;
    this._wasPlayingBeforeHover = false;

    this._onDocClick = null;
    this._onVideoEnded = () => this.turnOffAutoSub();
    this._onVideoSeeked = () => this._scrollToCurrentTime(true, "instant");
    this._onWordHover = this.handleWordHover.bind(this);
    this._onWordHoverOut = this.handleWordHoverOut.bind(this);

    this.handleWordAdded = this.handleWordAdded.bind(this);
    document.addEventListener("theboringenglish-add-word", this.handleWordAdded);

    this._onFullscreenChange = () => this._hideWordTooltip();
    document.addEventListener("fullscreenchange", this._onFullscreenChange);

    this._handleJumpMessage = this._handleJumpMessage.bind(this);
    window.addEventListener("message", this._handleJumpMessage);
  }

  _handleJumpMessage(event) {
    // 严格验证消息来源，防止跨源消息注入
    if (event.origin !== window.location.origin) return;
    if (
      event.data &&
      event.data.type === "THEBORINGENGLISH_TRANSLATOR_JUMP_TO_TIME" &&
      typeof event.data.time === "number" &&
      Number.isFinite(event.data.time) &&
      event.data.time >= 0
    ) {
      if (this.videoEl) {
        this.videoEl.currentTime = event.data.time / 1000;
        if (this.videoEl.paused) {
          this.videoEl.play().catch(() => {});
        }
      }
    }
  }

  handleWordAdded(event) {
    if (event.detail && event.detail.word) {
      this.addWord(
        event.detail.word,
        event.detail.phonetic || "",
        event.detail.definition || "",
        event.detail.examples || [],
        event.detail.timestamp || null
      );
    }
  }

  addWord(word, phonetic = "", definition = "", examples = [], timestamp = null) {
    if (word) {
      const existingIndex = this.vocabulary.findIndex(item => item.word === word);
      if (existingIndex !== -1) {
        const currentItem = this.vocabulary[existingIndex];
        if (phonetic && !currentItem.phonetic) currentItem.phonetic = phonetic;
        if (definition && !currentItem.definition) currentItem.definition = definition;
        if (examples.length > 0 && (!currentItem.examples || currentItem.examples.length === 0)) {
          currentItem.examples = examples;
        }
        if (timestamp && !currentItem.timestamp) currentItem.timestamp = timestamp;
      } else {
        this.vocabulary.push({ word, phonetic, definition, examples, timestamp });
      }
      this._renderVocabulary();

      // 新增：静默同步生词至 TheBoringEnglish 主站
      (async () => {
        try {
          const syncResult = await new Promise((resolve) => {
            chrome.storage.local.get(["theboringenglish_sync_config"], resolve);
          });
          const config = syncResult.theboringenglish_sync_config;
          if (config && config.isConnected && config.token) {
            const formattedExamples = examples.map(ex => ({
              text: ex.eng || ex.text || "",
              translation: ex.chs || ex.trans || ex.translation || ""
            }));

            await syncWordToWeb(config.serverUrl, config.token, {
              word,
              phonetic: (phonetic || "").replace(/US\s*/g, '').replace(/[\[\]]/g, ''),
              translation: definition,
              definition_native: definition,
              examples: formattedExamples
            });
            logger.info(`Synced word: ${word} to TheBoringEnglish Web`);
          }
        } catch (err) {
          logger.debug(`Failed to sync word ${word} to TheBoringEnglish Web:`, err?.message || err);
        }
      })();
    }
  }

  _detectTheme() {
    return document.documentElement.hasAttribute('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  // ==================== 样式常量 ====================
  get _styles() {
    return {
      primary: 'var(--theboringenglish-primary)',
      primarySubtle: 'var(--theboringenglish-primary-subtle)',
      bg: 'var(--theboringenglish-bg)',
      bgCard: 'var(--theboringenglish-bg-card)',
      bgHover: 'var(--theboringenglish-bg-hover)',
      bgActive: 'var(--theboringenglish-bg-active)',
      textEn: 'var(--theboringenglish-text-en)',
      textEnActive: 'var(--theboringenglish-text-en-active)',
      textZh: 'var(--theboringenglish-text-zh)',
      textZhActive: 'var(--theboringenglish-text-zh-active)',
      textTime: 'var(--theboringenglish-text-time)',
      textTimeActive: 'var(--theboringenglish-text-time-active)',
      textSecondary: 'var(--theboringenglish-text-secondary)',
      textMuted: 'var(--theboringenglish-text-muted)',
      divider: 'var(--theboringenglish-divider)',
      tabBorder: 'var(--theboringenglish-tab-border)',
      btnBg: 'var(--theboringenglish-btn-bg)',
      dragHandle: 'var(--theboringenglish-drag-handle)',
      dragHandleHover: 'var(--theboringenglish-primary)',
      primaryBorder: 'var(--theboringenglish-primary)',
      accent: 'var(--theboringenglish-accent)',
      accentSubtle: 'var(--theboringenglish-accent-subtle)',
      warmGold: 'var(--theboringenglish-warm-gold)',
    };
  }

  // ==================== 获取视频播放器高度 ====================
  _getVideoPlayerHeight() {
    try {
      const player = document.getElementById('movie_player') ||
        this.videoEl?.closest('#movie_player') ||
        this.videoEl?.closest('.html5-video-player');
      if (player) return player.offsetHeight;
      if (this.videoEl) return this.videoEl.offsetHeight;
      return 500;
    } catch {
      return 500;
    }
  }

  _syncContainerHeight() {
    if (!this.container) return;
    const playerH = this._getVideoPlayerHeight();
    this.container.style.height = `${playerH}px`;
  }

  // ==================== 拖拽改变高度 ====================
  _createDragHandle() {
    const s = this._styles;
    const handle = document.createElement("div");
    handle.className = "theboringenglish-drag-handle";
    Object.assign(handle.style, {
      position: "absolute",
      bottom: "0",
      left: "0",
      right: "0",
      height: "8px",
      cursor: "ns-resize",
      background: `linear-gradient(to bottom, transparent, ${s.dragHandle})`,
      borderRadius: "0 0 12px 12px",
      transition: "background 0.2s",
      zIndex: "10",
    });

    // 中间指示条
    const indicator = document.createElement("div");
    Object.assign(indicator.style, {
      width: "40px",
      height: "3px",
      background: s.dragHandle,
      borderRadius: "2px",
      margin: "3px auto 0",
      transition: "background 0.2s, width 0.2s",
    });
    handle.appendChild(indicator);

    handle.addEventListener("mouseenter", () => {
      indicator.style.background = s.dragHandleHover;
      indicator.style.width = "60px";
      handle.style.background = `linear-gradient(to bottom, transparent, ${s.dragHandleHover})`;
    });
    handle.addEventListener("mouseleave", () => {
      if (!this._isDragging) {
        indicator.style.background = s.dragHandle;
        indicator.style.width = "40px";
        handle.style.background = `linear-gradient(to bottom, transparent, ${s.dragHandle})`;
      }
    });

    handle.addEventListener("mousedown", (e) => {
      e.preventDefault();
      this._isDragging = true;
      this._dragStartY = e.clientY;
      this._dragStartHeight = this.container.offsetHeight;
      document.body.style.cursor = "ns-resize";
      document.body.style.userSelect = "none";

      const onMouseMove = (e) => {
        if (!this._isDragging) return;
        const delta = e.clientY - this._dragStartY;
        const newHeight = Math.max(200, Math.min(window.innerHeight - 100, this._dragStartHeight + delta));
        this.container.style.height = `${newHeight}px`;
      };

      const onMouseUp = () => {
        this._isDragging = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        indicator.style.background = s.dragHandle;
        indicator.style.width = "40px";
        handle.style.background = `linear-gradient(to bottom, transparent, ${s.dragHandle})`;
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
      };

      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    });

    return handle;
  }

  _resolveUiLang() {
    const to = this.provider?.setting?.toLang || "";
    if (to === "zh-CN") return "zh";
    if (to === "zh-TW") return "zh_TW";
    if (to) return to.split("-")[0] || "en";
    return this.provider?.setting?.uiLang || "en";
  }

  _t(key) {
    return newI18n(this._resolveUiLang())(key);
  }

  // ==================== 生词本渲染 ====================
  _updateVocabTabBadge() {
    if (!this._vocabTabBtn) return;
    const count = this.vocabulary.length;
    const label = this._t("vocabulary_tab");
    this._vocabTabBtn.textContent = count > 0 ? `${label} (${count})` : label;
  }

  _renderVocabulary() {
    this._updateVocabTabBadge();
    if (!this.vocabularyListEl) return;
    const s = this._styles;
    this.vocabularyListEl.replaceChildren();

    // 单行紧凑工具栏：左侧 Sync Words，右侧 Export ▾ 下拉 + Clear
    const exportBar = document.createElement("div");
    Object.assign(exportBar.style, {
      padding: "8px 14px",
      borderBottom: `1px solid ${s.divider}`,
      display: this.vocabulary.length > 0 ? "flex" : "none",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "8px",
      flexShrink: "0",
      flexWrap: "nowrap",
      fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif",
      position: "relative",
    });

    if (this.vocabulary.length > 0) {
      const syncBtn = document.createElement("button");
      syncBtn.innerHTML = `${ICON_SVG.cloudUpload}<span>${this._t("sync_words")}</span>`;
      syncBtn.title = "Sync all vocabulary to TheBoringEnglish Web";
      Object.assign(syncBtn.style, {
        padding: "5px 11px",
        height: "28px",
        background: "linear-gradient(135deg, rgba(255, 122, 0, 0.16) 0%, rgba(234, 88, 12, 0.1) 100%)",
        color: s.warmGold || "#f59e0b",
        border: "1px solid rgba(245, 158, 11, 0.34)",
        borderRadius: "7px",
        cursor: "pointer",
        fontSize: "12px",
        fontWeight: "600",
        transition: "all 0.16s ease",
        fontFamily: "inherit",
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        whiteSpace: "nowrap",
      });
      syncBtn.addEventListener("mouseenter", () => {
        syncBtn.style.background = "linear-gradient(135deg, #ff7a00 0%, #ea580c 100%)";
        syncBtn.style.color = "#ffffff";
        syncBtn.style.borderColor = "transparent";
      });
      syncBtn.addEventListener("mouseleave", () => {
        syncBtn.style.background = "linear-gradient(135deg, rgba(255, 122, 0, 0.16) 0%, rgba(234, 88, 12, 0.1) 100%)";
        syncBtn.style.color = s.warmGold || "#f59e0b";
        syncBtn.style.borderColor = "rgba(245, 158, 11, 0.34)";
      });
      syncBtn.addEventListener("click", () => this.syncAllVocabularyToWeb(syncBtn));
      exportBar.appendChild(syncBtn);

      const rightActions = document.createElement("div");
      Object.assign(rightActions.style, {
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        position: "relative",
      });

      const exportDropBtn = document.createElement("button");
      exportDropBtn.innerHTML = `${ICON_SVG.download}<span>${this._t("export_btn")}</span>${ICON_SVG.chevronDown}`;
      Object.assign(exportDropBtn.style, {
        padding: "5px 10px",
        height: "28px",
        background: s.btnBg,
        color: s.textSecondary,
        border: `1px solid ${s.tabBorder}`,
        borderRadius: "7px",
        cursor: "pointer",
        fontSize: "12px",
        fontWeight: "600",
        transition: "all 0.15s ease",
        fontFamily: "inherit",
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        whiteSpace: "nowrap",
      });
      exportDropBtn.addEventListener("mouseenter", () => {
        exportDropBtn.style.background = s.bgHover;
        exportDropBtn.style.color = s.primary;
      });
      exportDropBtn.addEventListener("mouseleave", () => {
        exportDropBtn.style.background = s.btnBg;
        exportDropBtn.style.color = s.textSecondary;
      });

      const exportMenu = document.createElement("div");
      Object.assign(exportMenu.style, {
        position: "absolute",
        top: "33px",
        right: "34px",
        background: s.bgCard,
        border: `1px solid ${s.tabBorder}`,
        borderRadius: "9px",
        boxShadow: "0 10px 28px rgba(0,0,0,0.28)",
        display: "none",
        flexDirection: "column",
        padding: "4px",
        minWidth: "136px",
        zIndex: "2147483647",
      });

      const formats = [
        { label: "Markdown (.md)", fn: () => this.exportVocabularyAsMd() },
        { label: "CSV (.csv)", fn: () => this.exportVocabularyAsCsv() },
        { label: "JSON (.json)", fn: () => this.exportVocabularyAsJson() },
        { label: "Plain Text (.txt)", fn: () => this.exportVocabularyAsTxt() },
      ];
      formats.forEach(({ label, fn }) => {
        const opt = document.createElement("button");
        opt.textContent = label;
        Object.assign(opt.style, {
          background: "transparent",
          border: "none",
          borderRadius: "6px",
          color: s.textSecondary,
          padding: "6px 10px",
          fontSize: "12px",
          fontWeight: "500",
          textAlign: "left",
          cursor: "pointer",
          fontFamily: "inherit",
          transition: "all 0.14s ease",
          whiteSpace: "nowrap",
        });
        opt.addEventListener("mouseenter", () => {
          opt.style.background = s.bgHover;
          opt.style.color = s.primary;
        });
        opt.addEventListener("mouseleave", () => {
          opt.style.background = "transparent";
          opt.style.color = s.textSecondary;
        });
        opt.addEventListener("click", (e) => {
          e.stopPropagation();
          exportMenu.style.display = "none";
          fn();
        });
        exportMenu.appendChild(opt);
      });

      exportDropBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        exportMenu.style.display = exportMenu.style.display === "flex" ? "none" : "flex";
      });
      if (this._onExportDocClick) {
        document.removeEventListener("click", this._onExportDocClick);
      }
      this._onExportDocClick = () => {
        exportMenu.style.display = "none";
      };
      document.addEventListener("click", this._onExportDocClick);

      const clearBtn = document.createElement("button");
      clearBtn.innerHTML = ICON_SVG.trash;
      clearBtn.title = "Clear all vocabulary";
      Object.assign(clearBtn.style, {
        width: "28px",
        height: "28px",
        background: "transparent",
        color: s.textMuted,
        border: `1px solid ${s.tabBorder}`,
        borderRadius: "7px",
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "all 0.15s ease",
      });
      clearBtn.addEventListener("mouseenter", () => {
        clearBtn.style.color = "#ef4444";
        clearBtn.style.borderColor = "rgba(239, 68, 68, 0.35)";
        clearBtn.style.background = "rgba(239, 68, 68, 0.08)";
      });
      clearBtn.addEventListener("mouseleave", () => {
        clearBtn.style.color = s.textMuted;
        clearBtn.style.borderColor = s.tabBorder;
        clearBtn.style.background = "transparent";
      });
      clearBtn.addEventListener("click", () => {
        if (confirm(this._t("clear_vocab_confirm"))) {
          this.vocabulary = [];
          this._expandedWords.clear();
          this._renderVocabulary();
        }
      });

      rightActions.appendChild(exportDropBtn);
      rightActions.appendChild(exportMenu);
      rightActions.appendChild(clearBtn);
      exportBar.appendChild(rightActions);
    }

    // 词汇列表
    const vocabScroll = document.createElement("div");
    Object.assign(vocabScroll.style, {
      overflowY: "auto",
      overflowX: "hidden",
      flex: "1",
      padding: "10px 12px",
      minHeight: "0",
    });

    const vocabList = document.createElement("div");
    Object.assign(vocabList.style, {
      display: "flex",
      flexDirection: "column",
      gap: "6px",
    });

    if (this.vocabulary.length === 0) {
      const empty = document.createElement("div");
      Object.assign(empty.style, {
        padding: "40px 20px",
        textAlign: "center",
        color: s.textMuted,
        fontSize: "13px",
        lineHeight: "1.8",
      });
      const emojiDiv = document.createElement("div");
      Object.assign(emojiDiv.style, { fontSize: "32px", marginBottom: "14px" });
      emojiDiv.textContent = "🌿";
      const titleDiv = document.createElement("div");
      Object.assign(titleDiv.style, {
        fontWeight: "600",
        fontSize: "14px",
        color: s.textSecondary,
        marginBottom: "8px",
      });
      titleDiv.textContent = this._t("word_garden_title");
      const msgDiv = document.createElement("div");
      Object.assign(msgDiv.style, { fontSize: "12px", lineHeight: "1.7" });
      msgDiv.textContent = this._t("word_garden_desc");
      empty.appendChild(emojiDiv);
      empty.appendChild(titleDiv);
      empty.appendChild(msgDiv);
      vocabList.appendChild(empty);
    }

    this.vocabulary.forEach((item, index) => {
      const wordKey = (item.word || "").toLowerCase();
      const isExpanded = this._expandedWords.has(wordKey);
      const seqLabel = String(index + 1).padStart(2, "0");

      const card = document.createElement("div");
      Object.assign(card.style, {
        padding: isExpanded ? "10px 12px 12px" : "8px 12px",
        background: s.bgCard,
        border: `1px solid ${isExpanded ? "rgba(245, 158, 11, 0.32)" : s.divider}`,
        borderRadius: "10px",
        transition: "border-color 0.16s ease, background 0.16s ease",
        fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif",
      });
      card.addEventListener("mouseenter", () => {
        if (!isExpanded) card.style.borderColor = "rgba(245, 158, 11, 0.35)";
      });
      card.addEventListener("mouseleave", () => {
        if (!isExpanded) card.style.borderColor = s.divider;
      });

      // 单词标题行（点击整行展开/折叠详情）
      const wordLine = document.createElement("div");
      Object.assign(wordLine.style, {
        display: "flex",
        alignItems: "center",
        gap: "7px",
        cursor: "pointer",
        userSelect: "none",
        minWidth: "0",
      });

      // 序号徽章 01 / 02 / 03
      const seqEl = document.createElement("span");
      seqEl.textContent = seqLabel;
      Object.assign(seqEl.style, {
        fontSize: "10.5px",
        fontWeight: "700",
        fontFamily: "'SF Mono', 'Menlo', ui-monospace, monospace",
        fontVariantNumeric: "tabular-nums",
        color: isExpanded ? s.primary : s.textMuted,
        background: isExpanded ? "rgba(245, 158, 11, 0.14)" : s.btnBg,
        borderRadius: "5px",
        minWidth: "22px",
        textAlign: "center",
        padding: "2px 4px",
        flexShrink: "0",
      });
      wordLine.appendChild(seqEl);

      const wordEl = document.createElement("span");
      wordEl.textContent = item.word;
      Object.assign(wordEl.style, {
        fontWeight: "700",
        fontSize: "14.5px",
        letterSpacing: "-0.2px",
        color: s.textEn,
        flexShrink: "0",
      });
      wordLine.appendChild(wordEl);

      const speakBtn = document.createElement("button");
      speakBtn.innerHTML = ICON_SVG.speaker;
      speakBtn.title = "Pronounce word";
      Object.assign(speakBtn.style, {
        background: "rgba(245, 158, 11, 0.12)",
        border: "1px solid rgba(245, 158, 11, 0.22)",
        cursor: "pointer",
        width: "22px",
        height: "22px",
        color: s.primary || "#f59e0b",
        borderRadius: "6px",
        transition: "all 0.15s ease",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "0",
        flexShrink: "0",
      });
      speakBtn.addEventListener("mouseenter", () => {
        speakBtn.style.background = "rgba(245, 158, 11, 0.24)";
      });
      speakBtn.addEventListener("mouseleave", () => {
        speakBtn.style.background = "rgba(245, 158, 11, 0.12)";
      });
      speakBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        speakWord(item.word);
      });
      wordLine.appendChild(speakBtn);

      // 折叠态单行简短释义预览
      if (!isExpanded && item.definition) {
        const previewEl = document.createElement("span");
        previewEl.textContent = item.definition;
        Object.assign(previewEl.style, {
          color: s.textMuted,
          fontSize: "12px",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          flex: "1",
          minWidth: "0",
        });
        wordLine.appendChild(previewEl);
      } else {
        const spacer = document.createElement("span");
        spacer.style.flex = "1";
        wordLine.appendChild(spacer);
      }

      // 折叠/展开箭头
      const chevronEl = document.createElement("span");
      chevronEl.innerHTML = ICON_SVG.chevronDown;
      Object.assign(chevronEl.style, {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        color: s.textMuted,
        transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
        transition: "transform 0.18s ease, color 0.15s ease",
        flexShrink: "0",
      });
      wordLine.appendChild(chevronEl);

      // 删除按钮
      const deleteBtn = document.createElement("button");
      deleteBtn.innerHTML = ICON_SVG.close;
      deleteBtn.title = "Remove from vocabulary";
      Object.assign(deleteBtn.style, {
        background: "none",
        border: "none",
        color: s.textMuted,
        cursor: "pointer",
        width: "22px",
        height: "22px",
        borderRadius: "6px",
        padding: "0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "all 0.15s ease",
        flexShrink: "0",
      });
      deleteBtn.addEventListener("mouseenter", () => {
        deleteBtn.style.color = "#ef4444";
        deleteBtn.style.background = "rgba(239, 68, 68, 0.1)";
      });
      deleteBtn.addEventListener("mouseleave", () => {
        deleteBtn.style.color = s.textMuted;
        deleteBtn.style.background = "none";
      });
      deleteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.removeWord(item.word);
      });
      wordLine.appendChild(deleteBtn);

      wordLine.addEventListener("click", () => {
        if (this._expandedWords.has(wordKey)) {
          this._expandedWords.delete(wordKey);
        } else {
          this._expandedWords.add(wordKey);
        }
        this._renderVocabulary();
      });

      card.appendChild(wordLine);

      // 详情内容（默认折叠，展开后显示音标、跳转时间戳、完整释义与双语例句）
      if (isExpanded) {
        const metaLine = document.createElement("div");
        Object.assign(metaLine.style, {
          display: "flex",
          alignItems: "center",
          gap: "7px",
          marginTop: "8px",
          marginBottom: "7px",
          flexWrap: "wrap",
        });

        if (item.phonetic) {
          const phoneticEl = document.createElement("span");
          const clean = item.phonetic.replace(/^(US|UK|美|英)\s*/i, "").replace(/[\[\]/]/g, "").trim();
          if (clean) {
            phoneticEl.textContent = `/${clean}/`;
            phoneticEl.title = "Click to pronounce";
            Object.assign(phoneticEl.style, {
              color: s.textSecondary,
              background: s.btnBg,
              padding: "1px 7px",
              borderRadius: "999px",
              fontStyle: "normal",
              fontFamily: "'SF Mono', 'Menlo', ui-monospace, monospace",
              fontSize: "11.5px",
              cursor: "pointer",
              transition: "color 0.15s",
            });
            phoneticEl.addEventListener("mouseenter", () => { phoneticEl.style.color = s.primary; });
            phoneticEl.addEventListener("mouseleave", () => { phoneticEl.style.color = s.textSecondary; });
            phoneticEl.addEventListener("click", () => speakWord(item.word));
            metaLine.appendChild(phoneticEl);
          }
        }

        if (item.timestamp) {
          const tsBtn = document.createElement("button");
          tsBtn.textContent = `▶ ${this.millisToMinutesAndSeconds(item.timestamp)}`;
          tsBtn.title = "Jump to timestamp";
          Object.assign(tsBtn.style, {
            color: s.primary,
            background: "rgba(245, 158, 11, 0.12)",
            border: "1px solid rgba(245, 158, 11, 0.22)",
            padding: "2px 7px",
            fontSize: "11px",
            fontWeight: "600",
            cursor: "pointer",
            borderRadius: "999px",
            fontFamily: "'SF Mono', 'Menlo', ui-monospace, monospace",
            transition: "all 0.15s ease",
          });
          tsBtn.addEventListener("mouseenter", () => {
            tsBtn.style.background = "rgba(245, 158, 11, 0.24)";
          });
          tsBtn.addEventListener("mouseleave", () => {
            tsBtn.style.background = "rgba(245, 158, 11, 0.12)";
          });
          tsBtn.addEventListener("click", () => {
            if (this.videoEl) {
              this.videoEl.currentTime = item.timestamp / 1000;
              if (this.videoEl.paused) this.videoEl.play();
            }
          });
          metaLine.appendChild(tsBtn);
        }

        if (metaLine.childNodes.length > 0) {
          card.appendChild(metaLine);
        }

        if (item.definition) {
          const defEl = document.createElement("div");
          defEl.textContent = item.definition;
          Object.assign(defEl.style, {
            color: s.textZh,
            fontSize: "13px",
            lineHeight: "1.55",
            marginTop: metaLine.childNodes.length > 0 ? "0" : "8px",
            marginBottom: "8px",
          });
          card.appendChild(defEl);
        }

        if (item.examples && item.examples.length > 0) {
          const exWrap = document.createElement("div");
          Object.assign(exWrap.style, {
            fontSize: "12.5px",
            lineHeight: "1.5",
            padding: "6px 10px",
            borderLeft: `2px solid ${s.primaryBorder}`,
            background: s.bgHover,
            borderRadius: "0 7px 7px 0",
          });
          item.examples.slice(0, 2).forEach((ex, idx) => {
            const exDiv = document.createElement("div");
            Object.assign(exDiv.style, { marginBottom: idx === 0 && item.examples.length > 1 ? "6px" : "0" });
            const eng = document.createElement("div");
            eng.textContent = ex.eng || ex.text || "";
            Object.assign(eng.style, { color: s.textEn, fontSize: "12.5px", fontWeight: "500" });
            const chs = document.createElement("div");
            chs.textContent = ex.chs || ex.trans || ex.translation || "";
            Object.assign(chs.style, { color: s.textMuted, fontSize: "11.5px", marginTop: "2px", fontStyle: "normal" });
            exDiv.appendChild(eng);
            if (chs.textContent) exDiv.appendChild(chs);
            exWrap.appendChild(exDiv);
          });
          card.appendChild(exWrap);
        }
      }

      vocabList.appendChild(card);
    });

    vocabScroll.appendChild(vocabList);
    this.vocabularyListEl.appendChild(exportBar);
    this.vocabularyListEl.appendChild(vocabScroll);
  }

  // ==================== 一键导入字幕为精读文章 ====================
  async handleImportSubtitle() {
    if (this.provider) {
      await this.provider.handleImportSubtitle();
    }
  }

  // ==================== 一键批量同步生词至 TheBoringEnglish Web ====================
  async syncAllVocabularyToWeb(btn) {
    if (!this.vocabulary || this.vocabulary.length === 0) return;

    try {
      btn.disabled = true;
      btn.textContent = "Syncing...";

      const syncResult = await new Promise((resolve) => {
        chrome.storage.local.get(["theboringenglish_sync_config"], resolve);
      });
      const config = syncResult.theboringenglish_sync_config;
      if (!config || !config.isConnected || !config.token) {
        alert(this._t("connect_account_first"));
        btn.disabled = false;
        btn.innerHTML = `${ICON_SVG.cloudUpload}<span>${this._t("sync_words")}</span>`;
        return;
      }

      let successCount = 0;
      const total = this.vocabulary.length;

      for (let i = 0; i < total; i++) {
        const item = this.vocabulary[i];
        btn.textContent = `Syncing (${i + 1}/${total})...`;
        const formattedExamples = (item.examples || []).map((ex) => ({
          text: ex.eng || ex.text || "",
          translation: ex.chs || ex.trans || ex.translation || "",
        }));

        try {
          await syncWordToWeb(config.serverUrl, config.token, {
            word: item.word,
            phonetic: (item.phonetic || "").replace(/US\s*/g, "").replace(/[\[\]]/g, ""),
            translation: item.definition || "",
            definition_native: item.definition || "",
            examples: formattedExamples,
          });
          successCount++;
        } catch (e) {
          logger.warn(`Failed to sync ${item.word}:`, e);
        }
      }

      btn.textContent = `✅ Synced ${successCount}/${total}`;
      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = `${ICON_SVG.cloudUpload}<span>${this._t("sync_words")}</span>`;
      }, 3000);
    } catch (err) {
      logger.error("Sync all vocabulary error:", err);
      btn.textContent = "❌ Sync failed";
      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = `${ICON_SVG.cloudUpload}<span>${this._t("sync_words")}</span>`;
      }, 2500);
    }
  }

  // ==================== 导出功能（保留原有逻辑，标题改英文） ====================
  exportVocabularyAsJson() {
    if (this.vocabulary.length === 0) return;
    const videoId = this._getYouTubeVideoId();
    const processed = this.vocabulary.map(item => {
      const n = { ...item };
      if (item.phonetic) {
        const clean = item.phonetic.replace(/US\s*/g, '').replace(/[\[\]]/g, '');
        n.phonetic = clean ? `[${clean}]` : "";
      }
      return n;
    });
    const data = {
      videoInfo: {
        title: this._getYouTubeVideoTitle(),
        url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : '',
        exportTime: new Date().toISOString()
      },
      vocabulary: processed
    };
    this._downloadFile(
      JSON.stringify(data, null, 2),
      'application/json',
      `theboringenglish-vocab-${new Date().toISOString().slice(0, 10)}.json`
    );
  }

  exportVocabularyAsCsv() {
    if (this.vocabulary.length === 0) return;
    const videoId = this._getYouTubeVideoId();
    const esc = (f) => f ? `"${f.toString().replace(/"/g, '""')}"` : '""';
    const header = "Word,Phonetic,Definition,Example1,Translation1,Example2,Translation2,Video Link";
    const rows = this.vocabulary.map(item => {
      const clean = item.phonetic ? item.phonetic.replace(/US\s*/g, '').replace(/[\[\]]/g, '') : "";
      const ph = clean ? `[${clean}]` : "";
      let e1 = "", t1 = "", e2 = "", t2 = "";
      if (item.examples?.[0]) { e1 = item.examples[0].eng || item.examples[0].text || ""; t1 = item.examples[0].chs || item.examples[0].trans || item.examples[0].translation || ""; }
      if (item.examples?.[1]) { e2 = item.examples[1].eng || item.examples[1].text || ""; t2 = item.examples[1].chs || item.examples[1].trans || item.examples[1].translation || ""; }
      let link = "";
      if (item.timestamp && videoId) {
        link = `https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(item.timestamp / 1000)}s`;
      }
      return [item.word, ph, item.definition || "", e1, t1, e2, t2, link].map(esc).join(",");
    });
    const csv = '\uFEFF' + [
      `"${this._getYouTubeVideoTitle()}",,,,,,`,
      `"${videoId ? `https://www.youtube.com/watch?v=${videoId}` : 'Vocabulary Export'}",,,,,,`,
      `,,,,,,`,
      header, ...rows
    ].join("\n");
    this._downloadFile(csv, 'text/csv;charset=utf-8;', `theboringenglish-vocab-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  exportVocabularyAsTxt() {
    if (this.vocabulary.length === 0) return;
    const videoId = this._getYouTubeVideoId();
    const title = this._getYouTubeVideoTitle();
    const link = videoId ? `https://www.youtube.com/watch?v=${videoId}` : '';
    const lines = [
      "Vocabulary Export",
      `Video: ${title}`,
      ...(link ? [`Link: ${link}`] : []),
      `Exported: ${new Date().toLocaleString('en-US')}`,
      ''
    ];
    this.vocabulary.forEach((item, i) => {
      lines.push(`${i + 1}. ${item.word}`);
      const clean = item.phonetic ? item.phonetic.replace(/US\s*/g, '').replace(/[\[\]]/g, '') : "";
      if (clean) lines.push(`   Phonetic: [${clean}]`);
      if (item.definition) lines.push(`   Definition: ${item.definition}`);
      if (item.examples?.length > 0) {
        lines.push("   Examples:");
        item.examples.slice(0, 2).forEach((ex, j) => {
          lines.push(`   ${j + 1}. ${ex.eng || ex.text || ""}`);
          const transText = ex.chs || ex.trans || ex.translation || "";
          if (transText) lines.push(`      ${transText}`);
        });
      }
      if (item.timestamp && videoId) {
        lines.push(`   Video: https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(item.timestamp / 1000)}s`);
      }
      lines.push("");
    });
    this._downloadFile(lines.join("\n"), 'text/plain;charset=utf-8;', `theboringenglish-vocab-${new Date().toISOString().slice(0, 10)}.txt`);
  }

  exportVocabularyAsMd() {
    if (this.vocabulary.length === 0) return;
    const videoId = this._getYouTubeVideoId();
    const title = this._getYouTubeVideoTitle();
    const link = videoId ? `https://www.youtube.com/watch?v=${videoId}` : '';
    const lines = [
      "# Vocabulary Export",
      `**Video:** ${title}`,
      ...(link ? [`**Link:** [${link}](${link})`] : []),
      `**Exported:** ${new Date().toLocaleString('en-US')}`,
      ''
    ];
    this.vocabulary.forEach((item, i) => {
      lines.push(`${i + 1}. **${item.word}**`);
      const clean = item.phonetic ? item.phonetic.replace(/US\s*/g, '').replace(/[\[\]]/g, '') : "";
      if (clean) lines.push(`   *Phonetic:* [${clean}]`);
      if (item.definition) lines.push(`   *Definition:* ${item.definition}`);
      if (item.examples?.length > 0) {
        lines.push("   *Examples:*");
        item.examples.slice(0, 2).forEach((ex, j) => {
          lines.push(`   ${j + 1}. ${ex.eng || ex.text || ""}`);
          const transText = ex.chs || ex.trans || ex.translation || "";
          if (transText) lines.push(`      ${transText}`);
        });
      }
      if (item.timestamp && videoId) {
        const vl = `https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(item.timestamp / 1000)}s`;
        lines.push(`   *Video:* [Jump to timestamp](${vl})`);
      }
      lines.push("");
    });
    this._downloadFile(lines.join("\n"), 'text/markdown;charset=utf-8;', `theboringenglish-vocab-${new Date().toISOString().slice(0, 10)}.md`);
  }

  _downloadFile(content, mimeType, filename) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
  }

  // ==================== 初始化与字幕渲染 ====================
  initialize(subtitleEvents) {
    const rawData = subtitleEvents.filter(
      (k) => k?.segs && Boolean(k?.segs.map((s) => s.utf8 || "").join("").replace(/\s+/g, " ").trim())
    );
    // 原始字幕数据层去重
    this.subtitleData = rawData.filter((sub, idx, arr) => {
      if (idx === 0) return true;
      const prev = arr[idx - 1];
      return !(sub.tStartMs === prev.tStartMs && sub.dDurationMs === prev.dDurationMs);
    });
    this.subtitleDataTime = this.subtitleData.map((k) => k.tStartMs);
    if (this.subtitleData.length > 0) {
      this.createSubtitleList();
      this.setupEventListeners();
    }
  }

  setBilingualSubtitles(bilingualData) {
    // 双语字幕数据层去重
    this.bilingualSubtitles = (bilingualData || []).filter((sub, idx, arr) => {
      if (idx === 0) return true;
      const prev = arr[idx - 1];
      return !(sub.start === prev.start && sub.text === prev.text);
    });

    // 自动添加 AI 提取的重点词汇到词汇表中
    if (this.provider?.setting?.aiVocabEnabled !== false && bilingualData && bilingualData.length > 0) {
      bilingualData.forEach(sub => {
        if (Array.isArray(sub.vocab) && sub.vocab.length > 0) {
          sub.vocab.forEach(item => {
            this.addWord(item.word, item.phonetic, item.definition, item.examples || [], sub.start);
          });
        }
      });
    }

    if (this.subtitleListEl && this.subtitleListUl) {
      this.renderSubtitleItems();
      if (this.loopAutoScroll !== null) {
        this._scrollToCurrentTime(true, "instant");
      }
    } else {
      this.createSubtitleList();
      this.setupEventListeners();
    }
  }

  renderSubtitleItems() {
    if (!this.subtitleListUl) return;
    this.subtitleListUl.innerHTML = "";
    const s = this._styles;

    // 如果双语字幕有数据，则直接渲染双语字幕数据 (AI 断句后或已加载翻译的数据)
    if (this.bilingualSubtitles && this.bilingualSubtitles.length > 0) {
      this.bilingualSubtitles.forEach((sub, i) => {
        const li = document.createElement("li");
        li.id = `theboringenglish-youtube-item-${i}`;
        li.className = "theboringenglish-youtube-item";
        Object.assign(li.style, {
          cursor: "pointer",
          padding: "7px 10px",
          transition: "all 0.1s ease",
          display: "flex",
          alignItems: "flex-start",
          gap: "4px",
          borderLeft: "2px solid transparent",
          borderBottom: `1px solid ${s.divider}`,
        });

        li.dataset.time = sub.start;
        li.dataset.startTime = sub.start;
        li.dataset.endTime = sub.end;

        // 时间标签
        const timeSpan = document.createElement("span");
        timeSpan.className = "theboringenglish-time-badge";
        timeSpan.textContent = this.millisToMinutesAndSeconds(sub.start);
        Object.assign(timeSpan.style, {
          color: s.textTime,
          fontSize: "11px",
          fontFamily: "'SF Mono', 'Fira Code', monospace",
          flexShrink: "0",
          width: "36px",
          lineHeight: "19px",
          marginTop: "0",
        });

        // 文本容器
        const textContainer = document.createElement("div");
        Object.assign(textContainer.style, { flexGrow: "1", minWidth: "0" });

        const textSpan = document.createElement("div");
        textSpan.className = "theboringenglish-youtube-original";
        const useVocab = this.provider?.setting?.aiVocabEnabled !== false ? (sub.vocab || []) : [];
        this._appendWordsWithSpans(textSpan, sub.text || "", useVocab);
        Object.assign(textSpan.style, {
          color: s.textEn,
          fontSize: "13.5px",
          lineHeight: "1.38",
          fontWeight: "500",
          wordBreak: "break-word",
        });

        const translationEl = document.createElement("div");
        translationEl.className = "theboringenglish-youtube-translation";
        const isSameText = !sub.translation || sub.text?.trim().toLowerCase() === sub.translation?.trim().toLowerCase();
        if (sub.translation && !isSameText && !sub.translation.includes("[Translation failed]")) {
          translationEl.textContent = sub.translation;
          translationEl.style.display = "block";
        } else {
          translationEl.style.display = "none";
        }
        Object.assign(translationEl.style, {
          color: s.textZh,
          fontSize: "12px",
          lineHeight: "1.38",
          marginTop: "2px",
          fontWeight: "400",
          wordBreak: "break-word",
        });

        // 悬停效果
        li.addEventListener("mouseenter", () => {
          if (!li.classList.contains("theboringenglish-active")) {
            li.style.backgroundColor = s.bgHover;
          }
        });
        li.addEventListener("mouseleave", () => {
          if (!li.classList.contains("theboringenglish-active")) {
            li.style.backgroundColor = "transparent";
          }
        });

        textContainer.appendChild(textSpan);
        textContainer.appendChild(translationEl);
        li.appendChild(timeSpan);
        li.appendChild(textContainer);
        this.subtitleListUl.appendChild(li);
      });
    } else {
      // 否则，渲染原始字幕数据（此时通常还没有进行 AI 翻译）
      (this.subtitleData || []).forEach((el, i) => {
        const { segs = [], tStartMs, dDurationMs } = el || {};

        const li = document.createElement("li");
        li.id = `theboringenglish-youtube-item-${i}`;
        li.className = "theboringenglish-youtube-item";
        Object.assign(li.style, {
          cursor: "pointer",
          padding: "7px 10px",
          transition: "all 0.1s ease",
          display: "flex",
          alignItems: "flex-start",
          gap: "4px",
          borderLeft: "2px solid transparent",
          borderBottom: `1px solid ${s.divider}`,
        });

        li.dataset.time = tStartMs;
        li.dataset.startTime = tStartMs;
        li.dataset.endTime = tStartMs + (dDurationMs || 0);

        // 时间标签
        const timeSpan = document.createElement("span");
        timeSpan.className = "theboringenglish-time-badge";
        timeSpan.textContent = this.millisToMinutesAndSeconds(tStartMs);
        Object.assign(timeSpan.style, {
          color: s.textTime,
          fontSize: "11px",
          fontFamily: "'SF Mono', 'Fira Code', monospace",
          flexShrink: "0",
          width: "36px",
          lineHeight: "19px",
          marginTop: "0",
        });

        // 文本容器
        const textContainer = document.createElement("div");
        Object.assign(textContainer.style, { flexGrow: "1", minWidth: "0" });

        const textSpan = document.createElement("div");
        textSpan.className = "theboringenglish-youtube-original";
        const originalText = segs.map((k) => k.utf8 || "").join("").replace(/\s+/g, " ").trim();
        this._appendWordsWithSpans(textSpan, originalText, []);
        Object.assign(textSpan.style, {
          color: s.textEn,
          fontSize: "13.5px",
          lineHeight: "1.38",
          fontWeight: "500",
          wordBreak: "break-word",
        });

        const translationEl = document.createElement("div");
        translationEl.className = "theboringenglish-youtube-translation";
        translationEl.style.display = "none";
        Object.assign(translationEl.style, {
          color: s.textZh,
          fontSize: "12px",
          lineHeight: "1.38",
          marginTop: "2px",
          fontWeight: "400",
          wordBreak: "break-word",
        });

        // 悬停效果
        li.addEventListener("mouseenter", () => {
          if (!li.classList.contains("theboringenglish-active")) {
            li.style.backgroundColor = s.bgHover;
          }
        });
        li.addEventListener("mouseleave", () => {
          if (!li.classList.contains("theboringenglish-active")) {
            li.style.backgroundColor = "transparent";
          }
        });

        textContainer.appendChild(textSpan);
        textContainer.appendChild(translationEl);
        li.appendChild(timeSpan);
        li.appendChild(textContainer);
        this.subtitleListUl.appendChild(li);
      });
    }
  }

  updateBilingualSubtitles() {
    this.renderSubtitleItems();
  }

  millisToMinutesAndSeconds(millis) {
    const minutes = Math.floor(millis / 60000);
    const seconds = ((millis % 60000) / 1000).toFixed(0);
    return minutes + ":" + (seconds < 10 ? "0" : "") + seconds;
  }

  getClosest(data, value) {
    if (!data || data.length === 0) return 0;
    let closest = data[0];
    for (let i = 0; i < data.length; i++) {
      if (data[i] <= value) closest = data[i]; else break;
    }
    return closest;
  }

  // ==================== 等待 secondary 元素出现 ====================
  _waitForSecondaryAndInsert() {
    const tryInsert = () => {
      // YouTube is an SPA and might have multiple #secondary elements.
      // We must target the active one.
      const secondary = document.querySelector("ytd-watch-flexy:not([hidden]) #secondary") ||
        document.querySelector("ytd-watch-flexy:not([hidden]) #secondary-inner") ||
        document.querySelector("#secondary") ||
        document.querySelector("#related");
      if (secondary) {
        secondary.prepend(this.container);
        return true;
      }
      return false;
    };

    if (tryInsert()) return;

    // 使用 MutationObserver 等待 secondary 元素出现
    const observer = new MutationObserver(() => {
      if (tryInsert()) {
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // 10 秒后超时放弃
    setTimeout(() => observer.disconnect(), 10000);
  }

  // ==================== 显示/隐藏字幕列表面板 ====================
  show() {
    if (this.container) {
      this.container.style.display = "flex";
    }
  }

  hide() {
    if (this.container) {
      this.container.style.display = "none";
    }
  }

  isVisible() {
    return this.container ? this.container.style.display !== "none" : false;
  }

  createSubtitleList() {
    if (!this.videoEl) return;
    const s = this._styles;

    this.container = document.getElementById("theboringenglish-youtube-subtitle-list-container");
    if (!this.container) {
      this.container = document.createElement("div");
      this.container.id = "theboringenglish-youtube-subtitle-list-container";
      Object.assign(this.container.style, {
        height: `${this._getVideoPlayerHeight()}px`,
        zIndex: "999",
        background: s.bgCard,
        fontSize: "14px",
        padding: "0",
        border: `1px solid ${s.tabBorder}`,
        borderRadius: "12px",
        width: "100%",
        marginBottom: "16px",
        boxShadow: `0 4px 24px rgba(0,0,0,0.15), 0 1px 4px rgba(0,0,0,0.08)`,
        fontFamily: "'Georgia', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', serif",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      });

      // 等待 #secondary 元素出现后再插入（修复 YouTube SPA 导航时机问题）
      this._waitForSecondaryAndInsert();

      // 设置初始主题
      this.container.setAttribute('data-theme', this._theme);

      // 监听视频播放器大小变化
      this._observePlayerResize();
    }

    if (this.container) {
      this.container.replaceChildren();
    }

    // 拖拽手柄
    this.container.appendChild(this._createDragHandle());

    // ===== Warm Promo Banner =====
    const promoBanner = document.createElement("a");
    promoBanner.id = "theboringenglish-promo-banner";
    promoBanner.target = "_blank";
    promoBanner.href = "https://www.theboringenglish.com";

    // 异步更新 href 为实际的用户主站配置 URL
    chrome.storage.local.get(["theboringenglish_sync_config"], (result) => {
      const cfg = result.theboringenglish_sync_config;
      if (cfg && cfg.serverUrl) promoBanner.href = cfg.serverUrl;
    });

    Object.assign(promoBanner.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "9px 14px",
      background: "var(--theboringenglish-bg-card)",
      color: "var(--theboringenglish-text-en)",
      textDecoration: "none",
      fontSize: "12px",
      fontWeight: "600",
      letterSpacing: "-0.1px",
      cursor: "pointer",
      textAlign: "left",
      transition: "background 0.16s ease",
      flexShrink: "0",
      borderBottom: `1px solid ${s.divider}`,
      fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif",
      gap: "8px",
    });

    const bannerLeft = document.createElement("span");
    Object.assign(bannerLeft.style, {
      display: "inline-flex",
      alignItems: "center",
      gap: "7px",
      flexShrink: "0",
    });
    bannerLeft.appendChild(createBrandMarkSVG({ size: 20 }));
    const brandName = document.createElement("span");
    brandName.textContent = "TheBoringEnglish";
    Object.assign(brandName.style, {
      fontWeight: "700",
      fontSize: "12.5px",
      letterSpacing: "-0.2px",
      color: "var(--theboringenglish-text-en)",
    });
    bannerLeft.appendChild(brandName);

    const bannerCenter = document.createElement("span");
    bannerCenter.textContent = this._t("sidebar_tagline");
    Object.assign(bannerCenter.style, {
      flex: "1",
      fontSize: "11px",
      fontWeight: "500",
      color: "var(--theboringenglish-text-muted)",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
    });

    const bannerRight = document.createElement("span");
    bannerRight.textContent = "Web ↗";
    Object.assign(bannerRight.style, {
      fontSize: "11px",
      fontWeight: "600",
      color: "var(--theboringenglish-text-secondary)",
      background: "var(--theboringenglish-btn-bg)",
      border: `1px solid ${s.tabBorder}`,
      padding: "2px 9px",
      borderRadius: "999px",
      flexShrink: "0",
      transition: "all 0.16s ease",
    });

    promoBanner.appendChild(bannerLeft);
    promoBanner.appendChild(bannerCenter);
    promoBanner.appendChild(bannerRight);

    promoBanner.addEventListener("mouseenter", () => {
      bannerRight.style.color = "var(--theboringenglish-primary)";
      bannerRight.style.borderColor = "rgba(245, 158, 11, 0.4)";
    });
    promoBanner.addEventListener("mouseleave", () => {
      bannerRight.style.color = "var(--theboringenglish-text-secondary)";
      bannerRight.style.borderColor = s.tabBorder;
    });

    this.container.appendChild(promoBanner);

    // ===== Tab Header =====
    const tabHeader = document.createElement("div");
    Object.assign(tabHeader.style, {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      borderBottom: `1px solid ${s.tabBorder}`,
      background: "var(--theboringenglish-bg-card)",
      flexShrink: "0",
      paddingRight: "8px",
      paddingLeft: "4px",
      height: "40px"
    });

    const tabButtons = document.createElement("div");
    Object.assign(tabButtons.style, { display: "flex", height: "100%" });

    const subtitleTab = this._createTab(this._t("subtitles_tab"), "subtitles");
    const vocabularyTab = this._createTab(this._t("vocabulary_tab"), "vocabulary");
    this._vocabTabBtn = vocabularyTab;
    this._updateVocabTabBadge();

    tabButtons.appendChild(subtitleTab);
    tabButtons.appendChild(vocabularyTab);

    this._styleTab(subtitleTab, this.activeTab === 'subtitles');
    this._styleTab(vocabularyTab, this.activeTab === 'vocabulary');

    // Tab 切换逻辑
    subtitleTab.addEventListener('click', () => {
      this.activeTab = 'subtitles';
      this._styleTab(subtitleTab, true);
      this._styleTab(vocabularyTab, false);
      this.subtitleListEl.style.display = 'flex';
      this.vocabularyListEl.style.display = 'none';
    });
    vocabularyTab.addEventListener('click', () => {
      this.activeTab = 'vocabulary';
      this._styleTab(subtitleTab, false);
      this._styleTab(vocabularyTab, true);
      this.subtitleListEl.style.display = 'none';
      this.vocabularyListEl.style.display = 'flex';
    });

    // 创建右侧紧凑工具栏
    const toolBar = document.createElement("div");
    Object.assign(toolBar.style, {
      display: "flex",
      alignItems: "center",
      gap: "5px",
      height: "100%"
    });

    // 主题切换按钮（线性 SVG）
    const themeToggle = document.createElement("button");
    themeToggle.id = "theboringenglish-theme-toggle";
    themeToggle.title = "Toggle light / dark theme";
    themeToggle.innerHTML = this._theme === 'dark' ? ICON_SVG.moon : ICON_SVG.sun;
    Object.assign(themeToggle.style, {
      background: "transparent",
      border: `1px solid transparent`,
      color: "var(--theboringenglish-text-secondary)",
      cursor: "pointer",
      width: "28px",
      height: "28px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: "7px",
      transition: "all 0.16s ease",
      padding: "0",
      margin: "0",
    });

    themeToggle.addEventListener('mouseenter', () => {
      themeToggle.style.backgroundColor = s.bgHover;
      themeToggle.style.color = "var(--theboringenglish-primary)";
    });
    themeToggle.addEventListener('mouseleave', () => {
      themeToggle.style.backgroundColor = "transparent";
      themeToggle.style.color = "var(--theboringenglish-text-secondary)";
    });

    themeToggle.addEventListener('click', () => {
      this._theme = this._theme === 'dark' ? 'light' : 'dark';
      this.container.setAttribute('data-theme', this._theme);
      themeToggle.innerHTML = this._theme === 'dark' ? ICON_SVG.moon : ICON_SVG.sun;
    });

    // 一键导入精读按钮（与词汇同步清晰区分）
    const importBtn = document.createElement("button");
    importBtn.id = "theboringenglish-import-btn";
    importBtn.title = "Import video transcript to TheBoringEnglish for deep reading";
    importBtn.innerHTML = `${ICON_SVG.bookOpen}<span>${this._t("import_btn")}</span>`;

    Object.assign(importBtn.style, {
      background: "linear-gradient(135deg, #ff7a00 0%, #ea580c 100%)",
      color: "#ffffff",
      border: "none",
      cursor: "pointer",
      fontSize: "11.5px",
      fontWeight: "600",
      padding: "0 10px",
      borderRadius: "7px",
      transition: "all 0.16s ease",
      fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif",
      flexShrink: "0",
      whiteSpace: "nowrap",
      height: "28px",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "5px",
      boxShadow: "0 2px 6px rgba(234, 88, 12, 0.28)"
    });
    importBtn.addEventListener("mouseenter", () => {
      importBtn.style.filter = "brightness(1.08)";
      importBtn.style.transform = "translateY(-0.5px)";
      importBtn.style.boxShadow = "0 4px 10px rgba(234, 88, 12, 0.38)";
    });
    importBtn.addEventListener("mouseleave", () => {
      importBtn.style.filter = "brightness(1)";
      importBtn.style.transform = "translateY(0)";
    });
    importBtn.addEventListener("click", () => {
      this.handleImportSubtitle();
    });

    // 下载字幕按钮
    const downloadBtn = document.createElement("button");
    downloadBtn.id = "theboringenglish-download-btn";
    downloadBtn.title = "Download Subtitles";
    downloadBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="7 10 12 15 17 10"></polyline>
        <line x1="12" y1="15" x2="12" y2="3"></line>
      </svg>
    `;

    Object.assign(downloadBtn.style, {
      background: "var(--theboringenglish-btn-bg)",
      color: "var(--theboringenglish-text-secondary)",
      border: "1px solid var(--theboringenglish-tab-border)",
      cursor: "pointer",
      width: "26px",
      height: "26px",
      borderRadius: "6px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transition: "all 0.18s ease",
      padding: "0",
      position: "relative",
    });

    downloadBtn.addEventListener("mouseenter", () => {
      downloadBtn.style.backgroundColor = s.bgHover;
      downloadBtn.style.color = "var(--theboringenglish-primary)";
      downloadBtn.style.transform = "translateY(-0.5px)";
    });
    downloadBtn.addEventListener("mouseleave", () => {
      downloadBtn.style.backgroundColor = "var(--theboringenglish-btn-bg)";
      downloadBtn.style.color = "var(--theboringenglish-text-secondary)";
      downloadBtn.style.transform = "translateY(0)";
    });

    // 创建绝对定位下拉菜单容器
    const dropMenu = document.createElement("div");
    dropMenu.id = "theboringenglish-download-menu";
    Object.assign(dropMenu.style, {
      position: "absolute",
      top: "30px",
      right: "0px",
      background: "var(--theboringenglish-bg-card)",
      border: "1px solid var(--theboringenglish-tab-border)",
      borderRadius: "8px",
      boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
      display: "none",
      flexDirection: "column",
      padding: "4px 0",
      zIndex: "2147483647",
      minWidth: "165px",
    });

    const createMenuItem = (text, onClick) => {
      const item = document.createElement("button");
      item.textContent = text;
      Object.assign(item.style, {
        background: "transparent",
        border: "none",
        color: "var(--theboringenglish-text-secondary)",
        padding: "6px 12px",
        fontSize: "11px",
        fontWeight: "500",
        textAlign: "left",
        cursor: "pointer",
        width: "100%",
        display: "block",
        transition: "all 0.15s ease",
        whiteSpace: "nowrap"
      });
      item.addEventListener("mouseenter", () => {
        item.style.backgroundColor = "var(--theboringenglish-bg-hover)";
        item.style.color = "var(--theboringenglish-primary)";
      });
      item.addEventListener("mouseleave", () => {
        item.style.backgroundColor = "transparent";
        item.style.color = "var(--theboringenglish-text-secondary)";
      });
      item.addEventListener("click", (e) => {
        e.stopPropagation();
        onClick();
        dropMenu.style.display = "none";
      });
      return item;
    };

    // 动态国际化语言映射表
    const LANG_MAP = {
      zh: {
        "zh-CN": "中文", "zh-TW": "繁体中文", "en": "英文", "ja": "日文", "ko": "韩文",
        "es": "西班牙文", "fr": "法文", "de": "德文", "ru": "俄文", "pt": "葡萄牙文"
      },
      zh_TW: {
        "zh-CN": "中文", "zh-TW": "繁體中文", "en": "英文", "ja": "日文", "ko": "韓文",
        "es": "西班牙文", "fr": "法文", "de": "德文", "ru": "俄文", "pt": "葡萄牙文"
      },
      en: {
        "zh-CN": "Chinese", "zh-TW": "Traditional Chinese", "en": "English", "ja": "Japanese", "ko": "Korean",
        "es": "Spanish", "fr": "French", "de": "German", "ru": "Russian", "pt": "Portuguese"
      },
      ja: {
        "zh-CN": "中国語", "zh-TW": "繁体中国語", "en": "英語", "ja": "日本語", "ko": "韓国語",
        "es": "スペイン語", "fr": "フランス語", "de": "ドイツ語", "ru": "ロシア語", "pt": "ポルトガル語"
      },
      ko: {
        "zh-CN": "중국어", "zh-TW": "번체 중국어", "en": "영어", "ja": "일본어", "ko": "한국어",
        "es": "스페인어", "fr": "프랑스어", "de": "독일어", "ru": "러시아어", "pt": "포르투갈어"
      }
    };

    const getLangLabel = (ui, target, type, format) => {
      const map = LANG_MAP[ui] || LANG_MAP["en"];
      const targetName = map[target] || target.split('-')[0].toUpperCase();
      const originName = ui === "zh" || ui === "zh_TW" ? "英文" : (ui === "ja" ? "英語" : (ui === "ko" ? "영어" : "English"));
      
      if (type === 'origin') {
        if (ui === "zh") return `保存 ${originName} 原文 (.${format})`;
        if (ui === "zh_TW") return `保存 ${originName} 原文 (.${format})`;
        if (ui === "ja") return `${originName} 原文を保存 (.${format})`;
        if (ui === "ko") return `${originName} 원문 저장 (.${format})`;
        return `Save ${originName} Original (.${format})`;
      } else if (type === 'translation') {
        if (ui === "zh") return `保存 ${targetName} 译文 (.${format})`;
        if (ui === "zh_TW") return `保存 ${targetName} 譯文 (.${format})`;
        if (ui === "ja") return `${targetName} 翻訳を保存 (.${format})`;
        if (ui === "ko") return `${targetName} 번역 저장 (.${format})`;
        return `Save ${targetName} Translation (.${format})`;
      } else {
        if (ui === "zh") return `保存双语对照 (.${format})`;
        if (ui === "zh_TW") return `保存雙語對照 (.${format})`;
        if (ui === "ja") return `バイリンガル字幕を保存 (.${format})`;
        if (ui === "ko") return `이중언어 자막 저장 (.${format})`;
        return `Save Bilingual (.${format})`;
      }
    };

    // 动态在加载配置后，渲染多语言字幕下载项，与插件语言完全同步
    getSettingWithDefault().then((setting) => {
      const uiLang = setting?.uiLang || this.provider?.setting?.uiLang || "en";
      const toLang = setting?.subtitleSetting?.toLang || this.provider?.setting?.toLang || "zh-CN";
      
      // 更新一键同步文本
      importBtn.textContent = IMPORT_SHORT_LABELS[uiLang] || "Sync to TBE";
      
      // 清空并重新构建多语言菜单
      dropMenu.replaceChildren();
      
      const labelOriginSrt = getLangLabel(uiLang, toLang, 'origin', 'srt');
      const labelOriginTxt = getLangLabel(uiLang, toLang, 'origin', 'txt');
      const labelTransSrt = getLangLabel(uiLang, toLang, 'translation', 'srt');
      const labelTransTxt = getLangLabel(uiLang, toLang, 'translation', 'txt');
      const labelBilingual = getLangLabel(uiLang, toLang, 'bilingual', 'srt');
      
      dropMenu.appendChild(createMenuItem(labelOriginSrt, () => this.provider.downloadCustomSubtitle("origin", "srt")));
      dropMenu.appendChild(createMenuItem(labelOriginTxt, () => this.provider.downloadCustomSubtitle("origin", "txt")));
      dropMenu.appendChild(createMenuItem(labelTransSrt, () => this.provider.downloadCustomSubtitle("translation", "srt")));
      dropMenu.appendChild(createMenuItem(labelTransTxt, () => this.provider.downloadCustomSubtitle("translation", "txt")));
      dropMenu.appendChild(createMenuItem(labelBilingual, () => this.provider.downloadCustomSubtitle("bilingual", "srt")));
    }).catch(() => {});

    // 为了让绝对定位菜单在 tabHeader 内部有正确的锚点，我们需要让 downloadBtnContainer 包裹 downloadBtn
    const downloadContainer = document.createElement("div");
    Object.assign(downloadContainer.style, {
      position: "relative",
      display: "inline-block",
    });
    downloadContainer.appendChild(downloadBtn);
    downloadContainer.appendChild(dropMenu);

    // 点击下载按钮切换显示状态
    downloadBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const show = dropMenu.style.display === "flex";
      dropMenu.style.display = show ? "none" : "flex";
    });

    // 点击其他地方收起菜单（保存引用以便 destroy 时清理）
    if (this._onDocClick) {
      document.removeEventListener("click", this._onDocClick);
    }
    this._onDocClick = () => {
      dropMenu.style.display = "none";
    };
    document.addEventListener("click", this._onDocClick);

    // 组合进 toolBar 容器
    toolBar.appendChild(importBtn);
    toolBar.appendChild(downloadContainer);
    toolBar.appendChild(themeToggle);

    tabHeader.appendChild(tabButtons);
    tabHeader.appendChild(toolBar);

    // ===== Content Area =====
    const tabContent = document.createElement("div");
    Object.assign(tabContent.style, {
      overflow: "hidden",
      flexGrow: "1",
      display: "flex",
      flexDirection: "column",
      minHeight: "0",
    });

    // 字幕列表面板
    this.subtitleListEl = document.createElement("div");
    this.subtitleListEl.id = "theboringenglish-youtube-subtitle-list";
    Object.assign(this.subtitleListEl.style, {
      display: this.activeTab === 'subtitles' ? 'flex' : 'none',
      flexDirection: "column",
      overflow: "hidden",
      flex: "1",
    });

    const subtitleScroll = document.createElement("div");
    subtitleScroll.className = "theboringenglish-subtitle-scroll";
    Object.assign(subtitleScroll.style, {
      overflowY: "auto",
      overflowX: "hidden",
      flex: "1",
      padding: "2px 6px",
      scrollBehavior: "smooth",
    });

    this.subtitleListUl = document.createElement("ul");
    Object.assign(this.subtitleListUl.style, {
      listStyleType: "none",
      padding: "0",
      margin: "0",
    });
    this.subtitleListUl.addEventListener("click", (e) => {
      const li = e.target.closest(".theboringenglish-youtube-item");
      if (li && li.dataset.time) this.videoEl.currentTime = parseFloat(li.dataset.time) / 1000;
    });

    subtitleScroll.appendChild(this.subtitleListUl);
    this.subtitleListEl.appendChild(subtitleScroll);

    // 词汇表面板
    this.vocabularyListEl = document.createElement("div");
    this.vocabularyListEl.id = "theboringenglish-youtube-vocabulary-list";
    Object.assign(this.vocabularyListEl.style, {
      display: this.activeTab === 'vocabulary' ? 'flex' : 'none',
      flexDirection: "column",
      flex: "1",
      overflow: "hidden",
    });

    tabContent.appendChild(this.subtitleListEl);
    tabContent.appendChild(this.vocabularyListEl);
    this.container.appendChild(tabHeader);
    this.container.appendChild(tabContent);

    // ===== 填充字幕 =====
    this.renderSubtitleItems();

    // 填充初始词汇表
    this._renderVocabulary();

    // 添加自定义滚动条样式
    this._injectScrollbarStyle();
  }

  _createTab(text, id) {
    const btn = document.createElement("button");
    btn.textContent = text;
    btn.dataset.tabId = id;
    return btn;
  }

  _styleTab(tab, isActive) {
    const s = this._styles;
    Object.assign(tab.style, {
      padding: "0 14px",
      height: "100%",
      display: "inline-flex",
      alignItems: "center",
      cursor: "pointer",
      border: "none",
      background: "transparent",
      fontSize: "13px",
      fontWeight: "600",
      color: isActive ? s.primary : s.textSecondary,
      borderBottom: `2px solid ${isActive ? s.primary : 'transparent'}`,
      marginBottom: "-1px",
      transition: "all 0.18s ease",
      fontFamily: "'Inter', -apple-system, sans-serif",
      letterSpacing: "0.2px",
      opacity: isActive ? '1' : '0.72',
      whiteSpace: "nowrap",
    });
  }

  _observePlayerResize() {
    try {
      const player = document.getElementById('movie_player') ||
        this.videoEl?.closest('#movie_player');
      if (player && typeof ResizeObserver !== 'undefined') {
        this._resizeObserver = new ResizeObserver(() => {
          if (!this._isDragging) {
            this._syncContainerHeight();
          }
        });
        this._resizeObserver.observe(player);
      }
    } catch (e) {
      // ResizeObserver not available
    }
  }

  _injectScrollbarStyle() {
    const styleId = "theboringenglish-subtitle-theme-style";
    if (document.getElementById(styleId)) return;
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      #theboringenglish-youtube-subtitle-list-container {
        --theboringenglish-primary: #f59e0b;
        --theboringenglish-primary-subtle: rgba(245, 158, 11, 0.08);
        --theboringenglish-warm-gold: #f59e0b;
        transition: background-color 0.3s ease, border-color 0.3s ease;
      }

      /* ── Dark Theme (warm dark, like aged paper at night) ── */
      #theboringenglish-youtube-subtitle-list-container[data-theme='dark'] {
        --theboringenglish-bg: #1a1510;
        --theboringenglish-bg-card: #1a1510;
        --theboringenglish-bg-hover: rgba(245, 158, 11, 0.06);
        --theboringenglish-bg-active: rgba(245, 158, 11, 0.14);
        --theboringenglish-accent: rgba(245, 158, 11, 0.1);
        --theboringenglish-accent-subtle: rgba(245, 158, 11, 0.04);
        --theboringenglish-text-en: #f5ead6;
        --theboringenglish-text-en-active: #fef3c7;
        --theboringenglish-text-zh: #c4a97d;
        --theboringenglish-text-zh-active: #fde68a;
        --theboringenglish-text-secondary: #d6c4a0;
        --theboringenglish-text-muted: #7d6a4f;
        --theboringenglish-text-time: #8a7459;
        --theboringenglish-text-time-active: #f59e0b;
        --theboringenglish-divider: rgba(180, 140, 80, 0.12);
        --theboringenglish-tab-border: rgba(180, 140, 80, 0.18);
        --theboringenglish-btn-bg: rgba(245, 158, 11, 0.1);
        --theboringenglish-drag-handle: rgba(180, 140, 80, 0.25);
      }

      /* ── Light Theme (warm cream, like a sunlit reading nook) ── */
      #theboringenglish-youtube-subtitle-list-container[data-theme='light'] {
        --theboringenglish-bg: #fefaf3;
        --theboringenglish-bg-card: #fefaf3;
        --theboringenglish-bg-hover: rgba(245, 158, 11, 0.04);
        --theboringenglish-bg-active: rgba(245, 158, 11, 0.09);
        --theboringenglish-accent: rgba(245, 158, 11, 0.08);
        --theboringenglish-accent-subtle: rgba(245, 158, 11, 0.05);
        --theboringenglish-text-en: #1c1007;
        --theboringenglish-text-en-active: #0f0600;
        --theboringenglish-text-zh: #6b4c26;
        --theboringenglish-text-zh-active: #3d2000;
        --theboringenglish-text-secondary: #3d2b12;
        --theboringenglish-text-muted: #a08050;
        --theboringenglish-text-time: #b89050;
        --theboringenglish-text-time-active: #b45309;
        --theboringenglish-divider: rgba(180, 130, 60, 0.12);
        --theboringenglish-tab-border: rgba(180, 130, 60, 0.16);
        --theboringenglish-btn-bg: rgba(180, 130, 60, 0.07);
        --theboringenglish-drag-handle: rgba(180, 130, 60, 0.18);
      }

      .theboringenglish-youtube-item {
        border-left: 3px solid transparent !important;
        transition: all 0.18s cubic-bezier(0.4, 0, 0.2, 1) !important;
        position: relative;
      }
      .theboringenglish-active {
        background-color: var(--theboringenglish-bg-active) !important;
        border-left-color: var(--theboringenglish-primary) !important;
      }
      #theboringenglish-youtube-subtitle-list-container[data-theme='dark'] .theboringenglish-active {
        background: linear-gradient(90deg, rgba(245, 158, 11, 0.16) 0%, rgba(245, 158, 11, 0.03) 100%) !important;
      }
      #theboringenglish-youtube-subtitle-list-container[data-theme='light'] .theboringenglish-active {
        background: linear-gradient(90deg, rgba(245, 158, 11, 0.10) 0%, rgba(245, 158, 11, 0.02) 100%) !important;
      }
      .theboringenglish-youtube-original {
        font-family: 'Lora', Georgia, serif !important;
      }
      .theboringenglish-youtube-translation {
        font-family: 'Inter', -apple-system, sans-serif !important;
      }
      #theboringenglish-youtube-subtitle-list-container *::-webkit-scrollbar {
        width: 5px;
      }
      #theboringenglish-youtube-subtitle-list-container *::-webkit-scrollbar-track {
        background: transparent;
      }
      #theboringenglish-youtube-subtitle-list-container *::-webkit-scrollbar-thumb {
        background: var(--theboringenglish-drag-handle);
        border-radius: 10px;
        border: 2px solid transparent;
        background-clip: padding-box;
      }
      #theboringenglish-youtube-subtitle-list-container *::-webkit-scrollbar-thumb:hover {
        background: var(--theboringenglish-text-muted);
        background-clip: padding-box;
      }

      /* ── Word hover and pronunciation tooltip styles ── */
      .theboringenglish-word-hover {
        cursor: pointer;
        background-color: rgba(245, 158, 11, 0.18);
        border-radius: 3px;
        text-decoration: underline;
        text-decoration-color: #f59e0b;
        text-decoration-thickness: 2px;
        text-underline-offset: 3px;
      }
      .theboringenglish-key-vocab {
        cursor: pointer;
        text-decoration: underline;
        text-decoration-color: #f59e0b;
        text-decoration-thickness: 2px;
        font-weight: bold;
        transition: background-color 0.15s;
      }
      .theboringenglish-key-vocab:hover {
        background-color: rgba(245, 158, 11, 0.15);
      }
      .theboringenglish-pronounce-btn {
        background: none;
        border: none;
        cursor: pointer;
        padding: 2px 4px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
        font-size: 15px;
        color: #f59e0b;
        transition: transform 0.15s, background-color 0.15s;
        margin-left: 6px;
        vertical-align: middle;
      }
      .theboringenglish-pronounce-btn:hover {
        background: rgba(245, 158, 11, 0.2);
        transform: scale(1.15);
      }
      .theboringenglish-pronounce-btn:active {
        transform: scale(0.95);
      }
      .theboringenglish-word-tooltip {
        position: absolute;
        background: rgba(15, 23, 42, 0.96);
        color: #f8fafc;
        border-radius: 10px;
        padding: 16px;
        font-size: 14px;
        z-index: 2147483647;
        word-wrap: break-word;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.15);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      }
      .theboringenglish-word-tooltip[data-theme='light'],
      html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) {
        background: rgba(255, 255, 255, 0.98);
        color: #0f172a;
        border: 1px solid rgba(0, 0, 0, 0.12);
        box-shadow: 0 12px 36px rgba(0, 0, 0, 0.16);
      }
      .theboringenglish-word-tooltip-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
        font-weight: bold;
        font-size: 16px;
        color: #4fc3f7;
      }
      .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-word-tooltip-header,
      html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-word-tooltip-header {
        color: #ea580c;
      }
      .theboringenglish-word-tooltip-close {
        background: none;
        border: none;
        color: #aaa;
        cursor: pointer;
        font-size: 18px;
        padding: 0;
        margin-left: 10px;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .theboringenglish-word-tooltip-close:hover {
        color: white;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 50%;
      }
      .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-word-tooltip-close,
      html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-word-tooltip-close {
        color: #64748b;
      }
      .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-word-tooltip-close:hover,
      html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-word-tooltip-close:hover {
        color: #0f172a;
        background: rgba(0, 0, 0, 0.06);
      }
      .theboringenglish-word-loading {
        color: #bbb;
        font-style: italic;
      }
      .theboringenglish-word-definition {
        margin: 4px 0;
      }
      .theboringenglish-word-pos {
        color: #4fc3f7;
        font-weight: bold;
      }
      .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-word-pos,
      html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-word-pos {
        color: #ea580c;
      }
      .theboringenglish-word-phonetic {
        color: #bbb;
        font-style: italic;
        margin-right: 10px;
      }
      .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-word-phonetic,
      html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-word-phonetic {
        color: #7c2d12;
      }
      .theboringenglish-word-example {
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px solid #444;
      }
      .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-word-example,
      html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-word-example {
        border-top-color: rgba(0, 0, 0, 0.08);
      }
      .theboringenglish-word-example-title {
        font-weight: bold;
        margin-bottom: 5px;
      }
      .theboringenglish-word-example-sentence {
        margin-bottom: 3px;
      }
      .theboringenglish-word-example-translation {
        color: #bbb;
        font-style: italic;
      }
      .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-word-example-translation,
      html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-word-example-translation {
        color: #64748b;
      }
    `;
    document.head.appendChild(style);
  }

  _observeTheme() {
    if (this._themeObserver) return;
    this._themeObserver = new MutationObserver(() => {
      const newTheme = this._detectTheme();
      if (newTheme !== this._theme) {
        this._theme = newTheme;
        if (this.container) {
          this.container.setAttribute('data-theme', this._theme);
        }
      }
    });
    this._themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['dark'] });
  }

  setupEventListeners() {
    if (!this.container || !this.videoEl) return;
    this.container.addEventListener("mouseenter", () => this.turnOffAutoSub());
    this.container.addEventListener("mouseleave", () => this.turnOnAutoSub());
    this.videoEl.removeEventListener("ended", this._onVideoEnded);
    this.videoEl.removeEventListener("seeked", this._onVideoSeeked);
    this.videoEl.addEventListener("ended", this._onVideoEnded);
    this.videoEl.addEventListener("seeked", this._onVideoSeeked);
    this._observeTheme();

    if (this.subtitleListEl) {
      this.subtitleListEl.removeEventListener("mouseover", this._onWordHover, true);
      this.subtitleListEl.removeEventListener("mouseout", this._onWordHoverOut, true);
      this.subtitleListEl.addEventListener("mouseover", this._onWordHover, true);
      this.subtitleListEl.addEventListener("mouseout", this._onWordHoverOut, true);
    }
  }

  /**
   * 精准滚动并高亮到当前视频时间对应的字幕条目
   * @param {boolean} force - 是否强制滚动对齐（忽略与上次 index 相同）
   * @param {string} behavior - 滚动方式 ("instant" | "smooth")
   */
  _scrollToCurrentTime(force = false, behavior = "instant") {
    if (!this.videoEl || this.activeTab !== 'subtitles' || !this.subtitleListEl) return;

    const currentTimeMs = this.videoEl.currentTime * 1000;
    let currentIndex = -1;

    if (this.bilingualSubtitles.length > 0) {
      const subs = this.bilingualSubtitles;
      // 使用二分查找快速命中当前时间区间
      let lo = 0;
      let hi = subs.length - 1;
      let closestBefore = -1;

      while (lo <= hi) {
        const mid = (lo + hi) >>> 1;
        const sub = subs[mid];
        if (currentTimeMs >= sub.start && currentTimeMs <= sub.end) {
          currentIndex = mid;
          break;
        } else if (currentTimeMs < sub.start) {
          hi = mid - 1;
        } else {
          closestBefore = mid;
          lo = mid + 1;
        }
      }

      if (currentIndex === -1 && closestBefore !== -1) {
        currentIndex = closestBefore;
      }
    } else if (this.subtitleDataTime.length > 0) {
      const closestTime = this.getClosest(this.subtitleDataTime, currentTimeMs);
      currentIndex = this.subtitleDataTime.indexOf(closestTime);
    }

    if (currentIndex === -1) return;

    if (force || currentIndex !== this.lastScrolledIndex) {
      this.lastScrolledIndex = currentIndex;
      const s = this._styles;

      const allItems = this.subtitleListEl.querySelectorAll(".theboringenglish-youtube-item");
      allItems.forEach((el) => {
        el.classList.remove("theboringenglish-active");
        el.style.backgroundColor = "transparent";
        el.style.borderLeftColor = "transparent";

        const time = el.querySelector(".theboringenglish-time-badge");
        if (time) time.style.color = s.textTime;

        const original = el.querySelector(".theboringenglish-youtube-original");
        if (original) {
          original.style.color = s.textEn;
          original.style.fontWeight = "500";
        }

        const trans = el.querySelector(".theboringenglish-youtube-translation");
        if (trans) trans.style.color = s.textZh;
      });

      const liElement = this.subtitleListEl.querySelector(`#theboringenglish-youtube-item-${currentIndex}`);
      if (liElement) {
        liElement.classList.add("theboringenglish-active");
        liElement.style.backgroundColor = s.bgActive;
        liElement.style.borderLeftColor = s.primary;

        const time = liElement.querySelector(".theboringenglish-time-badge");
        if (time) time.style.color = s.textTimeActive;

        const original = liElement.querySelector(".theboringenglish-youtube-original");
        if (original) {
          original.style.color = s.textEnActive;
          original.style.fontWeight = "600";
        }

        const trans = liElement.querySelector(".theboringenglish-youtube-translation");
        if (trans) trans.style.color = s.textZhActive;

        const scrollContainer = this.subtitleListEl.querySelector(".theboringenglish-subtitle-scroll") || this.subtitleListEl.querySelector("div");
        if (scrollContainer) {
          const targetTop = liElement.offsetTop - scrollContainer.clientHeight / 2 + liElement.clientHeight / 2;
          scrollContainer.scrollTo({ top: targetTop, behavior });
        }
      }
    }
  }

  turnOnAutoSub() {
    this.turnOffAutoSub();
    this._scrollToCurrentTime(true, "instant");
    this.loopAutoScroll = setInterval(() => {
      this._scrollToCurrentTime(false, "instant");
    }, 150);
  }

  turnOffAutoSub() {
    if (this.loopAutoScroll) {
      clearInterval(this.loopAutoScroll);
      this.loopAutoScroll = null;
    }
    this.lastScrolledIndex = -1;
  }

  destroy() {
    this.turnOffAutoSub();
    document.removeEventListener("theboringenglish-add-word", this.handleWordAdded);
    if (this._onDocClick) {
      document.removeEventListener("click", this._onDocClick);
      this._onDocClick = null;
    }
    if (this._onExportDocClick) {
      document.removeEventListener("click", this._onExportDocClick);
      this._onExportDocClick = null;
    }
    if (this.videoEl) {
      this.videoEl.removeEventListener("ended", this._onVideoEnded);
      this.videoEl.removeEventListener("seeked", this._onVideoSeeked);
    }
    if (this._onFullscreenChange) {
      document.removeEventListener("fullscreenchange", this._onFullscreenChange);
      this._onFullscreenChange = null;
    }
    if (this._handleJumpMessage) {
      window.removeEventListener("message", this._handleJumpMessage);
    }
    if (this._themeObserver) {
      this._themeObserver.disconnect();
      this._themeObserver = null;
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this.tooltipEl) {
      this.tooltipEl.remove();
      this.tooltipEl = null;
    }
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
      this.hoverTimeout = null;
    }
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
    this.subtitleListEl = null;
    this.vocabularyListEl = null;
    this.subtitleData = [];
    this.subtitleDataTime = [];
    this.bilingualSubtitles = [];
    this.vocabulary = [];
    this._expandedWords = new Set();
  }

  _getYouTubeVideoId() {
    try {
      return new URLSearchParams(window.location.search).get('v');
    } catch { return null; }
  }

  _getYouTubeVideoTitle() {
    try {
      const el = document.querySelector('h1 yt-formatted-string');
      return el ? el.textContent : 'YouTube Video';
    } catch { return 'YouTube Video'; }
  }

  removeWord(word) {
    const index = this.vocabulary.findIndex(item => item.word === word);
    if (index !== -1) {
      this.vocabulary.splice(index, 1);
      this._expandedWords?.delete((word || "").toLowerCase());
      this._renderVocabulary();
    }
  }

  _appendWordsWithSpans(container, text, vocabList = []) {
    if (!text) return;
    
    const validVocab = (vocabList || []).filter(
      (item) => item && typeof item.word === "string" && item.word.trim().length > 0
    );

    if (validVocab.length === 0) {
      this._appendDefaultWords(container, text);
      return;
    }

    const sortedVocab = [...validVocab].sort((a, b) => b.word.length - a.word.length);
    const escapedTerms = sortedVocab.map((item) => {
      const escaped = item.word
        .replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&")
        .replace(/['’]/g, "['’]");
      return `\\b${escaped}\\b`;
    });

    const masterRegex = new RegExp(`(${escapedTerms.join('|')})`, 'gi');
    let lastIndex = 0;
    let match;

    while ((match = masterRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        this._appendDefaultWords(container, text.slice(lastIndex, match.index));
      }

      const matchedText = match[1];
      const matchedNormalized = matchedText.replace(/’/g, "'").toLowerCase();
      const vocabItem = sortedVocab.find((item) => {
        const itemNorm = item.word.replace(/’/g, "'").toLowerCase();
        return itemNorm === matchedNormalized;
      });

      const span = document.createElement("span");
      span.className = "theboringenglish-subtitle-word theboringenglish-key-vocab";
      span.dataset.word = matchedText.replace(/’/g, "'");
      if (vocabItem) {
        span.dataset.isKeyVocab = "true";
        span.dataset.definition = vocabItem.definition || "";
        span.dataset.phonetic = vocabItem.phonetic || "";
        span.dataset.examples = JSON.stringify(vocabItem.examples || []);
      }
      span.textContent = matchedText;
      container.appendChild(span);

      lastIndex = masterRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      this._appendDefaultWords(container, text.slice(lastIndex));
    }
  }

  _appendDefaultWords(container, text) {
    const regex = /\b([a-zA-Z]+(?:['’][a-zA-Z]+)?)\b/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        container.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const span = document.createElement("span");
      span.className = "theboringenglish-subtitle-word";
      span.dataset.word = match[1].replace(/’/g, "'");
      span.textContent = match[1];
      container.appendChild(span);
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      container.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  handleWordHover(event) {
    const target = event.target;
    if (target.classList.contains("theboringenglish-subtitle-word")) {
      if (this.activeWordEl && this.activeWordEl !== target) {
        this.activeWordEl.classList.remove("theboringenglish-word-hover");
      }
      this.activeWordEl = target;

      if (this.hoverTimeout) {
        clearTimeout(this.hoverTimeout);
        this.hoverTimeout = null;
      }

      target.classList.add("theboringenglish-word-hover");

      if (this.videoEl && !this.videoEl.paused) {
        this._wasPlayingBeforeHover = true;
        this.videoEl.pause();
      }

      this.hoverTimeout = setTimeout(() => {
        this._showWordTooltip(
          target.dataset.word,
          event.clientX,
          event.clientY
        );
      }, 300);
    }
  }

  handleWordHoverOut(event) {
    const target = event.target;
    if (target.classList.contains("theboringenglish-subtitle-word")) {
      if (this.hoverTimeout) {
        clearTimeout(this.hoverTimeout);
        this.hoverTimeout = null;
      }

      this.hoverTimeout = setTimeout(() => {
        if (!this.isHoveringTooltip) {
          target.classList.remove("theboringenglish-word-hover");
          this.activeWordEl = null;
          this._hideWordTooltip();
          if (this._wasPlayingBeforeHover && this.videoEl && this.videoEl.paused) {
            this._wasPlayingBeforeHover = false;
            this.videoEl.play().catch(() => {});
          } else {
            this._wasPlayingBeforeHover = false;
          }
        }
      }, 300);
    }
  }

  async _showWordTooltip(word, x, y) {
    if (this.tooltipEl) {
      this.tooltipEl.remove();
    }

    this.tooltipEl = document.createElement("div");
    this.tooltipEl.className = "theboringenglish-word-tooltip";
    this.tooltipEl.setAttribute("data-theme", this._theme || "light");
    
    this.tooltipEl.onmouseenter = () => {
      this.isHoveringTooltip = true;
    };
    this.tooltipEl.onmouseleave = () => {
      this.isHoveringTooltip = false;
      this._hideWordTooltip();
      if (this.activeWordEl) {
        this.activeWordEl.classList.remove("theboringenglish-word-hover");
        this.activeWordEl = null;
      }
      if (this._wasPlayingBeforeHover && this.videoEl && this.videoEl.paused) {
        this._wasPlayingBeforeHover = false;
        this.videoEl.play().catch(() => {});
      } else {
        this._wasPlayingBeforeHover = false;
      }
    };

    const loadingDiv = document.createElement("div");
    loadingDiv.className = "theboringenglish-word-loading";
    loadingDiv.textContent = this._t("looking_up");
    this.tooltipEl.replaceChildren(loadingDiv);

    // 将提示框紧贴侧边栏左侧外部弹出，绝不遮挡正在阅读的字幕列表
    if (!this.activeWordEl || !document.contains(this.activeWordEl)) {
      this._hideWordTooltip();
      return;
    }
    const wordRect = this.activeWordEl.getBoundingClientRect();
    const sidebarRect = this.container?.getBoundingClientRect();
    const tooltipWidth = Math.min(320, Math.max(260, window.innerWidth - 30));

    let left = (sidebarRect ? sidebarRect.left : wordRect.left) - tooltipWidth - 12;
    if (left < 10) {
      left = (sidebarRect ? sidebarRect.right : wordRect.right) + 12;
    }
    const maxLeft = Math.max(10, window.innerWidth - tooltipWidth - 10);
    left = Math.min(maxLeft, Math.max(10, left));
    const isFullscreen = !!document.fullscreenElement;
    const desiredTop = Math.min(
      Math.max(12, wordRect.top - 40),
      Math.max(12, window.innerHeight - 360)
    );
    const top = isFullscreen ? desiredTop : desiredTop + window.scrollY;

    Object.assign(this.tooltipEl.style, {
      position: "absolute",
      left: left + "px",
      top: top + "px",
      width: tooltipWidth + "px",
      maxWidth: tooltipWidth + "px",
      zIndex: "2147483647",
      maxHeight: Math.min(440, window.innerHeight - 28) + "px",
      overflow: "auto"
    });

    const mountPoint = document.fullscreenElement || document.body;
    mountPoint.appendChild(this.tooltipEl);

    try {
      const isKeyVocab = this.activeWordEl?.dataset.isKeyVocab === "true";
      if (isKeyVocab) {
        const phonetic = this.activeWordEl.dataset.phonetic || "";
        const definition = this.activeWordEl.dataset.definition || "";
        let examples = [];
        try {
          examples = JSON.parse(this.activeWordEl.dataset.examples || "[]");
        } catch (e) {}

        const currentTimeMs = this.videoEl ? this.videoEl.currentTime * 1000 : 0;
        const event = new CustomEvent('theboringenglish-add-word', { 
          detail: { 
            word,
            phonetic,
            definition,
            examples,
            timestamp: currentTimeMs
          } 
        });
        document.dispatchEvent(event);

        const dictResult = {
          word,
          aus: phonetic ? [{ key: "US", phonetic }] : [],
          trs: [{ pos: "", def: definition }],
          sentences: examples.map(ex => ({ eng: ex.eng || ex.text || "", trans: ex.chs || ex.translation || ex.trans || "" }))
        };

        if (this.tooltipEl) {
          this.tooltipEl.replaceChildren(...this._buildTooltipDOM(word, dictResult));
        }
        return;
      }

      // 获取当前滚动的字幕句作为上下文
      const sentenceContext = this._getCurrentSubtitleSentence();

      let dictResult = await apiMicrosoftDict(word, this.provider?.setting?.toLang || "zh-CN");
      
      let phonetic = "";
      if (dictResult && dictResult.aus) {
        const usPhonetic = dictResult.aus.find(au => au.key === "US");
        if (usPhonetic && usPhonetic.phonetic) {
          phonetic = usPhonetic.phonetic;
        } else if (dictResult.aus.length > 0 && dictResult.aus[0].phonetic) {
          phonetic = dictResult.aus[0].phonetic;
        }
      }
      
      if ((!dictResult || !dictResult.trs || dictResult.trs.length === 0) && word) {
        try {
          const transRes = await apiTranslate({
            text: word,
            toLang: this.provider?.setting?.toLang || "zh-CN",
            apiSetting: this.provider?.setting?.apiSetting,
            useCache: true
          });
          if (transRes && transRes.trText && transRes.trText.toLowerCase() !== word.toLowerCase()) {
            if (!dictResult) dictResult = { word, trs: [], aus: [], sentences: [] };
            if (!dictResult.trs) dictResult.trs = [];
            dictResult.trs.push({ pos: "", def: transRes.trText });
          }
        } catch (e) {
          logger.warn("Translate fallback for dict failed in sidebar:", e);
        }
      }
      
      let definition = "";
      if (dictResult && dictResult.trs) {
        definition = dictResult.trs
          .slice(0, 3)
          .map(tr => `${tr.pos ? tr.pos + " " : ""}${tr.def}`)
          .join("; ");
      }
      
      let examples = [];
      if (dictResult && dictResult.sentences) {
        examples = dictResult.sentences
          .slice(0, 2)
          .map(sentence => ({
            eng: sentence.eng,
            trans: sentence.trans
          }));
      }

      if (sentenceContext.text) {
        const hasDup = examples.some(ex => (ex.eng || "").toLowerCase() === sentenceContext.text.toLowerCase());
        if (!hasDup) {
          examples.unshift({
            eng: sentenceContext.text,
            trans: sentenceContext.translation || ""
          });
        }
      }
 
      const currentTimeMs = this.videoEl ? this.videoEl.currentTime * 1000 : 0;
      
      const event = new CustomEvent('theboringenglish-add-word', { 
        detail: { 
          word,
          phonetic,
          definition,
          examples,
          timestamp: currentTimeMs
        } 
      });
      document.dispatchEvent(event);

      if (this.tooltipEl) {
        if (dictResult && (dictResult.trs || dictResult.aus || dictResult.sentences)) {
          this.tooltipEl.replaceChildren(...this._buildTooltipDOM(word, dictResult));
        } else {
          this.tooltipEl.replaceChildren(...this._buildTooltipDOM(word, null));
        }
      }
    } catch (error) {
      logger.info("Sidebar dictionary lookup failed:", word, error);
      if (this.tooltipEl) {
        this.tooltipEl.replaceChildren(...this._buildTooltipDOM(word, null, true));
      }
    }
  }

  _hideWordTooltip() {
    if (this.tooltipEl) {
      this.tooltipEl.remove();
      this.tooltipEl = null;
    }
  }

  _getCurrentSubtitleSentence() {
    if (this.lastScrolledIndex !== -1) {
      if (this.bilingualSubtitles && this.bilingualSubtitles[this.lastScrolledIndex]) {
        return {
          text: this.bilingualSubtitles[this.lastScrolledIndex].text || "",
          translation: this.bilingualSubtitles[this.lastScrolledIndex].translation || ""
        };
      }
    }
    return { text: "", translation: "" };
  }

  _buildTooltipDOM(word, dictResult, failed = false) {
    const nodes = [];

    const header = document.createElement("div");
    header.className = "theboringenglish-word-tooltip-header";
    
    const wordTitleWrap = document.createElement("div");
    wordTitleWrap.style.display = "flex";
    wordTitleWrap.style.alignItems = "center";
    wordTitleWrap.style.gap = "6px";

    const wordSpan = document.createElement("span");
    wordSpan.textContent = word;
    wordTitleWrap.appendChild(wordSpan);

    const pronounceBtn = document.createElement("button");
    pronounceBtn.className = "theboringenglish-pronounce-btn";
    pronounceBtn.title = "Pronounce word (点击发音)";
    pronounceBtn.textContent = "🔊";
    pronounceBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      speakWord(word);
    });
    wordTitleWrap.appendChild(pronounceBtn);
    header.appendChild(wordTitleWrap);

    const closeBtn = document.createElement("button");
    closeBtn.className = "theboringenglish-word-tooltip-close";
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => {
      this._hideWordTooltip();
    });
    header.appendChild(closeBtn);
    nodes.push(header);

    if (failed) {
      const def = document.createElement("div");
      def.className = "theboringenglish-word-definition";
      def.textContent = this._t("dict_failed");
      nodes.push(def);
      return nodes;
    }

    if (!dictResult) {
      const def = document.createElement("div");
      def.className = "theboringenglish-word-definition";
      def.textContent = this._t("dict_no_result");
      nodes.push(def);
      return nodes;
    }

    if (dictResult.aus && dictResult.aus.length > 0) {
      const phoneticDiv = document.createElement("div");
      phoneticDiv.style.cursor = "pointer";
      phoneticDiv.title = "Click to pronounce (点击发音)";
      phoneticDiv.addEventListener("click", () => speakWord(word));

      dictResult.aus.forEach((au) => {
        if (au.phonetic) {
          const span = document.createElement("span");
          span.className = "theboringenglish-word-phonetic";
          span.textContent = au.phonetic;
          phoneticDiv.appendChild(span);
        }
      });
      nodes.push(phoneticDiv);
    }

    if (dictResult.trs) {
      dictResult.trs.slice(0, 3).forEach((tr) => {
        const defDiv = document.createElement("div");
        defDiv.className = "theboringenglish-word-definition";
        if (tr.pos) {
          const posSpan = document.createElement("span");
          posSpan.className = "theboringenglish-word-pos";
          posSpan.textContent = tr.pos + " ";
          defDiv.appendChild(posSpan);
        }
        defDiv.appendChild(document.createTextNode(tr.def));
        nodes.push(defDiv);
      });
    }

    if (dictResult.sentences && dictResult.sentences.length > 0) {
      const exWrap = document.createElement("div");
      exWrap.className = "theboringenglish-word-example";
      const exTitle = document.createElement("div");
      exTitle.className = "theboringenglish-word-example-title";
      exTitle.textContent = this._t("example_sentences");
      exWrap.appendChild(exTitle);
      dictResult.sentences.slice(0, 2).forEach((sentence) => {
        const engDiv = document.createElement("div");
        engDiv.className = "theboringenglish-word-example-sentence";
        engDiv.textContent = sentence.eng;
        const chsDiv = document.createElement("div");
        chsDiv.className = "theboringenglish-word-example-translation";
        chsDiv.textContent = sentence.trans;
        
        const itemDiv = document.createElement("div");
        itemDiv.style.marginBottom = "6px";
        itemDiv.appendChild(engDiv);
        itemDiv.appendChild(chsDiv);
        exWrap.appendChild(itemDiv);
      });
      nodes.push(exWrap);
    }

    return nodes;
  }
}
