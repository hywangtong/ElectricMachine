import { mountMotor } from './induction-brake-motor.js';
mountMotor();
const el = (id) => document.getElementById(id);
const attr = (id, values) => {
  for (const [key, value] of Object.entries(values))
    el(id).setAttribute(key, value);
};
const steps = [...document.querySelectorAll('nav button')].slice(0, 4);
// Speeds relative to synchronous speed, torque relative to peak torque.
const initial = 0.965;
const characteristic = (s) => (2 * 0.22 * s) / (0.22 ** 2 + s * s);
const load = characteristic(1 - initial);
const x = (t) => 244 + 195 * t;
const y = (n) => 348 - 300 * n;
const a = x(load),
  b = x(-characteristic(initial)),
  level = y(initial);
function curve(fn) {
  return Array.from(
    { length: 301 },
    (_, i) => (i ? 'L' : 'M') + x(fn(i / 300)) + ' ' + y(i / 300),
  ).join('');
}
attr('drive', { d: curve((n) => characteristic(1 - n)) });
attr('brake', { d: curve((n) => -characteristic(n)) });
attr('load', { d: `M${a} 348V${level}` });
attr('tl', { x: a - 13 });
attr('start', { cx: a, cy: level });
attr('switch', { cx: b, cy: level });
attr('a', { x: a - 6 });
attr('b', { x: b - 24 });
attr('jump', { d: `M${a} ${level}H${b} m60 -7l-12 7 12 7` });

// Integrate J dΩ/dt = T − TL under a constant resisting load.
// The switching instant is expanded for teaching. Ignore cooling during the stop.
const dt = 0.005,
  samples = [{ n: initial, angle: 720 * initial, heat: 0 }];
while (samples.at(-1).n > 0) {
  const { n, angle, heat } = samples.at(-1);
  const torque = characteristic(n);
  const next = Math.max(0, n - (dt * (load + torque)) / 10);
  samples.push({
    n: next,
    angle: angle + 180 * n * dt,
    heat: heat + torque * n * dt,
  });
}
const end = 4 + (samples.length - 1) * dt;
const stages = [
  [
    'a　稳定运行',
    '①　T = Tₗ',
    '定子接三相交流电，电磁转矩与负载阻转矩平衡，转速保持不变。',
  ],
  [
    'a → b　同速换接',
    '① → ②　n 不突变',
    '断开交流，接入直流。由于惯性，转子仍正转，电磁转矩变为负值。',
  ],
  [
    'b → O　减速制动',
    '②　n > 0，T < 0',
    '转子切割静止磁场。制动转矩与负载阻转矩共同使转速下降。',
  ],
  [
    'O　停车',
    'n = 0，T = 0',
    '即使直流仍接通，静止的转子也不再切割磁场。感应电流消失，导条仍有余热。',
  ],
];
let time = 0,
  frame,
  last;
function render() {
  const i = time < 2.5 ? 0 : time <= 4 ? 1 : time < end ? 2 : 3;
  const ac = i === 0,
    stopped = i === 3;
  const fraction = Math.min(1, Math.max(0, (time - 2.5) / 1.5));
  const { n, angle, heat } =
    samples[Math.max(0, Math.floor((time - 4) / dt + 1e-8))];
  const t =
    time < 4
      ? load - (load + characteristic(initial)) * fraction
      : -characteristic(n);
  const h = heat / samples.at(-1).heat;
  const rotate = (id, v) => attr(id, { transform: `rotate(${v})` });
  rotate('rotor', time < 4 ? 180 * initial * time : angle);
  rotate('pointer', time < 4 ? 180 * initial * time : angle);
  rotate('magnet', ac ? 180 * time : 0);
  el('speed').style.display = stopped ? 'none' : '';
  el('torque').style.display = t < 0 ? '' : 'none';
  const motor = el('motor').style;
  motor.setProperty(
    '--copper',
    `rgb(${174 + 81 * h} ${99 - 91 * h} ${54 - 43 * h})`,
  );
  motor.setProperty(
    '--edge',
    `rgb(${103 + 88 * h} ${71 * (1 - h)} ${52 * (1 - h)})`,
  );
  motor.setProperty('--shine', `rgb(255 ${202 - 152 * h} ${130 - 100 * h})`);
  el('heat').style.width = h * 100 + '%';
  attr('point', { transform: `translate(${x(t)} ${y(n)})` });
  attr('guide', { d: i === 2 ? `M244 ${y(n)}H${x(t)}V348` : '' });
  attr('drive', {
    opacity: 1 - 0.7 * fraction,
    'stroke-dasharray': ac ? 'none' : '8 7',
  });
  attr('brake', { opacity: 0.18 + 0.82 * fraction });
  attr('jump', { opacity: ac ? 0 : 1 });
  el('speedValue').textContent =
    '相对初速　' + ((100 * n) / initial).toFixed(1) + '%';
  el('moment').textContent = stopped
    ? 'T = 0'
    : time < 4 && !ac
      ? '同速切换'
      : ac
        ? 'T = Tₗ'
        : 'T < 0';
  el('direction').textContent = stopped
    ? '转矩为零'
    : ac
      ? '电动转矩 ↻'
      : t < 0
        ? '制动转矩 ↺'
        : '换接中';
  el('field').textContent = ac ? '交流 · 旋转磁场' : '直流 · 静止磁场';
  el('state').textContent = stopped
    ? '停止发热，仍有余热'
    : i === 2
      ? '铜耗发热'
      : '尚未减速';
  ['phase', 'formula', 'note'].forEach(
    (id, j) => (el(id).textContent = stages[i][j]),
  );
  steps.forEach((button, j) => button.setAttribute('aria-pressed', i === j));
}
function tick(now) {
  time = Math.min(end, time + Math.min(100, now - (last ?? now)) / 1000);
  last = now;
  if (time >= end) return run(false);
  render();
  frame = requestAnimationFrame(tick);
}
function run(active) {
  cancelAnimationFrame(frame);
  last = undefined;
  if (active && time >= end) time = 0;
  render();
  frame = active ? requestAnimationFrame(tick) : null;
  el('play').textContent = active ? '暂停' : time >= end ? '播放' : '继续';
}
steps.forEach(
  (button, i) =>
    (button.onclick = () => {
      time = [1, 4, 4 + 0.6 * (end - 4), end][i];
      run(false);
    }),
);
el('play').onclick = () => run(!frame);
el('reset').onclick = () => {
  time = 0;
  run(true);
};
document.querySelector('nav').onkeydown = (e) => {
  if (e.key === ' ') e.stopPropagation();
};
run(!matchMedia('(prefers-reduced-motion: reduce)').matches);
