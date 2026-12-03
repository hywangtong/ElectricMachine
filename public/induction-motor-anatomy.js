const stage = document.querySelector('#motor-stage');
const readout = document.querySelector('#part-readout');
const selections = [...document.querySelectorAll('[data-select]')];
const labels = {
  stator: '定子 · 铁芯与三相绕组',
  rotor: '转子 · 笼条、端环与转轴',
  housing: '机壳 · 固定定子与安装整机',
  'end-caps': '端盖 · 两端封闭与轴承座',
  terminals: '接线盒 · 三相绕组的六个引出端',
  bearings: '轴承 · 支承转轴并保持气隙',
  fan: '散热风扇 · 带走电机热量',
};
let selected = 'stator';
let mount = 'feet';
let fan = 'shaft';
let lastInteraction = performance.now();
let visible = !document.hidden;
let intersecting = true;
const still = matchMedia('(prefers-reduced-motion: reduce)');
function select(part, user = true) {
  if (!labels[part]) return;
  if (user) lastInteraction = performance.now();
  selected = part;
  for (const button of selections) {
    button.setAttribute('aria-pressed', String(button.dataset.select === part));
  }
  for (const piece of stage.querySelectorAll('[data-component]')) {
    piece.classList.toggle('is-selected', piece.dataset.component === part);
  }
  readout.textContent = labels[part];
}
// Native buttons provide Enter/Space activation; stop the shared iframe
// navigation only for those activations, while arrows still turn course pages.
document.addEventListener(
  'keydown',
  (event) => {
    lastInteraction = performance.now();
    if (event.target.closest('button') && [' ', 'Enter'].includes(event.key)) {
      event.stopImmediatePropagation();
    }
  },
  true,
);
for (const button of selections)
  button.addEventListener('click', () => select(button.dataset.select));
stage.addEventListener('click', (event) => {
  const part = event.target.closest('[data-component]')?.dataset.component;
  if (part) select(part);
});
stage.addEventListener('pointermove', () => {
  lastInteraction = performance.now();
});
document.addEventListener('focusin', () => {
  lastInteraction = performance.now();
});

function updateConfiguration() {
  lastInteraction = performance.now();
  for (const button of document.querySelectorAll('[data-mount]'))
    button.setAttribute('aria-pressed', String(button.dataset.mount === mount));
  for (const button of document.querySelectorAll('[data-fan]'))
    button.setAttribute('aria-pressed', String(button.dataset.fan === fan));
  for (const part of stage.querySelectorAll('[data-mount-view]')) {
    part.style.display = part.dataset.mountView === mount ? '' : 'none';
  }
  for (const drive of stage.querySelectorAll('[data-independent]')) {
    drive.style.display = fan === 'independent' ? '' : 'none';
  }
  labels.fan =
    fan === 'independent'
      ? '独立风机 · 自带小电机与独立接线盒'
      : '同轴自扇 · 随主轴转动';
  if (selected === 'fan') readout.textContent = labels.fan;
  document.querySelector('#configuration-note').textContent =
    (mount === 'feet'
      ? 'B3：底脚用螺栓固定在底座上。'
      : 'B5：前端大法兰与设备连接，无底脚。') +
    (fan === 'shaft'
      ? '自扇装在主轴上；主机转速降低时，风量通常减小。'
      : '独立风机自带小电机和独立接线盒，可单独接电，在主机低速时继续送风。');
}
for (const button of document.querySelectorAll('[data-mount]'))
  button.addEventListener('click', () => {
    mount = button.dataset.mount;
    updateConfiguration();
    select('housing');
  });
for (const button of document.querySelectorAll('[data-fan]'))
  button.addEventListener('click', () => {
    fan = button.dataset.fan;
    updateConfiguration();
    select('fan');
  });
for (const button of document.querySelectorAll('[data-wiring]'))
  button.addEventListener('click', () => {
    const mode = button.dataset.wiring;
    for (const item of document.querySelectorAll('[data-wiring]'))
      item.setAttribute('aria-pressed', String(item === button));
    document.querySelector('#terminal-links').innerHTML =
      mode === 'star'
        ? '<path d="M65 105H265"/>'
        : mode === 'delta'
          ? '<path d="M65 50V105M165 50V105M265 50V105"/>'
          : '';
    document.querySelector('#terminal-note').textContent =
      mode === 'star'
        ? 'Y：将 W2、U2、V2 相连；L1、L2、L3 接 U1、V1、W1。'
        : mode === 'delta'
          ? 'Δ：桥接 U1–W2、V1–U2、W1–V2，三列分别接三相电源。'
          : 'U1–U2、V1–V2、W1–W2 分别是一相绕组的首尾端。';
    select('terminals');
  });
const response = await fetch('/induction-motor-anatomy.svg');
if (!response.ok) throw new Error('Motor structure asset failed to load');
stage.innerHTML = await response.text();
// Use the layout viewport for this standalone page: on a phone an oversized
// absolutely positioned canvas can otherwise inflate innerWidth before scaling.
function resizeLesson() {
  document.documentElement.style.setProperty(
    '--lesson-scale',
    Math.min(
      document.documentElement.clientWidth / 1444,
      document.documentElement.clientHeight / 744,
    ),
  );
}
window.addEventListener('resize', () => requestAnimationFrame(resizeLesson));
resizeLesson();
select(selected, false);
updateConfiguration();
// Idle tour only changes the highlighted assembly, never the selected wiring.
new IntersectionObserver((entries) => {
  intersecting = entries.at(-1).isIntersecting;
  visible = intersecting && !document.hidden;
}).observe(stage);
document.addEventListener('visibilitychange', () => {
  visible = intersecting && !document.hidden;
});
setInterval(() => {
  if (
    !visible ||
    still.matches ||
    performance.now() - lastInteraction < 12000 ||
    document.activeElement?.closest('button')
  )
    return;
  const keys = Object.keys(labels);
  select(keys[(keys.indexOf(selected) + 1) % keys.length], false);
}, 4000);
