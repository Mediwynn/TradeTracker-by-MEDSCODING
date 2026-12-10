// Electron's isolated bridge is the safe way to expose a tiny app-status flag to the page.
const { contextBridge } = require("electron");

// The web code uses this marker to keep local-only developer login features disabled.
contextBridge.exposeInMainWorld("TRADE_TRACKER_DESKTOP", true);
