import {
  operatingState,
  advanceAngles,
} from './induction-circuit-operating-model.mjs';

const $ = (id) => document.getElementById(id);
const slip = $('slip');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !reducedMotion.matches;
let field = 0;
let rotor = 0;
let previous;
let values;
const descriptions = {
  blocked: [
    '堵转：转子不动，磁场仍在旋转',
    'n = 0，Rₘ = 0，Pₘ = 0。转子铜耗仍存在；没有机械功率输出，并不表示没有电流或转矩。',
    '电能 → 定子损耗 + 转子铜耗',
  ],
  synchronous: [
    '同步极限：转子支路开路，励磁支路保留',
    'n = n₀，无相对运动，I₂′ = 0、T = 0、Pₘ = 0。Rₘ 在 s = 0 处不定义，需取极限；实际空载转速略低于 n₀。',
    '定子仍吸收励磁电流；转子无电磁能量转换',
  ],
  motoring: [
    '电动运行：转子跟随磁场，略慢于磁场',
    '0 < s < 1，Rₘ > 0、Pₘ > 0，电磁转矩与转速同向。接近空载时 s → 0⁺，转子电流和机械转换功率趋近零。',
    '电能 → 转子铜耗 + 机械能',
  ],
  generating: [
    '发电运行：转子被外力拖到超同步速',
    's < 0，n > n₀，Rₘ < 0、Pₘ < 0。电磁转矩阻碍转子运动；负电阻表示机械能转为电能，并非负铜耗。',
    '机械能 → 电能 + 损耗（定子仍需励磁无功）',
  ],
  plugging: [
    '反接制动：转子与磁场反向旋转',
    's > 1，n < 0，Rₘ < 0、Pₘ < 0。电磁转矩与转速反向；电源和机械侧同时向电机输入能量。',
    '电能 + 机械能 → 损耗（主要为转子铜耗）',
  ],
};

// Physical detail: 36 stator teeth, 24 cage bars, four end-shield bolts.
$('stator-details').innerHTML =
  Array.from(
    { length: 36 },
    (_, i) =>
      `<g transform="rotate(${i * 10})"><path d="M-3 -124V-136H3V-124Z" fill="#9ab3a0" stroke="#6f8e7c" stroke-width=".6"/><path d="M-1 -126V-132H1V-126Z" fill="#b97945"/></g>`,
  ).join('') +
  Array.from(
    { length: 4 },
    (_, i) =>
      `<g transform="rotate(${45 + i * 90})"><circle cy="-137" r="4.5" fill="#f1f3e8" stroke="#637f6b"/><path d="M-2 -137H2" stroke="#637f6b"/></g>`,
  ).join('');
$('rotor-bars').innerHTML = Array.from(
  { length: 24 },
  (_, i) =>
    `<g transform="rotate(${i * 15})"><path d="M-3 -88V-95H3V-88Z" fill="#bc8b54" stroke="#8f6b40" stroke-width=".7"/></g>`,
).join('');

function render() {
  // SVG angles are clockwise; physical positive rotation is counterclockwise.
  $('field').setAttribute('transform', `rotate(${-field})`);
  $('rotor').setAttribute('transform', `rotate(${-rotor})`);
}

function update() {
  values = operatingState(Number(slip.value));
  const { s, state, n, relativeSpeed, rm } = values;
  $('slip-value').textContent = s.toFixed(3);
  slip.setAttribute(
    'aria-valuetext',
    `滑差 ${s.toFixed(3)}，转速 ${n.toFixed(1)} 转每分`,
  );
  $('rotor-speed').textContent = `n = ${Number(n.toFixed(1))} r/min`;
  $('relative-speed').textContent =
    `n₀ − n = ${Number(relativeSpeed.toFixed(1))}`;
  $('rotation-note').textContent =
    n === 0
      ? '转子静止'
      : n < 0
        ? '转子顺时针 · 磁场逆时针'
        : '磁场与转子均逆时针';
  $('resistance-value').textContent =
    rm === null ? 's → 0⁺：Rₘ → +∞' : `Rₘ = ${Number(rm.toFixed(2))} R₂′`;
  const [title, description, flow] = descriptions[state];
  $('state-title').textContent = title;
  $('state-description').textContent = description;
  $('energy-flow').textContent = flow;
  $('load-resistor').toggleAttribute('hidden', s === 0 || s === 1);
  $('load-short').toggleAttribute('hidden', s !== 1);
  $('load-open').toggleAttribute('hidden', s !== 0);
  $('rotor-current-arrow').toggleAttribute('hidden', s === 0);
  document.querySelector('.circuit-card').classList.toggle('negative', rm < 0);
  document
    .querySelectorAll('[data-slip]')
    .forEach((button) =>
      button.setAttribute(
        'aria-pressed',
        Number(button.dataset.slip) === s ? 'true' : 'false',
      ),
    );
  render();
}

function updateMotionButton() {
  $('motion').textContent = playing ? '暂停动画' : '播放动画';
  $('motion').setAttribute('aria-pressed', String(!playing));
}
slip.addEventListener('input', update);
document.querySelectorAll('[data-slip]').forEach((button) =>
  button.addEventListener('click', () => {
    slip.value = button.dataset.slip;
    update();
  }),
);
$('motion').addEventListener('click', () => {
  playing = !playing;
  updateMotionButton();
});
reducedMotion.addEventListener('change', () => {
  playing = !reducedMotion.matches;
  updateMotionButton();
});
// Retain native slider keys, button activation, and touch dragging in the iframe.
document.querySelector('.controls').addEventListener('keydown', (event) => {
  if (event.target === slip || [' ', 'Enter'].includes(event.key))
    event.stopPropagation();
});
for (const type of ['touchstart', 'touchend'])
  document
    .querySelector('.controls')
    .addEventListener(type, (event) => event.stopPropagation(), {
      passive: true,
    });
let visible = true;
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
}).observe(document.querySelector('main'));
function tick(now) {
  const dt =
    previous === undefined ? 0 : Math.min((now - previous) / 1000, 0.1);
  previous = now;
  if (playing && visible && !document.hidden) {
    ({ field, rotor } = advanceAngles(field, rotor, values.s, dt));
    render();
  }
  requestAnimationFrame(tick);
}
update();
updateMotionButton();
requestAnimationFrame(tick);
