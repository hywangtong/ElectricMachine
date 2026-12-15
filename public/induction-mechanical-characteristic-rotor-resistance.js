const left = 84;
const bottom = 416;
const slipScale = 370;
const torqueScale = 324;
const maxSlip = 1.8;
const samples = Array.from(
  { length: 181 },
  (_, index) => (index * maxSlip) / 180,
);

function normalizedTorque(slip, criticalSlip) {
  const ratio = slip / criticalSlip;
  return (2 * ratio) / (1 + ratio ** 2);
}

function slipX(slip) {
  return left + slipScale * slip;
}

function torqueY(torque) {
  return bottom - torqueScale * torque;
}

function curvePath(criticalSlip) {
  return samples
    .map((slip, index) => {
      const x = slipX(slip);
      const y = torqueY(normalizedTorque(slip, criticalSlip));
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
}

const resistance = document.getElementById('rotor-resistance');
const resistanceValue = document.getElementById('resistance-value');
const criticalSlip = document.getElementById('critical-slip');
const startTorque = document.getElementById('start-torque');
const criticalSlipGuide = document.getElementById('critical-slip-guide');
const currentCurve = document.getElementById('resistance-curve');
const peakPoint = document.getElementById('peak-point');
const startPoint = document.getElementById('start-point');
const caseRows = document.querySelectorAll('.resistance-cases tbody tr');

document
  .getElementById('natural-curve')
  .setAttribute('d', curvePath(Number(resistance.min)));

function renderResistance() {
  const ratio = resistance.valueAsNumber;
  const startingTorque = normalizedTorque(1, ratio);
  const peakX = slipX(ratio);
  const peakY = torqueY(1);
  const resistanceCase = ratio < 1 ? 'below' : ratio > 1 ? 'above' : 'equal';

  resistanceValue.textContent = ratio.toFixed(2);
  resistance.setAttribute(
    'aria-valuetext',
    `转子总电阻为堵转漏抗的 ${ratio.toFixed(2)} 倍`,
  );
  criticalSlip.textContent = ratio.toFixed(2);
  startTorque.textContent = startingTorque.toFixed(5);
  currentCurve.setAttribute('d', curvePath(ratio));
  criticalSlipGuide.setAttribute('d', `M${peakX} ${peakY}V${bottom}`);
  peakPoint.setAttribute('transform', `translate(${peakX} ${peakY})`);
  startPoint.setAttribute(
    'transform',
    `translate(${slipX(1)} ${torqueY(startingTorque)})`,
  );

  for (const row of caseRows) {
    if (row.dataset.case === resistanceCase) {
      row.setAttribute('aria-current', 'true');
    } else {
      row.removeAttribute('aria-current');
    }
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

resistance.addEventListener('input', renderResistance);
resistance.addEventListener('keydown', (event) => {
  if (sliderKeys.includes(event.key)) event.stopPropagation();
});
for (const type of ['touchstart', 'touchend']) {
  resistance.addEventListener(type, (event) => event.stopPropagation(), {
    passive: true,
  });
}

renderResistance();
