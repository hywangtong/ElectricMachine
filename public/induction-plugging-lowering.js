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

const initial = 0.93;
// Normalize n and T by synchronous speed and maximum torque.
// Critical slip scales with the ratio of total to original resistance.
function torque(n, ratio) {
  const u = (1 - n) / (0.22 * ratio);
  return (2 * u) / (1 + u * u);
}
const load = torque(initial, 1);
const x = (t) => 58 + 382 * t;
const y = (n) => 220 - 184 * n;
const a = x(load),
  level = y(initial);
function curve(ratio, low) {
  return Array.from({ length: 361 }, (_, i) => {
    const n = 1 - (i * (1 - low)) / 360;
    return (i ? 'L' : 'M') + x(torque(n, ratio)) + ' ' + y(n);
  }).join('');
}
attr('drive', { d: curve(1, 0) });
attr('compare', { d: curve(8, -0.84) });
attr('load', { d: 'M' + a + ' 352V26' });
attr('tl', { x: a - 13 });
attr('start', { cx: a, cy: level });
attr('a', { x: a + 10 });
attr('slow', { cx: a, cy: y(0.44) });
attr('e', { x: a - 27, y: y(0.44) + 16 });
attr('three', { x: 408, y: 164 });
const dt = 0.01;
let samples, ratio, reversal, steady, end;
function configure() {
  ratio = resistance.valueAsNumber;
  const value = '原值的 ' + ratio.toFixed(1) + ' 倍';
  label('ratio', value);
  resistance.setAttribute('aria-valuetext', value);
  const b = x(torque(initial, ratio)),
    c = x(torque(0, ratio));
  const nd = 1 - ratio * (1 - initial);
  attr('brake', { d: curve(ratio, -0.84) });
  attr('switch', { cx: b, cy: level });
  attr('b', { x: b - 4 });
  attr('jump', { d: 'M' + a + ' ' + level + 'H' + b + ' m65 -7l-12 7 12 7' });
  attr('zero', { cx: c });
  attr('c', { x: c - 27, y: 246 });
  attr('target', { cx: a, cy: y(nd) });
  attr('d', { x: a - 36, y: y(nd) + 21 });
  attr('two', { x: x(torque(-0.76, ratio)) + 17, y: 366 });
  label('steady', '−' + (-100 * nd).toFixed(1) + '% n₀。');
  // J dΩ/dt = T − TL in illustrative time units.
  samples = [{ n: initial, travel: 4 * initial }];
  steady = 0;
  for (let k = 1; !steady || k <= steady + 550; k++) {
    const { n, travel } = samples[k - 1];
    let next = n + (dt * (torque(n, ratio) - load)) / 0.52;
    if (n > 0 && next <= 0) reversal = 4 + (k - 1 + n / (n - next)) * dt;
    if (next - nd < 0.003) {
      steady ||= k;
      next = nd;
    }
    samples.push({ n: next, travel: travel + ((n + next) * dt) / 2 });
  }
  end = 4 + (samples.length - 1) * dt;
}
const stages = [
  [
    'a　匀速提升',
    'n > 0，T = Tₗ',
    '以提升为正方向。电磁转矩与负载转矩平衡，重物匀速上升。',
  ],
  [
    'a → b　转子串阻',
    'nₐ = nᵦ，Tᵦ < Tₗ',
    '定子相序不变。由于惯性，转速不突变，电磁转矩减小。',
  ],
  [
    'b → c　减速提升',
    'n > 0，T < Tₗ',
    '电磁转矩仍沿提升方向，但不足以平衡负载转矩，重物逐渐减速。',
  ],
  [
    'c → d　加速下放',
    'n < 0，0 < T < Tₗ',
    '重物带动转子反转，电磁转矩阻碍下落。工作点进入第四象限。',
  ],
  [
    'd　匀速下放',
    'n < 0，T = Tₗ',
    '电磁转矩与负载转矩平衡。转子与旋转磁场方向相反，持续制动。',
  ],
];
let time = 0,
  frame,
  last;
function render() {
  // Interpolate the simulation at the display refresh rate, including reversal.
  const pos = Math.min(samples.length - 1, Math.max(0, (time - 4) / dt));
  const k = Math.min(Math.floor(pos), samples.length - 2);
  const mix = (key) =>
    samples[k][key] + (pos - k) * (samples[k + 1][key] - samples[k][key]);
  const n = mix('n');
  const travel = mix('travel');
  const i =
    time < 2.5 ? 0 : time <= 4 ? 1 : n > 0 ? 2 : time < 4 + steady * dt ? 3 : 4;
  const fraction = Math.min(1, Math.max(0, (time - 2.5) / 1.5));
  const t =
    time < 4
      ? load + (torque(initial, ratio) - load) * fraction
      : torque(n, ratio);
  const distance = time < 4 ? initial * time : travel;
  const rotate = (id, v) => attr(id, { transform: 'rotate(' + v + ')' });
  rotate('rotor', 180 * distance);
  rotate('pointer', 180 * distance);
  rotate('magnet', 180 * time);
  const height = 105 - 9 * distance;
  rotate('drum', (((9 * distance) / 18) * 180) / Math.PI);
  attr('rope', { d: 'M41 20V' + height });
  attr('weight', { transform: 'translate(41 ' + height + ')' });
  for (const id of ['speed', 'torque']) {
    const reverse = id === 'speed' ? n < 0 : t > 0;
    const group = el(id);
    group.style.display = (id === 'speed' ? !n : !t) ? 'none' : '';
    group.setAttribute('transform', reverse ? 'scale(1 -1)' : '');
    group
      .querySelector('text')
      .setAttribute('transform', reverse ? 'scale(1 -1)' : '');
  }

  attr('point', { transform: 'translate(' + x(t) + ' ' + y(n) + ')' });
  attr('guide', { d: i >= 2 ? 'M58 ' + y(n) + 'H' + x(t) + 'V220' : '' });
  attr('jump', { opacity: i ? 1 : 0.4 });
  label('speedValue', 'n / n₀ = ' + n.toFixed(3));
  label('moment', i === 0 || i === 4 ? 'T = Tₗ' : '0 < T < Tₗ');
  label('rotation', n > 0 ? '↻ 正转提升' : n < 0 ? '↺ 反转下放' : '转速为零');
  label(
    'direction',
    n > 0 ? '电动转矩 ↻' : n < 0 ? '制动转矩 ↻' : '电磁转矩 ↻',
  );
  label('field', '旋转磁场 ↻ 相序不变');
  label('slip', 's = 1 − n/n₀ = ' + (1 - n).toFixed(3));
  label('arrow', n > 0 ? '→' : n < 0 ? '←' : '—');
  label('pm', n > 0 ? 'Pₘ > 0' : n < 0 ? 'Pₘ < 0' : 'Pₘ = 0');
  label('sum', n > 0 ? 'Pₑ − Pₘ' : n < 0 ? 'Pₑ + |Pₘ|' : 'Pₑ');
  label(
    'energy',
    n > 0
      ? 'Pₘ = (1 − s)Pₑ。电机向轴端输出机械功率，带动重物上升。'
      : n < 0
        ? 's > 1，Pₘ = (1 − s)Pₑ < 0。重物输入的机械功率与电磁功率一起在转子绕组和外串电阻中转化为热。'
        : 's = 1，轴端机械功率为零。电磁功率全部转化为转子回路热耗。',
  );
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
      if (i === 2 && time >= 2.5 && time < 4 + steady * dt) {
        if (!frame) run(true);
        return;
      }
      time = [1, 4, 4 + steady * dt][i];
      run(i === 1);
    }),
);
// Preserve the current motion phase and playback state while dragging.
const boundaries = () => [4, reversal, 4 + steady * dt, end];
resistance.addEventListener('input', () => {
  const before = boundaries();
  configure();
  if (time >= 4) {
    const after = boundaries();
    const j = before.findIndex((v) => v > time);
    if (j < 0) time = end;
    else {
      const progress = (time - before[j - 1]) / (before[j] - before[j - 1]);
      time = after[j - 1] + progress * (after[j] - after[j - 1]);
    }
  }
  render();
});
resistance.addEventListener('touchstart', (e) => e.stopPropagation(), {
  passive: true,
});
resistance.addEventListener('keydown', (e) => {
  if (/^(Arrow|Home|End|Page)/.test(e.key)) e.stopPropagation();
});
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
