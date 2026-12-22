const ratedFrequency = 50;
// The preceding lessons use s_M = 0.34 at rated frequency.
const criticalSpeedDrop = 0.34;
const left = 79;
const right = 738;
const bottom = 405;
const speedScale = 240;

function speedY(speed) {
  return bottom - speedScale * speed;
}

function curvePath(syncSpeed, peakTorque, torqueScale) {
  return Array.from({ length: 241 }, (_, index) => {
    const speedDrop = (syncSpeed * index) / 240;
    const ratio = speedDrop / criticalSpeedDrop;
    const torque = (2 * peakTorque * ratio) / (1 + ratio ** 2);
    const x = left + torqueScale * torque;
    const y = speedY(syncSpeed - speedDrop);
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(' ');
}

const frequency = document.getElementById('stator-frequency');
const voltage = document.getElementById('stator-voltage');
const frequencyValue = document.getElementById('frequency-value');
const voltageValue = document.getElementById('voltage-value');
const controlNote = document.getElementById('frequency-control-note');
const defaultControlNote = controlNote?.textContent.trim();
const fluxRatio = document.getElementById('flux-ratio');
const peakTorqueRatio = document.getElementById('peak-torque-ratio');
const torqueGrid = document.getElementById('torque-grid');
const torqueTicks = document.querySelectorAll('#torque-ticks text');
const ratedCurve = document.getElementById('frequency-rated-curve');
const currentCurve = document.getElementById('frequency-current-curve');
const ratedPeak = document.getElementById('frequency-rated-peak');
const noLoadPoint = document.getElementById('frequency-no-load-point');
const peak = document.getElementById('frequency-peak');
const peakGuide = document.getElementById('frequency-peak-guide');
const peakLocus = document.getElementById('frequency-peak-locus');
const presets = document.querySelectorAll('.frequency-cases button');

function ratedVoltageLocus(torqueScale) {
  const minHz = Number(frequency.min);
  const maxHz = Number(frequency.max);
  return Array.from({ length: maxHz - minHz + 1 }, (_, index) => {
    const syncSpeed = (maxHz - index) / ratedFrequency;
    const x = left + torqueScale / syncSpeed ** 2;
    const y = speedY(syncSpeed - criticalSpeedDrop);
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(' ');
}

function linkedVoltage(hz) {
  return Math.min(100, (100 * hz) / ratedFrequency);
}

function renderLoad(syncSpeed, peakTorque, torqueScale) {
  const line = document.getElementById('load-line');
  if (!line) return;
  const load = 0.25;
  const x = left + load * torqueScale;
  line.setAttribute('d', `M${x} 45V${bottom}`);
  // Smaller root of the torque equation gives the stable operating point.
  function markPoint(id, speed, maximum) {
    const ratio = load / maximum;
    const n =
      speed - (criticalSpeedDrop * ratio) / (1 + Math.sqrt(1 - ratio ** 2));
    const point = document.getElementById(id);
    point.setAttribute('cx', x);
    point.setAttribute('cy', speedY(n));
    return n;
  }
  markPoint('rated-load', 1, 1);
  document.getElementById('load-speed').textContent = markPoint(
    'current-load',
    syncSpeed,
    peakTorque,
  ).toFixed(3);
}

function renderFrequency() {
  const hz = frequency.valueAsNumber;
  const percent = voltage?.valueAsNumber ?? linkedVoltage(hz);
  const syncSpeed = hz / ratedFrequency;
  const flux = percent / 100 / syncSpeed;
  const peakTorque = flux ** 2;
  const criticalSpeed = syncSpeed - criticalSpeedDrop;
  // Keep the same scale across normal V/f operation. Expand for overflux experiments.
  const minTorqueStep = 0.25;
  const torqueStep =
    Math.ceil(
      (Math.max(1, peakTorque) * 1.1) / (torqueTicks.length * minTorqueStep),
    ) * minTorqueStep;
  const torqueScale = (right - left) / (torqueTicks.length * torqueStep);
  const peakX = left + torqueScale * peakTorque;
  const peakY = speedY(criticalSpeed);

  frequencyValue.value = `${hz} Hz`;
  voltageValue.value = `${percent}%`;
  frequency.setAttribute('aria-valuetext', `${hz} 赫兹`);
  voltage?.setAttribute('aria-valuetext', `额定电压的 ${percent}%`);
  fluxRatio.textContent = flux.toFixed(2);
  peakTorqueRatio.textContent = peakTorque.toFixed(2);
  const linkedPercent = linkedVoltage(hz);
  if (controlNote)
    controlNote.textContent =
      percent === linkedPercent
        ? defaultControlNote
        : `当前为手动调压，${hz} Hz 对应的联动电压为 ${linkedPercent}%。`;

  const grid = [];
  for (const [index, tick] of torqueTicks.entries()) {
    const torque = (index + 1) * torqueStep;
    const x = left + torqueScale * torque;
    tick.setAttribute('x', x);
    tick.textContent = torque.toFixed(2);
    grid.push(`M${x} 45V${bottom}`);
  }
  torqueGrid.setAttribute('d', grid.join(' '));
  peakLocus?.setAttribute('d', ratedVoltageLocus(torqueScale));
  ratedCurve.setAttribute('d', curvePath(1, 1, torqueScale));
  currentCurve.setAttribute('d', curvePath(syncSpeed, peakTorque, torqueScale));
  renderLoad(syncSpeed, peakTorque, torqueScale);
  ratedPeak.setAttribute('cx', left + torqueScale);
  ratedPeak.setAttribute('cy', speedY(1 - criticalSpeedDrop));
  noLoadPoint.setAttribute('cy', speedY(syncSpeed));
  peak.setAttribute('transform', `translate(${peakX} ${peakY})`);
  peakGuide.setAttribute('d', `M${left} ${peakY}H${peakX}V${bottom}`);

  for (const preset of presets) {
    const presetHz = Number(preset.dataset.frequency);
    if ((hz - ratedFrequency) * (presetHz - ratedFrequency) > 0) {
      preset.setAttribute('aria-current', 'true');
    } else {
      preset.removeAttribute('aria-current');
    }
  }
}

function followVoltageLaw() {
  if (voltage) voltage.value = linkedVoltage(frequency.valueAsNumber);
  renderFrequency();
}

frequency.addEventListener('input', followVoltageLaw);
voltage?.addEventListener('input', renderFrequency);
for (const preset of presets) {
  preset.addEventListener('click', () => {
    frequency.value = preset.dataset.frequency;
    followVoltageLaw();
  });
  preset.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
}

const sliderKeys = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
];

for (const control of [frequency, voltage].filter(Boolean)) {
  control.addEventListener('keydown', (event) => {
    if (sliderKeys.includes(event.key)) event.stopPropagation();
  });
  for (const type of ['touchstart', 'touchend']) {
    control.addEventListener(type, (event) => event.stopPropagation(), {
      passive: true,
    });
  }
}

renderFrequency();
