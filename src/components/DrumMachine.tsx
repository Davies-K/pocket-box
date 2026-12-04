"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { DrumEngine } from "@/lib/audio";
import { PADS, PAD_BY_ID, PAD_BY_KEY, type PadId } from "@/lib/pads";
import { LEVEL_DOTS, PATTERNS, STEPS, type Level, type Pattern } from "@/lib/patterns";
import PixelScreen, { type PixelScreenHandle } from "./PixelScreen";
import { useStandalone } from "@/lib/standalone";

type Result = "perfect" | "good" | "ok" | "miss";
type PlayMode = "listen" | "practice" | "metro";

interface Expected {
  pad: PadId;
  t: number;
  step: number;
  loop: number;
  result: Result | null;
}
interface VisualEv {
  t: number;
  kind: "step" | "hit" | "count";
  step?: number;
  loop?: number;
  pad?: PadId;
  n?: number;
}
interface Take {
  id: number;
  name: string;
  url: string;
  ext: string;
  seconds: number;
}

const WINDOW = 0.15; // seconds either side that still counts as a hit
const POINTS: Record<Result, number> = { perfect: 1, good: 0.75, ok: 0.4, miss: 0 };
const ROW_ORDER: PadId[] = ["crash", "openhat", "hat", "shaker", "rim", "clap", "snare", "bass808", "kick"]; // grid rows, top to bottom

const emptyStats = { perfect: 0, good: 0, ok: 0, miss: 0, extra: 0, streak: 0, best: 0, loops: 0, points: 0 };

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function DrumMachine({ initialPattern }: { initialPattern?: string }) {
  const engineRef = useRef<DrumEngine | null>(null);
  const standalone = useStandalone();
  const screenRef = useRef<PixelScreenHandle>(null);

  // ---------- settings ----------
  const [patternId, setPatternId] = useState(() =>
    PATTERNS.some((p) => p.id === initialPattern) ? initialPattern! : "deep-house",
  );
  const pattern = PATTERNS.find((p) => p.id === patternId)!;
  const [steps, setSteps] = useState<Partial<Record<PadId, string>>>(pattern.steps);
  const [bpm, setBpm] = useState(pattern.bpm);
  const [userParts, setUserParts] = useState<Set<PadId>>(() => new Set(Object.keys(pattern.steps) as PadId[]));
  const [metronome, setMetronome] = useState(true);
  const [countIn, setCountIn] = useState(true);
  const [autoSpeed, setAutoSpeed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [focus, setFocus] = useState(false);
  const [editing, setEditing] = useState(false);
  const [levelFilter, setLevelFilter] = useState<Level | "All">("All");

  // ---------- live state ----------
  const [playing, setPlaying] = useState<PlayMode | null>(null);
  const [currentStep, setCurrentStep] = useState(-1);
  const [currentLoop, setCurrentLoop] = useState(0);
  const [countLabel, setCountLabel] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState(0);
  const [upcoming, setUpcoming] = useState<Set<PadId>>(new Set());
  const [cellResults, setCellResults] = useState<Record<string, Result>>({});
  const [stats, setStats] = useState(emptyStats);
  const [loopHistory, setLoopHistory] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ text: string; kind: string; id: number } | null>(null);

  // ---------- recording ----------
  const [recording, setRecording] = useState(false);
  const [recElapsed, setRecElapsed] = useState(0);
  const [takes, setTakes] = useState<Take[]>([]);
  const recRef = useRef<{ rec: MediaRecorder; start: number; timer: number } | null>(null);

  const settings = useRef({ bpm, steps, userParts, metronome });
  useEffect(() => {
    settings.current = { bpm, steps, userParts, metronome };
  }, [bpm, steps, userParts, metronome]);
  const autoSpeedRef = useRef(autoSpeed);
  useEffect(() => {
    autoSpeedRef.current = autoSpeed;
  }, [autoSpeed]);

  const seq = useRef({
    running: false,
    mode: "listen" as PlayMode,
    nextTime: 0,
    index: 0,
    timer: 0,
    raf: 0,
    expected: [] as Expected[],
    queue: [] as VisualEv[],
    loopStart: new Map<number, number>(),
    loopAgg: new Map<number, { points: number; count: number; extra: number }>(),
    finalized: new Set<number>(),
    upcomingKey: "",
    loop: 0,
  });
  const tickRef = useRef<() => void>(() => {});
  const flashTimers = useRef<Partial<Record<PadId, number>>>({});

  const padEls = useRef<Partial<Record<PadId, HTMLButtonElement | null>>>({});
  const latencyShown = useRef(0);

  const checkLatency = useCallback(() => {
    const e = engineRef.current;
    if (!e || e.ctx.state !== "running") return;
    const ms = Math.round(e.latency * 1000);
    if (Math.abs(ms - latencyShown.current) > 10) {
      latencyShown.current = ms;
      setLatencyMs(ms);
    }
  }, []);

  const getEngine = useCallback(() => {
    if (!engineRef.current) engineRef.current = new DrumEngine();
    const e = engineRef.current;
    if (e.ctx.state !== "running") e.resume().then(() => setTimeout(checkLatency, 300));
    else checkLatency();
    return e;
  }, [checkLatency]);

  // Open the audio device as soon as the page loads, so the first hit isn't slowed by start-up.
  useEffect(() => {
    if (!engineRef.current) engineRef.current = new DrumEngine();
    const wake = () => getEngine();
    window.addEventListener("pointerdown", wake, { capture: true, once: true });
    return () => window.removeEventListener("pointerdown", wake, { capture: true });
  }, [getEngine]);

  useEffect(() => {
    engineRef.current?.setMuted(muted);
  }, [muted]);

  // Light the pad straight on the DOM node: no React re-render on every hit.
  const flash = useCallback((id: PadId) => {
    const el = padEls.current[id];
    if (!el) return;
    el.dataset.active = "true";
    window.clearTimeout(flashTimers.current[id]);
    flashTimers.current[id] = window.setTimeout(() => {
      delete el.dataset.active;
    }, 120);
  }, []);

  const say = useCallback((text: string, kind: string) => setFeedback({ text, kind, id: performance.now() }), []);

  // ---------- judging ----------
  const register = useCallback(
    (exp: Expected, result: Result, dt = 0) => {
      exp.result = result;
      const s = seq.current;
      const agg = s.loopAgg.get(exp.loop) ?? { points: 0, count: 0, extra: 0 };
      agg.points += POINTS[result];
      agg.count += 1;
      s.loopAgg.set(exp.loop, agg);
      setCellResults((prev) => ({ ...prev, [`${exp.loop}:${exp.pad}:${exp.step}`]: result }));
      setStats((p) => {
        const streak = result === "miss" ? 0 : p.streak + 1;
        return { ...p, [result]: p[result] + 1, points: p.points + POINTS[result], streak, best: Math.max(p.best, streak) };
      });
      if (result === "miss") {
        say(`Missed ${PAD_BY_ID[exp.pad].label}`, "miss");
        screenRef.current?.flashResult("miss");
      } else {
        const ms = Math.round(dt * 1000);
        const timing = result === "perfect" ? "Perfect" : ms < 0 ? `Early ${-ms}ms` : `Late ${ms}ms`;
        say(timing, result);
        screenRef.current?.flashResult("good");
      }
    },
    [say],
  );

  const finalizeLoop = useCallback(
    (loop: number) => {
      const s = seq.current;
      s.finalized.add(loop);
      const agg = s.loopAgg.get(loop);
      if (!agg || agg.count === 0) return;
      const acc = Math.round((agg.points / (agg.count + agg.extra)) * 100);
      setLoopHistory((h) => [...h.slice(-15), acc]);
      setStats((p) => ({ ...p, loops: p.loops + 1 }));
      if (autoSpeedRef.current && acc >= 90) {
        setBpm((b) => Math.min(200, b + 5));
        say(`${acc}% loop. +5 BPM`, "perfect");
      }
    },
    [say, setBpm],
  );

  // ---------- scheduler (Web Audio clock, look-ahead) ----------
  const scheduleStep = useCallback((i: number, t: number) => {
    const e = engineRef.current!;
    const s = seq.current;
    const cfg = settings.current;
    if (i < 0) {
      const k = i + STEPS;
      if (k % 4 === 0) {
        e.click(t, k === 0);
        s.queue.push({ t, kind: "count", n: k / 4 + 1 });
      }
      return;
    }
    const step = i % STEPS;
    const loop = Math.floor(i / STEPS);
    if (step === 0) s.loopStart.set(loop, t);
    if ((cfg.metronome || s.mode === "metro") && step % 4 === 0) e.click(t, step === 0);
    s.queue.push({ t, kind: "step", step, loop });
    if (s.mode === "metro") return;
    for (const pad of PADS) {
      if (cfg.steps[pad.id]?.[step] !== "x") continue;
      if (s.mode === "practice" && cfg.userParts.has(pad.id)) {
        s.expected.push({ pad: pad.id, t, step, loop, result: null });
      } else {
        e.play(pad.id, t, 0.9);
        s.queue.push({ t, kind: "hit", pad: pad.id });
      }
    }
  }, []);

  const tick = useCallback(() => {
    const s = seq.current;
    const e = engineRef.current;
    if (!s.running || !e) return;
    // What you're hearing right now: the audio clock minus the output delay.
    const now = e.now - e.latency;

    while (s.queue.length && s.queue[0].t <= now) {
      const ev = s.queue.shift()!;
      if (ev.kind === "step") {
        setCurrentStep(ev.step!);
        if (ev.step === 0) {
          s.loop = ev.loop!;
          setCurrentLoop(ev.loop!);
          setCountLabel(null);
          screenRef.current?.setCount(null);
          setCellResults((prev) => {
            const keep: Record<string, Result> = {};
            for (const k in prev) if (Number(k.split(":")[0]) >= ev.loop!) keep[k] = prev[k];
            return keep;
          });
        }
      } else if (ev.kind === "hit") {
        flash(ev.pad!);
        screenRef.current?.trigger(ev.pad!);
      } else if (ev.kind === "count") {
        setCountLabel(ev.n!);
        screenRef.current?.setCount(ev.n!);
      }
    }

    if (s.mode === "practice") {
      const stepDur = 60 / settings.current.bpm / 4;
      const next = new Set<PadId>();
      for (const x of s.expected) {
        if (x.result) continue;
        if (now > x.t + WINDOW) register(x, "miss");
        else if (x.t - now < stepDur * 1.6) next.add(x.pad);
      }
      s.expected = s.expected.filter((x) => !x.result || x.t > now - 1);
      const key = [...next].sort().join(",");
      if (key !== s.upcomingKey) {
        s.upcomingKey = key;
        setUpcoming(next);
      }
      for (const [loop] of s.loopStart) {
        const nextStart = s.loopStart.get(loop + 1);
        if (!s.finalized.has(loop) && nextStart !== undefined && now > nextStart + WINDOW + 0.02) finalizeLoop(loop);
      }
    }
    s.raf = requestAnimationFrame(() => tickRef.current());
  }, [flash, register, finalizeLoop]);
  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const stop = useCallback(() => {
    const s = seq.current;
    s.running = false;
    window.clearInterval(s.timer);
    cancelAnimationFrame(s.raf);
    s.queue = [];
    s.expected = [];
    s.upcomingKey = "";
    setPlaying(null);
    setCurrentStep(-1);
    setUpcoming(new Set());
    setCountLabel(null);
    screenRef.current?.setCount(null);
  }, []);

  const start = useCallback(
    (mode: PlayMode) => {
      stop();
      const e = getEngine();
      const s = seq.current;
      s.mode = mode;
      s.running = true;
      s.loopStart.clear();
      s.loopAgg.clear();
      s.finalized.clear();
      s.loop = 0;
      s.index = mode === "practice" && countIn ? -STEPS : 0;
      s.nextTime = e.now + 0.1;
      if (mode === "practice") {
        setStats(emptyStats);
        setLoopHistory([]);
        setCellResults({});
        setFeedback(null);
      }
      const schedule = () => {
        while (s.nextTime < e.now + 0.12) {
          scheduleStep(s.index, s.nextTime);
          s.nextTime += 60 / settings.current.bpm / 4;
          s.index++;
        }
      };
      schedule();
      s.timer = window.setInterval(schedule, 25);
      s.raf = requestAnimationFrame(tick);
      setPlaying(mode);
    },
    [stop, getEngine, countIn, scheduleStep, tick],
  );

  useEffect(() => () => stop(), [stop]);

  // ---------- hitting pads ----------
  const hit = useCallback(
    (id: PadId) => {
      const e = getEngine();
      e.play(id);
      flash(id);
      screenRef.current?.trigger(id);
      const s = seq.current;
      if (!s.running || s.mode !== "practice") return;
      const now = e.now - e.latency; // match the hit against what you heard
      const first = s.loopStart.get(0);
      if (first === undefined || now < first - WINDOW) return; // still counting in
      let best: Expected | null = null;
      for (const x of s.expected) {
        if (x.result || x.pad !== id) continue;
        if (Math.abs(now - x.t) <= WINDOW && (!best || Math.abs(now - x.t) < Math.abs(now - best.t))) best = x;
      }
      if (best) {
        const dt = now - best.t;
        const a = Math.abs(dt);
        register(best, a <= 0.04 ? "perfect" : a <= 0.085 ? "good" : "ok", dt);
      } else {
        const agg = s.loopAgg.get(s.loop) ?? { points: 0, count: 0, extra: 0 };
        agg.extra += 1;
        s.loopAgg.set(s.loop, agg);
        setStats((p) => ({ ...p, extra: p.extra + 1, streak: 0 }));
        say(settings.current.userParts.has(id) ? `Extra ${PAD_BY_ID[id].label}` : `${PAD_BY_ID[id].label} is on auto`, "miss");
        screenRef.current?.flashResult("miss");
      }
    },
    [getEngine, flash, register, say],
  );

  // ---------- recording a take ----------
  const toggleRecord = useCallback(() => {
    if (recRef.current) {
      recRef.current.rec.stop();
      return;
    }
    const e = getEngine();
    if (typeof MediaRecorder === "undefined") {
      say("Recording isn't supported in this browser", "miss");
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(e.recordDest.stream);
    const startedAt = performance.now();
    rec.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
    rec.onstop = () => {
      const r = recRef.current;
      if (r) window.clearInterval(r.timer);
      recRef.current = null;
      setRecording(false);
      const type = rec.mimeType || "audio/webm";
      const blob = new Blob(chunks, { type });
      const ext = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm";
      const seconds = (performance.now() - startedAt) / 1000;
      setTakes((t) => [{ id: Date.now(), name: `Take ${t.length + 1}`, url: URL.createObjectURL(blob), ext, seconds }, ...t]);
    };
    rec.start();
    setRecElapsed(0);
    const timer = window.setInterval(() => setRecElapsed((performance.now() - startedAt) / 1000), 250);
    recRef.current = { rec, start: startedAt, timer };
    setRecording(true);
  }, [getEngine, say, setTakes]);

  // ---------- keyboard ----------
  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const target = ev.target as HTMLElement;
      if (target.tagName === "INPUT" && (target as HTMLInputElement).type === "text") return;
      if (ev.code === "Space") {
        ev.preventDefault();
        if (ev.repeat) return;
        if (seq.current.running) stop();
        else start("practice");
        return;
      }
      const pad = PAD_BY_KEY[ev.key.toLowerCase()];
      if (!pad || ev.repeat) return;
      ev.preventDefault();
      hit(pad.id);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [hit, start, stop]);

  // ---------- pattern selection & editing ----------
  const choosePattern = (p: Pattern) => {
    stop();
    setPatternId(p.id);
    setSteps(p.steps);
    setBpm(p.bpm);
    setUserParts(new Set(Object.keys(p.steps) as PadId[]));
    setStats(emptyStats);
    setLoopHistory([]);
    setFeedback(null);
  };

  const toggleCell = (pad: PadId, step: number) => {
    setSteps((prev) => {
      const row = (prev[pad] ?? ".".repeat(STEPS)).split("");
      row[step] = row[step] === "x" ? "." : "x";
      const next = { ...prev, [pad]: row.join("") };
      if (!next[pad]!.includes("x")) delete next[pad];
      return next;
    });
    if (!steps[pad]) setUserParts((u) => new Set(u).add(pad));
  };

  const togglePart = (pad: PadId) =>
    setUserParts((u) => {
      const n = new Set(u);
      if (n.has(pad)) n.delete(pad);
      else n.add(pad);
      return n;
    });

  const edited = JSON.stringify(steps) !== JSON.stringify(pattern.steps);
  const rows = editing ? ROW_ORDER : ROW_ORDER.filter((id) => steps[id]);
  const judged = stats.perfect + stats.good + stats.ok + stats.miss;
  const accuracy = judged + stats.extra ? Math.round((stats.points / (judged + stats.extra)) * 100) : null;
  const visiblePatterns = useMemo(
    () => PATTERNS.filter((p) => levelFilter === "All" || p.level === levelFilter),
    [levelFilter],
  );

  return (
    <main className={`stage${focus ? " stage--focus" : ""}`}>
      {/* ================= DEVICE ================= */}
      <section className="device" aria-label="Pocketbox drum kit">
        <header className="device__head">
          {standalone ? (
            // in the installed app there is no website to go back to
            <span className="logo" aria-label="Pocketbox">
              <i />
              pocketbox
            </span>
          ) : (
            <Link href="/" className="logo" aria-label="Pocketbox home">
              <i />
              pocketbox
            </Link>
          )}
          <div className="device__ctrls">
            <button
              className={`hw${recording ? " hw--rec" : ""}`}
              onClick={toggleRecord}
              aria-label={recording ? "Stop recording" : "Record a take"}
              title={recording ? "Stop recording" : "Record a take"}
            >
              <span className="led led--red" />
              {recording ? fmtTime(recElapsed) : "Rec"}
            </button>
            <button
              className={`hw${playing === "metro" ? " hw--on" : ""}`}
              onClick={() => (playing === "metro" ? stop() : !playing && start("metro"))}
              title="Metronome on / off"
            >
              <span className="led" />
              {bpm}
            </button>
            <button className={`hw hw--icon${muted ? " hw--on" : ""}`} onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} title={muted ? "Unmute" : "Mute"}>
              <svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor">
                <path d="M2 6h2.5L8 3v10L4.5 10H2z" />
                {muted ? (
                  <path d="M10.5 5.5l4 5m0-5l-4 5" stroke="currentColor" strokeWidth="1.4" fill="none" />
                ) : (
                  <path d="M10.5 5.2a3.5 3.5 0 010 5.6M12.4 3.4a6 6 0 010 9.2" stroke="currentColor" strokeWidth="1.3" fill="none" />
                )}
              </svg>
            </button>
            <button
              className={`hw hw--icon${focus ? " hw--on" : ""}`}
              onClick={() => setFocus((f) => !f)}
              aria-label={focus ? "Show the lessons" : "Kit only"}
              title={focus ? "Show the lessons" : "Kit only"}
            >
              <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4">
                {focus ? <path d="M2 3h12v10H2zM9 3v10" /> : <path d="M3 3h10v10H3z" />}
              </svg>
            </button>
          </div>
        </header>

        <PixelScreen ref={screenRef} bpm={bpm} recording={recording} />

        <div className="pads">
          {PADS.map((p) => (
            <button
              key={p.id}
              className="pad"
              style={{ "--bg": p.bg, "--fg": p.fg } as CSSProperties}
              ref={(el) => {
                padEls.current[p.id] = el;
              }}
              data-next={upcoming.has(p.id) || undefined}
              onPointerDown={(e) => {
                e.preventDefault();
                hit(p.id);
              }}
              aria-label={`${p.label} (${p.key})`}
            >
              <span className="pad__key">{p.key}</span>
              <span className="pad__label">{p.label}</span>
            </button>
          ))}
        </div>
        <div className="families" aria-hidden>
          <span>cymbals · Q W E</span>
          <span>percussion · A S D</span>
          <span>drums · Z X C</span>
        </div>
      </section>

      {/* ================= LEARN PANEL ================= */}
      {!focus && (
        <section className="panel" aria-label="Learn patterns">
          <header className="panel__head">
            <div>
              <p className="eyebrow">Your number one beatbox online</p>
              <h1>Find the pocket</h1>
              <p className="muted">
                Play with <kbd>Q</kbd>
                <kbd>W</kbd>
                <kbd>E</kbd> · <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd> · <kbd>Z</kbd>
                <kbd>X</kbd>
                <kbd>C</kbd> &nbsp;·&nbsp; <kbd className="wide">Space</kbd> starts / stops practice
              </p>
            </div>
            <div className="seg">
              {(["All", "Beginner", "Intermediate", "Advanced"] as const).map((l) => (
                <button key={l} className={levelFilter === l ? "on" : ""} onClick={() => setLevelFilter(l)}>
                  {l}
                </button>
              ))}
            </div>
          </header>

          {latencyMs > 80 && (
            <div className="notice" role="status">
              <b>Your audio output adds about {latencyMs} ms of delay.</b> That&apos;s usually Bluetooth headphones or
              speakers. For tight timing, switch to your computer&apos;s speakers or wired headphones. Practice scoring
              already allows for the delay.
            </div>
          )}

          <div className="library">
            {visiblePatterns.map((p) => (
              <button key={p.id} className={`card${p.id === patternId ? " card--on" : ""}`} onClick={() => choosePattern(p)}>
                <Thumb pattern={p} />
                <span className="card__name">{p.name}</span>
                <span className="card__meta">
                  {p.genre} · {p.bpm}
                  <span className="dots" title={p.level}>
                    {[1, 2, 3].map((d) => (
                      <i key={d} className={d <= LEVEL_DOTS[p.level] ? "on" : ""} />
                    ))}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <div className="lesson">
            <div className="lesson__top">
              <div>
                <h2>
                  {pattern.name}
                  {edited && <span className="tag">edited</span>}
                </h2>
                <p className="muted tip">{pattern.tip}</p>
              </div>
              <div className="transport">
                <button className={`btn${playing === "listen" ? " btn--on" : ""}`} onClick={() => (playing === "listen" ? stop() : start("listen"))}>
                  {playing === "listen" ? "■ Stop" : "▶ Listen"}
                </button>
                <button
                  className={`btn btn--primary${playing === "practice" ? " btn--on" : ""}`}
                  onClick={() => (playing === "practice" ? stop() : start("practice"))}
                >
                  {playing === "practice" ? "■ Stop" : "● Practice"}
                </button>
              </div>
            </div>

            <div className="grid" role="grid" aria-label="Pattern steps">
              <div className="grid__row grid__row--head">
                <span className="grid__label" />
                {Array.from({ length: STEPS }, (_, s) => (
                  <span key={s} className={`grid__num${s % 4 === 0 ? " beat" : ""}${s === currentStep ? " now" : ""}`}>
                    {s % 4 === 0 ? s / 4 + 1 : s % 4 === 2 ? "&" : "·"}
                  </span>
                ))}
              </div>
              {rows.map((id) => {
                const p = PAD_BY_ID[id];
                const row = steps[id] ?? ".".repeat(STEPS);
                const mine = userParts.has(id);
                return (
                  <div key={id} className="grid__row" style={{ "--bg": p.bg, "--fg": p.fg } as CSSProperties}>
                    <span className="grid__label">
                      <span className="keycap">{p.key}</span>
                      <span className="grid__name">{p.label}</span>
                      {steps[id] && (
                        <button
                          className={`who${mine ? " who--me" : ""}`}
                          onClick={() => togglePart(id)}
                          title={mine ? "You play this part in practice" : "The machine plays this part"}
                        >
                          {mine ? "You" : "Auto"}
                        </button>
                      )}
                    </span>
                    {row.split("").map((c, s) => {
                      const res = cellResults[`${currentLoop}:${id}:${s}`];
                      return (
                        <button
                          key={s}
                          className={`cell${c === "x" ? " cell--on" : ""}${s === currentStep ? " cell--now" : ""}${s % 4 === 0 ? " cell--beat" : ""}${res ? ` res-${res}` : ""}${!mine && c === "x" ? " cell--auto" : ""}`}
                          disabled={!editing}
                          onClick={() => toggleCell(id, s)}
                          aria-label={`${p.label} step ${s + 1}${c === "x" ? " on" : ""}`}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <div className="controls">
              <label className="tempo">
                <span>Tempo</span>
                <input type="range" min={50} max={200} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
                <b>{bpm}</b>
                <button className="mini" onClick={() => setBpm(pattern.bpm)} title="Back to the pattern's tempo">
                  reset
                </button>
              </label>
              <Toggle on={metronome} set={setMetronome} label="Metronome" />
              <Toggle on={countIn} set={setCountIn} label="Count-in" />
              <Toggle on={autoSpeed} set={setAutoSpeed} label="Speed up at 90%" />
              <Toggle on={editing} set={setEditing} label="Edit steps" />
              {edited && (
                <button className="mini" onClick={() => setSteps(pattern.steps)}>
                  restore pattern
                </button>
              )}
            </div>
          </div>

          <div className="stats">
            <div className="stat stat--big">
              <span className="stat__k">Accuracy</span>
              <span className="stat__v">{accuracy == null ? "—" : `${accuracy}%`}</span>
            </div>
            <div className="stat">
              <span className="stat__k">Streak</span>
              <span className="stat__v">
                {stats.streak}
                <small> best {stats.best}</small>
              </span>
            </div>
            <div className="stat">
              <span className="stat__k">Loops</span>
              <span className="stat__v">{stats.loops}</span>
            </div>
            <div className="stat stat--breakdown">
              <span className="pill res-perfect">{stats.perfect} perfect</span>
              <span className="pill res-good">{stats.good} good</span>
              <span className="pill res-ok">{stats.ok} loose</span>
              <span className="pill res-miss">
                {stats.miss} miss · {stats.extra} extra
              </span>
            </div>
            <div className="history" title="Accuracy per loop">
              {loopHistory.length === 0 ? (
                <span className="muted">Loop scores appear here</span>
              ) : (
                loopHistory.map((a, i) => (
                  <i key={i} style={{ height: `${Math.max(6, a)}%` }} className={a >= 90 ? "hi" : a >= 60 ? "mid" : "lo"} title={`${a}%`} />
                ))
              )}
            </div>
            <div className={`feedback fb-${feedback?.kind ?? "idle"}`} key={feedback?.id}>
              {countLabel != null
                ? `Count-in… ${countLabel}`
                : feedback?.text ?? (playing === "practice" ? "Play the lit pads" : "Press Practice or Space")}
            </div>
          </div>

          <div className="takes">
            <div className="takes__head">
              <h3>Takes</h3>
              <span className="muted">Press Rec on the kit to capture everything you play.</span>
            </div>
            {takes.length === 0 ? (
              <p className="muted small">No takes yet.</p>
            ) : (
              <ul>
                {takes.map((t) => (
                  <li key={t.id}>
                    <span className="take__name">{t.name}</span>
                    <span className="muted small">{fmtTime(t.seconds)}</span>
                    <audio controls src={t.url} />
                    <a className="mini" href={t.url} download={`pocketbox-${t.name.toLowerCase().replace(" ", "-")}.${t.ext}`}>
                      download
                    </a>
                    <button
                      className="mini"
                      onClick={() => {
                        URL.revokeObjectURL(t.url);
                        setTakes((all) => all.filter((x) => x.id !== t.id));
                      }}
                    >
                      delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button className={`toggle${on ? " toggle--on" : ""}`} onClick={() => set(!on)} aria-pressed={on}>
      <i />
      {label}
    </button>
  );
}

export function Thumb({ pattern }: { pattern: Pattern }) {
  const ids = ROW_ORDER.filter((id) => pattern.steps[id]);
  return (
    <span className="thumb" aria-hidden>
      {ids.map((id) => (
        <span key={id} className="thumb__row">
          {pattern.steps[id]!.split("").map((c, i) => (
            <i key={i} style={c === "x" ? { background: PAD_BY_ID[id].bg } : undefined} />
          ))}
        </span>
      ))}
    </span>
  );
}
