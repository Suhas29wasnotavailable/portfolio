import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { PROJECTS, projectById } from './registry';
import { go, openPalette, openProject, useLocation } from '../atlas/route';

/**
 * The third axis. Opening a project dives through the sheet into the project's
 * own colour world; the working demo is the first thing on the page.
 */
export default function ProjectView() {
  const { project: id } = useLocation();
  const [shown, setShown] = useState(id);
  const [closing, setClosing] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Keep the outgoing project mounted while the iris closes.
  useEffect(() => {
    if (id) {
      setShown(id);
      setClosing(false);
      scroller.current?.scrollTo(0, 0);
      return;
    }
    if (!shown) return;
    setClosing(true);
    const t = setTimeout(() => {
      setShown(null);
      setClosing(false);
    }, 520);
    return () => clearTimeout(t);
  }, [id, shown]);

  useEffect(() => {
    if (id) scroller.current?.focus({ preventScroll: true });
  }, [id]);

  const p = projectById(shown);
  if (!p) return null;

  const i = PROJECTS.indexOf(p);
  const prev = PROJECTS[(i + PROJECTS.length - 1) % PROJECTS.length];
  const next = PROJECTS[(i + 1) % PROJECTS.length];
  const style = { '--p-bg': p.theme.bg, '--p-fg': p.theme.fg, '--p-accent': p.theme.accent } as CSSProperties;

  return (
    <div className="dive" data-closing={closing || undefined} data-project={p.id} style={style} key={p.id}>
      <div className="dive-scroll" ref={scroller} tabIndex={-1} role="dialog" aria-modal="true" aria-label={p.name}>
        <header className="dive-bar">
          <button type="button" className="dive-back" onClick={() => go('projects')}>
            <span aria-hidden="true">$</span> cd .. <kbd>esc</kbd>
          </button>
          <span className="dive-count">
            ~/atlas/projects/{p.id} · {String(i + 1).padStart(2, '0')}/{String(PROJECTS.length).padStart(2, '0')}
          </span>
          <div className="dive-steps">
            <button type="button" className="wide" onClick={openPalette} aria-label="Open the command palette">
              &gt;_
            </button>
            <button type="button" onClick={() => openProject(prev.id)} aria-label={`Previous project: ${prev.name}`}>
              ←
            </button>
            <button type="button" onClick={() => openProject(next.id)} aria-label={`Next project: ${next.name}`}>
              →
            </button>
          </div>
        </header>

        <div className="dive-head">
          <p className="dive-kind">
            {p.kind} <i>·</i> {p.year}
          </p>
          <h1>{p.name}</h1>
          <p className="dive-kicker">{p.kicker}</p>
          <div className="dive-links">
            <a className="pbtn solid" href={p.repo} target="_blank" rel="noreferrer">
              Source ↗
            </a>
            {p.live && (
              <a className="pbtn" href={p.live.href} target="_blank" rel="noreferrer">
                {p.live.label} ↗
              </a>
            )}
            <button
              type="button"
              className="clone"
              title="Copy the clone command"
              onClick={() =>
                navigator.clipboard
                  ?.writeText(`git clone ${p.repo}.git`)
                  .then(() => (setCopied(true), setTimeout(() => setCopied(false), 1600)))
                  .catch(() => {})
              }
            >
              <code>
                <span>$</span> git clone {p.repo.replace('https://', '')}.git
              </code>
              <i>{copied ? 'copied' : 'copy'}</i>
            </button>
          </div>
        </div>

        <section className="dive-demo" aria-label="Working demo">
          <div className="demo-cap">
            <h2>
              <span>./demo --live</span>
              {p.demoTitle}
            </h2>
            <p>{p.demoNote}</p>
          </div>
          <div className="demo-stage">
            <div className="win-bar" aria-hidden="true">
              <i />
              <i />
              <i />
              <span>
                {p.id} — {p.demoTitle.toLowerCase()}
              </span>
              <b>running</b>
            </div>
            <Suspense fallback={<p className="demo-loading">Loading the model…</p>}>
              <p.Demo />
            </Suspense>
          </div>
        </section>

        <dl className="dive-facts">
          {p.facts.map((f) => (
            <div key={f.label}>
              <dt data-long={f.value.length > 8 || undefined}>{f.value}</dt>
              <dd>{f.label}</dd>
            </div>
          ))}
        </dl>

        <div className="dive-story">
          {p.story.map((s) => (
            <section key={s.h}>
              <h3>{s.h}</h3>
              <p>{s.p}</p>
            </section>
          ))}
        </div>
        <ul className="dive-stack" aria-label="Built with">
          {p.stack.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>

        <button type="button" className="dive-next" onClick={() => openProject(next.id)}>
          <small>$ cd ../{next.id}</small>
          <span>{next.name}</span>
          <i aria-hidden="true">→</i>
        </button>
      </div>
    </div>
  );
}
