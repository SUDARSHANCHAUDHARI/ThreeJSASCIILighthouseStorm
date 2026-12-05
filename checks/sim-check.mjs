// Known-answer check for the scene logic in ../index.html. It cuts the block between `// SIM-START` and
// `// SIM-END` out of the page itself, so it tests the code the page runs. Hand-worked answers:
// 1. rng(1) is deterministic and stays in 0..1; two storms built from the same seed are identical after 90 s.
// 2. Time of day: the auto clock is day at 10 s (light 1, no beam), sunset at 25 s (light 0.5), night at 40 s (light 0,
//    full beam), sunrise at 55 s, and repeats every 60 s. Fixed day and night hold still.
// 3. The lamp turns once every five seconds: beam 0 at t 0, pi/2 at 1.25 s, 190 degrees at 2.65 s, back to 0 at 5 s.
// 4. Swell: storm > rain > clear > fog; the wave field stays inside -1..1 and is flat at the horizon.
// 5. Rain: no drops in clear or fog; 1,000 to 1,250 falling in rain, more in a storm; no falling drop is below its
//    landing point (drops die on the water) and every drop slants with the wind.
// 6. Lightning path: same seed, same path; the main channel is connected, starts at the cloud base (1.02), only goes
//    down and ends exactly on the target; forks exist and go no deeper than 2.
// 7. Ship: a storm click on the mast sets the sails on fire, then after 5 s it goes down, after 7 s it is gone, after
//    4 s a new ship sails in; the status says so at each step.
// 8. Outside a storm a click flashes the signal lamp: no strike, the ship keeps sailing.
// 9. Lightning strikes on its own only in a storm: 60 s of clear weather gives 0 strikes, 60 s of storm several.
// 10. The status line reads like "lighthouse · beam 191° · swell 2.7 m · rain 1,151 drops · ship 0.90 nm off the rocks".
// 11. Every weather draws the ship as solid points; a storm adds rain.
// Usage: node sim-check.mjs           (checks the page)
//        control: node control-sim.mjs (same check with lightning allowed in every weather; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export const pageSim = () => {
  const html = readFileSync(here('../index.html'), 'utf8');
  const m = html.match(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/);
  assert.ok(m, 'SIM-START ... SIM-END block not found in index.html');
  return m[0];
};

const NAMES = ['rng', 'makeSim', 'stepSim', 'poke', 'skyClock', 'beamAngle', 'swellMetres', 'waveAt', 'dropAt', 'rainCount',
               'boltPath', 'shipPose', 'statusParts', 'emit', 'WEATHER', 'WEATHERS', 'HORIZON', 'BURN_TIME', 'SINK_TIME', 'GONE_TIME'];
const load = (code) => new Function(`${code}\nreturn { ${NAMES.join(', ')} };`)();
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const run = (S, sim, secs) => { for (let i = 0, n = Math.round(secs * 30); i < n; i++) S.stepSim(sim, 1 / 30); };

export function check(code) {
  const S = load(code);

  // 1. determinism
  const r1 = S.rng(1), r2 = S.rng(1);
  for (let i = 0; i < 1000; i++) { const v = r1(); assert.ok(v >= 0 && v < 1, `rng value ${v} outside 0..1`); assert.equal(v, r2()); }
  const a = S.makeSim('storm', 'auto', 1.5, 3), b = S.makeSim('storm', 'auto', 1.5, 3);
  run(S, a, 90); run(S, b, 90);
  assert.deepEqual([a.ship, a.strikes, a.lost], [b.ship, b.strikes, b.lost], 'same seed gave different storms');

  // 2. time of day
  const at = (t) => S.skyClock('auto', t);
  assert.equal(at(10).name, 'day'); assert.equal(at(10).light, 1); assert.equal(at(10).beam, 0);
  assert.equal(at(25).name, 'sunset'); assert.ok(near(at(25).light, 0.5), `light at 25 s is ${at(25).light}`);
  assert.equal(at(40).name, 'night'); assert.equal(at(40).light, 0); assert.equal(at(40).beam, 1);
  assert.equal(at(55).name, 'sunrise');
  assert.ok(near(at(70).light, at(10).light) && at(70).name === 'day', 'the day-night loop does not repeat every 60 s');
  assert.ok(at(25).dusk > 0.9 && at(10).dusk === 0, 'dusk glow belongs to sunset, not midday');
  assert.equal(S.skyClock('day', 123).light, 1); assert.equal(S.skyClock('night', 7).light, 0);
  assert.ok(at(10).sunE > 0.9 && at(40).sunE < -0.9, 'sun is up by day and down at night');

  // 3. the lamp
  assert.equal(S.beamAngle(0), 0);
  assert.ok(near(S.beamAngle(1.25), Math.PI / 2), `beam at 1.25 s is ${S.beamAngle(1.25)}`);
  assert.equal(Math.floor(S.beamAngle(2.65) * 180 / Math.PI), 190);
  assert.ok(near(S.beamAngle(5), 0) || near(S.beamAngle(5), 2 * Math.PI), 'the lamp does not turn once every five seconds');

  // 4. swell
  const sw = (w) => S.swellMetres({ weather: w, t: 3 });
  assert.ok(sw('storm') > sw('rain') && sw('rain') > sw('clear') && sw('clear') > sw('fog'), 'swell order');
  for (let i = 0; i < 400; i++) {
    const v = S.waveAt((i % 20) * 0.08, (i / 400), i * 0.37, 1.5);
    assert.ok(Math.abs(v) <= 1 + 1e-12, `wave ${v} outside -1..1`);
  }
  assert.ok(S.waveAt(0.7, 0, 12, 1.5) === 0, 'the sea is not flat at the horizon');

  // 5. rain
  for (const w of ['clear', 'fog']) assert.equal(S.rainCount(S.makeSim(w, 'day', 1.5)), 0, `${w} has rain`);
  const rain = S.makeSim('rain', 'day', 1.5), storm = S.makeSim('storm', 'day', 1.5);
  run(S, rain, 4); run(S, storm, 4);
  const nr = S.rainCount(rain), ns = S.rainCount(storm);
  assert.ok(nr >= 1000 && nr <= 1250, `rain has ${nr} falling drops`);
  assert.ok(ns > nr, `storm rain ${ns} is not heavier than rain ${nr}`);
  for (let i = 0; i < S.WEATHER.storm.rain; i++) {
    const [x, y, yl, live] = S.dropAt(i, 7.3, S.WEATHER.storm.wind, 1.5);
    assert.ok(yl > 0 && yl < S.HORIZON, `drop ${i} lands off the sea at ${yl}`);
    if (live) {
      assert.ok(y >= yl, `drop ${i} fell through the water (y ${y} < ${yl})`);
      const [x2, y2] = S.dropAt(i, 7.31, S.WEATHER.storm.wind, 1.5);
      if (y2 < y) assert.ok(x2 > x, `drop ${i} does not slant with the wind`);
    }
  }

  // 6. lightning path
  const p1 = S.boltPath(12345, 0.8, 0.2), p2 = S.boltPath(12345, 0.8, 0.2);
  assert.deepEqual(p1, p2, 'same seed gave a different bolt');
  const main = p1.filter((s) => s[4] === 0);
  assert.equal(main[0][1], 1.02, 'main channel does not start at the cloud base');
  for (let i = 0; i < main.length; i++) {
    assert.ok(main[i][3] < main[i][1], `main segment ${i} goes up`);
    if (i) assert.deepEqual(main[i].slice(0, 2), main[i - 1].slice(2, 4), `main channel breaks at segment ${i}`);
  }
  assert.deepEqual(main[main.length - 1].slice(2, 4), [0.8, 0.2], 'main channel misses the target');
  let forks = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const segs = S.boltPath(seed, 0.5, 0.1);
    assert.ok(segs.every((s) => s[4] <= 2), 'fork deeper than 2');
    forks += segs.filter((s) => s[4] > 0).length;
  }
  assert.ok(forks > 20, `only ${forks} fork segments in 20 bolts`);

  // 7. ship struck, on fire, going down, gone, a new one
  const sim = S.makeSim('storm', 'night', 1.5);
  sim.nextStrike = 1e9;                       // no random strikes during this test
  const pose = S.shipPose(sim);
  assert.equal(S.poke(sim, pose.x, pose.y + 0.05), 'lightning struck the ship');
  assert.equal(sim.ship.state, 'burning'); assert.equal(sim.strikes, 1);
  assert.ok(S.statusParts(sim, 0).includes('ship struck, sails on fire'));
  const fire = [0, 0, 0];
  run(S, sim, 1);
  S.emit(sim, (x, y, r, g, bl, size, layer) => { fire[layer]++; });
  assert.ok(fire[1] >= 40, `a burning ship drew only ${fire[1]} fire points`);
  run(S, sim, S.BURN_TIME - 1 + 0.1);
  assert.equal(sim.ship.state, 'sinking'); assert.ok(S.statusParts(sim, 0).includes('ship going down'));
  run(S, sim, S.SINK_TIME);
  assert.equal(sim.ship.state, 'gone'); assert.equal(sim.lost, 1); assert.equal(sim.ship.sink, 1);
  run(S, sim, S.GONE_TIME);
  assert.equal(sim.ship.state, 'sailing'); assert.equal(sim.ship.n, 2, 'no new ship after the wreck');

  // 8. signal lamp outside a storm
  const calm = S.makeSim('clear', 'night', 1.5);
  const cp = S.shipPose(calm);
  assert.equal(S.poke(calm, cp.x, cp.y + 0.05), 'signal lamp');
  assert.equal(calm.strikes, 0); assert.equal(calm.ship.state, 'sailing'); assert.ok(calm.signal);

  // 9. strikes only in a storm
  const quiet = S.makeSim('clear', 'auto', 1.5), loud = S.makeSim('storm', 'auto', 1.5);
  run(S, quiet, 60); run(S, loud, 60);
  assert.equal(quiet.strikes, 0, `clear weather struck ${quiet.strikes} times`);
  assert.ok(loud.strikes >= 6, `a 60 s storm struck only ${loud.strikes} times`);

  // 10. status line
  const still = S.makeSim('storm', 'day', 1.5);
  still.nextStrike = 1e9;                     // keep the ship sailing for this line
  run(S, still, 4);
  const line = S.statusParts(still, S.rainCount(still)).join(' · ');
  assert.match(line, /^lighthouse · beam \d{1,3}° · swell \d+\.\d m · rain \d,\d{3} drops · ship \d+\.\d\d nm off the rocks · strikes \d+ · day · storm$/, line);

  // 11. every weather draws
  for (const w of S.WEATHERS) {
    const s = S.makeSim(w, 'night', 1.5);
    run(S, s, 0.5);
    const L = [0, 0, 0];
    const n = S.emit(s, (x, y, r, g, bl, size, layer) => { L[layer]++; assert.ok(size > 0 && Number.isFinite(x + y + r + g + bl)); });
    assert.ok(L[0] > 200, `${w}: ship drew only ${L[0]} points`);
    assert.equal(n > 0, S.WEATHER[w].rain > 0, `${w}: rain count ${n}`);
  }
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('sim-check passed: determinism, day/night clock, 5 s beam, swell order, rain dies on the water, bolt path, ship struck -> fire -> going down -> new ship, signal lamp, storm-only strikes, status line, all 4 weathers draw');
}
