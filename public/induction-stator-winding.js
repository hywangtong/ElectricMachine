import {
  coilSlots,
  poleCount,
  windingExamples,
} from './induction-stator-winding-model.mjs';

const stage = document.querySelector('#stator-stage');
const readout = document.querySelector('#stator-readout');
const title = document.querySelector('#stator-title');
const buttons = document.querySelectorAll('.stator-controls button');
const layerSelect = document.querySelector('#stator-layer');
const pitchSelect = document.querySelector('#stator-pitch');
const layerCards = document.querySelectorAll('[data-layer-card]');
const pitchTitle = document.querySelector('#pitch-example-title');
const pitchMachine = document.querySelector('#pitch-machine');
const pitchSummary = document.querySelector('#pitch-summary');
const pitchDiagram = document.querySelector('#pitch-diagram');
const pitchCoils = document.querySelector('#pitch-coils');
const steelNote =
  '冲片内圆的缺口是槽口，凸出部分是定子齿。槽口对齐后形成轴向嵌线槽。';

function setView(view) {
  stage.dataset.view = view;
  const layer = layerSelect.value;
  const example = windingExamples[pitchSelect.value];
  const viewLabel = view === 'face' ? '整圈端视' : '轴测示意';
  title.textContent = `${example.slotCount} 槽定子 · ${viewLabel}`;
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
  if (view === 'steel') {
    readout.textContent = steelNote;
    return;
  }
  const label = layerSelect.selectedOptions[0].textContent;
  const sides = layer === 'double' ? 2 : 1;
  const occupancy = `${label}${example.label} · 每槽 ${sides} 条线圈边`;
  if (view === 'face') {
    readout.textContent = `${occupancy}，整圈共 ${example.slotCount * sides} 条。`;
    return;
  }
  const slots = coilSlots(example, layer)
    .map(([start, end]) => `${start}–${end} 槽`)
    .join('、');
  readout.textContent = `${occupancy}，端部示例跨 ${slots}。`;
}

function drawPitch(example, layer) {
  const polePitch = example.slotCount / poleCount;
  const coils = coilSlots(example, layer);
  const count = Math.max(polePitch + 1, ...coils.map(([, end]) => end));
  const x = (slot) => 35 + (538 * (slot - 1)) / (count - 1);
  const slots = Array.from({ length: count }, (_, index) => {
    const center = x(index + 1);
    const separator =
      layer === 'double'
        ? `<path class="slot-divider" d="M${center - 18} 132H${center + 18}"/>`
        : '';
    return `<rect class="slot-box" x="${center - 18}" y="113" width="36" height="38" rx="5"/>
      ${separator}<text class="slot-numbers" x="${center}" y="169">${index + 1}</text>`;
  }).join('');
  const turns = coils
    .map(([start, end], index) => {
      const style = index === 0 ? 'one' : 'two';
      const bend = index === 0 ? 43 : 16;
      const from = layer === 'double' ? 121 : 132;
      const to = layer === 'double' ? 142 : 132;
      return `<path class="pitch-coil ${style}" d="M${x(start)} ${from}C${x(start)} ${bend} ${x(end)} ${bend} ${x(end)} ${to}"/>`;
    })
    .reverse()
    .join('');
  const poleEnd = x(polePitch + 1);
  pitchDiagram.innerHTML = `${slots}${turns}
    <path class="pole-rule" d="M35 179V188H${poleEnd}V179"/>
    <text class="pole-label" x="${(35 + poleEnd) / 2}" y="193">一个极距</text>`;
  const pairs = coils
    .map(([start, end]) =>
      layer === 'double'
        ? `${start} 槽上层 → ${end} 槽下层`
        : `${start} 槽 → ${end} 槽`,
    )
    .join('，');
  pitchDiagram.setAttribute(
    'aria-label',
    `槽展开图。${pairs}。极距 ${polePitch} 槽。`,
  );
  pitchCoils.textContent = pairs;
}

function updateOptions() {
  const layer = layerSelect.value;
  const pitch = pitchSelect.value;
  const example = windingExamples[pitch];
  const polePitch = example.slotCount / poleCount;
  const pitchRelation =
    example.coilPitch === polePitch
      ? `节距等于极距，均为 <b>${polePitch} 槽</b>（180° 电角度）。`
      : `节距 <b>${example.coilPitch} 槽</b>，小于极距 <b>${polePitch} 槽</b>。`;
  stage.dataset.layer = layer;
  stage.dataset.pitch = pitch;
  pitchTitle.textContent = example.label;
  pitchMachine.textContent = `${example.slotCount} 槽 · ${poleCount} 极 · 三相`;
  pitchSummary.innerHTML = `每极每相 ${polePitch / 3} 槽，${pitchRelation}`;
  for (const card of layerCards) {
    card.classList.toggle('is-selected', card.dataset.layerCard === layer);
  }
  drawPitch(example, layer);
  setView(stage.dataset.view === 'face' ? 'face' : 'winding');
}

for (const button of buttons) {
  button.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
  button.addEventListener('click', () => setView(button.dataset.view));
}

for (const select of [layerSelect, pitchSelect]) {
  select.addEventListener('change', updateOptions);
  // Keep the shared iframe keyboard handler from treating menu keys as flips.
  select.addEventListener('keydown', (event) => event.stopPropagation());
}
updateOptions();

try {
  const response = await fetch('/induction-stator-winding.svg');
  if (!response.ok) throw new Error(`SVG request failed: ${response.status}`);
  stage.innerHTML = await response.text();
} catch {
  stage.querySelector('.stage-status').textContent = '定子示意图载入失败。';
  for (const button of buttons) button.disabled = true;
}
