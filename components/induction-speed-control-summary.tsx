export function InductionSpeedControlSummary() {
  return (
    <div className="speed-summary-body induction-speed">
      <div className="eyebrow">
        <span />
        4.4 调速 <b>调速方法 / 六项性能指标</b>
      </div>
      <div className="speed-summary-heading">
        <h1>三相异步电动机的调速</h1>
        <div className="speed-equation">
          n = (1 − s)n₀ = (1 − s)
          <span className="speed-fraction">
            <span>60 f₁</span>
            <span>p</span>
          </span>
        </div>
      </div>
      <div className="speed-equation-band">
        <span>
          改变磁极对数 p　<b>有级调速</b>
        </span>
        <span>
          改变转差率 s　<b>可无级调速</b>
        </span>
        <span>
          改变电源频率 f₁（变频调速）　<b>可无级调速</b>
        </span>
      </div>
      <div className="voltage-summary-grid">
        <section className="speed-summary-card">
          <div className="speed-card-index">01 / 调速范围</div>
          <h2>
            D = n<sub>max</sub> / n<sub>min</sub>
          </h2>
          <p>规定负载和静差率下，最高与最低转速之比。</p>
        </section>
        <section className="speed-summary-card">
          <div className="speed-card-index">02 / 调速方向</div>
          <h2>向上调速与向下调速</h2>
          <p>
            以额定转速为基准，高于额定转速为向上调速，低于额定转速为向下调速。
          </p>
        </section>
        <section className="speed-summary-card">
          <div className="speed-card-index">03 / 调速平滑性</div>
          <h2>平滑系数　σ = nᵢ / nᵢ₋₁</h2>
          <p>按转速从低到高排列，相邻两级的转速比越接近 1，调速越平滑。</p>
        </section>
        <section className="speed-summary-card">
          <div className="speed-card-index">04 / 转速稳定性</div>
          <h2>静差率　δ = (n₀ − n) / n₀ × 100%</h2>
          <p>从理想空载转速 n₀ 降到满载转速 n，降幅占比越小，转速越稳定。</p>
        </section>
        <section className="speed-summary-card">
          <div className="speed-card-index">05 / 调速经济性</div>
          <h2>设备投资与运行费用</h2>
          <p>比较调速装置的购置成本，以及各常用转速下的能耗和维护费用。</p>
        </section>
        <section className="speed-summary-card">
          <div className="speed-card-index">06 / 调速时的允许负载</div>
          <h2>不同转速下满载运行</h2>
          <p>
            输出转矩相同 → 恒转矩调速
            <br />
            输出功率相同 → 恒功率调速
          </p>
        </section>
      </div>
      <div className="speed-summary-footer">
        <svg
          width="270"
          height="150"
          viewBox="0 0 270 150"

          aria-label="两条平行机械特性在额定转矩下转速降相同，低速时静差率更大"
        >
          <path
            d="M44 10V132H257M39 18l5-9 5 9M248 127l10 5-10 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <text x="54" y="17">
            n
          </text>
          <text x="249" y="149">
            T
          </text>
          <path d="M169 26V132" stroke="currentColor" strokeDasharray="4 4" />
          <text x="158" y="144">
            T
            <tspan baselineShift="sub" fontSize="12">
              N
            </tspan>
          </text>
          {[26, 85].map((y, i) => (
            <g
              key={y}
              transform={`translate(44 ${y})`}
              color={i ? '#a65a33' : '#25685a'}
              fill="currentColor"
            >
              <text x="-37" y="5">
                {i ? 'n₀₂' : 'n₀₁'}
              </text>
              <path d="M0 0H130" stroke="currentColor" strokeDasharray="6 4" />
              <path d="M0 0L190 38" stroke="currentColor" strokeWidth="3" />
              <path
                d="M125 0v25m-4-18 4-7 4 7m-8 11 4 7 4-7"
                stroke="currentColor"
                fill="none"
              />
              <text x="135" y="18">
                Δn
                <tspan baselineShift="sub" fontSize="13">
                  N
                </tspan>
              </text>
            </g>
          ))}
        </svg>
        <div>
          <b>
            额定转速降 Δn<sub>N</sub> 相同，低速时静差率更大
          </b>
          <div className="speed-card-equation">
            D ={' '}
            <span className="speed-fraction">
              <span>
                n<sub>N</sub> δ
              </span>
              <span>
                Δn<sub>N</sub> (1 − δ)
              </span>
            </span>
          </div>
          取 n<sub>max</sub> = n<sub>N</sub>，δ 为最低速时的静差率，按小数代入。
        </div>
        <div>
          <b>
            例　n<sub>N</sub> = 1430 r/min
          </b>
          <p>
            ① Δn<sub>N</sub> = 115 r/min 时，δ ≤ 30%，D 最大约为 5.3。
            <br />　 若要求 δ ≤ 20%，D 最大约为 3.1。
          </p>
          <p>
            ② D = 20，δ ≤ 5% 时，Δn<sub>N</sub> 最大约为 3.76 r/min。
          </p>
        </div>
      </div>
    </div>
  );
}
