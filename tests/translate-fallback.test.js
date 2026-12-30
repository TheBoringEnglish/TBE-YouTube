import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../src/apis/trans", () => ({
  handleTranslate: vi.fn(),
  handleSubtitle: vi.fn(),
  handleMicrosoftLangdetect: vi.fn(),
}));

vi.mock("../src/libs/cache", () => ({
  getHttpCachePolyfill: vi.fn().mockResolvedValue(null),
  putHttpCachePolyfill: vi.fn().mockResolvedValue(undefined),
}));

import { apiTranslate, apiExplainWord } from "../src/apis/index";
import { handleTranslate } from "../src/apis/trans";
import {
  DEFAULT_API_TYPE,
  DEFAULT_API_LIST,
  OPT_TRANS_GOOGLE,
  OPT_TRANS_MICROSOFT,
} from "../src/config/api";

describe("Translation defaults & automatic fallback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("defaults to Google Translate instead of deprecated Microsoft Edge auth", () => {
    expect(DEFAULT_API_TYPE).toBe(OPT_TRANS_GOOGLE);
  });

  it("automatically falls back to Google when Microsoft fails", async () => {
    const msSetting = DEFAULT_API_LIST.find((a) => a.apiType === OPT_TRANS_MICROSOFT);

    handleTranslate
      .mockRejectedValueOnce(new Error("Failed to fetch Microsoft token after 3 attempts"))
      .mockResolvedValueOnce([["你好，世界！", "en"]]);

    const res = await apiTranslate({
      text: "Hello, world!",
      fromLang: "en",
      toLang: "zh-CN",
      apiSetting: { ...msSetting, useBatchFetch: false },
      useCache: false,
      usePool: false,
    });

    expect(res.trText).toBe("你好，世界！");
    expect(handleTranslate).toHaveBeenCalledTimes(2);
    expect(handleTranslate.mock.calls[1][1].apiSetting.apiType).toBe(OPT_TRANS_GOOGLE);
  });

  it("surfaces real error without fallback when allowFallback is false", async () => {
    const msSetting = DEFAULT_API_LIST.find((a) => a.apiType === OPT_TRANS_MICROSOFT);

    handleTranslate.mockRejectedValueOnce(new Error("HTTP 404 from edge.microsoft.com"));

    const res = await apiTranslate({
      text: "Hello, world!",
      fromLang: "en",
      toLang: "zh-CN",
      apiSetting: { ...msSetting, useBatchFetch: false },
      useCache: false,
      usePool: false,
      allowFallback: false,
    });

    expect(res.trText).toBe("");
    expect(res.error).toContain("HTTP 404");
    expect(handleTranslate).toHaveBeenCalledTimes(1);
  });

  it("returns API_KEY_REQUIRED when apiExplainWord is called without a key", async () => {
    const res = await apiExplainWord({
      word: "paychecks",
      sentence: "People keep leaving for bigger paychecks.",
      toLang: "zh-CN",
      apiSetting: { apiType: "Gemini", apiSlug: "Gemini", key: "" },
    });
    expect(res.error).toBe("API_KEY_REQUIRED");
  });
});
