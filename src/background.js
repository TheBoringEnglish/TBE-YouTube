import browser from "webextension-polyfill";
import { tryInitDefaultData } from "./libs/storage";
import { fetchHandle } from "./libs/fetch";
import { getHttpCache, putHttpCache, tryClearCaches } from "./libs/cache";
import { 
  MSG_FETCH, 
  MSG_GET_HTTPCACHE, 
  MSG_PUT_HTTPCACHE,
  MSG_CLEAR_CACHES,
} from "./config";

globalThis.__THEBORINGENGLISH_CONTEXT__ = "background";

/**
 * 插件安装
 */
browser.runtime.onInstalled.addListener(async () => {
  await tryInitDefaultData();
});

// 动作处理器映射表
const messageHandlers = {
  [MSG_FETCH]: (args) => fetchHandle(args),
  [MSG_GET_HTTPCACHE]: (args) => getHttpCache(args),
  [MSG_PUT_HTTPCACHE]: (args) => putHttpCache(args),
  [MSG_CLEAR_CACHES]: () => tryClearCaches(),
};

/**
 * 监听消息
 */
browser.runtime.onMessage.addListener(async (message) => {
  if (!message || typeof message !== "object") return;
  const { action, args } = message;
  const handler = messageHandlers[action];
  if (handler) {
    return handler(args);
  }
});

