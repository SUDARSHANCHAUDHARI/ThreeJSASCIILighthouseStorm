// Control for sim-check.mjs: the same check on the page with the storm-only rule for lightning removed, so it strikes
// in every weather. It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace("if (sim.weather === 'storm') {\n    sim.nextStrike -= dt;", 'if (true) {\n    sim.nextStrike -= dt;');
if (broken === pageSim()) throw new Error('control could not find the storm-only lightning rule to remove');
check(broken);
console.log('control passed: sim-check cannot tell lightning that strikes in clear weather');
