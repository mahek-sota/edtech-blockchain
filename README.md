# LearnBlockchain - interactive, real-crypto blockchain lessons

A web app that teaches blockchain through **manipulable diagrams**, not text.
The defining principle: **real computation everywhere**. Every hash is a genuine
SHA-256 and every signature a genuine secp256k1 ECDSA signature, computed in the
browser. Change an input and the visualized output truly recomputes.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

## Stack

React + Vite + TypeScript · Tailwind · Framer Motion (data-movement animation) ·
D3 (peer-network graph) · @noble/hashes + @noble/curves (real crypto) · React
Router · Zustand (progress, persisted to localStorage).

## Information architecture

Four top-level tabs: **Beginner · Intermediate · Advanced · Use Cases**.
Beginner is built completely; the other three are scaffolded "coming soon"
pages that preview their planned lessons.

Each lesson = an explanation panel **plus** an interactive sandbox with a Reset
button. A subtle progress indicator (dots) tracks each track.

### Beginner lessons (all live)

1. **Hashing** - type text, watch the live SHA-256; changed hex digits light up
   to reveal the avalanche effect.
2. **A Block** - edit data, pick a difficulty, hit **Mine** to run a real
   proof-of-work nonce search with a live attempt counter.
3. **The Blockchain** - four linked blocks; editing one cascades red down the
   chain; re-mine to repair.
4. **Distributed Ledger** - the chain replicated across three peers (D3 network
   graph); tamper one and it falls out of consensus.

## Design system (built first, reused everywhere)

- **`src/lib/crypto.ts`** - the single source of crypto: `hashString`,
  `hashBlock`, `mineBlock` / `mineBlockAsync` (real nonce search),
  `generateKeyPair`, `sign`, `verify`. No fakes.
- **`src/components/Block.tsx`** - the reusable block: data / nonce / prev-hash /
  own-hash, with `valid` (green) / `invalid` (red) / `mining` (amber pulse)
  states.
- **`src/components/ui.tsx`** - shared Button / ExplainPanel / Stat primitives.
- **`src/components/Sandbox.tsx`** - the explanation + interactive + Reset frame.
- Color language lives in `tailwind.config.js` (`valid` / `invalid` / `mining` /
  `brand`) so every track speaks the same visual language.

## Adding a track (the template the Beginner track sets)

1. Add the lessons to the track entry in **`src/content/tracks.ts`** and flip
   `available: true`.
2. Create `src/lessons/<track>/` with one component per lesson, each wrapped in
   `<Sandbox>` and built from the shared `<Block>` / crypto utils.
3. Export a `Record<lessonId, () => JSX.Element>` from the track's `index.ts`
   (mirroring `src/lessons/beginner/index.ts`).
4. Point the route in `src/App.tsx` at `<TrackPage trackId=… lessons=… />`.

Progress, navigation, and layout all read from `tracks.ts`, so that's the only
place the IA is defined.
