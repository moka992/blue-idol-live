const stage = document.querySelector("#stage");
const canvas = document.querySelector("#rig");
const poster = document.querySelector("#poster");
const pause = document.querySelector("#pause");
const label = document.querySelector("#transport-label");
const notice = document.querySelector("#notice");
const stageError = document.querySelector("#stage-error");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const rig = new IdolRig(stage, canvas, poster);
const selectors = ["expression", "motion", "scene", "outfit", "view"];
const options = Object.fromEntries(selectors.map(name =>
  [name, Array.from(document.querySelectorAll(`button[data-${name}]`))]
));
const defaults = {
  expression: "smile",
  motion: "idle",
  scene: "live",
  outfit: "white",
  view: "full",
};
const state = { ...defaults, playing: !reducedMotion.matches };
const requested = new URLSearchParams(location.search);
const publicStage = "https://moka992.github.io/blue-idol-live/";
const pendingOutfits = new Map();
let noticeTimer;
let ready = false;
let outfitSelection = 0;

for (const name of selectors) {
  const desired = requested.get(name);
  if (options[name].some(button => button.dataset[name] === desired)) state[name] = desired;
}

function sync() {
  for (const name of selectors) {
    for (const button of options[name]) {
      button.setAttribute("aria-pressed", String(button.dataset[name] === state[name]));
    }
  }
  stage.dataset.scene = state.scene;
  stage.dataset.view = state.view;
  stage.dataset.outfit = state.outfit;
  stage.dataset.playing = String(state.playing);
  const playingLabel = state.playing ? "暂停动画" : "播放动画";
  pause.setAttribute("aria-pressed", String(!state.playing));
  pause.setAttribute("aria-label", playingLabel);
  pause.title = playingLabel;
  pause.querySelector("use").setAttribute("href", state.playing ? "#icon-pause" : "#icon-play");
  label.lastChild.textContent = state.playing ? "LIVE" : "PAUSE";
  const selection = name => options[name].find(button => button.dataset[name] === state[name]).textContent.trim();
  canvas.setAttribute("aria-label", `蓝担，${selection("expression")}，${selection("motion")}，${selection("outfit")}`);
  if (ready) rig.update(state);
}

function showNotice(message) {
  window.clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = window.setTimeout(() => { notice.hidden = true; }, 2600);
}

function loadOutfit(outfit) {
  if (!pendingOutfits.has(outfit)) {
    const load = rig.prepare(outfit).catch(error => {
      pendingOutfits.delete(outfit);
      throw error;
    });
    pendingOutfits.set(outfit, load);
  }
  return pendingOutfits.get(outfit);
}

async function start() {
  stageError.hidden = true;
  try {
    if (!rig.context) throw new Error("Canvas unavailable");
    await loadOutfit("white");
    if (state.outfit === "night") {
      try {
        await loadOutfit("night");
      } catch {
        state.outfit = "white";
        showNotice("暗夜蓝加载失败，当前展示蓝玫瑰。");
      }
    }
    ready = true;
    sync();
  } catch (error) {
    console.error(error);
    stageError.hidden = false;
  }
}

async function setOutfit(outfit, button) {
  const selection = ++outfitSelection;
  button.setAttribute("aria-busy", "true");
  try {
    await loadOutfit(outfit);
    if (selection !== outfitSelection) return;
    state.outfit = outfit;
    sync();
  } catch (error) {
    if (selection === outfitSelection) showNotice("演出服加载失败。可以再试一次。");
    console.error(error);
  } finally {
    button.removeAttribute("aria-busy");
  }
}

for (const name of selectors) {
  for (const button of options[name]) {
    button.addEventListener("click", () => {
      if (name === "outfit") {
        void setOutfit(button.dataset.outfit, button);
        return;
      }
      state[name] = button.dataset[name];
      sync();
    });
  }
}

pause.addEventListener("click", () => {
  state.playing = !state.playing;
  sync();
});

reducedMotion.addEventListener("change", ({ matches }) => {
  state.playing = !matches;
  sync();
});

document.querySelector("#reset").addEventListener("click", () => {
  outfitSelection++;
  Object.assign(state, defaults, { playing: !reducedMotion.matches });
  rig.pointAt(0, 0);
  sync();
  showNotice("舞台已重置");
});

function track(event) {
  if (event.target.closest("button")) return;
  const bounds = stage.getBoundingClientRect();
  rig.pointAt((event.clientX - bounds.left) / bounds.width * 2 - 1,
    (event.clientY - bounds.top) / bounds.height * 2 - 1);
}

stage.addEventListener("pointermove", event => {
  if (event.pointerType !== "touch") track(event);
});
stage.addEventListener("pointerdown", track);
stage.addEventListener("pointerleave", event => {
  if (event.pointerType !== "touch") rig.pointAt(0, 0);
});
document.addEventListener("visibilitychange", () => rig.invalidate());

async function copyLink(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { /* Try the selection fallback on browsers with clipboard restrictions. */ }
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.style.cssText = "position:fixed;left:-100vw;top:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    document.querySelector("#share").focus({ preventScroll: true });
  }
}

document.querySelector("#share").addEventListener("click", async () => {
  const url = new URL(publicStage);
  for (const name of selectors) {
    if (state[name] !== defaults[name]) url.searchParams.set(name, state[name]);
  }
  if (await copyLink(url.href)) {
    showNotice("舞台链接已复制");
  } else if (navigator.share) {
    try {
      await navigator.share({ title: "蓝担 Blue Idol · 互动舞台", url: url.href });
    } catch (error) {
      if (error.name !== "AbortError") window.prompt("复制舞台链接", url.href);
    }
  } else {
    window.prompt("复制舞台链接", url.href);
  }
});

document.querySelector("#retry").addEventListener("click", start);

sync();
void start();
