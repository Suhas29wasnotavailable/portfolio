import { useEffect, useRef, useState } from 'react';

/* Values from the project's config.py. */
const POP = 200;
const LEN = 12;
const BASES = 'ATGC';
const MOTIFS: Record<'A' | 'B', [string, string]> = { A: ['GAT', 'CCA'], B: ['TGC', 'AAG'] };
const REGION_STARTS = [2, 8];
const FRAME_OFFSETS = [-3, 0, 3];
const FLOOR = 32;
const MOTIF_WEIGHT = 48;
const LENGTH_PENALTY = 1.5;
const THRESHOLD = 55;
const NOISE_SD = 5.6;
const CROSSOVER = 0.7;
const RESCUE = 0.05;
const ENVS: Record<string, { offset: number; gc: number }> = {
  Normal: { offset: 0, gc: 10 },
  Cold: { offset: 2.4, gc: 60 },
  Hot: { offset: -2.1, gc: 35 },
  'High Competition': { offset: -1.3, gc: -10 },
  'Resource Scarcity': { offset: -2.0, gc: 35 },
};

interface Org {
  seq: string;
  sp: 'A' | 'B';
  fit: number;
}

function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(next() || 1e-9)) * Math.cos(2 * Math.PI * next());
  return { next, gauss, pick: (s: string) => s[Math.floor(next() * s.length)] };
}

/** Motif match across both critical regions, read at the best frame, minus length drift. */
function genetic(seq: string, sp: 'A' | 'B') {
  let best = 0;
  for (const off of FRAME_OFFSETS) {
    let hits = 0;
    MOTIFS[sp].forEach((m, r) => {
      for (let k = 0; k < 3; k++) if (seq[REGION_STARTS[r] + off + k] === m[k]) hits++;
    });
    best = Math.max(best, hits);
  }
  return FLOOR + (MOTIF_WEIGHT * best) / 6 - LENGTH_PENALTY * Math.abs(seq.length - LEN);
}

function fitness(o: Org, env: string) {
  const e = ENVS[env];
  const gc = [...o.seq].filter((c) => c === 'G' || c === 'C').length / o.seq.length;
  let adapt = e.offset + Math.max(-15, Math.min(15, e.gc * (gc - 0.5)));
  if (env === 'Cold') adapt += o.sp === 'B' ? 2.8 : -2.8;
  if (env === 'Resource Scarcity') adapt -= 1.5 * Math.max(0, o.seq.length - LEN);
  return Math.max(0, Math.min(100, genetic(o.seq, o.sp) + adapt));
}

function mutate(seq: string, rate: number, r: ReturnType<typeof rng>) {
  let out = '';
  for (const base of seq) {
    if (r.next() >= rate) {
      out += base;
      continue;
    }
    const roll = r.next() * 149; // Substitution 47 : Insertion 60 : Deletion 42
    if (roll < 47) out += r.pick(BASES.replace(base, ''));
    else if (roll < 107) out += base + r.pick(BASES);
    // else: deletion
  }
  return out.length >= 6 && out.length <= 30 ? out : seq;
}

interface Stat {
  mean: number;
  survived: number;
  shareA: number;
}

function founders(r: ReturnType<typeof rng>, env: string): Org[] {
  return Array.from({ length: POP }, (_, i) => {
    const sp = i % 2 ? 'B' : 'A';
    // Founders carry about half their motif: viable, with room to adapt.
    const seq = Array.from({ length: LEN }, (_, k) => {
      const region = REGION_STARTS.findIndex((s) => k >= s && k < s + 3);
      return region >= 0 && r.next() < 0.55 ? MOTIFS[sp][region][k - REGION_STARTS[region]] : r.pick(BASES);
    }).join('');
    const o: Org = { seq, sp, fit: 0 };
    o.fit = fitness(o, env);
    return o;
  });
}

function step(pop: Org[], rate: number, env: string, r: ReturnType<typeof rng>): { pop: Org[]; stat: Stat } {
  let survivors = pop.filter((o) => o.fit + r.gauss() * NOISE_SD >= THRESHOLD);
  const floor = Math.ceil(POP * RESCUE);
  if (survivors.length < floor) survivors = [...pop].sort((a, b) => b.fit - a.fit).slice(0, floor);
  const stat: Stat = {
    mean: pop.reduce((s, o) => s + o.fit, 0) / pop.length,
    survived: survivors.length / pop.length,
    shareA: pop.filter((o) => o.sp === 'A').length / pop.length,
  };
  const next: Org[] = [];
  while (next.length < POP) {
    const p = survivors[Math.floor(r.next() * survivors.length)];
    let seq = p.seq;
    if (r.next() < CROSSOVER) {
      const mates = survivors.filter((m) => m.sp === p.sp && Math.abs(m.seq.length - p.seq.length) <= 3);
      const q = mates[Math.floor(r.next() * mates.length)];
      const cut = 1 + Math.floor(r.next() * (Math.min(p.seq.length, q.seq.length) - 1));
      seq = p.seq.slice(0, cut) + q.seq.slice(cut);
    }
    const child: Org = { seq: mutate(seq, rate, r), sp: p.sp, fit: 0 };
    child.fit = fitness(child, env);
    next.push(child);
  }
  return { pop: next, stat };
}

const GENS = 50;

export default function Dna() {
  const [rate, setRate] = useState(0.05);
  const [env, setEnv] = useState('Normal');
  const [running, setRunning] = useState(true);
  const [history, setHistory] = useState<Stat[]>([]);
  const [pop, setPop] = useState<Org[]>([]);
  const sim = useRef<{ r: ReturnType<typeof rng>; pop: Org[] } | null>(null);
  const live = useRef({ rate, env });
  live.current = { rate, env };

  const reset = () => {
    const r = rng(42);
    const p = founders(r, live.current.env);
    sim.current = { r, pop: p };
    setPop(p);
    setHistory([]);
    setRunning(true);
  };
  useEffect(reset, []);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const s = sim.current;
      if (!s) return;
      // Re-score against the current environment, so a mid-run change bites immediately.
      for (const o of s.pop) o.fit = fitness(o, live.current.env);
      const out = step(s.pop, live.current.rate, live.current.env, s.r);
      s.pop = out.pop;
      setPop(out.pop);
      setHistory((h) => {
        const n = [...h, out.stat];
        if (n.length >= GENS) setRunning(false);
        return n;
      });
    }, 220);
    return () => clearInterval(t);
  }, [running]);

  const last = history[history.length - 1];
  const W = 420;
  const H = 150;
  const line = (f: (s: Stat) => number, lo: number, hi: number) =>
    history.map((s, i) => `${i ? 'L' : 'M'}${(i / (GENS - 1)) * W},${H - ((f(s) - lo) / (hi - lo)) * H}`).join(' ');
  const best = pop.length ? pop.reduce((a, b) => (b.fit > a.fit ? b : a)) : null;

  return (
    <div className="demo dn">
      <div className="dn-dish">
        <div className="d-row">
          <span className="d-label">
            Generation {history.length} / {GENS} · 200 organisms · seed 42
          </span>
          <span className="d-label dn-key">
            <i data-s="A" /> species A <i data-s="B" /> species B · brighter is fitter
          </span>
        </div>
        <div className="dn-grid" aria-hidden="true">
          {pop.map((o, i) => (
            <i key={i} data-s={o.sp} data-dead={o.fit < THRESHOLD || undefined} style={{ opacity: 0.18 + Math.max(0, (o.fit - 30) / 50) * 0.82 }} />
          ))}
        </div>
        {best && (
          <p className="dn-best">
            <span className="d-label">Fittest genome · species {best.sp} · {best.fit.toFixed(1)}</span>
            <code>
              {[...best.seq].map((c, i) => {
                const hot = REGION_STARTS.some((s) => i >= s && i < s + 3);
                return (
                  <b key={i} data-hot={hot || undefined}>
                    {c}
                  </b>
                );
              })}
            </code>
            <span className="d-label">target motifs {MOTIFS[best.sp].join(' · ')} in the two marked regions</span>
          </p>
        )}
      </div>

      <div className="dn-side">
        <div className="dn-controls">
          <label>
            <span className="d-label">Mutation rate per base · {rate.toFixed(2)}</span>
            <input type="range" min={0} max={0.3} step={0.01} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          </label>
          <div>
            <span className="d-label">Environment</span>
            <div className="d-chips">
              {Object.keys(ENVS).map((e) => (
                <button type="button" key={e} className="pbtn small" aria-pressed={env === e} onClick={() => setEnv(e)}>
                  {e}
                </button>
              ))}
            </div>
          </div>
          <div className="d-chips">
            <button type="button" className="pbtn small" onClick={() => setRunning(!running)} disabled={history.length >= GENS}>
              {running ? 'Pause' : 'Resume'}
            </button>
            <button type="button" className="pbtn small" onClick={reset}>
              Restart from founders
            </button>
          </div>
        </div>

        <svg className="dn-chart" viewBox={`-30 -8 ${W + 40} ${H + 28}`} role="img" aria-label="Mean fitness and survival rate by generation">
          <line x1="0" x2={W} y1={H - ((THRESHOLD - 30) / 60) * H} y2={H - ((THRESHOLD - 30) / 60) * H} className="thr" />
          <text x={W} y={H - ((THRESHOLD - 30) / 60) * H - 4} textAnchor="end">
            survival threshold 55
          </text>
          {[30, 60, 90].map((v) => (
            <text key={v} x="-6" y={H - ((v - 30) / 60) * H + 3} textAnchor="end">
              {v}
            </text>
          ))}
          <line x1="0" x2={W} y1={H} y2={H} className="axis" />
          <path d={line((s) => s.survived * 60 + 30, 30, 90)} className="surv" />
          <path d={line((s) => s.mean, 30, 90)} className="mean" />
          <text x={W / 2} y={H + 18} textAnchor="middle">
            generation →
          </text>
        </svg>

        <dl className="dn-stats">
          <div>
            <dt>{last ? last.mean.toFixed(1) : '–'}</dt>
            <dd><i className="k-mean" /> mean fitness</dd>
          </div>
          <div>
            <dt>{last ? `${(last.survived * 100).toFixed(0)}%` : '–'}</dt>
            <dd><i className="k-surv" /> survived selection</dd>
          </div>
          <div>
            <dt>{last ? `${(last.shareA * 100).toFixed(0)} : ${(100 - last.shareA * 100).toFixed(0)}` : '–'}</dt>
            <dd>species A : B</dd>
          </div>
        </dl>
        <p className="dn-hint">Push the mutation rate up and see whether selection can still keep the motifs intact. Then switch to Cold, where the config gives species B the advantage.</p>
      </div>
    </div>
  );
}
