import {
  duration,
  loadTorque,
  stages,
  startingState,
  startingTorque,
  switchingTorque,
  torqueAtSpeed,
} from './induction-rotor-stepped-starting-model.mjs';

const byId = (id) => document.getElementById(id);
const page = document.querySelector('.rotor-starting');
const phasePositions = [162, 266, 370];

byId('stator-lines').innerHTML = phasePositions
  .map((x) => {
    const edge = x === 266 ? 'V101' : `V95L${266 + (x - 266) * 0.36} 118`;
    return `
      <g class="stator">
        <path class="wire" d="M${x} 34V55M${x} 82${edge}" />
        <circle class="terminal" cx="${x}" cy="29" r="5" />
        <path class="contact open" d="M${x} 55l-12 23" />
        <path class="contact closed" d="M${x} 55V82" />
        <circle class="junction" cx="${x}" cy="55" r="3" />
        <circle class="junction" cx="${x}" cy="82" r="3" />
      </g>`;
  })
  .join('');

function resistorSection(x, y, index) {
  const bypass = x + 43;
  return `
    <g class="resistor r${index}">
      <path class="wire" d="M${x} ${y}v14m0 33v13" />
      <rect x="${x - 8}" y="${y + 14}" width="16" height="33" rx="2" />
    </g>
    <g class="bypass q${index}">
      <path class="wire" d="M${x} ${y}h43v17M${x} ${y + 60}h43v-17" />
      <path class="contact open" d="M${bypass} ${y + 17}l-11 22" />
      <path class="contact closed" d="M${bypass} ${y + 17}v26" />
      <circle class="junction" cx="${bypass}" cy="${y + 17}" r="2.7" />
      <circle class="junction" cx="${bypass}" cy="${y + 43}" r="2.7" />
    </g>
    <circle class="junction" cx="${x}" cy="${y}" r="3" />
    <circle class="junction" cx="${x}" cy="${y + 60}" r="3" />`;
}

byId('rotor-lines').innerHTML = `
  <path class="wire rotor" d="M162 413H370" />
  ${phasePositions
    .map((x) => {
      const from =
        x === 266 ? 'M266 195V217' : `M${266 + (x - 266) * 0.28} 183L${x} 217`;
      return `
        <path class="wire rotor" d="${from}V256m0 60v27m0 60v10" />
        <circle class="terminal" cx="${x}" cy="217" r="5" />
        <circle class="junction" cx="${x}" cy="413" r="3" />
        ${resistorSection(x, 256, 1)}
        ${resistorSection(x, 343, 2)}`;
    })
    .join('')}`;

const plotX = (torque) => 72 + torque * 650;
const plotY = (speed) => 325 - speed * 287;
const chartPoint = (torque, speed) =>
  `${plotX(torque).toFixed(2)} ${plotY(speed).toFixed(2)}`;
const curveNames = ['a', 'b', 'c'];
const resistanceSymbols = ['R₂₂', 'R₂₁', 'R₂₀'];

function curvePath(criticalSlip, from, to, segments) {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const speed = from + ((to - from) * index) / segments;
    return `${index ? 'L' : 'M'}${chartPoint(torqueAtSpeed(speed, criticalSlip), speed)}`;
  }).join('');
}

byId('torque-guides').innerHTML = [
  [loadTorque, 'T', 'L', 'load'],
  [switchingTorque, 'T', '2', 'limit'],
  [startingTorque, 'T', '1', 'limit'],
]
  .map(([torque, symbol, subscript, kind]) => {
    const x = plotX(torque);
    return `<path class="torque-guide ${kind}" d="M${x} 325V28" />
      <text class="symbol guide-label ${kind}" x="${x}" y="350" text-anchor="middle">${symbol}<tspan baseline-shift="sub" font-size="14">${subscript}</tspan></text>`;
  })
  .join('');

byId('curves').innerHTML = stages
  .map(({ criticalSlip }, index) => {
    const name = curveNames[index];
    const path = curvePath(criticalSlip, 1, 1 - criticalSlip * 1.055, 140);
    return `<g class="curve-${name}">
      <path class="curve" d="${path}" />
      <path class="trace" id="trace-${name}" />
      <text class="symbol curve-label" x="740" y="${plotY(1 - criticalSlip) + 6}">${name} (${resistanceSymbols[index]})</text>
    </g>`;
  })
  .join('');

byId('jumps').innerHTML = stages
  .slice(1)
  .map(({ startSpeed }, index) => {
    return `<path class="jump" data-after="${index + 1}" d="M${plotX(switchingTorque) + 9} ${plotY(startSpeed)}H${plotX(startingTorque) - 13}" marker-end="url(#jump-tip)" />`;
  })
  .join('');

const waypoints = [
  ['a₁', 0, startingTorque, stages[0].startSpeed, 14, -11],
  ['a₂', 0, switchingTorque, stages[0].endSpeed, -27, 18],
  ['b₁', 1, startingTorque, stages[1].startSpeed, 13, 17],
  ['b₂', 1, switchingTorque, stages[1].endSpeed, -27, 19],
  ['c₁', 2, startingTorque, stages[2].startSpeed, 12, -11],
  ['p', 2, loadTorque, stages[2].endSpeed, -17, -11],
];
byId('waypoints').innerHTML = waypoints
  .map(([label, index, torque, speed, dx, dy]) => {
    return `<g class="waypoint curve-${curveNames[index]}" transform="translate(${chartPoint(torque, speed)})">
      <circle r="5" />
      <text class="symbol" x="${dx}" y="${dy}">${label}</text>
    </g>`;
  })
  .join('');

const stageTitles = ['两段电阻串入', 'Q₂ 闭合', 'Q₁ 闭合'];
const totalResistances = [
  'R₂₂ = R₂ + R<sub>ST1</sub> + R<sub>ST2</sub>',
  'R₂₁ = R₂ + R<sub>ST1</sub>',
  'R₂₀ = R₂',
];
const eventDescriptions = {
  switch: [
    '合上总开关 Q，从静止点 a₁ 开始启动，电磁转矩为 T₁。',
    'Rₛₜ₂ 被短接。a₂ → b₁，转速不变，电磁转矩从 T₂ 跃升到 T₁。',
    'Rₛₜ₁ 被短接。b₂ → c₁，转速不变，电磁转矩从 T₂ 跃升到 T₁。',
  ],
  accelerate: [
    '沿特性 a 升速，工作点从 a₁ 向 a₂ 移动，转矩逐渐下降。',
    '沿特性 b 继续升速，工作点从 b₁ 向 b₂ 移动。',
    '沿固有特性 c 继续升速，电磁转矩逐渐降至负载转矩。',
  ],
  threshold: [
    '到达 a₂，电磁转矩降至 T₂，接下来闭合 Q₂。',
    '到达 b₂，电磁转矩再次降至 T₂，接下来闭合 Q₁。',
  ],
  steady: ['', '', '工作点稳定在 p，电磁转矩 T 等于负载转矩 Tₗ。'],
};

const stageButtons = [...document.querySelectorAll('[data-stage]')];
const traces = curveNames.map((name) => byId(`trace-${name}`));
const jumps = [...document.querySelectorAll('.jump')];
const points = [...document.querySelectorAll('.waypoint')];
const waypointTimes = [
  0,
  stages[1].start,
  stages[1].switchAt,
  stages[2].start,
  stages[2].switchAt,
  duration,
];
const play = byId('play');
const reset = byId('reset');
const workPoint = byId('work-point');
const speedValue = byId('speed-value');
const torqueValue = byId('torque-value');
let elapsed = null;
let stopAt = duration;
let frameId = null;
let previousTime;
let lastStatus;

function render() {
  const state = elapsed === null ? null : startingState(elapsed);
  const index = state?.curve ?? -1;
  const status = state ? `${index}-${state.event}` : 'idle';
  if (status !== lastStatus) {
    lastStatus = status;
    page.dataset.curve = curveNames[index] ?? 'idle';
    byId('switch-status').textContent =
      ['Q 闭合', 'Q、Q₂ 闭合', 'Q、Q₂、Q₁ 均闭合'][index] ?? 'Q、Q₁、Q₂ 均断开';
    byId('stage-title').textContent =
      state?.event === 'steady'
        ? '稳定运行'
        : (stageTitles[index] ?? '准备启动');
    byId('stage-description').textContent = state
      ? eventDescriptions[state.event][index]
      : '定子尚未通电，转子每相接入两段启动电阻。';
    byId('total-resistance').innerHTML = totalResistances[Math.max(0, index)];
    stageButtons.forEach((button, buttonIndex) => {
      if (buttonIndex === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    jumps.forEach((jump) => {
      jump.classList.toggle('visited', index >= Number(jump.dataset.after));
    });
    points.forEach((point, pointIndex) => {
      point.classList.toggle(
        'visited',
        elapsed !== null && elapsed >= waypointTimes[pointIndex],
      );
    });
  }

  traces.forEach((trace, traceIndex) => {
    const stage = stages[traceIndex];
    const end = traceIndex === index ? state.speed : stage.endSpeed;
    if (traceIndex > index || end <= stage.startSpeed) {
      trace.removeAttribute('d');
    } else {
      trace.setAttribute(
        'd',
        curvePath(stage.criticalSlip, stage.startSpeed, end, 40),
      );
    }
  });
  workPoint.setAttribute('visibility', state ? 'visible' : 'hidden');
  if (state) {
    workPoint.setAttribute(
      'transform',
      `translate(${chartPoint(state.torque, state.speed)})`,
    );
  }
  speedValue.textContent = `${Math.round((state?.speed ?? 0) * 100)}%`;
  torqueValue.textContent = `${Math.round((state?.torque ?? 0) * 100)}%`;
}

function updateControls() {
  play.textContent =
    frameId !== null
      ? '暂停'
      : elapsed === null
        ? '播放启动'
        : elapsed === duration
          ? '重播启动'
          : '继续播放';
  reset.disabled = elapsed === null;
}

function tick(now) {
  elapsed = Math.min(stopAt, elapsed + now - (previousTime ?? now));
  previousTime = now;
  render();
  if (elapsed < stopAt) frameId = requestAnimationFrame(tick);
  else {
    frameId = null;
    updateControls();
  }
}

function startPlayback() {
  previousTime = undefined;
  render();
  frameId = requestAnimationFrame(tick);
  updateControls();
}

function pausePlayback() {
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
}

play.addEventListener('click', () => {
  if (frameId !== null) pausePlayback();
  else {
    if (elapsed === null || elapsed === duration) elapsed = 0;
    if (elapsed >= stopAt) stopAt = duration;
    startPlayback();
  }
  updateControls();
});

reset.addEventListener('click', () => {
  pausePlayback();
  elapsed = null;
  stopAt = duration;
  render();
  updateControls();
});

stageButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    pausePlayback();
    elapsed = stages[index].start;
    stopAt = stages[index + 1]?.start ?? duration;
    startPlayback();
  });
});

document.querySelector('.controls').addEventListener('keydown', (event) => {
  if (event.key === ' ' && event.target instanceof HTMLButtonElement) {
    event.stopPropagation();
  }
});

render();
updateControls();
