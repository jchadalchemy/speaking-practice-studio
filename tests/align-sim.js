// Simulated-read check for the follow tracker. Run: node tests/align-sim.js
// Drops ~12% of words and injects misheard words from 5-25 slots ahead (what Chrome does).
// A good tracker strikes roughly only the dropped words.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'studio.js'), 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const code = 'var L=null;\n' + cut('  var SEED = {', '  /* ---------- Store') + cut('  /* ---------- Follow / alignment', '  function tentative(') +
  cut('  function tokState(', '  function curBeat(') + cut('  var FILL1', '  function finalize(') + '\nmodule.exports={SEED,build,newLive,heard,score};';
const M = new Function('module', code + '\nreturn module.exports;')({ exports: {} });
const all = M.SEED.paragraphs.join(' ').replace(/\.\.\./g, ' ').replace(/[".,?]/g, '').split(/\s+/).filter(Boolean);
for (const seed of [3, 7, 11]) {
  let r = seed; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let heardW = [], dropped = 0;
  all.forEach((w, i) => { if (R() < 0.12) { dropped++; return; } heardW.push(w); if (R() < 0.06) heardW.push(all[Math.min(all.length - 1, i + 5 + Math.floor(R() * 20))]); });
  const B = M.build(M.SEED), live = M.newLive(M.SEED, B.toks, B.E); let t = 0;
  heardW.forEach(w => { t += 330; M.heard(w, t, live); });
  const s = M.score(live, t), struck = s.marks.split('').filter(c => c === 'k').length;
  console.log(`seed ${seed}: dropped ${dropped}, struck ${struck}, accuracy ${s.accuracy}%, restarts ${s.restarts}`);
}
