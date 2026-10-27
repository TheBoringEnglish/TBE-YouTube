import { logger } from "../libs/log.js";
import { truncateWords, throttle } from "../libs/utils.js";
import { apiTranslate } from "../apis/index";
import { apiMicrosoftDict } from "../apis/index";
import { newI18n } from "../config/i18n";
import { speakWord } from "../libs/speech.js";

// 添加CSS样式用于高亮显示悬停的单词与发音按钮
const addWordHoverStyles = () => {
  if (document.getElementById("theboringenglish-word-hover-styles")) return;

  const style = document.createElement("style");
  style.id = "theboringenglish-word-hover-styles";
  style.textContent = `
    .theboringenglish-word-hover {
      cursor: pointer;
      text-decoration: underline;
      text-decoration-color: #4fc3f7;
      text-decoration-thickness: 2px;
    }
    
    .theboringenglish-key-vocab {
      cursor: pointer;
      text-decoration: underline;
      text-decoration-color: #ff9100;
      text-decoration-thickness: 2px;
      font-weight: bold;
      transition: background-color 0.15s;
    }

    .theboringenglish-key-vocab:hover {
      background-color: rgba(255, 145, 0, 0.15);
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
      color: #fbbf24;
      transition: transform 0.15s, background-color 0.15s;
      margin-left: 6px;
      vertical-align: middle;
    }

    .theboringenglish-pronounce-btn:hover {
      background: rgba(251, 191, 36, 0.2);
      transform: scale(1.15);
    }

    .theboringenglish-pronounce-btn:active {
      transform: scale(0.95);
    }

    .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-pronounce-btn,
    html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-pronounce-btn {
      color: #ea580c;
    }

    .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-pronounce-btn:hover,
    html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-pronounce-btn:hover {
      background: rgba(234, 88, 12, 0.12);
    }

    
    .theboringenglish-word-tooltip {
      position: fixed;
      background: rgba(15, 23, 42, 0.96);
      color: #f8fafc;
      border-radius: 10px;
      padding: 16px;
      font-size: 14px;
      z-index: 2147483647;
      max-width: 450px;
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

    .theboringenglish-word-tooltip[data-theme='light'] .theboringenglish-word-loading,
    html:not([dark]) .theboringenglish-word-tooltip:not([data-theme='dark']) .theboringenglish-word-loading {
      color: #64748b;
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
};

/**
 * @class BilingualSubtitleManager
 * @description 负责在视频上显示和翻译字幕的核心逻辑
 */
export class BilingualSubtitleManager {
  #videoEl;
  #formattedSubtitles = [];
  #containerEl = null;
  #captionWindowEl = null;
  #paperEl = null;
  #currentSubtitleIndex = -1;
  // #preTranslateSeconds = 90;
  // #throttleSeconds = 30;
  #setting = {};
  #isAdPlaying = false;
  #throttledTriggerTranslations;
  #tooltipEl = null;
  #hoverTimeout = null;
  #isHoveringTooltip = false;
  #activeWordEl = null;
  #resizeObserver = null;
  #onFullscreenChange = () => {
    this.#hideWordTooltip();
  };

  /**
   * @param {object} options
   * @param {HTMLVideoElement} options.videoEl - 页面上的 video 元素。
   * @param {Array<object>} options.formattedSubtitles - 已格式化好的字幕数组。
   * @param {object} options.setting - 配置对象，如目标翻译语言。
   */
  constructor({ videoEl, formattedSubtitles, setting }) {
    this.#setting = setting;
    this.#videoEl = videoEl;
    this.#formattedSubtitles = (formattedSubtitles || []).filter((sub, idx, arr) => {
      if (idx === 0) return true;
      const prev = arr[idx - 1];
      return !(sub.start === prev.start && sub.text === prev.text);
    });

    this.onTimeUpdate = this.onTimeUpdate.bind(this);
    this.onSeek = this.onSeek.bind(this);

    this.#throttledTriggerTranslations = throttle(
      this.#triggerTranslations.bind(this),
      (setting.throttleTrans ?? 30) * 1000
    );

    addWordHoverStyles();
  }

  /**
   * 启动字幕显示和翻译。
   */
  start() {
    if (this.#formattedSubtitles.length === 0) {
      logger.warn("Bilingual Subtitles: No subtitles to display.");
      return;
    }

    logger.info("Bilingual Subtitle Manager: Starting...");
    this.#createCaptionWindow();
    this.#attachEventListeners();
    this.onTimeUpdate();
  }

  /**
   * 销毁实例，清理资源。
   */
  destroy() {
    logger.info("Bilingual Subtitle Manager: Destroying...");
    this.#removeEventListeners();
    this.#throttledTriggerTranslations?.cancel();
    if (this.#containerEl) {
      this.#containerEl.remove();
      this.#containerEl = null;
    } else {
      this.#captionWindowEl?.parentElement?.parentElement?.remove();
    }
    this.#paperEl = null;
    this.#captionWindowEl = null;
    this.#formattedSubtitles = [];
    // 清理tooltip元素
    if (this.#tooltipEl) {
      this.#tooltipEl.remove();
      this.#tooltipEl = null;
    }

    // 清理定时器
    if (this.#hoverTimeout) {
      clearTimeout(this.#hoverTimeout);
      this.#hoverTimeout = null;
    }

    // 清理自适应尺寸监听器
    if (this.#resizeObserver) {
      this.#resizeObserver.disconnect();
      this.#resizeObserver = null;
    }
  }

  /**
   * 更新广告播放状态。
   */
  setIsAdPlaying(isPlaying) {
    this.#isAdPlaying = isPlaying;
    this.onTimeUpdate();
  }

  /**
   * 创建并配置用于显示字幕的 DOM 元素。
   */
  #createCaptionWindow() {
    const container = document.createElement("div");
    container.className = `theboringenglish-caption-container notranslate`;
    Object.assign(container.style, {
      position: "absolute",
      width: "100%",
      height: "100%",
      left: "0",
      top: "0",
      pointerEvents: "none",
    });
    this.#containerEl = container;

    const paper = document.createElement("div");
    paper.className = `theboringenglish-caption-paper`;
    Object.assign(paper.style, {
      position: "absolute",
      width: "80%",
      left: "50%",
      bottom: "max(68px, 11%)",
      transform: "translateX(-50%)",
      textAlign: "center",
      containerType: "inline-size",
      zIndex: "2147483647",
      pointerEvents: "auto",
      display: "none",
    });
    this.#paperEl = paper;

    this.#captionWindowEl = document.createElement("div");
    this.#captionWindowEl.className = `theboringenglish-caption-window`;
    this.#captionWindowEl.style.cssText = this.#setting.windowStyle;
    this.#captionWindowEl.style.pointerEvents = "auto";
    this.#captionWindowEl.style.cursor = "grab";
    this.#captionWindowEl.style.opacity = "1";

    this.#paperEl.appendChild(this.#captionWindowEl);
    container.appendChild(this.#paperEl);

    const videoContainer = this.#videoEl.parentElement?.parentElement;
    if (!videoContainer) {
      logger.warn("could not find videoContainer");
      return;
    }

    videoContainer.style.position = "relative";
    videoContainer.appendChild(container);

    this.#enableDragging(this.#paperEl, container, this.#captionWindowEl);

    // 监听视频容器尺寸变化，自适应防止窗口缩放或全屏切换后字幕溢出屏幕
    if (typeof ResizeObserver !== "undefined") {
      this.#resizeObserver = new ResizeObserver(() => {
        if (!this.#paperEl || !this.#containerEl) return;
        const containerH = this.#containerEl.clientHeight;
        if (!containerH) return;
        const paperH = this.#paperEl.offsetHeight || 60;
        let currentBottom = parseFloat(this.#paperEl.style.bottom);
        if (isNaN(currentBottom)) {
          currentBottom = parseFloat(window.getComputedStyle(this.#paperEl).bottom);
        }
        if (!isNaN(currentBottom)) {
          const maxBottom = Math.max(60, containerH - paperH - 10);
          if (currentBottom > maxBottom) {
            this.#paperEl.style.bottom = `${maxBottom}px`;
          } else if (currentBottom < 60) {
            this.#paperEl.style.bottom = "max(68px, 11%)";
          }
        }
      });
      this.#resizeObserver.observe(videoContainer);
    }

    // 添加鼠标悬停事件监听器
    this.#captionWindowEl.addEventListener(
      "mouseover",
      this.#handleWordHover.bind(this),
      true
    );
    this.#captionWindowEl.addEventListener(
      "mouseout",
      this.#handleWordHoverOut.bind(this),
      true
    );
    this.#captionWindowEl.addEventListener(
      "mousemove",
      this.#handleWordMouseMove.bind(this)
    );
  }

  // 处理单词悬停事件
  #handleWordHover(event) {
    const target = event.target;
    if (target.classList.contains("theboringenglish-subtitle-word")) {
      // 如果鼠标从一个单词移到另一个单词，处理之前的单词
      if (this.#activeWordEl && this.#activeWordEl !== target) {
        this.#activeWordEl.classList.remove("theboringenglish-word-hover");
      }
      this.#activeWordEl = target;

      if (this.#hoverTimeout) {
        clearTimeout(this.#hoverTimeout);
        this.#hoverTimeout = null;
      }

      target.classList.add("theboringenglish-word-hover");

      if (this.#videoEl && !this.#videoEl.paused) {
        this.#videoEl.pause();
      }

      this.#hoverTimeout = setTimeout(() => {
        this.#showWordTooltip(
          target.dataset.word,
          event.clientX,
          event.clientY
        );
      }, 300);
    }
  }

  // 处理鼠标移出事件
  #handleWordHoverOut(event) {
    const target = event.target;
    if (target.classList.contains("theboringenglish-subtitle-word")) {
      if (this.#hoverTimeout) {
        clearTimeout(this.#hoverTimeout);
        this.#hoverTimeout = null;
      }

      // 延迟隐藏，给用户机会把鼠标移入 tooltip
      this.#hoverTimeout = setTimeout(() => {
        if (!this.#isHoveringTooltip) {
          target.classList.remove("theboringenglish-word-hover");
          this.#activeWordEl = null;
          this.#hideWordTooltip();
          if (this.#videoEl && this.#videoEl.paused) {
            this.#videoEl.play();
          }
        }
      }, 300); // 增加回旋余地
    }
  }

  // 处理鼠标移动事件
  #handleWordMouseMove(event) {
    // 不再跟随鼠标移动，保持tooltip在固定位置
    // 移除之前的逻辑
  }

  // 显示单词提示框
  async #showWordTooltip(word, x, y) {
    // 如果已经存在提示框，则先移除
    if (this.#tooltipEl) {
      this.#tooltipEl.remove();
    }

    // 创建提示框
    this.#tooltipEl = document.createElement("div");
    this.#tooltipEl.className = "theboringenglish-word-tooltip";
    this.#tooltipEl.setAttribute("data-theme", document.documentElement.hasAttribute("dark") ? "dark" : "light");
    
    this.#tooltipEl.onmouseenter = () => {
      this.#isHoveringTooltip = true;
    };
    this.#tooltipEl.onmouseleave = () => {
      this.#isHoveringTooltip = false;
      this.#hideWordTooltip();
      if (this.#activeWordEl) {
        this.#activeWordEl.classList.remove("theboringenglish-word-hover");
        this.#activeWordEl = null;
      }
      if (this.#videoEl && this.#videoEl.paused) {
        this.#videoEl.play();
      }
    };

    const loadingDiv = document.createElement("div");
    loadingDiv.className = "theboringenglish-word-loading";
    loadingDiv.textContent = "Looking up...";
    this.#tooltipEl.replaceChildren(loadingDiv);
    
    // 将提示框定位在播放器右上角（自适应视口宽度与全屏边界保护）
    const videoContainer = this.#videoEl?.parentElement?.parentElement;
    const isFullscreen = !!document.fullscreenElement;
    const containerRect = videoContainer && !isFullscreen
      ? videoContainer.getBoundingClientRect()
      : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    const tooltipWidth = Math.min(450, Math.max(280, window.innerWidth - 40));
    const tooltipHeight = Math.min(600, window.innerHeight - 40);
    
    // 定位在播放器右上角，距离右边缘45px，上下边缘各20px
    const left = containerRect.right - tooltipWidth - 45;
    const top = containerRect.top + 20;
    
    // 确保提示框不会超出浏览器窗口边界
    const maxLeft = Math.max(10, window.innerWidth - tooltipWidth - 20);
    this.#tooltipEl.style.left = Math.min(maxLeft, Math.max(10, left)) + "px";
    this.#tooltipEl.style.top = Math.max(10, top) + "px";
    this.#tooltipEl.style.maxWidth = tooltipWidth + "px";
    this.#tooltipEl.style.maxHeight = tooltipHeight + "px";
    this.#tooltipEl.style.overflow = "auto";

    const mountPoint = document.fullscreenElement || document.body;
    mountPoint.appendChild(this.#tooltipEl);
    
    try {
      const isKeyVocab = this.#activeWordEl?.dataset.isKeyVocab === "true";
      if (isKeyVocab) {
        const phonetic = this.#activeWordEl.dataset.phonetic || "";
        const definition = this.#activeWordEl.dataset.definition || "";
        let examples = [];
        try {
          examples = JSON.parse(this.#activeWordEl.dataset.examples || "[]");
        } catch (e) {}

        const currentTimeMs = this.#getCurrentSubtitleStartTime();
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

        if (this.#tooltipEl) {
          this.#tooltipEl.replaceChildren(...this.#buildTooltipDOM(word, dictResult));
        }
        return;
      }

      // 获取当前字幕和原句
      const subtitle = this.#formattedSubtitles[this.#currentSubtitleIndex];
      const currentSentence = subtitle ? subtitle.text : "";
      const currentTranslation = subtitle ? subtitle.translation : "";

      // 获取单词翻译
      let dictResult = await apiMicrosoftDict(word, this.#setting.toLang);
      
      // 构造美式音标字符串
      let phonetic = "";
      if (dictResult && dictResult.aus) {
        // 只使用美式音标，去除"美"标签和方括号
        const usPhonetic = dictResult.aus.find(au => au.key === "US");
        if (usPhonetic && usPhonetic.phonetic) {
          phonetic = usPhonetic.phonetic;
        } else if (dictResult.aus.length > 0 && dictResult.aus[0].phonetic) {
          // 如果没有明确标记为"美"的音标，使用第一个音标
          phonetic = dictResult.aus[0].phonetic;
        }
      }
      
      // 如果词典返回的结果为空（或者在非中文环境下没有特定释义），尝试使用翻译接口补全
      if ((!dictResult || !dictResult.trs || dictResult.trs.length === 0) && word) {
        try {
          const transRes = await apiTranslate({
            text: word,
            toLang: this.#setting.toLang,
            apiSetting: this.#setting.apiSetting,
            useCache: true
          });
          if (transRes && transRes.trText && transRes.trText.toLowerCase() !== word.toLowerCase()) {
            if (!dictResult) dictResult = { word, trs: [], aus: [], sentences: [] };
            if (!dictResult.trs) dictResult.trs = [];
            dictResult.trs.push({ pos: "", def: transRes.trText });
          }
        } catch (e) {
          logger.warn("Translate fallback for dict failed:", e);
        }
      }
      
      // 构造释义字符串
      let definition = "";
      if (dictResult && dictResult.trs) {
        definition = dictResult.trs
          .slice(0, 3)
          .map(tr => `${tr.pos ? tr.pos + " " : ""}${tr.def}`)
          .join("; ");
      }
      
      // 构造例句数组
      let examples = [];
      if (dictResult && dictResult.sentences) {
        examples = dictResult.sentences
          .slice(0, 2)
          .map(sentence => ({
            eng: sentence.eng,
            trans: sentence.trans
          }));
      }

      // 将当前字幕原文句作为第一条例句加入
      if (currentSentence) {
        const hasDup = examples.some(ex => (ex.eng || "").toLowerCase() === currentSentence.toLowerCase());
        if (!hasDup) {
          examples.unshift({
            eng: currentSentence,
            trans: currentTranslation || ""
          });
        }
      }
 
      // 获取当前字幕的时间戳（使用重新分段后的时间）
      const currentTimeMs = this.#getCurrentSubtitleStartTime();
      
      // 添加单词和完整信息到生词本
      const event = new CustomEvent('theboringenglish-add-word', { 
        detail: { 
          word,
          phonetic,  // 现在只包含音标本身，如 ɪnˈkredəb(ə)l
          definition,
          examples,
          timestamp: currentTimeMs // 添加时间戳
        } 
      });
      document.dispatchEvent(event);

      if (this.#tooltipEl) {
        if (dictResult && (dictResult.trs || dictResult.aus || dictResult.sentences)) {
          this.#tooltipEl.replaceChildren(...this.#buildTooltipDOM(word, dictResult));
        } else {
          this.#tooltipEl.replaceChildren(...this.#buildTooltipDOM(word, null));
        }
      }
    } catch (error) {
      logger.info("Dictionary lookup failed for word:", word, error);
      
      // 查词失败时只显示错误提示，不写入生词本（避免产生无信息的垃圾条目）
      if (this.#tooltipEl) {
        this.#tooltipEl.replaceChildren(...this.#buildTooltipDOM(word, null, true));
      }
    }
  }

  // 隐藏单词提示框
  #hideWordTooltip() {
    if (this.#tooltipEl) {
      this.#tooltipEl.remove();
      this.#tooltipEl = null;
    }
  }

  /**
   * 用纯 DOM 操作构建 tooltip 内容，避免 TrustedHTML 违规
   * @param {string} word - 单词
   * @param {object|null} dictResult - 词典结果
   * @param {boolean} failed - 是否查询失败
   * @returns {Node[]} 构建好的 DOM 节点数组
   */
  #buildTooltipDOM(word, dictResult, failed = false) {
    const nodes = [];

    // Header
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
      if (this.#tooltipEl) {
        this.#tooltipEl.remove();
        this.#tooltipEl = null;
      }
    });
    header.appendChild(closeBtn);
    nodes.push(header);

    if (failed) {
      const def = document.createElement("div");
      def.className = "theboringenglish-word-definition";
      def.textContent = "Failed to load definition";
      nodes.push(def);
      return nodes;
    }

    if (!dictResult) {
      const def = document.createElement("div");
      def.className = "theboringenglish-word-definition";
      def.textContent = "No definition found";
      nodes.push(def);
      return nodes;
    }

    // 音标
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

    // 释义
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

    // 例句
    if (dictResult.sentences && dictResult.sentences.length > 0) {
      const exWrap = document.createElement("div");
      exWrap.className = "theboringenglish-word-example";
      const exTitle = document.createElement("div");
      exTitle.className = "theboringenglish-word-example-title";
      const i18n = newI18n(this.#setting.uiLang || "en");
      exTitle.textContent = i18n("example_sentences");
      exWrap.appendChild(exTitle);
      dictResult.sentences.slice(0, 2).forEach((sentence) => {
        const engDiv = document.createElement("div");
        engDiv.className = "theboringenglish-word-example-sentence";
        engDiv.textContent = sentence.eng;
        const transDiv = document.createElement("div");
        transDiv.className = "theboringenglish-word-example-translation";
        transDiv.textContent = sentence.trans;
        exWrap.appendChild(engDiv);
        exWrap.appendChild(transDiv);
      });
      nodes.push(exWrap);
    }

    return nodes;
  }


  #enableDragging(dragElement, boundaryContainer, handleElement) {
    let isDragging = false;
    let startY;
    let initialBottom;
    let dragElementHeight;

    const onDragStart = (e) => {
      if (e.type === "mousedown" && e.button !== 0) return;

      e.preventDefault();

      isDragging = true;
      handleElement.style.cursor = "grabbing";
      startY = e.type === "touchstart" ? e.touches[0].clientY : e.clientY;

      initialBottom =
        boundaryContainer.getBoundingClientRect().bottom -
        dragElement.getBoundingClientRect().bottom;

      dragElementHeight = dragElement.offsetHeight;

      document.addEventListener("mousemove", onDragMove, { capture: true });
      document.addEventListener("touchmove", onDragMove, {
        capture: true,
        passive: false,
      });
      document.addEventListener("mouseup", onDragEnd, { capture: true });
      document.addEventListener("touchend", onDragEnd, { capture: true });
    };

    const onDragMove = (e) => {
      if (!isDragging) return;

      e.preventDefault();

      const currentY =
        e.type === "touchmove" ? e.touches[0].clientY : e.clientY;
      const deltaY = currentY - startY;
      let newBottom = initialBottom - deltaY;

      const containerHeight = boundaryContainer.clientHeight;
      const minBottom = 60; // 保证字幕拖拽时始终处于 YouTube 底部控制条之上，防止遮挡
      newBottom = Math.max(minBottom, newBottom);
      newBottom = Math.min(containerHeight - dragElementHeight, newBottom);
      if (dragElementHeight > containerHeight) {
        newBottom = Math.max(minBottom, newBottom);
      }

      dragElement.style.bottom = `${newBottom}px`;
    };

    const onDragEnd = (e) => {
      if (!isDragging) return;

      e.preventDefault();

      isDragging = false;
      handleElement.style.cursor = "grab";

      document.removeEventListener("mousemove", onDragMove, { capture: true });
      document.removeEventListener("touchmove", onDragMove, { capture: true });
      document.removeEventListener("mouseup", onDragEnd, { capture: true });
      document.removeEventListener("touchend", onDragEnd, { capture: true });

      const finalBottomPx = dragElement.style.bottom;
      setTimeout(() => {
        dragElement.style.bottom = finalBottomPx;
      }, 50);
    };

    handleElement.addEventListener("mousedown", onDragStart);
    handleElement.addEventListener("touchstart", onDragStart, {
      passive: false,
    });
  }

  /**
   * 绑定视频元素的 timeupdate 和 seeked 事件监听器，以及全屏切换监听。
   */
  #attachEventListeners() {
    this.#videoEl.addEventListener("timeupdate", this.onTimeUpdate);
    this.#videoEl.addEventListener("seeked", this.onSeek);
    document.addEventListener("fullscreenchange", this.#onFullscreenChange);
  }

  /**
   * 移除事件监听器。
   */
  #removeEventListeners() {
    this.#videoEl.removeEventListener("timeupdate", this.onTimeUpdate);
    this.#videoEl.removeEventListener("seeked", this.onSeek);
    document.removeEventListener("fullscreenchange", this.#onFullscreenChange);
  }

  /**
   * 视频播放时间更新时的回调，负责更新字幕和触发预翻译。
   */
  onTimeUpdate() {
    if (!this.#videoEl) return;
    const currentTimeMs = this.#videoEl.currentTime * 1000;

    let subtitleIndex = -1;
    // O(1) Fast-Path: 95%+ of playback time is within current subtitle or advances to immediately next
    if (
      this.#currentSubtitleIndex >= 0 &&
      this.#currentSubtitleIndex < this.#formattedSubtitles.length
    ) {
      const cur = this.#formattedSubtitles[this.#currentSubtitleIndex];
      if (currentTimeMs >= cur.start && currentTimeMs <= cur.end) {
        subtitleIndex = this.#currentSubtitleIndex;
      } else if (
        this.#currentSubtitleIndex + 1 < this.#formattedSubtitles.length &&
        currentTimeMs >= this.#formattedSubtitles[this.#currentSubtitleIndex + 1].start &&
        currentTimeMs <= this.#formattedSubtitles[this.#currentSubtitleIndex + 1].end
      ) {
        subtitleIndex = this.#currentSubtitleIndex + 1;
      }
    }

    if (subtitleIndex === -1) {
      subtitleIndex = this.#findSubtitleIndexForTime(currentTimeMs);
    }

    if (subtitleIndex !== this.#currentSubtitleIndex) {
      this.#currentSubtitleIndex = subtitleIndex;
      const subtitle =
        subtitleIndex !== -1 ? this.#formattedSubtitles[subtitleIndex] : null;
      this.#updateCaptionDisplay(subtitle);
    }

    this.#throttledTriggerTranslations(currentTimeMs);
  }

  /**
   * 用户拖动进度条后的回调。
   */
  onSeek() {
    this.#currentSubtitleIndex = -1;
    this.#throttledTriggerTranslations.cancel();
    this.onTimeUpdate();
  }

  /**
   * 根据时间（毫秒）查找对应的字幕索引。
   * @param {number} currentTimeMs
   * @returns {number} 找到的字幕索引，-1 表示没找到。
   */
  #findSubtitleIndexForTime(currentTimeMs) {
    // 使用二分查找 O(log n)，对长视频性能更优
    const subs = this.#formattedSubtitles;
    if (!subs.length) return -1;
    let lo = 0;
    let hi = subs.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const sub = subs[mid];
      if (currentTimeMs < sub.start) {
        hi = mid - 1;
      } else if (currentTimeMs > sub.end) {
        lo = mid + 1;
      } else {
        return mid; // 命中
      }
    }
    // 防御性边缘判定，兼容 YouTube 字幕轻微重叠或舍入边界
    if (lo < subs.length && currentTimeMs >= subs[lo].start && currentTimeMs <= subs[lo].end) {
      return lo;
    }
    if (hi >= 0 && currentTimeMs >= subs[hi].start && currentTimeMs <= subs[hi].end) {
      return hi;
    }
    return -1;
  }

  /**
   * 更新字幕窗口的显示内容。
   * @param {object | null} subtitle - 字幕对象，或 null 用于清空。
   */
  #updateCaptionDisplay(subtitle) {
    if (!this.#paperEl || !this.#captionWindowEl) return;

    if (this.#isAdPlaying) {
      this.#paperEl.style.display = "none";
      return;
    }

    if (subtitle) {
      // 创建带有单词标记的字幕内容（使用 DOM API，避免 TrustedHTML 违规）
      const p1 = document.createElement("p");
      p1.style.cssText = this.#setting.originStyle;
      const useVocab = this.#setting.aiVocabEnabled !== false ? subtitle.vocab : [];
      this.#appendWordsWithSpans(p1, subtitle.text, useVocab);

      const p2 = document.createElement("p");
      p2.style.cssText = this.#setting.translationStyle;
      p2.textContent = truncateWords(subtitle.translation) || "...";

      const isSameText = !subtitle.translation || subtitle.text?.trim() === subtitle.translation?.trim();

      if (this.#setting.isBilingual && !isSameText) {
        this.#captionWindowEl.replaceChildren(p1, p2);
      } else {
        this.#captionWindowEl.replaceChildren(p1);
      }

      this.#paperEl.style.display = "block";
    } else {
      this.#paperEl.style.display = "none";
    }
  }

  #appendWordsWithSpans(container, text, vocabList = []) {
    if (!text) return;
    
    const validVocab = (vocabList || []).filter(
      (item) => item && typeof item.word === "string" && item.word.trim().length > 0
    );

    if (validVocab.length === 0) {
      this.#appendDefaultWords(container, text);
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
        this.#appendDefaultWords(container, text.slice(lastIndex, match.index));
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
      this.#appendDefaultWords(container, text.slice(lastIndex));
    }
  }

  #appendDefaultWords(container, text) {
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

  /**
   * 提前翻译指定时间范围内的字幕。
   * @param {number} currentTimeMs
   */
  #triggerTranslations(currentTimeMs) {
    const { preTrans = 90, fromLang, toLang } = this.#setting;
    const isSameLanguage = fromLang && toLang && fromLang.split("-")[0].toLowerCase() === toLang.split("-")[0].toLowerCase();
    if (isSameLanguage) {
      return;
    }

    const lookAheadMs = preTrans * 1000;
    const now = Date.now();
    const cooldownMs = 15000; // 冷却时间 15 秒，避免频繁重复请求失败的接口

    for (const sub of this.#formattedSubtitles) {
      const isCurrent = sub.start <= currentTimeMs && sub.end >= currentTimeMs;
      const isUpcoming =
        sub.start > currentTimeMs && sub.start <= currentTimeMs + lookAheadMs;
      
      // 检查冷却时间
      const isCoolingDown = sub.lastTranslateTime && (now - sub.lastTranslateTime < cooldownMs);
      
      // 如果没有翻译或已被标记可重试，且没有正在翻译中，且不在冷却中
      const needsTranslation = (!sub.translation || sub.retryable) && !sub.isTranslating && !isCoolingDown;

      if ((isCurrent || isUpcoming) && needsTranslation) {
        this.#translateAndStore(sub);
      }
    }
  }

  /**
   * 执行单个字幕的翻译并更新其状态。
   * @param {object} subtitle - 需要翻译的字幕对象。
   */
  async #translateAndStore(subtitle) {
    // 1. 如果已有非失败的官方或缓存翻译，直接跳过
    if (subtitle.translation && !subtitle.translation.includes("[Translation failed]")) {
      return;
    }

    // 2. 如果源语言和目标语言是同种语言，直接复用，不发起网络请求
    const { fromLang, toLang, apiSetting } = this.#setting;
    const isSameLanguage = fromLang && toLang && fromLang.split("-")[0].toLowerCase() === toLang.split("-")[0].toLowerCase();
    if (isSameLanguage) {
      subtitle.translation = subtitle.text;
      subtitle.isTranslating = false;
      subtitle.retryable = false;
      return;
    }

    subtitle.isTranslating = true;
    subtitle.lastTranslateTime = Date.now(); // 记录本次尝试翻译的时间戳以进行冷却控制
    try {
      let trText = "";
      let vocab = [];
      const res = await apiTranslate({
        text: subtitle.text,
        fromLang,
        toLang,
        apiSetting,
      });
      trText = res?.trText;
      vocab = res?.vocab || [];

      if (!trText) {
        throw new Error("Empty translation result");
      }
      subtitle.translation = trText;
      subtitle.vocab = vocab;
      subtitle.retryable = false; // 成功后清除重试标记
      subtitle.retryCount = 0; // 重置重试次数
    } catch (error) {
      logger.info("Translation failed for:", subtitle.text, error);
      subtitle.retryCount = (subtitle.retryCount || 0) + 1;
      
      if (subtitle.retryCount >= 3) {
        subtitle.translation = "[Translation failed]";
        subtitle.retryable = false; // 达到最大重试次数，不再自动重试
      } else {
        subtitle.translation = `[Translation failed] (Retrying ${subtitle.retryCount}/3...)`;
        subtitle.retryable = true; // 允许冷却后重试
      }
    } finally {
      subtitle.isTranslating = false;

      const currentSubtitleIndexNow = this.#findSubtitleIndexForTime(
        this.#videoEl.currentTime * 1000
      );
      if (this.#formattedSubtitles[currentSubtitleIndexNow] === subtitle) {
        this.#updateCaptionDisplay(subtitle);
      }
      
      // 通知外部组件字幕已更新
      if (this.onSubtitleUpdate) {
        this.onSubtitleUpdate(this.#formattedSubtitles);
      }
    }
  }

  /**
   * 按时间范围替换/更新字幕
   * @param {Array<object>} newSubtitlesChunk - 新的字幕数据块
   * @param {number} startTime - 该块的起始时间 (ms)
   * @param {number} endTime - 该块的结束时间 (ms)
   */
  replaceSubtitlesRange(newSubtitlesChunk, startTime, endTime) {
    if (!newSubtitlesChunk || newSubtitlesChunk.length === 0) {
      return;
    }

    logger.info(
      `Bilingual Subtitle Manager: Replacing subtitles in range [${startTime}, ${endTime}] with ${newSubtitlesChunk.length} new items...`
    );

    // 剔除旧范围内重叠的字幕（带 100ms 容差）
    this.#formattedSubtitles = this.#formattedSubtitles.filter(
      (sub) => sub.end < startTime - 100 || sub.start > endTime + 100
    );

    this.#formattedSubtitles.push(...newSubtitlesChunk);
    this.#formattedSubtitles.sort((a, b) => a.start - b.start);
    this.#formattedSubtitles = this.#formattedSubtitles.filter((sub, idx, arr) => {
      if (idx === 0) return true;
      const prev = arr[idx - 1];
      return !(sub.start === prev.start && sub.text === prev.text);
    });

    this.#currentSubtitleIndex = -1;
    this.onTimeUpdate();

    // 通知外部组件字幕已更新
    if (this.onSubtitleUpdate) {
      this.onSubtitleUpdate(this.#formattedSubtitles);
    }
  }

  /**
   * 追加新的字幕
   * @param {Array<object>} newSubtitlesChunk - 新的、要追加的字幕数据块。
   */
  appendSubtitles(newSubtitlesChunk) {
    if (!newSubtitlesChunk || newSubtitlesChunk.length === 0) {
      return;
    }

    logger.info(
      `Bilingual Subtitle Manager: Appending ${newSubtitlesChunk.length} new subtitles...`
    );

    this.#formattedSubtitles.push(...newSubtitlesChunk);
    this.#formattedSubtitles.sort((a, b) => a.start - b.start);
    this.#formattedSubtitles = this.#formattedSubtitles.filter((sub, idx, arr) => {
      if (idx === 0) return true;
      const prev = arr[idx - 1];
      return !(sub.start === prev.start && sub.text === prev.text);
    });
    this.#currentSubtitleIndex = -1;
    this.onTimeUpdate();
    
    // 通知外部组件字幕已更新
    if (this.onSubtitleUpdate) {
      this.onSubtitleUpdate(this.#formattedSubtitles);
    }
  }

  /**
   * 全量更新/重置字幕数据（例如匹配到官方翻译轨道时直接注入）
   * @param {Array<object>} newSubtitles 
   */
  updateFormattedSubtitles(newSubtitles) {
    if (!newSubtitles || newSubtitles.length === 0) return;
    this.#formattedSubtitles = newSubtitles;
    this.#currentSubtitleIndex = -1;
    this.onTimeUpdate();
    if (this.onSubtitleUpdate) {
      this.onSubtitleUpdate(this.#formattedSubtitles);
    }
  }

  updateSetting(obj) {
    const isApiChanged = obj.apiSlug !== undefined && obj.apiSlug !== this.#setting.apiSlug;
    this.#setting = { ...this.#setting, ...obj };
    
    if (isApiChanged) {
      logger.info("Bilingual Subtitle Manager: API slug changed, resetting failed translations...");
      this.#formattedSubtitles.forEach(sub => {
        // 如果是失败或者带有错误提示的字幕，彻底重置翻译状态，以便新引擎能重新尝试
        if (sub.retryable || sub.translation?.includes("[Translation failed]") || sub.retryCount > 0) {
          sub.translation = "";
          sub.retryable = false;
          sub.retryCount = 0;
          sub.lastTranslateTime = 0;
          sub.isTranslating = false;
        }
      });
    }

    if (this.#videoEl) {
      const currentTimeMs = this.#videoEl.currentTime * 1000;
      const subtitleIndex = this.#findSubtitleIndexForTime(currentTimeMs);
      const subtitle = subtitleIndex !== -1 ? this.#formattedSubtitles[subtitleIndex] : null;
      this.#updateCaptionDisplay(subtitle);
      
      // 如果 API 更改了，立即重新评估并尝试翻译当前和临近的字幕
      if (isApiChanged) {
        this.onTimeUpdate();
      }
    }
  }

  // 获取当前字幕的开始时间（复用二分查找，O(log n)）
  #getCurrentSubtitleStartTime() {
    const currentTimeMs = this.#videoEl.currentTime * 1000;
    const idx = this.#findSubtitleIndexForTime(currentTimeMs);
    return idx !== -1 ? this.#formattedSubtitles[idx].start : currentTimeMs;
  }
}
