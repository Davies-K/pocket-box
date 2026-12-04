import Link from "next/link";
import type { CSSProperties } from "react";
import HeroDemo from "@/components/HeroDemo";
import InstallButton from "@/components/InstallButton";
import AppOnlyRedirect from "@/components/AppOnlyRedirect";
import { Thumb } from "@/components/DrumMachine";
import { PADS, PAD_BY_ID } from "@/lib/pads";
import { LEVEL_DOTS, PATTERNS } from "@/lib/patterns";
import s from "./landing.module.css";

const FEATURES = [
  {
    pad: PAD_BY_ID.kick,
    title: "Play with your keyboard",
    body: "Nine pads on Q W E, A S D and Z X C. Cymbals on top, hand percussion in the middle, drums at the bottom. Tap them on a phone too.",
  },
  {
    pad: PAD_BY_ID.hat,
    title: "Learn real grooves",
    body: "Twelve patterns from a first beat to Amapiano and breakbeats. Listen first, then play your part while Pocketbox plays the rest.",
  },
  {
    pad: PAD_BY_ID.snare,
    title: "Timing you can see",
    body: "Every hit is scored as perfect, good, loose or a miss. Hit 90% and the tempo creeps up, so you keep getting tighter.",
  },
  {
    pad: PAD_BY_ID.crash,
    title: "Record a take",
    body: "Press Rec, play, press stop. Your take is ready to play back or download, with nothing to install.",
  },
];

const STEPS_HOW = [
  { n: "01", title: "Pick a groove", body: "Choose by level or genre. Each one comes with a tip on where to start." },
  { n: "02", title: "Listen, then play", body: "Hear the full pattern, then take over the parts you choose after a count-in." },
  { n: "03", title: "Find the pocket", body: "Watch your accuracy each loop and let the tempo rise as you lock in." },
];

const TIMING = [
  { label: "Perfect", ms: "≤ 40 ms", color: "#9ccf4e" },
  { label: "Good", ms: "≤ 85 ms", color: "#f6e04b" },
  { label: "Loose", ms: "≤ 150 ms", color: "#ec6a2c" },
  { label: "Miss", ms: "no hit", color: "#e4572e" },
];

export default function Landing() {
  return (
    <div className={s.page}>
      <AppOnlyRedirect />
      <nav className={s.nav}>
        <Link href="/" className="logo" aria-label="Pocketbox home">
          <i />
          pocketbox
        </Link>
        <div className={s.navLinks}>
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#grooves">Grooves</a>
        </div>
        <div className={s.navCtas}>
          <span className={s.navInstall}>
            <InstallButton className={`${s.btn} ${s.btnSmall} ${s.btnGhost}`} align="end" />
          </span>
          <Link href="/play" className={`${s.btn} ${s.btnSmall}`}>
            Try now
          </Link>
        </div>
      </nav>

      <header className={s.hero}>
        <div className={s.heroCopy}>
          <p className={s.eyebrow}>Your number one beatbox online</p>
          <h1 className={s.title}>
            Play drums on your keyboard. <span>Learn to groove.</span>
          </h1>
          <p className={s.lead}>
            Pocketbox is a nine-pad drum kit in your browser, with twelve grooves to learn and a coach that tells you
            when you&apos;re early or late. No download, no sign-up.
          </p>
          <div className={s.ctas}>
            <Link href="/play" className={s.btn}>
              Try now
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Link>
            <InstallButton className={`${s.btn} ${s.btnGhost}`} />
          </div>
          <div className={s.keys} aria-label="Keys: Q W E, A S D, Z X C">
            {PADS.map((p) => (
              <kbd key={p.id} style={{ borderBottomColor: p.bg }}>
                {p.key}
              </kbd>
            ))}
            <span className="muted small">&nbsp; press them now, the kit is live</span>
          </div>
        </div>
        <div className={s.heroKit}>
          <HeroDemo />
          <p className="muted small">Press Z, X or Q to jam along, or Try now for the full kit.</p>
        </div>
      </header>

      <section className={s.stats} aria-label="Pocketbox in numbers">
        <div>
          <b>9</b>
          <span>pads</span>
        </div>
        <div>
          <b>12</b>
          <span>grooves to learn</span>
        </div>
        <div>
          <b>4</b>
          <span>timing grades</span>
        </div>
        <div>
          <b>0</b>
          <span>downloads</span>
        </div>
      </section>

      <section id="features" className={s.section}>
        <p className={s.eyebrow}>Features</p>
        <h2 className={s.h2}>Everything you need to practise, nothing you don&apos;t.</h2>
        <div className={s.features}>
          {FEATURES.map((f) => (
            <article key={f.title} className={s.feature}>
              <span className={s.featureIcon} style={{ "--bg": f.pad.bg, "--fg": f.pad.fg } as CSSProperties}>
                {f.pad.key}
              </span>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </article>
          ))}
        </div>
        <div className={s.timing}>
          <p className="muted small">How each hit is judged</p>
          <div className={s.timingRow}>
            {TIMING.map((t) => (
              <span key={t.label} className={s.timingChip}>
                <i style={{ background: t.color }} />
                <b>{t.label}</b>
                <span>{t.ms}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className={s.section}>
        <p className={s.eyebrow}>How it works</p>
        <h2 className={s.h2}>From first tap to tight groove in three steps.</h2>
        <ol className={s.how}>
          {STEPS_HOW.map((st) => (
            <li key={st.n}>
              <span className={s.howN}>{st.n}</span>
              <h3>{st.title}</h3>
              <p>{st.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="grooves" className={s.section}>
        <p className={s.eyebrow}>Grooves</p>
        <h2 className={s.h2}>Twelve patterns, from your first beat to breakbeats.</h2>
        <div className={s.grooves}>
          {PATTERNS.map((p) => (
            <Link key={p.id} href={`/play?groove=${p.id}`} className={s.groove}>
              <Thumb pattern={p} />
              <span className={s.grooveName}>{p.name}</span>
              <span className={s.grooveMeta}>
                {p.genre} · {p.bpm} BPM
                <span className="dots" aria-label={p.level}>
                  {[1, 2, 3].map((d) => (
                    <i key={d} className={d <= LEVEL_DOTS[p.level] ? "on" : ""} />
                  ))}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className={s.final}>
        <h2 className={s.h2}>Ready to find the pocket?</h2>
        <p className={s.lead}>It takes one tap. Put your fingers on Z and X and go, or keep Pocketbox on your home screen.</p>
        <div className={s.ctas}>
          <Link href="/play" className={s.btn}>
            Try now
          </Link>
          <InstallButton className={`${s.btn} ${s.btnGhost}`} />
        </div>
      </section>

      <footer className={s.footer}>
        <span className="logo">
          <i />
          pocketbox
        </span>
        <span className="muted small">Your number one beatbox online.</span>
      </footer>
    </div>
  );
}
