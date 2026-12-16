import {
  barLayers,
  bypassAt,
  deepBarState,
  doubleCageState,
  duration,
  rotorState,
  steadyAt,
  steelPlateState,
  steelLayers,
  woundRotorState,
} from './induction-rotor-starting-model.mjs';

const lesson = document.querySelector('.rotor-starting-design');
const wound = lesson.dataset.startingMode === 'wound';
const play = lesson.querySelector('[data-play]');
const reset = lesson.querySelector('[data-reset]');
const slider = lesson.querySelector('input[type="range"]');
const timeReadout = lesson.querySelector('[data-time]');
const speedReadout = lesson.querySelector('[data-speed]');
const frequencyReadout = lesson.querySelector('[data-frequency]');
const stageReadout = lesson.querySelector('[data-stage]');
const chart = lesson.querySelector('.resistance-chart');
const x = (t) => 47 + (851 * t) / duration;
const y = (r) => 96 - (73 * r) / (wound ? 1 : 4);
const chartTimes = Array.from({ length: 121 }, (_, i) => (i * duration) / 120);
if (wound)
  chartTimes.splice(chartTimes.indexOf(bypassAt), 0, bypassAt - 0.00001);

function resistanceLine(model) {
  return chartTimes
    .map((t, i) => {
      const resistance = model(t, rotorState(t).slip);
      return `${i ? 'L' : 'M'}${x(t).toFixed(2)} ${y(resistance).toFixed(2)}`;
    })
    .join(' ');
}

const firstLine = resistanceLine(
  wound
    ? (t, slip) => woundRotorState(t, slip).resistance
    : (_, slip) => deepBarState(slip).resistance,
);
const secondLine = wound
  ? ''
  : resistanceLine((_, slip) => doubleCageState(slip).resistance);
const chartTicks = (wound ? [0, 0.5, 1] : [0, 1, 2, 3, 4])
  .map(
    (r) =>
      `<path class="chart-axis" d="M47 ${y(r)}H898" opacity="${r ? 0.35 : 1}" />
   <text x="37" y="${y(r) + 4}" text-anchor="end">${r}</text>`,
  )
  .join('');
chart.innerHTML = `
  <rect x="${x(steadyAt)}" y="18" width="${x(duration) - x(steadyAt)}" height="78" fill="#e8f4ec" />
  <text x="${x(steadyAt) + 12}" y="15">稳定运行</text>
  ${chartTicks}
  <path class="chart-axis" d="M47 17V96" />
  ${[0, 3, 6, 9, 12].map((t) => `<text x="${x(t)}" y="115" text-anchor="middle">${t}${t === 12 ? ' s' : ''}</text>`).join('')}
  ${
    wound
      ? `<path class="chart-event" d="M${x(bypassAt)} 19V96" />
    <text x="${x(bypassAt) - 8}" y="15" text-anchor="end">旁路闭合</text>`
      : ''
  }
  <path class="resistance-line" d="${firstLine}" />
  ${wound ? '' : `<path class="resistance-line second-line" d="${secondLine}" />`}
  <line class="chart-cursor" y1="18" y2="96" />
  <circle class="current-point" r="5" />
  ${wound ? '' : '<circle class="current-point second-point" r="5" />'}
`;

const cursor = chart.querySelector('.chart-cursor');
const [firstPoint, secondPoint] = chart.querySelectorAll('.current-point');

function point(element, t, resistance) {
  element.setAttribute('cx', x(t));
  element.setAttribute('cy', y(resistance));
}

function svgElement(parent, name, attributes) {
  const element = document.createElementNS(parent.namespaceURI, name);
  for (const [key, value] of Object.entries(attributes))
    element.setAttribute(key, value);
  parent.append(element);
  return element;
}

function currentMarkers(group, sites, radius) {
  const path = svgElement(group, 'path', { class: 'current-markers' });
  let lastCount = -1;
  let lastDirection = null;
  return (count, wave) => {
    const direction = wave >= 0;
    path.style.opacity = 0.38 + 0.62 * Math.abs(wave);
    if (count === lastCount && direction === lastDirection) return;
    lastCount = count;
    lastDirection = direction;
    const mark = radius * 0.46;
    path.setAttribute(
      'd',
      sites
        .slice(0, count)
        .map(([x, y]) => {
          const ring = `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0`;
          return direction
            ? `${ring}M${x - 0.25} ${y}h0.5`
            : `${ring}M${x - mark} ${y - mark}l${mark * 2} ${mark * 2}m${-mark * 2} 0l${mark * 2} ${-mark * 2}`;
        })
        .join(' '),
    );
  };
}

function fluxArrows(svg, id) {
  const defs = svgElement(svg, 'defs', {});
  const marker = svgElement(defs, 'marker', {
    id,
    viewBox: '0 0 8 8',
    refX: '7',
    refY: '4',
    markerWidth: '4.6',
    markerHeight: '4.6',
    orient: 'auto-start-reverse',
  });
  svgElement(marker, 'path', { d: 'M0 0l8 4-8 4Z', class: 'flux-arrowhead' });

  return (path, amplitude, wave) => {
    const forward = wave >= 0;
    const arrow = `url(#${id})`;
    path.setAttribute('marker-end', forward ? arrow : 'none');
    path.setAttribute('marker-start', forward ? 'none' : arrow);
    path.style.opacity = amplitude * (0.47 + 0.53 * Math.abs(wave));
  };
}

function markerRow(group, y, start, step, count, stride, offset, radius) {
  const sites = Array.from({ length: count }, (_, i) => [
    start + step * ((i * stride + offset) % count),
    y,
  ]);
  return currentMarkers(group, sites, radius);
}

function woundRenderer() {
  const contactor = lesson.querySelector('[data-contactor]');
  const note = lesson.querySelector('[data-circuit-note]');
  const resistance = lesson.querySelector('[data-wound-resistance]');
  const penetration = lesson.querySelector('[data-steel-penetration]');
  const current = lesson.querySelector('[data-steel-current]');
  const field = lesson.querySelector('[data-steel-flux]');
  const renderFlux = fluxArrows(field.ownerSVGElement, 'steel-flux-arrow');
  const layers = Array.from({ length: steelLayers }, (_, i) => {
    const y = 46 + (146 * i) / (steelLayers - 1);
    return {
      markers: markerRow(current, y, 56, 16.95, 12, 5, i, 4.6),
      flux: svgElement(field, 'path', { d: `M321 ${y}H504` }),
    };
  });

  return (time, { slip, phase }) => {
    const state = woundRotorState(time, slip);
    lesson.classList.toggle('is-bypassed', state.bypassed);
    contactor.textContent = state.bypassed ? '旁路闭合' : '旁路断开';
    note.textContent = state.bypassed
      ? '旁路短接三相线圈。转子仍有低频电流，变阻器中的磁场与涡流示意熄灭。'
      : '三相转子电流流过频敏变阻器。加速时，铁耗随转子频率降低，外串等效电阻连续减小。';
    const plate = steelPlateState(slip);
    penetration.textContent = state.bypassed
      ? '变阻器已旁路'
      : `中心 / 表面磁场 ${Math.round(100 * plate[(steelLayers - 1) / 2].field)}%`;
    current.style.opacity = state.bypassed ? 0 : 0.42 + 0.58 * Math.sqrt(slip);
    plate.forEach((sample, i) => {
      const { markers, flux } = layers[i];
      markers(
        state.bypassed ? 0 : Math.round(sample.current * 12),
        Math.cos(phase + sample.currentPhase),
      );
      renderFlux(
        flux,
        state.bypassed ? 0 : sample.field,
        Math.cos(phase + sample.fieldPhase),
      );
    });
    resistance.textContent = state.resistance.toFixed(2);
    point(firstPoint, time, state.resistance);
  };
}

function cageRenderer() {
  const deepCurrent = lesson.querySelector('[data-deep-current]');
  const densityCurve = lesson.querySelector('[data-density-curve]');
  const densityRatio = lesson.querySelector('[data-density-ratio]');
  const deepResistance = lesson.querySelector('[data-deep-resistance]');
  const doubleResistance = lesson.querySelector('[data-double-resistance]');
  const layers = Array.from({ length: 10 }, (_, i) =>
    markerRow(deepCurrent, 53 + (132 * i) / 9, 131, 10.25, 8, 3, i, 3.65),
  );
  const deepFlux = [...lesson.querySelectorAll('[data-deep-flux]')];
  const renderDeepFlux = fluxArrows(
    deepCurrent.ownerSVGElement,
    'deep-flux-arrow',
  );
  const commonFlux = lesson.querySelector('[data-double-flux="common"]');
  const innerFlux = [...lesson.querySelectorAll('[data-double-flux="inner"]')];
  const renderDoubleFlux = fluxArrows(
    commonFlux.ownerSVGElement,
    'double-flux-arrow',
  );
  const cageSites = [
    [0, 0],
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [0, -1.5],
    [0, 1.5],
    [-1.5, 0],
    [1.5, 0],
  ];
  const cages = ['outer', 'inner'].map((name) => ({
    bar: lesson.querySelector(`[data-${name}-bar]`),
    readout: lesson.querySelector(`[data-${name}-share]`),
    markers: currentMarkers(
      lesson.querySelector(`[data-${name}-current]`),
      cageSites.map(([x, y]) => [
        158 + x * (name === 'outer' ? 9.5 : 14),
        (name === 'outer' ? 75 : 161) + y * (name === 'outer' ? 9.5 : 14),
      ]),
      name === 'outer' ? 3.35 : 4.35,
    ),
  }));

  return (time, { slip, phase }) => {
    const deep = deepBarState(slip);
    const doubleCage = doubleCageState(slip);
    densityCurve.setAttribute(
      'd',
      deep.density
        .map(
          (fraction, i) =>
            `${i ? 'L' : 'M'}${319 + 179 * fraction} ${56 + (131 * i) / (barLayers - 1)}`,
        )
        .join(' '),
    );
    layers.forEach((markers, i) => {
      const sample = Math.round((i * (barLayers - 1)) / (layers.length - 1));
      markers(
        Math.round(deep.density[sample] * 8),
        Math.cos(phase + deep.currentPhase[sample]),
      );
    });
    deepFlux.forEach((path) => {
      const sample = deep.slotField[Number(path.dataset.deepFlux)];
      renderDeepFlux(path, sample.magnitude, Math.cos(phase + sample.phase));
    });
    densityRatio.textContent = `槽口 / 槽底 ≈ ${deep.surfaceToBottom.toFixed(1)}`;
    const outerPercent = Math.round(100 * doubleCage.outerShare);
    [outerPercent, 100 - outerPercent].forEach((percent, i) => {
      const { bar, markers, readout } = cages[i];
      const offset = i === 0 ? doubleCage.outerPhase : doubleCage.innerPhase;
      bar.setAttribute('width', (172 * percent) / 100);
      markers(
        Math.round((cageSites.length * percent) / 100),
        Math.cos(phase + offset),
      );
      readout.textContent = `${percent}%`;
    });
    renderDoubleFlux(
      commonFlux,
      0.84,
      Math.cos(phase + doubleCage.commonFieldPhase),
    );
    innerFlux.forEach((path, i) =>
      renderDoubleFlux(
        path,
        (1 - doubleCage.outerShare) * (i === 0 ? 1 : 0.65),
        Math.cos(phase + doubleCage.innerPhase),
      ),
    );
    deepResistance.textContent = deep.resistance.toFixed(2);
    doubleResistance.textContent = doubleCage.resistance.toFixed(2);
    point(firstPoint, time, deep.resistance);
    point(secondPoint, time, doubleCage.resistance);
  };
}

const renderMechanism = wound ? woundRenderer() : cageRenderer();
let time = 0;
let frame = null;
let previousStamp = null;

function render() {
  const state = rotorState(time);
  slider.value = time;
  timeReadout.value = `${time.toFixed(2)} s / ${duration} s`;
  slider.setAttribute(
    'aria-valuetext',
    `${time.toFixed(2)} 秒，共 ${duration} 秒`,
  );
  speedReadout.textContent = `${((1 - state.slip) * 100).toFixed(1)}%`;
  frequencyReadout.textContent = `${state.frequency.toFixed(2)} Hz`;
  stageReadout.textContent =
    time >= steadyAt
      ? '稳定运行'
      : wound && time >= bypassAt
        ? '旁路后升速'
        : time < 0.5
          ? '刚启动'
          : '加速中';
  cursor.setAttribute('x1', x(time));
  cursor.setAttribute('x2', x(time));
  renderMechanism(time, state);
}

function pause() {
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;
  previousStamp = null;
  play.textContent = time >= duration ? '重播' : time > 0 ? '继续' : '开始演示';
}

function advance(stamp) {
  if (previousStamp !== null) {
    time = Math.min(
      duration,
      time + Math.min(stamp - previousStamp, 100) / 1000,
    );
  }
  render();
  if (time >= duration) {
    pause();
    return;
  }
  previousStamp = stamp;
  frame = requestAnimationFrame(advance);
}

play.addEventListener('click', () => {
  if (frame !== null) {
    pause();
    return;
  }
  if (time >= duration) time = 0;
  play.textContent = '暂停';
  frame = requestAnimationFrame(advance);
});

reset.addEventListener('click', () => {
  time = 0;
  pause();
  render();
});

slider.addEventListener('input', () => {
  time = slider.valueAsNumber;
  pause();
  render();
});

slider.addEventListener('pointerdown', pause);
for (const event of ['touchstart', 'touchend']) {
  slider.addEventListener(event, (e) => e.stopPropagation(), { passive: true });
}
slider.addEventListener('keydown', (event) => {
  // Let native range keys move the timeline without forwarding them to the course.
  if (
    [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'PageUp',
      'PageDown',
    ].includes(event.key)
  ) {
    event.stopPropagation();
  }
});
for (const button of [play, reset]) {
  button.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
}

render();
