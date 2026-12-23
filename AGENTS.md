# ThreeJSASCIILighthouseStorm Repository Instructions

## Scope

ThreeJSASCIILighthouseStorm is a single static page, `index.html`, with no build step and no asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The scene logic lives between `// SIM-START` and `// SIM-END`. It is plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The Python terminal version (`PythonASCIILighthouseStormTerminal/lighthouse.py`) is a line-for-line port with the same constants, mulberry32 `rng`, `hash2`, time of day, weather table, beam angle, wave field, rain drops, lightning path generator, ship state machine, point emitter and status text; keep the two in step.
- The scene is 1 unit tall and `A` units wide (the screen's aspect), so it fills any shape. The horizon is at `HORIZON` = 0.42, the island at `ISLAND_XF` = 0.62 of the width, the lamp at `LAMP_Y` = 0.7.
- Weather (`WEATHERS`): `clear`, `rain`, `fog`, `storm`, with rain drops, fog, cloud cover, swell in metres and wind in `WEATHER`. Changing the weather or the time does not restart the scene.
- Time (`TIMES`): `day`, `night`, `auto`. `skyClock` runs auto on a 60 s loop (`DAY_CYCLE`): day 0-20 s, sunset 20-30, night 30-50, sunrise 50-60. Day and night hold the clock still.
- The lamp turns once every `BEAM_PERIOD` = 5 s. The beam shows from dusk to dawn (`skyClock().beam`, none at full day) and leaves a reflection streak on the water.
- The sea is three wave trains (`WAVES`) seen in perspective, so the crests spread out and grow toward the viewer.
- Rain drops (`dropAt`) fall with a slant and die on the water; each drop is worked out from its index and the time, with no stored state.
- Lightning strikes on its own only in a storm, every 2.5-6.5 s. `boltPath` is a crooked walk down from the cloud base with forks, from a seeded `rng`; the main channel ends exactly on its target. A strike close to a sailing ship sets the sails on fire; the ship then goes down and a new ship sails in later (`BURN_TIME`, `SINK_TIME`, `GONE_TIME`).
- A click is `poke`: in a storm, lightning strikes at the click point (and hits the ship when the click is on it); in any other weather the keeper flashes a signal lamp at that spot for `SIGNAL_LIFE` seconds.
- Rendering is two passes, like the ASCII koi pond. Pass 1 draws into a render target with 2 texels per cell across and 3.5 down: one shader paints the sky, sea, island, keeper's house, lighthouse, fog, beam and lightning flash, then three point layers add the ship (solid), rain, fire and lightning (added light) and soft glow. Pass 2 is the ASCII shader: glyph index `floor(clamp(pow(lum, 0.75) * 1.1, 0.0, 0.999) * uCount)` over ` .,:-~=+*vxo%#&W@`.
- Colour management is off before the first `THREE.Color`, and the output is linear, so shader colours are screen colours. By day the open sky and sea sit mid-ramp (`PALETTE`, mostly `= + *` glyphs) so day reads as day but the lighthouse still stands out; at night they stay dark. Keep `PALETTE` the same as in the Python twin.
- Keys: `W` weather, `D` day / night / auto, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart. Keys and the panel change the same state and `syncPanel` copies it back. A focused panel button or slider keeps Space, Enter and the arrows for itself.
- URL options `weather` and `time` pick the start (default `storm` and `night`).
- The hamburger button opens and closes the settings with correct `aria-expanded`. Keep `[hidden] { display: none !important; }`, because `.panel` and `.nogl` set `display: grid`.
- `prefers-reduced-motion` starts paused. Clicks, keys and the panel still work.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the `window.__lighthouse` test hook (`state`, `sim`, `setWeather`, `setTime`, `poke`, `grid`, `drawAt`). `drawAt(t)` rebuilds the scene, runs it to t seconds in 1/30 s steps, pauses and draws that frame, because background tabs throttle `requestAnimationFrame`.
- The visit counter posts at most once per browser per day to `/api/visits` (site name `lighthouse`), sits beside the hamburger button, and stays hidden when it cannot be reached or while recording.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciilighthouse-check.mjs && node --check /tmp/asciilighthouse-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: determinism, day/night clock, 5 s beam, swell order, rain dies on the water, bolt path, ship struck -> fire -> going down -> new ship, signal lamp, storm-only strikes, status line, all 4 weathers draw
node control-sim.mjs    # exit 1: same check with lightning allowed in every weather
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

If the SIM block changes, make the same change in `lighthouse.py` and compare the two: build `makeSim(weather, time, 1.5, 1)` here and `make_sim(weather, time, 1.5, 1)` there, step both 2,700 times at 1/30 s with a `poke` at steps 100 and 400, and the clock, beam, waves, drops, bolt paths, ship state, status text and emitted points must agree to about 1e-12.

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-05. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
