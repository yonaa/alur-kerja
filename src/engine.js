/* Generic queue simulation: units arrive, visit stations in order, wait when every place or every person is busy.
   Each unit draws its own random numbers from (day, unit, station), so two scenarios face the same customers. */
const RULES = {
  rata: 'Kedatangan dibagi rata sepanjang jam buka, meleset paling jauh 5 menit.',
  dulu: 'Jenis yang dipilih selalu mendapat giliran pertama di antrean.',
  gilir: 'Tanpa aturan ini, semua tempat tutup saat istirahat. Dengan aturan ini, setengah tempat tetap buka selama dua kali waktu istirahat.',
  rawat: 'Peluang satu tempat rusak dalam sehari menjadi 40% dari semula.',
  gabung: 'Kelompok petugas yang dipilih menjadi satu tim dan mengisi pekerjaan mana pun yang menunggu.' };
const DAYS = 20; // days averaged per result
const rnd = (a, b, c, d) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 2147483647) ^ Math.imul(d + 29, 1274126177); h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const logn = (mean, cv, u, v) => { if (!cv) return mean; const s2 = Math.log(1 + cv * cv); return mean * Math.exp(Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(6.283185307 * v) * Math.sqrt(s2) - s2 / 2); };
const defScen = p => ({ arr: p.arr, st: Object.fromEntries(p.stations.map(s => [s.id, { s: s.s, t: s.t }])), pool: Object.fromEntries(Object.entries(p.pools).map(([k, v]) => [k, v.c])), rules: {} });

function oneDay(p, sc, day) {
  const T = p.hours * 60, C = p.close * 60, rule = t => p.rules.find(r => r.type === t && sc.rules[r.id]);
  const flat = rule('rata'), first = rule('dulu'), roll = rule('gilir'), care = rule('rawat'), join = rule('gabung');
  const team = k => join && join.pools.includes(k) ? '+' : k, free = {}, busy = {};
  for (const k in p.pools) free[team(k)] = (free[team(k)] || 0) + sc.pool[k];
  const size = { ...free };
  const W = p.profile.reduce((a, b) => a + b, 0), slot = C / p.profile.length;
  const when = u => { let x = u * W; for (let i = 0; i < p.profile.length; i++) { if (x < p.profile[i]) return (i + x / p.profile[i]) * slot; x -= p.profile[i]; } return C; };
  const K = p.kinds.reduce((a, k) => a + k.share, 0), n = sc.arr;
  const L0 = (p.brk[0] - p.start) * 60, L1 = L0 + p.brk[1] * (roll ? 2 : 1);
  const st = p.stations.map((s, i) => { const o = { ...s, i, s: sc.st[s.id].s, t: sc.st[s.id].t, q: [], busy: 0, work: 0, wait: 0, seen: 0, maxq: 0, d0: -1, d1: -1 };
    if (s.brk && rnd(day, 9001, i, 1) < s.brk[0] * (care ? .4 : 1)) { o.d0 = rnd(day, 9001, i, 2) * (T - s.brk[1]); o.d1 = o.d0 + s.brk[1]; } return o; });
  const by = Object.fromEntries(st.map(s => [s.id, s])), ev = [];
  const push = e => { let a = 0, b = ev.length; while (a < b) { const m = a + b >> 1; ev[m].m > e.m ? a = m + 1 : b = m; } ev.splice(a, 0, e); };
  const units = [];
  for (let i = 0; i < n; i++) { let x = rnd(day, i, 0, 3) * K; const k = p.kinds.find(z => (x -= z.share) < 0) || p.kinds[0];
    const m = flat ? Math.max(0, (i + .5) / n * C + (rnd(day, i, 0, 4) - .5) * 10) : when(rnd(day, i, 0, 4)); const u = { i, k, m, step: 0, wait: 0, out: -1, back: 0 }; units.push(u); push({ m, u, a: 'in' }); }
  [L0, L1, ...st.flatMap(s => s.d0 < 0 ? [] : [s.d0, s.d1])].forEach(m => push({ m, a: 'tick' }));
  const cap = (s, m) => { let c = s.s - (m >= s.d0 && m < s.d1 ? 1 : 0); if (m >= L0 && m < L1) c = roll ? Math.min(c, Math.ceil(s.s / 2)) : 0; return c; };
  const join2 = (u, m) => { const s = by[u.k.route[u.step]]; u.at = m; s.q.push(u); s.seen++; s.maxq = Math.max(s.maxq, s.q.length); };
  const work = m => { for (let i = st.length - 1; i >= 0; i--) { const s = st[i], g = s.pool ? team(s.pool) : ''; while (s.q.length && s.busy < cap(s, m) && (!g || free[g] > 0)) {
    let j = 0; if (first) { const f = s.q.findIndex(u => u.k.id === first.kind); if (f > 0) j = f; }
    const u = s.q.splice(j, 1)[0], w = m - u.at; u.wait += w; s.wait += w; s.busy++; if (g) free[g]--;
    const dt = Math.max(.2, logn(s.t * u.k.f, s.cv, rnd(day, u.i, i, 5 + u.back * 2), rnd(day, u.i, i, 6 + u.back * 2))); s.work += Math.min(dt, T - m); if (g) busy[g] = (busy[g] || 0) + Math.min(dt, T - m); push({ m: m + dt, a: 'out', u, s, g }); } } };
  const line = [], step = 30; let now = 0, done = 0, inside = 0, area = 0, last = 0;
  const mark = m => { while (line.length * step <= Math.min(m, T)) line.push({ q: st.reduce((a, s) => a + s.q.length, 0), done, by: st.map(s => s.q.length) }); };
  while (ev.length) { const e = ev.pop(); if (e.m > T) break; mark(e.m - 1e-9); area += inside * (e.m - last); last = now = e.m;
    if (e.a === 'in') { inside++; join2(e.u, now); }
    else if (e.a === 'out') { const { u, s } = e; s.busy--; if (e.g) free[e.g]++; if (s.back && !u.back && u.k.route.includes(s.back[0]) && rnd(day, u.i, s.i, 9) < s.back[1]) { u.back = 1; u.step = u.k.route.indexOf(s.back[0]); join2(u, now); } else if (++u.step < u.k.route.length) join2(u, now); else { u.out = now; done++; inside--; } }
    work(now); }
  area += inside * (T - last); mark(T);
  st.forEach(s => s.q.forEach(u => { s.wait += T - u.at; u.wait += T - u.at; }));
  return { units, st, done, line, area, T, pool: Object.fromEntries(Object.keys(p.pools).map(k => [k, (busy[team(k)] || 0) / (Math.max(1, size[team(k)]) * T)])) };
}
const memo = new Map();
function simulate(p, sc, days = DAYS) {
  const key = JSON.stringify([p, sc.arr, sc.st, sc.pool, sc.rules, days]); if (memo.has(key)) return memo.get(key);
  const R = Array.from({ length: days }, (_, d) => oneDay(p, sc, d)), av = f => R.reduce((a, r) => a + f(r), 0) / days, n = Math.max(1, sc.arr);
  const time = u => u.out - u.m, fin = R.flatMap(r => r.units.filter(u => u.out >= 0));
  const wage = Object.entries(p.pools).reduce((a, [k, v]) => a + sc.pool[k] * v.r, 0) * p.hours, wait = av(r => r.units.reduce((a, u) => a + u.wait, 0)) / n, done = av(r => r.done);
  const res = { arr: sc.arr, done, left: sc.arr - done, wait, total: fin.length ? fin.reduce((a, u) => a + time(u), 0) / fin.length : 0, ok: 100 * av(r => r.units.filter(u => u.out >= 0 && time(u) <= p.target).length) / n,
    wage, waitCost: wait * n * p.waitCost, line: R[0].line.map((_, i) => ({ q: av(r => r.line[i].q), done: av(r => r.line[i].done), by: p.stations.map((_, j) => av(r => r.line[i].by[j])) })),
    st: Object.fromEntries(p.stations.map((s, i) => [s.id, { wait: av(r => r.st[i].wait / Math.max(1, r.st[i].seen)), sum: av(r => r.st[i].wait), use: 100 * av(r => r.st[i].work) / (sc.st[s.id].s * p.hours * 60), maxq: av(r => r.st[i].maxq), seen: av(r => r.st[i].seen) }])) };
  res.pool = Object.fromEntries(Object.keys(p.pools).map(k => [k, 100 * av(r => r.pool[k])]));
  res.cost = (wage + res.waitCost) / Math.max(1, done); res.worst = p.stations.map(s => s.id).sort((a, b) => res.st[b].wait - res.st[a].wait)[0];
  if (memo.size > 300) memo.clear(); memo.set(key, res); return res;
}
/* Try one small change at a time and rank by minutes of waiting saved. */
function advise(p, sc) {
  const b = simulate(p, sc), out = [], c = () => JSON.parse(JSON.stringify(sc)), add = (id, n, x) => { const r = simulate(p, x); out.push({ id, n, x, save: b.wait - r.wait, done: r.done - b.done, wage: r.wage - b.wage }); };
  p.rules.filter(r => !sc.rules[r.id]).forEach(r => { const x = c(); x.rules[r.id] = true; add('r:' + r.id, 'Nyalakan "' + r.n + '"', x); });
  p.stations.forEach(s => { const x = c(); x.st[s.id].s++; const pl = s.pool, room = p.stations.filter(z => z.pool === pl).reduce((a, z) => a + sc.st[z.id].s, 0); if (pl && sc.pool[pl] <= room) x.pool[pl]++; add('s:' + s.id, `Tambah 1 ${s.sn} di ${s.n}${pl && x.pool[pl] > sc.pool[pl] ? ' dan 1 ' + p.pools[pl].n.toLowerCase() : ''}`, x); });
  Object.entries(p.pools).forEach(([k, v]) => { const x = c(); x.pool[k]++; add('p:' + k, 'Tambah 1 ' + v.n.toLowerCase(), x); });
  return out.sort((a, b) => b.save - a.save || a.wage - b.wage);
}
