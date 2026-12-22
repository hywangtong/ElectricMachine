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
  // 示意匀减速，积分得到连续的转子角度。
  const elapsed = Math.max(0, Math.min(10, time - 5));
  const speed = 1 - elapsed / 10;
  const angle = 162 * (Math.min(time, 5) + elapsed * (1 - elapsed / 20));
  rotate('rotor', angle);
  rotate('pointer', angle);
  byId('rpm').textContent =
    '转速 n　' +
    (speed > 0 && speed < 0.001 ? '< 0.1' : (speed * 100).toFixed(1)) +
    '%（相对初速）';
  const next = time < 3.5 ? 0 : time < 5 ? 1 : time < 15 ? 2 : 3;
  if (next === 0) rotate('magnet', 180 * time);
  if (next === 2) rotate('magnet', -180 * elapsed);
  if (next === stage) return;
  stage = next;
  const energized = stage === 0 || stage === 2;
  steps.forEach((button, i) =>
    button.setAttribute('aria-pressed', String(i === stage)),
  );
  const circuit = byId('circuit');
  circuit.classList.toggle('reverse', stage !== 0);
  circuit.classList.toggle('off', !energized);
  byId('gap').style.display = energized ? 'none' : '';
  byId('sequence').textContent =
    stage === 0 ? '定子 A → B → C' : '定子 C → B → A';
  byId('resistance').textContent = stage === 0 ? '转子短接' : '转子串 Rᵦ';
  byId('power').textContent = [
    '正相序供电',
    '断电换相',
    '反相序供电',
    '已断电',
  ][stage];
  byId('field').textContent = [
    '旋转磁场 ↻',
    '定子断电',
    '旋转磁场 ↺',
    '磁场消失',
  ][stage];
  byId('magnet').style.display = energized ? '' : 'none';
  byId('torque').style.display = stage === 2 ? '' : 'none';
  byId('speed').style.display = stage === 3 ? 'none' : '';
  byId('moment').textContent = [
    '电动转矩 ↻',
    '惯性旋转',
    '制动转矩 T ↺',
    '断电后 T = 0',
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
