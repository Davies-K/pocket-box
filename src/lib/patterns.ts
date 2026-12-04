import type { PadId } from "./pads";

export type Level = "Beginner" | "Intermediate" | "Advanced";

export interface Pattern {
  id: string;
  name: string;
  genre: string;
  level: Level;
  bpm: number;
  tip: string;
  /** 16 sixteenth-note steps per pad: "x" = hit, "." = rest */
  steps: Partial<Record<PadId, string>>;
}

export const STEPS = 16;

export const PATTERNS: Pattern[] = [
  {
    id: "first-beat",
    name: "First Beat",
    genre: "Basics",
    level: "Beginner",
    bpm: 85,
    tip: "Kick on 1 and 3, snare on 2 and 4, hats on every eighth. Start by tapping only the hat, then add the rest.",
    steps: {
      hat: "x.x.x.x.x.x.x.x.",
      snare: "....x.......x...",
      kick: "x.......x.......",
    },
  },
  {
    id: "four-floor",
    name: "Four on the Floor",
    genre: "Dance",
    level: "Beginner",
    bpm: 118,
    tip: "A kick on every beat. The open hat lands exactly between kicks: count “1 and 2 and”, hat on every “and”.",
    steps: {
      openhat: "..x...x...x...x.",
      clap: "....x.......x...",
      kick: "x...x...x...x...",
    },
  },
  {
    id: "rock-steady",
    name: "Rock Steady",
    genre: "Rock",
    level: "Beginner",
    bpm: 105,
    tip: "The kick doubles up on “3 and”. Keep the hat steady with one hand while the other alternates kick and snare.",
    steps: {
      crash: "x...............",
      hat: "x.x.x.x.x.x.x.x.",
      snare: "....x.......x...",
      kick: "x.....x.x.......",
    },
  },
  {
    id: "deep-house",
    name: "Deep House",
    genre: "House",
    level: "Intermediate",
    bpm: 124,
    tip: "Four-on-the-floor kick, offbeat open hats, and a shaker pushing the groove forward. Learn the kick and clap first, then add the top.",
    steps: {
      shaker: "x.xxx.xxx.xxx.xx",
      crash: "x...............",
      hat: ".x.x.x.x.x.x.x.x",
      openhat: "..x...x...x...x.",
      rim: "......x......x..",
      kick: "x...x...x...x...",
      clap: "....x.......x...",
    },
  },
  {
    id: "boom-bap",
    name: "Boom Bap",
    genre: "Hip-hop",
    level: "Intermediate",
    bpm: 90,
    tip: "Lazy and heavy. The second kick lands on the “a” before beat 3. Feel it, don’t rush it.",
    steps: {
      hat: "x.x.x.x.x.x.x.x.",
      rim: "...............x",
      kick: "x......x..x.....",
      snare: "....x.......x...",
    },
  },
  {
    id: "afrobeats",
    name: "Afrobeats Bounce",
    genre: "Afrobeats",
    level: "Intermediate",
    bpm: 105,
    tip: "The rim plays the 3-3-2 bounce. Lock the shaker in first, then lay the rim over it.",
    steps: {
      shaker: "x.xxx.xxx.xxx.xx",
      rim: "...x..x....x..x.",
      kick: "x..x...x..x.....",
      clap: "....x.......x...",
    },
  },
  {
    id: "dembow",
    name: "Dembow",
    genre: "Reggaeton",
    level: "Intermediate",
    bpm: 95,
    tip: "Boom-ch-boom-chick. The snare hits on the “a” of 1 and the “and” of 2, every beat pair.",
    steps: {
      hat: "x.x.x.x.x.x.x.x.",
      kick: "x...x...x...x...",
      snare: "...x..x....x..x.",
    },
  },
  {
    id: "disco",
    name: "Disco Hustle",
    genre: "Disco",
    level: "Beginner",
    bpm: 116,
    tip: "Closed hats on the beat, open hats off the beat: the hats alone should sound like “tick-tsss”.",
    steps: {
      hat: "x...x...x...x...",
      openhat: "..x...x...x...x.",
      snare: "....x.......x...",
      kick: "x...x...x...x...",
    },
  },
  {
    id: "trap",
    name: "Trap Rolls",
    genre: "Trap",
    level: "Advanced",
    bpm: 140,
    tip: "Half-time feel: one clap per bar on beat 3. The hats triplet-roll near the end, so stay relaxed.",
    steps: {
      bass808: "x......x..x.....",
      crash: "x...............",
      hat: "x.x.x.x.x.xxxxx.",
      clap: "........x.......",
    },
  },
  {
    id: "amapiano",
    name: "Amapiano Log",
    genre: "Amapiano",
    level: "Advanced",
    bpm: 113,
    tip: "The 808 plays the log-drum line on offbeats. Let the kick and shaker carry the time.",
    steps: {
      bass808: "..x....x.x....x.",
      shaker: "xxxxxxxxxxxxxxxx",
      rim: ".x....x..x...x..",
      kick: "x...x...x...x...",
      clap: "....x.......x...",
    },
  },
  {
    id: "funk",
    name: "Funky Ghost",
    genre: "Funk",
    level: "Advanced",
    bpm: 98,
    tip: "Sixteenth-note hats with a syncopated kick. The extra snares are ghost notes: play them lightly.",
    steps: {
      hat: "xxxxxxxxxxxxxx.x",
      openhat: "..............x.",
      snare: "....x..x.x..x..x",
      kick: "x.x...x...x..x..",
    },
  },
  {
    id: "breakbeat",
    name: "Breakbeat",
    genre: "Breaks",
    level: "Advanced",
    bpm: 128,
    tip: "A classic break shape: the snare moves off the grid in the second half. Practise it at 90 BPM first.",
    steps: {
      crash: "x...............",
      hat: "x.x.x.x.x.x.x.x.",
      snare: "....x..x.x.x..x.",
      kick: "x.x.......xx....",
    },
  },
];

export const LEVEL_DOTS: Record<Level, number> = { Beginner: 1, Intermediate: 2, Advanced: 3 };
