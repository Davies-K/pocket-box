// The Pocketbox mini kit. Injected into the page when the toolbar button is clicked; a second click removes it.
// Everything lives in a shadow root so the page's styles can't touch the kit and the kit's can't touch the page.
import { DrumEngine } from "../../src/lib/audio";
import { PADS, PAD_BY_KEY, type PadId } from "../../src/lib/pads";
import { LEVEL_DOTS, PATTERNS, STEPS, type Pattern } from "../../src/lib/patterns";
import { css } from "./widget-css";

type Win = Window & { __pocketbox?: { close: () => void } };
const win = window as Win;

if (win.__pocketbox) win.__pocketbox.close();
else mount();

function mount() {
  // ---------- DOM ----------
  const host = document.createElement("pocketbox-kit");
  host.style.cssText = "position:fixed;top:16px;left:16px;z-index:2147483647;display:block;";
  const root = host.attachShadow({ mode: "open" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css); // a constructed sheet, so a page's Content-Security-Policy can't block it
  root.adoptedStyleSheets = [sheet];

  const kit = el("section", "kit", root);
  kit.setAttribute("aria-label", "Pocketbox drum kit");

  const head = el("header", "head", kit);
  const logo = el("span", "logo", head);
  el("i", "", logo);
  logo.append("pocketbox");
  const ctrls = el("div", "ctrls", head);
  const keysBtn = button("hw on", "Keys", ctrls, "Play the pads with your keyboard");
  const closeBtn = button("hw x", "×", ctrls, "Close Pocketbox");

  const bar = el("div", "bar", kit);
  const playBtn = button("play", "", bar, "Play the groove");
  const select = el("select", "groove", bar) as HTMLSelectElement;
  select.setAttribute("aria-label", "Groove");
  for (const p of PATTERNS) {
    const o = el("option", "", select) as HTMLOptionElement;
    o.value = p.id;
    o.textContent = `${p.name} ${"●".repeat(LEVEL_DOTS[p.level])}`;
    o.title = `${p.genre} · ${p.level}`;
  }
  const bpmBox = el("div", "bpm", bar);
  const slower = button("step", "−", bpmBox, "Slower");
  const bpmText = el("span", "bpm__val", bpmBox);
  const faster = button("step", "+", bpmBox, "Faster");

  const stepsRow = el("div", "steps", kit);
  stepsRow.setAttribute("aria-hidden", "true");
  const stepDots = Array.from({ length: STEPS }, (_, i) => el("i", i % 4 === 0 ? "beat" : "", stepsRow));

  const padsGrid = el("div", "pads", kit);
  const padEls = {} as Record<PadId, HTMLElement>;
  for (const p of PADS) {
    const b = button("pad", "", padsGrid, `${p.label} (${p.key})`);
    b.style.setProperty("--bg", p.bg);
    b.style.setProperty("--fg", p.fg);
    el("span", "pad__key", b).textContent = p.key;
    el("span", "pad__label", b).textContent = p.label;
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      hit(p.id);
    });
    padEls[p.id] = b;
  }
  const foot = el("footer", "foot", kit);
  foot.textContent = "Keys Q to C play · Alt+Shift+P hides";

  document.documentElement.append(host);

  // ---------- sound ----------
  let engine: DrumEngine | null = null;
  const getEngine = () => {
    engine ??= new DrumEngine();
    void engine.resume();
    return engine;
  };

  let pattern: Pattern = PATTERNS.find((p) => p.id === "deep-house")!;
  let bpm = pattern.bpm;
  select.value = pattern.id;
  const showBpm = () => (bpmText.textContent = `${bpm}`);
  showBpm();

  let playing = false;
  let step = 0;
  let next = 0;
  let timer = 0;
  const queue: { pad: PadId | null; step: number; at: number }[] = [];

  // Hits are scheduled a little ahead on the audio clock (so they land exactly on the grid) and
  // drawn when they reach your ears.
  const schedule = () => {
    const e = engine!;
    const stepSec = 60 / bpm / 4;
    if (e.now - next > stepSec * 2) next = e.now + 0.05; // tab was asleep: pick up from now
    while (next < e.now + 0.12) {
      queue.push({ pad: null, step, at: next });
      for (const [pad, row] of Object.entries(pattern.steps) as [PadId, string][]) {
        if (row[step] !== "x") continue;
        e.play(pad, next, step % 4 === 0 ? 1 : 0.85);
        queue.push({ pad, step, at: next });
      }
      step = (step + 1) % STEPS;
      next += stepSec;
    }
  };

  const start = () => {
    const e = getEngine();
    playing = true;
    step = 0;
    next = e.now + 0.08;
    schedule();
    timer = window.setInterval(schedule, 25);
    playBtn.classList.add("on");
    playBtn.setAttribute("aria-label", "Stop");
  };
  const stop = () => {
    playing = false;
    window.clearInterval(timer);
    queue.length = 0;
    stepDots.forEach((d) => d.classList.remove("now"));
    playBtn.classList.remove("on");
    playBtn.setAttribute("aria-label", "Play the groove");
  };

  const lit: { el: HTMLElement; until: number }[] = [];
  const flash = (pad: PadId) => {
    const b = padEls[pad];
    b.dataset.active = "";
    lit.push({ el: b, until: performance.now() + 110 });
  };
  const hit = (pad: PadId) => {
    getEngine().play(pad);
    flash(pad);
  };

  let raf = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (engine && queue.length) {
      const seen = engine.now - engine.latency;
      while (queue.length && queue[0].at <= seen) {
        const q = queue.shift()!;
        if (seen - q.at > 0.2) continue;
        if (q.pad) flash(q.pad);
        else stepDots.forEach((d, i) => d.classList.toggle("now", i === q.step));
      }
    }
    const now = performance.now();
    for (let i = lit.length - 1; i >= 0; i--)
      if (now >= lit[i].until) {
        delete lit[i].el.dataset.active;
        lit.splice(i, 1);
      }
  };
  raf = requestAnimationFrame(frame);

  // ---------- controls ----------
  playBtn.addEventListener("click", () => (playing ? stop() : start()));
  select.addEventListener("change", () => {
    pattern = PATTERNS.find((p) => p.id === select.value)!;
    bpm = pattern.bpm;
    showBpm();
  });
  const nudge = (d: number) => {
    bpm = Math.min(180, Math.max(60, bpm + d));
    showBpm();
  };
  slower.addEventListener("click", () => nudge(-5));
  faster.addEventListener("click", () => nudge(5));

  let keysOn = true;
  keysBtn.addEventListener("click", () => {
    keysOn = !keysOn;
    keysBtn.classList.toggle("on", keysOn);
    keysBtn.title = keysOn ? "Keyboard plays the pads" : "Keyboard is free for the page";
  });

  const isTyping = (ev: Event) => {
    const t = ev.composedPath()[0] as HTMLElement | undefined;
    if (!t || !(t instanceof HTMLElement)) return false;
    return t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
  };
  const onKey = (ev: KeyboardEvent) => {
    if (!keysOn || ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey || isTyping(ev)) return;
    const pad = PAD_BY_KEY[ev.key.toLowerCase()];
    if (!pad) return;
    ev.preventDefault();
    ev.stopImmediatePropagation(); // the page doesn't also react to the key
    hit(pad.id);
  };
  window.addEventListener("keydown", onKey, true);

  // drag by the header
  head.addEventListener("pointerdown", (ev) => {
    if ((ev.target as HTMLElement).closest("button")) return;
    const r = host.getBoundingClientRect();
    const dx = ev.clientX - r.left;
    const dy = ev.clientY - r.top;
    head.setPointerCapture(ev.pointerId);
    const move = (e: PointerEvent) => {
      const x = Math.min(Math.max(0, e.clientX - dx), window.innerWidth - r.width);
      const y = Math.min(Math.max(0, e.clientY - dy), window.innerHeight - 40);
      host.style.left = `${x}px`;
      host.style.top = `${y}px`;
    };
    const up = () => {
      head.removeEventListener("pointermove", move);
      head.removeEventListener("pointerup", up);
    };
    head.addEventListener("pointermove", move);
    head.addEventListener("pointerup", up);
  });

  const close = () => {
    stop();
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKey, true);
    void engine?.ctx.close();
    host.remove();
    delete win.__pocketbox;
  };
  closeBtn.addEventListener("click", close);
  win.__pocketbox = { close };
}

function el(tag: string, cls: string, parent: ParentNode) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  parent.append(n);
  return n;
}
function button(cls: string, text: string, parent: ParentNode, label: string) {
  const b = el("button", cls, parent) as HTMLButtonElement;
  b.type = "button";
  b.textContent = text;
  b.setAttribute("aria-label", label);
  b.title = label;
  return b;
}
