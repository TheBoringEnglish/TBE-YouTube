import queryString from "query-string";
import { fetchData } from "../libs/fetch";
import {
  URL_CACHE_TRAN,
  URL_CACHE_BINGDICT,
  OPT_LANGS_TO_SPEC,
  OPT_LANGS_SPEC_DEFAULT,
  API_SPE_TYPES,
  DEFAULT_API_SETTING,
  DEFAULT_API_LIST,
  OPT_TRANS_GOOGLE,
  OPT_TRANS_GOOGLE_2,
  OPT_TRANS_MICROSOFT,
  OPT_TRANS_VOLCENGINE,
  OPT_TRANS_DEEPLFREE,
  OPT_TRANS_TENCENT,
  OPT_TRANS_BUILTINAI,
  URL_CACHE_SUBTITLE,
  OPT_LANGS_TO_CODE,
} from "../config";
import { withTimeout, extractJson } from "../libs/utils";
import {
  handleTranslate,
  handleSubtitle,
  handleMicrosoftLangdetect,
} from "./trans";
import { getHttpCachePolyfill, putHttpCachePolyfill } from "../libs/cache";
import { getBatchQueue } from "../libs/batchQueue";
import { isBuiltinAIAvailable } from "../libs/browser";
import { chromeDetect, chromeTranslate } from "../libs/builtinAI";
import { fnPolyfill } from "../libs/fetch";
import { getFetchPool } from "../libs/pool";

/**
 * Microsoft token
 * 返回纯文本 JWT token
 */
export const apiMsAuth = async () =>
  fetchData(
    "https://edge.microsoft.com/translate/auth",
    {},
    { expect: "text", useCache: false, usePool: false }
  ).catch(() => null);

/**
 * Microsoft语言识别
 * @param {*} text
 * @returns
 */
export const apiMicrosoftLangdetect = async (text) => {
  const cacheOpts = { text, detector: OPT_TRANS_MICROSOFT };
  const cacheInput = `https://theboringenglish.cloud/detector?${queryString.stringify(cacheOpts)}`;
  const cache = await getHttpCachePolyfill(cacheInput);
  if (cache) {
    return cache;
  }

  const key = `detector_${OPT_TRANS_MICROSOFT}`;
  const queue = getBatchQueue(key, handleMicrosoftLangdetect, {
    batchInterval: 200,
    batchSize: 20,
    batchLength: 100000,
  });
  try {
    const lang = await queue.addTask(text);
    if (lang) {
      putHttpCachePolyfill(cacheInput, null, lang);
      return lang;
    }
  } catch (e) {}

  return "";
};
/**
 * 英文词典 - 基于 Wiktionary 数据 (dictionaryapi.dev)
 * 始终以英文查词获取结构化数据
 */
const parseEnglishDictEntry = (data, fallbackWord) => {
  if (!Array.isArray(data) || data.length === 0) return null;
  const entry = data[0];
  const trs = [];
  const sentences = [];
  const aus = [];

  if (entry.phonetic) {
    aus.push({ key: "PH", phonetic: entry.phonetic });
  }
  if (entry.phonetics) {
    entry.phonetics.forEach((ph) => {
      if (ph.text && !aus.find((a) => a.phonetic === ph.text)) {
        aus.push({ key: "PH", phonetic: ph.text, audio: ph.audio || "" });
      }
    });
  }

  if (entry.meanings) {
    entry.meanings.forEach((meaning) => {
      const pos = meaning.partOfSpeech;
      meaning.definitions?.slice(0, 2).forEach((def) => {
        if (def.definition) trs.push({ pos, def: def.definition });
        if (def.example) sentences.push({ eng: def.example, trans: "" });
      });
    });
  }

  if (trs.length === 0 && aus.length === 0) return null;
  return { word: entry.word || fallbackWord, trs, aus, sentences };
};

export const apiEnglishDict = async (text) => {
  const clean = (text || "").trim().toLowerCase();
  if (!clean) return null;

  const candidates = [clean];
  if (clean.length > 4) {
    if (clean.endsWith("ies")) candidates.push(clean.slice(0, -3) + "y");
    if (clean.endsWith("es")) candidates.push(clean.slice(0, -2));
    if (clean.endsWith("s") && !clean.endsWith("ss")) candidates.push(clean.slice(0, -1));
    if (clean.endsWith("ed")) {
      candidates.push(clean.slice(0, -2));
      candidates.push(clean.slice(0, -1));
    }
    if (clean.endsWith("ing")) {
      candidates.push(clean.slice(0, -3));
      candidates.push(clean.slice(0, -3) + "e");
    }
  }

  const uniqueCandidates = [...new Set(candidates.filter((c) => c.length >= 2))];
  for (const cand of uniqueCandidates) {
    try {
      const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cand)}`;
      const str = await fetchData(url, {}, { useCache: true });
      if (!str) continue;
      const data = typeof str === "string" ? JSON.parse(str) : str;
      const parsed = parseEnglishDictEntry(data, text);
      if (parsed) return parsed;
    } catch (e) {
      // try next stem candidate
    }
  }
  return null;
};

/**
 * 将英文释义翻译为目标语言
 */
const translateDefinitions = async (dictResult, toLang) => {
  if (!dictResult) return dictResult;

  try {
    // 收集所有需要翻译的文本：释义 + 例句
    const allTexts = [];
    const defsCount = dictResult.trs?.length || 0;
    dictResult.trs?.forEach(tr => allTexts.push(tr.def));
    dictResult.sentences?.forEach(s => allTexts.push(s.eng));

    if (allTexts.length === 0) return dictResult;

    const separator = " || ";
    const fullText = allTexts.join(separator);
    
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&dj=1&sl=en&tl=${toLang}&q=${encodeURIComponent(fullText)}`;
    const str = await fetchData(url, {}, { useCache: true });
    if (!str) return dictResult;

    const data = typeof str === "string" ? JSON.parse(str) : str;
    if (!data?.sentences) return dictResult;

    const translatedFull = data.sentences.map(s => s.trans).join("");
    // 尝试多种分隔符拆分
    let parts = translatedFull.split("||").map(s => s.trim());
    if (parts.length !== allTexts.length) {
      parts = translatedFull.split(separator).map(s => s.trim());
    }

    if (parts.length === allTexts.length) {
      // 返回新对象，不直接修改传入的 dictResult（避免破坏缓存引用）
      const newTrs = dictResult.trs
        ? dictResult.trs.map((tr, i) => ({ pos: tr.pos, def: parts[i] || tr.def }))
        : dictResult.trs;
      const newSentences = dictResult.sentences
        ? dictResult.sentences.map((s, i) => ({ eng: s.eng, trans: parts[defsCount + i] || "" }))
        : dictResult.sentences;
      return { ...dictResult, trs: newTrs, sentences: newSentences };
    }
  } catch (e) {
    // 翻译失败，保持英文
  }

  return dictResult;
};

/**
 * Microsoft词典 - 根据目标语言自动切换引擎
 * 非中文语言：先查英文词典获取结构化数据 -> 翻译释义为目标语言
 * 中文语言：直接用 Bing 中文词典
 */
export const apiMicrosoftDict = async (text, toLang = "zh-CN") => {
  if (toLang && !toLang.startsWith("zh")) {
    // 先从英文词典获取完整结构化数据
    let dictRes = await apiEnglishDict(text);
    if (dictRes && dictRes.trs && dictRes.trs.length > 0) {
      // 将英文释义翻译为目标语言
      dictRes = await translateDefinitions(dictRes, toLang);
      return dictRes;
    }
  }

  const cacheOpts = { text, toLang };
  const cacheInput = `${URL_CACHE_BINGDICT}?${queryString.stringify(cacheOpts)}`;
  const cache = await getHttpCachePolyfill(cacheInput);
  if (cache) {
    return cache;
  }

  const host = "https://www.bing.com";
  const langToCc = {
    ja: "jp", ko: "kr", de: "de", fr: "fr", es: "es",
    it: "it", pt: "pt", ru: "ru", en: "us", zh: "cn"
  };

  const langPrefix = toLang.split("-")[0].toLowerCase();
  const cc = langToCc[langPrefix] || "cn";

  const parseBingDictPage = (htmlStr) => {
    if (!htmlStr) return null;
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlStr, "text/html");
    const word = doc.querySelector("#headword > h1")?.textContent?.trim();
    if (!word) return null;

    const trs = [];
    doc.querySelectorAll("div.qdef > ul > li").forEach(($li) => {
      const pos = $li.querySelector(".pos")?.textContent?.trim();
      const def = $li.querySelector(".def")?.textContent?.trim();
      if (def) trs.push({ pos, def });
    });

    const sentences = [];
    doc.querySelectorAll("#sentenceSeg .se_li").forEach(($li) => {
      const eng = $li.querySelector(".sen_en")?.textContent?.trim();
      const trans = $li.querySelector(".sen_cn")?.textContent?.trim()
        || $li.querySelector(".sen_jp")?.textContent?.trim()
        || $li.querySelector(".sen_kr")?.textContent?.trim()
        || $li.querySelectorAll("div")?.[1]?.textContent?.trim();
      if (eng && trans) sentences.push({ eng, trans });
    });

    const aus = [];
    const $audioUK = doc.querySelector("#bigaud_uk");
    const $audioUS = doc.querySelector("#bigaud_us");
    if ($audioUK) {
      const audioUK = host + $audioUK?.dataset?.mp3link;
      const phoneticUK = $audioUK.parentElement?.previousElementSibling?.textContent?.trim();
      aus.push({ key: "UK", audio: audioUK, phonetic: phoneticUK });
    }
    if ($audioUS) {
      const audioUS = host + $audioUS?.dataset?.mp3link;
      const phoneticUS = $audioUS.parentElement?.previousElementSibling?.textContent?.trim();
      aus.push({ key: "US", audio: audioUS, phonetic: phoneticUS });
    }
    return { word, trs, aus, sentences };
  };

  try {
    const url1 = `${host}/dict/search?q=${encodeURIComponent(text)}&FORM=BDVSP6&cc=${cc}`;
    const str1 = await fetchData(url1, {}, { useCache: false });
    let res = parseBingDictPage(str1);

    if (!res && cc !== "cn") {
      const url2 = `${host}/dict/search?q=${encodeURIComponent(text)}&FORM=BDVSP6&cc=cn`;
      const str2 = await fetchData(url2, {}, { useCache: false });
      res = parseBingDictPage(str2);
    }

    if (res && res.trs && res.trs.length > 0) {
      putHttpCachePolyfill(cacheInput, null, res);
      return res;
    }
  } catch (e) {
    // Bing dict failed, fall through to Wiktionary fallback
  }

  // Fallback to Wiktionary (dictionaryapi.dev) + target language translation so rich phonetics/POS/examples still appear
  try {
    let fallbackDict = await apiEnglishDict(text);
    if (fallbackDict && fallbackDict.trs && fallbackDict.trs.length > 0) {
      fallbackDict = await translateDefinitions(fallbackDict, toLang);
      putHttpCachePolyfill(cacheInput, null, fallbackDict);
      return fallbackDict;
    }
  } catch (e) {}

  return null;
};

const FREE_FALLBACK_ELIGIBLE = new Set([
  OPT_TRANS_MICROSOFT,
  OPT_TRANS_GOOGLE,
  OPT_TRANS_GOOGLE_2,
  OPT_TRANS_VOLCENGINE,
  OPT_TRANS_DEEPLFREE,
  OPT_TRANS_TENCENT,
]);

const FREE_FALLBACK_CHAIN = [OPT_TRANS_GOOGLE, OPT_TRANS_VOLCENGINE];

/**
 * 统一翻译接口
 */
export const apiTranslate = async ({
  text,
  fromLang = "auto",
  toLang,
  apiSetting = DEFAULT_API_SETTING,
  docInfo = {},
  glossary,
  useCache = true,
  usePool = true,
  allowFallback = true,
}) => {
  const { apiType, apiSlug, useBatchFetch } = apiSetting;
  const langMap = OPT_LANGS_TO_SPEC[apiType] || OPT_LANGS_SPEC_DEFAULT;
  const from = langMap.get(fromLang);
  const to = langMap.get(toLang);
  
  const cacheOpts = {
    apiSlug,
    text,
    fromLang,
    toLang,
    version: process.env.REACT_APP_VERSION,
  };
  const cacheInput = `${URL_CACHE_TRAN}?${queryString.stringify(cacheOpts)}`;

  if (useCache) {
    const cache = await getHttpCachePolyfill(cacheInput);
    if (cache?.trText) {
      const isAI = API_SPE_TYPES.ai.has(apiSetting.apiSlug);
      const needVocab = apiSetting.aiVocabEnabled !== false;
      const isOldCache = isAI && needVocab && cache.vocab === undefined;
      if (!isOldCache) {
        return cache;
      }
      console.log("[TheBoringEnglish] Old translation cache without vocabulary detected. Bypassing cache to fetch new translation with vocab.");
    }
  }

  let translation = [];
  let lastErrMsg = "";
  try {
    if (useBatchFetch && API_SPE_TYPES.batch.has(apiType)) {
      const { apiSlug, batchInterval, batchSize, batchLength } = apiSetting;
      const key = `${apiSlug}_${fromLang}_${toLang}`;
      const queue = getBatchQueue(key, handleTranslate, {
        batchInterval,
        batchSize,
        batchLength,
      });
      translation = await queue.addTask(text, {
        from,
        to,
        fromLang,
        toLang,
        langMap,
        docInfo,
        glossary,
        apiSetting,
        usePool,
      });
    } else {
      [translation] = await handleTranslate([text], {
        from,
        to,
        fromLang,
        toLang,
        langMap,
        docInfo,
        glossary,
        apiSetting,
        usePool,
      });
    }
  } catch (e) {
    lastErrMsg = e?.message || String(e);
    console.debug(`[TheBoringEnglish] apiTranslate failed (${apiType}/${apiSlug}):`, lastErrMsg);
  }

  let trText = "";
  let srLang = "";
  let srCode = "";
  let vocab = [];
  if (Array.isArray(translation)) {
    [trText, srLang = "", vocab = []] = translation;
    if (srLang) {
      srCode = OPT_LANGS_TO_CODE[apiType]?.get(srLang) || "";
    }
  }

  // 免费翻译引擎自动容灾回退：主引擎失败或返回空结果时，自动依次回退到 Google → Volcengine
  if (!trText && allowFallback && FREE_FALLBACK_ELIGIBLE.has(apiType)) {
    for (const fallbackType of FREE_FALLBACK_CHAIN) {
      if (fallbackType === apiType) continue;
      const fallbackSetting = DEFAULT_API_LIST.find((a) => a.apiType === fallbackType);
      if (!fallbackSetting) continue;
      try {
        const fbLangMap = OPT_LANGS_TO_SPEC[fallbackType] || OPT_LANGS_SPEC_DEFAULT;
        const [fbTrans] = await handleTranslate([text], {
          from: fbLangMap.get(fromLang),
          to: fbLangMap.get(toLang),
          fromLang,
          toLang,
          langMap: fbLangMap,
          docInfo,
          glossary,
          apiSetting: fallbackSetting,
          usePool,
        });
        if (Array.isArray(fbTrans) && fbTrans[0]) {
          [trText, srLang = ""] = fbTrans;
          if (srLang) {
            srCode = OPT_LANGS_TO_CODE[fallbackType]?.get(srLang) || "";
          }
          console.info(`[TheBoringEnglish] Fallback translation succeeded via ${fallbackType}`);
          break;
        }
      } catch (fbErr) {
        console.debug(`[TheBoringEnglish] Fallback ${fallbackType} also failed:`, fbErr?.message || fbErr);
      }
    }
  }

  if (!trText && lastErrMsg) {
    return { trText: "", srLang: "", srCode: "", vocab: [], error: lastErrMsg };
  }

  if (useCache && trText) {
    putHttpCachePolyfill(cacheInput, null, { trText, srLang, srCode, vocab });
  }

  return { trText, srLang, srCode, vocab: vocab || [] };
};

// 字幕处理/翻译
export const apiSubtitle = async ({
  videoId,
  chunkSign,
  fromLang = "auto",
  toLang,
  events = [],
  apiSetting,
}) => {
  const cacheOpts = {
    apiSlug: apiSetting.apiSlug,
    videoId,
    chunkSign,
    fromLang,
    toLang,
  };
  const cacheInput = `${URL_CACHE_SUBTITLE}?${queryString.stringify(cacheOpts)}`;
  const cache = await getHttpCachePolyfill(cacheInput);
  if (cache) {
    const isAI = API_SPE_TYPES.ai.has(apiSetting.apiSlug);
    const needVocab = apiSetting.aiVocabEnabled !== false;
    const isOldCache = isAI && needVocab && Array.isArray(cache) && cache.length > 0 && cache[0].vocab === undefined;
    if (!isOldCache) {
      return cache;
    }
    console.log("[TheBoringEnglish] Old subtitle cache without vocabulary detected. Bypassing cache to fetch new translation with vocab.");
  }

  try {
    const subtitles = await handleSubtitle({
      events,
      from: fromLang,
      to: toLang,
      apiSetting,
    });
    if (subtitles?.length) {
      putHttpCachePolyfill(cacheInput, null, subtitles);
      return subtitles;
    }
  } catch (e) {}

  return [];
};

// Stub functions for compatibility
export async function apiBaiduSuggest(text) {
  return Promise.resolve([]);
}

/**
 * AI 语境词汇精讲（支持 Gemini / OpenAI 兼容接口，按目标语言输出结构化讲解）
 */
export const apiExplainWord = async ({
  word,
  sentence = "",
  translation = "",
  toLang = "zh-CN",
  apiSetting,
}) => {
  if (!word || !apiSetting?.key?.trim()) {
    return { error: "API_KEY_REQUIRED" };
  }

  const cacheOpts = {
    fn: "ai_explain_word_v1",
    apiSlug: apiSetting.apiSlug,
    word: word.toLowerCase(),
    sentence: sentence.slice(0, 180),
    toLang,
  };
  const cacheInput = `${URL_CACHE_TRAN}?${queryString.stringify(cacheOpts)}`;
  const cached = await getHttpCachePolyfill(cacheInput);
  if (cached?.meaningInContext) {
    return cached;
  }

  const langLabel = OPT_LANGS_TO_SPEC[apiSetting.apiType]?.get(toLang) || toLang;
  const prompt = [
    `Explain the English word/phrase "${word}" in this video sentence for a learner whose target language is ${langLabel}.`,
    sentence ? `Sentence: "${sentence}"` : "",
    translation ? `Translation: "${translation}"` : "",
    `Return ONLY a compact valid JSON object (no markdown fences) with these exact keys:`,
    `{"phonetic":"/IPA/","pos":"part of speech","meaningInContext":"concise meaning in this exact context in ${langLabel}","nuance":"1 short sentence explaining tone/usage in ${langLabel}","collocations":["2-3 natural collocations with brief ${langLabel} gloss"],"tip":"1 short practical takeaway in ${langLabel}"}`,
  ]
    .filter(Boolean)
    .join("\n");

  const apiKey = apiSetting.key.split(/\n|,/)[0].trim();
  const isGemini = apiSetting.apiType === "Gemini";
  const model = apiSetting.model || (isGemini ? "gemini-3.5-flash-lite" : "gpt-4o-mini");

  let url = "";
  let init = {};

  if (isGemini) {
    const rawUrl =
      apiSetting.url ||
      `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${apiKey}`;
    url = rawUrl
      .replaceAll("{{model}}", model)
      .replaceAll("{{key}}", apiKey);
    init = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 512 },
      }),
    };
  } else {
    let baseUrl = (apiSetting.url || "https://api.openai.com/v1/chat/completions").trim();
    if (!baseUrl.includes("/chat/completions")) {
      baseUrl = baseUrl.replace(/\/$/, "") + "/chat/completions";
    }
    url = baseUrl;
    init = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "You are a concise, expert English vocabulary tutor. Return valid JSON only." },
          { role: "user", content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 512,
      }),
    };
  }

  try {
    const res = await fetchData(url, init, {
      useCache: false,
      usePool: false,
      httpTimeout: 20000,
    });

    if (res?.error) {
      return { error: res.error.message || JSON.stringify(res.error) };
    }

    let rawText = "";
    if (isGemini) {
      const parts = res?.candidates?.[0]?.content?.parts || [];
      rawText = parts.filter((p) => !p.thought).map((p) => p.text || "").join("") || parts[0]?.text || "";
    } else {
      rawText = res?.choices?.[0]?.message?.content || "";
    }

    const jsonStr = extractJson(rawText);
    if (!jsonStr) {
      return { error: "Invalid AI response format" };
    }
    const parsed = JSON.parse(jsonStr);
    const result = {
      phonetic: parsed.phonetic || "",
      pos: parsed.pos || "",
      meaningInContext: parsed.meaningInContext || "",
      nuance: parsed.nuance || "",
      collocations: Array.isArray(parsed.collocations) ? parsed.collocations.slice(0, 3) : [],
      tip: parsed.tip || "",
    };

    if (result.meaningInContext) {
      putHttpCachePolyfill(cacheInput, null, result);
      return result;
    }
    return { error: "Empty AI explanation" };
  } catch (err) {
    return { error: err?.message || String(err) };
  }
};

export async function apiYoudaoSuggest(text) {
  return Promise.resolve([]);
}

export async function apiYoudaoDict(text) {
  return Promise.resolve(null);
}
