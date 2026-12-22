import { mountMotor } from './induction-brake-motor.js';

mountMotor();
const byId = (id) => document.getElementById(id);
const steps = [...document.querySelectorAll('aside button')];

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let time = reduced ? 6 : 0;
let playing = !reduced;
let last;
let stage = -1;
const rotate = (id, angle) =>
  byId(id).setAttribute('transform', `rotate(${angle})`);

function render() {
  // Teaching time in seconds. Integrate the normalized speed (1-u)^2
  // to keep shaft angle continuous through switching and stopping.
  const u = Math.max(0, Math.min(1, (time - 5) / 10));
  const speed = (1 - u) ** 2;
  const angle = 162 * (Math.min(time, 5) + (10 * (1 - (1 - u) ** 3)) / 3);
  rotate('rotor', angle);
  rotate('pointer', angle);
  byId('rpm').textContent =
    '转速 n　' +
    (speed > 0 && speed < 0.001 ? '< 0.1' : (speed * 100).toFixed(1)) +
    '%（相对初速）';
  const next = time < 3.5 ? 0 : time < 5 ? 1 : time < 15 ? 2 : 3;
  if (next === 0) rotate('magnet', 180 * time);
  if (next === stage) return;
  stage = next;
  const ac = stage === 0,
    dc = stage === 2;
  steps.forEach((button, i) =>
    button.setAttribute('aria-pressed', String(i === stage)),
  );
  byId('circuit').setAttribute('class', ac ? 'ac' : dc ? 'dc' : '');
  document
    .querySelector('.blade')
    .setAttribute('transform', ac ? '' : 'rotate(-31 0 46)');
  byId('link').setAttribute('d', ac ? 'M46 115H156' : 'M34 118H144');
  byId('q2').setAttribute('transform', dc ? '' : 'rotate(28 188 216)');
  byId('ac').textContent = ac ? 'Q₁　合上' : 'Q₁　断开';
  byId('dc').textContent = dc ? 'Q₂　合上' : 'Q₂　断开';
  byId('power').textContent = ['三相交流', '切换间隔', '直流励磁', '已断电'][
    stage
  ];
  byId('field').textContent = [
    '旋转磁场',
    '定子断电',
    '直流磁场 · 相对定子静止',
    '磁场消失',
  ][stage];
  if (dc) rotate('magnet', 0);
  byId('magnet').style.display = ac || dc ? '' : 'none';
  byId('torque').style.display = dc ? '' : 'none';
  byId('speed').style.display = stage === 3 ? 'none' : '';
  byId('moment').textContent = [
    '电动转矩 ↻',
    '惯性旋转',
    '制动转矩 T ↺',
    '制动转矩为零',
  ][stage];
}

let frame;
function tick(now) {
  if (last !== undefined) time = (time + Math.min(now - last, 100) / 1000) % 18;
  last = now;
  render();
  frame = requestAnimationFrame(tick);
}
function run(active) {
  cancelAnimationFrame(frame);
  playing = active;
  byId('play').textContent = playing ? '暂停' : '继续';
  last = undefined;
  render();
  if (active) frame = requestAnimationFrame(tick);
}
steps.forEach(
  (button, i) =>
    (button.onclick = () => {
      time = [1, 4, 6, 15][i];
      run(false);
    }),
);
byId('reset').onclick = () => {
  time = 0;
  run(true);
};
byId('play').onclick = () => run(!playing);
document.querySelectorAll('button').forEach(
  (button) =>
    (button.onkeydown = (event) => {
      if (event.key === ' ') event.stopPropagation();
    }),
);
run(playing);
