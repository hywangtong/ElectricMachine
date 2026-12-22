import { mountMotor } from './induction-brake-motor.js';
mountMotor();
const el = (id) => document.getElementById(id);
const attr = (id, values) => {
  for (const [key, value] of Object.entries(values))
    el(id).setAttribute(key, value);
};
const label = (id, value) => (el(id).textContent = value);
const steps = [...document.querySelectorAll('nav button')].slice(0, 3);
const resistance = el('resistance');
document
  .querySelector('#motor svg')
  .setAttribute(
    'aria-label',
    '金色指针随转子转动，制动时红色转矩箭头与转速方向相反。',
  );
// Positive rotation lifts the load. Speeds and torques are relative to
// synchronous speed and peak torque. Only the braking resistance changes.
const initial = 0.93;
const characteristic = (s) => (2 * s) / (1 + s * s);
const drive = (n) => characteristic((1 - n) / 0.22);
const load = drive(initial);
const basePeak = 0.55;
const brake = (n, peak) => -characteristic(n / peak);
const x = (t) => 244 + 195 * t;
const y = (n) => 220 - 184 * n;
const a = x(load),
  level = y(initial);
function curve(fn, low) {
  return Array.from({ length: 361 }, (_, i) => {
    const n = 1 - (i * (1 - low)) / 360;
    return (i ? 'L' : 'M') + x(fn(n)) + ' ' + y(n);
  }).join('');
}
attr('drive', { d: curve(drive, 0) });
attr('load', { d: 'M' + a + ' 352V' + level });
attr('tl', { x: a - 13 });
attr('start', { cx: a, cy: level });
attr('a', { x: a - 5 });
const dt = 0.01;
let samples, steady, end, peak, crossing;
for (const limit of [resistance.min, resistance.max]) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute(
    'd',
    curve((n) => brake(n, basePeak * Number(limit)), -0.86),
  );
  el('others').append(path);
}
function configure() {
  peak = basePeak * resistance.valueAsNumber;
  const ratio = resistance.valueAsNumber.toFixed(2) + ' 倍';
  label('ratio', ratio);
  resistance.setAttribute('aria-valuetext', ratio);
  const b = x(brake(initial, peak));
  const nc = (-peak * load) / (1 + Math.sqrt(1 - load * load));
  attr('brake', { d: curve((n) => brake(n, peak), -0.86) });
  attr('switch', { cx: b, cy: level });
  attr('b', { x: b + 5 });
  attr('jump', { d: 'M' + a + ' ' + level + 'H' + b + ' m65 -7l-12 7 12 7' });
  attr('target', { cx: a, cy: y(nc) });
  attr('c', { x: a - 28, y: y(nc) + 26 });
  label(
    'steady',
    'c 点转速为初速的 −' + ((-100 * nc) / initial).toFixed(1) + '%',
  );
  // Integrate J dΩ/dt = T − TL and braking heat ∫−TΩ dt.
  samples = [{ n: initial, travel: 4 * initial, heat: 0 }];
  steady = 0;
  for (let k = 1; !steady || k <= steady + 800; k++) {
    const { n, travel, heat } = samples[k - 1];
    const t = brake(n, peak);
    let next = n + (dt * (t - load)) / 5;
    if (n > 0 && next <= 0) crossing = 4 + (k - 1 + n / (n - next)) * dt;
    if (next - nc < 0.0005) {
      steady ||= k;
      next = nc;
    }
    samples.push({
      n: next,
      travel: travel + ((n + next) / 2) * dt,
      heat: heat - t * n * dt,
    });
  }
  end = 4 + (samples.length - 1) * dt;
}
const stages = [
  [
    'a　匀速提升',
    'n > 0，T = Tₗ',
    '以提升为正方向。电机接三相交流电，带动重物匀速上升。',
  ],
  [
    'a → b　同速换接',
    'n 不突变',
    '断开交流，接入直流。由于惯性，转速不突变，转矩转为负值。',
  ],
  [
    'b → O　减速上升',
    'n > 0，T < 0',
    '制动转矩与重力共同减速，重物仍在上升，直至到达最高点。',
  ],
  [
    'O → c　加速下放',
    'n < 0，0 < T < Tₗ',
    '重物带动转子反转。电磁转矩转为正值，阻碍重物下落。',
  ],
  [
    'c　匀速下放',
    'n < 0，T = Tₗ',
    '制动转矩与负载转矩平衡。重物匀速下降，转子持续发热。',
  ],
];
let time = 0,
  frame,
  last;
function render() {
  // Interpolate between integration samples at the display refresh rate.
  const position = Math.max(0, (time - 4) / dt);
  const k = Math.min(Math.floor(position), samples.length - 2);
  const mix = (key) =>
    samples[k][key] + (position - k) * (samples[k + 1][key] - samples[k][key]);
  const n = mix('n');
  const i =
    time < 2.5 ? 0 : time <= 4 ? 1 : n > 0 ? 2 : time < 4 + steady * dt ? 3 : 4;
  const ac = i === 0;
  const fraction = Math.min(1, Math.max(0, (time - 2.5) / 1.5));
  const t =
    time < 4 ? load + (brake(initial, peak) - load) * fraction : brake(n, peak);
  const distance = time < 4 ? initial * time : mix('travel');
  const rotate = (id, v) => attr(id, { transform: 'rotate(' + v + ')' });
  rotate('rotor', 180 * distance);
  rotate('pointer', 180 * distance);
  rotate('magnet', ac ? 180 * time : 0);
  const height = 121 - 12 * distance;
  rotate('drum', (((12 * distance) / 18) * 180) / Math.PI);
  attr('rope', { d: 'M41 20V' + height });
  attr('weight', { transform: 'translate(41 ' + height + ')' });
  for (const id of ['speed', 'torque']) {
    const reverse = id === 'speed' ? n < 0 : t > 0;
    const group = el(id);
    group.style.display = (id === 'speed' ? !n : !t || time < 4) ? 'none' : '';
    group.setAttribute('transform', reverse ? 'scale(1 -1)' : '');
    group
      .querySelector('text')
      .setAttribute('transform', reverse ? 'scale(1 -1)' : '');
  }
  const h = mix('heat') / samples.at(-1).heat;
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
  attr('guide', { d: i >= 2 ? `M244 ${y(n)}H${x(t)}V220` : '' });
  attr('drive', {
    opacity: 1 - 0.72 * fraction,
    'stroke-dasharray': ac ? 'none' : '8 7',
  });
  attr('brake', { opacity: 0.22 + 0.78 * fraction });
  attr('jump', { opacity: ac ? 0 : 1 });
  label('speedValue', '相对初速　' + ((100 * n) / initial).toFixed(1) + '%');
  label('moment', ['T = Tₗ', '同速换接', 'T < 0', 'T > 0', 'T = Tₗ'][i]);
  label('rotation', n > 0 ? '↻ 正转提升' : n < 0 ? '↺ 反转下放' : '转速为零');
  label(
    'direction',
    [
      '电动转矩 ↻',
      time < 4 ? '换接中' : '制动转矩 ↺',
      '制动转矩 ↺',
      '制动转矩 ↻',
      '制动转矩 ↻',
    ][i],
  );
  label('field', ac ? '交流 · 旋转磁场' : '直流 · 静止磁场');
  label(
    'energy',
    [
      '电能 → 重力势能',
      '动能 → 转子铜耗 → 热能',
      '动能 → 转子铜耗 → 热能',
      '势能 → 动能与转子热能',
      '重力势能 → 转子铜耗 → 热能',
    ][i],
  );
  label('state', i < 2 ? '尚未减速' : '铜耗发热');
  ['phase', 'formula', 'note'].forEach((id, j) => label(id, stages[i][j]));
  steps.forEach((button, j) =>
    button.setAttribute('aria-pressed', [0, 1, 1, 2, 2][i] === j),
  );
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
  label('play', active ? '暂停' : time >= end ? '播放' : '继续');
}
steps.forEach(
  (button, i) =>
    (button.onclick = () => {
      time = [1, 4, 4 + steady * dt][i];
      run(i === 1);
    }),
);
// Compare trajectories at the same progress within ascent or descent.
// Keep the running animation clock intact during a drag.
resistance.oninput = () => {
  const boundaries = () => [0, 4, crossing, 4 + steady * dt, end];
  const before = boundaries();
  const j = before.findIndex((v) => v > time);
  configure();
  const after = boundaries();
  time =
    j < 0
      ? end
      : after[j - 1] +
        ((time - before[j - 1]) / (before[j] - before[j - 1])) *
          (after[j] - after[j - 1]);
  render();
};
resistance.onkeydown = (event) => {
  if (/^(Arrow|Page|Home|End)/.test(event.key)) event.stopPropagation();
};
resistance.ontouchstart = (event) => event.stopPropagation();
el('play').onclick = () => run(!frame);
el('reset').onclick = () => {
  time = 0;
  run(true);
};
document.addEventListener(
  'keydown',
  (e) => {
    if (e.key === ' ' && e.target.matches('button')) e.stopPropagation();
  },
  true,
);
configure();
run(!matchMedia('(prefers-reduced-motion: reduce)').matches);
