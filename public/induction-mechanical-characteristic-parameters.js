const referencePeakSlip = 0.25;
const ratedSlip = 0.05;
const axisY = 310;
const slipX = (slip) => 90 + 640 * slip;
const torqueY = (torque) => axisY - 157 * torque;
const byId = (id) => document.getElementById(id);

const voltageInput = byId('stator-voltage');
const resistanceInput = byId('rotor-resistance');
const percent = new Intl.NumberFormat('zh-CN', {
  style: 'percent',
  maximumFractionDigits: 2,
});

// Torque is expressed relative to the reference peak torque.
function torqueAtSlip(slip, peakSlip, peakTorque) {
  const relativeSlip = slip / peakSlip;
  return (peakTorque * 2 * relativeSlip) / (1 + relativeSlip ** 2);
}

function curvePath(peakSlip, peakTorque) {
  // Sample each branch so the curve includes the exact peak for every setting.
  const samplesPerBranch = 80;
  const slips = [
    ...Array.from(
      { length: samplesPerBranch + 1 },
      (_, index) => (index / samplesPerBranch) * peakSlip,
    ),
    ...Array.from(
      { length: samplesPerBranch },
      (_, index) =>
        peakSlip + ((index + 1) / samplesPerBranch) * (1 - peakSlip),
    ),
  ];

  return slips
    .map((slip, index) => {
      const x = slipX(slip);
      const y = torqueY(torqueAtSlip(slip, peakSlip, peakTorque));
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
}

function render() {
  const voltage = voltageInput.valueAsNumber / 100;
  const resistance = resistanceInput.valueAsNumber / 100;
  const peakSlip = referencePeakSlip * resistance;
  const peakTorque = voltage ** 2;
  const peakX = slipX(peakSlip);
  const peakY = torqueY(peakTorque);
  const lockedX = slipX(1);
  const lockedY = torqueY(torqueAtSlip(1, peakSlip, peakTorque));

  byId('current-curve').setAttribute('d', curvePath(peakSlip, peakTorque));
  byId('peak-annotation').setAttribute(
    'transform',
    `translate(${peakX} ${peakY})`,
  );
  byId('peak-guides').setAttribute('d', `M84 ${peakY}H${peakX}V${axisY + 7}`);
  byId('peak-torque-label').setAttribute('y', peakY + 5);
  byId('peak-slip-label').setAttribute('x', peakX);
  byId('locked-guide').setAttribute('d', `M${lockedX} ${lockedY}V${axisY + 7}`);
  byId('locked-point').setAttribute('cy', lockedY);

  byId('voltage-value').value = percent.format(voltage);
  byId('resistance-value').value = percent.format(resistance);
  byId('peak-slip-value').textContent = peakSlip.toFixed(3);
  byId('peak-torque-value').textContent = percent.format(peakTorque);
  voltageInput.setAttribute(
    'aria-valuetext',
    `基准电压的 ${percent.format(voltage)}`,
  );
  resistanceInput.setAttribute(
    'aria-valuetext',
    `基准电阻的 ${percent.format(resistance)}`,
  );
}

byId('reference-curve').setAttribute('d', curvePath(referencePeakSlip, 1));
byId('reference-peak').setAttribute('cx', slipX(referencePeakSlip));
byId('reference-peak').setAttribute('cy', torqueY(1));

const ratedX = slipX(ratedSlip);
const ratedY = torqueY(torqueAtSlip(ratedSlip, referencePeakSlip, 1));
byId('rated-point').setAttribute('cx', ratedX);
byId('rated-point').setAttribute('cy', ratedY);
byId('rated-guides').setAttribute('d', `M84 ${ratedY}H${ratedX}V${axisY + 7}`);
byId('rated-torque-label').setAttribute('y', ratedY + 5);
byId('rated-label').setAttribute('y', ratedY + 28);

const sliderKeys = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

for (const input of [voltageInput, resistanceInput]) {
  input.addEventListener('input', render);
  input.addEventListener('keydown', (event) => {
    if (sliderKeys.has(event.key)) event.stopPropagation();
  });
  for (const type of ['touchstart', 'touchend']) {
    input.addEventListener(type, (event) => event.stopPropagation(), {
      passive: true,
    });
  }
}

render();
