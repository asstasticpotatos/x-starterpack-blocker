(() => {
  const DEFAULT_BEARER_TOKEN =
    "";
  const DEFAULT_DELAY_MS = 1200;
  const SETTINGS_KEY = "xspb_settings";
  const MIN_ITEMS = 3;
  const REQUEST_TIMEOUT_MS = 15000;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const getCookie = (name) => {
    const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : "";
  };

  const withTimeout = async (promise, ms) => {
    let timer;
    try {
      return await Promise.race([
        promise,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("Request timed out")), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const getSettings = async () => {
    const stored = await chrome.storage.sync.get(SETTINGS_KEY);
    return {
      bearerToken:
        stored?.[SETTINGS_KEY]?.bearerToken ||
        window.__INITIAL_STATE__?.session?.bearerToken ||
        DEFAULT_BEARER_TOKEN,
      delayMs: stored?.[SETTINGS_KEY]?.delayMs || DEFAULT_DELAY_MS,
    };
  };

  const parseUsername = (href) => {
    try {
      const url = new URL(href, location.origin);
      if (!/^(x|twitter)\.com$/.test(url.hostname)) return null;
      const [first] = url.pathname.split("/").filter(Boolean);
      if (!first) return null;
      const denied = new Set([
        "home",
        "explore",
        "notifications",
        "messages",
        "i",
        "search",
        "settings",
        "compose",
        "intent",
        "share",
        "hashtag",
      ]);
      if (denied.has(first.toLowerCase())) return null;
      return first.replace(/^@/, "");
    } catch {
      return null;
    }
  };

  const extractUsernames = (container) => {
    const anchors = Array.from(
      container.querySelectorAll('a[href^="https://x.com/"], a[href^="https://twitter.com/"]')
    );
    const usernames = new Set();
    for (const a of anchors) {
      const username = parseUsername(a.href);
      if (username) usernames.add(username);
    }
    return Array.from(usernames);
  };

  const isStarterpackContainer = (container) => {
    if (!container) return false;
    const className = container.className || "";
    const hasScrollHint =
      className.includes("overflow-x-auto") ||
      className.includes("overflow-x") ||
      container.style.overflowX === "auto" ||
      container.style.overflowX === "scroll";
    if (!hasScrollHint) return false;
    const usernames = extractUsernames(container);
    return usernames.length >= MIN_ITEMS;
  };

  const findStarterpackContainers = () => {
    const candidates = Array.from(document.querySelectorAll("div"));
    return candidates.filter((div) => isStarterpackContainer(div));
  };

  const setStatus = (controlEl, text, type = "info") => {
    const status = controlEl.querySelector(".xspb-status");
    status.textContent = text;
    status.dataset.type = type;
  };

  const blockUser = async (username, settings) => {
    const csrf = getCookie("ct0");
    if (!csrf) throw new Error("Missing ct0 cookie. Are you logged in?");

    const endpoint = `${location.origin}/i/api/1.1/blocks/create.json`;
    const body = new URLSearchParams({
      screen_name: username,
      skip_status: "1",
    });

    const res = await withTimeout(
      fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          authorization: `Bearer ${settings.bearerToken}`,
          "x-csrf-token": csrf,
          "x-twitter-active-user": "yes",
          "x-twitter-auth-type": "OAuth2Session",
        },
        body,
      }),
      REQUEST_TIMEOUT_MS
    );

    if (!res.ok) {
      let message = `HTTP ${res.status}`;
      try {
        const data = await res.json();
        if (data?.errors?.[0]?.message) message = data.errors[0].message;
      } catch {
        // Ignore JSON parse errors
      }
      throw new Error(message);
    }

    return true;
  };

  const createControls = (container) => {
    const controls = document.createElement("div");
    controls.className = "xspb-controls";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "xspb-button";
    button.textContent = "Block starterpack";

    const status = document.createElement("span");
    status.className = "xspb-status";
    status.textContent = "Ready";

    button.addEventListener("click", async () => {
      button.disabled = true;
      const usernames = extractUsernames(container);
      if (usernames.length === 0) {
        setStatus(controls, "No profiles found", "error");
        button.disabled = false;
        return;
      }

      setStatus(controls, `Blocking ${usernames.length} profiles...`, "info");
      const settings = await getSettings();
      let blocked = 0;
      for (const username of usernames) {
        try {
          setStatus(controls, `Blocking @${username} (${blocked + 1}/${usernames.length})`, "info");
          await blockUser(username, settings);
          blocked += 1;
        } catch (err) {
          setStatus(
            controls,
            `Failed on @${username}: ${err.message || "Unknown error"}`,
            "error"
          );
          button.disabled = false;
          return;
        }
        await sleep(settings.delayMs);
      }

      setStatus(controls, `Done. Blocked ${blocked} profiles.`, "success");
      button.disabled = false;
    });

    controls.appendChild(button);
    controls.appendChild(status);
    return controls;
  };

  const attachControls = () => {
    const containers = findStarterpackContainers();
    for (const container of containers) {
      if (container.dataset.xspbAttached === "true") continue;
      const controls = createControls(container);
      container.dataset.xspbAttached = "true";
      if (container.parentElement) {
        container.parentElement.insertBefore(controls, container);
      } else {
        container.prepend(controls);
      }
    }
  };

  const observe = () => {
    attachControls();
    const observer = new MutationObserver(() => {
      attachControls();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observe);
  } else {
    observe();
  }
})();
