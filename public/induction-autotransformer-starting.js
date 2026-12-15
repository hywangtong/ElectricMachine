const page = document.querySelector('.autotransformer-page');
const circuit = document.querySelector('#starter-circuit');
const playButton = document.querySelector('#play-sequence');
const switchState = document.querySelector('#switch-state');
const description = document.querySelector('#stage-description');
const stageButtons = page.querySelectorAll('[data-show]');
const tapButtons = page.querySelectorAll('button[data-tap]');
const ratioCells = page.querySelectorAll('[data-ratio]');

const stages = {
  idle: {
    switches: 'Q₁ 断开 · Q₂ 中位',
    description: '选择抽头后播放过程，或点选阶段观察各组触点。',
  },
  starting: {
    switches: 'Q₁ 闭合 · Q₂ 接下触点',
    description: '三相全压接入 TA，电机由所选抽头供电并升速。',
    duration: 4800,
    next: 'transfer',
  },
  transfer: {
    switches: 'Q₁ 闭合 · Q₂ 中位',
    description: 'Q₂ 先断开下触点。电机短时脱离电源，靠惯性旋转。',
    duration: 1500,
    next: 'running',
  },
  running: {
    switches: 'Q₁ 闭合 · Q₂ 接上触点',
    description: 'Q₂ 接通上触点，TA 退出，电机直接接入三相全压。',
  },
};

const taps = [
  { ratio: 0.8, y: 302 },
  { ratio: 0.65, y: 332 },
  { ratio: 0.5, y: 362 },
];

function wire(path, classes = '') {
  return `<path class="wire ${classes}" d="${path}"/>`;
}

function pathWithFlow(path, states) {
  return wire(path, states) + `<path class="flow ${states}" d="${path}"/>`;
}

function terminal(x, y) {
  return `<circle class="terminal" cx="${x}" cy="${y}" r="4"/>`;
}

function phaseDiagram(x, phase) {
  const line = x + 90;
  const source = x + 55;
  const winding = Array.from({ length: 7 }, () => 'q 14 7.5 0 15').join(' ');
  const tapBranches = taps
    .map(
      ({ ratio, y }) => `
    ${wire(`M ${x + 29} ${y} H ${source}`)}
    ${terminal(x + 29, y)}
    <g class="tap-jumper" data-tap="${ratio}">
      ${pathWithFlow(`M ${source} ${y} H ${x} V 266`, 'start-path')}
      <circle class="tap-dot" cx="${x + 29}" cy="${y}" r="4.5"/>
    </g>
  `,
    )
    .join('');

  return `
    <text x="${line}" y="15" text-anchor="middle">L${phase + 1}</text>
    ${pathWithFlow(`M ${line} 28 V 48`, 'source-path')}
    ${pathWithFlow(`M ${line} 79 V 200 H ${source}`, 'feed-path')}
    <g transform="translate(${line} 79)">
      ${pathWithFlow('M 0 -31 V 0', 'q1-blade feed-path')}
    </g>
    ${terminal(line, 28)}
    ${terminal(line, 48)}
    ${terminal(line, 79)}
    <rect class="fuse" x="${line - 7}" y="95" width="14" height="28"/>
    ${pathWithFlow(`M ${source} 134 V 111 H ${x} V 134`, 'run-path')}
    ${wire(`M ${source} 266 V 272 ${winding} V 388`, 'start-path')}
    ${tapBranches}
  `;
}

function motorLead(x, phase) {
  const y = 174 - phase * 14;
  const entry = 69 + phase * 21;
  const path = `M ${x} 200 V ${y} H ${entry} V 282`;
  return wire(path, 'wire-halo') + pathWithFlow(path, 'motor-path');
}

function selector(x) {
  return `
    <g transform="translate(${x} 200)">
      <path class="wire q2-blade" d="M 0 0 V -66"/>
    </g>
    ${[134, 200, 266].map((y) => terminal(x, y)).join('')}
  `;
}

const phasePositions = [262, 430, 598];
circuit.insertAdjacentHTML(
  'beforeend',
  `
  <path class="mechanical-link" d="M 352 64 H 688 M 262 220 H 653"/>
  ${phasePositions.map(phaseDiagram).join('')}
  ${phasePositions.map(motorLead).join('')}
  ${phasePositions.map((x) => selector(x) + selector(x + 55)).join('')}
  ${wire('M 317 388 H 653', 'start-path')}
  ${[317, 485, 653].map((x) => `<circle class="junction" cx="${x}" cy="388" r="3"/>`).join('')}
  <text x="730" y="30">3～ U<tspan baseline-shift="sub" font-size="11">N</tspan></text>
  <text x="730" y="70">Q₁<tspan class="svg-detail" x="730" dy="18">总开关</tspan></text>
  <text x="730" y="113">FU<tspan class="svg-detail" x="730" dy="18">熔断器</tspan></text>
  <text x="730" y="216">Q₂<tspan class="svg-detail" x="730" dy="18">联动双投</tspan></text>
  <text x="730" y="316">TA<tspan class="svg-detail" x="730" dy="18">自耦变压器</tspan></text>
  <text id="schematic-tap" x="246" y="0" text-anchor="end"></text>
  <circle class="motor" cx="90" cy="315" r="43"/>
  <circle class="rotor" cx="90" cy="315" r="34"/>
  <text class="motor-name" x="90" y="318" text-anchor="middle">M</text>
  <text x="90" y="340" text-anchor="middle">3～</text>
  <text class="svg-detail" x="90" y="382" text-anchor="middle">异步电机</text>
`,
);

const tapJumpers = circuit.querySelectorAll('.tap-jumper');
const schematicTap = circuit.querySelector('#schematic-tap');
let ratio = 0.65;
let stage = 'idle';
let playing = false;
let timer;
let deadline;
let remaining = 0;

function renderPlayback() {
  playButton.textContent = playing
    ? '暂停'
    : stage === 'idle'
      ? '播放过程'
      : stage === 'running'
        ? '重新播放'
        : '继续播放';
}

function showStage(next) {
  stage = next;
  page.dataset.stage = next;
  switchState.textContent = stages[next].switches;
  description.textContent = stages[next].description;
  remaining = stages[next].duration ?? 0;
  for (const button of stageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.show === next));
  }
}

function advanceAfterDelay() {
  deadline = performance.now() + remaining;
  timer = setTimeout(() => {
    showStage(stages[stage].next);
    playing = remaining > 0;
    renderPlayback();
    if (playing) advanceAfterDelay();
  }, remaining);
}

function showTap() {
  const percent = (value) => `${Number((100 * value).toFixed(2))}%`;
  for (const button of tapButtons) {
    button.setAttribute(
      'aria-pressed',
      String(Number(button.dataset.tap) === ratio),
    );
  }
  for (const jumper of tapJumpers) {
    jumper.classList.toggle('selected', Number(jumper.dataset.tap) === ratio);
  }
  schematicTap.textContent = `${percent(ratio)} 抽头`;
  schematicTap.setAttribute('y', taps.find((tap) => tap.ratio === ratio).y + 5);
  for (const cell of ratioCells) {
    const value = percent(cell.dataset.ratio === 'linear' ? ratio : ratio ** 2);
    cell.style.setProperty('--ratio', value);
    cell.querySelector('strong').textContent = value;
  }
}

playButton.addEventListener('click', () => {
  if (playing) {
    clearTimeout(timer);
    remaining = Math.max(0, deadline - performance.now());
    playing = false;
    page.classList.add('is-paused');
    renderPlayback();
    return;
  }

  if (stage === 'idle' || stage === 'running') showStage('starting');
  playing = true;
  page.classList.remove('is-paused');
  renderPlayback();
  advanceAfterDelay();
});

for (const button of stageButtons) {
  button.addEventListener('click', () => {
    clearTimeout(timer);
    playing = false;
    showStage(button.dataset.show);
    renderPlayback();
    page.classList.remove('is-paused');
  });
}

for (const button of tapButtons) {
  button.addEventListener('click', () => {
    const next = Number(button.dataset.tap);
    if (next === ratio) return;
    clearTimeout(timer);
    playing = false;
    showStage('idle');
    ratio = next;
    showTap();
    page.classList.remove('is-paused');
    renderPlayback();
  });
}

// Leave Space to the focused button before the shared slide navigation sees it.
page.addEventListener('keydown', (event) => {
  if (event.key === ' ' && event.target.closest('button')) {
    event.stopPropagation();
  }
});

showTap();
