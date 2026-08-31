"use strict";

const STORAGE = {
  profile: "dooduang.profile.v2",
  messages: "dooduang.messages.v2",
};

const $ = (id) => document.getElementById(id);
const elements = {
  emptyState: $("empty-state"),
  landingDetails: $("landing-details"),
  conversationPanel: document.querySelector(".conversation-panel"),
  messages: $("messages-list"),
  loading: $("loading-indicator"),
  loadingLabel: $("loading-label"),
  notice: $("notice"),
  form: $("chat-form"),
  input: $("message-input"),
  send: $("send-button"),
  stop: $("stop-button"),
  newChat: $("new-chat-button"),
  focusComposer: $("focus-composer-button"),
  profileButton: $("profile-button"),
  profileButtonLabel: $("profile-button-label"),
  profileDot: $("profile-dot"),
  profileStatus: $("profile-status"),
  profileDialog: $("profile-dialog"),
  profileForm: $("profile-form"),
  profileError: $("profile-form-error"),
  clearProfile: $("clear-profile-button"),
  saveProfile: $("save-profile-button"),
  unknownTime: $("unknown-time-input"),
  birthTime: $("birth-time-input"),
  sourcesDialog: $("sources-dialog"),
  sourcesList: $("sources-list"),
};

const STATUS_LABELS = {
  ok: "Complete",
  partial: "Partial",
  unavailable: "Unavailable",
};

function readStored(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

const state = {
  profile: readStored(STORAGE.profile, null),
  messages: readStored(STORAGE.messages, []),
  controller: null,
  pendingPrompt: null,
  noticeTimer: null,
  sourcesLoaded: false,
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function containsThai(value) {
  return /[\u0E00-\u0E7F]/.test(String(value ?? ""));
}

function applyScriptLanguage(node, value) {
  if (!node) return;
  const thai = containsThai(value);
  node.classList.toggle("thai-content", thai);
  node.setAttribute("lang", thai ? "th" : "en");
}

function inlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function renderMarkdown(markdown) {
  const lines = String(markdown || "").replace(/\r/g, "").split("\n");
  const output = [];
  let listType = null;
  const closeList = () => {
    if (listType) output.push(`</${listType}>`);
    listType = null;
  };
  for (const line of lines) {
    const heading = line.match(/^(#{2,3})\s+(.+)$/);
    const unordered = line.match(/^[-*]\s+(.+)$/);
    const ordered = line.match(/^\d+\.\s+(.+)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      output.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
    } else if (unordered || ordered) {
      const nextType = unordered ? "ul" : "ol";
      if (listType !== nextType) {
        closeList();
        listType = nextType;
        output.push(`<${listType}>`);
      }
      output.push(`<li>${inlineMarkdown((unordered || ordered)[1])}</li>`);
    } else if (!line.trim()) {
      closeList();
    } else {
      closeList();
      output.push(`<p>${inlineMarkdown(line)}</p>`);
    }
  }
  closeList();
  return output.join("");
}

function humanValue(value) {
  if (value === null || value === undefined || value === "") return "Not available";
  if (value === true) return "Yes";
  if (value === false) return "No";
  return String(value);
}

function normalizeProfile(profile) {
  if (!profile || !profile.birth_date) return null;
  const normalized = { ...profile };
  if (normalized.birth_time && normalized.birth_time.length > 5) {
    normalized.birth_time = normalized.birth_time.slice(0, 5);
  }
  if (!normalized.birth_time_known || !normalized.birth_time) {
    normalized.birth_time_known = false;
    normalized.birth_time = null;
  }
  normalized.timezone = normalized.timezone || "Asia/Bangkok";
  return normalized;
}

function storeProfile(profile) {
  const normalized = normalizeProfile(profile);
  if (!normalized) return;
  state.profile = normalized;
  localStorage.setItem(STORAGE.profile, JSON.stringify(normalized));
  updateProfileUI();
}

function renderTrace(reading) {
  if (!reading || !(reading.traditions || []).length) return "";
  const traditions = reading.traditions.map((tradition) => {
    const facts = (tradition.facts || []).map((fact) => {
      const note = fact.note ? `<span class="fact-note">${escapeHtml(fact.note)}</span>` : "";
      return `<dt>${escapeHtml(fact.label)}</dt><dd>${escapeHtml(humanValue(fact.value))}<span class="source-code">SOURCE · ${escapeHtml(fact.source_id)}</span>${note}</dd>`;
    }).join("");
    const limitations = (tradition.limitations || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    return `<section class="tradition-block">
      <div><span class="tradition-name">${escapeHtml(tradition.label)}</span><span class="tradition-status ${escapeHtml(tradition.status)}">${escapeHtml(STATUS_LABELS[tradition.status] || "Checking")}</span></div>
      <div class="tradition-detail"><h4>${escapeHtml(tradition.headline)}</h4>${facts ? `<dl class="facts-list">${facts}</dl>` : ""}${limitations ? `<ul>${limitations}</ul>` : ""}</div>
    </section>`;
  }).join("");
  const synthesis = reading.synthesis || {};
  const agreements = (synthesis.agreements || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const differences = (synthesis.differences || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const limitations = (synthesis.limitations || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const synthesisHtml = `<section class="synthesis-block"><h4>Across the three traditions</h4>${agreements ? `<div class="synthesis-group"><strong>SHARED THEMES</strong><ul>${agreements}</ul></div>` : ""}${differences ? `<div class="synthesis-group"><strong>DIFFERENT THEMES</strong><ul>${differences}</ul></div>` : ""}${limitations ? `<div class="synthesis-group"><strong>MISSING FACTS</strong><ul>${limitations}</ul></div>` : ""}</section>`;
  return `<details class="reading-trace"><summary><span class="trace-summary-label"><strong>Reading evidence</strong><small>Inspect the facts used for this response</small></span><span class="trace-toggle" aria-hidden="true"></span></summary><div class="trace-body"><p class="trace-overview">${escapeHtml(reading.summary || "")}</p>${traditions}${synthesisHtml}</div></details>`;
}

function renderGuidance(guardrail) {
  const suggestions = guardrail?.suggestions || [];
  if (!suggestions.length) return "";
  return `<div class="guided-suggestions">${suggestions.map((suggestion) => `<button type="button" data-guided-prompt="${escapeHtml(suggestion)}">${escapeHtml(suggestion)}</button>`).join("")}</div>`;
}

function setConversationMode(active) {
  document.body.classList.toggle("chat-active", active);
  elements.emptyState.classList.toggle("hidden", active);
  elements.landingDetails.classList.toggle("hidden", active);
  elements.newChat.disabled = !active;
}

function makeMessage(role, content, reading = null, guardrail = null) {
  const article = document.createElement("article");
  article.className = `message ${role}`;
  const label = document.createElement("div");
  label.className = "message-role";
  label.textContent = role === "user" ? "YOU" : "DOODUANG";
  const body = document.createElement("div");
  body.className = "message-body";
  const contentNode = document.createElement("div");
  contentNode.className = "message-content";
  if (role === "assistant") contentNode.innerHTML = renderMarkdown(content);
  else contentNode.textContent = content;
  applyScriptLanguage(contentNode, content);
  const guidanceNode = document.createElement("div");
  guidanceNode.className = "guidance-slot";
  guidanceNode.innerHTML = renderGuidance(guardrail);
  applyScriptLanguage(guidanceNode, (guardrail?.suggestions || []).join(" "));
  const traceNode = document.createElement("div");
  traceNode.className = "trace-slot";
  traceNode.innerHTML = renderTrace(reading);
  applyScriptLanguage(traceNode, JSON.stringify(reading || {}));
  body.append(contentNode, guidanceNode, traceNode);
  article.append(label, body);
  elements.messages.appendChild(article);
  setConversationMode(true);
  article.scrollIntoView({ behavior: "smooth", block: "end" });
  return { article, contentNode, guidanceNode, traceNode };
}

function persistMessages() {
  state.messages = state.messages.slice(-24);
  localStorage.setItem(STORAGE.messages, JSON.stringify(state.messages));
}

function appendMessage(role, content, reading = null, guardrail = null, persist = true) {
  const nodes = makeMessage(role, content, reading, guardrail);
  if (persist) {
    state.messages.push({ role, content, reading, guardrail });
    persistMessages();
  }
  return nodes;
}

function showNotice(message, isError = false) {
  clearTimeout(state.noticeTimer);
  elements.notice.textContent = message;
  applyScriptLanguage(elements.notice, message);
  elements.notice.classList.toggle("error", isError);
  elements.notice.classList.remove("hidden");
  state.noticeTimer = setTimeout(() => elements.notice.classList.add("hidden"), 5200);
}

function setBusy(busy) {
  elements.input.disabled = busy;
  elements.send.disabled = busy;
  elements.send.classList.toggle("hidden", busy);
  elements.stop.classList.toggle("hidden", !busy);
  elements.loading.classList.toggle("hidden", !busy);
  elements.form.classList.toggle("is-busy", busy);
  elements.input.setAttribute("aria-busy", String(busy));
  elements.messages.setAttribute("aria-busy", String(busy));
}

function autoResize() {
  elements.input.style.height = "auto";
  elements.input.style.height = `${Math.min(elements.input.scrollHeight, 160)}px`;
}

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function updateProfileUI() {
  const profile = state.profile;
  elements.profileDot.classList.toggle("active", Boolean(profile));
  elements.clearProfile.classList.toggle("hidden", !profile);
  if (!profile) {
    elements.profileButtonLabel.textContent = "Birth details";
    applyScriptLanguage(elements.profileButtonLabel, elements.profileButtonLabel.textContent);
    elements.profileStatus.innerHTML = "<span>No birth details <small>Add them when you want a computed reading</small></span>";
    applyScriptLanguage(elements.profileStatus, elements.profileStatus.textContent);
    return;
  }
  const name = profile.nickname || "Your chart";
  const time = profile.birth_time_known ? profile.birth_time : "time unknown";
  elements.profileButtonLabel.textContent = name;
  applyScriptLanguage(elements.profileButtonLabel, name);
  elements.profileStatus.innerHTML = `<span><strong>${escapeHtml(name)}</strong> · ${escapeHtml(formatDate(profile.birth_date))} <small>${escapeHtml(time)} · ${escapeHtml(profile.timezone)}</small></span>`;
  applyScriptLanguage(elements.profileStatus, `${name} ${profile.birth_date} ${time} ${profile.timezone}`);
}

function openProfileDialog() {
  const profile = state.profile || {};
  $("nickname-input").value = profile.nickname || "";
  $("birth-date-input").value = profile.birth_date || "";
  $("birth-time-input").value = profile.birth_time || "";
  $("place-input").value = profile.place || "";
  $("timezone-input").value = profile.timezone || "Asia/Bangkok";
  elements.unknownTime.checked = profile.birth_time_known === false;
  elements.birthTime.disabled = elements.unknownTime.checked;
  elements.profileError.classList.add("hidden");
  applyScriptLanguage(elements.profileError, "");
  elements.profileDialog.showModal();
}

function closeDialog(dialog) {
  if (dialog?.open) dialog.close();
}

function formatApiError(payload) {
  if (payload?.message) return payload.message;
  const detail = payload?.detail;
  if (Array.isArray(detail) && detail.length) {
    return detail.map((item) => String(item.msg || "").replace(/^Value error,\s*/i, "")).join(" · ");
  }
  return "Please check the details and try again.";
}

async function saveProfile(event) {
  event.preventDefault();
  elements.profileError.classList.add("hidden");
  const data = new FormData(elements.profileForm);
  const unknown = elements.unknownTime.checked || !data.get("birth_time");
  const profile = {
    birth_date: String(data.get("birth_date") || ""),
    birth_time: unknown ? null : String(data.get("birth_time")),
    birth_time_known: !unknown,
    place: String(data.get("place") || "").trim() || null,
    timezone: String(data.get("timezone") || "").trim(),
    nickname: String(data.get("nickname") || "").trim() || null,
  };
  elements.saveProfile.disabled = true;
  elements.saveProfile.textContent = "Calculating...";
  try {
    const response = await fetch("/api/v1/profile/compute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(formatApiError(payload));
    storeProfile(profile);
    closeDialog(elements.profileDialog);
    appendMessage("assistant", payload.summary, payload);
    if (state.pendingPrompt) {
      const prompt = state.pendingPrompt;
      state.pendingPrompt = null;
      await sendMessage(prompt);
    }
  } catch (error) {
    elements.profileError.textContent = error.message || "The chart could not be calculated. Try again.";
    applyScriptLanguage(elements.profileError, elements.profileError.textContent);
    elements.profileError.classList.remove("hidden");
  } finally {
    elements.saveProfile.disabled = false;
    elements.saveProfile.textContent = "Calculate my chart";
  }
}

function clearProfile() {
  if (!window.confirm("Clear the birth details stored in this browser?")) return;
  state.profile = null;
  localStorage.removeItem(STORAGE.profile);
  updateProfileUI();
  closeDialog(elements.profileDialog);
}

async function loadSources() {
  if (state.sourcesLoaded) return;
  try {
    const response = await fetch("/api/v1/sources");
    const payload = await response.json();
    if (!response.ok) throw new Error("The source register could not be opened.");
    elements.sourcesList.innerHTML = payload.sources.map((source) => `<article class="source-row"><div><h3>${escapeHtml(source.title)}</h3><p>${escapeHtml(source.role)}</p><p>${escapeHtml(source.rights)}</p>${source.url ? `<a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">Open source ↗</a>` : ""}</div><span class="source-tag ${source.used_in_p0 ? "" : "reference"}">${source.used_in_p0 ? "USED IN P0" : "REFERENCE"}</span></article>`).join("");
    applyScriptLanguage(elements.sourcesList, JSON.stringify(payload.sources));
    state.sourcesLoaded = true;
  } catch (error) {
    elements.sourcesList.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
    applyScriptLanguage(elements.sourcesList, error.message);
  }
}

function parseSseChunk(buffer, onEvent) {
  const chunks = buffer.split("\n\n");
  const remainder = chunks.pop() || "";
  for (const chunk of chunks) {
    const line = chunk.split("\n").find((item) => item.startsWith("data:"));
    if (!line) continue;
    try {
      onEvent(JSON.parse(line.slice(5).trim()));
    } catch {
      // Ignore malformed events; never execute them as code.
    }
  }
  return remainder;
}

async function sendMessage(rawMessage) {
  const message = String(rawMessage || "").trim();
  if (!message || state.controller) return;
  const history = state.messages
    .filter((item) => item.role === "user" || item.role === "assistant")
    .slice(-12)
    .map(({ role, content }) => ({ role, content }));
  appendMessage("user", message);
  elements.input.value = "";
  applyScriptLanguage(elements.input, "");
  autoResize();
  const assistant = makeMessage("assistant", "");
  let answer = "";
  let reading = null;
  let guardrail = null;
  let streamError = null;
  state.controller = new AbortController();
  setBusy(true);
  elements.loadingLabel.textContent = "Routing through deterministic guardrails...";
  try {
    const response = await fetch("/api/v1/chat/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history, profile: state.profile }),
      signal: state.controller.signal,
    });
    if (!response.ok || !response.body) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(formatApiError(payload));
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    const handleEvent = (event) => {
      if (event.type === "guardrail") {
        guardrail = event.guardrail;
        assistant.guidanceNode.innerHTML = renderGuidance(guardrail);
        applyScriptLanguage(assistant.guidanceNode, (guardrail?.suggestions || []).join(" "));
        elements.loadingLabel.textContent = guardrail.route === "profile_capture"
          ? "Saving the birth details..."
          : guardrail.route === "profile_clarification"
            ? "Checking the birth details..."
            : guardrail.allow_llm
          ? "Calculating Thai, BaZi, and Western layers..."
          : "Preparing a guided path back into scope...";
      } else if (event.type === "profile") {
        if (event.status === "complete" && event.profile) {
          storeProfile(event.profile);
        }
      } else if (event.type === "reading") {
        reading = event.reading;
        assistant.traceNode.innerHTML = renderTrace(reading);
        applyScriptLanguage(assistant.traceNode, JSON.stringify(reading || {}));
        if ((reading?.traditions || []).length) {
          elements.loadingLabel.textContent = "Chart facts ready. Writing the interpretation...";
        } else {
          elements.loadingLabel.textContent = "Writing a response...";
        }
      } else if (event.type === "delta") {
        answer += event.content || "";
        assistant.contentNode.innerHTML = renderMarkdown(answer);
        applyScriptLanguage(assistant.contentNode, answer);
      } else if (event.type === "error") {
        streamError = event.message || "The language model is unavailable.";
      }
    };
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      buffer = parseSseChunk(buffer, handleEvent);
    }
    buffer += decoder.decode();
    parseSseChunk(`${buffer}\n\n`, handleEvent);
    if (streamError && !answer) {
      answer = `${reading?.summary || "Computed evidence remains available below."}\n\n${streamError}`;
      assistant.contentNode.innerHTML = renderMarkdown(answer);
      applyScriptLanguage(assistant.contentNode, answer);
      showNotice(streamError, true);
    }
  } catch (error) {
    if (error.name === "AbortError") {
      if (!answer) answer = "Stopped here.";
      assistant.contentNode.innerHTML = renderMarkdown(answer);
      applyScriptLanguage(assistant.contentNode, answer);
      showNotice("Response stopped.");
    } else {
      answer = answer || (error.message || "The connection was interrupted. Try again.");
      assistant.contentNode.innerHTML = renderMarkdown(answer);
      applyScriptLanguage(assistant.contentNode, answer);
      showNotice(answer, true);
    }
  } finally {
    state.controller = null;
    setBusy(false);
    if (!answer && !reading) {
      assistant.article.remove();
    } else {
      state.messages.push({ role: "assistant", content: answer || reading?.summary || "No response was received.", reading, guardrail });
      persistMessages();
    }
    elements.input.focus();
  }
}

function resetChat() {
  if (state.controller) state.controller.abort();
  state.messages = [];
  localStorage.removeItem(STORAGE.messages);
  elements.messages.replaceChildren();
  setConversationMode(false);
  elements.input.focus();
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(elements.input.value);
});
elements.input.addEventListener("input", () => {
  autoResize();
  applyScriptLanguage(elements.input, elements.input.value);
});
elements.input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    elements.form.requestSubmit();
  }
});
elements.stop.addEventListener("click", () => state.controller?.abort());
elements.newChat.addEventListener("click", resetChat);
elements.focusComposer.addEventListener("click", () => {
  elements.input.scrollIntoView({ behavior: "smooth", block: "center" });
  elements.input.focus({ preventScroll: true });
});
elements.profileButton.addEventListener("click", openProfileDialog);
elements.profileStatus.addEventListener("click", openProfileDialog);
$("add-profile-button").addEventListener("click", openProfileDialog);
elements.profileForm.addEventListener("submit", saveProfile);
elements.clearProfile.addEventListener("click", clearProfile);
elements.unknownTime.addEventListener("change", () => {
  elements.birthTime.disabled = elements.unknownTime.checked;
  if (elements.unknownTime.checked) elements.birthTime.value = "";
});
document.querySelectorAll("[data-open-sources]").forEach((button) => {
  button.addEventListener("click", async () => {
    elements.sourcesDialog.showModal();
    await loadSources();
  });
});
document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => closeDialog($(button.dataset.closeDialog)));
});
document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });
});
document.querySelectorAll("[data-prompt]").forEach((button) => {
  button.addEventListener("click", () => {
    const prompt = button.dataset.prompt;
    if (button.dataset.requiresProfile === "true" && !state.profile) {
      state.pendingPrompt = prompt;
      openProfileDialog();
      showNotice("Add your birth details first, then the chart can be calculated.");
      return;
    }
    sendMessage(prompt);
  });
});
elements.messages.addEventListener("click", (event) => {
  const button = event.target.closest("[data-guided-prompt]");
  if (button) sendMessage(button.dataset.guidedPrompt);
});

state.profile = normalizeProfile(state.profile);
if (state.profile) localStorage.setItem(STORAGE.profile, JSON.stringify(state.profile));
updateProfileUI();
if (Array.isArray(state.messages) && state.messages.length) {
  const stored = [...state.messages];
  state.messages = stored;
  stored.forEach((item) => makeMessage(item.role, item.content, item.reading, item.guardrail));
} else {
  state.messages = [];
  setConversationMode(false);
}
autoResize();
