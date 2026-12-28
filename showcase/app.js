{
// Where project messages go. Leave blank until there is an address; the form then says so and sends nothing.
const CONTACT_EMAIL = '';
// The build film. To swap in a new cut, replace media/build.mp4 (and build-720.mp4 for phones).
const FILM = matchMedia('(max-width:860px)').matches ? 'media/build-720.mp4' : 'media/build.mp4';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.documentElement.classList.add('js');
// raise this (and the links in index.html) when the intro pictures change under the same names
const HERO_V = '?v=2';
const src = (i, n, sizes = '100vw') => { i.sizes = sizes; const v = n.startsWith('hero_') ? HERO_V : ''; i.srcset = `media/${n}-1280.webp${v} 1280w, media/${n}-2560.webp${v} 2560w`; i.src = `media/${n}-1280.webp${v}`; return i; };
const make = (n, alt, sizes) => { const i = new Image(); i.alt = alt; i.decoding = 'async'; return src(i, n, sizes); };
const near = (el, f, m = '900px') => { const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: m + ' 0px' }); o.observe(el); };

for (const i of $$('img[data-m]')) { i.loading = 'lazy'; src(i, i.dataset.m, i.closest('.pair,.duo,.vr') ? '(max-width:860px) 100vw, 50vw' : '100vw'); }

/* hero: the three exterior styles, one season each, on a carousel that moves every 2 seconds */
{
  const box = $('[data-hero]'), bar = $('.seasons'), S = [['spring', 'Beige and green exterior in spring', 'The house in beige siding with green shutters, in spring'], ['summer', 'Slate blue exterior in summer', 'The house in slate blue siding with white trim, in summer'], ['fall', 'White and black exterior in fall', 'The house in white siding with black windows, in fall']];
  const pics = S.map(([n, , alt], k) => { const p = document.createElement('picture'), o = document.createElement('source'), i = new Image(); o.media = '(max-width:860px)'; i.alt = alt; p.append(o, i); box.append(p); p.go = () => { if (!i.src) { o.srcset = `media/hero_${n}-phone.webp${HERO_V}`; src(i, 'hero_' + n); } return i.decode().catch(() => 0); }; if (!k) i.fetchPriority = 'high'; return p; });
  let now = -1, z = 1, t, run = !calm, seen = true;
  const btn = S.map(([, l], k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.setAttribute('aria-label', l); b.onclick = () => pick(k); bar.append(b); return b; });
  const stop = document.createElement('button'); stop.type = 'button'; stop.className = 'stop'; stop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>'; stop.onclick = () => { run = !run; mark(); next(); }; bar.append(stop);
  const pick = k => { run = false; mark(); show(k); };
  const mark = () => { bar.classList.toggle('run', run); $('path', stop).setAttribute('d', run ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'); stop.setAttribute('aria-label', run ? 'Pause the pictures' : 'Play the pictures'); };
  const next = () => { clearTimeout(t); if (run) t = setTimeout(() => seen && !document.hidden ? show((now + 1) % S.length) : next(), 2000); };
  let want = 0;
  const show = k => { want = k; pics[k].go().then(() => { if (want !== k) return; if (now !== k) { const p = pics[k]; p.classList.remove('on'); p.style.zIndex = ++z; void p.offsetWidth; p.classList.add('on'); now = k; } btn.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); next(); }); };
  // swipe on a phone
  let x0 = null;
  box.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 40) pick((want + (d < 0 ? 1 : S.length - 1)) % S.length); }, { passive: true });
  mark(); show(0); addEventListener('load', () => pics.forEach(p => p.go()));
  new IntersectionObserver(e => seen = e[0].isIntersecting).observe(box);
}

/* one day on the patio */
const DAY = [['0540', 340], ['0640', 400], ['0830', 510], ['1100', 660], ['1330', 810], ['1600', 960], ['1815', 1095], ['1945', 1185], ['2025', 1225], ['2130', 1290]];
const stack = $('[data-day]'), sun = $('#sun'), clock = $('#clock'), play = $('#play');
const frames = DAY.map(([n], k) => { const i = new Image(); i.alt = k === 7 ? 'Back patio with dining set, stone wall and fire pit at sunset' : ''; i.style.zIndex = k; i.style.opacity = k === 7 ? 1 : 0; stack.append(i); return i; });
near($('#day'), () => src(frames[7], 'tod_1945'));
let ready = false, playing = !calm, seen = false, hold = 2.2;
const label = v => { const a = Math.floor(v), t = DAY[a][1] + (DAY[Math.min(a + 1, 9)][1] - DAY[a][1]) * (v - a), m = Math.round(t / 5) * 5, h = Math.floor(m / 60); return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const show = v => { const a = Math.floor(v), f = v - a; frames.forEach((i, k) => i.style.opacity = k === a ? 1 : k === a + 1 ? f : 0); clock.value = label(v); sun.setAttribute('aria-valuetext', label(v)); };
const icon = () => { $('path', play).setAttribute('d', playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'); play.setAttribute('aria-label', playing ? 'Pause the day' : 'Play the day'); };
const loadDay = () => Promise.all(frames.map((i, k) => k === 7 ? 0 : (src(i, 'tod_' + DAY[k][0]), i.decode().catch(() => 0)))).then(() => { ready = true; show(+sun.value); });
near($('#day'), loadDay);
sun.addEventListener('input', () => { playing = false; icon(); if (ready) show(+sun.value); });
play.addEventListener('click', () => { playing = !playing; hold = 0; icon(); });
new IntersectionObserver(e => seen = e[0].isIntersecting).observe(stack);
let last = 0; const tick = t => { const dt = Math.min(.1, (t - last) / 1000); last = t; if (playing && ready && seen) { if (hold > 0) hold -= dt; else { let v = +sun.value + dt * .55; if (v >= 9) { v = 9; hold = 1.6; sun.value = 9; show(9); requestAnimationFrame(tick); setTimeout(() => { if (playing) { sun.value = 0; show(0); } }, 1500); return; } sun.value = v; show(v); } } requestAnimationFrame(tick); };
icon(); requestAnimationFrame(tick);

/* header */
const head = $('header'), bar = $('#bar'), links = $$('header nav a');
const onScroll = () => { bar.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`; };
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const spy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) for (const a of links) a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }, { rootMargin: '-45% 0px -50% 0px' });
links.forEach(a => spy.observe($(a.hash)));

/* kitchen: the picture stays, the words move */
const scr = $('[data-scrolly]');
near(scr, () => {
  const im = [['kitchen_wide', 'White kitchen seen across a glass breakfast table'], ['kitchen_range', 'Range, microwave and tiled backsplash beyond the island'], ['kitchen_sink', 'Sink wall with ivy around the window'], ['kitchen_through', 'View from the range past the island to the family room']].map(([n, a]) => { const i = make(n, a); scr.append(i); return i; });
  im[0].classList.add('on');
  const o = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { const k = $$('.step').indexOf(e.target); im.forEach((i, j) => i.classList.toggle('on', j === k)); } }, { rootMargin: '-50% 0px -49% 0px' });
  $$('.step').forEach(s => o.observe(s));
});

/* rooms */
const strip = $('#strip'), box = $('#box');
const ROOMS = [['family', 'Family room with the fireplace built-in'], ['dining', 'Dining room, looking through to the front room'], ['living', 'Front room with piano and stair'], ['master', 'Main bedroom'], ['bath_wide', 'Main bath with freestanding tub'], ['guest', 'Guest bedroom'], ['kids', "Child's bedroom"], ['foyer', 'Foyer and staircase'], ['family_back', 'Family room, looking back to the kitchen']];
for (const [n, c] of ROOMS) { const b = document.createElement('button'), i = make(n, c, '(max-width:860px) 86vw, 900px'), s = document.createElement('span'); i.loading = 'lazy'; b.type = 'button'; s.textContent = c; i.alt = ''; b.append(i, s); b.onclick = () => { const g = $('img', box); src(g, n); g.alt = c; box.showModal(); }; strip.append(b); }
$$('.arrows button').forEach(b => b.onclick = () => strip.scrollBy({ left: b.dataset.dir * (strip.firstChild.offsetWidth + 14), behavior: calm ? 'auto' : 'smooth' }));
box.onclick = () => box.close();

/* pick an option, the picture changes */
const SETS = {
  // the web tour's styles (model/exterior-styles.js); the last entry opens the tour in that style
  ext: { alt: 'Front of the house in ', start: 1, list: [
    ['ext_current', 'Beige & green', 'Beige siding, green shutters and a teal door, as the house is today.', ['#d5ccc2', '#32524f', '#2f5c5e'], 'current'],
    ['ext_mid', 'Slate blue', 'Mid-range: slate blue siding, white trim, charcoal shutters and a stained wood door.', ['#66737f', '#f0eee7', '#7a4527'], 'mid'],
    ['ext_high', 'White & black', 'High-end: white siding, black windows and garage door, a charcoal roof and a natural wood door. No shutters.', ['#efeeea', '#1c1d1f', '#946a44'], 'high']] },
  cab: { alt: 'Kitchen with cabinets in ', start: 1, list: [['cab_white', 'White', 'White, as the kitchen is today', '#F2F0E8'], ['cab_navy', 'Navy', 'Navy, #2B3F59', '#2B3F59'], ['cab_sage', 'Sage', 'Sage, #949B8B', '#949B8B'], ['cab_charcoal', 'Charcoal', 'Charcoal, #3A3D40', '#3A3D40'], ['cab_forest', 'Forest', 'Forest green, #36493F', '#36493F'], ['cab_clay', 'Clay', 'Clay, #8F6552', '#8F6552']] },
  shop: { alt: 'Bedroom with a product card for the ', start: 0, list: [['card_quilt', 'Quilt', ''], ['card_dresser', 'Dresser', ''], ['card_mirror', 'Mirror', ''], ['card_desk', 'Desk', ''], ['card_chair', 'Chair', ''], ['card_rug', 'Rug', '']] },
  pool: { alt: 'Back yard from above: ', start: 2, list: [['yard_lawn', 'Lawn today', 'The yard as it is, at 1 PM in June.'], ['yard_sun', 'Sun map', 'Average hours of direct sun from June to September, worked out for every square foot of lawn.'], ['yard_a', 'Free-form', '30 x 15 ft, with three loungers on a curved deck.'], ['yard_b', 'Lengthwise', '32 x 16 ft, turned to run along the house.'], ['yard_e', 'Classic', '30 x 16 ft, steps at one end and four loungers in the sun.']] },
  sun: { alt: 'Front room in January at ', start: 2, list: [['sun_08', '8 AM', 'Low light, early.'], ['sun_10', '10 AM', ''], ['sun_12', 'Noon', ''], ['sun_14', '2 PM', ''], ['sun_16', '4 PM', '']] },
  sea: { alt: 'Front of the house in ', start: 1, list: [['sea_spring', 'April', 'The weeping cherry in bloom.'], ['sea_summer', 'July', 'Full leaf and a green lawn.'], ['sea_winter', 'Six inches of snow', 'Snow settles on the roof, shrubs and steps.'], ['sea_holiday', 'Holiday evening', 'White lights along every gutter, on at dusk.']] }
};
for (const sec of $$('[data-swap]')) {
  const S = SETS[sec.dataset.swap], stage = $('.stage', sec), opts = $('.opts', sec), note = $('.note', sec), scale = $('.scale', sec), more = $('.more', sec), im = {};
  const get = k => im[k] ??= (() => { const [n, l] = S.list[k], i = make(n, S.alt + l.toLowerCase(), '(max-width:860px) 100vw, 66vw'); stage.append(i); return i; })();
  let now = -1;
  const pick = k => { now = k; [...opts.children].forEach((b, j) => b.setAttribute('aria-pressed', j === k)); note.textContent = S.list[k][2]; note.hidden = !S.list.some(x => x[2]); if (scale) scale.hidden = S.list[k][0] !== 'yard_sun'; if (more) more.href = '../?style=' + S.list[k][4];
    const i = get(k); const t = setTimeout(() => stage.classList.add('load'), 250);
    i.decode().catch(() => 0).then(() => { clearTimeout(t); if (now !== k) return; stage.classList.remove('load'); for (const j in im) im[j].classList.toggle('on', +j === k); }); };
  S.list.forEach(([, l, , c], k) => { const b = document.createElement('button'); b.type = 'button'; if (Array.isArray(c)) { const d = document.createElement('span'); d.className = 'dots'; d.setAttribute('aria-hidden', 'true'); c.forEach(x => { const i = document.createElement('i'); i.style.background = x; d.append(i); }); b.append(d, l); } else if (c) { b.style.setProperty('--c', c); b.setAttribute('aria-label', l); b.title = l; } else b.textContent = l; b.onclick = () => pick(k); opts.append(b); });
  near(sec, () => pick(S.start)); near(sec, () => S.list.forEach((_, k) => get(k)), '100px');
}

/* film */
const vid = $('#vid'), ch = $('#chapters'), CH = [[0, 'Woods'], [6, 'Clearing'], [12, 'Digging'], [18, 'Foundation'], [30, 'Framing'], [51, 'Roof'], [60, 'Siding'], [72, 'Finishing'], [81, 'Evening'], [90, 'Inside']];
const arm = () => { if (!vid.src) vid.src = FILM; };
near(vid, arm, '300px');
CH.forEach(([t, l]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.onclick = () => { arm(); const go = () => { vid.currentTime = t + .05; vid.play(); }; vid.readyState ? go() : vid.addEventListener('loadedmetadata', go, { once: true }); vid.readyState || vid.load(); }; ch.append(b); });
vid.addEventListener('timeupdate', () => { let k = 0; CH.forEach(([t], j) => { if (vid.currentTime >= t) k = j; }); [...ch.children].forEach((b, j) => b.setAttribute('aria-current', j === k)); });
if (!calm) { let mine = false; new IntersectionObserver(e => { if (e[0].isIntersecting) { if (vid.paused && !vid.ended && (mine || !vid.currentTime)) { arm(); mine = true; vid.play().catch(() => 0); } } else if (!vid.paused) { mine = true; vid.pause(); } else mine = false; }, { threshold: .5 }).observe(vid); }

/* tour */
$('#opentour').onclick = () => { if (matchMedia('(max-width:860px)').matches) { location.href = '../'; return; } const f = document.createElement('iframe'); f.src = '../'; f.title = 'Example house tour'; f.allow = 'fullscreen; xr-spatial-tracking'; $('#tourbox').replaceChildren(f); f.focus(); };

/* form */
$('#form').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, st = $('.status', f); let bad = null;
  for (const el of f.elements) if (el.willValidate) { const ok = el.checkValidity(); el.toggleAttribute('aria-invalid', false); if (!ok) { el.setAttribute('aria-invalid', 'true'); bad ??= el; } }
  if (bad) { st.textContent = bad.name === 'email' && bad.value ? 'That email address looks incomplete.' : 'Please fill in your name, email and a few words about the project.'; bad.focus(); return; }
  if (!CONTACT_EMAIL) { st.textContent = 'Messages are not connected yet, so nothing was sent. Please check back soon.'; return; }
  const d = Object.fromEntries(new FormData(f)); st.textContent = 'Your email app should open with the message ready to send.';
  location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Project: ' + d.type)}&body=${encodeURIComponent(`${d.about}\n\n${d.name}\n${d.email}\n${d.role}`)}`;
});

/* gentle entrances */
if (!calm) { const o = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of $$('.who h2,.who .lead,.cols article,.panel,.film .band>*,.tools h2,.duo figure,.vr>div,.how h2,.how li,.inner>*')) if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('rise'); o.observe(el); } }
}
