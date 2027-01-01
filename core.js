// Shift Gap: coverage and ask-planner. Pure functions, no DOM, no network.
// The week is 10,080 minutes, Monday 00:00 first. A shift that ends on Monday after a Sunday night wraps round.
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const WEEK = 7 * 1440;
const STEP = 15;

export const clock = m => { const t = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
export const hours = m => { const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h} h ${r} min` : h ? `${h} h` : `${r} min`; };

function minute(text, end) {
  const m = /^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/i.exec(text);
  if (!m) throw Error(`"${text}" is not a time. Write 09:00 or 5pm.`);
  let h = +m[1]; const min = +(m[2] ?? 0), half = m[3]?.toLowerCase();
  if (half) { if (h < 1 || h > 12) throw Error(`"${text}" is not a time.`); h = h % 12 + (half === 'pm' ? 12 : 0); }
  if (min > 59 || h > 24 || (h === 24 && (min || !end))) throw Error(`"${text}" is not a time.`);
  return h * 60 + min;
}

// "Mon", "monday", "Mon-Fri", "Sat Sun", "Every day" -> day indexes
export function parseDays(text) {
  const t = text.trim().toLowerCase().replace(/\s*[-–]\s*/g, '-');
  if (/^(every ?day|daily|all)$/.test(t)) return [0, 1, 2, 3, 4, 5, 6];
  const one = w => { const i = DAYS.findIndex(d => w.length > 2 && DAY_NAMES[DAYS.indexOf(d)].toLowerCase().startsWith(w)); if (i < 0) throw Error(`"${w}" is not a day. Write Mon or Monday.`); return i; };
  const out = new Set();
  for (const part of t.split(/\s+and\s+|[\s/&+]+/).filter(Boolean)) {
    const [a, b] = part.split('-');
    if (b === undefined) { out.add(one(a)); continue; }
    for (let i = one(a), e = one(b); ; i = (i + 1) % 7) { out.add(i); if (i === e) break; }
  }
  if (!out.size) throw Error('Add a day, like Mon.');
  return [...out].sort((a, b) => a - b);
}

const rowsOf = text => String(text).split(/\r?\n/).map((line, i) => ({ line: line.trim(), n: i + 1 })).filter(r => r.line && !r.line.startsWith('#'));
const cellsOf = line => line.split(/\t|,|;/).map(c => c.trim());
const isHeader = c => /^(name|who|person|staff|day|days)$/i.test(c[0]);
function span(day, from, to) {
  const a = minute(from, false); let b = minute(to, true);
  if (b === a) throw Error('Start and end are the same time.');
  if (b < a) b += 1440; // past midnight
  return { start: day * 1440 + a, end: day * 1440 + b };
}

// Each line: name, day(s), start, end
export function parseShifts(text) {
  const shifts = [], errors = [];
  for (const { line, n } of rowsOf(text)) {
    const c = cellsOf(line);
    if (n === 1 && isHeader(c)) continue;
    try {
      if (c.length !== 4) throw Error('Needs four parts: name, day, start, end.');
      if (!c[0]) throw Error('The name is missing.');
      if (c[0].length > 40) throw Error('The name is longer than 40 letters.');
      for (const d of parseDays(c[1])) shifts.push({ id: shifts.length, name: c[0], line: n, ...span(d, c[2], c[3]) });
    } catch (e) { errors.push({ line: n, message: e.message }); }
  }
  if (shifts.length > 400) errors.push({ line: 0, message: 'Shift Gap handles up to 400 shifts a week.' });
  const byName = new Map();
  for (const s of shifts) { const k = s.name.toLowerCase(); for (const o of byName.get(k) ?? []) if (overlaps(s, o)) { errors.push({ line: s.line, message: `${s.name} is already working then (line ${o.line}).` }); break; } byName.set(k, [...(byName.get(k) ?? []), s]); }
  return { shifts, errors };
}

// Each line: day(s), start, end, people
export function parseNeeds(text) {
  const needs = [], errors = [];
  for (const { line, n } of rowsOf(text)) {
    const c = cellsOf(line);
    if (n === 1 && isHeader(c)) continue;
    try {
      if (c.length !== 4) throw Error('Needs four parts: days, start, end, people.');
      if (!/^\d{1,2}$/.test(c[3]) || +c[3] < 1 || +c[3] > 50) throw Error('People must be a whole number from 1 to 50.');
      for (const d of parseDays(c[0])) needs.push({ line: n, people: +c[3], ...span(d, c[1], c[2]) });
    } catch (e) { errors.push({ line: n, message: e.message }); }
  }
  return { needs, errors };
}

const pieces = s => (s.end <= WEEK ? [[s.start, s.end]] : [[s.start, WEEK], [0, s.end - WEEK]]);
export const overlaps = (x, y) => pieces(x).some(([a, b]) => pieces(y).some(([c, d]) => a < d && c < b));

// People needed and people on shift, for every minute. Where two needs overlap, the larger one counts.
export function tally(shifts, needs) {
  const need = new Uint16Array(WEEK), have = new Uint16Array(WEEK);
  for (const n of needs) for (const [a, b] of pieces(n)) for (let m = a; m < b; m++) if (n.people > need[m]) need[m] = n.people;
  for (const s of shifts) for (const [a, b] of pieces(s)) for (let m = a; m < b; m++) have[m] += 1;
  return { need, have };
}

export function coverage(shifts, needs) {
  const { need, have } = tally(shifts, needs), gaps = [];
  let short = 0, required = 0, spare = 0;
  for (let m = 0; m < WEEK; m++) {
    required += need[m];
    const miss = need[m] - have[m];
    if (miss > 0) {
      short += miss;
      const g = gaps.at(-1);
      if (g && g.end === m && g.people === miss && m % 1440) g.end = m + 1; else gaps.push({ start: m, end: m + 1, people: miss });
    } else spare -= miss;
  }
  return { need, have, gaps, short, required, spare, booked: shifts.reduce((t, s) => t + s.end - s.start, 0) };
}

export const DEFAULTS = { reach: 240, rest: 660, locked: [] };
// Time off between two shifts of one person, the short way round the week.
function restOk(s, others, rest) {
  for (const o of others) {
    if (overlaps(s, o)) return false;
    const after = ((o.start - s.end) % WEEK + WEEK) % WEEK, before = ((s.start - o.end) % WEEK + WEEK) % WEEK;
    const gap = Math.min(after, before);
    // A split shift on the same day stays allowed if it was split already; moving must not create a new short rest overnight.
    if (gap < rest && Math.floor(s.start / 1440) !== Math.floor(o.start / 1440)) return false;
  }
  return true;
}

// Every allowed slide of one shift, same length and same start day, with the exact change in missing minutes.
export function bestMove(shifts, needs, options = {}) {
  const { reach, rest, locked } = { ...DEFAULTS, ...options }, { need, have } = tally(shifts, needs);
  // lose[m]: minutes before m where taking one person away opens (or widens) a gap. gain[m]: where adding one person closes some.
  const lose = new Int32Array(2 * WEEK + 1), gain = new Int32Array(2 * WEEK + 1);
  for (let m = 0; m < 2 * WEEK; m++) { const w = m % WEEK; lose[m + 1] = lose[m] + (have[w] <= need[w] && need[w] > 0 ? 1 : 0); gain[m + 1] = gain[m] + (have[w] < need[w] ? 1 : 0); }
  const between = (sum, a, b) => (b <= a ? 0 : sum[b] - sum[a]);
  let best = null;
  for (const s of shifts) {
    if (locked.includes(s.id)) continue;
    const day = Math.floor(s.start / 1440) * 1440, others = shifts.filter(o => o !== s && o.name.toLowerCase() === s.name.toLowerCase());
    const first = s.start - Math.floor(Math.min(reach, s.start - day) / STEP) * STEP;
    for (let start = first; start <= s.start + reach && start < day + 1440; start += STEP) {
      if (start === s.start) continue;
      const end = start + s.end - s.start, shift = Math.abs(start - s.start);
      const removed = start > s.start ? between(lose, s.start, Math.min(start, s.end)) : between(lose, Math.max(end, s.start), s.end);
      const added = start > s.start ? between(gain, Math.max(start, s.end), end) : between(gain, start, Math.min(end, s.start));
      const closes = added - removed;
      if (closes <= 0 || (best && (closes < best.closes || (closes === best.closes && shift >= best.shift)))) continue;
      if (!restOk({ ...s, start, end }, others, rest)) continue;
      best = { id: s.id, name: s.name, from: { start: s.start, end: s.end }, to: { start, end }, closes, shift };
    }
  }
  return best;
}

export const applyMove = (shifts, move) => shifts.map(s => (s.id === move.id ? { ...s, ...move.to } : s));

// One ask at a time: the best single change, then the best one after that, until nothing helps.
export function plan(shifts, needs, options = {}, max = 12) {
  const moves = []; let now = shifts;
  const locked = [...(options.locked ?? [])];
  while (moves.length < max) {
    const move = bestMove(now, needs, { ...options, locked });
    if (!move) break;
    moves.push(move); locked.push(move.id); now = applyMove(now, move);
  }
  return { moves, shifts: now, left: coverage(now, needs) };
}

export const when = s => `${DAYS[Math.floor(s.start / 1440) % 7]} ${clock(s.start)}–${clock(s.end)}`;
export const askText = m => `Hi ${m.name}, could you work ${clock(m.to.start)} to ${clock(m.to.end)} on ${DAY_NAMES[Math.floor(m.to.start / 1440) % 7]} instead of ${clock(m.from.start)} to ${clock(m.from.end)}? Same hours. It covers ${hours(m.closes)} when we're short. No problem if you can't.`;
// A leading = + - or @ would run as a formula in a spreadsheet, so those names get a quote mark in front.
const safe = v => { const t = /^[=+\-@\t]/.test(v) ? `'${v}` : v; return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export const toCsv = shifts => ['Name,Day,Start,End', ...[...shifts].sort((a, b) => a.start - b.start || a.name.localeCompare(b.name)).map(s => [safe(s.name), DAYS[Math.floor(s.start / 1440) % 7], clock(s.start), clock(s.end)].join(','))].join('\n') + '\n';

export const EXAMPLE = {
  shifts: `Asha, Mon-Fri, 08:00, 16:00
Ravi, Mon-Fri, 08:00, 16:00
Meera, Mon Wed Fri, 12:00, 20:00
Joseph, Mon-Thu, 12:00, 20:00
Farah, Tue Thu, 11:00, 17:00
Farah, Sat, 09:00, 17:00
Imran, Fri, 10:00, 16:00
Lata, Sat, 08:00, 13:00`,
  needs: `Mon-Fri, 08:00, 20:00, 2
Sat, 09:00, 17:00, 2`,
};
