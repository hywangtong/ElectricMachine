const peakSlip = 0.34;
const peakTorque = 2.2;
const ratedSlip = peakSlip / (peakTorque + Math.sqrt(peakTorque ** 2 - 1));
const slips = { N: ratedSlip, M: peakSlip, S: 1 };
const left = 62;
const bottom = 326;

// Use the preceding lesson's practical formula, with torque normalized by T_N.
function torqueAtSlip(slip) {
  const ratio = slip / peakSlip;
  return (2 * peakTorque * ratio) / (1 + ratio ** 2);
}

const plotSamples = [
  ...Array.from({ length: 201 }, (_, index) => index / 200),
  ratedSlip,
  peakSlip,
].sort((a, b) => a - b);

const plots = [
  {
    svg: document.getElementById('slip-plot'),
    position: (slip) => [left + 306 * slip, bottom - 108 * torqueAtSlip(slip)],
  },
  {
    svg: document.getElementById('speed-plot'),
    position: (slip) => [
      left + 136 * torqueAtSlip(slip),
      bottom - 243 * (1 - slip),
    ],
  },
];

for (const { svg, position } of plots) {
  const path = plotSamples.map((slip, index) => {
    const [x, y] = position(slip);
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
  });
  svg.querySelector('.natural-curve').setAttribute('d', path.join(' '));

  for (const marker of svg.querySelectorAll('[data-point]')) {
    const [x, y] = position(slips[marker.dataset.point]);
    marker.setAttribute('transform', `translate(${x} ${y})`);
  }
}

const buttons = document.querySelectorAll('[data-select-point]');
const details = document.querySelectorAll('[data-detail]');

function selectPoint(point) {
  for (const button of buttons) {
    button.setAttribute('aria-pressed', button.dataset.selectPoint === point);
  }
  for (const detail of details) {
    detail.hidden = detail.dataset.detail !== point;
  }

  for (const { svg, position } of plots) {
    const [x, y] = position(slips[point]);
    const isSlipPlot = svg.id === 'slip-plot';
    const atStall = y === bottom;
    svg
      .querySelector('.natural-projection')
      .setAttribute('d', atStall ? '' : `M${left} ${y}H${x}V${bottom}`);

    const xLabel = svg.querySelector('.x-label');
    const yLabel = svg.querySelector('.y-label');
    xLabel.setAttribute('x', x);
    xLabel.firstElementChild.textContent = isSlipPlot
      ? point === 'S'
        ? '1'
        : 's'
      : 'T';
    xLabel.lastElementChild.textContent =
      isSlipPlot && point === 'S' ? '' : point;
    yLabel.setAttribute('y', y);
    yLabel.setAttribute('visibility', atStall ? 'hidden' : 'visible');
    yLabel.lastElementChild.textContent = point;

    for (const marker of svg.querySelectorAll('[data-point]')) {
      marker.classList.toggle('is-selected', marker.dataset.point === point);
    }
  }
}

for (const button of buttons) {
  button.addEventListener('click', () =>
    selectPoint(button.dataset.selectPoint),
  );
  button.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
}

selectPoint('N');
