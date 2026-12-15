const byId = (id) => document.getElementById(id);
const torqueInput = byId('peak-torque');
const slipInput = byId('peak-slip');
const loadInput = byId('load-torque');
const minusRoot = byId('minus-root');
const plusRoot = byId('plus-root');
const tangentRoot = byId('tangent-root');
const plotLeft = 78;
const plotRight = 815;
const plotBottom = 395;
const maxSlip = 1.1;
const slipScale = (plotRight - plotLeft) / maxSlip;
const slipX = (slip) => plotLeft + slipScale * slip;
const torqueY = (torque) => plotBottom - 115 * torque;
const plotSamples = Array.from(
  { length: 221 },
  (_, index) => (maxSlip * index) / 220,
);
const rootLabelWidth = 330;
const rootLabelHeight = 48;

function renderRoot(root, x, y, labelX, labelY, value) {
  const marker = root.querySelector('circle');
  marker.setAttribute('cx', x);
  marker.setAttribute('cy', y);
  const leader = root.querySelector('line');
  leader.setAttribute('x1', x);
  leader.setAttribute('y1', y);
  leader.setAttribute(
    'x2',
    Math.min(Math.max(x, labelX + 7), labelX + rootLabelWidth - 7),
  );
  leader.setAttribute('y2', labelY < y ? labelY + rootLabelHeight : labelY);
  const label = root.querySelector('foreignObject');
  label.setAttribute('x', labelX);
  label.setAttribute('y', labelY);
  root.querySelector('strong').textContent = `≈ ${value}`;
}

function render() {
  // All torques are normalized by the fixed rated electromagnetic torque.
  const peakTorque = torqueInput.valueAsNumber;
  const peakSlip = slipInput.valueAsNumber;
  const load = loadInput.valueAsNumber;
  const hasTwoRoots = load < peakTorque;
  const atPeak = load === peakTorque;
  const rootSlips = [];
  if (hasTwoRoots) {
    const ratio = peakTorque / load;
    const discriminantRoot = Math.sqrt(ratio ** 2 - 1);
    rootSlips.push(
      peakSlip * (ratio - discriminantRoot),
      peakSlip * (ratio + discriminantRoot),
    );
  }
  const peakX = slipX(peakSlip);
  const peakY = torqueY(peakTorque);
  const loadY = torqueY(load);
  const torqueAtSlip = (slip) => {
    const relativeSlip = slip / peakSlip;
    return (2 * peakTorque * relativeSlip) / (1 + relativeSlip ** 2);
  };
  const curveYAtX = (x) => torqueY(torqueAtSlip((x - plotLeft) / slipScale));

  // Include the exact peak and any additional intersections in the sampled curve.
  const slips = [...plotSamples, peakSlip, ...rootSlips].sort((a, b) => a - b);
  const path = slips.map((slip, index) => {
    return `${index === 0 ? 'M' : 'L'}${slipX(slip).toFixed(2)} ${torqueY(torqueAtSlip(slip)).toFixed(2)}`;
  });
  byId('torque-curve').setAttribute('d', path.join(' '));
  byId('peak-guides').setAttribute(
    'd',
    `M${plotLeft} ${peakY}H${peakX}V${plotBottom}`,
  );
  byId('peak').setAttribute('transform', `translate(${peakX} ${peakY})`);
  byId('load-line').setAttribute('d', `M${plotLeft} ${loadY}H${plotRight}`);

  minusRoot.toggleAttribute('hidden', !hasTwoRoots);
  plusRoot.toggleAttribute('hidden', !hasTwoRoots);
  tangentRoot.toggleAttribute('hidden', !atPeak);
  byId('two-roots-note').hidden = !hasTwoRoots;
  byId('tangent-note').hidden = !atPeak;
  byId('above-peak-note').hidden = hasTwoRoots || atPeak;

  let rootDescription;
  if (hasTwoRoots) {
    const [minusSlip, plusSlip] = rootSlips;
    const minusX = slipX(minusSlip);
    const plusX = slipX(plusSlip);
    const minusValue = minusSlip.toFixed(3);
    const plusValue = plusSlip.toFixed(3);
    // Keep the callouts clear of the curve and its peak label.
    const minusLabelX = minusX + 9;
    const minusLabelY = Math.min(
      plotBottom - rootLabelHeight - 1,
      Math.max(loadY + 15, curveYAtX(minusLabelX + rootLabelWidth) + 9),
    );
    const plusLabelX = Math.min(
      Math.max(plusX + 16, peakX + 74),
      plotRight + 24 - rootLabelWidth,
    );
    const plusLabelY =
      Math.min(loadY - 17, curveYAtX(plusLabelX) - 9) - rootLabelHeight;
    renderRoot(minusRoot, minusX, loadY, minusLabelX, minusLabelY, minusValue);
    renderRoot(plusRoot, plusX, loadY, plusLabelX, plusLabelY, plusValue);
    rootDescription = `左交点的负号根为 ${minusValue}，右交点的正号根为 ${plusValue}。`;
  } else if (atPeak) {
    tangentRoot.setAttribute('transform', `translate(${peakX} ${peakY})`);
    byId('tangent-value').textContent = peakSlip.toFixed(2);
    rootDescription = `在峰值处相切，两根合并为 ${peakSlip.toFixed(2)}。`;
  } else {
    rootDescription = '负载转矩超过最大转矩，负载线与曲线无交点。';
  }
  byId('plot-description').textContent =
    `横轴为转差率 s，纵轴为电磁转矩与额定电磁转矩的比值。恒转矩负载为额定转矩的 ${load} 倍。${rootDescription}`;

  byId('peak-torque-value').textContent = peakTorque.toFixed(1);
  byId('peak-slip-value').value = peakSlip.toFixed(2);
  torqueInput.setAttribute(
    'aria-valuetext',
    `额定电磁转矩的 ${peakTorque.toFixed(1)} 倍`,
  );
  byId('load-torque-value').textContent = load.toFixed(2);
  loadInput.setAttribute(
    'aria-valuetext',
    `额定电磁转矩的 ${load.toFixed(2)} 倍`,
  );
  byId('rated-formula').hidden = load !== 1;
  byId('overload-factor').textContent = peakTorque.toFixed(1);
}

const controlKeys = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  ' ',
]);

for (const controls of document.querySelectorAll(
  '.peak-controls, .load-control',
)) {
  controls.addEventListener('input', render);
  controls.addEventListener('keydown', (event) => {
    if (controlKeys.has(event.key)) event.stopPropagation();
  });
  for (const type of ['touchstart', 'touchend']) {
    controls.addEventListener(type, (event) => event.stopPropagation(), {
      passive: true,
    });
  }
}

render();
