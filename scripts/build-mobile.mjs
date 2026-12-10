import { cp, mkdir, copyFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const output = resolve(root, "www");
const runtimeFiles = [
  "index.html",
  "news.html",
  "news-list.html",
  "styles.css",
  "app.js",
  "auth-config.js",
  "auth-state.js",
  "auth.js",
  "data-fetcher.js",
  "guest-mode.js",
  "news-detail.js",
  "news-list.js",
  "manifest.webmanifest",
  "service-worker.js",
  "app-icon.svg",
];

await mkdir(output, { recursive: true });
await Promise.all(runtimeFiles.map((file) => copyFile(resolve(root, file), resolve(output, file))));
await cp(resolve(root, "data"), resolve(output, "data"), { recursive: true });
console.log(`Mobile web assets copied to ${output}`);