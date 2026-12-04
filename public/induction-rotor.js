const lesson = document.querySelector('.rotor-lesson');
const stage = document.querySelector('#rotor-stage');
const select = document.querySelector('#rotor-type');
const button = document.querySelector('#toggle-core');
const readout = document.querySelector('#rotor-readout');
const diagram = document.querySelector('#connection-diagram');
let hidden = false;

const types = {
  cage: {
    title: '导条 + 两端短路环 = 鼠笼绕组',
    summary: '铜或铝导条嵌入转子槽，两端分别由短路环连成一体。',
    connection: '导条在两端共同短接',
    details: [
      ['导条', '沿轴向嵌在铁芯槽中，是产生感应电流的导体。'],
      ['短路环', '两端各一只，把所有导条连接成闭合回路。'],
      ['结构特点', '通常不需滑环和电刷，转子绕组不外接电源。'],
    ],
    takeaway: '点击“隐藏铁芯”，观察导条和两个短路环组成的完整鼠笼。',
  },
  wound: {
    title: '三相绕组 + 三个滑环',
    summary: '绝缘线圈嵌入转子槽，三相绕组通常接成星形，三根引线接至滑环。',
    connection: '三相绕组经滑环引出 · 星形示意',
    details: [
      ['三相绕组', '结构与定子绕组相似，端部线圈连接不同槽内的线圈边。'],
      ['三个滑环', '彼此绝缘、与轴绝缘；电刷与滑环接触以引出转子回路。'],
      ['外接电阻', '可经电刷在转子回路串入电阻，用于起动或调速。'],
    ],
    takeaway: '滑环连续导电，不承担换向作用；它与直流电机换向器不同。',
  },
};

function connection(type) {
  if (type === 'cage') {
    const bars = Array.from({ length: 7 }, (_, i) => {
      const x = 90 + i * 50;
      return `<path d="M${x} 43V139"/>`;
    }).join('');
    return `<g class="connection-wire"><path d="M80 43H400M80 139H400"/>${bars}</g>
      <text class="connection-label" x="240" y="27">一端短路环</text>
      <text class="connection-label" x="240" y="169">另一端短路环</text>
      <text class="connection-label" x="44" y="97">导条</text>`;
  }
  const rows = ['U', 'V', 'W']
    .map((phase, i) => {
      const y = 47 + i * 48;
      const color = ['#c37443', '#428e7d', '#697db2'][i];
      return `<path class="connection-wire" style="stroke:${color}" d="M76 ${y}H121q7 -22 14 0q7 -22 14 0q7 -22 14 0q7 -22 14 0H282"/>
      <circle cx="297" cy="${y}" r="15" fill="none" stroke="${color}" stroke-width="5"/>
      <path d="M312 ${y}H339" stroke="${color}" stroke-width="4"/>
      <rect x="334" y="${y - 8}" width="15" height="16" rx="2" fill="#52645e"/>
      <path d="M349 ${y}H406" stroke="#52645e" stroke-width="3"/>
      <text class="connection-label" x="105" y="${y - 14}">${phase}</text>`;
    })
    .join('');
  return `${rows}<path d="M76 47V143" stroke="#52645e" stroke-width="4"/>
    <circle cx="76" cy="95" r="5" fill="#52645e"/>
    <text class="connection-label" x="37" y="101">星点</text>
    <text class="connection-label" x="297" y="23">滑环</text>
    <text class="connection-label" x="347" y="180">电刷</text>
    <text class="connection-label" x="436" y="88">接外部</text>
    <text class="connection-label" x="436" y="110">转子回路</text>`;
}

function update() {
  const type = select.value;
  const wound = type === 'wound';
  const data = types[type];
  // Returning to cage always starts with the complete rotor visible.
  lesson.dataset.type = type;
  lesson.dataset.core = hidden && !wound ? 'hidden' : 'visible';
  button.hidden = wound;
  button.setAttribute('aria-pressed', String(hidden && !wound));
  button.textContent = hidden ? '显示铁芯' : '隐藏铁芯';
  document.querySelector('#rotor-title').textContent =
    `${wound ? '绕线式转子' : '鼠笼式转子'} · ${hidden && !wound ? '单独观察鼠笼绕组' : '轴测示意'}`;
  document.querySelector('#type-title').textContent = data.title;
  document.querySelector('#type-summary').textContent = data.summary;
  document.querySelector('#connection-title').textContent = data.connection;
  document.querySelector('#structure-list').innerHTML = data.details
    .map(([label, text]) => `<p><b>${label}</b><span>${text}</span></p>`)
    .join('');
  document.querySelector('#rotor-takeaway').textContent = data.takeaway;
  readout.textContent = wound
    ? '三相槽内绕组、两端线圈和轴上的三个绝缘滑环。'
    : hidden
      ? '铁芯与转轴已隐藏：24 根示意导条由两端短路环连接。'
      : '24 根示意导条嵌入外圆槽，两端伸出铁芯并接至短路环。';
  document.querySelector('#rotor-hint').textContent = wound
    ? '颜色区分三相；轴测图端部示出代表性连接，内部串接简化，接线关系见右图。'
    : '为看清嵌槽位置，槽口已放大；导条采用铜色示意，也可使用铝导条。';
  diagram.innerHTML = connection(type);
  diagram.setAttribute('aria-label', data.connection);
}

select.addEventListener('change', () => {
  hidden = false;
  update();
});
select.addEventListener('keydown', (event) => event.stopPropagation());
button.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.stopPropagation();
});
button.addEventListener('click', () => {
  hidden = !hidden;
  update();
});
update();

try {
  const response = await fetch('/induction-rotor.svg');
  if (!response.ok) throw new Error(`SVG request failed: ${response.status}`);
  stage.innerHTML = await response.text();
} catch {
  stage.querySelector('.stage-status').textContent =
    '转子示意图载入失败，请刷新重试。';
  button.disabled = true;
  select.disabled = true;
}
