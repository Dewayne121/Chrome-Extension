async function getSettings() {
  const defaults = {
    apiBaseUrl: "https://api.openai.com",
    apiKey: "",
    model: "gpt-4o-mini",
    systemPrompt: "You are a helpful assistant. Keep replies clear and concise unless asked otherwise.",
    temperature: 0.3,
    maxTokens: 400
  };
  const stored = await chrome.storage.sync.get(defaults);
  return stored;
}

async function callOpenAICompatible({ apiBaseUrl, apiKey, model, systemPrompt, temperature, maxTokens, userPrompt }) {
  if (!apiKey) throw new Error("Missing API key. Open the extension options to set it.");
  const url = apiBaseUrl.replace(/\/+$/, "") + "/v1/chat/completions";

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature,
      max_tokens: maxTokens
    })
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(`API error ${resp.status}: ${text.slice(0, 300)}`);
  }

  const data = await resp.json();
  const out = data?.choices?.[0]?.message?.content;
  if (!out) throw new Error("No text returned from the model.");
  return out.trim();
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg?.type !== "GENERATE") return;
    const settings = await getSettings();
    const result = await callOpenAICompatible({ ...settings, userPrompt: msg.prompt });
    sendResponse({ ok: true, result });
  })().catch((err) => {
    sendResponse({ ok: false, error: String(err?.message || err) });
  });
  return true;
});
