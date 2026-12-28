// How it's built: a rendered film with a sharp still at every stop.
const FILM = false;            // film.mp4 is ready
const FPS = 24, STEP = 44;     // frames from one stop to the next
const S = [
 ["How it's built", 'Two things in this living room look impossible. Both can be built.'],
 ['Solid stone is too heavy', 'Granite this size puts 11 tonnes on each square metre of floor. Homes are designed for about 0.2 tonnes.', '36', 't', 'Solid granite, estimated'],
 ['Stone that froze as foam', 'Pumice is volcanic rock full of gas bubbles. The same boulder would weigh a quarter as much.', '0.64', 't/m³', 'Pumice. Granite is 2.65'],
 ['Only the skin is stone', 'Whole, it would still weigh 8.7 tonnes. With the backs sawn off and the faces hung on a steel frame, it comes to about 2.6.', '2.6', 't', 'Estimated stone and frame'],
 ['Thirty-five stones, one frame', 'Masons choose each stone to match the model, then trim its edges by hand until it fits its neighbour.', '35', '', 'Stones, 51 kg on average'],
 ['Held by pins, not glue', 'Stone this thick is past the usual limit for glue. Stainless pins enter the back, and slotted brackets set each stone in line.', '90', 'mm', 'Average stone thickness. Glued stone usually stops at 67 mm'],
 ['The weight goes down', 'Pins pass the load to the frame, and the frame to the slab. A stay at the top braces it against earthquakes.'],
 ['The joints hide in the cracks', 'Seams follow the lines where rock would split. Korean masons call this kind of fitting geurengi.', '4', 'mm', 'Joint between stones'],
 ['The wall is a machine', '78 cabinets hang on one frame. Each is thinner than a hand is wide.', '40', 'mm', 'Cabinet depth'],
 ['Five layers, 140 mm', 'Wall, brackets, rails, cabinets, modules. The rails are levelled, so the screen stays flat even where the wall is not.', '140', 'mm', 'Wall face to screen face'],
 ['It has to breathe', 'Cool air enters beside the screen, rises behind it and leaves through the ceiling.', '2.9', 'kW', 'Average heat from this wall'],
 ['Repaired from the front', 'A magnetic tool pulls out one module. The wall behind it is never opened.', '0.19', 'kg', 'One module, 300 × 112.5 mm'],
 ['All you see is rock and light', 'The steel, the cables and the joints are still there. They are only out of sight.'],
];
const TAGS = {"5": [["Pins",57.8,39.2,16],["Threaded rod",70,47,20],["Slotted bracket",84.1,27,12],["Steel ring",83.4,10,5]], "9": [["Structural wall",39.8,19,4],["Brackets and anchors",47.3,21.8,14],["Rails, 100 mm",53,18.2,4],["Cabinets, 40 mm",61.8,17,8.5],["Modules",74,19,5]]};
const PHONE_X = { 0: 74, 1: 74, 3: 76, 4: 74, 6: 74, 7: 74, 12: 92 }; // tall screens: which part of the picture to keep
const $ = id => document.getElementById(id), film = $('film'), v = $('v'), last = S.length - 1;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const imgs = S.map((s, i) => { const m = new Image(); m.alt = ''; m.dataset.src = `s${String(i).padStart(2, '0')}.jpg`; const f = PHONE_X[i]; if (f) m.style.setProperty('--fx', f + '%'); film.append(m); return m; });
const load = i => { const m = imgs[i]; if (m && !m.src) m.src = m.dataset.src; };
let at = 0, goal = 0, raf = 0, shown = -1;
const T = p => (Math.min(p * STEP, last * STEP - 1) + .5) / FPS;

function copy(i) {
  if (i === shown) return; shown = i; const [h, p, n, u, c] = S[i];
  $('h').textContent = h; $('p').textContent = p; $('num').replaceChildren(); $('cap').textContent = c || '';
  if (n) { $('num').append(n); if (u) { const e = document.createElement('small'); e.textContent = u; $('num').append(e); } }
  $('back').disabled = i === 0; $('next').textContent = i === last ? 'Replay' : 'Next';
}
function tags(i) {
  $('labels').replaceChildren(); $('veil').className = i === 2 || i === last ? 'deep' : ''; const r = innerWidth / innerHeight, k = 16 / 9;
  for (const [t, x, y, up = 0] of TAGS[i] || []) { // same cover fit as the picture
    const w = r > k ? innerWidth : innerHeight * k, h = r > k ? innerWidth / k : innerHeight, e = document.createElement('span'), l = up / 100 * h;
    e.textContent = t; e.style.setProperty('--up', l + 'px'); $('labels').append(e); e.style.transform = `translate(${x / 100 * w - (w - innerWidth) * .62 - 3}px,${y / 100 * h - (h - innerHeight) / 2 - l - e.offsetHeight / 2}px)`;
  }
}
function rest(i) {               // arrive: the sharp still fades in over the last film frame
  cancelAnimationFrame(raf); at = goal = i; v.pause(); $('scrub').value = i; copy(i); load(i); load(i + 1); load(i - 1);
  const show = () => { if (goal !== i || at !== i) return; imgs.forEach((m, k) => m.classList.toggle('on', k === i)); film.classList.remove('run'); tags(i); $('labels').style.opacity = 1; };
  imgs[i].decode().then(show, show); if (!imgs[i].complete) imgs[i].onload = show;
}
function go(to) {
  to = Math.max(0, Math.min(last, to)); cancelAnimationFrame(raf); $('labels').style.opacity = 0;
  if (!FILM || calm || v.readyState < 2 || Math.abs(to - at) > 1.01) return rest(to);
  goal = to; const from = at, dir = Math.sign(to - from), t0 = performance.now(); if (!dir) return rest(to);
  film.classList.add('run');
  const start = () => {
    if (dir > 0) v.play().catch(() => rest(to));
    const tick = now => {
      at = dir > 0 ? Math.max(from, (v.currentTime * FPS - .5) / STEP) : Math.max(to, from - (now - t0) / 1000 * FPS * 1.35 / STEP);
      if (dir < 0 && !v.seeking) v.currentTime = T(at);
      $('scrub').value = at; copy(Math.round(at));
      if (dir > 0 ? at >= to - .012 || v.ended : at <= to) return rest(to);
      raf = requestAnimationFrame(tick);
    }; raf = requestAnimationFrame(tick);
  };
  if (Math.abs(v.currentTime - T(from)) > .06) { v.currentTime = T(from); v.addEventListener('seeked', start, { once: true }); } else start();
}
const next = () => go(goal >= last ? 0 : Math.floor(goal + 1.001)), back = () => go(Math.ceil(goal - 1.001));
$('next').onclick = next; $('back').onclick = back;
$('scrub').oninput = e => {
  const p = +e.target.value; cancelAnimationFrame(raf); if (!FILM) return rest(Math.round(p));
  v.pause(); at = goal = p; $('labels').style.opacity = 0; film.classList.add('run'); copy(Math.round(p)); if (!v.seeking) v.currentTime = T(p);
};
v.addEventListener('seeked', () => { if (film.classList.contains('run') && v.paused && Math.abs(v.currentTime - T(at)) > .03 && !raf) v.currentTime = T(at); });
$('scrub').onchange = () => { if (Math.abs(at - Math.round(at)) < .06) rest(Math.round(at)); else if (!v.seeking) v.currentTime = T(at); else v.addEventListener('seeked', () => { v.currentTime = T(at); }, { once: true }); };
addEventListener('keydown', e => {
  if (e.target === $('scrub')) return;
  if (['ArrowRight', 'PageDown', ' '].includes(e.key) && !(e.key === ' ' && e.target.tagName === 'BUTTON')) { e.preventDefault(); next(); }
  if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); back(); }
});
addEventListener('resize', () => tags(shown));
if (FILM) v.src = 'film.mp4'; else v.remove();
rest(0);
window.__built = { jump: rest, state: () => ({ at, goal, t: v.currentTime, shown }) };
// the other pictures follow one by one, so a jump finds its picture ready
addEventListener('load', async () => { for (let i = 2; i <= last; i++) { load(i); const m = imgs[i]; if (!m.complete) await new Promise(r => { m.addEventListener('load', r, { once: true }); m.addEventListener('error', r, { once: true }); }); } });
