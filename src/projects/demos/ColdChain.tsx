import { useState } from 'react';

/* Straight from cold_chain.ttl. Times are IST on the day of travel. */
const SHIPMENTS = {
  S101: {
    product: 'Vaccine-A',
    container: 'C7',
    sensor: 'T91',
    range: [2.0, 8.0],
    from: 'Bengaluru-North',
    to: 'Mysuru-Central',
    dispatch: 8.0,
    arrival: 12.5,
    readings: [
      [7.5, 1.6],
      [9, 4.2],
      [10, 5.1],
      [11, 9.4],
      [12, 6.0],
    ],
    axis: [-1, 12],
  },
  S102: {
    product: 'Vaccine-B',
    container: 'C8',
    sensor: 'T92',
    range: [-25.0, -15.0],
    from: 'Mysuru-Central',
    to: 'Bengaluru-North',
    dispatch: 7.5,
    arrival: 11.75,
    readings: [
      [8, -20.4],
      [9.5, -18.7],
      [11, -19.9],
    ],
    axis: [-28, -12],
  },
} as const;
type Id = keyof typeof SHIPMENTS;

const hhmm = (t: number) => `${String(Math.floor(t)).padStart(2, '0')}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}`;

const QUERIES = [
  {
    id: 'CQ2',
    q: 'What temperature range must each shipment be kept within?',
    sparql: `SELECT ?shipment ?product ?min ?max ?unit WHERE {
  ?s cc:code ?shipment ;
     cc:containsLot/cc:ofProduct ?p .
  ?p rdfs:label ?product ;
     cc:requiredRange ?r .
  ?r cc:minTemperature ?min ;
     cc:maxTemperature ?max ;
     cc:temperatureUnit ?unit .
}`,
    head: ['shipment', 'product', 'min', 'max', 'unit'],
    rows: [
      ['S101', 'Vaccine-A', '2.0', '8.0', 'DEG_C'],
      ['S102', 'Vaccine-B', '-25.0', '-15.0', 'DEG_C'],
    ],
    note: 'The range belongs to the product, and is reached through the lot: a property path, not a duplicated fact.',
  },
  {
    id: 'CQ3',
    q: 'Which readings taken during transit were outside the permitted range?',
    sparql: `SELECT ?shipment ?sensor ?time ?value ?min ?max WHERE {
  ?s cc:code ?shipment ; cc:transportedIn ?c ;
     cc:containsLot/cc:ofProduct/cc:requiredRange ?r .
  ?r cc:minTemperature ?min ; cc:maxTemperature ?max .
  ?d a cc:DispatchEvent ; cc:eventOf ?s ; cc:eventTime ?t0 .
  ?a a cc:ArrivalEvent  ; cc:eventOf ?s ; cc:eventTime ?t1 .
  ?o cc:observedContainer ?c ;
     cc:madeBySensor/cc:code ?sensor ;
     cc:resultTime ?time ; cc:celsiusValue ?value .
  FILTER (?time >= ?t0 && ?time <= ?t1)
  FILTER (?value < ?min || ?value > ?max)
}`,
    head: ['shipment', 'sensor', 'time', 'value', 'min', 'max'],
    rows: [['S101', 'T91', '11:00', '9.4', '2.0', '8.0']],
    note: 'One row. The 1.6 °C reading at 07:30 is below range too, but it was taken before dispatch, during pre-cooling. The first FILTER is what keeps it out.',
  },
  {
    id: 'CQ7',
    q: 'For each excursion, what was the last good reading before it and the first good one after?',
    sparql: `SELECT ?shipment ?excursionTime ?value ?lastOkTime ?nextOkTime WHERE {
  …excursion pattern as in CQ3…
  OPTIONAL { SELECT ?c ?excursionTime (MAX(?tb) AS ?lastOkTime) WHERE {
      ?ob cc:observedContainer ?c ; cc:resultTime ?tb ; cc:celsiusValue ?vb .
      FILTER (?tb < ?excursionTime && ?vb >= ?minb && ?vb <= ?maxb)
  } GROUP BY ?c ?excursionTime }
  OPTIONAL { …MIN(?ta) AS ?nextOkTime, mirrored… }
}`,
    head: ['shipment', 'excursion', 'value', 'last ok', 'next ok'],
    rows: [['S101', '11:00', '9.4', '10:00', '12:00']],
    note: 'This bounds the damage: the container was out of range for at most two hours.',
  },
  {
    id: 'CQ8',
    q: 'What were the in-transit temperature statistics for each shipment?',
    sparql: `SELECT ?shipment (COUNT(?v) AS ?readings) (MIN(?v) AS ?minC) (MAX(?v) AS ?maxC)
       (ROUND(AVG(?v) * 100) / 100 AS ?meanC)
       (SUM(IF(?v < ?min || ?v > ?max, 1, 0)) AS ?outOfRange) WHERE {
  …shipment, range and transit window as in CQ3…
  ?o cc:observedContainer ?c ; cc:resultTime ?t ; cc:celsiusValue ?v .
  FILTER (?t >= ?t0 && ?t <= ?t1)
}
GROUP BY ?shipment`,
    head: ['shipment', 'readings', 'min', 'max', 'mean', 'out of range'],
    rows: [
      ['S101', '4', '4.2', '9.4', '6.18', '1'],
      ['S102', '3', '-20.4', '-18.7', '-19.67', '0'],
    ],
    note: 'Four readings for S101, not five: the pre-cooling reading is outside the window and is not counted.',
  },
];

export default function ColdChain() {
  const [id, setId] = useState<Id>('S101');
  const [qi, setQi] = useState(1);
  const [windowed, setWindowed] = useState(true);
  const s = SHIPMENTS[id];
  const q = QUERIES[qi];

  const W = 560;
  const H = 230;
  const T0 = 7;
  const T1 = 13;
  const x = (t: number) => ((t - T0) / (T1 - T0)) * W;
  const y = (v: number) => H - ((v - s.axis[0]) / (s.axis[1] - s.axis[0])) * H;
  const state = (t: number, v: number) => {
    const out = v < s.range[0] || v > s.range[1];
    const inTransit = t >= s.dispatch && t <= s.arrival;
    if (!inTransit) return windowed ? 'ignored' : out ? 'false-alarm' : 'ok';
    return out ? 'excursion' : 'ok';
  };
  const flagged = s.readings.filter(([t, v]) => ['excursion', 'false-alarm'].includes(state(t, v))).length;

  return (
    <div className="demo cc">
      <div className="cc-chart">
        <div className="d-row">
          <div className="d-chips">
            {(Object.keys(SHIPMENTS) as Id[]).map((k) => (
              <button type="button" key={k} className="pbtn small" aria-pressed={id === k} onClick={() => setId(k)}>
                {k} · {SHIPMENTS[k].product}
              </button>
            ))}
          </div>
          <label className="cc-toggle">
            <input type="checkbox" checked={windowed} onChange={(e) => setWindowed(e.target.checked)} />
            <span className="d-label">Match readings by transit window</span>
          </label>
        </div>

        <svg viewBox={`-44 -14 ${W + 60} ${H + 46}`} role="img" aria-label={`Temperature readings for ${id}`}>
          <rect x={x(s.dispatch)} y="0" width={x(s.arrival) - x(s.dispatch)} height={H} className="transit" />
          <rect x="0" y={y(s.range[1])} width={W} height={y(s.range[0]) - y(s.range[1])} className="band" />
          {[s.range[0], s.range[1]].map((v) => (
            <g key={v}>
              <line x1="0" x2={W} y1={y(v)} y2={y(v)} className="limit" />
              <text x="-6" y={y(v) + 3} textAnchor="end">
                {v.toFixed(0)} °C
              </text>
            </g>
          ))}
          {[7, 8, 9, 10, 11, 12, 13].map((t) => (
            <text key={t} x={x(t)} y={H + 16} textAnchor="middle">
              {hhmm(t)}
            </text>
          ))}
          <line x1="0" x2={W} y1={H} y2={H} className="axis" />
          {[
            [s.dispatch, `dispatched ${s.from}`, 'start'],
            [s.arrival, `arrived ${s.to}`, 'end'],
          ].map(([t, label, anchor]) => (
            <g key={label as string}>
              <line x1={x(t as number)} x2={x(t as number)} y1="-6" y2={H} className="event" />
              <text x={x(t as number) + (anchor === 'start' ? 5 : -5)} y="-2" textAnchor={anchor as 'start' | 'end'} className="ev">
                {label} {hhmm(t as number)}
              </text>
            </g>
          ))}
          <polyline points={s.readings.map(([t, v]) => `${x(t)},${y(v)}`).join(' ')} className="trace" />
          {s.readings.map(([t, v]) => (
            <g key={t} className="pt" data-state={state(t, v)} transform={`translate(${x(t)} ${y(v)})`}>
              <circle r="6" />
              <text y="-11" textAnchor="middle">
                {v.toFixed(1)}
              </text>
            </g>
          ))}
        </svg>
        <p className="cc-read" data-alarm={flagged > 0 || undefined}>
          {windowed
            ? flagged
              ? `1 excursion: ${s.sensor} read 9.4 °C at 11:00, above the 8.0 °C limit. The 07:30 reading is correctly left out.`
              : `No excursions. All ${s.readings.length} readings sit inside ${s.range[0]} to ${s.range[1]} °C.`
            : flagged > 1
              ? 'Without the window, the 1.6 °C pre-cooling reading is flagged too: a false alarm on an empty container.'
              : 'Same answer here, because every reading for this shipment was taken in transit.'}
        </p>
      </div>

      <div className="cc-query">
        <div className="d-chips">
          {QUERIES.map((k, i) => (
            <button type="button" key={k.id} className="pbtn small" aria-pressed={qi === i} onClick={() => setQi(i)}>
              {k.id}
            </button>
          ))}
        </div>
        <h4>{q.q}</h4>
        <pre>{q.sparql}</pre>
        <div className="cc-table">
          <table>
            <thead>
              <tr>
                {q.head.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {q.rows.map((r) => (
                <tr key={r.join()}>
                  {r.map((c, i) => (
                    <td key={i}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="cc-note">{q.note}</p>
      </div>
    </div>
  );
}
