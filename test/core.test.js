import test from 'node:test'; import assert from 'node:assert/strict';
import { parseDays, parseShifts, parseNeeds, coverage, bestMove, applyMove, plan, overlaps, toCsv, askText, clock, hours, EXAMPLE, WEEK, DEFAULTS } from '../core.js';
const S = t => { const r = parseShifts(t); assert.deepEqual(r.errors, []); return r.shifts; }, N = t => { const r = parseNeeds(t); assert.deepEqual(r.errors, []); return r.needs; };
let seed = 7; const rnd = n => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; };
// A second, slow way to count, written from the definition and sharing no code with core.js.
function slow(shifts, needs) { let short = 0, req = 0; const on = (x, m) => (m >= x.start && m < x.end) || (m + WEEK >= x.start && m + WEEK < x.end); for (let m = 0; m < WEEK; m++) { let need = 0, have = 0; for (const n of needs) if (on(n, m)) need = Math.max(need, n.people); for (const s of shifts) if (on(s, m)) have++; req += need; short += Math.max(0, need - have); } return { short, req }; }
const randomWeek = () => { const shifts = [], needs = []; for (let i = 0; i < 3 + rnd(7); i++) { const start = rnd(7) * 1440 + rnd(96) * 15, s = { id: i, name: 'P' + rnd(5), start, end: start + 60 + rnd(37) * 15 }; if (!shifts.some(o => o.name === s.name && overlaps(o, s))) shifts.push(s); } for (let i = 0; i < 1 + rnd(4); i++) { const start = rnd(7) * 1440 + rnd(96) * 15; needs.push({ start, end: start + 60 + rnd(40) * 15, people: 1 + rnd(3) }); } return { shifts: shifts.map((s, id) => ({ ...s, id })), needs }; };

test('days: names, ranges, lists and ranges across the weekend', () => {
  assert.deepEqual(parseDays('Mon'), [0]); assert.deepEqual(parseDays('tuesday'), [1]); assert.deepEqual(parseDays('Mon-Fri'), [0, 1, 2, 3, 4]); assert.deepEqual(parseDays('Mon – Wed'), [0, 1, 2]);
  assert.deepEqual(parseDays('Sat Sun'), [5, 6]); assert.deepEqual(parseDays('Fri-Mon'), [0, 4, 5, 6]); assert.deepEqual(parseDays('Every day').length, 7); assert.deepEqual(parseDays('Mon and Thu'), [0, 3]);
  for (const bad of ['', 'xyz', 'Mo', 'Mon-', 'T']) assert.throws(() => parseDays(bad), undefined, bad);
});
test('shifts: commas, tabs, headers, am and pm, past midnight', () => {
  assert.deepEqual(S('Name\tDay\tStart\tEnd\nAsha\tMon\t9am\t5:30pm').map(s => [s.name, s.start, s.end]), [['Asha', 540, 1050]]);
  const [night] = S('Ravi, Sun, 22:00, 06:00'); assert.equal(night.end - night.start, 480); assert.equal(night.end, WEEK + 360);
  assert.equal(S('A, Mon, 12am, 12pm')[0].end, 720); assert.equal(S('A, Mon, 16:00, 24:00')[0].end, 1440);
});
test('bad lines are named by line and never stop the good ones', () => {
  const r = parseShifts('Asha, Mon, 09:00, 17:00\nRavi, Mon, 9\n, Tue, 09:00, 10:00\nMeera, Tue, 25:00, 26:00\nAsha, Mon, 16:00, 18:00\nLata, Wed, 10:00, 10:00\nFarah, Fri, 09:60, 12:00');
  assert.equal(r.shifts.filter(s => s.name === 'Asha').length, 2); assert.deepEqual(r.errors.map(e => e.line).sort(), [2, 3, 4, 5, 6, 7]);
  assert.match(r.errors.find(e => e.line === 5).message, /already working/); assert.deepEqual(parseNeeds('Mon, 09:00, 17:00, 0\nMon, 09:00, 17:00, 1.5').errors.length, 2);
  assert.deepEqual(parseShifts(''), { shifts: [], errors: [] });
});
test('coverage: the first published example still gives 120 minutes, then none', () => {
  const need = N('Mon, 09:00, 17:00, 1');
  const a = coverage(S('A, Mon, 09:00, 14:00\nB, Mon, 12:00, 15:00'), need); assert.equal(a.short, 120); assert.deepEqual(a.gaps, [{ start: 900, end: 1020, people: 1 }]); assert.equal(a.booked, 480);
  const b = coverage(S('A, Mon, 09:00, 14:00\nB, Mon, 14:00, 17:00'), need); assert.equal(b.short, 0); assert.equal(b.booked, 480);
});
test('coverage matches a separate minute-by-minute count on 300 random weeks', () => { for (let i = 0; i < 300; i++) { const w = randomWeek(), a = coverage(w.shifts, w.needs), b = slow(w.shifts, w.needs); assert.equal(a.short, b.short); assert.equal(a.required, b.req); assert.equal(a.gaps.reduce((t, g) => t + (g.end - g.start) * g.people, 0), a.short); } });
test('best move: closes exactly what it says, and no allowed slide does better, on 150 random weeks', () => {
  let found = 0;
  for (let i = 0; i < 150; i++) {
    const w = randomWeek(), before = coverage(w.shifts, w.needs).short, m = bestMove(w.shifts, w.needs, { rest: 0 });
    let top = 0;
    for (const s of w.shifts) for (let d = -240; d <= 240; d += 15) {
      const t = { ...s, start: s.start + d, end: s.end + d }; if (!d || Math.floor(t.start / 1440) !== Math.floor(s.start / 1440) || t.start < 0) continue;
      if (w.shifts.some(o => o.id !== s.id && o.name === s.name && overlaps(o, t))) continue;
      top = Math.max(top, before - coverage(w.shifts.map(o => (o.id === s.id ? t : o)), w.needs).short);
    }
    assert.equal(m?.closes ?? 0, top); if (m) { found++; assert.equal(before - coverage(applyMove(w.shifts, m), w.needs).short, m.closes); assert.equal(m.to.end - m.to.start, m.from.end - m.from.start); }
  }
  assert.ok(found > 40, `${found}`);
});
test('plan: hours never change, every ask helps, nobody is double booked, rest is kept', () => {
  for (let i = 0; i < 60; i++) {
    const w = randomWeek(), p = plan(w.shifts, w.needs); let short = coverage(w.shifts, w.needs).short;
    for (const m of p.moves) short -= m.closes;
    assert.equal(short, p.left.short); assert.equal(p.left.booked, coverage(w.shifts, w.needs).booked); assert.equal(new Set(p.moves.map(m => m.id)).size, p.moves.length);
    for (const m of p.moves) { const me = p.shifts.find(s => s.id === m.id); for (const o of p.shifts) if (o.id !== m.id && o.name === me.name) assert.ok(!overlaps(me, o)); }
  }
});
test('rest: a slide that would leave less than 11 hours overnight is refused', () => {
  const shifts = S('A, Mon, 12:00, 20:00\nA, Tue, 09:00, 17:00'), need = N('Mon, 20:00, 23:00, 1');
  assert.equal(bestMove(shifts, need, { rest: 0 }).to.end, 1380); assert.equal(bestMove(shifts, need, DEFAULTS).to.end, 1320);
});
test('a "can\'t" locks that shift and the plan finds someone else', () => {
  const shifts = S('A, Mon, 09:00, 13:00\nB, Mon, 09:00, 13:00'), need = N('Mon, 09:00, 17:00, 1'), first = bestMove(shifts, need);
  const next = bestMove(shifts, need, { locked: [first.id] }); assert.notEqual(next.id, first.id); assert.equal(bestMove(shifts, need, { locked: [0, 1] }), null);
});
test('example week: starts short, and the plan closes gaps with the same hours', () => {
  const shifts = S(EXAMPLE.shifts), needs = N(EXAMPLE.needs), a = coverage(shifts, needs), p = plan(shifts, needs); console.log('example', hours(a.short), 'short, then', hours(p.left.short), 'after', p.moves.length, 'asks', p.left.gaps.map(g => clock(g.start) + '-' + clock(g.end) + ' d' + Math.floor(g.start / 1440)).join(' '));
  assert.ok(a.short > 0 && p.left.short < a.short && p.left.booked === a.booked);
});
test('export: round trip, and names cannot run as spreadsheet formulas', () => {
  const shifts = S(EXAMPLE.shifts), again = S(toCsv(shifts)); assert.equal(again.length, shifts.length); assert.equal(coverage(again, N(EXAMPLE.needs)).short, coverage(shifts, N(EXAMPLE.needs)).short);
  assert.match(toCsv([{ name: '=HYPERLINK(1)', start: 540, end: 600 }]), /\n'=HYPERLINK/); assert.match(askText({ name: 'Ravi', from: { start: 720, end: 900 }, to: { start: 840, end: 1020 }, closes: 120 }), /Monday instead of 12:00 to 15:00\? Same hours\. It covers 2 h/);
});
test('400 shifts plan in under two seconds', () => { const shifts = Array.from({ length: 400 }, (_, i) => { const start = (i % 7) * 1440 + 360 + (i * 37 % 40) * 15; return { id: i, name: 'P' + i, start, end: start + 480 }; }); const t = performance.now(); plan(shifts, N('Every day, 06:00, 23:00, 45')); assert.ok(performance.now() - t < 2000, `${performance.now() - t}`); });
