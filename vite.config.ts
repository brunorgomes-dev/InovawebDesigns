import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Connect } from "vite";

// Match Apache's ErrorDocument locally after Vite has served existing files.
function missingPage(dir: string): Connect.NextHandleFunction {
  return async (req, res, next) => {
    // Vite rewrites "/" to "/index.html" before this hook, then serves the HTML after it.
    if (req.url?.split("?")[0] === "/index.html" || !["GET", "HEAD"].includes(req.method ?? "")) return next();
    if (req.headers.accept && !/text\/html|\*\/\*/.test(req.headers.accept)) return next();
    try {
      const html = await readFile(resolve(dir, "404.html"));
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(html);
    } catch (error) {
      next(error);
    }
  };
}

export default defineConfig({
  appType: "mpa",
  // Keep even small images (e.g. eyelids) compatible with default-src 'self'.
  build: { assetsInlineLimit: 0 },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "pingo-404",
      apply: "serve",
      configureServer(server) {
        return () => {
          server.middlewares.use(missingPage(server.config.publicDir));
        };
      },
      configurePreviewServer(server) {
        return () => {
          server.middlewares.use(missingPage(resolve(server.config.root, server.config.build.outDir)));
        };
      },
    },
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
