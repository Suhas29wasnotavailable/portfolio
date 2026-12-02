import { useMemo, useState } from 'react';
import data from '../../data/generated/blroad.json';

type Factor = 'traffic_flow' | 'cost' | 'feasibility' | 'environment' | 'social_impact' | 'safety' | 'public_transport';
interface Rule {
  kind: string;
  scores: Record<Factor, number>;
  cost: number[];
  months: number[];
  travel: number;
  pro: string;
  con: string;
  improvement: string;
}

const RULES = data.rules as Rule[];
const AREAS = data.areas;
const FACTORS: [Factor, string][] = [
  ['traffic_flow', 'Flow'],
  ['cost', 'Value'],
  ['feasibility', 'Feasible'],
  ['environment', 'Environment'],
  ['social_impact', 'Social'],
  ['safety', 'Safety'],
  ['public_transport', 'Transit'],
];
const nice = (k: string) => k.replace(/_/g, ' ');

// Equirectangular projection around Bengaluru; fine at city scale.
const LNG = [77.52, 77.76];
const LAT = [12.83, 13.06];
const W = 520;
const H = 520;
const px = (lng: number) => ((lng - LNG[0]) / (LNG[1] - LNG[0])) * W;
const py = (lat: number) => H - ((lat - LAT[0]) / (LAT[1] - LAT[0])) * H;

/** The same arithmetic as server/demo.ts. */
function evaluate(rules: Rule[]) {
  const factors = FACTORS.map(([f, label]) => ({ f, label, score: Math.round(rules.reduce((s, r) => s + r.scores[f], 0) / rules.length) }));
  const overall = Math.round((factors.reduce((s, f) => s + f.score, 0) / factors.length) * 10);
  return {
    factors,
    overall,
    verdict: overall >= 70 ? 'Recommended' : overall >= 45 ? 'Recommended with changes' : 'Not recommended',
    cost: [rules.reduce((s, r) => s + r.cost[0], 0), rules.reduce((s, r) => s + r.cost[1], 0)],
    months: [Math.max(...rules.map((r) => r.months[0])), Math.max(...rules.map((r) => r.months[1]))],
    travel: Math.max(-40, rules.reduce((s, r) => s + r.travel, 0)),
  };
}

export default function BLRoad() {
  const [kinds, setKinds] = useState<string[]>(['bus_lane']);
  const [ends, setEnds] = useState<string[]>(['silk-board', 'kr-puram']);
  const [build, setBuild] = useState(0);

  const rules = RULES.filter((r) => kinds.includes(r.kind));
  const result = useMemo(() => evaluate(rules.length ? rules : [RULES[3]]), [rules]);
  const [a, b] = ends.map((id) => AREAS.find((x) => x.id === id)!);

  const toggleKind = (k: string) => {
    setKinds((cur) => (cur.includes(k) ? (cur.length > 1 ? cur.filter((x) => x !== k) : cur) : [...cur, k].slice(-3)));
    setBuild((n) => n + 1);
  };
  const pick = (id: string) => {
    setEnds((cur) => (cur.includes(id) ? cur : [cur[1], id]));
    setBuild((n) => n + 1);
  };

  const R = 74;
  const radar = result.factors
    .map((f, i) => {
      const ang = (i / FACTORS.length) * Math.PI * 2 - Math.PI / 2;
      return `${Math.cos(ang) * R * (f.score / 10)},${Math.sin(ang) * R * (f.score / 10)}`;
    })
    .join(' ');
  const lead = rules[0] ?? RULES[3];
  const heavy = kinds.some((k) => ['flyover', 'underpass', 'metro_line', 'road_widening'].includes(k));

  return (
    <div className="demo br">
      <div className="br-map">
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Bengaluru congestion hotspots">
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i} className="br-grid">
              <line x1={(i + 1) * 52} y1="0" x2={(i + 1) * 52} y2={H} />
              <line x1="0" y1={(i + 1) * 52} x2={W} y2={(i + 1) * 52} />
            </g>
          ))}
          <line key={build} className="br-line" data-heavy={heavy || undefined} x1={px(a.lng)} y1={py(a.lat)} x2={px(b.lng)} y2={py(b.lat)} pathLength={1} />
          {AREAS.map((s) => {
            const on = ends.includes(s.id);
            return (
              <g key={s.id} className="br-spot" data-on={on || undefined} transform={`translate(${px(s.lng)} ${py(s.lat)})`} onClick={() => pick(s.id)} tabIndex={0} role="button" aria-label={`${s.name}, severity ${s.severity} of 3`} onKeyDown={(e) => e.key === 'Enter' && pick(s.id)}>
                <circle r={18} className="hit" />
                <circle r={3 + s.severity * 2.2} className="halo" />
                <circle r={3.2} className="dot" />
                <text x={px(s.lng) > W * 0.62 ? -10 : 10} y={-9} textAnchor={px(s.lng) > W * 0.62 ? 'end' : 'start'}>
                  {s.name.split(' / ')[0]}
                </text>
              </g>
            );
          })}
          <g className="br-north" transform={`translate(${W - 30} 34)`}>
            <path d="M0 -16 L6 8 L0 3 L-6 8 Z" />
            <text y="24" textAnchor="middle">N</text>
          </g>
        </svg>
        <p className="d-label">Click two hotspots to set the corridor · ring size is congestion severity</p>
      </div>

      <div className="br-panel">
        <div>
          <span className="d-label">Intervention · up to three</span>
          <div className="d-chips">
            {RULES.map((r) => (
              <button type="button" key={r.kind} className="pbtn small" aria-pressed={kinds.includes(r.kind)} onClick={() => toggleKind(r.kind)}>
                {nice(r.kind)}
              </button>
            ))}
          </div>
        </div>

        <div className="br-verdict">
          <div className="br-score">
            <svg viewBox="-50 -50 100 100" aria-hidden="true">
              <circle r="44" className="track" />
              <circle r="44" className="arc" pathLength={100} strokeDasharray={`${result.overall} 100`} />
            </svg>
            <b>{result.overall}</b>
          </div>
          <div>
            <span className="d-label">
              {kinds.map(nice).join(' + ')} · {a.name.split(' / ')[0]} → {b.name.split(' / ')[0]}
            </span>
            <h4>{result.verdict}</h4>
            <dl>
              <div>
                <dt>₹{result.cost[0]}–{result.cost[1]} cr</dt>
                <dd>estimated cost</dd>
              </div>
              <div>
                <dt>{result.months[0]}–{result.months[1]} mo</dt>
                <dd>to build</dd>
              </div>
              <div>
                <dt>{result.travel}%</dt>
                <dd>peak travel time</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="br-detail">
          <svg viewBox="-150 -100 300 200" className="br-radar" role="img" aria-label={result.factors.map((f) => `${f.label} ${f.score} of 10`).join(', ')}>
            {[0.25, 0.5, 0.75, 1].map((k) => (
              <polygon key={k} className="ring" points={FACTORS.map((_, i) => { const g = (i / FACTORS.length) * Math.PI * 2 - Math.PI / 2; return `${Math.cos(g) * R * k},${Math.sin(g) * R * k}`; }).join(' ')} />
            ))}
            <polygon className="shape" points={radar} />
            {result.factors.map((f, i) => {
              const g = (i / FACTORS.length) * Math.PI * 2 - Math.PI / 2;
              return (
                <text key={f.f} x={Math.cos(g) * (R + 12)} y={Math.sin(g) * (R + 12) + 3} textAnchor={Math.abs(Math.cos(g)) < 0.3 ? 'middle' : Math.cos(g) > 0 ? 'start' : 'end'}>
                  {f.label} {f.score}
                </text>
              );
            })}
          </svg>
          <ul>
            <li>
              <span className="d-label">For</span>
              {lead.pro}
            </li>
            <li>
              <span className="d-label">Against</span>
              {lead.con}
            </li>
            <li>
              <span className="d-label">Board suggests</span>
              {lead.improvement}
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
