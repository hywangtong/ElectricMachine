import {
  createStartingTrajectory,
  sampleStartingTrajectory,
  startingOperatingPoint,
  startingVoltageShares,
} from './induction-reduced-voltage-starting-model.mjs';

const number = (value, digits = 1) => value.toFixed(digits);
const playbackRate = 0.8;
const phaseY = [110, 230, 350];
const root = document.getElementById('starting-demo');

function circuit() {
  const motorEntry = [555, 500, 555];
  const phases = phaseY
    .map((y, index) => {
      const bypassY = y - 50;
      const entry = motorEntry[index];
      return `<g data-phase-line="${index}">
        <path class="wire" d="M100 ${y}H130M170 ${y}H195M229 ${y}H255M299 ${y}H320M370 ${y}H${entry}" />
        <path class="main-switch" data-part="main-switch" d="M130 ${y}L166 ${y - 22}" />
        <rect class="fuse" x="195" y="${y - 12}" width="34" height="24" rx="3" />
        <g class="external" data-part="external">
          <rect x="255" y="${y - 11}" width="44" height="22" rx="2" />
          <path class="reactor" d="M320 ${y}c0-18 16-18 16 0s16 18 16 0 16-18 16 0h2" />
        </g>
        <path class="bypass-wire" d="M240 ${y}V${bypassY}H280M330 ${bypassY}H440V${y}" />
        <path class="bypass-switch" data-part="bypass-switch" d="M280 ${bypassY}L320 ${bypassY - 20}" />
        <path class="current-flow" data-part="flow" data-entry="${entry}" />
        <text x="150" y="${y - 29}">Q₁</text>
        <text x="212" y="${y - 20}">FU</text>
        <text class="external-text" x="277" y="${y - 20}">Rₛ</text>
        <text class="external-text" x="345" y="${y - 20}">Xₛ</text>
        <text class="small" x="82" y="${y - 7}">L${index + 1}</text>
      </g>`;
    })
    .join('');
  const rotorBars = Array.from({ length: 8 }, (_, index) => {
    const angle = (index * Math.PI) / 4;
    const x1 = 590 + Math.cos(angle) * 18;
    const y1 = 230 + Math.sin(angle) * 18;
    const x2 = 590 + Math.cos(angle) * 50;
    const y2 = 230 + Math.sin(angle) * 50;
    return `<path class="rotor-bar" d="M${x1} ${y1}L${x2} ${y2}" />`;
  }).join('');
  return `<svg class="circuit" viewBox="0 0 740 430" role="img" aria-labelledby="starting-title starting-desc">
    <title id="starting-title">定子串阻抗减压启动三相三线电路</title>
    <desc id="starting-desc">L1、L2、L3 三条独立电源线分别经过主开关 Q1、熔断器、串联电阻和电抗接入异步电机。每相 Q2 只旁路本相启动阻抗，三相开关同步动作。等效反电势达到 150 伏后 Q2 自动闭合。绿色虚线表示各相电流路径，电机内部转子随转速转动。</desc>
    <defs>
      <marker id="emf-direction" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0 10 5 0 10Z" fill="#287f70" />
      </marker>
    </defs>
    <rect class="source-box" x="20" y="60" width="80" height="330" rx="12" />
    <text x="60" y="90" style="font-weight:700">三相电源</text>
    <text class="small" x="60" y="145">380 V</text>
    <text class="small" x="60" y="166">50 Hz</text>
    ${phases}
    <text class="switch-text" data-part="q2-label" x="305" y="27">Q₂ 断开</text>
    <ellipse class="motor-shell" cx="590" cy="230" rx="90" ry="130" />
    <g data-part="rotor"><circle class="motor-rotor" cx="590" cy="230" r="65" />${rotorBars}</g>
    <text x="590" y="224" style="font-size:22px;font-weight:700">M</text>
    <text x="590" y="253">3～</text>
    <path class="emf-opposition" d="M630 387H550" marker-end="url(#emf-direction)" />
    <text class="emf-text" x="590" y="414">等效反电势 Eb</text>
    <text class="small" data-part="circuit-state" x="300" y="391">启动阻抗串入三相定子回路</text>
    <text class="small" x="310" y="417">L1、L2、L3 独立连接，Q₁ / Q₂ 三相同步动作</text>
  </svg>`;
}

root.querySelector('.circuit-host').innerHTML = circuit();
const part = (name) => root.querySelector(`[data-part="${name}"]`);
const value = (name, text) => {
  const element = root.querySelector(`[data-value="${name}"]`);
  if (element.textContent !== text) element.textContent = text;
};
const play = root.querySelector('[data-action="play"]');
const progress = root.querySelector('input');
const trajectory = createStartingTrajectory();
const state = {
  elapsed: 0,
  powered: false,
  running: false,
  angle: 0,
  offset: 0,
};
progress.max = trajectory.finishTime;

function render() {
  const point = state.powered
    ? sampleStartingTrajectory(trajectory, state.elapsed)
    : startingOperatingPoint(0, false);
  const finished = state.elapsed >= trajectory.finishTime;
  const shares = startingVoltageShares(point);
  play.textContent = state.running
    ? '暂停观察'
    : finished
      ? '重新启动'
      : state.powered
        ? '继续启动'
        : '启动电机';
  play.setAttribute('aria-pressed', String(state.running));
  progress.value = state.elapsed;
  value('terminal', `${number(point.terminalVoltage)} V`);
  value('emf', `${number(point.emf)} V`);
  value('external', `${number(point.startingDrop)} V`);
  value('current', `${number(point.statorCurrent)} A`);
  value('speed', `${number(point.speed, 0)} r/min`);
  value('emf-share', `${number(shares.emf)}%`);
  value('external-share', `${number(shares.starting)}%`);
  root.querySelector('[data-bar="emf"]').style.width = `${shares.emf}%`;
  root.querySelector('[data-bar="external"]').style.width =
    `${shares.starting}%`;
  root.querySelectorAll('[data-part="main-switch"]').forEach((sw, index) => {
    const y = phaseY[index];
    sw.setAttribute(
      'd',
      state.powered ? `M130 ${y}H170` : `M130 ${y}L166 ${y - 22}`,
    );
    sw.classList.toggle('closed', state.powered);
  });
  root.querySelectorAll('[data-part="bypass-switch"]').forEach((sw, index) => {
    const y = phaseY[index] - 50;
    sw.setAttribute(
      'd',
      point.bypassed ? `M280 ${y}H330` : `M280 ${y}L320 ${y - 20}`,
    );
    sw.classList.toggle('closed', point.bypassed);
  });
  root.querySelectorAll('[data-part="external"]').forEach((external) => {
    external.classList.toggle('cut', point.bypassed);
  });
  root.querySelectorAll('[data-part="flow"]').forEach((flow, index) => {
    const y = phaseY[index];
    const bypassY = y - 50;
    const entry = Number(flow.dataset.entry);
    flow.setAttribute(
      'd',
      point.bypassed
        ? `M100 ${y}H240V${bypassY}H440V${y}H${entry}`
        : `M100 ${y}H${entry}`,
    );
    flow.style.opacity = state.powered ? '0.82' : '0';
    flow.style.strokeDashoffset = -state.offset;
  });
  part('rotor').setAttribute('transform', `rotate(${state.angle} 590 230)`);
  part('q2-label').textContent = point.bypassed ? 'Q₂ 已闭合' : 'Q₂ 断开';
  part('circuit-state').textContent = point.bypassed
    ? '三相启动阻抗已被 Q₂ 短接 · Uₛ = 0'
    : '启动阻抗串入三相定子回路';
  value(
    'balance',
    state.powered
      ? `定子内压降 |I₁Z₁| = ${number(point.statorDrop)} V · 电压按相量合成`
      : '待启动：Q₁、Q₂ 均断开，启动阻抗全部串入',
  );
  const phase = !state.powered
    ? '待启动 · Q₁、Q₂ 断开 · Zₛ 全部串入'
    : finished
      ? `启动完成 · Q₂ 短接阻抗，电机以 ${number(point.speed, 0)} r/min 稳定运行`
      : point.bypassed
        ? 'Q₂ 已闭合 · 阻抗被短接，端电压升至 220 V，继续加速'
        : '限流升速 · Q₁ 闭合、Q₂ 断开 · Eb < 150 V';
  value(
    'phase',
    state.running
      ? phase
      : state.powered && !finished
        ? `已暂停 · ${phase}`
        : phase,
  );
  root.dataset.running = String(state.running);
  root.dataset.bypassed = String(point.bypassed);
  root.dataset.finished = String(finished);
}

function start() {
  if (state.elapsed >= trajectory.finishTime) state.elapsed = 0;
  state.powered = true;
  state.running = true;
  render();
}

play.addEventListener('click', () => {
  if (state.running) {
    state.running = false;
    render();
  } else start();
});
root.querySelector('[data-action="reset"]').addEventListener('click', () => {
  Object.assign(state, {
    elapsed: 0,
    powered: false,
    running: false,
    angle: 0,
    offset: 0,
  });
  render();
});
progress.addEventListener('input', () => {
  Object.assign(state, {
    elapsed: Number(progress.value),
    powered: true,
    running: false,
  });
  render();
});

let previousTime;
function frame(now) {
  const dt =
    previousTime === undefined
      ? 0
      : Math.min(0.05, (now - previousTime) / 1000);
  previousTime = now;
  if (state.running && !document.hidden) {
    state.elapsed = Math.min(
      trajectory.finishTime,
      state.elapsed + dt * playbackRate,
    );
    const point = sampleStartingTrajectory(trajectory, state.elapsed);
    state.angle = (state.angle + dt * point.speed * 0.24) % 360;
    state.offset += dt * point.statorCurrent * 3;
    if (state.elapsed >= trajectory.finishTime) state.running = false;
    render();
  }
  requestAnimationFrame(frame);
}
render();
requestAnimationFrame(frame);
