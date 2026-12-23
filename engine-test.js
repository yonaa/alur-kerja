// node engine-test.js: checks the arithmetic of the queue engine on every pack
const fs = require('fs'), src = ['packs', 'engine'].map(f => fs.readFileSync(__dirname + '/src/' + f + '.js', 'utf8')).join('\n');
const { PACKS, oneDay, simulate, defScen, advise } = new Function(src + ';return {PACKS,oneDay,simulate,defScen,advise}')();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
for (const p of Object.values(PACKS)) {
  const sc = defScen(p), r = oneDay(p, sc, 3);
  ok(r.units.length === p.arr && r.units.filter(u => u.out >= 0).length === r.done, p.id + ' every unit is counted once');
  const L = r.area, W = r.units.reduce((a, u) => a + (u.out >= 0 ? u.out : r.T) - u.m, 0); ok(Math.abs(L - W) < 1e-6 * W, p.id + ' units inside x time = sum of time inside (Little)');
  ok(r.st.every(s => s.work <= s.s * r.T + 1e-6 && s.wait >= 0), p.id + ' no place works more than the day');
  const a = simulate(p, sc); ok(a === simulate(p, defScen(p)) && a.done > 0 && a.ok >= 0 && a.ok <= 100, p.id + ' same input, same result'); ok(Object.values(a.pool).every(v => v > 0 && v <= 101), p.id + ' staff are busy between 0 and 100% of the day');
  const more = defScen(p); p.stations.forEach(s => more.st[s.id].s += 9); Object.keys(p.pools).forEach(k => more.pool[k] += 30); ok(simulate(p, more).wait < a.wait, p.id + ' far more places and people, less waiting');
  const busy = defScen(p); busy.arr = p.arrMax; ok(simulate(p, busy).wait > a.wait, p.id + ' more arrivals, more waiting');
  const none = defScen(p); none.pool[Object.keys(p.pools)[0]] = 0; ok(simulate(p, none).done === 0, p.id + ' nobody at the first step, nothing finishes');
  if (process.argv[2]) { console.log(p.id, 'done', a.done.toFixed(1), '/', p.arr, 'wait', a.wait.toFixed(1), 'total', a.total.toFixed(0), 'ok%', a.ok.toFixed(0), 'worst', a.worst, 'cost', Math.round(a.cost)); console.log('  use', p.stations.map(s => s.id + ' ' + a.st[s.id].use.toFixed(0) + '% w' + a.st[s.id].wait.toFixed(0)).join(', ')); console.time('advise'); console.log('  ', advise(p, sc).slice(0, 5).map(x => x.n + ' -' + x.save.toFixed(1)).join(' | ')); console.timeEnd('advise'); }
}
// one server, fixed 10 minutes, two units: hand-computable
const t = { id: 't', hours: 10, close: 1, start: 7, arr: 2, arrMax: 9, target: 15, waitCost: 0, profile: [1], brk: [16, 1], pools: {}, kinds: [{ id: 'a', share: 1, f: 1, route: ['x'] }], stations: [{ id: 'x', s: 1, t: 10, cv: 0, pool: '' }], rules: [] };
const d = oneDay(t, defScen(t), 1), [u, v] = [...d.units].sort((a, b) => a.m - b.m), w = Math.max(0, u.m + 10 - v.m); ok(Math.abs(d.st[0].wait - w) < 1e-9 && Math.abs(v.out - (v.m + w + 10)) < 1e-9 && d.st[0].work === 20, 'two units, one place: waiting matches the hand calculation');
// steady M/M/1 at 50% load should wait close to theory
const q = { ...t, hours: 4000, close: 4000, arr: 12000, brk: [9999, 1], stations: [{ id: 'x', s: 1, t: 10, cv: 1, pool: '' }] }, mm = oneDay(q, defScen(q), 2), avg = mm.st[0].wait / 12000; ok(avg > 8.5 && avg < 11.5, 'long run at 50% load waits about 10 minutes, got ' + avg.toFixed(2));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
