const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("TRADE_TRACKER_DESKTOP", true);
