import {
  multipoleWindings,
  synchronousMotion,
  WINDING_PHASES,
} from './induction-multipole-field-model.mjs';

const connections = {
  y: {
    bDirection: 1,
    note: '相线接 A 点，U₄、V₄、W₄ 汇到星点 N₀。',
  },
  delta: {
    bDirection: 1,
    note: '相线接三个 A 角点。U 相支路依次经过 U₁–U₂ 与 U₃–U₄。',
  },
  yy: {
    bDirection: -1,
    note: '相线接 M 点，三相的 1 号端和 4 号端分别汇成星点。',
  },
};

const selector = document.querySelector('#winding-connection');
const diagram = document.querySelector('#connection-diagram');
const wiring = document.querySelector('#connection-wiring');
const stator = document.querySelector('#pole-stator');
const slots = document.querySelector('#stator-winding-sides');
const poles = document.querySelector('#stator-poles');
const fourPoleFlux = document.querySelector('#four-pole-flux');
const twoPoleFlux = document.querySelector('#two-pole-flux');
const tapKey = document.querySelector('#series-tap-key');
const connectionNote = document.querySelector('#connection-note');
const directions = document.querySelector('#winding-directions');
const polePairsReadout = document.querySelector('#winding-pole-pairs');
const speedReadout = document.querySelector('#winding-sync-speed');

function label(base, subscript, x, y, anchor = 'middle') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}">${base}<tspan baseline-shift="sub" font-size="70%">${subscript}</tspan></text>`;
}

function node(x, y, className = 'connection-node') {
  return `<circle class="${className}" cx="${x}" cy="${y}" r="5" />`;
}

function windingTerminal(phase, terminal, x, offset, rotation) {
  return `<g class="winding-terminal" transform="translate(${x} ${offset}) rotate(${-rotation})">
    ${label(phase, terminal, 0, 0)}
  </g>`;
}

function windingRow(start, end, phase, bDirection, showTap, labelOffset = 27) {
  const [x, y] = start;
  const dx = end[0] - x;
  const dy = end[1] - y;
  const length = Math.hypot(dx, dy);
  const rotation = (Math.atan2(dy, dx) * 180) / Math.PI;
  const a = length * 0.26;
  const b = length * 0.74;
  const middle = length / 2;
  const showCurrent = phase === 'U';
  const bArrowStart = length - 42;
  const bArrowEnd = length - 15;

  return `
    <g transform="translate(${x} ${y}) rotate(${rotation})">
      <path class="connection-wire" d="M0 0H${a - 36} M${a + 36} 0H${b - 36} M${b + 36} 0H${length}" />
      <g class="winding-coil ${showCurrent ? 'winding-a' : ''}">
        <use href="#dotted-coil" x="${a}" />
        ${windingTerminal(phase, 1, a - 36, labelOffset, rotation)}
        ${windingTerminal(phase, 2, a + 36, labelOffset, rotation)}
        ${showCurrent ? '<path class="connection-arrow" d="M15 0H42" />' : ''}
      </g>
      <g class="winding-coil ${showCurrent ? 'winding-b' : ''}">
        <use href="#dotted-coil" x="${b}" />
        ${windingTerminal(phase, 3, b - 36, labelOffset, rotation)}
        ${windingTerminal(phase, 4, b + 36, labelOffset, rotation)}
        ${showCurrent ? `<path class="connection-arrow" d="M${bDirection > 0 ? bArrowStart : bArrowEnd} 0H${bDirection > 0 ? bArrowEnd : bArrowStart}" />` : ''}
      </g>
      ${showTap ? node(middle, 0, 'connection-tap') : ''}
    </g>`;
}

function starWiring(isDoubleStar, bDirection) {
  const x1 = 89;
  const x2 = 531;
  const mid = (x1 + x2) / 2;
  const top = 90;
  const center = 175;
  const bottom = 260;
  const rows = [top, center, bottom]
    .map((y, index) => {
      const { name } = WINDING_PHASES[index];
      const feed = isDoubleStar
        ? `<path class="connection-wire" d="M${mid} ${y}v-33" />
          ${node(mid, y)}
          ${label('M', name, mid + 22, y - 27, 'start')}`
        : `${node(x1, y)}
          ${label('A', name, x1 - 17, y + 6, 'end')}
          ${label('M', name, mid, y - 20)}`;
      return (
        windingRow([x1, y], [x2, y], name, bDirection, !isDoubleStar) + feed
      );
    })
    .join('');

  return `
    ${rows}
    <path class="connection-wire" d="M${x2} ${top}V${bottom}" />
    ${node(x2, center)}
    ${label('N', isDoubleStar ? 'b' : '0', x2 + 16, center + 6, 'start')}
    ${
      isDoubleStar
        ? `
      <path class="connection-wire" d="M${x1} ${top}V${bottom}" />
      ${node(x1, center)}
      ${label('N', 'a', x1 - 16, center + 6, 'end')}
    `
        : ''
    }`;
}

function deltaWiring(bDirection) {
  const u = [150, 72];
  const v = [470, 72];
  const w = [310, 308];
  return `
    ${windingRow(u, v, 'U', bDirection, true)}
    ${windingRow(v, w, 'V', bDirection, true, -40)}
    ${windingRow(w, u, 'W', bDirection, true, -40)}
    ${node(...u)}
    ${node(...v)}
    ${node(...w)}
    ${label('A', 'U', 134, 53)}
    ${label('A', 'V', 486, 53)}
    ${label('A', 'W', 310, 341)}
    ${label('M', 'U', 310, 48)}
    ${label('M', 'V', 368, 196, 'end')}
    ${label('M', 'W', 252, 196, 'start')}`;
}

function statorPoint(radius, angle) {
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

function windingSides(bDirection) {
  // The hardware positions stay fixed when the pole count changes.
  return multipoleWindings(2)
    .map(({ phase, terminal, angle, direction }) => {
      const [x, y] = statorPoint(151, angle);
      const [labelX, labelY] = statorPoint(195, angle);
      const isA = terminal <= 2;
      const active = phase === 0;
      const current = direction * (isA ? 1 : bDirection);
      const currentMark =
        current < 0
          ? '<circle class="stator-current-dot" r="3.6" />'
          : '<path class="stator-current-cross" d="M-4 -4l8 8m0-8l-8 8" />';

      return `
        <g class="stator-slot ${active ? (isA ? 'winding-a' : 'winding-b') : ''}">
          <g transform="translate(${x} ${y})">
            <circle class="stator-slot-circle" r="10" />
            ${active ? currentMark : ''}
          </g>
          <text class="stator-slot-label" x="${labelX}" y="${labelY}" text-anchor="middle" dominant-baseline="central">${WINDING_PHASES[phase].name}<tspan baseline-shift="sub" font-size="70%">${terminal}</tspan></text>
        </g>`;
    })
    .join('');
}

function statorPoles(isDoubleStar) {
  // Angles are measured clockwise from U₁, with the Uₐ current out of the page.
  const south = 45;
  const poleAngles = isDoubleStar ? [south, 225] : [south, 135, 225, 315];
  return poleAngles
    .map((degrees, index) => {
      const angle = (degrees * Math.PI) / 180;
      const start = statorPoint(130, angle - 0.26).join(' ');
      const end = statorPoint(130, angle + 0.26).join(' ');
      const [x, y] = statorPoint(106, angle);
      const north = index % 2 === 1;
      return `
        <g class="stator-pole ${north ? 'north' : 'south'}">
          <path d="M${start} A130 130 0 0 1 ${end}" />
          <text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${north ? 'N' : 'S'}</text>
        </g>`;
    })
    .join('');
}

function render() {
  const mode = selector.value;
  const { bDirection, note } = connections[mode];
  const isDoubleStar = bDirection < 0;
  const polePairs = isDoubleStar ? 1 : 2;
  const rpm = synchronousMotion(polePairs, 50).rpm;
  const windingDirection = isDoubleStar ? 'U₁ 流入、U₃ 流出' : 'U₁、U₃ 均流入';

  if (diagram) {
    wiring.innerHTML =
      mode === 'delta'
        ? deltaWiring(bDirection)
        : starWiring(isDoubleStar, bDirection);
    diagram.setAttribute(
      'aria-label',
      `${selector.selectedOptions[0].text}。各相绕组端按 1 至 4 编号，1、3 号为同名端。${note}`,
    );
    tapKey.hidden = isDoubleStar;
    connectionNote.textContent = note;
  }

  slots.innerHTML = windingSides(bDirection);
  poles.innerHTML = statorPoles(isDoubleStar);
  fourPoleFlux.setAttribute('display', isDoubleStar ? 'none' : 'inline');
  twoPoleFlux.setAttribute('display', isDoubleStar ? 'inline' : 'none');
  stator.setAttribute(
    'aria-label',
    `定子六段绕组，图中仅显示 U 相电流在这一瞬间产生的 ${polePairs * 2} 极磁场。`,
  );

  directions.textContent = `相对同名端：${windingDirection}`;
  polePairsReadout.textContent = `${polePairs} 对（${polePairs * 2} 极）`;
  speedReadout.textContent = `${rpm} r/min`;
}

selector.addEventListener('change', render);
// Leave native select keys with the control instead of forwarding them to the course.
selector.addEventListener('keydown', (event) => event.stopPropagation());
render();
