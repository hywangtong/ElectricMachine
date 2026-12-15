import {
  motor,
  operatingPoint,
  startingResistance,
  startingSpeeds,
  timeStep,
} from './induction-rotor-resistance-starting-model.mjs';

const byId = (id) => document.getElementById(id);
const target = byId('target-torque');
const progress = byId('start-progress');
const play = byId('play-start');
const reset = byId('reset-start');
const status = byId('start-status');
const liveResistance = byId('live-resistance');
const liveSpeed = byId('live-speed');
const liveTorque = byId('live-torque');
const circuit = document.querySelector('.circuit');
const blades = circuit.querySelector('.blades path');
const wipers = circuit.querySelector('.wipers');
const wiperLink = circuit.querySelector('.wiper-link');
const insertedResistance = circuit.querySelector('.inserted-resistance');
const rotorMotion = circuit.querySelector('.rotor-motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const torqueX = (torque) => 65 + torque * 7.7;
const slipY = (slip) => 43 + 204 * slip;
const ratedX = torqueX(motor.ratedTorque);
const ratedY = slipY(motor.ratedSlip);
const phaseHeights = [84, 148, 212];

let initialResistance;
let speeds;
let time = 0;
let frame = 0;
let previousTime;

function drawCalculation(targetTorque) {
  const targetX = torqueX(targetTorque);
  const seriesY = slipY(motor.ratedTorque / targetTorque);
  const origin = `M65 ${slipY(0)}`;
  byId('natural-line').setAttribute('d', `${origin}L${ratedX} ${ratedY}`);
  byId('natural-extension').setAttribute(
    'd',
    `M${ratedX} ${ratedY}L${torqueX(65)} ${slipY((motor.ratedSlip * 65) / motor.ratedTorque)}`,
  );
  byId('series-line').setAttribute('d', `${origin}L${ratedX} ${seriesY}`);
  byId('series-extension').setAttribute(
    'd',
    `M${ratedX} ${seriesY}L${targetX} 247`,
  );
  byId('rated-guide').setAttribute(
    'd',
    `M65 43H${targetX}M48 67L59 ${ratedY}H${ratedX}V247`,
  );
  byId('target-guide').setAttribute('d', `M${targetX} 43V247`);
  byId('rated-point').setAttribute('cx', ratedX);
  byId('rated-point').setAttribute('cy', ratedY);
  byId('target-point').setAttribute('cx', targetX);
  byId('target-point').setAttribute('cy', 247);
  byId('rated-point-label').setAttribute('x', ratedX + 8);
  byId('rated-point-label').setAttribute('y', ratedY + 22);
  byId('rated-torque-label').setAttribute('x', ratedX);
  byId('target-torque-label').setAttribute('x', targetX);
  byId('intercept-label').setAttribute('x', targetX + 9);
  byId('series-label').setAttribute('x', torqueX(targetTorque * 0.56) + 12);
  byId('series-label').setAttribute('y', slipY(0.56) - 7);

  byId('target-value').value = `${targetTorque} N·m`;
  target.setAttribute('aria-valuetext', `${targetTorque} 牛米`);
  byId('resistance-substitution').textContent =
    `(${motor.ratedTorque} / (${motor.ratedSlip} × ${targetTorque}) − 1) × ${motor.rotorResistance}`;
  byId('calculated-resistance').textContent =
    `≈ ${initialResistance.toFixed(2)} Ω / 相`;
}

function drawCircuit(powered, speed, external) {
  const wiperX = 592 - 126 * (external / initialResistance);
  circuit.dataset.powered = powered;
  blades.setAttribute(
    'd',
    [63, 113, 163]
      .map((x) => `M${x} 92L${powered ? x : x - 16} ${powered ? 59 : 61}`)
      .join(' '),
  );
  insertedResistance.setAttribute(
    'd',
    phaseHeights.map((y) => `M${wiperX} ${y}H592`).join(' '),
  );
  wipers.setAttribute(
    'd',
    phaseHeights
      .map((y) => `M412 ${y + 22}H${wiperX}V${y + 9}m-4 5l4 -5 4 5`)
      .join(' '),
  );
  wiperLink.setAttribute('d', `M${wiperX} 112V225`);
  const angle = reducedMotion.matches ? 0 : (time * speed) / 7;
  rotorMotion.setAttribute('transform', `rotate(${angle} 244 148)`);
}

function render() {
  const last = speeds.length - 1;
  const finished = time >= last * timeStep;
  const position = finished ? last : time / timeStep;
  const index = Math.floor(position);
  const fraction = position - index;
  const next = speeds[Math.min(index + 1, last)];
  const speed = speeds[index] + (next - speeds[index]) * fraction;
  const powered = frame !== 0 || time > 0;
  const { external, torque } = operatingPoint(speed, initialResistance);

  drawCircuit(powered, speed, external);
  liveResistance.textContent = `${external.toFixed(2)} Ω`;
  liveSpeed.textContent = `${Math.round(speed)} r/min`;
  liveTorque.textContent = `${(powered ? torque : 0).toFixed(1)} N·m`;
  progress.value = Math.round((1000 * position) / last);
  progress.setAttribute(
    'aria-valuetext',
    `转速 ${Math.round(speed)} 转每分，外串电阻 ${external.toFixed(2)} 欧每相`,
  );
  play.textContent = frame
    ? '暂停'
    : finished
      ? '重播'
      : powered
        ? '继续'
        : '合闸启动';

  const phase = !powered
    ? 'Q 断开 · 滑片位于初始位置'
    : finished
      ? '启动完成 · 外串电阻为零，运行在固有特性上'
      : external > 0
        ? 'Q 闭合 · 滑片同步移动，外串电阻随升速连续减小'
        : '外串电阻为零 · 转速趋近额定值';
  if (status.textContent !== phase) status.textContent = phase;
}

function pause() {
  cancelAnimationFrame(frame);
  frame = 0;
  previousTime = undefined;
}

function tick(timestamp) {
  const end = (speeds.length - 1) * timeStep;
  const elapsed = timestamp - (previousTime ?? timestamp);
  previousTime = timestamp;
  time = Math.min(end, time + elapsed / 1000);
  if (time < end) frame = requestAnimationFrame(tick);
  else pause();
  render();
}

function resetStartup() {
  pause();
  time = 0;
  render();
}

function configure() {
  const targetTorque = target.valueAsNumber;
  initialResistance = startingResistance(targetTorque);
  speeds = startingSpeeds(initialResistance);
  drawCalculation(targetTorque);
  resetStartup();
}

play.addEventListener('click', () => {
  if (frame) {
    pause();
  } else {
    if (time >= (speeds.length - 1) * timeStep) time = 0;
    frame = requestAnimationFrame(tick);
  }
  render();
});
reset.addEventListener('click', resetStartup);
target.addEventListener('input', configure);
progress.addEventListener('input', () => {
  pause();
  time = (speeds.length - 1) * timeStep * (progress.valueAsNumber / 1000);
  render();
});

const rangeKeys = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
];
for (const input of [target, progress]) {
  input.addEventListener('keydown', (event) => {
    if (rangeKeys.includes(event.key) || event.key === ' ')
      event.stopPropagation();
  });
  for (const type of ['touchstart', 'touchend']) {
    input.addEventListener(type, (event) => event.stopPropagation(), {
      passive: true,
    });
  }
}
for (const button of [play, reset]) {
  button.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
}

configure();
