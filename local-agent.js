console.log("🔥 Local Agent file started");

import express from "express";
import cors from "cors";
import { chromium } from "playwright";
import { exec } from "child_process";

let browser = null;
let context = null;
let page = null;

const app = express();
const PORT = 3001;

app.use(cors({ origin: "*" }));
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.send("Myraa Local Agent Running");
});

// Status route
app.get("/api/status", (req, res) => {
  res.json({
    connected: true,
    browserActive: browser ? true : false,
    currentUrl: page ? page.url() : null,
    lastAction: "running",
    logs: []
  });
});

// Browser actions
app.post("/api/action", async (req, res) => {
  try {
    const { type, args } = req.body;

    if (!browser || !browser.isConnected() || !page || page.isClosed()) {
      browser = await chromium.launch({
        headless: false
      });

      context = await browser.newContext();
      page = await context.newPage();
    }

    switch (type) {

      case "browserOpen": {
        let url = args?.url || "";

        if (!url.startsWith("http://") && !url.startsWith("https://")) {
          url = "https://" + url;
        }

        await page.goto(url, {
          waitUntil: "domcontentloaded",
          timeout: 30000
        });

        return res.json({
          success: true,
          action: "browserOpen",
          url
        });
      }

      case "browserSearch": {
        const query = args?.query || "";

        await page.goto(
          `https://www.google.com/search?q=${encodeURIComponent(query)}`,
          {
            waitUntil: "domcontentloaded",
            timeout: 30000
          }
        );

        return res.json({
          success: true,
          action: "browserSearch",
          query
        });
      }

      case "browserScroll": {
        const amount = args?.amount || 500;

        await page.mouse.wheel(0, amount);

        return res.json({
          success: true,
          action: "browserScroll"
        });
      }

      case "browserGoBack": {
        await page.goBack();

        return res.json({
          success: true,
          action: "browserGoBack"
        });
      }
      case "openApp": {
  const app = args?.app || "";

  exec(`start "" "${app}"`);

  return res.json({
    success: true,
    action: "openApp",
    app
  });
}

case "lockPC": {
  exec("rundll32.exe user32.dll,LockWorkStation");

  return res.json({
    success: true,
    action: "lockPC"
  });
}

case "restartPC": {
  exec("shutdown /r /t 0");

  return res.json({
    success: true,
    action: "restartPC"
  });
}

case "shutdownPC": {
  exec("shutdown /s /t 0");

  return res.json({
    success: true,
    action: "shutdownPC"
  });
}

case "sleepPC": {
  exec("rundll32.exe powrprof.dll,SetSuspendState 0,1,0");

  return res.json({
    success: true,
    action: "sleepPC"
  });
}

      default:
        return res.json({
          success: false,
          error: `Unsupported action: ${type}`
        });
    }

  } catch (error) {
    console.error("ERROR:", error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});