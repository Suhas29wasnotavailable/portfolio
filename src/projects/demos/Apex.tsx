import { useMemo, useState } from 'react';
import { asset } from '../../data/content';

/* Fitted values published in the apex-f1 README (56 dry races, 2022–2024). */
const COMPOUNDS = {
  S: { name: 'Soft', deg: 0.095, offset: 0.0, color: '#e10600' },
  M: { name: 'Medium', deg: 0.093, offset: 0.2, color: '#f5c518' },
  H: { name: 'Hard', deg: 0.079, offset: 0.31, color: '#e9e9e4' },
} as const;
type C = keyof typeof COMPOUNDS;
const KEYS: C[] = ['S', 'M', 'H'];

const LAPS = 52; // Silverstone
const PIT_LOSS = 22.7;
const PROGRESS = -3.12; // fuel burn and track evolution, first lap to last
const BASE = 90; // nominal; it cancels out of every comparison

interface Strategy {
  stops: number[]; // lap after which the car pits
  tyres: C[];
}

function lapTimes(s: Strategy): number[] {
  const out: number[] = [];
  let stint = 0;
  let age = 0;
  for (let lap = 1; lap <= LAPS; lap++) {
    const c = COMPOUNDS[s.tyres[stint]];
    let t = BASE + c.offset + c.deg * age + (PROGRESS * (lap - 1)) / (LAPS - 1);
    if (s.stops[stint] === lap) {
      t += PIT_LOSS;
      stint++;
      age = 0;
    } else age++;
    out.push(t);
  }
  return out;
}

const total = (s: Strategy) => lapTimes(s).reduce((a, b) => a + b, 0);
const legal = (s: Strategy) => new Set(s.tyres).size >= 2;

/** Stint cost has a closed form, so the exact optimum is a small exhaustive search. */
function solve(): { best: Strategy; time: number; searched: number; ms: number } {
  const t0 = performance.now();
  let best: Strategy = { stops: [26], tyres: ['M', 'H'] };
  let time = Infinity;
  let searched = 0;
  const consider = (s: Strategy) => {
    searched++;
    if (!legal(s)) return;
    const t = total(s);
    if (t < time) {
      time = t;
      best = s;
    }
  };
  for (const a of KEYS)
    for (const b of KEYS) {
      for (let p = 1; p < LAPS; p++) consider({ stops: [p], tyres: [a, b] });
      for (const c of KEYS)
        for (let p = 1; p < LAPS - 1; p++) for (let q = p + 1; q < LAPS; q++) consider({ stops: [p, q], tyres: [a, b, c] });
    }
  return { best, time, searched, ms: performance.now() - t0 };
}

const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${(s % 60).toFixed(3).padStart(6, '0')}`;
};

function Stints({ s }: { s: Strategy }) {
  const edges = [0, ...s.stops, LAPS];
  return (
    <div className="ax-stints">
      {s.tyres.map((t, i) => (
        <span key={i} style={{ flexGrow: edges[i + 1] - edges[i], background: COMPOUNDS[t].color }}>
          {COMPOUNDS[t].name[0]} · {edges[i + 1] - edges[i]}
        </span>
      ))}
    </div>
  );
}

export default function Apex() {
  const [mine, setMine] = useState<Strategy>({ stops: [18], tyres: ['S', 'H'] });
  const [reveal, setReveal] = useState(false);
  const solved = useMemo(solve, []);

  const myLaps = lapTimes(mine);
  const bestLaps = lapTimes(solved.best);
  const myTotal = myLaps.reduce((a, b) => a + b, 0);
  const gap = myTotal - solved.time;
  const ok = legal(mine);

  const setStops = (n: number) =>
    setMine(n === 1 ? { stops: [26], tyres: ['M', 'H'] } : { stops: [16, 34], tyres: ['S', 'M', 'H'] });
  const setStop = (i: number, v: number) => {
    const stops = [...mine.stops];
    stops[i] = v;
    if (stops.length === 2) {
      if (i === 0 && stops[0] >= stops[1]) stops[1] = Math.min(LAPS - 1, stops[0] + 1);
      if (i === 1 && stops[1] <= stops[0]) stops[0] = Math.max(1, stops[1] - 1);
    }
    setMine({ ...mine, stops });
  };
  const setTyre = (i: number, c: C) => setMine({ ...mine, tyres: mine.tyres.map((t, k) => (k === i ? c : t)) });

  // Chart: lap time without the pit-loss spike, so the sawtooth is readable.
  const W = 640;
  const H = 190;
  const strip = (laps: number[], s: Strategy) => laps.map((t, i) => (s.stops.includes(i + 1) ? t - PIT_LOSS : t));
  const a = strip(myLaps, mine);
  const b = strip(bestLaps, solved.best);
  const lo = Math.min(...a, ...b) - 0.2;
  const hi = Math.max(...a, ...b) + 0.2;
  const path = (v: number[]) => v.map((t, i) => `${i ? 'L' : 'M'}${(i / (LAPS - 1)) * W},${H - ((t - lo) / (hi - lo)) * H}`).join(' ');

  return (
    <div className="demo ax">
      <div className="ax-controls">
        <div className="d-row">
          <span className="d-label">Your strategy · Silverstone, 52 laps</span>
          <div className="d-chips">
            {[1, 2].map((n) => (
              <button type="button" key={n} className="pbtn small" aria-pressed={mine.stops.length === n} onClick={() => setStops(n)}>
                {n} stop{n > 1 ? 's' : ''}
              </button>
            ))}
          </div>
        </div>

        <Stints s={mine} />

        <div className="ax-stintgrid">
          {mine.tyres.map((t, i) => (
            <div key={i}>
              <span className="d-label">Stint {i + 1}</span>
              <div className="ax-tyres">
                {KEYS.map((k) => (
                  <button type="button" key={k} aria-pressed={t === k} onClick={() => setTyre(i, k)} style={{ ['--c' as string]: COMPOUNDS[k].color }} aria-label={`${COMPOUNDS[k].name} tyres for stint ${i + 1}`}>
                    {k}
                  </button>
                ))}
              </div>
              {i < mine.stops.length && (
                <label>
                  <span className="d-label">Pit at end of lap {mine.stops[i]}</span>
                  <input type="range" min={1} max={LAPS - 1} value={mine.stops[i]} onChange={(e) => setStop(i, Number(e.target.value))} />
                </label>
              )}
            </div>
          ))}
        </div>

        <dl className="ax-params">
          {KEYS.map((k) => (
            <div key={k}>
              <dt>
                <i style={{ background: COMPOUNDS[k].color }} />
                {COMPOUNDS[k].name}
              </dt>
              <dd>
                +{COMPOUNDS[k].deg.toFixed(3)} s per lap of age{COMPOUNDS[k].offset ? `, +${COMPOUNDS[k].offset.toFixed(2)} s base` : ''}
              </dd>
            </div>
          ))}
          <div>
            <dt>Pit stop</dt>
            <dd>{PIT_LOSS} s lost</dd>
          </div>
        </dl>
      </div>

      <div className="ax-result">
        <div className="ax-time" data-bad={!ok || undefined}>
          <span className="d-label">Race time</span>
          <b>{clock(myTotal)}</b>
          {ok ? (
            <p data-win={gap < 0.0005 || undefined}>
              {gap < 0.0005 ? 'That is the optimum. Nothing faster exists in this model.' : <>+{gap.toFixed(3)} s off the exact optimum</>}
            </p>
          ) : (
            <p>Illegal: a dry race needs two different compounds.</p>
          )}
        </div>

        <svg className="ax-chart" viewBox={`-34 -8 ${W + 44} ${H + 30}`} role="img" aria-label="Lap time by lap for your strategy and the optimum">
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1="0" x2={W} y1={H * f} y2={H * f} className="ax-grid" />
              <text x="-6" y={H * f + 3} className="ax-tick" textAnchor="end">
                {(hi - (hi - lo) * f).toFixed(1)}
              </text>
            </g>
          ))}
          {[1, 13, 26, 39, 52].map((l) => (
            <text key={l} x={((l - 1) / (LAPS - 1)) * W} y={H + 16} className="ax-tick" textAnchor="middle">
              L{l}
            </text>
          ))}
          {reveal && <path d={path(b)} className="ax-best" />}
          <path d={path(a)} className="ax-mine" />
        </svg>
        <p className="d-label ax-legend">
          <i className="mine" /> yours {reveal && <><i className="best" /> solver</>} · lap time in seconds, pit loss removed
        </p>

        <div className="ax-solver">
          <button type="button" className="pbtn small" aria-pressed={reveal} onClick={() => setReveal(!reveal)}>
            {reveal ? 'Hide' : 'Show'} the solver’s answer
          </button>
          {reveal && (
            <div>
              <Stints s={solved.best} />
              <p>
                Pit after lap {solved.best.stops.join(' and ')}. Found by checking all {solved.searched.toLocaleString()} one- and
                two-stop strategies in {solved.ms.toFixed(0)} ms. No learning required, which is the point: RL has to earn
                its place where this search stops working.
              </p>
            </div>
          )}
        </div>
      </div>

      <figure className="ax-replay">
        <img src={asset('assets/projects/apex-replay.jpg')} alt="APEX replay: twenty cars on the Silverstone outline beside a live timing tower" loading="lazy" />
        <figcaption>
          <span className="d-label">From the repository</span>
          The full replay: twenty cars on a circuit outline traced from real telemetry, lap 33 of 52.
        </figcaption>
      </figure>
    </div>
  );
}
