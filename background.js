const SETTINGS_KEY = "xspb_settings";

const saveBearerToken = async (token) => {
  if (!token || !token.startsWith("Bearer ")) return;
  const bearer = token.replace(/^Bearer\s+/i, "").trim();
  if (!bearer) return;

  const stored = await chrome.storage.sync.get(SETTINGS_KEY);
  const settings = stored?.[SETTINGS_KEY] || {};
  if (settings.bearerToken === bearer) return;

  await chrome.storage.sync.set({
    [SETTINGS_KEY]: {
      ...settings,
      bearerToken: bearer,
    },
  });
};

chrome.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    if (!details.requestHeaders) return;
    for (const header of details.requestHeaders) {
      if (header.name.toLowerCase() === "authorization") {
        saveBearerToken(header.value || "");
        break;
      }
    }
  },
  {
    urls: ["https://x.com/*", "https://twitter.com/*"],
  },
  ["requestHeaders", "extraHeaders"]
);
