export type PadId =
  | "bass808"
  | "shaker"
  | "crash"
  | "hat"
  | "openhat"
  | "rim"
  | "kick"
  | "snare"
  | "clap";

export type Family = "cymbals" | "percussion" | "drums";

export interface Pad {
  id: PadId;
  key: string;
  label: string;
  family: Family;
  bg: string;
  fg: string;
}

// One keyboard row per instrument family, top to bottom:
// cymbals (Q W E), hand percussion (A S D), drums (Z X C).
export const PADS: Pad[] = [
  { id: "hat", key: "Q", label: "Hi-hat", family: "cymbals", bg: "#f6e04b", fg: "#e2412f" },
  { id: "openhat", key: "W", label: "Open hat", family: "cymbals", bg: "#efeee6", fg: "#2f9a4a" },
  { id: "crash", key: "E", label: "Crash", family: "cymbals", bg: "#3655d3", fg: "#e9edff" },
  { id: "shaker", key: "A", label: "Shaker", family: "percussion", bg: "#f3bdcb", fg: "#e2412f" },
  { id: "rim", key: "S", label: "Rim", family: "percussion", bg: "#6f8fea", fg: "#0f2a7a" },
  { id: "clap", key: "D", label: "Clap", family: "percussion", bg: "#f6ecd3", fg: "#d9472b" },
  { id: "kick", key: "Z", label: "Kick", family: "drums", bg: "#ec6a2c", fg: "#fde9d6" },
  { id: "snare", key: "X", label: "Snare", family: "drums", bg: "#9ccf4e", fg: "#1b2a0f" },
  { id: "bass808", key: "C", label: "808", family: "drums", bg: "#3d8a58", fg: "#10301c" },
];

export const PAD_BY_ID = Object.fromEntries(PADS.map((p) => [p.id, p])) as Record<PadId, Pad>;
export const PAD_BY_KEY = Object.fromEntries(PADS.map((p) => [p.key.toLowerCase(), p])) as Record<string, Pad>;
