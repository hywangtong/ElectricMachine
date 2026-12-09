import {
  INITIAL_LOAD_STEP_STATE,
  FINAL_LOAD_STEP_STATE,
  LOAD_STEP_SLOWDOWN,
  loadStepTransientState,
  loadStepRotorAngle,
} from './induction-load-step-stability-model.mjs';

const $ = (id) => document.getElementById(id);
const root = document.querySelector('.load-step-lesson');
const controls = document.querySelector('.demo-controls');
const steadyButton = $('steady-button');
const stepButton = $('step-button');
const motionButton = $('motion-button');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const guideStages = [...document.querySelectorAll('[data-guide-stage]')];
const demonstrationDuration = 8;
const scopeWidth = 232;
const scopeHeight = 46;
const motorCenter = { x: 320, y: 310 };
const sectorStart = 15;
const sectorEnd = 165;
let processTime = 0;
let processStarted = false;
let running = false;
let completed = false;
let motionPlaying = !reducedMotion.matches;
let rotorAngle = 0;
let fieldAngle = 0;
let previous = null;
let frame = 0;
let visible = true;
let renderedStage = 0;
let renderedSettled = false;
let scopeTime = 0;
let samples = [{ time: 0, state: INITIAL_LOAD_STEP_STATE }];
let lastSampleTime = 0;

function polarPoint(radius, degrees) {
  const angle = (degrees * Math.PI) / 180;
  return [
    motorCenter.x + radius * Math.cos(angle),
    motorCenter.y - radius * Math.sin(angle),
  ];
}

function annularSector(innerRadius, outerRadius, start, end) {
  const outerStart = polarPoint(outerRadius, start);
  const outerEnd = polarPoint(outerRadius, end);
  const innerEnd = polarPoint(innerRadius, end);
  const innerStart = polarPoint(innerRadius, start);
  const largeArc = end - start > 180 ? 1 : 0;
  return `M${outerStart.join(' ')}A${outerRadius} ${outerRadius} 0 ${largeArc} 0 ${outerEnd.join(' ')}L${innerEnd.join(' ')}A${innerRadius} ${innerRadius} 0 ${largeArc} 1 ${innerStart.join(' ')}Z`;
}

function radialGroup(degrees, content) {
  return `<g transform="translate(${motorCenter.x} ${motorCenter.y}) rotate(${90 - degrees})">${content}</g>`;
}

for (const id of ['stator-clip-path', 'stator-iron', 'stator-outline']) {
  $(id).setAttribute('d', annularSector(194, 288, sectorStart, sectorEnd));
}
for (const id of ['rotor-clip-path', 'rotor-iron', 'rotor-outline']) {
  $(id).setAttribute('d', annularSector(78, 174, sectorStart, sectorEnd));
}

const statorLaminations = [204, 219, 276, 284]
  .map(
    (radius) =>
      `<circle cx="${motorCenter.x}" cy="${motorCenter.y}" r="${radius}" class="stator-laminations" />`,
  )
  .join('');
const statorSlots = Array.from({ length: 18 }, (_, index) => {
  const conductors = Array.from({ length: 9 }, (_, conductor) => {
    const column = conductor % 3;
    const row = Math.floor(conductor / 3);
    return `<rect x="${-11 + column * 8}" y="${-254 + row * 9}" width="6" height="7" rx="1" fill="url(#copper)" />`;
  }).join('');
  return radialGroup(
    90 + index * 20,
    `<path class="stator-slot" d="M-21 -276H21L14 -220L8 -202H-8L-14 -220Z" />
     <rect class="coil-pocket" x="-17" y="-260" width="34" height="39" rx="4" />
     ${conductors}
     <path class="stator-end-winding" d="M-14 -259C-29 -268 -25 -282 0 -285C25 -282 29 -268 14 -259M-9 -260C-20 -269 -18 -277 0 -280C18 -277 20 -269 9 -260M-10 -216Q0 -194 10 -216" />
     <path class="stator-tooth-line" d="M25 -278L17 -204" />`,
  );
}).join('');
$('stator-track').innerHTML = statorLaminations + statorSlots;

const rotorLaminations = [88, 105, 165]
  .map(
    (radius) =>
      `<circle cx="${motorCenter.x}" cy="${motorCenter.y}" r="${radius}" class="rotor-laminations" />`,
  )
  .join('');
const rotorBars = Array.from({ length: 18 }, (_, index) => {
  const highlighted = index === 1;
  return radialGroup(
    90 + index * 20,
    `<path class="rotor-slot" d="M-9 -163H9L7 -119H-7Z" />
     <rect x="-6" y="-158" width="12" height="35" rx="4" fill="${highlighted ? '#f2c14f' : 'url(#copper)'}" stroke="${highlighted ? '#80561d' : '#805637'}" stroke-width="${highlighted ? 2 : 1}" />
     <path d="M-2 -153V-128" stroke="${highlighted ? '#fff2af' : '#edc399'}" stroke-width="2" opacity=".75" />`,
  );
}).join('');
$('rotor-track').innerHTML =
  rotorLaminations +
  `<circle cx="${motorCenter.x}" cy="${motorCenter.y}" r="169" class="rotor-end-ring" />` +
  rotorBars;

const poleShoe = annularSector(176, 192, 62, 118);
const fieldArrows = [70, 90, 110]
  .map((degrees) => {
    const start = polarPoint(171, degrees);
    const end = polarPoint(133, degrees);
    return `<path d="M${start.join(' ')}L${end.join(' ')}" marker-end="url(#field-direction-arrow)" />`;
  })
  .join('');
$('fixed-field').innerHTML =
  `<path class="fixed-pole" d="${poleShoe}" />${fieldArrows}<text class="pole-label" x="320" y="132" text-anchor="middle">N</text><text class="field-caption" x="320" y="215" text-anchor="middle">同步速磁场随动坐标系</text>`;

const scopeChannels = [
  {
    key: 'slip',
    id: 'slip',
    output: 'scope-slip-value',
    max: 0.04,
    format: (value) => `${(value * 100).toFixed(2)}%`,
  },
  {
    key: 'electromagneticForce',
    id: 'force',
    output: 'scope-force-value',
    max: 1100,
    format: (value) => `${value.toFixed(0)} N`,
  },
  {
    key: 'loadForce',
    id: 'load',
    output: 'scope-load-value',
    max: 1100,
    format: (value) => `${value.toFixed(0)} N`,
  },
  {
    key: 'mechanicalPower',
    id: 'power',
    output: 'scope-power-value',
    max: 33000,
    format: (value) => `${(value / 1000).toFixed(2)} kW`,
  },
  {
    key: 'rotorEmf',
    id: 'emf',
    output: 'scope-emf-value',
    max: 5.5,
    format: (value) => `${value.toFixed(2)} V`,
  },
  {
    key: 'rotorCurrent',
    id: 'current',
    output: 'scope-current-value',
    max: 65,
    format: (value) => `${value.toFixed(2)} A`,
  },
];

function currentState() {
  if (completed) return FINAL_LOAD_STEP_STATE;
  if (!processStarted) return INITIAL_LOAD_STEP_STATE;
  return loadStepTransientState(processTime / LOAD_STEP_SLOWDOWN);
}

function traceY(value, max) {
  return scopeHeight - Math.max(0, Math.min(1, value / max)) * 42;
}

function renderScopes(state) {
  const windowStart = Math.max(0, scopeTime - demonstrationDuration);
  const scopeX = (time) =>
    ((time - windowStart) / demonstrationDuration) * scopeWidth;
  for (const channel of scopeChannels) {
    const value = state[channel.key];
    $(channel.output).textContent = channel.format(value);
    const referenceY = traceY(
      INITIAL_LOAD_STEP_STATE[channel.key],
      channel.max,
    );
    $(`reference-${channel.id}`).setAttribute(
      'd',
      `M0 ${referenceY}H${scopeWidth}`,
    );
    const path = samples
      .map((sample, index) => {
        const x = scopeX(sample.time);
        const y = traceY(sample.state[channel.key], channel.max);
        return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join('');
    $(`trace-${channel.id}`).setAttribute('d', path);
    const dot = $(`dot-${channel.id}`);
    dot.setAttribute('cx', scopeX(scopeTime));
    dot.setAttribute('cy', traceY(value, channel.max));
  }
  $('scope-clock').textContent =
    `最近 8 s · t = ${scopeTime.toFixed(1)} s${motionPlaying ? '' : ' · 已暂停'}`;
}

function recordSample(state) {
  if (scopeTime - lastSampleTime < 1 / 30) return;
  samples.push({ time: scopeTime, state });
  lastSampleTime = scopeTime;
  const cutoff = scopeTime - demonstrationDuration;
  while (samples.length > 1 && samples[1].time < cutoff) samples.shift();
}

function updateButtons() {
  const stage = processStarted ? 2 : 1;
  steadyButton.setAttribute('aria-pressed', String(stage === 1));
  stepButton.setAttribute('aria-pressed', String(stage === 2));
  $('step-button-label').textContent = running
    ? '暂停过渡'
    : processStarted && !completed
      ? '继续过渡'
      : completed
        ? '重播负载突减'
        : '负载突减';
  motionButton.textContent = motionPlaying ? '暂停动画' : '继续动画';
  motionButton.setAttribute('aria-pressed', String(!motionPlaying));
}

function renderStage(settled) {
  const stage = processStarted ? 2 : 1;
  if (stage === renderedStage && settled === renderedSettled) return;
  renderedStage = stage;
  renderedSettled = settled;
  root.dataset.stage = String(stage);
  guideStages.forEach((item) => {
    item.classList.toggle('active', Number(item.dataset.guideStage) === stage);
  });
  $('stage-explanation').textContent =
    stage === 1
      ? '阶段 1｜电磁力与负载力平衡，转子以 2900 r/min 匀速运行。'
      : settled
        ? '阶段 2｜新稳态：n = 2962 r/min，Fₑ = F_L = 400 N，各量停止变化。'
        : '阶段 2｜F_L 先突降，Fₑ > F_L 使 n 缓慢上升；s、E₂s、I₂s、Pₘ、Fₑ 随之下降。';
}

function render() {
  const state = currentState();
  const settled =
    completed ||
    Math.abs(state.electromagneticTorque - state.loadTorque) < 0.08;
  root.dataset.accelerating = String(processStarted && !settled);
  $('speed-value').textContent = `n = ${state.speed.toFixed(0)} r/min`;
  $('relative-speed-value').textContent =
    `${(3000 - state.speed).toFixed(0)} r/min`;
  $('relative-speed-trend').textContent = processStarted
    ? `N 极固定 · 转子相对转速 −${(3000 - state.speed).toFixed(0)} r/min`
    : `N 极固定 · 定子 −3000，转子 −${(3000 - state.speed).toFixed(0)} r/min`;
  $('resistance-value').textContent =
    `${state.mechanicalResistance.toFixed(2)} Ω`;
  $('resistance-trend').textContent =
    settled && processStarted
      ? '较原稳态大'
      : processStarted
        ? 's↓ · Rₘ↑'
        : '原稳态';
  $('acceleration-status').textContent = processStarted
    ? settled
      ? 'Fₑ = F_L · 新稳态'
      : 'Fₑ > F_L · 转子加速'
    : 'Fₑ = F_L · 匀速运行';
  $('scope-status').textContent = !processStarted
    ? '持续示波'
    : settled
      ? '新稳态 · 持续示波'
      : '记录过渡';
  $('stator-track').setAttribute(
    'transform',
    `rotate(${-fieldAngle} ${motorCenter.x} ${motorCenter.y})`,
  );
  $('rotor-track').setAttribute(
    'transform',
    `rotate(${rotorAngle - fieldAngle} ${motorCenter.x} ${motorCenter.y})`,
  );
  renderScopes(state);
  renderStage(settled);
}

function tick(now) {
  frame = 0;
  const elapsed =
    previous === null ? 0 : Math.min((now - previous) / 1000, 0.06);
  previous = now;
  scopeTime += elapsed;
  if (running) {
    processTime = Math.min(demonstrationDuration, processTime + elapsed);
    if (processTime === demonstrationDuration) {
      running = false;
      completed = true;
      updateButtons();
    }
  }
  recordSample(currentState());
  rotorAngle = loadStepRotorAngle(rotorAngle, currentState().speed, elapsed);
  fieldAngle = loadStepRotorAngle(fieldAngle, 3000, elapsed);
  render();
  if (motionPlaying && visible && !document.hidden)
    frame = requestAnimationFrame(tick);
}

function syncMotion() {
  if (frame) cancelAnimationFrame(frame);
  previous = null;
  frame =
    motionPlaying && visible && !document.hidden
      ? requestAnimationFrame(tick)
      : 0;
}

function beginStep() {
  const previousState = currentState();
  processTime = 0;
  processStarted = true;
  completed = false;
  running = true;
  motionPlaying = true;
  samples.push(
    { time: scopeTime, state: previousState },
    { time: scopeTime, state: loadStepTransientState(0) },
  );
  lastSampleTime = scopeTime;
  updateButtons();
  render();
  syncMotion();
}

steadyButton.addEventListener('click', () => {
  const previousState = currentState();
  processTime = 0;
  processStarted = false;
  completed = false;
  running = false;
  samples.push(
    { time: scopeTime, state: previousState },
    { time: scopeTime, state: INITIAL_LOAD_STEP_STATE },
  );
  lastSampleTime = scopeTime;
  updateButtons();
  render();
});

stepButton.addEventListener('click', () => {
  if (running) {
    running = false;
    motionPlaying = false;
  } else if (processStarted && !completed) {
    running = true;
    motionPlaying = true;
  } else {
    beginStep();
    return;
  }
  updateButtons();
  render();
  syncMotion();
});

motionButton.addEventListener('click', () => {
  motionPlaying = !motionPlaying;
  if (!motionPlaying) running = false;
  updateButtons();
  render();
  syncMotion();
});

controls.addEventListener('keydown', (event) => {
  if ([' ', 'Enter'].includes(event.key)) event.stopPropagation();
});
for (const type of ['touchstart', 'touchend'])
  controls.addEventListener(type, (event) => event.stopPropagation(), {
    passive: true,
  });

new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncMotion();
}).observe(root);
document.addEventListener('visibilitychange', syncMotion);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    motionPlaying = false;
    running = false;
    updateButtons();
    syncMotion();
  }
});

updateButtons();
render();
syncMotion();
