# Pocketbox

**Your number one beatbox online.**

## ▶ Play it now: **[pocket-box.vercel.app](https://pocket-box.vercel.app/)**

Open **<https://pocket-box.vercel.app/>** in any browser. The kit is at **[pocket-box.vercel.app/play](https://pocket-box.vercel.app/play)**. On a phone, tap **Add to home screen** to install it as an app.

Pocketbox is a nine-pad drum kit you play with your computer keyboard, and a coach that teaches you to keep time. Pick a groove, hear it, then play along while Pocketbox scores every hit as perfect, good, loose or a miss. Nothing to download and no sign-up: it runs in the browser, and every sound is made live with the Web Audio API.

![The Pocketbox landing page](docs/landing.png)

## What you can do

- **Play the kit.** Nine pads, one keyboard row per instrument family: cymbals on `Q W E`, hand percussion on `A S D`, drums on `Z X C`. Tap them on a phone or tablet too. A 16×16 pixel screen reacts to every hit.
- **Learn real grooves.** Twelve patterns from a first beat to Afrobeats, Dembow, Trap, Amapiano and breakbeats, sorted into beginner, intermediate and advanced.
- **Practise with feedback.** **Listen** plays the whole groove. **Practice** counts you in and grades each hit by how early or late it lands. Set any instrument to **Auto** so Pocketbox plays it while you play the rest. Your accuracy, streak and a loop-by-loop history show how you're improving. Turn on **Speed up at 90%** and the tempo rises as you lock in.
- **Edit and slow down.** Change any step, set the tempo, and switch the metronome and count-in on or off.
- **Record a take.** Press **Rec**, play, press stop. Play it back or download it.
- **Keep it on your phone.** **Add to home screen** installs Pocketbox as an app that opens straight into the kit, full screen, and works offline.
- **Take it to any website** with the Chrome extension (below).

![The full kit at /play](docs/kit.png)

Pocketbox measures your device's audio delay and allows for it. Bluetooth headphones can add a third of a second, so it judges your timing by what you hear, not when the computer made the sound.

## Chrome extension

The extension puts a mini Pocketbox in your browser. Click its toolbar button on any page and a small kit appears at the top left: nine pads, all twelve grooves, play and stop, tempo and a playhead. It keeps playing while you read, watch or browse that tab.

<img src="docs/extension.png" alt="The Pocketbox extension open on a web page" width="330">

### When it's handy

- **Play along with a video.** Open a drum lesson or a song on YouTube and jam on the pads over it, or run a groove under it.
- **Practise between tasks.** Keep a groove going while you work, and tap along on your keyboard in a spare minute.
- **Sketch a beat for an idea.** Hear what a tempo or a feel sounds like while you're writing lyrics, a script or notes.
- **A metronome that grooves.** Use any of the twelve grooves as a backing beat while practising another instrument.

### Set it up

You need Node.js 20 or later and Google Chrome (or another Chromium browser such as Edge, Brave or Arc).

1. Get the code and build the extension:

   ```bash
   git clone https://github.com/Davies-K/pocket-box.git
   cd pocket-box
   npm install
   npm run build:extension
   ```

   This creates the folder `extension/dist`.

2. In Chrome, open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the `extension/dist` folder.
4. Click the puzzle-piece icon in Chrome's toolbar and pin **Pocketbox** so its button is always visible.

### Use it

- Go to any normal website and click the Pocketbox button, or press **Alt+Shift+P**. Do the same again to close it.
- Press **▶** to play the chosen groove. Pick another groove from the list, and change the tempo with **−** and **+**.
- Play the pads with the mouse or with `Q W E A S D Z X C`. While the kit is open those keys go to the kit, not the page, except when you're typing in a text field. Switch **Keys** off to give the keyboard back to the page.
- Drag the kit anywhere by its header.

### Privacy

The extension only gets into a page when you click its button. It can't read or change any site on its own, and it sends nothing anywhere. Chrome doesn't let extensions into its own pages (`chrome://`, the new tab page, the Chrome Web Store); there the button shows a **!**.

### After changing the code

Run `npm run build:extension` again, then click the reload arrow on the Pocketbox card in `chrome://extensions`.

## Run the website

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The landing page is at `/` and the kit at `/play`. `/play?groove=trap` opens the kit on a chosen groove (ids are in `src/lib/patterns.ts`).

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server (the offline service worker only runs in production) |
| `npm run lint` | ESLint |
| `npm run build:extension` | Builds the Chrome extension into `extension/dist` |
| `npm run icons` | Redraws the app, home screen and extension icons |

## How it's built

- **Next.js 16** (App Router, React 19, React Compiler) and TypeScript, with plain CSS.
- **Sound:** `src/lib/audio.ts` synthesises all nine instruments with oscillators, filtered noise and envelopes. A look-ahead scheduler times every hit on the audio clock.
- **Grooves:** `src/lib/patterns.ts`, sixteen steps per instrument.
- **Kit and lessons:** `src/components/DrumMachine.tsx`, with the pixel screen in `src/components/PixelScreen.tsx`.
- **Landing page:** `src/app/page.tsx` with a playable demo kit (`src/components/HeroDemo.tsx`).
- **Installable app:** `src/app/manifest.ts`, `public/sw.js` and `src/components/InstallButton.tsx`.
- **Chrome extension:** `extension/` (Manifest V3). It shares the website's sound engine and grooves, and draws its kit in a shadow root so it never clashes with the page it's on.
