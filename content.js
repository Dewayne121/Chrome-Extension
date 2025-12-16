const TRIGGER_PREFIX = ";;";

function isEditable(el) {
  if (!el) return false;
  const tag = el.tagName?.toLowerCase();
  if (tag === "textarea") return true;
  if (tag === "input") {
    const t = (el.getAttribute("type") || "text").toLowerCase();
    return ["text", "search", "email", "url"].includes(t);
  }
  if (el.isContentEditable) return true;
  return false;
}

function getText(el) {
  const tag = el.tagName?.toLowerCase();
  if (tag === "textarea" || tag === "input") return el.value;
  if (el.isContentEditable) return el.innerText;
  return "";
}

function setText(el, text) {
  const tag = el.tagName?.toLowerCase();
  if (tag === "textarea" || tag === "input") {
    el.value = text;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  if (el.isContentEditable) {
    el.focus();
    document.execCommand("selectAll", false, null);
    document.execCommand("insertText", false, text);
  }
}

function cursorAtEnd(el) {
  const tag = el.tagName?.toLowerCase();
  if (tag === "textarea" || tag === "input") {
    return el.selectionStart === el.value.length && el.selectionEnd === el.value.length;
  }
  return true;
}

let busy = false;

async function handleTrigger(el) {
  if (busy) return;
  const raw = getText(el);
  if (!raw) return;
  const trimmed = raw.trim();
  if (!trimmed.startsWith(TRIGGER_PREFIX)) return;

  const prompt = trimmed.slice(TRIGGER_PREFIX.length).trim();
  if (!prompt) return;

  busy = true;
  const original = raw;

  try { setText(el, "⏳ Generating…"); } catch {}

  const resp = await chrome.runtime.sendMessage({ type: "GENERATE", prompt });
  if (!resp?.ok) {
    const err = resp?.error || "Unknown error";
    setText(el, `⚠️ ${err}\n\n${original}`);
    busy = false;
    return;
  }
  setText(el, resp.result);
  busy = false;
}

document.addEventListener("keydown", (e) => {
  if (e.key !== "Tab" || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey) return;

  const el = document.activeElement;
  if (!isEditable(el)) return;
  if (!cursorAtEnd(el)) return;

  const txt = getText(el);
  if (!txt || !txt.trim().startsWith(TRIGGER_PREFIX)) return;

  e.preventDefault();
  handleTrigger(el);
}, true);
