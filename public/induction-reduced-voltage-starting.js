import {
  createStartingTrajectory,
  sampleStartingTrajectory,
  startingOperatingPoint,
  startingVoltageShares,
} from './induction-reduced-voltage-starting-model.mjs';

const number = (value, digits = 1) => value.toFixed(digits);
const playbackRate = 0.8;
// Front elevation keeps all three circuits readable. Raised parts project up/right.
const phaseY = [103, 217, 331];
const root = document.getElementById('starting-demo');
const repeat = (count, draw) =>
  Array.from({ length: count }, (_, i) => draw(i)).join('');
const use = (id, x, y) => `<use href="#${id}" x="${x}" y="${y}"/>`;

// Backplate, four fasteners, supply, three sockets. Each row has two
// knife switches with pairs of posts, a cartridge with two caps, a
// ceramic resistor, a reactor, two junctions and a motor terminal.
function hardware() {
  const finish = (id, colors) => `<linearGradient id="${id}" x2="0" y2="1">
    ${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}
  </linearGradient>`;
  return `<defs>
    ${finish('steel', ['#8ba49e', '#fff', '#c9dad6', '#819d98', '#d1dedb'])}
    ${finish('copper', ['#914b28', '#ffcf8c', '#df8946', '#944922', '#e59b59'])}
    ${finish('enamel', ['#64978d', '#32685f', '#183f3e'])}
    ${finish('ceramic', ['#ac92bf', '#fffaff', '#dbc7eb', '#9674a8'])}
    <g id="bolt" stroke="#405c58" stroke-width=".8">
      <circle r="4" fill="url(#steel)"/><path d="M-2 2L2 -2"/>
    </g>
    <g id="post">
      <circle cy="2" r="7" fill="#344946"/>
      <circle r="7" fill="url(#copper)" stroke="#844725"/>
      ${use('bolt', 0, 0)}
    </g>
    <g id="cartridge" stroke="#617873">
      <rect x="-25" y="-11" width="50" height="25" rx="4" fill="#c4d2cd"/>
      <rect x="-22" y="-9" width="44" height="18" rx="3" fill="url(#steel)"/>
      <rect x="-14" y="-9" width="28" height="18" fill="#fffae9"/>
      <path d="M-14 0H-6L-3 -3L3 3L6 0H14" fill="none" stroke="#ab7333" stroke-width="2"/>
    </g>
    <g id="resistor" stroke="#75558b">
      <rect x="-29" y="-10" width="58" height="20" rx="3" fill="url(#steel)"/>
      <rect x="-23" y="-13" width="46" height="26" rx="3" fill="url(#ceramic)"/>
      ${repeat(10, (i) => `<path d="M${i * 4 - 19} -13l2 26" opacity=".75" stroke-width="1.6"/>`)}
    </g>
    <g id="reactor">
      <rect x="-33" y="-10" width="66" height="20" rx="3" fill="url(#steel)" stroke="#405856"/>
      ${repeat(9, (i) => `<rect x="${i * 6 - 27}" y="-15" width="7" height="30" rx="3.5" fill="url(#copper)" stroke="#874425"/>`)}
    </g>
    <marker id="emf-direction" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 10 5 0 10Z" fill="#287f70"/>
    </marker>
  </defs>`;
}

function knife(x, y, part) {
  return `<g transform="translate(${x} ${y})">
    <rect x="-10" y="-10" width="64" height="23" rx="5" fill="#d5dfdb" stroke="#a8bcb6"/>
    ${use('post', 44, 0)}
    <g data-part="${part}" class="blade">
      <rect x="0" y="-4" width="48" height="8" rx="2" fill="url(#copper)" stroke="#804428"/>
      <rect x="10" y="-6" width="23" height="12" rx="3" fill="currentColor"/>
      <path stroke="#fff" opacity=".5" d="M10 -3H33"/>
    </g>
    ${use('post', 0, 0)}
  </g>`;
}

function phase(y, index) {
  const lead = ['H486l49 49', 'H506', 'H486l49 -49'][index];
  const main = 'M91 0H254';
  const bypass = 'V-57H435V0';
  return `<g transform="translate(0 ${y})" data-phase-line="${index}">
    <path class="wire" d="M91 0H120M164 0H187M231 0H272M330 0H352M418 0H435${lead}M254 0V-57H317M361 -57H435V0"/>
    ${knife(120, 0, 'main-switch')}
    ${knife(317, -57, 'bypass-switch')}
    ${use('cartridge', 209, 0)}
    <g class="external" data-part="external">
      ${use('resistor', 301, 0)}${use('reactor', 385, 0)}
    </g>
    ${[91, 254, 435].map((x) => use('post', x, 0)).join('')}
    <text x="142" y="-36">Q₁</text>
    <text x="209" y="-20">FU</text>
    <text class="external-text" x="301" y="-21">Rₛ</text>
    <text class="external-text" x="385" y="-21">Xₛ</text>
    <text x="282" y="-66">Q₂</text>
    <text class="line-name" x="65" y="5">L${index + 1}</text>
    <path class="current-flow" data-part="flow" data-series="${main}H435${lead}" data-bypass="${main}${bypass}${lead}"/>
  </g>`;
}

function motor() {
  return `<g transform="translate(596 217)">
    <rect x="-81" y="91" width="171" height="13" rx="4" fill="url(#steel)" stroke="#405f58"/>
    ${[-59, 59].map((x) => `<path transform="translate(${x} 0)" d="M-13 94L-8 58H8L13 94Z" fill="url(#enamel)"/>${use('bolt', x, 98)}`).join('')}
    ${repeat(9, (i) => `<circle cx="${(8 - i) * 4}" cy="${(i - 8) * 3}" r="${i % 2 ? 96 : 100}" fill="url(#enamel)" stroke="#1a4743"/>`)}
    <circle r="97" fill="#447b70" stroke="#88aea4" stroke-width="3"/>
    <circle r="82" fill="url(#steel)" stroke="#214c47" stroke-width="3"/>
    <circle r="76" fill="#1a3434"/>
    ${repeat(
      12,
      (i) => `<g transform="rotate(${i * 30})">
      <circle cy="-90" r="6" fill="#274d48"/>${use('bolt', 0, -90)}
      <rect x="15" y="-90" width="16" height="5" rx="2.5" fill="#1e4842"/>
    </g>`,
    )}
    <circle r="70" fill="url(#steel)" stroke="#bd783e" stroke-width="4"/>
    <g data-part="rotor">
      ${repeat(
        24,
        (i) => `<g transform="rotate(${i * 15})">
        <rect x="-4" y="-67" width="8" height="13" rx="4" fill="url(#copper)" stroke="#733f25"/>
        ${i % 3 === 0 ? '<path d="M-6 -49Q0 -54 6 -49L4 -29H-4Z" fill="#415e5c" stroke="#eff8f5"/>' : ''}
      </g>`,
      )}
      <circle r="26" fill="#859e9b" stroke="#385653"/>
      <circle r="20" fill="#dfeae7" stroke="#fff" stroke-width="2"/>
      <path d="M-4 -20H4V-11H-4Z" fill="#395553"/>
      <circle cy="-60" r="6" fill="#ffe39f" stroke="#82451b"/>
    </g>
    ${[
      [-61, -65],
      [-90, 0],
      [-61, 65],
    ]
      .map(([x, y]) => use('post', x, y))
      .join('')}
    <text x="8" y="-145" class="motor-name">M　3～</text>
    <path class="emf-opposition" d="M48 154H-48" marker-end="url(#emf-direction)"/>
    <text class="emf-text" y="182">等效反电势 Eb</text>
  </g>`;
}

function circuit() {
  return `<svg class="circuit" viewBox="0 0 740 430" role="img" aria-labelledby="starting-title starting-desc">
    <title id="starting-title">定子串阻抗减压启动三相三线电路</title>
    <desc id="starting-desc">L1、L2、L3 三条独立电源线分别经过主开关 Q1、熔断器、串联电阻和电抗接入异步电机。每相 Q2 只旁路本相启动阻抗，三相开关同步动作。等效反电势达到 150 伏后 Q2 自动闭合。绿色虚线表示各相电流路径，电机内部转子随转速转动。</desc>
    ${hardware()}
    <rect x="3" y="9" width="734" height="418" rx="14" fill="#afc5bf"/>
    <rect x="3" y="4" width="734" height="418" rx="14" fill="#f5f8f6" stroke="#bccfc9"/>
    ${[16, 724].map((x) => use('bolt', x, 17) + use('bolt', x, 409)).join('')}
    <rect x="17" y="40" width="78" height="314" rx="8" fill="#183d39"/>
    <rect x="13" y="36" width="78" height="314" rx="8" fill="url(#enamel)"/>
    <g class="supply">
      <text x="52" y="65">三相电源</text>
      <text x="52" y="151">380 V</text>
      <text x="52" y="174">50 Hz</text>
      ${repeat(5, (i) => `<rect x="29" y="${260 + i * 7}" width="46" height="3" rx="1.5" fill="#153a36"/>`)}
    </g>
    ${phaseY.map(phase).join('')}
    ${motor()}
    <text class="switch-text" data-part="q2-label" x="185" y="37"></text>
    <text data-part="circuit-state" x="250" y="378"></text>
    <text class="small" x="250" y="402">L1、L2、L3 独立连接，Q₁ / Q₂ 三相同步动作</text>
  </svg>`;
}

root.querySelector('.circuit-host').innerHTML = circuit();
const part = (name) => root.querySelector(`[data-part="${name}"]`);
const value = (name, text) => {
  const element = root.querySelector(`[data-value="${name}"]`);
  if (element.textContent !== text) element.textContent = text;
};
const play = root.querySelector('[data-action="play"]');
const progress = root.querySelector('input');
const trajectory = createStartingTrajectory();
const state = {
  elapsed: 0,
  powered: false,
  running: false,
  angle: 0,
  offset: 0,
};
progress.max = trajectory.finishTime;

function render() {
  const point = state.powered
    ? sampleStartingTrajectory(trajectory, state.elapsed)
    : startingOperatingPoint(0, false);
  const finished = state.elapsed >= trajectory.finishTime;
  const shares = startingVoltageShares(point);
  play.textContent = state.running
    ? '暂停观察'
    : finished
      ? '重新启动'
      : state.powered
        ? '继续启动'
        : '启动电机';
  play.setAttribute('aria-pressed', String(state.running));
  progress.value = state.elapsed;
  value('terminal', `${number(point.terminalVoltage)} V`);
  value('emf', `${number(point.emf)} V`);
  value('external', `${number(point.startingDrop)} V`);
  value('current', `${number(point.statorCurrent)} A`);
  value('speed', `${number(point.speed, 0)} r/min`);
  value('emf-share', `${number(shares.emf)}%`);
  value('external-share', `${number(shares.starting)}%`);
  root.querySelector('[data-bar="emf"]').style.width = `${shares.emf}%`;
  root.querySelector('[data-bar="external"]').style.width =
    `${shares.starting}%`;
  for (const name of ['main-switch', 'bypass-switch']) {
    const closed = name === 'main-switch' ? state.powered : point.bypassed;
    root.querySelectorAll(`[data-part="${name}"]`).forEach((sw) => {
      sw.setAttribute('transform', closed ? 'rotate(0)' : 'rotate(-30)');
      sw.classList.toggle('closed', closed);
    });
  }
  root.querySelectorAll('[data-part="external"]').forEach((external) => {
    external.classList.toggle('cut', point.bypassed);
  });
  root.querySelectorAll('[data-part="flow"]').forEach((flow) => {
    flow.setAttribute(
      'd',
      point.bypassed ? flow.dataset.bypass : flow.dataset.series,
    );
    flow.style.opacity = state.powered ? '0.82' : '0';
    flow.style.strokeDashoffset = -state.offset;
  });
  part('rotor').setAttribute('transform', `rotate(${state.angle})`);
  part('q2-label').textContent = point.bypassed ? 'Q₂ 已闭合' : 'Q₂ 断开';
  part('circuit-state').textContent = point.bypassed
    ? '三相启动阻抗已被 Q₂ 短接 · Uₛ = 0'
    : '启动阻抗串入三相定子回路';
  value(
    'balance',
    state.powered
      ? `定子内压降 |I₁Z₁| = ${number(point.statorDrop)} V · 电压按相量合成`
      : '待启动：Q₁、Q₂ 均断开，启动阻抗全部串入',
  );
  const phase = !state.powered
    ? '待启动 · Q₁、Q₂ 断开 · Zₛ 全部串入'
    : finished
      ? `启动完成 · Q₂ 短接阻抗，电机以 ${number(point.speed, 0)} r/min 稳定运行`
      : point.bypassed
        ? 'Q₂ 已闭合 · 阻抗被短接，端电压升至 220 V，继续加速'
        : '限流升速 · Q₁ 闭合、Q₂ 断开 · Eb < 150 V';
  value(
    'phase',
    state.running
      ? phase
      : state.powered && !finished
        ? `已暂停 · ${phase}`
        : phase,
  );
  root.dataset.running = String(state.running);
  root.dataset.bypassed = String(point.bypassed);
  root.dataset.finished = String(finished);
}

function start() {
  if (state.elapsed >= trajectory.finishTime) state.elapsed = 0;
  state.powered = true;
  state.running = true;
  render();
}

play.addEventListener('click', () => {
  if (state.running) {
    state.running = false;
    render();
  } else start();
});
root.querySelector('[data-action="reset"]').addEventListener('click', () => {
  Object.assign(state, {
    elapsed: 0,
    powered: false,
    running: false,
    angle: 0,
    offset: 0,
  });
  render();
});
progress.addEventListener('input', () => {
  Object.assign(state, {
    elapsed: Number(progress.value),
    powered: true,
    running: false,
  });
  render();
});

let previousTime;
function frame(now) {
  const dt =
    previousTime === undefined
      ? 0
      : Math.min(0.05, (now - previousTime) / 1000);
  previousTime = now;
  if (state.running && !document.hidden) {
    state.elapsed = Math.min(
      trajectory.finishTime,
      state.elapsed + dt * playbackRate,
    );
    const point = sampleStartingTrajectory(trajectory, state.elapsed);
    state.angle = (state.angle + dt * point.speed * 0.24) % 360;
    state.offset += dt * point.statorCurrent * 3;
    if (state.elapsed >= trajectory.finishTime) state.running = false;
    render();
  }
  requestAnimationFrame(frame);
}
render();
requestAnimationFrame(frame);
