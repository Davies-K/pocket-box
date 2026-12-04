"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { DrumEngine } from "@/lib/audio";
import { PADS, type PadId } from "@/lib/pads";
import { PATTERNS, STEPS } from "@/lib/patterns";
import PixelScreen, { type PixelScreenHandle } from "./PixelScreen";

const DEMO = PATTERNS.find((p) => p.id === "deep-house")!;
const STEP_SEC = 60 / DEMO.bpm / 4;
const LOOKAHEAD = 0.12; // seconds of audio scheduled ahead, so hits land exactly on the grid

/** A copy of the kit that plays a groove on its own. The sound comes on with the visitor's first tap or key. */
export default function HeroDemo() {
  const screenRef = useRef<PixelScreenHandle>(null);
  const padEls = useRef<Partial<Record<PadId, HTMLElement | null>>>({});
  const engineRef = useRef<DrumEngine | null>(null);
  const soundRef = useRef(false);
  const resync = useRef(true);
  const [sound, setSound] = useState(false);
  const [heard, setHeard] = useState(false); // the big "hear the beat" button goes once sound has been on

  const setSoundOn = (on: boolean) => {
    if (on === soundRef.current) return;
    if (on) {
      // Browsers only allow audio to start from a click or key press, so the engine is made here.
      engineRef.current ??= new DrumEngine();
      void engineRef.current.resume();
      setHeard(true);
    }
    soundRef.current = on;
    resync.current = true; // switch between the screen clock and the audio clock
    setSound(on);
  };

  const flash = (pad: PadId) => {
    screenRef.current?.trigger(pad);
    const el = padEls.current[pad];
    if (!el) return;
    el.dataset.active = "";
    window.setTimeout(() => delete el.dataset.active, 110);
  };

  /** A visitor's own hit, from a pad tap or a key. */
  const playPad = (pad: PadId) => {
    setSoundOn(true);
    engineRef.current?.play(pad);
    flash(pad);
  };

  // Browsers never let a page play sound on arrival, so the sound comes on with the visitor's first
  // tap or key press anywhere on the page. Pad keys also play the kit.
  const latest = useRef({ setSoundOn, playPad });
  useEffect(() => {
    latest.current = { setSoundOn, playPad };
  });
  useEffect(() => {
    let first = true;
    const onPointer = (ev: PointerEvent) => {
      if (!first) return;
      const target = ev.target as Element | null;
      if (target?.closest("[data-no-sound]")) return; // e.g. the install button: wait for another click
      first = false;
      if (target?.closest("[data-sound-control]")) return; // that button decides
      latest.current.setSoundOn(true);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.repeat) return;
      const pad = PADS.find((p) => p.key.toLowerCase() === ev.key.toLowerCase());
      if (pad) {
        first = false;
        latest.current.playPad(pad.id);
      } else if (first && ev.key.length === 1) {
        first = false;
        latest.current.setSoundOn(true);
      }
    };
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    // With reduced motion the kit stays still until the visitor asks to hear it.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let step = 0;
    let next = 0;
    let raf = 0;
    const queue: { pad: PadId; at: number }[] = [];
    const lit: { el: HTMLElement; until: number }[] = [];

    // Hits are scheduled from a short timer (on the audio clock when the sound is on) and drawn on
    // animation frames. With the sound off the groove follows the screen and pauses with the page.
    const schedule = () => {
      const e = engineRef.current;
      const audible = soundRef.current && e?.ctx.state === "running";
      const clock = audible ? e.now : performance.now() / 1000;
      if (resync.current || clock - next > STEP_SEC * 2) {
        // first run, a clock switch, or resuming after a pause: start again from here
        next = clock + 0.05;
        queue.length = 0;
        resync.current = false;
      }
      while (next <= clock + (audible ? LOOKAHEAD : 0)) {
        for (const [pad, row] of Object.entries(DEMO.steps) as [PadId, string][]) {
          if (row[step] !== "x") continue;
          if (audible) e.play(pad, next, step % 4 === 0 ? 1 : 0.85);
          queue.push({ pad, at: next });
        }
        step = (step + 1) % STEPS;
        next += STEP_SEC;
      }
    };

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      if (still && !soundRef.current) {
        resync.current = true;
        return;
      }
      schedule();
      const e = engineRef.current;
      const audible = soundRef.current && e?.ctx.state === "running";
      const seen = audible ? e.now - e.latency : ms / 1000; // what the listener hears right now
      while (queue.length && queue[0].at <= seen) {
        const { pad, at } = queue.shift()!;
        if (seen - at > 0.2) continue; // the page was paused: skip hits it missed rather than draw them all at once
        screenRef.current?.trigger(pad);
        const el = padEls.current[pad];
        if (el) {
          el.dataset.active = "";
          lit.push({ el, until: ms + 110 });
        }
      }
      for (let i = lit.length - 1; i >= 0; i--)
        if (ms >= lit[i].until) {
          delete lit[i].el.dataset.active;
          lit.splice(i, 1);
        }
    };
    const timer = window.setInterval(() => soundRef.current && schedule(), 25);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(
    () => () => {
      void engineRef.current?.ctx.close();
    },
    [],
  );

  return (
    <div className="device device--demo">
      <div className="device__head">
        <Link href="/play" className="logo" aria-label="Open the full Pocketbox kit">
          <i />
          pocketbox
        </Link>
        <div className="device__ctrls">
          <span className="hw hw--on" aria-hidden>
            <span className="led" />
            {DEMO.bpm}
          </span>
          <button
              data-sound-control
              className={`hw${sound ? " hw--on" : ""}`}
              onClick={() => setSoundOn(!sound)}
              aria-pressed={sound}
              aria-label={sound ? "Turn the sound off" : "Turn the sound on"}
            >
              <svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden>
                <path d="M2 6h2.5L8 3v10L4.5 10H2z" />
                {sound ? (
                  <path d="M10.5 5.2a3.5 3.5 0 010 5.6M12.4 3.4a6 6 0 010 9.2" stroke="currentColor" strokeWidth="1.3" fill="none" />
                ) : (
                  <path d="M10.5 5.5l4 5m0-5l-4 5" stroke="currentColor" strokeWidth="1.4" fill="none" />
                )}
              </svg>
              {sound ? "Sound on" : "Sound off"}
            </button>
        </div>
      </div>
      <div className="demo-screen">
        <PixelScreen ref={screenRef} bpm={DEMO.bpm} recording={false} />
        {!heard && (
          <button data-sound-control className="demo-play" onClick={() => setSoundOn(true)}>
            <span className="demo-play__ring" aria-hidden />
            <span className="demo-play__icon" aria-hidden>
              <svg viewBox="0 0 16 16" width="26" height="26" fill="currentColor">
                <path d="M2 6h2.5L8 3v10L4.5 10H2z" />
                <path d="M10.5 5.2a3.5 3.5 0 010 5.6M12.4 3.4a6 6 0 010 9.2" stroke="currentColor" strokeWidth="1.3" fill="none" />
              </svg>
            </span>
            <span className="demo-play__label">Hear the beat</span>
            <span className="demo-play__sub">or press any key</span>
            <svg className="demo-play__cursor" viewBox="0 0 16 20" width="26" height="32" aria-hidden>
              <path d="M1 1v15l4-4 3 7 3-1.3-3-6.7h6z" fill="#fff" stroke="#111" strokeWidth="1.3" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
      <div className="pads" aria-label="Tap a pad, or press its key, to play it">
        {PADS.map((p) => (
          <div
            key={p.id}
            className="pad"
            style={{ "--bg": p.bg, "--fg": p.fg } as CSSProperties}
            ref={(el) => {
              padEls.current[p.id] = el;
            }}
            onPointerDown={(e) => {
              e.preventDefault();
              playPad(p.id);
            }}
          >
            <span className="pad__key">{p.key}</span>
            <span className="pad__label">{p.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
