// File helpers copy the web app into the folder Capacitor packages for phones.
import { cp, mkdir, copyFile } from "node:fs/promises";
import { resolve } from "node:path";

// Find the repository root relative to this script, not the caller's current folder.
const root = resolve(import.meta.dirname, "..");
// Capacitor reads its web application from this generated output directory.
const output = resolve(root, "www");
// These are the pages, styles, and scripts that make up the mobile web app.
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

// Ensure the output folder exists before copying the listed app files into it.
await mkdir(output, { recursive: true });
// Copy each web file and the whole fallback-data folder; reject if any copy fails.
await Promise.all(runtimeFiles.map((file) => copyFile(resolve(root, file), resolve(output, file))));
await cp(resolve(root, "data"), resolve(output, "data"), { recursive: true });
// Tell the developer where Capacitor can find the copied app.
console.log(`Mobile web assets copied to ${output}`);