// Electron creates the desktop window, opens outside links, and manages app events.
const { app, BrowserWindow, shell } = require("electron");
// Node's HTTP server lets the web app use normal browser fetch requests.
const { createServer } = require("node:http");
// Read each packaged page, script, style, or data file from the app archive.
const { readFile } = require("node:fs/promises");
// These path helpers safely map web addresses to files inside the app folder.
const { extname, isAbsolute, relative, resolve, sep } = require("node:path");

// Electron places the packaged application (including app.asar) at this location.
const appRoot = app.getAppPath();
// Browsers need the correct content type to interpret each kind of local file.
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};

// Keep references so the app can focus its window and stop its local server later.
let mainWindow;
let localServer;
let localOrigin;

// Serve the bundled web app on a loopback-only port so it is not exposed to the network.
function serveFiles() {
  return new Promise((resolveServer, rejectServer) => {
    const server = createServer(async (request, response) => {
      // The app only needs to read files; refuse methods that could change anything.
      if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405, { Allow: "GET, HEAD" }).end();
        return;
      }

      let requestedPath;
      try {
        // Separate the requested path from the server address and decode URL escapes.
        requestedPath = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
      } catch (error) {
        // A malformed address is a client error, not a reason to crash the app.
        response.writeHead(400).end("Bad request");
        return;
      }

      // The site root should open its main page; other paths name bundled files.
      const relativePath = requestedPath === "/" ? "index.html" : requestedPath.slice(1);
      const filePath = resolve(appRoot, relativePath);
      // Compare the resolved path with appRoot to block attempts to read outside it.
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
        // Load the requested bundled file and tell the browser how to interpret it.
        const content = await readFile(filePath);
        response.writeHead(200, {
          "Content-Type": contentTypes[extname(filePath).toLowerCase()] || "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
        });
        response.end(request.method === "HEAD" ? undefined : content);
      } catch (error) {
        // Missing files are normal 404 responses; unexpected disk errors are logged.
        if (error.code === "ENOENT" || error.code === "EISDIR") {
          response.writeHead(404).end("Not found");
          return;
        }
        console.error("[TradeTracker] Could not serve the desktop app file.", error);
        response.writeHead(500).end("Unable to load the app");
      }
    });

    // Startup errors must reject the Promise so the app can report them.
    server.once("error", rejectServer);
    // Bind only to this computer and let Windows select an available port.
    server.listen(0, "127.0.0.1", () => {
      localServer = server;
      // Remember the chosen address so the window and navigation checks share it.
      localOrigin = `http://127.0.0.1:${server.address().port}`;
      resolveServer();
    });
  });
}

// Open only secure web links in the user's default browser, never inside this app.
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

// Create the main app window and send it to the local web app.
async function createWindow() {
  mainWindow = new BrowserWindow({
    // Start at a useful desktop size while keeping enough room for the dashboard.
    width: 1440,
    height: 960,
    minWidth: 900,
    minHeight: 650,
    // Avoid showing a blank window before the first page is ready.
    show: false,
    autoHideMenuBar: true,
    icon: resolve(appRoot, "assets", "trade-tracker.ico"),
    // Preload adds only a safe desktop marker; the page gets no Node.js access.
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: resolve(appRoot, "desktop", "preload.cjs"),
      sandbox: true,
    },
  });

  // Links opened in a new tab should go to the regular browser instead.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternalUrl(url);
    return { action: "deny" };
  });
  // Keep navigation inside the app only for this local server's exact origin.
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin === localOrigin) return;
    event.preventDefault();
    openExternalUrl(url);
  });
  // Reveal the window only after Chromium has painted its first usable frame.
  mainWindow.once("ready-to-show", () => mainWindow.show());
  // Drop the reference when the user closes the window.
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  // Load the app root; the server maps it to index.html.
  await mainWindow.loadURL(`${localOrigin}/`);
}

// Allow only one copy of TradeTracker; a second launch brings the existing window forward.
const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) {
  app.quit();
} else {
  // Focus the existing window when Windows starts a second copy from a shortcut.
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  // Start the server and window once Electron has finished initializing.
  app.whenReady()
    .then(async () => {
      await serveFiles();
      await createWindow();
    })
    .catch((error) => {
      console.error("[TradeTracker] Could not start the desktop app.", error);
      app.quit();
    });

  // macOS may keep the app open after its last window closes, so reopen a window on demand.
  app.on("activate", () => {
    if (mainWindow) return;
    createWindow().catch((error) => {
      console.error("[TradeTracker] Could not open the desktop window.", error);
      app.quit();
    });
  });

  // Release the local server when the user quits the application.
  app.on("before-quit", () => {
    if (localServer) localServer.close();
  });

  // Windows and Linux normally quit when the final window is closed.
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
