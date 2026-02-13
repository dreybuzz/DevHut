"use strict";
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
const electron = require("electron");
const path = require("path");
const express = require("express");
const ws = require("ws");
const http = require("http");
const net = require("net");
const os = require("os");
const fs = require("fs");
function _interopNamespaceDefault(e) {
  const n = Object.create(null, { [Symbol.toStringTag]: { value: "Module" } });
  if (e) {
    for (const k in e) {
      if (k !== "default") {
        const d = Object.getOwnPropertyDescriptor(e, k);
        Object.defineProperty(n, k, d.get ? d : {
          enumerable: true,
          get: () => e[k]
        });
      }
    }
  }
  n.default = e;
  return Object.freeze(n);
}
const path__namespace = /* @__PURE__ */ _interopNamespaceDefault(path);
const http__namespace = /* @__PURE__ */ _interopNamespaceDefault(http);
const net__namespace = /* @__PURE__ */ _interopNamespaceDefault(net);
const os__namespace = /* @__PURE__ */ _interopNamespaceDefault(os);
const fs__namespace = /* @__PURE__ */ _interopNamespaceDefault(fs);
function setupAutoUpdater(mainWindow2) {
  try {
    const { autoUpdater } = require("electron-updater");
    autoUpdater.checkForUpdatesAndNotify();
    autoUpdater.on("update-available", () => {
      mainWindow2.webContents.send("update:available");
    });
    autoUpdater.on("update-downloaded", () => {
      electron.dialog.showMessageBox(mainWindow2, {
        type: "info",
        title: "Update Ready",
        message: "An update is ready to install. Restart now?",
        buttons: ["Restart Now", "Later"]
      }).then(({ response }) => {
        if (response === 0) {
          autoUpdater.quitAndInstall();
        }
      });
    });
    autoUpdater.on("error", (err) => {
      console.error("[Updater] Error:", err.message);
    });
  } catch (err) {
    console.warn("[Updater] electron-updater not available:", err);
  }
}
function generateId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    return (c === "x" ? r : r & 3 | 8).toString(16);
  });
}
function getNetworkAddresses() {
  const addresses = [];
  const ifaces = os__namespace.networkInterfaces();
  for (const [name, nets] of Object.entries(ifaces)) {
    if (!nets) continue;
    const lname = name.toLowerCase();
    if (/^(utun|tun|tap|tailscale|wg|docker|br-|veth|vmnet|virbr)/.test(lname)) continue;
    for (const net2 of nets) {
      if (net2.internal || net2.family !== "IPv4") continue;
      const first = parseInt(net2.address.split(".")[0], 10);
      const second = parseInt(net2.address.split(".")[1], 10);
      if (first === 100 && second >= 64 && second <= 127) continue;
      if (first === 169 && second === 254) continue;
      addresses.push(net2.address);
    }
  }
  return addresses;
}
function portInUse(port) {
  return new Promise((resolve) => {
    const tester = net__namespace.createServer().once("error", (err) => {
      resolve(err.code === "EADDRINUSE");
    }).once("listening", () => {
      tester.close(() => resolve(false));
    }).listen(port, "0.0.0.0");
  });
}
class PasteBinServer {
  constructor(config) {
    __publicField(this, "pastes", []);
    __publicField(this, "server", null);
    __publicField(this, "wss", null);
    __publicField(this, "port");
    __publicField(this, "dataDir");
    __publicField(this, "dataFile");
    __publicField(this, "configFile");
    /** True if another process already owns the port (e.g. Vite plugin in dev) */
    __publicField(this, "externalServer", false);
    this.port = config.port;
    this.dataDir = config.dataDir;
    this.dataFile = path__namespace.join(this.dataDir, "pastebin-pastes.json");
    this.configFile = path__namespace.join(this.dataDir, "pastebin-config.json");
    this.ensureDataDir();
  }
  ensureDataDir() {
    if (!fs__namespace.existsSync(this.dataDir)) fs__namespace.mkdirSync(this.dataDir, { recursive: true });
  }
  loadPastes() {
    try {
      if (fs__namespace.existsSync(this.dataFile)) {
        this.pastes = JSON.parse(fs__namespace.readFileSync(this.dataFile, "utf-8"));
        console.log(`[PasteBin] Loaded ${this.pastes.length} pastes from disk`);
      }
    } catch {
      this.pastes = [];
    }
  }
  savePastes() {
    try {
      fs__namespace.writeFileSync(this.dataFile, JSON.stringify(this.pastes, null, 2));
    } catch (err) {
      console.error("[PasteBin] Failed to save pastes:", err);
    }
  }
  saveConfig() {
    try {
      fs__namespace.writeFileSync(this.configFile, JSON.stringify({ port: this.port }, null, 2));
    } catch {
    }
  }
  loadConfig() {
    try {
      if (fs__namespace.existsSync(this.configFile)) {
        const raw = JSON.parse(fs__namespace.readFileSync(this.configFile, "utf-8"));
        if (raw.port >= 1024 && raw.port <= 65535) return { port: raw.port };
      }
    } catch {
    }
    return { port: this.port };
  }
  getPort() {
    return this.port;
  }
  getNetworkInfo() {
    const lanAddresses = getNetworkAddresses();
    return {
      port: this.port,
      addresses: ["localhost", ...lanAddresses],
      urls: [
        `http://localhost:${this.port}`,
        ...lanAddresses.map((a) => `http://${a}:${this.port}`)
      ]
    };
  }
  isRunning() {
    return this.externalServer || this.server !== null && this.server.listening;
  }
  async start() {
    var _a;
    const savedConfig = this.loadConfig();
    this.port = savedConfig.port;
    const taken = await portInUse(this.port);
    if (taken) {
      console.log(`[PasteBin] Port ${this.port} already in use — connecting to existing server`);
      this.externalServer = true;
      return;
    }
    if ((_a = this.server) == null ? void 0 : _a.listening) {
      await this.stop();
    }
    this.loadPastes();
    return new Promise((resolve, reject) => {
      const app = express();
      const httpServer = http__namespace.createServer(app);
      httpServer.on("error", (err) => {
        if (err.code === "EADDRINUSE") {
          console.log(`[PasteBin] Port ${this.port} became busy — using external server`);
          this.externalServer = true;
          resolve();
        } else {
          console.error("[PasteBin] Server error:", err.message);
          reject(err);
        }
      });
      this.server = httpServer;
      this.wss = new ws.WebSocketServer({ server: httpServer });
      this.wss.on("error", (err) => {
        console.error("[PasteBin] WebSocket error:", err.message);
      });
      app.use(express.json());
      app.use((_req, res, next) => {
        res.header("Access-Control-Allow-Origin", "*");
        res.header("Access-Control-Allow-Methods", "GET, POST, DELETE, PUT, OPTIONS");
        res.header("Access-Control-Allow-Headers", "Content-Type");
        if (_req.method === "OPTIONS") return res.sendStatus(200);
        next();
      });
      app.get("/api/network-info", (_req, res) => res.json(this.getNetworkInfo()));
      app.get("/api/config", (_req, res) => res.json({ port: this.port }));
      const webDistPaths = [
        path__namespace.resolve(process.cwd(), "dist-pastebin-web"),
        path__namespace.resolve(__dirname, "..", "dist-pastebin-web"),
        path__namespace.resolve(__dirname, "..", "..", "dist-pastebin-web")
      ];
      let webDistDir = "";
      for (const p of webDistPaths) {
        if (fs__namespace.existsSync(path__namespace.join(p, "index.html"))) {
          webDistDir = p;
          break;
        }
      }
      if (webDistDir) {
        app.use(express.static(webDistDir));
      }
      app.get("/", (_req, res) => {
        const indexPath = webDistDir ? path__namespace.join(webDistDir, "index.html") : "";
        if (indexPath && fs__namespace.existsSync(indexPath)) {
          res.sendFile(indexPath);
        } else {
          res.send('<html><body style="background:#09090b;color:#e4e4e7;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh"><div style="text-align:center"><h1>📋 PasteBin</h1><p style="color:#a1a1a6;margin-top:8px">Web client not built. Run <code style="background:#27272a;padding:2px 8px;border-radius:4px">npm run build:web</code></p></div></body></html>');
        }
      });
      app.put("/api/config/port", (req, res) => {
        const { port: newPort } = req.body;
        if (!newPort || newPort < 1024 || newPort > 65535) {
          return res.status(400).json({ error: "Port must be between 1024 and 65535" });
        }
        this.port = newPort;
        this.saveConfig();
        res.json({ success: true, port: newPort, message: "Port saved. Restart to apply." });
      });
      app.get("/api/pastes", (_req, res) => res.json({ pastes: this.pastes }));
      app.post("/api/pastes", (req, res) => {
        const { content, username } = req.body;
        if (!content || !username) return res.status(400).json({ error: "Missing content or username" });
        const paste = { id: generateId(), content, username, createdAt: Date.now() };
        this.pastes.push(paste);
        this.savePastes();
        this.broadcast("paste:created", paste);
        res.status(201).json(paste);
      });
      app.delete("/api/pastes/:id", (req, res) => {
        const { id } = req.params;
        const { username } = req.body;
        const idx = this.pastes.findIndex((p) => p.id === id);
        if (idx === -1) return res.status(404).json({ error: "Not found" });
        if (this.pastes[idx].username !== username) return res.status(403).json({ error: "Unauthorized" });
        this.pastes.splice(idx, 1);
        this.savePastes();
        this.broadcast("paste:deleted", { id });
        res.json({ success: true });
      });
      this.wss.on("connection", (ws2) => {
        ws2.send(JSON.stringify({ type: "init", data: this.pastes }));
      });
      httpServer.listen(this.port, "0.0.0.0", () => {
        const info = this.getNetworkInfo();
        console.log(`[PasteBin] Server listening on port ${this.port}`);
        console.log(`[PasteBin] Local:   http://localhost:${this.port}`);
        info.urls.forEach((url) => console.log(`[PasteBin] Network: ${url}`));
        resolve();
      });
    });
  }
  async stop() {
    if (this.externalServer) {
      this.externalServer = false;
      return;
    }
    return new Promise((resolve) => {
      if (this.wss) {
        this.wss.clients.forEach((c) => c.close());
        this.wss.close();
        this.wss = null;
      }
      if (this.server) {
        this.server.close(() => {
          this.server = null;
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
  async restart(newPort) {
    if (newPort !== void 0) {
      this.port = newPort;
      this.saveConfig();
    }
    this.externalServer = false;
    await this.stop();
    await this.start();
  }
  broadcast(type, data) {
    if (!this.wss) return;
    const msg = JSON.stringify({ type, data });
    this.wss.clients.forEach((c) => {
      if (c.readyState === ws.WebSocket.OPEN) c.send(msg);
    });
  }
}
function httpGet(url, timeout = 2e3) {
  return new Promise((resolve) => {
    const req = http__namespace.get(url, { timeout }, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve(null);
        }
      });
    });
    req.on("error", () => resolve(null));
    req.on("timeout", () => {
      req.destroy();
      resolve(null);
    });
  });
}
function setupPastebinIPC(server) {
  electron.ipcMain.handle("pastebin:system-username", async () => {
    return os__namespace.userInfo().username || null;
  });
  electron.ipcMain.handle("pastebin:server-info", async () => {
    const port = server.getPort();
    const running = server.isRunning();
    if (running) {
      const info = await httpGet(`http://localhost:${port}/api/network-info`);
      if (info) {
        return { running: true, port: info.port || port, addresses: info.addresses || [], urls: info.urls || [] };
      }
      const localInfo = server.getNetworkInfo();
      return { running: true, ...localInfo };
    }
    return { running: false, port, addresses: [], urls: [] };
  });
  electron.ipcMain.handle("pastebin:get-port", async () => server.getPort());
  electron.ipcMain.handle("pastebin:set-port", async (_event, { port }) => {
    if (port < 1024 || port > 65535) {
      return { success: false, error: "Port must be between 1024 and 65535" };
    }
    try {
      await server.restart(port);
      return { success: true, port: server.getPort() };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
  electron.ipcMain.handle("pastebin:restart", async () => {
    try {
      await server.restart();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
}
const getUserDataPath = () => electron.app.getPath("userData");
const getDevHutDir = () => path__namespace.join(getUserDataPath(), "devhut");
const getModulesDataDir = () => path__namespace.join(getDevHutDir(), "modules");
const getSharedDataPath = () => path__namespace.join(getDevHutDir(), "shared.json");
const getStatusesPath = () => path__namespace.join(getDevHutDir(), "module-statuses.json");
function ensureDir(dir) {
  if (!fs__namespace.existsSync(dir)) {
    fs__namespace.mkdirSync(dir, { recursive: true });
  }
}
function loadJSON(filePath) {
  try {
    if (!fs__namespace.existsSync(filePath)) return null;
    const content = fs__namespace.readFileSync(filePath, "utf-8");
    return JSON.parse(content);
  } catch (err) {
    console.error(`[Storage] Failed to load JSON from ${filePath}:`, err);
    return null;
  }
}
function saveJSON(filePath, data) {
  const dir = path__namespace.dirname(filePath);
  ensureDir(dir);
  fs__namespace.writeFileSync(filePath, JSON.stringify(data, null, 2));
}
electron.ipcMain.handle(
  "storage:saveModuleData",
  async (_event, { moduleId, fileName, key, data }) => {
    const dir = getModulesDataDir();
    ensureDir(dir);
    const filePath = path__namespace.join(dir, fileName);
    const existing = loadJSON(filePath) || {};
    existing[key] = data;
    saveJSON(filePath, existing);
  }
);
electron.ipcMain.handle("storage:loadModuleData", async (_event, { moduleId }) => {
  const filePath = path__namespace.join(getModulesDataDir(), `${moduleId}.json`);
  return loadJSON(filePath) || {};
});
electron.ipcMain.handle("storage:saveSharedData", async (_event, { data }) => {
  saveJSON(getSharedDataPath(), data);
});
electron.ipcMain.handle("storage:loadSharedData", async () => {
  return loadJSON(getSharedDataPath()) || {};
});
electron.ipcMain.handle("storage:saveModuleStatuses", async (_event, { statuses }) => {
  saveJSON(getStatusesPath(), statuses);
});
electron.ipcMain.handle("storage:loadModuleStatuses", async () => {
  return loadJSON(getStatusesPath()) || {};
});
electron.ipcMain.handle(
  "permissions:check",
  async (_event, { moduleId, permission }) => {
    return true;
  }
);
electron.ipcMain.handle(
  "permissions:request",
  async (_event, { moduleId, permissions }) => {
    return { granted: true, permissions };
  }
);
process.on("uncaughtException", (err) => {
  console.error("[Main] Uncaught exception (non-fatal):", err.message);
});
process.on("unhandledRejection", (reason) => {
  console.error("[Main] Unhandled rejection (non-fatal):", reason);
});
let mainWindow = null;
let pastebinServer = null;
const isDev = !electron.app.isPackaged;
function getDataDir() {
  return path__namespace.join(electron.app.getPath("userData"), "devhut");
}
async function createWindow() {
  const isMac = process.platform === "darwin";
  mainWindow = new electron.BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: "DevHut",
    webPreferences: {
      preload: path__namespace.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    },
    ...isMac ? { titleBarStyle: "hiddenInset", trafficLightPosition: { x: 16, y: 16 } } : { titleBarStyle: "default" }
  });
  if (isDev) {
    mainWindow.loadURL("http://localhost:5173");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path__namespace.join(__dirname, "../dist/index.html"));
  }
  if (!isDev) {
    setupAutoUpdater(mainWindow);
  }
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
electron.app.on("ready", async () => {
  const dataDir = getDataDir();
  pastebinServer = new PasteBinServer({ port: 5437, dataDir });
  setupPastebinIPC(pastebinServer);
  try {
    await pastebinServer.start();
  } catch (err) {
    console.error("[Main] PasteBin server failed to start:", err);
  }
  await createWindow();
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") electron.app.quit();
});
electron.app.on("activate", () => {
  if (mainWindow === null) createWindow();
});
electron.app.on("before-quit", async () => {
  if (pastebinServer) await pastebinServer.stop();
});
