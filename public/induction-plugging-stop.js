import { mountMotor } from './induction-brake-motor.js';
mountMotor();
const el = (id) => document.getElementById(id);
const show = (id, value) => (el(id).textContent = value);
const attr = (id, values) => {
  for (const [key, value] of Object.entries(values))
    el(id).setAttribute(key, value);
};
const steps = [...document.querySelectorAll('nav button')].slice(0, 5);
// 与前页共用标幺基准 n₀、Tmax。反接时转子总电阻为原值的 12 倍。
const initial = 102 / 108;
const torque = (s, k = 1) => {
  const u = s / (0.24 * k);
  return (2 * u) / (1 + u * u);
};
const drive = (n) => torque(1 - n);
const brake = (n) => -torque(1 + n, 12);
const load = drive(initial);
const steady = 12 * (1 - initial) - 1;
const x = (t) => 244 + 201 * t;
const y = (n) => 196 - 160 * n;
function curve(id, fn, from, to) {
  attr(id, {
    d: Array.from({ length: 241 }, (_, i) => {
      const n = from + ((to - from) * i) / 240;
      return (i ? 'L' : 'M') + x(fn(n)) + ' ' + y(n);
    }).join(''),
  });
}
curve('drive', drive, 0, 1);
curve('reverse', brake, -1, initial);
curve('brake', brake, 0, initial);
attr('load', { d: `M${x(load)} 196V${y(initial)}M${x(-load)} 196V350` });
attr('tl', { x: x(load) - 14 });
attr('minus', { x: x(-load) - 24 });
attr('jump', {
  d: `M${x(load)} ${y(initial)}H${x(brake(initial))} M165 38l-12 7 12 7`,
});
el('points').innerHTML = [
  ['a', load, initial, 14, -9],
  ['b', brake(initial), initial, -26, -10],
  ['c', brake(0), 0, -25, 26],
  ['d', -load, steady, -28, 14],
]
  .map(
    ([letter, t, n, dx, dy]) =>
      `<g transform="translate(${x(t)} ${y(n)})" fill="${t > 0 ? '#168168' : '#ac2843'}"><circle r="6"/><text x="${dx}" y="${dy}">${letter}</text></g>`,
  )
  .join('');

// 反抗性恒转矩负载。放慢换相与零速瞬间，便于观察。
const dt = 0.005;
const samples = [{ n: initial, angle: 720 * initial }];
function integrate(target, resistance, rate = 1) {
  while (samples.at(-1).n > target) {
    const { n, angle } = samples.at(-1);
    const next = Math.max(
      target,
      n + (rate * dt * (brake(n) - resistance)) / 9,
    );
    samples.push({ n: next, angle: angle + 180 * n * dt });
  }
}
integrate(0, load);
const zero = 4 + (samples.length - 1) * dt;
const decision = zero + 1.6;
// 反向起动过程加速演示。
integrate(steady + 0.001, -load, 10);
const end = () =>
  decision + (el('cut').checked ? 0 : dt * (samples.length - 1) - (zero - 4));
const stages = [
  [
    'a　正向电动',
    'n > 0，T = Tₗ',
    '定子接三相电源，磁场与转子同向旋转。电磁转矩与负载阻转矩平衡。',
  ],
  [
    'a → b　交换两相',
    'n₀ → −n₀，n 不突变',
    '转子串入制动电阻，定子换相。磁场反转，转子因惯性仍正转，转矩反向。',
  ],
  [
    'b → c　第二象限制动',
    's = (n₀ + n) / n₀ > 1',
    '转矩与转速反向，转子迅速减速。制动电阻会改变制动转矩，本例转子总电阻为原来的 12 倍。',
  ],
  [
    'c　零速瞬间',
    'n = 0，s = 1，T < 0',
    '转子已停，磁场仍反转。此时机械功率为零，反向转矩仍存在，应立即切断电源。',
  ],
  [
    'O　断电停车',
    'n = 0，T = 0',
    '在 c 点切断电源，工作点回到原点。取消下方勾选，可观察不断电时的反向起动。',
  ],
  [
    'c → d　反向电动',
    'n < 0，T < 0，0 < s < 1',
    '未断电，转子反向起动（加速演示）。到 d 点时，转矩与反向运行的负载阻转矩平衡。',
  ],
];
let time = 0,
  frame,
  last;
function render() {
  const i =
    time < 2.5
      ? 0
      : time <= 4
        ? 1
        : time < zero
          ? 2
          : time < decision
            ? 3
            : el('cut').checked
              ? 4
              : 5;
  const off = i === 4,
    forward = i === 0,
    reverse = i === 5;
  const elapsed =
    Math.max(0, Math.min(time, zero) - 4) + Math.max(0, time - decision);
  const sample =
    samples[Math.min(samples.length - 1, Math.round(elapsed / dt))];
  const n = reverse && time >= end() ? steady : sample.n;
  const angle = time < 4 ? 180 * initial * time : sample.angle;
  const s = forward ? 1 - n : 1 + n;
  const t = off ? 0 : forward ? load : brake(n);
  const heat = Math.min(1, Math.max(0, (time - 4) / (zero - 4)));
  const motor = el('motor').style;
  motor.setProperty(
    '--copper',
    `rgb(${174 + 81 * heat} ${99 - 91 * heat} ${54 - 43 * heat})`,
  );
  motor.setProperty('--edge', '#674734');
  motor.setProperty('--shine', '#ffca82');
  attr('point', { transform: `translate(${x(t)} ${y(n)})` });
  attr('guide', { d: i === 2 || reverse ? `M244 ${y(n)}H${x(t)}V196` : '' });
  attr('drive', { opacity: forward ? 1 : 0.45 });
  attr('reverse', { 'stroke-dasharray': reverse ? 'none' : '6 7' });
  for (const id of ['rotor', 'pointer'])
    attr(id, { transform: `rotate(${angle})` });
  attr('magnet', {
    transform: `rotate(${180 * (forward ? time : 5 - time)})`,
    opacity: off ? 0 : 1,
  });
  el('speed').style.display = n ? '' : 'none';
  el('torque').style.display = t < 0 ? '' : 'none';
  el('speed')
    .querySelectorAll('path')
    .forEach((p) =>
      p.setAttribute('transform', reverse ? 'scale(1 -1)' : 'scale(1 1)'),
    );
  show('speedValue', 'n / n₀ = ' + n.toFixed(3));
  show('moment', off ? 'T = 0' : 's = ' + s.toFixed(3));
  show('rotation', n > 0 ? '↻ 转子正转' : n < 0 ? '↺ 转子反转' : '转子静止');
  show(
    'direction',
    off
      ? '转矩为零'
      : forward
        ? '电动转矩 ↻'
        : reverse
          ? '↺ 电动转矩'
          : '↺ 制动转矩',
  );
  show(
    'field',
    off ? '已断电' : forward ? 'ABC · 磁场正转 ↻' : 'ACB · 磁场反转 ↺',
  );
  ['phase', 'formula', 'note'].forEach((id, j) => show(id, stages[i][j]));
  steps.forEach((button, j) =>
    button.setAttribute('aria-pressed', Math.min(i, 4) === j),
  );
  show('finish', el('cut').checked ? '断电停车' : '反转 d');
  const pe = Math.abs(t),
    pm = t * n;
  const value = (v) => v.toFixed(3);
  show('source', off ? '电源断开' : '三相电源');
  show('supply', off ? '×' : '→');
  el('electric').innerHTML =
    `电磁功率 Pₑ ${off ? '' : '→'}<small>${value(pe)}</small>`;
  el('mechanical').innerHTML =
    `${pm < 0 ? '← ' : ''}机械功率 Pₘ${pm > 0 ? ' →' : ''}<small>${value(pm)}</small>`;
  show('shaft', pm < 0 ? '转动系统释能' : pm > 0 ? '机械负载' : '转轴静止');
  el('loss').innerHTML =
    `${off ? '' : '↓ '}回路热耗 P<sub>Cu2</sub> = ${value(s * pe)}`;
}
function tick(now) {
  time = Math.min(end(), time + Math.min(100, now - (last ?? now)) / 1000);
  last = now;
  if (time >= end()) return run(false);
  render();
  frame = requestAnimationFrame(tick);
}
function run(active) {
  cancelAnimationFrame(frame);
  last = undefined;
  if (active && time >= end()) time = 0;
  render();
  frame = active ? requestAnimationFrame(tick) : null;
  show('play', active ? '暂停' : time >= end() ? '播放' : '继续');
}
steps.forEach(
  (button, i) =>
    (button.onclick = () => {
      time = [1, 4, (4 + zero) / 2, zero, end()][i];
      run(false);
    }),
);
el('cut').onchange = () => {
  if (time >= zero) {
    time = zero;
    run(true);
  } else render();
};
el('play').onclick = () => run(!frame);
el('reset').onclick = () => {
  time = 0;
  run(true);
};
document.querySelector('main').onkeydown = (e) => {
  if (e.key === ' ') e.stopPropagation();
};
run(!matchMedia('(prefers-reduced-motion: reduce)').matches);
