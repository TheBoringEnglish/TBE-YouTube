import { createLogger, defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { crx } from "@crxjs/vite-plugin";
import manifest from "./manifest.json";

const logger = createLogger();
const originalWarn = logger.warn;
logger.warn = (msg, options) => {
  if (typeof msg === "string" && msg.includes("Both `rollupOptions` and `rolldownOptions` were specified by")) {
    return;
  }
  originalWarn(msg, options);
};

export default defineConfig({
  customLogger: logger,
  test: {
    setupFiles: ["./tests/setup.js"],
  },
  plugins: [
    react(),
    crx({ manifest }),
  ],
  resolve: {
    extensions: [".js", ".jsx", ".json"],
    alias: {
      // 兼容某些写法
    },
  },

  define: {
    "process.env.REACT_APP_VERSION": JSON.stringify(manifest.version),
    "process.env.REACT_APP_CLIENT": JSON.stringify("chrome"),
    "process.env.REACT_APP_NAME": JSON.stringify("TheBoringEnglish"),
    "process.env.REACT_APP_RULESURL": JSON.stringify("https://raw.githubusercontent.com/TheBoringEnglish/TBE-YouTube/main/rules.json"),
    "process.env.REACT_APP_RULESURL_ON": JSON.stringify(""),
    "process.env.REACT_APP_RULESURL_OFF": JSON.stringify(""),
    "process.env.REACT_APP_HOMEPAGE": JSON.stringify("https://github.com/TheBoringEnglish/TBE-YouTube"),
    "process.env.REACT_APP_OPTIONSPAGE": JSON.stringify("popup.html"),
    "process.env.REACT_APP_OPTIONSPAGE_DEV": JSON.stringify("popup.html"),
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV || "production"),
  },
  build: {
    rollupOptions: {
      input: {
        // crx-plugin 通常会根据 manifest 自动处理
      },
      output: {
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name].[ext]",
      },
    },
  },
});
