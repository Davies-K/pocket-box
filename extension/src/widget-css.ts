// Styles for the mini kit, kept as a string so they can go into the kit's shadow root.
export const css = /* css */ `
:host { all: initial; }
* { box-sizing: border-box; margin: 0; padding: 0; }
button, select { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }

.kit {
  width: 280px;
  padding: 10px 10px 8px;
  border-radius: 24px;
  background: linear-gradient(180deg, #1a1a1a, #141414);
  border: 1px solid #2c2c2c;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.05), 0 0 0 1px #000, 0 30px 60px -16px rgba(0,0,0,.85);
  color: #ededed;
  font: 13px/1.3 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
  user-select: none;
}

.head { display: flex; align-items: center; justify-content: space-between; padding: 2px 4px 10px; cursor: grab; touch-action: none; }
.head:active { cursor: grabbing; }
.logo { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 16px; letter-spacing: -0.04em; }
.logo i { width: 13px; height: 13px; border-radius: 50%; background: #e4572e; box-shadow: inset -2px -2px 0 rgba(0,0,0,.15), 0 0 0 3px rgba(228,87,46,.18); }
.ctrls { display: flex; gap: 6px; }
.hw {
  height: 24px; min-width: 24px; padding: 0 9px; border-radius: 12px;
  background: #121212; color: #858585;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.04), 0 1px 2px rgba(0,0,0,.6);
  font: 500 10.5px ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .06em; text-transform: uppercase;
}
.hw:hover { color: #ededed; }
.hw.on { color: #ededed; background: #2a2a2a; }
.hw.on::before { content: ""; display: inline-block; width: 5px; height: 5px; margin-right: 6px; border-radius: 50%; background: #3f8f86; box-shadow: 0 0 6px #3f8f86; vertical-align: 1px; }
.x { padding: 0; font: 400 17px/1 ui-sans-serif, system-ui, sans-serif; }

.bar { display: flex; align-items: center; gap: 6px; padding: 6px; border-radius: 16px; background: #0f0f0f; box-shadow: inset 0 2px 6px rgba(0,0,0,.6); }
.play {
  flex: none; width: 34px; height: 34px; border-radius: 50%;
  background: #e4572e; color: #fff; display: grid; place-items: center;
  box-shadow: inset 0 -3px 0 rgba(0,0,0,.2), 0 6px 16px -6px rgba(228,87,46,.8);
}
.play::before { content: ""; margin-left: 3px; border-style: solid; border-width: 7px 0 7px 11px; border-color: transparent transparent transparent #fff; }
.play.on::before { margin: 0; width: 11px; height: 11px; border: 0; border-radius: 2px; background: #fff; }
.groove {
  flex: 1; min-width: 0; height: 34px; padding: 0 8px; border-radius: 10px;
  background: #1c1c1c; color: #ededed; font-size: 12.5px; font-weight: 600;
  appearance: none; -webkit-appearance: none; text-overflow: ellipsis;
}
.groove option { background: #1c1c1c; color: #ededed; }
.bpm { display: flex; align-items: center; height: 34px; border-radius: 10px; background: #1c1c1c; }
.step { width: 22px; height: 34px; color: #858585; font-size: 15px; }
.step:hover { color: #ededed; }
.bpm__val { min-width: 26px; text-align: center; font: 600 12px ui-monospace, SFMono-Regular, Menlo, monospace; }

.steps { display: grid; grid-template-columns: repeat(16, 1fr); gap: 3px; padding: 9px 4px 2px; }
.steps i { height: 4px; border-radius: 2px; background: #262626; }
.steps i.beat { background: #3a3a3a; }
.steps i.now { background: #e4572e; box-shadow: 0 0 6px #e4572e; }

.pads { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin-top: 8px; }
.pad {
  position: relative; aspect-ratio: 1; border-radius: 9px;
  background: var(--bg); color: var(--fg);
  display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start;
  padding: 8px 9px 7px; touch-action: manipulation;
  box-shadow: inset 0 -3px 0 rgba(0,0,0,.1), 0 2px 4px -1px rgba(0,0,0,.5);
  transition: transform .06s ease, filter .12s ease;
}
.pad::after { content: ""; position: absolute; inset: -3px; border-radius: 11px; border: 2px solid transparent; pointer-events: none; transition: border-color .12s; }
.pad:hover { filter: brightness(1.04); }
.pad[data-active] { transform: scale(.965); filter: brightness(1.1); }
.pad[data-active]::after { border-color: #fff; transition: none; }
.pad:focus-visible::after { border-color: rgba(255,255,255,.6); }
.pad__key { font-size: 24px; line-height: 1; }
.pad__label { font-size: 10.5px; font-weight: 500; }

.foot { margin-top: 8px; text-align: center; color: #6a6a6a; font: 500 9.5px ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .05em; white-space: pre; }
`;
