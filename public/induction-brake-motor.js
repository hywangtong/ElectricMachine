export function mountMotor() {
  const byId = (id) => document.getElementById(id);
  byId('motor').innerHTML = `<svg
            width="514"
            height="440"
            viewBox="-40 0 560 480"
            role="img"
            aria-label="蓝色磁感线从 N 极穿过气隙和转子到达 S 极，再沿定子铁轭返回 N 极。金色标记随转子顺时针转动，红色制动转矩逆时针。"
          >
            <defs>
              <linearGradient id="steel" x2="0.8" y2="1">
                <stop stop-color="#fbfffc" />
                <stop offset=".55" stop-color="#c2d3ce" />
                <stop offset="1" stop-color="#93aea8" />
              </linearGradient>
              <g id="bolt">
                <circle cy="-202" r="9" fill="#536e6c" />
                <circle cy="-203" r="7" fill="url(#steel)" />
                <path d="M-4-203h8" stroke="#405954" stroke-width="2" />
              </g>
              <g id="slot" stroke="#664123">
                <rect
                  x="-10"
                  y="-168"
                  width="20"
                  height="23"
                  rx="6"
                  fill="#694331"
                />
                <rect
                  x="-7"
                  y="-165"
                  width="14"
                  height="17"
                  rx="4"
                  fill="#e49858"
                />
                <path
                  d="M-4-162v11M0-162v11M4-162v11"
                  stroke="#ffe1a1"
                  stroke-width="2"
                />
              </g>
              <g id="bar">
                <rect
                  x="-6"
                  y="-126"
                  width="12"
                  height="23"
                  rx="5"
                  fill="#ae6336"
                  stroke="#674734"
                  stroke-width="2"
                />
                <path d="M-2-121v13" stroke="#ffca82" stroke-width="3" />
              </g>
              <path
                id="flux-loop"
                d="M66 0 C66-80 26-91 36-135 L42-157
                   Q47-174 62-168 A179 179 0 0 1 62 168
                   Q47 174 42 157 L36 135 C26 91 66 80 66 0Z"
                fill="none"
              />
              <g id="flux" fill="#174eb5" stroke="white">
                <use href="#flux-loop" stroke-width="7" opacity=".85" />
                <use
                  href="#flux-loop"
                  stroke="#174eb5"
                  stroke-width="4"
                  stroke-dasharray="10 6"
                />
                <path
                  d="M56-10 66 14 76-10 66-6Z M169 10 179-14 189 10 179 6Z"
                />
              </g>
            </defs>
            <image
              href="/induction-brake-housing.svg"
              width="480"
              height="480"
            />
            <g
              transform="translate(240 226) scale(1 .92718)"
              text-anchor="middle"
              font-size="28"
              font-weight="bold"
            >
              <circle r="213" fill="none" stroke="#e6f4ea" stroke-width="2" />
              <g id="bolts" />
              <circle
                r="190"
                fill="url(#steel)"
                stroke="#375958"
                stroke-width="5"
              />
              <circle r="185" fill="none" stroke="#fff" stroke-width="2" />
              <g id="slots" />
              <circle r="142" fill="#224341" />
              <g id="rotor">
                <circle
                  r="134"
                  fill="url(#steel)"
                  stroke="#eff7f2"
                  stroke-width="3"
                />
                <g id="bars" />
                <circle
                  r="97"
                  fill="#e5eeea"
                  stroke="#7b9992"
                  stroke-width="3"
                />
                <circle
                  r="53"
                  fill="#809994"
                  stroke="#385759"
                  stroke-width="3"
                />
                <circle
                  r="44"
                  fill="url(#steel)"
                  stroke="#f2ffff"
                  stroke-width="3"
                />
                <path d="M-9-44v13H9V-44" fill="#435c5d" />
              </g>
              <g id="magnet">
                <use href="#flux" />
                <use href="#flux" transform="scale(-1 1)" />
                <g fill="#235aca" stroke="white" stroke-width="3">
                  <circle cy="-165" r="23" />
                  <circle cy="165" r="23" />
                </g>
                <g fill="white">
                  <text y="-155">N</text>
                  <text y="175">S</text>
                </g>
              </g>
              <g id="pointer">
                <path
                  d="M-9-50V-74H-19L0-94L19-74H9V-50Z"
                  fill="#ffb51b"
                  stroke="#854806"
                  stroke-width="2.5"
                />
              </g>
              <g id="speed" fill="#995605">
                <path
                  d="M220-92Q260 0 223 86"
                  stroke="#995605"
                  stroke-width="6"
                  fill="none"
                />
                <path d="M213 100L216 65L240 76Z" />
                <text x="258" y="8">n</text>
              </g>
              <g id="torque" fill="#be3929">
                <path
                  d="M-220-92Q-260 0-223 86"
                  stroke="#be3929"
                  stroke-width="6"
                  fill="none"
                />
                <path d="M-213 100L-216 65L-240 76Z" />
                <text x="-259" y="8">T</text>
              </g>
            </g>
          </svg>`;
  for (const [name, count] of [
    ['bolt', 8],
    ['slot', 24],
    ['bar', 20],
  ]) {
    byId(name + 's').innerHTML = Array.from(
      { length: count },
      (_, i) =>
        `<use href="#${name}" transform="rotate(${((i + 0.5) * 360) / count})"/>`,
    ).join('');
  }
}
