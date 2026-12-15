'use client';

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  criticalSpeed,
  loadTorque,
  maximumTorque,
  motorTorque,
  operatingPoints,
  stepOperatingPoint,
} from '@/lib/induction-stability-model.mjs';
import './induction-stability-lesson.css';

type PointKind = 'a' | 'b';
type MotionStatus = 'idle' | 'dragging' | 'moving' | 'returned' | 'stalled';

const points = operatingPoints();
const plot = { left: 82, top: 48, width: 770, height: 360, maxTorque: 2.3 };
const plotBottom = plot.top + plot.height;
const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));
const xy = (speed: number, torque = motorTorque(speed)) => ({
  x: plot.left + (torque / plot.maxTorque) * plot.width,
  y: plot.top + (1 - speed) * plot.height,
});
const coord = (speed: number) => {
  const point = xy(speed);
  return `${point.x},${point.y}`;
};
const motorCurve = Array.from({ length: 181 }, (_, index) => {
  const speed = index / 180;
  return `${index ? 'L' : 'M'} ${coord(speed)}`;
}).join(' ');

function trajectory(from: number, to: number) {
  return Array.from({ length: 41 }, (_, index) => {
    const speed = from + ((to - from) * index) / 40;
    return `${index ? 'L' : 'M'} ${coord(speed)}`;
  }).join(' ');
}

function Fraction({ top, bottom }: { top: string; bottom: string }) {
  return (
    <span className="speed-fraction">
      <span>{top}</span>
      <span>{bottom}</span>
    </span>
  );
}

export function InductionStabilityLesson() {
  const [selected, setSelected] = useState<PointKind>('a');
  const [speed, setSpeed] = useState(points.a);
  const [status, setStatus] = useState<MotionStatus>('idle');
  const [origin, setOrigin] = useState(points.a);
  const svgRef = useRef<SVGSVGElement>(null);
  const speedRef = useRef(points.a);
  const draggingRef = useRef(false);
  const torque = motorTorque(speed);
  const torqueDifference = torque - loadTorque;
  const balanced = Math.abs(torqueDifference) < 0.005;
  const live = xy(speed);
  const load = xy(speed, loadTorque);
  const minimumSpeed = selected === 'a' ? criticalSpeed + 0.008 : 0;

  useEffect(() => {
    if (status !== 'moving') return;
    let frame = 0;
    let last: number | undefined;
    const animate = (now: number) => {
      if (last !== undefined) {
        const next = stepOperatingPoint(
          speedRef.current,
          Math.min((now - last) / 1000, 0.05),
        );
        speedRef.current = next.speed;
        setSpeed(next.speed);
        if (next.status !== 'moving') {
          setStatus(next.status === 'stalled' ? 'stalled' : 'returned');
          return;
        }
      }
      last = now;
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [status]);

  const updateSpeed = (next: number) => {
    const constrained = clamp(next, minimumSpeed, 0.995);
    speedRef.current = constrained;
    setSpeed(constrained);
  };

  const finishMotion = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    const difference = motorTorque(speedRef.current) - loadTorque;
    if (Math.abs(difference) < 1e-7) {
      setStatus(
        Math.abs(speedRef.current - points.a) < 1e-7 ? 'returned' : 'idle',
      );
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const stalled = speedRef.current < points.b && difference < 0;
      const finalSpeed = stalled ? 0 : points.a;
      speedRef.current = finalSpeed;
      setSpeed(finalSpeed);
      setStatus(stalled ? 'stalled' : 'returned');
      return;
    }
    setStatus('moving');
  };

  const beginDrag = (event: ReactPointerEvent<SVGGElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    setOrigin(speedRef.current);
    setStatus('dragging');
  };

  const dragTo = (event: ReactPointerEvent<SVGGElement>) => {
    if (!draggingRef.current || !svgRef.current) return;
    event.preventDefault();
    const bounds = svgRef.current.getBoundingClientRect();
    const viewY = ((event.clientY - bounds.top) / bounds.height) * 500;
    updateSpeed((plotBottom - viewY) / plot.height);
  };

  const selectPoint = (point: PointKind) => {
    draggingRef.current = false;
    const initialSpeed = points[point];
    speedRef.current = initialSpeed;
    setSelected(point);
    setSpeed(initialSpeed);
    setOrigin(initialSpeed);
    setStatus('idle');
  };

  const keyDown = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    event.stopPropagation();
    if (!draggingRef.current) {
      draggingRef.current = true;
      setOrigin(speedRef.current);
      setStatus('dragging');
    }
    updateSpeed(speedRef.current + (event.key === 'ArrowUp' ? 0.01 : -0.01));
  };

  const keyUp = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    event.stopPropagation();
    finishMotion();
  };

  const directionClass =
    status === 'stalled'
      ? 'stalled'
      : balanced
        ? 'balanced'
        : torqueDifference > 0
          ? 'accelerate'
          : 'decelerate';
  const relation = balanced
    ? 'T = Tₗ'
    : torqueDifference > 0
      ? 'T > Tₗ'
      : 'T < Tₗ';
  const direction = balanced
    ? '转速不变'
    : torqueDifference > 0
      ? '加速 · n ↑'
      : '减速 · n ↓';

  let feedback =
    selected === 'a'
      ? 'a 点受到小扰动后会产生恢复作用。拖动绿色点，松手观察它回到原平衡点。'
      : 'b 点受到小扰动后会继续偏离。拖动红色点：向上最终到 a，向下直到堵转。';
  if (status === 'dragging')
    feedback = `${relation}，松手后${balanced ? '保持当前平衡' : direction}。`;
  else if (status === 'moving')
    feedback = `${relation} → ${direction}；工作点始终沿电机的机械特性曲线运动。`;
  else if (status === 'returned')
    feedback =
      selected === 'a'
        ? '已回到 a：T = Tₗ，转速恢复。稳定点的扰动会自行消失。'
        : '已落到 a：T = Tₗ。原 b 点的扰动使系统离开 b，并在稳定区建立新平衡。';
  else if (status === 'stalled')
    feedback = 'n = 0：此时仍有 T < Tₗ，电机不能自行加速，进入堵转状态。';

  return (
    <div className="induction-stability-body">
      <div className="eyebrow">
        <span />
        4.2 稳定运行 <b>机械特性曲线 / 工作点稳定性</b>
      </div>
      <div className="induction-stability-heading">
        <div>
          <h1>拖动工作点：它会回来，还是越走越远？</h1>
          <p>沿机械特性曲线拉动 a 或 b，松手后观察转矩差怎样决定运动。</p>
        </div>
        <span>鼠标拖动 · 也可用 ↑ ↓ 键</span>
      </div>
      <div className="induction-stability-criterion">
        <div>
          <b>稳定运行的充分条件</b>
          <strong>
            <Fraction top="dT" bottom="dn" /> &lt;{' '}
            <Fraction top="dTₗ" bottom="dn" />
          </strong>
        </div>
        <p>
          恒转矩负载：dTₗ/dn = 0
          <br />
          <b>稳定区：dT/dn &lt; 0，即 n &gt; nₘ</b>
        </p>
        <div>
          <strong>
            T − Tₗ = J <Fraction top="dΩ" bottom="dt" />
          </strong>
          <p>
            T − Tₗ &gt; 0：加速
            <br />T − Tₗ &lt; 0：减速
          </p>
        </div>
      </div>
      <div className="induction-stability-workspace">
        <section
          className="induction-stability-plot-panel"
          aria-label="异步电机机械特性与可拖动工作点"
        >
          <div className="induction-stability-plot-heading">
            <b>机械特性曲线与恒转矩负载</b>
            <span>纵轴 n / n₀ · 横轴 T / Tₙ</span>
          </div>
          <svg
            ref={svgRef}
            className="induction-stability-chart"
            viewBox="0 0 940 500"
            aria-label={`电机机械特性与恒转矩负载有两个交点。a 为稳定点，b 为不稳定点。当前选择 ${selected} 点，转速 ${(speed * 100).toFixed(1)}% n₀，${relation}，${direction}。`}
          >
            <defs>
              <marker
                id="induction-axis-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M0 0L10 5L0 10Z" fill="#536f64" />
              </marker>
              <marker
                id="induction-stable-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M0 0L10 5L0 10Z" fill="#4b9b70" />
              </marker>
              <marker
                id="induction-unstable-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M0 0L10 5L0 10Z" fill="#cc6c5e" />
              </marker>
              <marker
                id="induction-motion-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M0 0L10 5L0 10Z" fill="#bd7a2d" />
              </marker>
            </defs>
            <rect
              className="induction-stability-stable-region"
              x={plot.left}
              y={plot.top}
              width={plot.width}
              height={xy(criticalSpeed).y - plot.top}
            />
            <rect
              className="induction-stability-unstable-region"
              x={plot.left}
              y={xy(criticalSpeed).y}
              width={plot.width}
              height={plotBottom - xy(criticalSpeed).y}
            />
            <path
              className="induction-stability-grid"
              d={`M${plot.left} ${xy(0.5).y}H${plot.left + plot.width} M${plot.left} ${xy(0.25).y}H${plot.left + plot.width} M${xy(0, 0.5).x} ${plot.top}V${plotBottom} M${xy(0, 1).x} ${plot.top}V${plotBottom} M${xy(0, 1.5).x} ${plot.top}V${plotBottom} M${xy(0, 2).x} ${plot.top}V${plotBottom}`}
            />
            <text
              className="induction-stability-region-label stable"
              x="103"
              y="77"
            >
              稳定工作区 · 扰动后恢复
            </text>
            <text
              className="induction-stability-region-label unstable"
              x="103"
              y="389"
            >
              不稳定工作区 · 扰动后偏离
            </text>
            <path
              className="induction-stability-critical"
              d={`M${plot.left} ${xy(criticalSpeed).y}H${plot.left + plot.width}`}
            />
            <text
              className="induction-stability-tick-label"
              x="42"
              y={xy(criticalSpeed).y + 5}
            >
              nₘ
            </text>
            <text
              className="induction-stability-tick-label"
              x={plot.left + plot.width - 89}
              y={xy(criticalSpeed).y - 10}
            >
              临界转速 nₘ
            </text>
            <path
              className="induction-stability-axis"
              d={`M${plot.left} ${plotBottom}H895 M${plot.left} ${plotBottom}V18`}
              markerEnd="url(#induction-axis-arrow)"
            />
            <text className="induction-stability-axis-label" x="52" y="28">
              n
            </text>
            <text className="induction-stability-axis-label" x="895" y="447">
              T
            </text>
            <text className="induction-stability-tick-label" x="55" y="433">
              O
            </text>
            <text
              className="induction-stability-tick-label"
              x="48"
              y={plot.top + 5}
            >
              n₀
            </text>
            {[0.5, 1, 1.5, 2].map((value) => (
              <text
                key={value}
                className="induction-stability-tick-label"
                x={xy(0, value).x - 9}
                y="433"
              >
                {value.toFixed(1)}
              </text>
            ))}
            <path className="induction-stability-motor-curve" d={motorCurve} />
            <text className="induction-stability-curve-label" x="687" y="102">
              电机 T = f(n)
            </text>
            <path
              className="induction-stability-load-line"
              d={`M${load.x} ${plot.top - 8}V${plotBottom}`}
            />
            <text
              className="induction-stability-load-label"
              x={load.x - 17}
              y="459"
            >
              Tₗ
            </text>
            <text
              className="induction-stability-load-label"
              x={load.x + 12}
              y="35"
            >
              恒转矩负载
            </text>
            {([-1, 1] as const).map((sign) => (
              <path
                key={`a-${sign}`}
                className="induction-stability-guide stable"
                d={`M ${coord(points.a + sign * 0.057)} L ${coord(points.a + sign * 0.022)}`}
                markerEnd="url(#induction-stable-arrow)"
              />
            ))}
            {([-1, 1] as const).map((sign) => (
              <path
                key={`b-${sign}`}
                className="induction-stability-guide unstable"
                d={`M ${coord(points.b + sign * 0.035)} L ${coord(points.b + sign * 0.09)}`}
                markerEnd="url(#induction-unstable-arrow)"
              />
            ))}
            {(status !== 'idle' || speed !== points[selected]) && (
              <path
                className="induction-stability-trail"
                d={trajectory(origin, speed)}
              />
            )}
            {!balanced && status !== 'stalled' && (
              <>
                <path
                  className="induction-stability-motion-arrow"
                  d={`M${live.x + 35} ${live.y}v${torqueDifference > 0 ? -42 : 42}`}
                  markerEnd="url(#induction-motion-arrow)"
                />
                <text
                  className="induction-stability-motion-label"
                  x={live.x + 49}
                  y={live.y + (torqueDifference > 0 ? -27 : 34)}
                >
                  {torqueDifference > 0 ? 'n ↑ 加速' : 'n ↓ 减速'}
                </text>
              </>
            )}
            <g className="induction-stability-anchor a">
              <circle cx={xy(points.a).x} cy={xy(points.a).y} r="7" />
              <text x={xy(points.a).x - 30} y={xy(points.a).y - 16}>
                a · 稳定
              </text>
            </g>
            <g className="induction-stability-anchor b">
              <circle cx={xy(points.b).x} cy={xy(points.b).y} r="7" />
              <text x={xy(points.b).x - 42} y={xy(points.b).y + 29}>
                b · 不稳定
              </text>
            </g>
            <g
              className={`induction-stability-live ${selected}`}
              tabIndex={0}
              aria-label={`拖动 ${selected} 工作点，当前 ${(speed * 100).toFixed(1)}% n₀，${relation}，${direction}。也可使用上下方向键。`}
              onPointerDown={beginDrag}
              onPointerMove={dragTo}
              onPointerUp={finishMotion}
              onPointerCancel={finishMotion}
              onLostPointerCapture={finishMotion}
              onKeyDown={keyDown}
              onKeyUp={keyUp}
              onBlur={finishMotion}
            >
              <circle className="point-halo" cx={live.x} cy={live.y} r="20" />
              <circle className="hit-area" cx={live.x} cy={live.y} r="29" />
              <circle className="point-core" cx={live.x} cy={live.y} r="11" />
              {status === 'idle' && (
                <text
                  className="induction-stability-drag-label"
                  x={live.x + 19}
                  y={live.y + (selected === 'a' ? 30 : -20)}
                >
                  按住拖动
                </text>
              )}
            </g>
            {status === 'stalled' && (
              <text
                className="induction-stability-stalled-label"
                x={live.x + 28}
                y={live.y - 17}
              >
                n = 0 · 堵转
              </text>
            )}
          </svg>
          <div className="induction-stability-legend">
            <span>
              <i />
              电机转矩 T
            </span>
            <span>
              <i className="load" />
              负载转矩 Tₗ
            </span>
            <span>
              <i className="point" />
              运动点与轨迹
            </span>
          </div>
        </section>
        <aside
          className="induction-stability-panel"
          aria-label="工作点控制与实时判断"
        >
          <div className="induction-stability-point-tabs">
            {(['a', 'b'] as const).map((point) => (
              <button
                key={point}
                type="button"
                className={point}
                aria-pressed={selected === point}
                onClick={() => selectPoint(point)}
              >
                <b>
                  {point} · {point === 'a' ? '稳定工作点' : '不稳定工作点'}
                </b>
                <small>
                  {point === 'a'
                    ? 'n > nₘ · 具有恢复作用'
                    : '0 < n < nₘ · 具有偏离作用'}
                </small>
              </button>
            ))}
          </div>
          <div className="induction-stability-dynamics-card">
            <div className="induction-stability-equation">
              <strong>T − Tₗ = J dΩ/dt</strong>
              <span>运动方程</span>
            </div>
            <div className="induction-stability-readouts">
              <div>
                转速 n / n₀<b>{speed.toFixed(3)}</b>
              </div>
              <div>
                电机转矩 T / Tₙ<b>{torque.toFixed(3)}</b>
              </div>
              <div>
                转矩差 ΔT / Tₙ
                <b>
                  {(Math.abs(torqueDifference) < 0.0005
                    ? 0
                    : torqueDifference
                  ).toFixed(3)}
                </b>
              </div>
            </div>
            <div className={`induction-stability-direction ${directionClass}`}>
              <span>{balanced ? '＝' : torqueDifference > 0 ? '↑' : '↓'}</span>
              <div>
                <b>{relation}</b>
                <small>
                  {status === 'stalled' ? 'n = 0 · 堵转' : direction}
                </small>
              </div>
            </div>
          </div>
          <p
            className="induction-stability-feedback"
            aria-live={status === 'moving' ? 'off' : 'polite'}
          >
            {feedback}
          </p>
          <ol className="induction-stability-chain">
            <li>
              <span>01</span>
              <div>
                <b>比较转矩</b>　由拖到的位置读出 T 与 Tₗ
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <b>判断方向</b>　T − Tₗ 为正加速，为负减速
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <b>看到终点</b>　回到 a，或减速至 n = 0
              </div>
            </li>
          </ol>
          <div className="induction-stability-actions">
            <button type="button" onClick={() => selectPoint(selected)}>
              ↻ 复位当前点
            </button>
            <span>
              拖动范围沿红色曲线
              <br />a 点仅限稳定工作区
            </span>
          </div>
        </aside>
      </div>
      <p className="induction-stability-note">
        教学模型：T/Tₙ = 2(Tₘ/Tₙ) / (s/sₘ + sₘ/s)，Tₘ/Tₙ ={' '}
        {maximumTorque.toFixed(1)}，sₘ = 0.25，Tₗ/Tₙ = {loadTorque.toFixed(1)}
        ；n₀
        为同步转速。动画时间经过缩放，用于说明运动方向与最终平衡，不代表具体电机的过渡时间。
      </p>
    </div>
  );
}
