const els = {
  apiBaseUrl: document.getElementById("apiBaseUrl"),
  apiKey: document.getElementById("apiKey"),
  model: document.getElementById("model"),
  systemPrompt: document.getElementById("systemPrompt"),
  temperature: document.getElementById("temperature"),
  maxTokens: document.getElementById("maxTokens"),
  status: document.getElementById("status"),
  error: document.getElementById("error"),
  save: document.getElementById("save"),
  test: document.getElementById("test")
};

const defaults = {
  apiBaseUrl: "https://api.openai.com",
  apiKey: "",
  model: "gpt-4o-mini",
  systemPrompt: "You are a helpful assistant. Keep replies clear and concise unless asked otherwise.",
  temperature: 0.3,
  maxTokens: 400
};

function showStatus(msg) {
  els.status.textContent = msg;
}

function showError(msg) {
  els.error.textContent = msg || "";
}

async function load() {
  const cfg = await chrome.storage.sync.get(defaults);
  els.apiBaseUrl.value = cfg.apiBaseUrl;
  els.apiKey.value = cfg.apiKey;
  els.model.value = cfg.model;
  els.systemPrompt.value = cfg.systemPrompt;
  els.temperature.value = cfg.temperature;
  els.maxTokens.value = cfg.maxTokens;
}
load();

async function save() {
  showError("");
  const cfg = {
    apiBaseUrl: els.apiBaseUrl.value.trim() || defaults.apiBaseUrl,
    apiKey: els.apiKey.value.trim(),
    model: els.model.value.trim() || defaults.model,
    systemPrompt: els.systemPrompt.value.trim() || defaults.systemPrompt,
    temperature: Number(els.temperature.value || defaults.temperature),
    maxTokens: Number(els.maxTokens.value || defaults.maxTokens)
  };
  await chrome.storage.sync.set(cfg);
  showStatus("Saved.");
}

els.save.addEventListener("click", save);

els.test.addEventListener("click", async () => {
  showError("");
  await save();
  showStatus("Testing…");
  const resp = await chrome.runtime.sendMessage({ type: "GENERATE", prompt: "Write one short paragraph explaining how trees grow." });
  if (!resp?.ok) {
    showError(resp?.error || "Unknown error");
    showStatus("Test failed.");
    return;
  }
  showStatus("Test OK. Output below:");
  showError(resp.result);
});
