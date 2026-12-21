import { defineConfig } from "vite";
import Vue from "@vitejs/plugin-vue";

import { nodePolyfills } from "vite-plugin-node-polyfills";

export default defineConfig(({ command, mode }) => {
  var myConfiguration = {
    plugins: [Vue()],
    base: "/openWB/web/settings/",
  };
  if (command === "serve") {
    if (mode === "test") {
      myConfiguration["test"] = {
        globals: true,
        environment: "jsdom",
      };
    } else {
      myConfiguration.plugins.push(
        nodePolyfills({
          // Whether to polyfill `node:` protocol imports.
          protocolImports: true,
        }),
      );
      myConfiguration.server = {
        proxy: {
          "/ws": {
            target: "ws://localhost:9003",
            ws: true,
          },
          "^/.+\\.php$": {
            target: "http://localhost",
            changeOrigin: true,
          },
        },
      };
    }
  } else {
    myConfiguration.plugins.push(
      nodePolyfills({
        // Whether to polyfill `node:` protocol imports.
        protocolImports: true,
      }),
    );
    myConfiguration.build = {
      rolldownOptions: {
        output: {
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              // keeps the polyfill shims out of vendor, otherwise vendor-vue and vendor import each other and fail at startup
              {
                name: "vendor-shims",
                test: /node_modules[\\/](vite-plugin-node-polyfills[\\/]shims[\\/](global|process|buffer)|process|buffer|base64-js|ieee754)[\\/]/,
                priority: 70,
              },
              { name: "vendor-fortawesome", test: /node_modules[\\/]@fortawesome/, priority: 60 },
              { name: "vendor-bootstrap", test: /node_modules[\\/]bootstrap/, priority: 50 },
              { name: "vendor-chartjs", test: /node_modules[\\/](chart\.js|chartjs)/, priority: 40 },
              { name: "vendor-axios", test: /node_modules[\\/]axios/, priority: 30 },
              { name: "vendor-luxon", test: /node_modules[\\/]luxon/, priority: 20 },
              { name: "vendor-jquery", test: /node_modules[\\/]jquery/, priority: 15 },
              {
                name: "vendor-vue",
                test: /node_modules[\\/](vue|@vue|vue-router|vuex|nostics|hookable|perfect-debounce)[\\/]/,
                priority: 14,
              },
              { name: "vendor-mqtt", test: /node_modules[\\/]mqtt[\\/]/, priority: 14 },
              { name: "vendor-sortable", test: /node_modules[\\/](vuedraggable|sortablejs)[\\/]/, priority: 14 },
              {
                name: "vendor-crypto",
                test: /node_modules[\\/](crypto-browserify|elliptic|asn1\.js|bn\.js|diffie-hellman|public-encrypt|create-ecdh|miller-rabin|browserify-[a-z]+|brorand|parse-asn1|evp_bytestokey|pbkdf2|randomfill|des\.js|hmac-drbg)[\\/]/,
                priority: 13,
              },
              { name: "vendor", test: /node_modules/, priority: 10 },
            ],
          },
        },
      },
    };
  }
  return myConfiguration;
});
