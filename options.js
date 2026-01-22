const SETTINGS_KEY = "xspb_settings";

const load = async () => {
  const stored = await chrome.storage.sync.get(SETTINGS_KEY);
  const settings = stored?.[SETTINGS_KEY] || {};
  document.getElementById("bearer").value = settings.bearerToken || "";
  document.getElementById("delay").value = settings.delayMs || 1200;
};

const save = async () => {
  const bearerToken = document.getElementById("bearer").value.trim();
  const delayMs = Number(document.getElementById("delay").value || 1200);
  await chrome.storage.sync.set({
    [SETTINGS_KEY]: {
      bearerToken,
      delayMs: Number.isFinite(delayMs) && delayMs > 0 ? delayMs : 1200,
    },
  });
  const status = document.getElementById("status");
  status.textContent = "Saved";
  setTimeout(() => {
    status.textContent = "";
  }, 1200);
};

document.getElementById("save").addEventListener("click", save);

load();
