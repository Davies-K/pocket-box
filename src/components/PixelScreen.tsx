"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { PAD_BY_ID, type PadId } from "@/lib/pads";

export interface PixelScreenHandle {
  trigger: (pad: PadId) => void;
  setCount: (n: number | null) => void;
  flashResult: (kind: "good" | "miss") => void;
}

const N = 16;
const EMPTY = "#1c1c1c";
const BG = "#0f0f0f";

type Ent = {
  kind: "bush" | "flower" | "star" | "bird" | "drop" | "spark" | "platform" | "dust" | "cloud";
  x: number;
  y: number;
  vx: number; // cells per second (negative = left)
  vy: number;
  born: number;
  life: number; // seconds, Infinity = until off-screen
  color: string;
  seed: number;
};

// 3×5 pixel digits for the count-in
const DIGITS: Record<string, string[]> = {
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["##.", "..#", ".#.", "#..", "###"],
  "3": ["##.", "..#", ".#.", "..#", "##."],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
};

const RUNNER = ["..####.", ".######", "####..#", "#######", "#######"];
const LEGS = [".#...#.", "#...#.."];

const CLOUDS = [
  ["..##..", "######"],
  [".###.", "#####"],
];

export default function PixelScreen({
  ref,
  bpm,
  recording,
}: {
  ref?: Ref<PixelScreenHandle>;
  bpm: number;
  recording: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    ents: [] as Ent[],
    jumpV: 0,
    jumpY: 0,
    crashAt: -10,
    count: null as number | null,
    result: null as null | { kind: "good" | "miss"; at: number },
    groundOffset: 0,
    lastCloud: 0,
    bpm,
  });
  useEffect(() => {
    state.current.bpm = bpm;
  }, [bpm]);

  useImperativeHandle(ref, () => ({
    trigger(pad) {
      const s = state.current;
      const t = performance.now() / 1000;
      const speed = -(s.bpm / 60) * 2.2;
      const c = PAD_BY_ID[pad].bg;
      const r = Math.random();
      const add = (e: Omit<Ent, "born" | "seed">) => s.ents.push({ ...e, born: t, seed: Math.random() });
      switch (pad) {
        case "kick":
          if (s.jumpY > -0.5) s.jumpV = -14;
          for (let i = 0; i < 3; i++)
            add({ kind: "dust", x: 1 - i * 0.6, y: 13 + (i % 2), vx: -4 - i * 2, vy: -1, life: 0.35, color: c });
          break;
        case "bass808":
          add({ kind: "bush", x: 16, y: 14, vx: speed, vy: 0, life: Infinity, color: c });
          break;
        case "shaker":
          add({ kind: "flower", x: 16, y: 14, vx: speed, vy: 0, life: Infinity, color: c });
          break;
        case "crash":
          s.crashAt = t;
          break;
        case "hat":
          add({ kind: "star", x: 16, y: 1 + Math.floor(r * 6), vx: speed * 1.3, vy: 0, life: Infinity, color: c });
          break;
        case "openhat":
          add({ kind: "bird", x: 16, y: 3 + Math.floor(r * 4), vx: speed * 0.8, vy: 0, life: Infinity, color: c });
          break;
        case "rim":
          add({ kind: "drop", x: 8 + Math.floor(r * 8), y: -1, vx: speed * 0.4, vy: 22, life: 1, color: c });
          break;
        case "snare":
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + r;
            add({ kind: "spark", x: 10.5, y: 9.5, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, life: 0.3, color: c });
          }
          break;
        case "clap":
          add({ kind: "platform", x: 16, y: 6 + Math.floor(r * 3), vx: speed, vy: 0, life: Infinity, color: c });
          break;
      }
      if (s.ents.length > 120) s.ents.splice(0, s.ents.length - 120);
    },
    setCount(n) {
      state.current.count = n;
    },
    flashResult(kind) {
      state.current.result = { kind, at: performance.now() / 1000 };
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    let last = performance.now() / 1000;
    const colors: (string | null)[] = new Array(N * N);
    const alphas: number[] = new Array(N * N);

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const put = (x: number, y: number, color: string, a = 1) => {
      const xi = Math.round(x);
      const yi = Math.round(y);
      if (xi < 0 || yi < 0 || xi >= N || yi >= N) return;
      colors[yi * N + xi] = color;
      alphas[yi * N + xi] = a;
    };
    const sprite = (rows: string[], x: number, y: number, color: string, a = 1) => {
      rows.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) if (row[rx] === "#") put(x + rx, y + ry, color, a);
      });
    };

    const frame = () => {
      const s = state.current;
      const t = performance.now() / 1000;
      const dt = Math.min(0.05, t - last);
      last = t;
      colors.fill(null);
      alphas.fill(1);
      const beat = s.bpm / 60;

      // clouds drift on their own
      if (t - s.lastCloud > 2.4 + Math.random() * 2) {
        s.lastCloud = t;
        s.ents.push({
          kind: "cloud", x: 16, y: 1 + Math.floor(Math.random() * 3), vx: -beat * 0.7, vy: 0,
          born: t, life: Infinity, color: "#5c5c5c", seed: Math.random(),
        });
      }

      // ground scrolls with the tempo
      s.groundOffset = (s.groundOffset + dt * beat * 2.2) % 3;
      for (let x = 0; x < N + 3; x += 3) put(x - s.groundOffset, 15, "#3a3a3a");

      // crash = sky lights up for a moment
      const crashAge = t - s.crashAt;
      if (crashAge < 0.6) {
        const a = 1 - crashAge / 0.6;
        for (let i = 0; i < N * 8; i++) {
          if (((i * 7919 + Math.floor(s.crashAt * 100)) % 5) < 2) put(i % N, Math.floor(i / N), PAD_BY_ID.crash.bg, a * 0.8);
        }
      }

      // entities
      s.ents = s.ents.filter((e) => {
        const age = t - e.born;
        if (age > e.life) return false;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x < -8 || e.y > 17) return false;
        const fade = e.life === Infinity ? 1 : Math.max(0, 1 - age / e.life);
        switch (e.kind) {
          case "cloud":
            sprite(CLOUDS[e.seed > 0.5 ? 0 : 1], e.x, e.y, e.color);
            break;
          case "bush":
            sprite([".##.", "####", "####"], e.x, e.y - 2, "#2c6a40");
            sprite([".#..", "#.#."], e.x, e.y - 2, e.color);
            break;
          case "flower":
            sprite(["#.#", ".#."], e.x, e.y - 2, e.color);
            put(e.x + 1, e.y, "#a76a7a");
            break;
          case "star":
            put(e.x, e.y, e.color, Math.sin(age * 20) > -0.3 ? 1 : 0.4);
            break;
          case "bird":
            sprite(Math.floor(age * 6) % 2 ? ["#.#", ".#."] : ["###"], e.x, e.y, e.color);
            break;
          case "drop":
            put(e.x, e.y, e.color, fade);
            put(e.x, e.y - 1, e.color, fade * 0.5);
            if (e.y > 14) {
              e.vy = 0;
              e.y = 14;
            }
            break;
          case "spark":
          case "dust":
            put(e.x, e.y, e.color, fade);
            break;
          case "platform":
            sprite(["####"], e.x, e.y, e.color);
            break;
        }
        return true;
      });

      // runner physics
      s.jumpV += 60 * dt;
      s.jumpY = Math.min(0, s.jumpY + s.jumpV * dt);
      if (s.jumpY === 0) s.jumpV = 0;
      const ry = 9 + Math.round(s.jumpY);
      sprite(RUNNER, 1, ry, "#b9b9b9");
      sprite(["#.....#"], 1, ry + 4, "#cfcfcf");
      const leg = s.jumpY < 0 ? 0 : Math.floor(t * beat * 2) % 2;
      sprite([LEGS[leg]], 1, ry + 5, "#8f8f8f");

      // timing feedback: a small marker in the top-right corner
      if (s.result && t - s.result.at < 0.35) {
        const col = s.result.kind === "good" ? "#8cc7b8" : "#e4572e";
        sprite(["##", "##"], 14, 0, col, 1 - (t - s.result.at) / 0.35);
      }

      // count-in digit overlays everything
      if (s.count != null && DIGITS[String(s.count)]) {
        for (let i = 0; i < N * N; i++) alphas[i] *= 0.25;
        const rows = DIGITS[String(s.count)];
        rows.forEach((row, yy) => {
          for (let xx = 0; xx < 3; xx++)
            if (row[xx] === "#") {
              for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) put(5 + xx * 2 + a, 3 + yy * 2 + b, "#e4572e");
            }
        });
      }

      // paint
      const W = canvas.width;
      const H = canvas.height;
      const gap = Math.max(1, Math.round(W / 220));
      const cell = (W - gap * (N + 1)) / N;
      const cellH = (H - gap * (N + 1)) / N;
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, W, H);
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const i = y * N + x;
          const px = gap + x * (cell + gap);
          const py = gap + y * (cellH + gap);
          ctx.globalAlpha = 1;
          ctx.fillStyle = EMPTY;
          ctx.fillRect(px, py, cell, cellH);
          if (colors[i]) {
            ctx.globalAlpha = alphas[i];
            ctx.fillStyle = colors[i]!;
            ctx.fillRect(px, py, cell, cellH);
          }
        }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div className={`screen${recording ? " screen--rec" : ""}`}>
      <canvas ref={canvasRef} aria-label="Pixel screen reacting to each hit" />
    </div>
  );
}
