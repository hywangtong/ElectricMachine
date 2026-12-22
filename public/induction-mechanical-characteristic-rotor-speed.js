const get = (selector) => document.querySelector(selector);
const slider = get('#ratio');
let fan = false;
let frame;
let target = slider.valueAsNumber;

// Simplified torque relation in units of maximum torque. Both loads
// share the natural operating point at 6% slip.
const torque = (s, peak) => (2 * s * peak) / (s * s + peak * peak);
const rated = torque(0.06, 0.18);
const load = (s) => rated * (fan ? ((1 - s) / 0.94) ** 2 : 1);
const x = (t) => 272 + 438 * t;
const y = (s) => 52 + 258 * s;
function curve(id, fn) {
  const points = Array.from({ length: 301 }, (_, i) => [
    x(fn(i / 300)),
    y(i / 300),
  ]);
  get(id).setAttribute('d', 'M' + points.join('L'));
}
function draw(r) {
  const peak = 0.18 * (1 + r);
  // Only search the high-speed branch, up to the maximum torque.
  let lo = 0,
    hi = peak;
  for (let i = 0; i < 36; i++) {
    const mid = (lo + hi) / 2;
    if (torque(mid, peak) < load(mid)) lo = mid;
    else hi = mid;
  }
  const s = hi;
  curve('#current', (v) => torque(v, peak));
  get('#point').setAttribute('cx', x(load(s)));
  get('#point').setAttribute('cy', y(s));
  get('#guide').setAttribute('d', `M272 ${y(s)} H${x(load(s))}`);
  get('#contact').setAttribute(
    'd',
    r > 0 ? 'M-24 297L-36 240' : 'M-24 297V238',
  );
  get('#km').textContent = r > 0 ? 'KM 断开 · 串阻' : 'KM 闭合 · 短接';
  get('output').textContent = r.toFixed(2) + ' R₂';
  get('#speed').textContent = `0.940 → ${(1 - s).toFixed(3)} n₀`;
  get('#torque').textContent = `1.000 → ${(load(s) / rated).toFixed(3)}`;
}
function replay() {
  cancelAnimationFrame(frame);
  if (!target) return draw(0);
  const start = performance.now();
  function step(now) {
    const t = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 1
      : Math.max(0, Math.min(1, (now - start) / 1900));
    slider.value = (target * (1 - Math.cos(Math.PI * t))) / 2;
    draw(slider.valueAsNumber);
    if (t < 1) frame = requestAnimationFrame(step);
  }
  step(start);
}
function selectLoad(index) {
  fan = index === 1;
  curve('#load', load);
  get('#law').textContent = fan ? '∝ n²' : '= 常量';
  get('#note').textContent = fan
    ? '通风机降速时所需转矩减小，相同串阻下，转速降幅较小。'
    : '负载转矩不变，工作点竖直下移，转差率与转子总电阻成正比。';
}
function bind(selector, action) {
  const buttons = document.querySelectorAll(selector);
  buttons.forEach(
    (button, i) =>
      (button.onclick = () => {
        buttons.forEach((b) =>
          b.setAttribute('aria-pressed', String(b === button)),
        );
        action(i);
      }),
  );
}
bind('section button[aria-pressed]', (i) => {
  selectLoad(i);
  replay();
});
bind('aside button', (i) => {
  get('dl').hidden = i === 1;
  get('article').hidden = i === 0;
});
get('#play').onclick = () => {
  target ||= 3;
  replay();
};
slider.oninput = () => {
  target = slider.valueAsNumber;
  cancelAnimationFrame(frame);
  draw(slider.valueAsNumber);
};
for (const name of ['keydown', 'touchstart', 'touchend']) {
  slider.addEventListener(name, (e) => {
    if (
      name !== 'keydown' ||
      e.key.startsWith('Arrow') ||
      ['Home', 'End', 'PageUp', 'PageDown'].includes(e.key)
    )
      e.stopPropagation();
  });
}
document.querySelectorAll('button').forEach(
  (button) =>
    (button.onkeydown = (e) => {
      if (e.key === ' ') e.stopPropagation();
    }),
);
curve('#natural', (s) => torque(s, 0.18));
get('#initial').setAttribute('cx', x(rated));
get('#initial').setAttribute('cy', y(0.06));
selectLoad(0);
draw(slider.valueAsNumber);
