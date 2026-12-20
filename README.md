# ThreeJSASCIILighthouseStorm

**Live demo:** https://lighthouse.three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A red-and-white lighthouse on a rocky island, drawn in coloured ASCII letters and rendered live with three.js, its beam sweeping over a swelling sea through clear skies, rain, fog and storms, by day and by night.

ThreeJSASCIILighthouseStorm is a single-page WebGL piece. A striped lighthouse stands on a dark island right of centre with lit windows in the keeper's house at its foot. The lamp turns once every five seconds and its beam sweeps across the sky and leaves a streak on the water. A sailing ship drifts past the rocks; in a storm, lightning can set its sails on fire and send it down, and later a new ship sails in. Every character on screen is a letter from a 17-step ASCII ramp. It is for anyone who wants a moody, living sea picture in a browser.

## Screenshots

![ThreeJSASCIILighthouseStorm screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSASCIILighthouseStorm screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSASCIILighthouseStorm screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSASCIILighthouseStorm screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSASCIILighthouseStorm screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The picture is drawn twice per frame. First one shader paints the sky, sea, island, keeper's house, lighthouse, fog, beam and lightning flash into a small off-screen image, and the moving things (the ship, rain, fire and lightning) are added on top as points. Then an ASCII shader turns each character cell of that image into a letter picked by its brightness, in its colour. All the scene logic (time of day, weather, the beam, the waves, the rain, the lightning path and the ship) is plain JavaScript, shared line for line with the terminal version, [PythonASCIILighthouseStormTerminal](https://github.com/SUDARSHANCHAUDHARI/PythonASCIILighthouseStormTerminal), so both give the same numbers from the same seed. There is no model, no texture file, no npm install and no build step.

## Features

- A red-and-white striped lighthouse with a gallery, lantern room, roof and lightning rod, on a rocky island with surf at the waterline, and a keeper's house with lit windows.
- **Weather**: **Clear**, **Rain** (1,250 slanted drops that die on the water), **Fog** (a soft grey layer; the beam scatters wider) and **Storm** (1,800 drops, a bigger swell and branching lightning that lights the whole scene).
- **Time**: **Day**, **Night** or **Auto**, a 60-second loop of day, sunset, night and sunrise. Blue or grey sky by weather, sun and clouds by day, moon at night and stars when it is clear.
- The lamp turns once every five seconds. Its beam shows from dusk to dawn, flares when it faces you and leaves a reflection streak on the water.
- A swelling sea of three wave trains that grow longer and taller as they come closer.
- A sailing ship that drifts past the rocks. In a storm, lightning can strike it: its sails catch fire, it goes down, and a new ship appears a few seconds later.
- **Click**: in a storm, lightning strikes where you click (click the ship to hit it); in other weather the keeper flashes a signal lamp at that spot.
- Status lines at the top: beam angle, swell, rain drops, the ship's distance off the rocks or its fate, lightning strikes, time of day and weather.
- A hamburger button opens the settings: **Weather**, **Time**, **Cell size** (4 to 10 pixels) and **Capture**.
- **Screenshot** saves a PNG; **Record** saves a video (MP4 where the browser supports it, otherwise WebM).
- Keyboard shortcuts: `W` weather, `D` day / night / auto, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart.
- URL options: `?weather=fog` (or `clear`, `rain`, `storm`) and `?time=auto` (or `day`, `night`). It starts as a storm at night.
- Reduced-motion support: with `prefers-reduced-motion`, the scene starts paused; clicks, keys and the panel still work.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSASCIILighthouseStorm.git
cd ThreeJSASCIILighthouseStorm
python3 -m http.server -b 127.0.0.1 8080
# open http://127.0.0.1:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Two passes.** The scene renders into an off-screen target with two texels per character cell across and 3.5 down, so a texel is square on screen. A full-screen shader samples each cell, takes its brightest colour channel as brightness and picks glyph `floor(clamp(lum^0.75 × 1.1, 0, 0.999) × 17)` from the ramp ` .,:-~=+*vxo%#&W@`, tinted with the cell's colour.
- **Scene shape.** The scene is 1 unit tall and as wide as the screen, so it fills any shape. The horizon sits at 0.42 of the height, the island at 62% of the width, and the lamp at 0.7.
- **Time of day.** `skyClock` turns the clock into daylight, a dusk glow and the sun's height. In Auto, day runs 0-20 s, sunset 20-30 s, night 30-50 s and sunrise 50-60 s. The beam fades in as daylight drops below 0.9 and is full below 0.3.
- **The beam.** The lamp turns 72° a second. The beam is drawn as a wedge whose length follows the sine of the angle (longest side-on) and a flare that grows as it faces you. Fog widens it and shortens it.
- **The sea.** Three wave trains (wave numbers 11, 6.5 and 3.8, heights 0.25, 0.35 and 0.4) are laid out by distance `1 / (z + 0.08)` into the sea, so crests crowd at the horizon and spread out close in. The swell reads 1.2 m clear, 1.9 m rain, 0.8 m fog and 3.1 m storm, give or take 18%.
- **Rain.** Each drop is worked out from its index and the time, with no stored state: it falls at 1.1 to 1.7 scene heights a second with the wind's slant, lands at its own spot on the sea and splashes for 0.12 s before it starts again.
- **Lightning.** In a storm it strikes every 2.5 to 6.5 s: 30% of the time at a sailing ship, 12% at the lightning rod, otherwise at the sea. The path is a seeded random walk from the cloud base, 0.022 to 0.052 down per step with a sideways jitter, forking 20% of the time from the main channel and 12% from a fork, at most two forks deep. A bolt lasts 0.55 s and flickers, and its flash lights the sky, sea and ship.
- **The ship.** It sails at 0.03 to 0.045 units a second and rides the swell. Struck, it burns for 5 s, sinks for 7 s, and 4 s later a new ship sails in. Its distance off the rocks is its distance from the island in scene units times two.
- **Same scene every time.** All randomness comes from a seeded mulberry32 generator and an integer hash, so the scene starts the same on every load and matches the terminal version.
- **Colour.** three.js colour management is off and the output is linear, so the colours in the shaders reach the screen unchanged.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- WebGL 2 and GLSL
- `MediaRecorder` for video capture
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://lighthouse.three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total beside the settings button; it hides while a recording is running. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `lighthouse`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
