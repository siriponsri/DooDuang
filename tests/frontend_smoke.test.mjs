import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const html = readFileSync(new URL("../templates/index.html", import.meta.url), "utf8");
const chat = readFileSync(new URL("../static/js/chat.js", import.meta.url), "utf8");
const celestial = readFileSync(new URL("../static/js/celestial.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../static/css/style.css", import.meta.url), "utf8");
const tokens = readFileSync(new URL("../static/css/tokens.css", import.meta.url), "utf8");

test("critical controls exist exactly once", () => {
  const ids = [
    "celestial-canvas",
    "celestial-control",
    "profile-button",
    "profile-status",
    "add-profile-button",
    "focus-composer-button",
    "new-chat-button",
    "sources-button",
    "chat-form",
    "message-input",
    "send-button",
    "stop-button",
    "profile-form",
    "clear-profile-button",
    "landing-details",
  ];
  for (const id of ids) {
    assert.equal((html.match(new RegExp(`id=["']${id}["']`, "g")) || []).length, 1, id);
  }
});

test("chat, profile, source, and guided-prompt controls are wired", () => {
  const handlers = [
    "elements.form.addEventListener",
    "elements.stop.addEventListener",
    "elements.newChat.addEventListener",
    "elements.profileButton.addEventListener",
    "elements.profileStatus.addEventListener",
    "elements.profileForm.addEventListener",
    "elements.clearProfile.addEventListener",
    "elements.focusComposer.addEventListener",
    "[data-open-sources]",
    "data-guided-prompt",
  ];
  for (const token of handlers) assert.ok(chat.includes(token), token);
});

test("streaming, profile compute, evidence, and guardrail flows exist", () => {
  assert.ok(chat.includes("/api/v1/chat/stream"));
  assert.ok(chat.includes("/api/v1/profile/compute"));
  assert.ok(chat.includes("renderTrace"));
  assert.ok(chat.includes("renderGuidance"));
  assert.ok(chat.includes('event.type === "guardrail"'));
  assert.ok(chat.includes('event.type === "profile"'));
  assert.ok(chat.includes("storeProfile"));
  assert.equal(html.includes('class="reading-trace"'), false, "evidence is rendered only from server metadata");
});

test("script-aware typography and layout contracts exist", () => {
  assert.match(html, /Noto\+Sans\+Thai/);
  assert.match(html, /Noto\+Serif\+Thai/);
  assert.ok(tokens.includes("--sans-thai:"));
  assert.ok(tokens.includes("--display-thai:"));
  assert.ok(tokens.includes("--line-thai:"));
  assert.ok(css.includes(".thai-content"));
  assert.ok(css.includes(".chat-form textarea.thai-content"));
  assert.ok(css.includes("var(--line-thai)"));
  assert.ok(chat.includes("containsThai"));
  assert.ok(chat.includes("applyScriptLanguage"));
  assert.ok(chat.includes('setAttribute("lang"'));
  assert.ok(html.includes("sources-nav-button"));
  assert.match(html, /id="sources-button"[^>]*aria-label="Sources"/);
  assert.ok(html.includes('aria-describedby="composer-disclaimer"'));
  assert.ok(html.includes("composer-input-row"));
  assert.ok(html.includes("composer-footer"));
});

test("Three.js is local, interactive, finite, and motion-aware", () => {
  assert.match(celestial, /^import \* as THREE from "\/static\/vendor\/three\.module\.min\.js";/);
  assert.ok(celestial.includes('control.addEventListener("pointerdown"'));
  assert.ok(celestial.includes('control.addEventListener("keydown"'));
  assert.ok(celestial.includes("setPointerCapture"));
  assert.ok(celestial.includes("introEndsAt"));
  assert.ok(celestial.includes("prefers-reduced-motion: reduce"));
  assert.equal(/cdn|unpkg|jsdelivr/i.test(celestial), false);
  assert.equal(celestial.includes('visual.addEventListener("pointermove"'), false, "no decorative cursor parallax");
});

test("English-only product UI uses direct product-specific copy", () => {
  assert.equal(/[\u0E00-\u0E7F]/.test(html + chat), false);
  for (const phrase of [
    "Thai calendar facts, Four Pillars, and Western sky positions",
    "pythaidate · lunar_python · Skyfield + DE421",
    "Safe questions move through the model and return a natural redirect when needed.",
    "Reading evidence",
  ]) assert.ok((html + chat).includes(phrase), phrase);
});

test("Hallmark anti-slop visual gates hold", () => {
  assert.match(css, /^\/\* Hallmark · genre: atmospheric · tone: cinematic observatory/);
  assert.match(css, /theme: studied-DNA \(source: user reference image\)/);
  assert.match(css, /pre-emit critique: P5 H4 E4 S5 R4 V5/);
  assert.ok(css.includes('@import url("/static/css/tokens.css")'));
  assert.ok(css.includes("overflow-x: clip"));
  assert.equal(/#[0-9a-f]{3,8}|rgba?\(|oklch\(/i.test(css), false, "page CSS consumes locked tokens");
  assert.ok(tokens.includes("oklch("));
  assert.ok(tokens.includes("--color-accent-ink:"));
  assert.ok(tokens.includes("--space-3xs:") && tokens.includes("--space-5xl:"));
  for (const match of css.matchAll(/\b(?:padding|margin|gap)(?:-[\w-]+)?\s*:\s*([^;]+);/g)) {
    const layoutConstantsRemoved = match[1].replaceAll("1280px", "").replaceAll("0px", "");
    assert.equal(/-?\d+(?:\.\d+)?(?:px|rem|em)/.test(layoutConstantsRemoved), false, match[0]);
  }
  assert.equal(/transition(?:-property)?\s*:[^;]*\ball\b/.test(css), false);
  assert.equal(css.includes("backdrop-filter"), false);
  assert.equal(css.includes("background-clip: text"), false);
  assert.equal(css.includes("grid-template-columns: repeat(3, 1fr)"), false);
  assert.equal(/<h[1-3][^>]*>[\s\S]*?<em>/i.test(html), false);
  assert.equal(css.includes("font-style: italic"), false);
  assert.equal(html.includes("section-number"), false);
  assert.equal(html.includes("dialog-kicker"), false);
  assert.ok(css.includes("outline: 2px solid transparent"));
  assert.ok(css.includes("button:disabled"));
});

test("responsive and accessibility contracts cover Hallmark widths", () => {
  for (const width of [320, 375, 414, 768]) assert.ok(css.includes(`@media (max-width: ${width}px)`), width);
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"));
  assert.ok(html.includes("viewport-fit=cover"));
  assert.match(html, /id="messages-list"[^>]*role="log"/);
  assert.ok(chat.includes('elements.messages.setAttribute("aria-busy"'));
  assert.ok(html.includes("Skip to the question box"));
  assert.ok(css.includes(":focus-visible"));
});

test("question starters and source controls remain actionable", () => {
  assert.equal((html.match(/data-prompt=/g) || []).length, 4);
  assert.ok((html.match(/data-open-sources/g) || []).length >= 3);
  assert.ok(chat.includes('document.querySelectorAll("[data-prompt]")'));
  assert.ok(chat.includes('document.querySelectorAll("[data-open-sources]")'));
});

test("client assets contain no API key or fake astrology claims", () => {
  const client = html + chat + celestial;
  assert.equal(/LLM_API_KEY|sk-or-|OPENROUTER_API_KEY/.test(client), false);
  assert.equal(/destiny score|confidence score|\b[0-9]{1,2}% destined/i.test(client), false);
  assert.equal(/crystal ball|neon zodiac wheel|sparkle|✨/i.test(client), false);
});
