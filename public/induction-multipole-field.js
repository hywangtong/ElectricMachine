import { TURN } from './induction-rotating-field-model.mjs';
import {
  WINDING_PHASES,
  multipoleWindings,
  phaseCurrents,
  synchronousMotion,
} from './induction-multipole-field-model.mjs';

const byId = (id) => document.getElementById(id);
const poleSelect = byId('pole-pairs');
const frequencyInput = byId('frequency');
const play = byId('sync-play');
const magnet = byId('sync-magnet');
const snapshot = byId('zero-phase');
const stator = byId('sync-stator').getContext('2d');
const series = byId('series-windings').getContext('2d');
const plot = byId('sync-currents').getContext('2d');
const toChinese = ['零', '一', '二', '三', '四', '五', '六', '七', '八'];
const number = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 2,
  useGrouping: false,
});
const font = '"Segoe UI", "Microsoft YaHei", sans-serif';
const guide = '#a4b9ad';
const flux = '#a6233d';
const slowdown = 100;

let polePairs = Number(poleSelect.value);
let windings = multipoleWindings(polePairs);
let frequency = Number(frequencyInput.value);
let electricalAngle = 0;
let magnetLag = null;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let animationId;
let previousTime;

function line(ctx, from, to, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx, point, radius, fill, stroke) {
  ctx.beginPath();
  ctx.arc(...point, radius, 0, TURN);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function label(ctx, text, point, color, size = 18) {
  ctx.fillStyle = color;
  ctx.font = `650 ${size}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, ...point);
}

// Clockwise mechanical angle, measured from the top of the stator.
function polar(angle, radius) {
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

function drawFlux(north, side, pitch) {
  const south = north + side * pitch;
  const middle = (north + south) / 2;
  const offset = side * Math.min(0.16, pitch / 5);
  const from = polar(north + offset, 122);
  const to = polar(south - offset, 122);
  const bend = polar(middle, pitch > 2 ? 61 : 71);

  stator.beginPath();
  stator.moveTo(...from);
  stator.quadraticCurveTo(...bend, ...to);
  stator.quadraticCurveTo(...polar(south, 146), ...polar(south - offset, 152));
  const start = north + offset - TURN / 4;
  const end = south - offset - TURN / 4;
  stator.arc(0, 0, 152, end, start, side > 0);
  stator.quadraticCurveTo(...polar(north, 146), ...from);
  stator.setLineDash([7, 5]);
  stator.strokeStyle = flux;
  stator.lineWidth = 2;
  stator.stroke();
  stator.setLineDash([]);

  // Midpoint and tangent of the bore segment point from stator N to stator S.
  const x = (from[0] + 2 * bend[0] + to[0]) / 4;
  const y = (from[1] + 2 * bend[1] + to[1]) / 4;
  const heading = Math.atan2(to[1] - from[1], to[0] - from[0]);
  stator.save();
  stator.translate(x, y);
  stator.rotate(heading);
  stator.beginPath();
  stator.moveTo(6, 0);
  stator.lineTo(-6, -4.5);
  stator.lineTo(-6, 4.5);
  stator.closePath();
  stator.fillStyle = flux;
  stator.fill();
  stator.restore();
}

function drawMagnet(direction, pitch) {
  const radius = 49;
  for (let index = 0; index < 2 * polePairs; index += 1) {
    const angle = direction + index * pitch;
    const edge = angle - pitch / 2 - TURN / 4;
    const north = index % 2 === 1;
    stator.beginPath();
    stator.moveTo(0, 0);
    stator.arc(0, 0, radius, edge, edge + pitch);
    stator.closePath();
    stator.fillStyle = north ? '#b53945' : '#296384';
    stator.fill();
    stator.strokeStyle = '#f9fbf5';
    stator.lineWidth = 1.5;
    stator.stroke();
    label(stator, north ? 'N' : 'S', polar(angle, 34), '#fffefa', 17);
  }
  circle(stator, [0, 0], radius, null, '#384f57');
  circle(stator, [0, 0], 5, '#eff4ee', '#384f57');
}

function drawStator(currents) {
  const { width, height } = stator.canvas;
  stator.clearRect(0, 0, width, height);
  stator.save();
  stator.translate(width / 2, height / 2);
  circle(stator, [0, 0], 156, '#dbe7dc', guide);
  circle(stator, [0, 0], 122, '#f9fbf5', guide);

  const direction = electricalAngle / polePairs;
  const pitch = Math.PI / polePairs;
  for (let index = 0; index < 2 * polePairs; index += 2) {
    const north = direction + index * pitch;
    drawFlux(north, -1, pitch);
    drawFlux(north, 1, pitch);
  }
  if (magnetLag !== null) drawMagnet(direction - magnetLag, pitch);

  for (let index = 0; index < 2 * polePairs; index += 1) {
    const position = polar(direction + index * pitch, 104);
    circle(stator, position, 13, '#f9fbf5', index === 0 ? '#b86b2c' : null);
    label(stator, index % 2 === 0 ? 'N' : 'S', position, '#243784', 23);
  }
  for (const { phase, terminal, angle, direction: sign } of windings) {
    const { name, color } = WINDING_PHASES[phase];
    const point = polar(angle, 137);
    const [x, y] = point;
    circle(stator, point, 10.5, '#fffefa', color);
    const current = sign * currents[phase];
    if (current > 0.015) circle(stator, point, 3.7, color);
    if (current < -0.015) {
      line(stator, [x - 4, y - 4], [x + 4, y + 4], color, 2);
      line(stator, [x - 4, y + 4], [x + 4, y - 4], color, 2);
    }
    label(stator, `${name}${'₀₁₂₃₄₅₆₇₈'[terminal]}`, polar(angle, 174), color);
  }
  stator.restore();
}

function drawSeriesWindings() {
  series.clearRect(0, 0, series.canvas.width, series.canvas.height);
  const top = 17;
  const bottom = 141;
  const spacing = (bottom - top) / polePairs;

  for (const [phase, { name, color }] of WINDING_PHASES.entries()) {
    const x = 42 + 64 * phase;
    series.beginPath();
    series.moveTo(x, top);
    for (let coil = 0; coil < polePairs; coil += 1) {
      const y = top + coil * spacing;
      const start = y + spacing * 0.22;
      const turnHeight = (spacing * 0.56) / 4;
      series.lineTo(x, start);
      for (let turn = 0; turn < 4; turn += 1) {
        const turnTop = start + turn * turnHeight;
        const turnBottom = turnTop + turnHeight;
        series.bezierCurveTo(
          x + 10,
          turnTop,
          x + 10,
          turnBottom,
          x,
          turnBottom,
        );
      }
    }
    series.lineTo(x, bottom);
    series.lineWidth = 2;
    series.strokeStyle = color;
    series.stroke();
    circle(series, [x, top], 3.5, '#fffefa', color);
    circle(series, [x, bottom], 3.5, '#fffefa', color);
    for (let coil = 0; coil < polePairs; coil += 1) {
      const y = top + coil * spacing;
      label(
        series,
        `${name}${'₁₃₅₇'[coil]}`,
        [x - 20, y + spacing * 0.22],
        color,
        17,
      );
      label(
        series,
        `${name}${'₂₄₆₈'[coil]}`,
        [x - 20, y + spacing * 0.78],
        color,
        17,
      );
    }
  }
}

const plotLeft = 10;
const plotRight = plot.canvas.width - 36;
const plotMiddle = 54;
const plotY = (current) => plotMiddle - 42 * current;
const waves = WINDING_PHASES.map(() => new Path2D());
for (let step = 0; step <= 160; step += 1) {
  const fraction = step / 160;
  const x = plotLeft + (plotRight - plotLeft) * fraction;
  phaseCurrents(TURN * fraction).forEach((current, index) => {
    if (step === 0) waves[index].moveTo(x, plotY(current));
    else waves[index].lineTo(x, plotY(current));
  });
}

function drawCurrents(currents) {
  plot.clearRect(0, 0, plot.canvas.width, plot.canvas.height);
  line(plot, [plotLeft, plotMiddle], [plotRight, plotMiddle], guide);
  const phase = (electricalAngle % TURN) / TURN;
  const cursor = plotLeft + (plotRight - plotLeft) * phase;
  plot.setLineDash([4, 4]);
  line(plot, [cursor, 4], [cursor, 102], guide);
  plot.setLineDash([]);

  WINDING_PHASES.forEach(({ color }, index) => {
    const y = plotY(currents[index]);
    if (frequency > 0) {
      plot.strokeStyle = color;
      plot.lineWidth = 2.5;
      plot.stroke(waves[index]);
    } else {
      line(plot, [plotLeft, y], [plotRight, y], color, 2.5);
    }
    circle(plot, [cursor, y], 4.5, color, '#fffefa');
  });
  label(plot, frequency > 0 ? '0°' : '0', [plotLeft + 2, 115], '#4f6861', 15);
  label(plot, frequency > 0 ? '360°' : '时间', [plotRight, 115], '#4f6861', 15);
  if (frequency > 0)
    label(plot, 'ωt', [plotRight + 23, plotMiddle], '#4f6861', 16);
}

function render() {
  const currents = phaseCurrents(electricalAngle);
  drawStator(currents);
  drawCurrents(currents);
}

function updateReadings() {
  const { rpm, degreesPerCycle } = synchronousMotion(polePairs, frequency);
  byId('frequency-value').value = `${frequency} Hz`;
  frequencyInput.setAttribute('aria-valuetext', `${frequency} Hz`);
  byId('factor').textContent = frequency;
  byId('divisor').textContent = polePairs;
  byId('sync-speed').value = `${number.format(rpm)} r/min`;
  byId('period').textContent = frequency
    ? `T₁ = ${number.format(1000 / frequency)} ms`
    : '0 Hz · 磁场静止';
  const turns = ['一圈', '半圈', '1/3 圈', '1/4 圈'][polePairs - 1];
  byId('sync-conversion').textContent = frequency
    ? `电流变化一周，磁场转${turns}（${degreesPerCycle}°）。`
    : '0 Hz 时，电流保持当前瞬时值，磁场方向固定。';
}

function updateWindings() {
  const summary =
    polePairs === 1
      ? '每相绕组由 1 个线圈组成'
      : `每相绕组由 ${polePairs} 个线圈串联组成`;
  byId('sync-field-title').textContent =
    `${toChinese[2 * polePairs]}极定子横截面`;
  byId('winding-summary').textContent = summary;
  stator.canvas.setAttribute(
    'aria-label',
    `${polePairs} 对交替的 N、S 磁极，${6 * polePairs} 个带编号的线圈边和磁通回路`,
  );
  series.canvas.setAttribute('aria-label', `U、V、W 三相接线图，${summary}`);
  drawSeriesWindings();
}

function needsAnimation() {
  return frequency > 0 || (magnetLag ?? 0) > 0;
}

function animate(time) {
  if (previousTime !== undefined) {
    const seconds = Math.min((time - previousTime) / 1000, 0.1);
    electricalAngle =
      (electricalAngle + (TURN * frequency * seconds) / slowdown) %
      (TURN * polePairs);
    if (magnetLag > 0) {
      magnetLag *= Math.exp(-6 * seconds);
      if (magnetLag < 0.01) magnetLag = 0;
    }
    render();
  }
  previousTime = time;
  if (needsAnimation()) animationId = requestAnimationFrame(animate);
}

function syncPlayback() {
  cancelAnimationFrame(animationId);
  previousTime = undefined;
  play.textContent = playing ? '暂停动画' : '播放动画';
  if (playing && needsAnimation()) animationId = requestAnimationFrame(animate);
}

poleSelect.addEventListener('change', () => {
  polePairs = Number(poleSelect.value);
  electricalAngle %= TURN;
  if (magnetLag !== null) magnetLag = 0;
  windings = multipoleWindings(polePairs);
  updateWindings();
  updateReadings();
  render();
});

frequencyInput.addEventListener('input', () => {
  frequency = Number(frequencyInput.value);
  updateReadings();
  render();
  syncPlayback();
});

play.addEventListener('click', () => {
  playing = !playing;
  syncPlayback();
});

snapshot.addEventListener('click', () => {
  playing = false;
  electricalAngle = 0;
  if (magnetLag !== null) magnetLag = 0;
  render();
  syncPlayback();
});

magnet.addEventListener('click', () => {
  const insert = magnetLag === null;
  magnetLag = insert ? (playing ? Math.PI / (3 * polePairs) : 0) : null;
  magnet.textContent = insert ? '移除磁铁' : '放入磁铁';
  byId('sync-magnet-note').hidden = !insert;
  render();
  syncPlayback();
});

const formKeys = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
];
for (const control of [poleSelect, frequencyInput, play, magnet, snapshot]) {
  control.addEventListener('keydown', (event) => {
    if (
      event.key === ' ' ||
      ((control === poleSelect || control === frequencyInput) &&
        formKeys.includes(event.key))
    ) {
      event.stopPropagation();
    }
  });
  for (const type of ['touchstart', 'touchend']) {
    control.addEventListener(type, (event) => event.stopPropagation(), {
      passive: true,
    });
  }
}

updateWindings();
updateReadings();
render();
syncPlayback();
