const { app, BrowserWindow, shell } = require("electron");
const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");
const { extname, isAbsolute, relative, resolve, sep } = require("node:path");

const appRoot = app.getAppPath();
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};

let mainWindow;
let localServer;
let localOrigin;

function serveFiles() {
  return new Promise((resolveServer, rejectServer) => {
    const server = createServer(async (request, response) => {
      if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405, { Allow: "GET, HEAD" }).end();
        return;
      }

      let requestedPath;
      try {
        requestedPath = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
      } catch (error) {
        response.writeHead(400).end("Bad request");
        return;
      }

      const relativePath = requestedPath === "/" ? "index.html" : requestedPath.slice(1);
      const filePath = resolve(appRoot, relativePath);
      const fileRelativeToRoot = relative(appRoot, filePath);
      if (
        fileRelativeToRoot === ".." ||
        fileRelativeToRoot.startsWith(`..${sep}`) ||
        isAbsolute(fileRelativeToRoot)
      ) {
        response.writeHead(403).end("Forbidden");
        return;
      }

      try {
        const content = await readFile(filePath);
        response.writeHead(200, {
          "Content-Type": contentTypes[extname(filePath).toLowerCase()] || "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
        });
        response.end(request.method === "HEAD" ? undefined : content);
      } catch (error) {
        if (error.code === "ENOENT" || error.code === "EISDIR") {
          response.writeHead(404).end("Not found");
          return;
        }
        console.error("[TradeTracker] Could not serve the desktop app file.", error);
        response.writeHead(500).end("Unable to load the app");
      }
    });

    server.once("error", rejectServer);
    server.listen(0, "127.0.0.1", () => {
      localServer = server;
      localOrigin = `http://127.0.0.1:${server.address().port}`;
      resolveServer();
    });
  });
}

function openExternalUrl(url) {
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "https:") return;
    shell.openExternal(parsedUrl.toString()).catch((error) => {
      console.error("[TradeTracker] Could not open the external link.", error);
    });
  } catch (error) {
    console.error("[TradeTracker] Could not parse the external link.", error);
  }
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 900,
    minHeight: 650,
    show: false,
    autoHideMenuBar: true,
    icon: resolve(appRoot, "assets", "trade-tracker.ico"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: resolve(appRoot, "desktop", "preload.cjs"),
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternalUrl(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin === localOrigin) return;
    event.preventDefault();
    openExternalUrl(url);
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(`${localOrigin}/`);
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady()
    .then(async () => {
      await serveFiles();
      await createWindow();
    })
    .catch((error) => {
      console.error("[TradeTracker] Could not start the desktop app.", error);
      app.quit();
    });

  app.on("activate", () => {
    if (mainWindow) return;
    createWindow().catch((error) => {
      console.error("[TradeTracker] Could not open the desktop window.", error);
      app.quit();
    });
  });

  app.on("before-quit", () => {
    if (localServer) localServer.close();
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
