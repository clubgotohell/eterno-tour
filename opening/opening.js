/* Client story opening.
   One number t (0 to 19) describes the whole piece. draw(t) paints any moment, so every step also runs backwards.
   For the main site: window.opening.next(), .prev(), .go(n), and the event "opening:end" when Next is pressed on the last step.
   To use the final building, replace building.jpg (16:9, same framing) or pass a <video> to opening.setBuilding(el). */
{
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const seg = (x, a, b) => clamp((x - a) / (b - a));
const out = k => 1 - (1 - k) ** 4, inn = k => k ** 3, io = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
const rnd = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LAST = 19;
// seconds from step i to step i+1
const DUR = [1.5, 2.9, 1.7, 1.6, 1.5, 1.4, 1.9, 1.3, 1.3, 1.5, 1.5, 2.8, 2.4, 2.4, 2.4, 2.4, 2.4, 2.2, 3.8];

for (const el of $$('[data-s]')) {
  let n = 0; const text = el.textContent; el.setAttribute('aria-label', text);
  el.innerHTML = text.split(' ').map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<span class="c" style="--i:${n++}">${c}</span>`).join('')}</span>`).join(' ');
}
const chars = q => $$(q + ' .c');
const PLACES = ['Hannam', 'Itaewon', 'Seongsu', 'Yeonnam', 'Apgujeong', 'Samcheong', 'Banpo', 'Cheongdam', 'Jamsil', 'Yeouido'];
$('#dist').innerHTML = PLACES.map(p => `<span>${p}</span>`).join('');
const FLASH = [['K-food', 800, 125], ['K-pop', 200, 125], ['K-fashion', 700, 75], ['K-art', 900, 125], ['K-culture', 300, 115]];

const secs = [...Array(20)].map((_, i) => $('#s' + i));
const el = {}; for (const id of ['night', 'cv', 'wall', 'flash', 'lit', 'glow', 'gym', 'fit', 'rule', 'start', 'art', 'nat', 'fut', 'ui', 'script', 'sp']) el[id] = $('#' + id);
const set = {}; for (const [k, q] of Object.entries({ s0: '#s0', s1: '#s1', home: '#home2', snd: '#snd', nat: '#nat', fut: '#fut', five: '#s6', eq: '#eq', gym: '#gym', smart: '#smart' })) set[k] = chars(q);
const lines = $$('#lines i'), walls = $$('#wall div'), dist = $$('#dist span');
const lux = [...document.querySelectorAll('.lux div')];
const sub = secs.map(s => s.querySelector('.sub')), why = $$('#why h2');

let W = 0, H = 0, tall = false, fitSize = [0, 0], rows = null, img = null, imgW = 1, imgH = 1, box = [];
const ctx = el.cv.getContext('2d');

function widthAt(node, css) { // text width at 100px
  const p = document.createElement('span'); p.textContent = node.textContent ?? node;
  p.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;letter-spacing:-.035em;font-size:100px;' + css;
  document.body.append(p); const w = p.getBoundingClientRect().width; p.remove(); return w;
}
function layout() {
  W = innerWidth; H = innerHeight; tall = H > W;
  const d = Math.min(devicePixelRatio || 1, 2, 2560 / W); el.cv.width = W * d; el.cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); el.cv._d = d;
  const gut = Math.max(W * .034, 20), full = W - gut * 2;
  // four rows, each set to the full width, then scaled together to fit the height
  const f = walls.map(n => full / widthAt(n, n.getAttribute('style').replace(/font-size[^;]*;?|transform[^;]*;?|opacity[^;]*;?/g, '')) * 100);
  const room = el.wall.clientHeight, need = f.reduce((a, b) => a + b * .86, 0), k = Math.min(1, room / need);
  walls.forEach((n, i) => { n.style.fontSize = f[i] + 'px'; n._k = k; n.style.height = f[i] * .8 * k + 'px'; });
  FLASH.forEach(q => q[3] = Math.min(full / widthAt(q[0], `font-weight:${q[1]};font-stretch:${q[2]}%`) * 100, H * .8));
  fitSize = [full / widthAt('Dressing room', 'font-weight:300;font-stretch:125%') * 100, H * .4];
  if (rows) {
    // the five requests stacked as one block, on the side where the building stands
    const gap = [.13, .13, .13, .13, 0], unit = rows.rows.reduce((a, r, i) => a + (.729 + gap[i] + .035) * 1000 / r.w, 0);
    const bw = tall ? full : Math.min(W * .6, H * .84 / unit), x = tall ? gut : W - gut - bw; let y = (H - bw * unit) / 2 * (tall ? .7 : 1);
    box = rows.rows.map((r, i) => { const s = bw / r.w; y += .729 * 1000 * s; const b = { x, y, s, p: r.p }; y += (gap[i] + .035) * 1000 * s; return b; });
    // each reason also has a large position, crossing its trait
    box.forEach((b, i) => { const w = rows.rows[i].w, hs = Math.min(W * (tall ? .93 : .9) / w, H * .42 / 729); b.hs = hs; b.hx = W - gut - w * hs; b.hy = H * .5 + 729 * hs * .5 + H * .06;
      const hw = why[i].offsetWidth / 100, fs = Math.min(W * (tall ? .8 : .62) / hw, H * .36); b.ws = fs / 100; b.wx = gut; b.wy = b.hy - 729 * hs - fs * .72; b.rs = Math.min(W * .034, (b.x - gut * 1.8) / 6.6) / 100; b.ry = b.y - 100 * b.rs * .86; });
    // find a stroke near the middle of the third row to travel through
    const h = box[2], yy = -260; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); let best = null, a = null;
    for (let q = 0; q <= rows.rows[2].w; q += 4) { const ink = ctx.isPointInPath(h.p, q, yy);
      if (ink && a === null) a = q; if (!ink && a !== null) { const c = (a + q) / 2, w = q - a; const score = Math.abs(c - rows.rows[2].w * .42) - w; if (w > 90 && w < 320 && (!best || score < best.score)) best = { c, w, score }; a = null; } }
    ctx.restore(); best ||= { c: 120, w: 160 };
    box.ax = h.x + best.c * h.s; box.ay = h.y + yy * h.s; box.max = W / (best.w * h.s) * 1.25;
  }
}
const FX = .5; // where the building sits in the picture, used when the frame is cropped
function cover(z = 1) {
  const s = Math.max(W / imgW, H / imgH) * z, w = imgW * s, h = imgH * s;
  ctx.drawImage(img, clamp(W * (tall ? .5 : FX) - w * FX, W - w, 0), (H - h) * .5, w, h);
}
function paint(t) {
  const z = seg(t, 18, 19), on = t > 12 && rows && img; el.cv.style.visibility = on ? 'visible' : 'hidden';
  why.forEach(h => h.style.visibility = 'hidden'); if (!on) return;
  ctx.clearRect(0, 0, W, H);
  const zoom = mix(1.1, 1, io(z)), s = Math.exp(Math.log(box.max) * io(clamp(z * 1.12)));
  if (z > .9) cover(zoom);
  else {
    // the building comes up behind the words, a little with every reason
    ctx.globalAlpha = .3 * seg(t, 12.3, 18); cover(zoom); ctx.globalAlpha = 1;
    const m = io(clamp(z * 1.5)), cx = mix(box.ax, W / 2, m), cy = mix(box.ay, H / 2, m), d = el.cv._d, all = seg(t, 17, 18);
    box.forEach((b, i) => {
      const e = seg(t, 12 + i, 13 + i), x = seg(t, 13 + i, 14 + i), k = out(seg(e, .5, .95)), go = io(seg(x, 0, .42)), back = i === 4 ? 1 : io(seg(all, .2 + i * .1, .6 + i * .1));
      const S = mix(b.hs, b.s, go), X = mix(b.hx, b.x, go) + (1 - k) * W * 1.05, Y = mix(b.hy, b.y, go), A = i === 4 ? 1 : Math.max(1 - seg(x, .22, .42), back);
      // the trait lands first, the place crosses it, then both take their row
      const h = why[i], n = seg(e, .3, .55), a = n * (i === 4 ? 1 : Math.max(1 - seg(x, .2, .4), back)) * (1 - seg(z, 0, .22)) * (tall ? 1 - seg(x, .1, .4) : 1);
      if (a) { const f = mix(b.ws, b.rs, go); h.style.visibility = 'visible'; h.style.opacity = a; h.style.transform = `translate(${b.wx}px,${mix(b.wy, b.ry, go)}px) scale(${f})`; h.style.clipPath = `inset(-10% ${100 - io(n) * 106}% -25% -5%)`; }
      if (!k || !A) return;
      ctx.save(); ctx.globalAlpha = A; ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(X - box.ax, Y - box.ay); ctx.scale(S, S);
      ctx.clip(b.p); ctx.setTransform(d, 0, 0, d, 0, 0); cover(zoom);
      const lift = 1 - seg(z, 0, .6); if (lift) { ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(150,96,84,${.62 * lift})`; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    });
  }
  const g = seg(z, .72, 1); if (g) { const q = ctx.createLinearGradient(0, 0, tall ? 0 : W * .5, tall ? H : 0); q.addColorStop(tall ? .3 : 0, `rgba(21,16,20,${(tall ? 0 : .66) * g})`); q.addColorStop(1, `rgba(21,16,20,${(tall ? .7 : 0) * g})`); ctx.fillStyle = q; ctx.fillRect(0, 0, W, H); }
}

let px = null, py = 0;
addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; wake(); });

function draw(t, now) {
  const T = calm ? 0 : now / 1000;
  document.body.style.color = t > 6.45 ? '#dde1e4' : '#15181a';
  el.night.style.opacity = io(seg(t, 6.2, 6.62));
  secs.forEach((s, i) => {
    const a = i ? t - i + 1 : 1, x = clamp(t - i), show = a > 0 && x < 1; s.style.visibility = show ? 'visible' : 'hidden'; if (!show) return;
    const e = clamp((a - .3) / .7), o = seg(x, 0, .34);
    s.style.opacity = 1 - io(o);
    if (sub[i]) { const late = i > 12 ? seg(e, .82, 1) : seg(e, .6, 1); sub[i].style.opacity = late; if (i === 7) lux.forEach((d, n) => { const k = seg(e, .5 + n * .14, .72 + n * .14); d.style.opacity = k; d.style.transform = `translateY(${(1 - k) * 16}px)`; }); }
    ({
      0() { set.s0.forEach((c, n) => { const k = inn(seg(x, n * .012, .3 + n * .012)); c.style.transform = `translateX(${-k * W}px)`; }); },
      1() { // arrives like a flight: far apart, then landing
        set.s1.forEach((c, n) => { const k = out(seg(e, (n % 15) * .018, .7 + (n % 15) * .018)); c.style.transform = `translateX(${(1 - k) * W * (1 + (n % 15) * .09)}px)`; }); },
      2() { // a burst of words, then the line
        const q = seg(e, 0, .5) * FLASH.length, n = Math.min(FLASH.length - 1, q | 0), f = FLASH[n], on = q < FLASH.length && e > 0 && !calm;
        el.flash.style.opacity = on ? 1 : 0; if (on) { el.flash.textContent = f[0]; el.flash.style.cssText += `;font-weight:${f[1]};font-stretch:${f[2]}%;font-size:${f[3] * (.94 + .06 * (q - n))}px`; }
        s.querySelector('h2').style.opacity = seg(e, .52, .66);
        set.home.forEach((c, n) => { const v = out(seg(e, .6 + n * .014, .82 + n * .014)); c.style.fontVariationSettings = `"wght" ${mix(200, 500, v)},"wdth" ${mix(75, 115, v)}`; c.style.opacity = seg(e, .6 + n * .014, .66 + n * .014); }); },
      3() { const k = io(seg(e, 0, .6)); el.art.style.clipPath = `inset(-20% ${100 - k * 104}% -20% -4%)`;
        set.snd.forEach((c, n) => { const v = seg(e, .4 + n * .02, .62 + n * .02), a = (1 - seg(e, .5, 1)) * .3 + .018; c.style.opacity = v; c.style.transform = `translateY(${Math.sin(T * 3.2 - n * .55) * a}em)`; }); },
      4() { walls.forEach((w, j) => { const k = out(seg(e, j * .13, .5 + j * .13)), y = 1 - inn(seg(x, j * .03, .24 + j * .03)); w.style.transform = `scaleY(${w._k * k * y})`; }); s.style.opacity = 1 - seg(x, .3, .34); },
      5() { const k = out(e);
        set.nat.forEach((c, n) => { c.style.opacity = seg(e, n * .05, .4 + n * .05); c.style.fontVariationSettings = `"wght" ${460 + 170 * Math.sin(T * .8 + n * .9)},"wdth" ${100 + 14 * Math.sin(T * .6 + n * 1.7)}`; c.style.transform = `translateY(${(1 - k) * .3 + Math.sin(T * .7 + n) * .022}em) rotate(${Math.sin(T * .6 + n * 1.3) * 2.2}deg)`; });
        set.fut.forEach((c, n) => { const v = out(seg(e, .25 + n * .05, .7 + n * .05)); c.style.opacity = v ? 1 : 0; c.style.fontVariationSettings = '"wght" 200,"wdth" 125'; c.style.transform = `translateX(${(1 - v) * .9}em)`; c.style.clipPath = `inset(-10% ${(1 - v) * 100}% -20% -8%)`; }); },
      6() { set.five.forEach((c, n) => c.style.opacity = seg(e, n * .02, .2 + n * .02));
        lines.forEach((l, n) => { l.style.top = n * 25 + '%'; l.style.transform = `scaleX(${out(seg(e, .25 + n * .1, .6 + n * .1))})`; }); },
      7() { const k = io(e), X = px === null ? W * (.5 + .27 * Math.sin(T * .55)) : px, Y = px === null ? H * (.44 + .06 * Math.sin(T * .9)) : py;
        lx = calm ? W / 2 : mix(lx, X, .07); ly = calm ? H * .44 : mix(ly, Y, .07);
        el.lit.style.setProperty('--x', lx + 'px'); el.lit.style.setProperty('--y', ly + 'px'); el.lit.style.opacity = k; el.glow.style.opacity = k; el.glow.style.transform = `translate(${lx}px,${ly}px)`; },
      8() { set.eq.forEach((c, n) => { const v = seg(e, n * .03, .35 + n * .03), beat = Math.max(0, Math.sin(T * 5.4)) ** 6, a = .5 + .5 * Math.sin(T * (3 + rnd(n) * 4) + n * 2.1), y = calm ? 1 : .72 + a * .62 + beat * .3 * rnd(n + 9);
          c.style.opacity = v ? 1 : 0; c.style.transform = `scaleY(${v * mix(1, y, out(e))})`; c.style.fontVariationSettings = `"wght" ${250 + 420 * (calm ? .3 : a)},"wdth" 100`; }); },
      9() { const rep = calm ? 1 : io(.5 - .5 * Math.cos(T * 2.2)), k = out(e), wg = mix(200, mix(480, 900, rep), k);
        set.gym.forEach(c => { c.style.fontVariationSettings = `"wght" ${wg},"wdth" 112`; }); el.gym.style.opacity = seg(e, 0, .2); el.gym.style.transform = `translateY(calc(-50% + ${mix(-.7, .1 - .12 * (1 - rep), k)}em))`; },
      10() { const k = io(seg(e, .1, .95)); el.fit.style.fontVariationSettings = `"wght" 300,"wdth" ${mix(75, 125, k)}`; if (!tall) el.fit.style.fontSize = Math.min(...fitSize) + 'px'; el.fit.style.opacity = seg(e, 0, .25);
        const real = tall ? mix(.6, 1, k) : mix(.68, 1, k) * Math.min(1, fitSize[1] / fitSize[0]); el.rule.style.transform = `scaleX(${real})`; el.rule.style.opacity = seg(e, .1, .3); },
      11() { set.smart.forEach((c, n) => { const at = .15 + .6 * rnd(n + 2), v = seg(e, at, at + .03), w = seg(e, at + .08, at + .3); c.style.color = `color-mix(in srgb,#dde1e4 ${w * 100}%,#f0694a)`; c.style.opacity = .09 + .91 * v; c.style.fontVariationSettings = `"wght" ${300 + 260 * v * (1 - w)}`; }); s.querySelector('h2').style.opacity = seg(e, 0, .1); },
      12() { let r = 0; dist.forEach((d, n) => { const keep = n === 4 || n === 7, inK = seg(e, n * .02, .16 + n * .02), off = keep ? 0 : seg(e, .4 + r * .055, .46 + r++ * .055); d.style.opacity = inK * (1 - .9 * off); d.style.color = '#dde1e4'; }); },
      19() { const h = s.querySelector('h2'), k = out(seg(e, .74, 1)); h.style.opacity = seg(e, .74, .9); h.style.clipPath = `inset(-10% ${100 - k * 110}% -20% -5%)`; }
    })[i]?.();
  });
  const st = 1 - seg(t, 0, .15); el.start.style.opacity = st; el.start.style.visibility = st ? 'visible' : 'hidden';
  paint(t);
}
let lx = innerWidth / 2, ly = innerHeight / 2;

/* ---------- moving between steps ---------- */
let t = 0, goal = 0, last = 0, force = null;
function frame(now) {
  requestAnimationFrame(frame);
  if (window.HOLD) { last = now; return; }
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (force !== null) { draw(force, now); return; }
  if (t !== goal) {
    const dir = Math.sign(goal - t), left = Math.abs(goal - t), i = clamp(dir > 0 ? Math.floor(t + 1e-6) : Math.ceil(t - 1e-6) - 1, 0, LAST - 1);
    const v = dt / DUR[i] * (left > 1.001 ? 3 : 1) * (dir < 0 ? 2 : 1); t = left <= v || calm ? goal : t + dir * v;
    if (left > 1 && Math.floor(t) !== Math.floor(t - dir * v) && dir > 0) t = Math.max(t, Math.floor(t));
  }
  draw(t, now);
}
function go(n) {
  force = null;
  if (n > LAST) { dispatchEvent(new CustomEvent('opening:end')); return; }
  goal = clamp(Math.round(n), 0, LAST); $('#bb').disabled = !goal; $('#bn').disabled = goal === LAST; el.sp.textContent = SCRIPT[goal]; sheet(); secs.forEach((s, i) => s.setAttribute('aria-hidden', i !== goal));
}
const next = () => go(goal + 1), prev = () => go(goal - 1);
function sheet() { document.body.style.setProperty('--sh', el.script.offsetHeight + 'px'); }
function script(on) { el.script.classList.toggle('on', on); document.body.classList.toggle('scripted', el.script.classList.contains('on')); sheet(); }
function full() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); }
let idle; function wake() { el.ui.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => goal && !el.script.classList.contains('on') && el.ui.classList.add('idle'), 2600); }

$('#bn').onclick = next; $('#bb').onclick = prev; el.start.onclick = next; $('#bf').onclick = full; $('#bs').onclick = () => script(); $('#sc').onclick = () => script(false);
let sx = null;
$('#stage').addEventListener('pointerdown', e => sx = e.clientX);
$('#stage').addEventListener('click', e => { if (e.target === el.start) return; const d = sx === null ? 0 : e.clientX - sx; if (Math.abs(d) > 40) return; e.clientX < W * .25 ? prev() : next(); });
$('#stage').addEventListener('pointerup', e => { const d = e.clientX - sx; if (Math.abs(d) > 40) d < 0 ? next() : prev(); });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(k) || (k === ' ' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'Home') go(0); else if (k === 'End') go(LAST); else if (e.code === 'KeyS') script(); else if (e.code === 'KeyF') full();
});
addEventListener('resize', () => { layout(); sheet(); });

window.opening = { next, prev, go, count: LAST + 1, get step() { return goal; }, seek(v) { force = v; if (v !== null) t = goal = v; }, setBuilding(m) { img = m; imgW = m.videoWidth || m.naturalWidth || m.width; imgH = m.videoHeight || m.naturalHeight || m.height; } };
go(0); wake(); layout(); requestAnimationFrame(frame);
document.fonts.load('300 40px "Mona Sans"').then(() => document.fonts.ready).then(layout);
fetch('rows.json').then(r => r.json()).then(r => { r.rows.forEach(q => q.p = new Path2D(q.d)); rows = r; layout(); });
const pic = new Image(); pic.onload = () => opening.setBuilding(pic); pic.src = 'building.jpg';
}
