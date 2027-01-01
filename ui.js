import { DAYS, DAY_NAMES, parseShifts, parseNeeds, coverage, bestMove, applyMove, askText, toCsv, clock, hours, when, EXAMPLE } from './core.js';
const $ = id => document.getElementById(id);
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const state = { base: [], needs: [], agreed: [], declined: [], start: 0, bad: false };
const nodes = new Map();

const current = () => state.agreed.reduce(applyMove, state.base);
const options = () => ({ reach: +$('reach').value, rest: +$('rest').value, locked: [...state.agreed.map(m => m.id), ...state.declined] });
const longHours = m => hours(m).replace(/ h\b/, m >= 60 && m < 120 ? ' hour' : ' hours').replace(/ min$/, ' minutes');

function read() {
  const s = parseShifts($('shifts').value), n = parseNeeds($('needs').value);
  for (const [box, list, r] of [['shifts', 'shift-errors', s], ['needs', 'need-errors', n]]) {
    $(box).setAttribute('aria-invalid', String(r.errors.length > 0));
    $(list).replaceChildren(...r.errors.slice(0, 5).map(e => make('li', '', e.line ? `Line ${e.line}: ${e.message}` : e.message)));
  }
  Object.assign(state, { base: s.shifts.slice(0, 400), needs: n.needs, agreed: [], declined: [], bad: s.errors.length + n.errors.length > 0 });
  state.start = coverage(state.base, state.needs).short;
  nodes.forEach(e => e.remove()); nodes.clear(); $('days').replaceChildren();
  draw();
}

function headline(now, move) {
  let h, l;
  if (!state.base.length && !state.needs.length) { h = 'Paste a rota to find its holes.'; l = 'Add who works when and how many people you need. Or load the example to see it work.'; }
  else if (!state.needs.length) { h = 'How many people do you need?'; l = 'Add at least one line, like Mon-Fri, 09:00, 17:00, 2.'; }
  else if (!now.short) { h = state.agreed.length ? 'Every hour is covered.' : 'This week has no holes.'; l = state.agreed.length ? `${state.agreed.length === 1 ? 'One person' : `${state.agreed.length} changes`} closed ${longHours(state.start)}, and the paid hours stayed at ${longHours(now.booked)}.` : `All ${longHours(now.required)} you need are covered.`; }
  else { h = `This week is short ${longHours(now.short)}.`; l = state.agreed.length ? `It was ${longHours(state.start)}. ${state.agreed.length === 1 ? 'One agreed change' : `${state.agreed.length} agreed changes`} so far, and the paid time is still ${longHours(now.booked)}.` : `${now.gaps.length === 1 ? 'There is one hole' : `There are ${now.gaps.length} holes`} in the rota. ${move ? 'Moving shifts can close some of that time, with no extra paid hours.' : 'Moving shifts would not close that time.'}`; }
  if (state.bad) l += ' Lines with a mistake are left out until you fix them.';
  if ($('headline').textContent !== h) $('headline').textContent = h; $('lede').textContent = l;
}

function ask(now, move) {
  const box = $('ask'), text = make('div'), row = make('p', 'row'), button = (label, cls, fn) => { const b = make('button', cls, label); b.type = 'button'; b.addEventListener('click', fn); row.append(b); return b; };
  box.hidden = !state.base.length || !state.needs.length; box.replaceChildren(text, row);
  if (move) {
    text.append(make('h2', '', `Ask ${move.name} to work ${clock(move.to.start)}\u00a0to\u00a0${clock(move.to.end)} on ${DAY_NAMES[Math.floor(move.to.start / 1440) % 7]}`), make('blockquote', '', askText(move)));
    button('Said yes', 'yes', () => { state.agreed.push(move); draw('yes'); });
    button('Said no', 'quiet', () => { state.declined.push(move.id); draw('no'); });
    button('Copy message', 'quiet', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(askText(move)); b.textContent = 'Message copied'; } catch { const r = document.createRange(); r.selectNodeContents(text.querySelector('blockquote')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Press Ctrl+C to copy'; } });
  } else if (now.short) {
    text.append(make('h2', '', `Moving shifts can't close ${state.agreed.length ? 'the last' : 'these'} ${longHours(now.short)}`), make('p', '', state.declined.length ? 'Nobody left to ask can close these. They need extra cover:' : 'These need extra cover:'));
    const ul = make('ul'); for (const g of now.gaps.slice(0, 6)) ul.append(make('li', '', `${when(g)}, ${g.people} ${g.people === 1 ? 'person' : 'people'}`)); if (now.gaps.length > 6) ul.append(make('li', '', `and ${now.gaps.length - 6} more on the board`)); text.append(ul);
  } else text.append(make('h2', '', 'The rota is ready'), make('p', '', state.agreed.length ? 'Download it with the agreed changes in place.' : 'Nobody needs to move.'));
  if (!move || state.agreed.length) button('Download rota', move ? 'quiet' : '', download);
  if (state.agreed.length + state.declined.length) button('Undo', 'quiet', undo);
}
const history = [];
function undo() { const last = history.pop(); if (last === 'no') state.declined.pop(); else state.agreed.pop(); draw('undo'); }
function download() { const a = make('a'); a.href = URL.createObjectURL(new Blob([toCsv(current())], { type: 'text/csv' })); a.download = 'rota.csv'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

// Each shift keeps its own element, so an agreed change is seen sliding into the hole.
function board(shifts, now, move) {
  const parts = []; // one part per day a shift touches
  for (const s of shifts) for (let d = Math.floor(s.start / 1440); d * 1440 < s.end; d++) parts.push({ s, key: `${s.id}:${d - Math.floor(s.start / 1440)}`, day: d % 7, a: Math.max(s.start - d * 1440, 0), b: Math.min(s.end - d * 1440, 1440) });
  const gaps = now.gaps.flatMap(g => [{ day: Math.floor(g.start / 1440), a: g.start % 1440, b: g.end - Math.floor(g.start / 1440) * 1440, people: g.people }]);
  const times = [...parts, ...gaps].flatMap(p => [p.a, p.b]); for (const n of state.needs) times.push(n.start % 1440, Math.min(1440, n.end - Math.floor(n.start / 1440) * 1440), ...(n.end > (Math.floor(n.start / 1440) + 1) * 1440 ? [0] : []));
  if (move) times.push(move.to.start % 1440, Math.min(1440, move.to.end - Math.floor(move.to.start / 1440) * 1440));
  let lo = Math.floor(Math.min(480, ...times) / 60) * 60, hi = Math.ceil(Math.max(1080, ...times) / 60) * 60;
  const x = m => `${(100 * (m - lo) / (hi - lo)).toFixed(3)}%`, every = (hi - lo) / 120 > Math.max(3, $('board').clientWidth / 90) ? 240 : 120;
  $('hours').replaceChildren(...Array.from({ length: Math.floor((hi - lo) / every) + 1 }, (_, i) => lo + i * every).map(m => { const e = make('span', '', m === 1440 ? '24:00' : clock(m)); e.style.left = x(m); return e; }));
  if (!$('days').children.length) $('days').append(...DAYS.map(d => { const row = make('div', 'day'); row.append(make('b', '', d), make('div', 'track')); return row; }));
  const seen = new Set(), used = new Set([...parts.map(p => p.day), ...gaps.map(g => g.day)]);
  DAYS.forEach((d, i) => {
    const row = $('days').children[i], track = row.lastChild, lanes = [];
    row.hidden = !used.has(i) && i > 4; track.style.setProperty('--hour', `${100 * 60 / (hi - lo)}%`);
    track.querySelectorAll('.gap,.ghost,.sr').forEach(e => e.remove());
    const lane = (a, b) => { let n = lanes.findIndex(l => l.every(([c, e]) => b <= c || a >= e)); if (n < 0) n = lanes.push([]) - 1; lanes[n].push([a, b]); return n; };
    const place = (e, a, b, n) => { e.style.left = x(a); e.style.width = `calc(${(100 * (b - a) / (hi - lo)).toFixed(3)}% - 2px)`; e.style.top = `${n * 2}rem`; };
    for (const p of parts.filter(p => p.day === i).sort((p, q) => p.a - q.a || q.b - p.b)) {
      let e = nodes.get(p.key); if (!e) nodes.set(p.key, e = make('div', 'bar', p.s.name)); if (e.parentNode !== track) track.append(e);
      const range = when(p.s); e.title = `${p.s.name}, ${range}`; seen.add(p.key);
      e.classList.toggle('moved', state.agreed.some(m => m.id === p.s.id)); e.classList.toggle('asked', move?.id === p.s.id); place(e, p.a, p.b, lane(p.a, p.b));
    }
    for (const g of gaps.filter(g => g.day === i)) { const e = make('div', 'gap'); e.append(make('span', '', (g.b - g.a) / (hi - lo) * $('days').clientWidth < 76 ? `${g.people}` : `${g.people} short`)); e.title = `${g.people} short, ${clock(g.a)} to ${clock(g.b)}`; place(e, g.a, g.b, lane(g.a, g.b)); track.append(e); }
    if (move && Math.floor(move.to.start / 1440) === i) { const own = nodes.get(`${move.id}:0`), e = make('div', 'ghost'), a = move.to.start % 1440; place(e, a, Math.min(1440, a + move.to.end - move.to.start), 0); e.style.top = own?.style.top ?? '0'; track.append(e); }
    track.style.height = `${Math.max(1, lanes.length) * 2}rem`;
    const say = gaps.filter(g => g.day === i).map(g => `${g.people} short from ${clock(g.a)} to ${clock(g.b)}`).join(', ');
    track.append(make('span', 'sr', `${parts.filter(p => p.day === i).map(p => `${p.s.name} ${clock(p.a)} to ${p.b === 1440 ? '24:00' : clock(p.b)}`).join(', ') || 'Nobody on shift'}. ${say || 'No gaps'}.`));
  });
  for (const [k, e] of nodes) if (!seen.has(k)) { e.remove(); nodes.delete(k); }
}

function draw(action) {
  if (action === 'yes' || action === 'no') history.push(action); else if (!action) history.length = 0;
  const shifts = current(), now = coverage(shifts, state.needs), move = now.short ? bestMove(shifts, state.needs, options()) : null;
  headline(now, move); ask(now, move); board(shifts, now, move);
  if (action && action !== 'resize') ($('ask').querySelector('button') ?? $('headline')).focus({ preventScroll: true });
  window.__shiftGap = { state, now, move };
}

addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => draw('resize'), 200); });
let wait; for (const id of ['shifts', 'needs']) $(id).addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(read, 250); });
for (const id of ['reach', 'rest']) $(id).addEventListener('change', () => { state.agreed = []; state.declined = []; draw(); });
const load = e => { $('shifts').value = e.shifts; $('needs').value = e.needs; read(); };
$('example').addEventListener('click', () => { load(EXAMPLE); scrollTo({ top: 0 }); });
$('clear').addEventListener('click', () => { load({ shifts: '', needs: $('needs').value }); $('shifts').focus(); });
load(EXAMPLE);
