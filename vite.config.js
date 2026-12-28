import { defineConfig } from "vite";
import Vue from "@vitejs/plugin-vue";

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
    myConfiguration.build = {
      rolldownOptions: {
        output: {
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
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
              {
                name: "vendor-jspdf", // only loaded for the pdf export
                test: /node_modules[\\/](jspdf|jspdf-autotable|fast-png|fflate|iobuffer|html2canvas|canvg|core-js)[\\/]/,
                priority: 14,
              },
              { name: "vendor-sortable", test: /node_modules[\\/](vuedraggable|sortablejs)[\\/]/, priority: 14 },
              { name: "vendor", test: /node_modules/, priority: 10 },
            ],
          },
        },
      },
    };
  }
  return myConfiguration;
});
