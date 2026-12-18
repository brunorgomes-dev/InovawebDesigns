import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "production-content-security-policy",
      apply: "build",
      transformIndexHtml() {
        return [{
          tag: "meta",
          injectTo: "head-prepend",
          attrs: {
            "http-equiv": "Content-Security-Policy",
            content: [
              "default-src 'self'",
              "script-src 'self' https://static.cloudflareinsights.com",
              "base-uri 'none'",
              "object-src 'none'",
              "frame-src 'none'",
              "form-action 'none'",
            ].join("; "),
          },
        }];
      },
    },
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
