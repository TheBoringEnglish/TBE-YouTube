import React, { useState, useEffect, useMemo, useCallback } from "react";
import ReactDOM from "react-dom/client";
import "./popup.css";
import { fetchUserInfoWithToken } from "./apis/theboringenglish";
import { apiTranslate } from "./apis/index";
import { 
  getSettingWithDefault, 
  putSetting 
} from "./libs/storage";
import { 
  API_SPE_TYPES,
  DEFAULT_API_LIST,
  OPT_TRANS_GOOGLE,
  OPT_LANGS_TO,
} from "./config/api";
import { newI18n } from "./config/i18n";

const SUBTITLE_SIZE_PRESETS = [
  {
    id: "standard",
    labelZh: "标准",
    labelEn: "Standard",
    origin: "font-size: clamp(1.1rem, 2.2cqw, 2.8rem); font-weight: 600; margin: 0; padding-bottom: 2px;",
    trans: "font-size: clamp(0.95rem, 1.8cqw, 2.4rem); color: #fde68a; margin: 0;",
  },
  {
    id: "large",
    labelZh: "大号",
    labelEn: "Large",
    origin: "font-size: clamp(1.3rem, 2.6cqw, 3.3rem); font-weight: 700; margin: 0; padding-bottom: 3px;",
    trans: "font-size: clamp(1.1rem, 2.1cqw, 2.8rem); color: #fde68a; margin: 0;",
  },
  {
    id: "cinema",
    labelZh: "影院",
    labelEn: "Cinema",
    origin: "font-size: clamp(1.5rem, 3.0cqw, 3.8rem); font-weight: 800; margin: 0; padding-bottom: 4px;",
    trans: "font-size: clamp(1.25rem, 2.4cqw, 3.2rem); color: #f59e0b; margin: 0;",
  },
];

const detectPresetId = (originStyle = "") => {
  if (originStyle.includes("3.0cqw") || originStyle.includes("1.5rem")) return "cinema";
  if (originStyle.includes("2.6cqw") || originStyle.includes("1.3rem")) return "large";
  return "standard";
};

const getBrowserLangForI18n = () => {
  try {
    const lang = navigator.language || navigator.languages?.[0] || "zh";
    if (lang.startsWith("zh-TW") || lang.startsWith("zh-HK")) return "zh_TW";
    if (lang.startsWith("zh")) return "zh";
    if (lang.startsWith("ja")) return "ja";
    if (lang.startsWith("ko")) return "ko";
    if (lang.startsWith("fr")) return "fr";
    if (lang.startsWith("de")) return "de";
    if (lang.startsWith("es")) return "es";
    if (lang.startsWith("pt")) return "pt";
    if (lang.startsWith("it")) return "it";
    if (lang.startsWith("ru")) return "ru";
    if (lang.startsWith("vi")) return "vi";
    if (lang.startsWith("th")) return "th";
    if (lang.startsWith("id")) return "id";
    if (lang.startsWith("tr")) return "tr";
    if (lang.startsWith("ar")) return "ar";
    if (lang.startsWith("hi")) return "hi";
    if (lang.startsWith("nl")) return "nl";
    if (lang.startsWith("pl")) return "pl";
    if (lang.startsWith("uk")) return "uk";
    return "en";
  } catch {
    return "en";
  }
};

const getBrowserLang = () => {
  try {
    const lang = navigator.language || navigator.languages?.[0] || "en";
    const exactMatch = OPT_LANGS_TO.find(([code]) => code === lang);
    if (exactMatch) return exactMatch[0];
    const prefixMatch = OPT_LANGS_TO.find(([code]) => code.startsWith(lang.slice(0, 2)));
    if (prefixMatch) return prefixMatch[0];
    return "zh-CN";
  } catch {
    return "zh-CN";
  }
};

const TRANS_CATEGORIES = {
  free: { types: new Set(["Google", "Volcengine", "Microsoft"]) },
  ai: { types: new Set(["OpenAI", "Gemini"]) },
};

const ENGINE_DISPLAY_NAMES = {
  Google: { zh: "Google 翻译（推荐）", en: "Google Translate (Recommended)" },
  Volcengine: { zh: "火山翻译（备选免费）", en: "Volcengine Translate (Free)" },
  Microsoft: { zh: "Microsoft（异常时自动回退）", en: "Microsoft (Auto-fallback)" },
  Gemini: { zh: "Gemini AI", en: "Gemini AI" },
  OpenAI: { zh: "OpenAI / 兼容接口", en: "OpenAI / Compatible" },
};

const needsApiKey = (apiType) => new Set(["OpenAI", "Gemini"]).has(apiType);
const needsModel = (apiType) => apiType === "OpenAI" || apiType === "Gemini";
const needsUrl = (apiType) => new Set(["OpenAI", "Gemini"]).has(apiType);

const LANG_DISPLAY = {
  "zh-CN": { zh: "简体中文", zh_TW: "簡體中文", en: "Simplified Chinese", ja: "簡体字中国語", ko: "중국어 간체", fr: "Chinois simplifié", de: "Vereinfachtes Chinesisch", es: "Chino simplificado", pt: "Chinês simplificado", it: "Cinese semplificato", ru: "Упрощённый китайский", vi: "Tiếng Trung giản thể" },
  "zh-TW": { zh: "繁体中文", zh_TW: "繁體中文", en: "Traditional Chinese", ja: "繁体字中国語", ko: "중국어 번체", fr: "Chinois traditionnel", de: "Traditionelles Chinesisch", es: "Chino tradicional", pt: "Chinês tradicional", it: "Cinese tradizionale", ru: "Традиционный китайский", vi: "Tiếng Trung phồn thể" },
  "en": { zh: "英语", zh_TW: "英語", en: "English", ja: "英語", ko: "영어", fr: "Anglais", de: "Englisch", es: "Inglés", pt: "Inglês", it: "Inglese", ru: "Английский", vi: "Tiếng Anh" },
  "ja": { zh: "日语", zh_TW: "日語", en: "Japanese", ja: "日本語", ko: "일본어", fr: "Japonais", de: "Japanisch", es: "Japonés", pt: "Japonês", it: "Giapponese", ru: "Японский", vi: "Tiếng Nhật" },
  "ko": { zh: "韩语", zh_TW: "韓語", en: "Korean", ja: "韓国語", ko: "한국어", fr: "Coréen", de: "Koreanisch", es: "Coreano", pt: "Coreano", it: "Coreano", ru: "Корейский", vi: "Tiếng Hàn" },
  "fr": { zh: "法语", zh_TW: "法語", en: "French", ja: "フランス語", ko: "프랑스어", fr: "Français", de: "Französisch", es: "Francés", pt: "Francês", it: "Francese", ru: "Французский", vi: "Tiếng Pháp" },
  "de": { zh: "德语", zh_TW: "德語", en: "German", ja: "ドイツ語", ko: "독일어", fr: "Allemand", de: "Deutsch", es: "Alemán", pt: "Alemão", it: "Tedesco", ru: "Немецкий", vi: "Tiếng Đức" },
  "es": { zh: "西班牙语", zh_TW: "西班牙語", en: "Spanish", ja: "スペイン語", ko: "스페인어", fr: "Espagnol", de: "Spanisch", es: "Español", pt: "Espanhol", it: "Spagnolo", ru: "Испанский", vi: "Tiếng Tây Ban Nha" },
  "pt": { zh: "葡萄牙语", zh_TW: "葡萄牙語", en: "Portuguese", ja: "ポルトガル語", ko: "포르투갈어", fr: "Portugais", de: "Portugiesisch", es: "Portugués", pt: "Português", it: "Portoghese", ru: "Португальский", vi: "Tiếng Bồ Đào Nha" },
  "it": { zh: "意大利语", zh_TW: "義大利語", en: "Italian", ja: "イタリア語", ko: "이탈리아어", fr: "Italien", de: "Italienisch", es: "Italiano", pt: "Italiano", it: "Italiano", ru: "Итальянский", vi: "Tiếng Ý" },
  "ru": { zh: "俄语", zh_TW: "俄語", en: "Russian", ja: "ロシア語", ko: "러시아어", fr: "Russe", de: "Russisch", es: "Ruso", pt: "Russo", it: "Russo", ru: "Русский", vi: "Tiếng Nga" },
  "vi": { zh: "越南语", zh_TW: "越南語", en: "Vietnamese", ja: "ベトナム語", ko: "베트남어", fr: "Vietnamien", de: "Vietnamesisch", es: "Vietnamita", pt: "Vietnamita", it: "Vietnamita", ru: "Вьетнамский", vi: "Tiếng Việt" },
  "th": { zh: "泰语", zh_TW: "泰語", en: "Thai", ja: "タイ語", ko: "태국어", fr: "Thaï", de: "Thailändisch", es: "Tailandés", pt: "Tailandês", it: "Tailandese", ru: "Тайский", vi: "Tiếng Thái", th: "ไทย" },
  "id": { zh: "印度尼西亚语", zh_TW: "印尼語", en: "Indonesian", ja: "インドネシア語", ko: "인도네시아어", fr: "Indonésien", de: "Indonesisch", es: "Indonesio", pt: "Indonésio", it: "Indonesiano", ru: "Индонезийский", vi: "Tiếng Indonesia", id: "Bahasa Indonesia" },
  "tr": { zh: "土耳其语", zh_TW: "土耳其語", en: "Turkish", ja: "トルコ語", ko: "터키어", fr: "Turc", de: "Türkisch", es: "Turco", pt: "Turco", it: "Turco", ru: "Турецкий", vi: "Tiếng Thổ Nhĩ Kỳ", tr: "Türkçe" },
  "ar": { zh: "阿拉伯语", zh_TW: "阿拉伯語", en: "Arabic", ja: "アラビア語", ko: "아랍어", fr: "Arabe", de: "Arabisch", es: "Árabe", pt: "Árabe", it: "Arabo", ru: "Арабский", vi: "Tiếng Ả Rập", ar: "العربية" },
  "hi": { zh: "印地语", zh_TW: "印地語", en: "Hindi", ja: "ヒンディー語", ko: "힌디어", fr: "Hindi", de: "Hindi", es: "Hindi", pt: "Hindi", it: "Hindi", ru: "Хинди", vi: "Tiếng Hindi", hi: "हिन्दी" },
  "nl": { zh: "荷兰语", zh_TW: "荷蘭語", en: "Dutch", ja: "オランダ語", ko: "네덜란드어", fr: "Néerlandais", de: "Niederländisch", es: "Neerlandés", pt: "Holandês", it: "Olandese", ru: "Нидерландский", vi: "Tiếng Hà Lan", nl: "Nederlands" },
  "pl": { zh: "波兰语", zh_TW: "波蘭語", en: "Polish", ja: "ポーランド語", ko: "폴란드어", fr: "Polonais", de: "Polnisch", es: "Polaco", pt: "Polonês", it: "Polacco", ru: "Польский", vi: "Tiếng Ba Lan", pl: "Polski" },
  "uk": { zh: "乌克兰语", zh_TW: "烏克蘭語", en: "Ukrainian", ja: "ウクライナ語", ko: "우크라이나어", fr: "Ukrainien", de: "Ukrainisch", es: "Ucraniano", pt: "Ucraniano", it: "Ucraíno", ru: "Украинский", vi: "Tiếng Ukraina", uk: "Українська" },
};

const LANG_NATIVE_NAMES = {
  "zh-CN": "简体中文",
  "zh-TW": "繁體中文",
  "en": "English",
  "ja": "日本語",
  "ko": "한국어",
  "fr": "Français",
  "de": "Deutsch",
  "es": "Español",
  "pt": "Português",
  "it": "Italiano",
  "ru": "Русский",
  "vi": "Tiếng Việt",
  "th": "ไทย",
  "id": "Bahasa Indonesia",
  "tr": "Türkçe",
  "ar": "العربية",
  "hi": "हिन्दी",
  "nl": "Nederlands",
  "pl": "Polski",
  "uk": "Українська",
};

function StatusDot({ status }) {
  return <span className={`status-dot ${status || "ok"}`} />;
}

function App() {
  const [loading, setLoading] = useState(true);
  const [apis, setApis] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState(OPT_TRANS_GOOGLE);
  const [targetLang, setTargetLang] = useState(getBrowserLang());
  const [isSaved, setIsSaved] = useState(false);
  const [activeSection, setActiveSection] = useState("translation");
  const [subEnabled, setSubEnabled] = useState(true);
  const [aiVocabEnabled, setAiVocabEnabled] = useState(true);
  const [subtitleSize, setSubtitleSize] = useState("standard");
  const [uiLang, setUiLang] = useState(getBrowserLangForI18n());
  const [showApiKey, setShowApiKey] = useState(false);
  const [showSyncToken, setShowSyncToken] = useState(false);
  const [testingEngine, setTestingEngine] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // 已绑定的主站配置
  const [syncConfig, setSyncConfig] = useState({
    serverUrl: "https://www.theboringenglish.com",
    username: "",
    token: "",
    isConnected: false,
  });

  // 检测相关状态
  const [detectedSession, setDetectedSession] = useState(null);
  const [detectedSessions, setDetectedSessions] = useState([]);
  const [detecting, setDetecting] = useState(false);
  const [syncStatus, setSyncStatus] = useState({ type: "", message: "" });
  const [syncLoading, setSyncLoading] = useState(false);

  // 输入框状态
  const [tokenInput, setTokenInput] = useState("");
  const [serverUrlInput, setServerUrlInput] = useState("https://www.theboringenglish.com");

  const i18n = useMemo(() => newI18n(uiLang), [uiLang]);
  const isZh = uiLang === "zh" || uiLang === "zh_TW";

  // 检测是否以完整标签页（Options / ?mode=tab）打开，动态居中布局
  useEffect(() => {
    const isTab =
      window.location.search.includes("mode=tab") ||
      window.innerWidth > 520;
    if (isTab) {
      document.body.classList.add("tab-mode");
    }
    return () => document.body.classList.remove("tab-mode");
  }, []);

  const LANG_MAP = {
    "zh-CN": "zh", "zh-TW": "zh_TW", "en": "en", "ja": "ja",
    "ko": "ko", "fr": "fr", "de": "de", "es": "es",
    "pt": "pt", "it": "it", "ru": "ru", "vi": "vi",
    "th": "th", "id": "id", "tr": "tr", "ar": "ar",
    "hi": "hi", "nl": "nl", "pl": "pl", "uk": "uk",
  };

  useEffect(() => {
    async function init() {
      try {
        const setting = await getSettingWithDefault();
        const allApis = (setting.transApis || DEFAULT_API_LIST).map(api => {
          if (api.apiSlug === "Gemini" && (api.model === "gemini-2.5-flash" || api.model === "gemini-3.1-flash-lite" || api.model === "gemini-2.0-flash")) {
            return { ...api, model: "gemini-3.5-flash-lite" };
          }
          return api;
        });

        const subtitleSet = setting.subtitleSetting || {};

        setApis(allApis);
        setSelectedSlug(subtitleSet.apiSlug || OPT_TRANS_GOOGLE);
        setTargetLang(subtitleSet.toLang || getBrowserLang());
        setSubEnabled(subtitleSet.enabled !== false);
        setAiVocabEnabled(subtitleSet.aiVocabEnabled !== false);
        setSubtitleSize(detectPresetId(subtitleSet.originStyle));

        const resolvedToLang = subtitleSet.toLang || getBrowserLang();
        const mappedFromTarget = LANG_MAP[resolvedToLang];
        setUiLang(mappedFromTarget || setting.uiLang || getBrowserLangForI18n());

        if (typeof chrome !== "undefined" && chrome.storage) {
          chrome.storage.local.get(["theboringenglish_sync_config"], (result) => {
            if (result.theboringenglish_sync_config) {
              const cfg = result.theboringenglish_sync_config;
              setSyncConfig(prev => ({ ...prev, ...cfg }));
              setServerUrlInput(cfg.serverUrl || "https://www.theboringenglish.com");
              if (cfg.token) setTokenInput(cfg.token);
            }
          });
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  // 执行一次性检测
  const performLoginDetection = useCallback(async () => {
    if (typeof chrome === "undefined" || !chrome.tabs || !chrome.scripting) return;
    setDetecting(true);
    setDetectedSession(null);
    setDetectedSessions([]);
    try {
      const tabs = await new Promise((resolve) => {
        chrome.tabs.query({ url: ["*://*.theboringenglish.com/*", "*://localhost/*", "*://localhost:*/*", "*://127.0.0.1:*/*"] }, (res) => {
          if (chrome.runtime.lastError) {
            console.log("tabs.query status:", chrome.runtime.lastError.message);
            resolve([]);
          } else {
            resolve(res || []);
          }
        });
      });

      if (!tabs || tabs.length === 0) {
        setDetecting(false);
        return;
      }

      const sessions = [];
      for (const tab of tabs) {
        const results = await new Promise((resolve) => {
          chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: () => {
              let username = "";
              try {
                const userJson = localStorage.getItem("tbe_user");
                if (userJson) {
                  const userObj = JSON.parse(userJson);
                  username = userObj.username || "";
                }
              } catch (e) {}
              return {
                token: localStorage.getItem("tbe_token"),
                username: username,
                serverUrl: window.location.origin,
              };
            },
          }, (res) => {
            if (chrome.runtime.lastError) {
              console.log("executeScript status:", chrome.runtime.lastError.message);
              resolve(null);
            } else {
              resolve(res);
            }
          });
        });

        const data = results?.[0]?.result;
        if (data?.token) {
          const sess = {
            token: data.token,
            username: data.username || "TheBoringEnglish User",
            serverUrl: data.serverUrl || "https://www.theboringenglish.com"
          };
          if (!sessions.some(s => s.token === sess.token && s.serverUrl === sess.serverUrl)) {
            sessions.push(sess);
          }
        }
      }

      setDetectedSessions(sessions);
      if (sessions.length > 0) {
        setDetectedSession(sessions[0]);
      }
    } catch (e) {
      console.error("Login detection error:", e);
    } finally {
      setDetecting(false);
    }
  }, []);

  // 进入 Sync 且未绑定时触发检测
  useEffect(() => {
    if (activeSection === "sync" && !syncConfig.isConnected) {
      performLoginDetection();
    }
  }, [activeSection, syncConfig.isConnected, performLoginDetection]);

  // 点击自动关联一键连接
  const handleAutoConnectClick = async () => {
    if (!detectedSession) return;
    setSyncLoading(true);
    setSyncStatus({ type: "info", message: i18n("verifying") });
    try {
      const { serverUrl, token } = detectedSession;
      const result = await fetchUserInfoWithToken(serverUrl, token.trim());
      const username = result.username || result.email || detectedSession.username;
      
      const newConfig = {
        serverUrl,
        username,
        token: token.trim(),
        isConnected: true
      };

      if (typeof chrome !== "undefined" && chrome.storage) {
        await new Promise((resolve) => {
          chrome.storage.local.set({ "theboringenglish_sync_config": newConfig }, resolve);
        });
      }

      setSyncConfig(newConfig);
      setSyncStatus({ type: "success", message: i18n("connect_success") + username });
    } catch (err) {
      setSyncStatus({ type: "error", message: err.message || i18n("connect_fail") });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleManualConnect = async () => {
    if (!serverUrlInput || !tokenInput) {
      setSyncStatus({ type: "error", message: i18n("fill_all_fields") });
      return;
    }
    setSyncLoading(true);
    setSyncStatus({ type: "info", message: i18n("verifying") });
    try {
      const serverUrl = serverUrlInput.replace(/\/$/, "");
      const result = await fetchUserInfoWithToken(serverUrl, tokenInput.trim());
      const username = result.username || result.email || "TheBoringEnglish User";
      const newConfig = { serverUrl, username, token: tokenInput.trim(), isConnected: true };

      if (typeof chrome !== "undefined" && chrome.storage) {
        await new Promise((resolve) => {
          chrome.storage.local.set({ "theboringenglish_sync_config": newConfig }, resolve);
        });
      }

      setSyncConfig(newConfig);
      setSyncStatus({ type: "success", message: i18n("connect_success") + username });
    } catch (err) {
      setSyncStatus({ type: "error", message: err.message || i18n("connect_fail") });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleDisconnect = async () => {
    const cleared = { serverUrl: "https://www.theboringenglish.com", username: "", token: "", isConnected: false };
    if (typeof chrome !== "undefined" && chrome.storage) {
      await new Promise((resolve) => {
        chrome.storage.local.remove(["theboringenglish_sync_config"], resolve);
      });
    }
    setSyncConfig(cleared);
    setTokenInput("");
    setDetectedSession(null);
    setSyncStatus({ type: "", message: "" });
    setTimeout(() => {
      performLoginDetection();
    }, 100);
  };

  const updateApiField = (slug, key, value) => {
    setApis(prev => prev.map(a => a.apiSlug === slug ? { ...a, [key]: value } : a));
  };

  const getApiBySlug = (slug) => apis.find(a => a.apiSlug === slug);

  const handleToggleEnabled = async (nextEnabled) => {
    setSubEnabled(nextEnabled);
    try {
      const setting = await getSettingWithDefault();
      await putSetting({
        subtitleSetting: {
          ...setting.subtitleSetting,
          enabled: nextEnabled,
        },
      });
    } catch (err) {
      console.error("Failed to toggle enabled:", err);
    }
  };

  const handleTestEngine = async () => {
    const apiSetting = getApiBySlug(selectedSlug);
    if (!apiSetting) return;
    if (needsApiKey(selectedSlug) && !apiSetting.key?.trim()) {
      setTestResult({ ok: false, message: isZh ? "请先填写 API Key" : "Please enter API Key first" });
      return;
    }
    setTestingEngine(true);
    setTestResult(null);
    const t0 = performance.now();
    try {
      const res = await apiTranslate({
        text: "Hello, world!",
        fromLang: "en",
        toLang: targetLang || "zh-CN",
        apiSetting,
        useCache: false,
        usePool: false,
        allowFallback: false,
      });
      const ms = Math.round(performance.now() - t0);
      if (res?.trText) {
        setTestResult({ ok: true, message: `${ms}ms · ${res.trText}` });
      } else {
        setTestResult({
          ok: false,
          message: res?.error || (isZh ? "接口无响应或返回为空" : "Empty response from service"),
        });
      }
    } catch (err) {
      setTestResult({ ok: false, message: err?.message || String(err) });
    } finally {
      setTestingEngine(false);
    }
  };

  const saveSettings = async () => {
    try {
      const setting = await getSettingWithDefault();
      const isAI = API_SPE_TYPES.ai.has(selectedSlug);
      const chosenPreset =
        SUBTITLE_SIZE_PRESETS.find((p) => p.id === subtitleSize) ||
        SUBTITLE_SIZE_PRESETS[0];

      const newSubtitleSetting = {
        ...setting.subtitleSetting,
        enabled: subEnabled,
        apiSlug: selectedSlug,
        segSlug: isAI ? selectedSlug : "-",
        isAISegment: isAI,
        toLang: targetLang,
        aiVocabEnabled: aiVocabEnabled,
        originStyle: chosenPreset.origin,
        translationStyle: chosenPreset.trans,
      };

      const mappedUiLang = LANG_MAP[targetLang] || "en";

      await putSetting({ transApis: apis, subtitleSetting: newSubtitleSetting, uiLang: mappedUiLang });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    } catch (err) {
      console.error("Failed to save:", err);
    }
  };

  if (loading) {
    return (
      <div className="glow-container" style={{ height: 480, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  const selectedApi = getApiBySlug(selectedSlug);
  const isAiEngine = API_SPE_TYPES.ai.has(selectedSlug);

  const catLabel = {
    free: uiLang === "ja" ? "🆓 無料翻訳エンジン"
        : uiLang === "ko" ? "🆓 무료 번역 엔진"
        : isZh ? "🆓 免费翻译引擎"
        : "🆓 Free Translation",
    ai: uiLang === "ja" ? "🤖 AI 大規模モデル"
      : uiLang === "ko" ? "🤖 AI 대형 모델"
      : isZh ? "🤖 AI 大模型"
      : "🤖 AI Models",
  };

  return (
    <div className="glow-container">
      {/* Header */}
      <header className="header animate">
        <div className="logo-badge">
          <span className="logo-mark">TBE</span>
          <h1 className="logo-text">TheBoringEnglish</h1>
        </div>
        <p className="subtitle">{i18n("popup_subtitle")}</p>
        {typeof chrome !== "undefined" && chrome.tabs && (
          <div className="header-actions">
            {window.location.protocol === "chrome-extension:" && !window.location.search.includes("mode=tab") && (
              <button
                className="icon-action-btn"
                onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?mode=tab") })}
                title={i18n("open_in_tab")}
              >
                ↗
              </button>
            )}
            {window.location.protocol === "chrome-extension:" && (window.location.search.includes("mode=tab") || !window.location.pathname.includes("popup.html")) && (
              <button
                className="icon-action-btn"
                onClick={() => window.close()}
                title={isZh ? "关闭当前页面" : "Close current page"}
              >
                ✕
              </button>
            )}
          </div>
        )}
      </header>

      {/* Tab Navigation */}
      <nav className="glass-nav">
        <button
          className={`nav-item ${activeSection === "translation" ? "active" : ""}`}
          onClick={() => setActiveSection("translation")}
        >
          <span className="icon">🌐</span> {i18n("tab_translate")}
        </button>
        <button
          className={`nav-item ${activeSection === "sync" ? "active" : ""}`}
          onClick={() => setActiveSection("sync")}
        >
          <span className="icon">{syncConfig.isConnected ? "✅" : "🔗"}</span> {i18n("tab_sync")}
        </button>
        <button
          className={`nav-item ${activeSection === "about" ? "active" : ""}`}
          onClick={() => setActiveSection("about")}
        >
          <span className="icon">📖</span> {i18n("tab_about")}
        </button>
      </nav>

      {/* ===== Translation Settings ===== */}
      {activeSection === "translation" && (
        <section className="config-card animate">
          {/* 插件全局主开关 Hero 卡片 */}
          <div className={`hero-switch-card ${subEnabled ? "" : "disabled"}`}>
            <div className="hero-switch-info">
              <div className="hero-switch-title">
                <span>⚡</span> {i18n("enable_plugin")}
              </div>
              <div className="hero-switch-desc">
                {subEnabled ? i18n("enable_plugin_active") : i18n("enable_plugin_disabled")}
              </div>
            </div>
            <label className="switch-control">
              <input
                type="checkbox"
                checked={subEnabled}
                onChange={(e) => handleToggleEnabled(e.target.checked)}
              />
              <span className={`switch-track ${subEnabled ? "active" : ""}`}>
                <span className={`switch-thumb ${subEnabled ? "active" : ""}`} />
              </span>
            </label>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "11px", opacity: subEnabled ? 1 : 0.4, pointerEvents: subEnabled ? "auto" : "none", transition: "opacity 0.2s" }}>
            {/* 目标语言 */}
            <div className="form-group">
              <label className="form-label">{i18n("target_lang")}</label>
              <select
                className="input-field"
                value={targetLang}
                onChange={(e) => {
                  const val = e.target.value;
                  setTargetLang(val);
                  const mapped = LANG_MAP[val] || "en";
                  setUiLang(mapped);
                }}
              >
                {OPT_LANGS_TO.map(([code, name]) => {
                  const translated = LANG_DISPLAY[code]?.[uiLang] || name;
                  const native = LANG_NATIVE_NAMES[code];
                  const displayName = (native && translated !== native)
                    ? `${translated} (${native})`
                    : translated;
                  return (
                    <option key={code} value={code}>
                      {displayName}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* 翻译引擎 + 状态 + 连通性测试 */}
            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label">{i18n("translate_service")}</label>
                <div className="engine-status-actions">
                  <div className="status-pill">
                    <StatusDot status={needsApiKey(selectedSlug) && !selectedApi?.key ? "warn" : "ok"} />
                    <span>
                      {needsApiKey(selectedSlug) && !selectedApi?.key
                        ? i18n("api_key_required")
                        : i18n("service_ready")}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="test-engine-btn"
                    onClick={handleTestEngine}
                    disabled={testingEngine}
                  >
                    {testingEngine ? (isZh ? "测试中…" : "Testing…") : (isZh ? "测试" : "Test")}
                  </button>
                </div>
              </div>
              <select
                className="input-field"
                value={selectedSlug}
                onChange={(e) => {
                  setSelectedSlug(e.target.value);
                  setTestResult(null);
                }}
              >
                {Object.entries(TRANS_CATEGORIES).map(([key, cat]) => {
                  const items = apis.filter(a => cat.types.has(a.apiType));
                  if (items.length === 0) return null;
                  return (
                    <optgroup key={key} label={catLabel[key]}>
                      {items.map(api => {
                        const labelInfo = ENGINE_DISPLAY_NAMES[api.apiSlug];
                        const displayName = labelInfo ? (isZh ? labelInfo.zh : labelInfo.en) : (api.name || api.apiType);
                        return (
                          <option key={api.apiSlug} value={api.apiSlug}>
                            {displayName}
                          </option>
                        );
                      })}
                    </optgroup>
                  );
                })}
              </select>
              {testResult && (
                <div className={`test-result-pill ${testResult.ok ? "ok" : "err"}`}>
                  <span>{testResult.ok ? "✓" : "✕"}</span>
                  <span className="test-result-text">{testResult.message}</span>
                </div>
              )}
            </div>

            {/* API Key / Model / Endpoint 配置 */}
            {needsApiKey(selectedSlug) && selectedApi && (
              <div className="credentials-card animate-in">
                <div className="form-group">
                  <label className="form-label">API Key</label>
                  <div className="input-wrap">
                    <input
                      type={showApiKey ? "text" : "password"}
                      className="input-field"
                      placeholder={`Enter your ${selectedSlug} API key`}
                      value={selectedApi.key || ""}
                      onChange={(e) => updateApiField(selectedSlug, "key", e.target.value)}
                    />
                    <button
                      type="button"
                      className="input-eye-btn"
                      onClick={() => setShowApiKey((v) => !v)}
                      title={showApiKey ? "Hide" : "Show"}
                    >
                      {showApiKey ? "🙈" : "👁"}
                    </button>
                  </div>
                </div>

                {needsModel(selectedApi.apiType) && (
                  <div className="form-group">
                    <label className="form-label">{i18n("model_label")}</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder={selectedApi.apiType === "OpenAI" ? "gpt-4o-mini" : "gemini-3.5-flash-lite"}
                      value={selectedApi.model || ""}
                      onChange={(e) => updateApiField(selectedSlug, "model", e.target.value)}
                    />
                  </div>
                )}

                {needsUrl(selectedApi.apiType) && (
                  <div className="form-group">
                    <label className="form-label">
                      {i18n("endpoint_label")} <span className="form-hint">({i18n("endpoint_optional")})</span>
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder={selectedApi.apiType === "OpenAI" ? "https://api.openai.com/v1" : "https://generativelanguage.googleapis.com"}
                      value={selectedApi.url || ""}
                      onChange={(e) => updateApiField(selectedSlug, "url", e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="divider" />

            {/* 字幕字号预设 */}
            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label">
                  {isZh ? "字幕字号" : "Subtitle Size"}
                </label>
              </div>
              <div className="preset-group">
                {SUBTITLE_SIZE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`preset-pill ${subtitleSize === preset.id ? "active" : ""}`}
                    onClick={() => setSubtitleSize(preset.id)}
                  >
                    {isZh ? preset.labelZh : preset.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* AI 重点词汇高亮开关（仅在使用 AI 引擎时或随时可预设） */}
            {isAiEngine && (
              <div className="feature-toggle-row animate-in">
                <div>
                  <div className="feature-toggle-title">✨ {i18n("ai_vocab_toggle")}</div>
                  <div className="feature-toggle-desc">{i18n("ai_vocab_toggle_desc")}</div>
                </div>
                <label className="switch-control sm">
                  <input
                    type="checkbox"
                    checked={aiVocabEnabled}
                    onChange={(e) => setAiVocabEnabled(e.target.checked)}
                  />
                  <span className={`switch-track ${aiVocabEnabled ? "active" : ""}`}>
                    <span className={`switch-thumb ${aiVocabEnabled ? "active" : ""}`} />
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* 保存并生效 */}
          <button
            className={`save-btn ${isSaved ? "success" : ""}`}
            onClick={saveSettings}
            disabled={isSaved}
          >
            {isSaved ? `✓ ${i18n("saved")}` : i18n("save_and_refresh")}
          </button>
        </section>
      )}

      {/* ===== Sync / Data Linking ===== */}
      {activeSection === "sync" && (
        <section className="config-card animate">
          <p className="card-desc">{i18n("sync_desc")}</p>

          {syncConfig.isConnected ? (
            // ─── Connected State ───
            <div className="credentials-card animate-in connected-card">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                <StatusDot status="ok" />
                <span style={{ fontWeight: "700", fontSize: "13px", color: "var(--warm-success)" }}>
                  {i18n("connected_to")}
                </span>
              </div>
              <div className="connected-info">
                <div className="info-row">
                  <span className="info-key">{i18n("server_label")}</span>
                  <span className="info-val">{syncConfig.serverUrl}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">{i18n("user_label")}</span>
                  <span className="info-val" style={{ color: "var(--warm-gold)", fontWeight: "700" }}>
                    {syncConfig.username}
                  </span>
                </div>
              </div>
              {syncStatus.message && (
                <div className="status-msg status-success" style={{ marginTop: 2 }}>
                  {syncStatus.message}
                </div>
              )}
              <button
                className="disconnect-btn"
                onClick={handleDisconnect}
              >
                {i18n("disconnect")}
              </button>
            </div>
          ) : (
            // ─── Not Connected State ───
            <div style={{ display: "flex", flexDirection: "column", gap: "11px" }}>
              
              {/* Method 1: Auto-Detect */}
              <div className="credentials-card animate-in">
                <div className="form-label" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span>{i18n("auth_auto")}</span>
                  {detecting && <span className="mini-spinner" />}
                </div>
                
                {detecting ? (
                  <div className="status-msg status-info">
                    {i18n("auto_detecting")}
                  </div>
                ) : detectedSession ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div className="status-msg status-success">
                      <div>
                        {i18n("auth_auto_desc_ok")}
                        <strong style={{ color: "var(--warm-gold)", marginLeft: 4 }}>{detectedSession.username}</strong>
                      </div>
                    </div>

                    {detectedSessions.length > 1 && (
                      <div className="form-group">
                        <label className="form-label" style={{ fontSize: "11px" }}>
                          {isZh ? "选择要关联的主站账户：" : "Select server to connect:"}
                        </label>
                        <select
                          className="input-field"
                          style={{ padding: "6px 12px", fontSize: "12px" }}
                          value={detectedSessions.indexOf(detectedSession)}
                          onChange={(e) => setDetectedSession(detectedSessions[parseInt(e.target.value, 10)])}
                        >
                          {detectedSessions.map((sess, idx) => {
                            let displayHost = "";
                            try {
                              displayHost = new URL(sess.serverUrl).host;
                            } catch (e) {
                              displayHost = sess.serverUrl;
                            }
                            return (
                              <option key={idx} value={idx}>
                                {sess.username} ({displayHost})
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}

                    <button 
                      className="save-btn" 
                      onClick={handleAutoConnectClick}
                      disabled={syncLoading}
                    >
                      {syncLoading ? i18n("verifying") : i18n("auth_auto_btn_ok")}
                    </button>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div className="status-msg status-info" style={{ fontSize: "11.5px" }}>
                      {i18n("auth_auto_desc_empty")}
                    </div>
                    <button 
                      className="save-btn secondary"
                      style={{ padding: "8px 12px", fontSize: "12px" }}
                      onClick={performLoginDetection}
                    >
                      🔄 {i18n("auth_auto_btn_retry")}
                    </button>
                  </div>
                )}
              </div>

              {/* Method 2: Manual API Token */}
              <div className="credentials-card animate-in">
                <div className="form-label">
                  {i18n("auth_manual")}
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: "11px" }}>{i18n("server_url_label")}</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="https://www.theboringenglish.com"
                    value={serverUrlInput}
                    onChange={(e) => setServerUrlInput(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: "11px" }}>{i18n("api_token_label")}</label>
                  <div className="input-wrap">
                    <input
                      type={showSyncToken ? "text" : "password"}
                      className="input-field"
                      placeholder={i18n("api_token_hint")}
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="input-eye-btn"
                      onClick={() => setShowSyncToken((v) => !v)}
                      title={showSyncToken ? "Hide" : "Show"}
                    >
                      {showSyncToken ? "🙈" : "👁"}
                    </button>
                  </div>
                </div>

                {syncStatus.message && syncStatus.type !== "success" && (
                  <div className={`status-msg ${
                    syncStatus.type === "error" ? "status-error" : "status-info"
                  }`}>
                    {syncStatus.message}
                  </div>
                )}

                <button
                  className="save-btn secondary"
                  onClick={handleManualConnect}
                  disabled={syncLoading}
                >
                  {syncLoading ? i18n("verifying") : i18n("connect_btn")}
                </button>
              </div>

            </div>
          )}
        </section>
      )}

      {/* ===== About ===== */}
      {activeSection === "about" && (
        <section className="config-card animate">
          <div className="about-content">
            <div className="about-item">
              <span className="about-label">{i18n("version_label")}</span>
              <span className="about-value">{`v${process.env.REACT_APP_VERSION || "1.1.0"}`}</span>
            </div>
            <div className="about-item">
              <span className="about-label">{i18n("website_label")}</span>
              <a
                href="https://theboringenglish.com"
                target="_blank"
                rel="noopener noreferrer"
                className="about-value website-link"
              >
                theboringenglish.com ↗
              </a>
            </div>
            <div className="about-item">
              <span className="about-label">Telegram Channel</span>
              <a
                href="https://t.me/theboringenglish"
                target="_blank"
                rel="noopener noreferrer"
                className="about-value website-link"
              >
                t.me/theboringenglish ↗
              </a>
            </div>
            <div className="about-item">
              <span className="about-label">X (Twitter)</span>
              <a
                href="https://x.com/TBoringEnglish"
                target="_blank"
                rel="noopener noreferrer"
                className="about-value website-link"
              >
                @TBoringEnglish ↗
              </a>
            </div>
            <div className="about-item">
              <span className="about-label">GitHub</span>
              <a
                href="https://github.com/TheBoringEnglish"
                target="_blank"
                rel="noopener noreferrer"
                className="about-value website-link"
              >
                github.com/TheBoringEnglish ↗
              </a>
            </div>
          </div>

          <div className="about-desc">{i18n("about_desc")}</div>
        </section>
      )}

      <p className="tip-text animate">
        {activeSection === "translation"
          ? i18n("tip_builtin_engines")
          : activeSection === "sync"
          ? "TheBoringEnglish · Read deeply, think clearly, speak confidently."
          : "TheBoringEnglish · Learn English immersively on YouTube"}
      </p>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
