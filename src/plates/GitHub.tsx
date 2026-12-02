import { useEffect, useMemo, useState } from 'react';
import snapshot from '../data/generated/github.json';
import { contact } from '../data/content';
import Prompt from '../ui/Prompt';

type Day = [string, number];

const PROJECT_OF: Record<string, string> = {
  loremind: 'loremind',
  'PhishSentinel-agentic-phishing-detection': 'phishsentinel',
  'apex-f1': 'apex',
  CodePatternAnalyzer: 'codepattern',
  blroad: 'blroad',
  'dna-evolution-simulator': 'dna',
  'cold-chain-rdf-knowledge-graph': 'coldchain',
  'gauri-khetan-portfolio': 'gauri',
};

const level = (n: number) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 12 ? 3 : 4);
const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** A2. Every public contribution since the account was opened. */
export default function GitHub() {
  const [calendar, setCalendar] = useState<Day[]>(snapshot.calendar as Day[]);
  const [live, setLive] = useState(false);
  const [hover, setHover] = useState<Day | null>(null);

  // The bundled snapshot is always there; if GitHub's public calendar is
  // reachable, extend it to today.
  useEffect(() => {
    const ctl = new AbortController();
    fetch(`https://github-contributions-api.jogruber.de/v4/${snapshot.login}?y=all`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { contributions?: { date: string; count: number }[] }) => {
        const today = new Date().toISOString().slice(0, 10);
        const days = (d.contributions ?? [])
          .filter((c) => c.date >= snapshot.since && c.date <= today)
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((c): Day => [c.date, c.count]);
        if (days.length >= snapshot.calendar.length) {
          setCalendar(days);
          setLive(true);
        }
      })
      .catch(() => {});
    return () => ctl.abort();
  }, []);

  const { weeks, months, total, active, best, streak } = useMemo(() => {
    const pad = new Date(`${calendar[0][0]}T00:00:00`).getDay();
    const cells: (Day | null)[] = [...Array<null>(pad).fill(null), ...calendar];
    const weeks: (Day | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    const months: { x: number; label: string }[] = [];
    weeks.forEach((w, x) => {
      const firstDay = w.find((d) => d && d[0].endsWith('-01')) ?? (x === 0 ? w.find(Boolean) : null);
      if (firstDay) {
        const dt = new Date(`${firstDay[0]}T00:00:00`);
        months.push({ x, label: dt.toLocaleDateString('en-GB', { month: 'short' }) + (dt.getMonth() === 0 || x === 0 ? ` ’${String(dt.getFullYear()).slice(2)}` : '') });
      }
    });
    let longest = 0;
    let run = 0;
    for (const [, n] of calendar) {
      run = n ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    // Drop a partial first month if its label would sit on top of the next one.
    if (months.length > 1 && months[1].x - months[0].x < 4) months.shift();
    return {
      weeks,
      months,
      total: calendar.reduce((s, [, n]) => s + n, 0),
      active: calendar.filter(([, n]) => n > 0).length,
      best: calendar.reduce((a, b) => (b[1] > a[1] ? b : a)),
      streak: longest,
    };
  }, [calendar]);

  const repos = [...snapshot.repos].sort((a, b) => b.commits - a.commits);
  const maxCommits = Math.max(...repos.map((r) => r.commits), 1);
  const langTotal = snapshot.languages.reduce((s, l) => s + l.bytes, 0);
  const langs = snapshot.languages.filter((l) => l.bytes / langTotal > 0.004);
  const W = weeks.length * 13;

  return (
    <div className="gh">
      <header className="plate-head">
        <Prompt cmd={`gh profile view ${contact.githubHandle}`} />
        <h2 className="display">GitHub</h2>
        <p className="plate-intro">Every public contribution since {fmt(snapshot.since)}.</p>
      </header>

      <dl className="gh-stats">
        <div>
          <dt className="display">{total}</dt>
          <dd>contributions</dd>
        </div>
        <div>
          <dt className="display">{snapshot.totals.commits}</dt>
          <dd>commits</dd>
        </div>
        <div>
          <dt className="display">{snapshot.totals.pullRequests}</dt>
          <dd>pull requests</dd>
        </div>
        <div>
          <dt className="display">{snapshot.totals.issues}</dt>
          <dd>issues</dd>
        </div>
        <div>
          <dt className="display">{snapshot.repos.length}</dt>
          <dd>public repositories</dd>
        </div>
        <div>
          <dt className="display">{active}</dt>
          <dd>active days, longest run {streak}</dd>
        </div>
      </dl>

      <figure className="heat">
        <div className="heat-scroll">
          <svg viewBox={`-28 -16 ${W + 30} 110`} style={{ minWidth: Math.min(W, 760) }} role="img" aria-label={`Contribution calendar: ${total} contributions on ${active} days`}>
            {months.map((m) => (
              <text key={m.x} x={m.x * 13} y={-6} className="heat-month">
                {m.label}
              </text>
            ))}
            {['Mon', 'Wed', 'Fri'].map((d, i) => (
              <text key={d} x={-6} y={13 * (i * 2 + 1) + 9} className="heat-day">
                {d}
              </text>
            ))}
            {weeks.map((w, x) =>
              w.map((d, y) =>
                d ? (
                  <rect
                    key={d[0]}
                    x={x * 13}
                    y={y * 13}
                    width={11}
                    height={11}
                    rx={1.5}
                    data-l={level(d[1])}
                    onMouseEnter={() => setHover(d)}
                    onMouseLeave={() => setHover(null)}
                  />
                ) : null,
              ),
            )}
          </svg>
        </div>
        <figcaption>
          <span className="mono">
            {hover ? (
              <>
                <b>{hover[1]}</b> {hover[1] === 1 ? 'contribution' : 'contributions'} · {fmt(hover[0])}
              </>
            ) : (
              <>
                Busiest day: <b>{best[1]}</b> on {fmt(best[0])}
              </>
            )}
          </span>
          <span className="heat-key mono">
            less
            {[0, 1, 2, 3, 4].map((l) => (
              <i key={l} data-l={l} />
            ))}
            more
          </span>
          <span className="label">{live ? 'Live from GitHub' : `Synced ${fmt(snapshot.syncedAt)}`}</span>
        </figcaption>
      </figure>

      <div className="gh-cols">
        <section>
          <Prompt as="h3" cmd="git shortlog -sn --all-repos" />
          <ol className="repo-bars">
            {repos.map((r) => (
              <li key={r.name}>
                <a href={r.url} target="_blank" rel="noreferrer" title={r.description ?? ''}>
                  <span className="repo-name">{r.name}</span>
                  <span className="repo-bar">
                    <i style={{ width: `${(r.commits / maxCommits) * 100}%` }} />
                  </span>
                  <b className="mono">{r.commits}</b>
                </a>
                {PROJECT_OF[r.name] ? (
                  <a className="repo-dive mono" href={`#/projects/${PROJECT_OF[r.name]}`} aria-label={`Open ${r.name} in this site`}>
                    run it ↓
                  </a>
                ) : (
                  <span className="repo-dive" />
                )}
              </li>
            ))}
          </ol>
        </section>

        <section>
          <Prompt as="h3" cmd="github-linguist --breakdown" />
          <div className="lang-bar" role="img" aria-label="Languages by bytes of code">
            {langs.map((l) => (
              <i key={l.name} style={{ flexGrow: l.bytes, background: l.color ?? 'var(--ink-3)' }} title={l.name} />
            ))}
          </div>
          <ul className="lang-key">
            {langs.map((l) => (
              <li key={l.name}>
                <i style={{ background: l.color ?? 'var(--ink-3)' }} />
                {l.name}
                <span className="mono">{((l.bytes / langTotal) * 100).toFixed(1)}%</span>
              </li>
            ))}
          </ul>
          <a className="btn" href={contact.github} target="_blank" rel="noreferrer">
            Open the profile ↗
          </a>
        </section>
      </div>
    </div>
  );
}
