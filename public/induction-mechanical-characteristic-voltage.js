// Match the illustrative motor used in the natural characteristic lesson.
const peakSlip = 0.34;
const ratedPeakTorque = 2.2;
const left = 57;
const bottom = 371;
const torqueScale = 132;
const slipScale = 320;
const speedScale = 315;

function ratedTorqueAtSlip(slip) {
  const ratio = slip / peakSlip;
  return (2 * ratedPeakTorque * ratio) / (1 + ratio ** 2);
}

const samples = Array.from({ length: 201 }, (_, index) => index / 200);
const ratedStartTorque = ratedTorqueAtSlip(1);

function curvePath(position, torqueFactor) {
  return samples
    .map((slip, index) => {
      const [x, y] = position(slip, torqueFactor * ratedTorqueAtSlip(slip));
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
}

const plots = [
  {
    svg: document.getElementById('voltage-slip-plot'),
    position: (slip, torque) => [
      left + slipScale * slip,
      bottom - torqueScale * torque,
    ],
  },
  {
    svg: document.getElementById('voltage-speed-plot'),
    position: (slip, torque) => [
      left + torqueScale * torque,
      bottom - speedScale * (1 - slip),
    ],
  },
];

function placeMarker(marker, [x, y]) {
  marker.setAttribute('transform', `translate(${x} ${y})`);
}

for (const { svg, position } of plots) {
  svg
    .querySelector('.voltage-rated-curve')
    .setAttribute('d', curvePath(position, 1));
  placeMarker(svg.querySelector('.voltage-critical'), position(peakSlip, 0));
}

document.getElementById('critical-slip').textContent = peakSlip.toFixed(2);
document.getElementById('critical-speed').textContent = (1 - peakSlip).toFixed(
  2,
);

const voltage = document.getElementById('stator-voltage');
const voltageValue = document.getElementById('voltage-value');
const torquePercent = document.getElementById('torque-percent');
const peakTorque = document.getElementById('peak-torque');
const startTorque = document.getElementById('start-torque');

function renderVoltage() {
  const percent = voltage.valueAsNumber;
  const torqueFactor = (percent / 100) ** 2;
  const peak = torqueFactor * ratedPeakTorque;
  const start = torqueFactor * ratedStartTorque;

  voltageValue.value = `${percent}%`;
  voltage.setAttribute('aria-valuetext', `额定电压的 ${percent}%`);
  torquePercent.textContent = `${Number((torqueFactor * 100).toFixed(2))}%`;
  peakTorque.textContent = peak.toFixed(2);
  startTorque.textContent = start.toFixed(2);

  for (const { svg, position } of plots) {
    svg
      .querySelector('.voltage-current-curve')
      .setAttribute('d', curvePath(position, torqueFactor));
    placeMarker(svg.querySelector('.peak-point'), position(peakSlip, peak));
    placeMarker(svg.querySelector('.start-point'), position(1, start));
  }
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

voltage.addEventListener('input', renderVoltage);
voltage.addEventListener('keydown', (event) => {
  if (sliderKeys.includes(event.key)) event.stopPropagation();
});

for (const type of ['touchstart', 'touchend']) {
  voltage.addEventListener(type, (event) => event.stopPropagation(), {
    passive: true,
  });
}

renderVoltage();
