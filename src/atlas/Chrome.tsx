import { useEffect, useState } from 'react';
import { PLATES, go, heading, openPalette, plateIndex, plateRef, type PlateDef } from './route';
import { contact } from '../data/content';

type Theme = 'paper' | 'night';

function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    const set = document.documentElement.getAttribute('data-theme');
    if (set === 'night' || set === 'paper') return set;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'paper';
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'night' ? '#12110e' : '#ece7db');
  }, [theme]);
  const toggle = () => {
    const next = theme === 'night' ? 'paper' : 'night';
    try {
      localStorage.setItem('atlas-theme', next);
    } catch {
      /* private mode: the choice just won't persist */
    }
    setTheme(next);
  };
  return [theme, toggle];
}

/** The sheet in miniature: nine cells, the route drawn through them. */
export function MiniMap({ active, big = false }: { active: PlateDef; big?: boolean }) {
  const pts = PLATES.map((p) => `${p.col * 40 + 20},${p.row * 40 + 20}`).join(' ');
  const done = PLATES.slice(0, plateIndex(active.id) + 1)
    .map((p) => `${p.col * 40 + 20},${p.row * 40 + 20}`)
    .join(' ');
  return (
    <svg className={big ? 'minimap big' : 'minimap'} viewBox="0 0 120 120" role="group" aria-label="Map of this site">
      {[40, 80].map((v) => (
        <g key={v} className="mm-grid">
          <line x1={v} y1="2" x2={v} y2="118" />
          <line x1="2" y1={v} x2="118" y2={v} />
        </g>
      ))}
      <rect className="mm-edge" x="1" y="1" width="118" height="118" />
      <polyline className="mm-route" points={pts} />
      <polyline className="mm-done" points={done} />
      {PLATES.map((p) => (
        <a
          key={p.id}
          href={p.id === 'home' ? '#/' : `#/${p.id}`}
          aria-label={`${p.label}, plate ${plateRef(p)}`}
          aria-current={p.id === active.id ? 'page' : undefined}
          className="mm-stop"
        >
          <title>{p.label}</title>
          <rect x={p.col * 40} y={p.row * 40} width="40" height="40" />
          <circle cx={p.col * 40 + 20} cy={p.row * 40 + 20} r={p.id === active.id ? 6 : 3.4} />
          {big && (
            <text x={p.col * 40 + 20} y={p.row * 40 + 33}>
              {p.label}
            </text>
          )}
        </a>
      ))}
    </svg>
  );
}

export default function Chrome({ active }: { active: PlateDef; pull: number }) {
  const [theme, toggleTheme] = useTheme();
  const [indexOpen, setIndexOpen] = useState(false);
  const i = plateIndex(active.id);
  const prev = PLATES[i - 1];
  const next = PLATES[i + 1];

  // Bengaluru time, so a reader knows when a reply is likely.
  const [clock, setClock] = useState('');
  useEffect(() => {
    const tick = () =>
      setClock(new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }));
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => setIndexOpen(false), [active.id]);
  useEffect(() => {
    if (!indexOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIndexOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [indexOpen]);

  return (
    <>
      <header className="topbar">
        <a className="wordmark" href="#/" aria-label="Suhas Y, back to the first plate">
          Suhas&nbsp;Y<span>.</span>
        </a>
        <nav className="topnav" aria-label="Plates">
          {PLATES.map((p) => (
            <a key={p.id} href={p.id === 'home' ? '#/' : `#/${p.id}`} aria-current={p.id === active.id ? 'page' : undefined}>
              {p.label}
            </a>
          ))}
        </nav>
        <div className="topbar-tools">
          <button type="button" className="tool palette-btn" onClick={openPalette} aria-haspopup="dialog" aria-label="Open the command palette">
            <span aria-hidden="true">&gt;_</span> <kbd>⌘K</kbd>
          </button>
          <button type="button" className="tool index-btn" onClick={() => setIndexOpen(true)} aria-haspopup="dialog">
            Index
          </button>
          <button type="button" className="tool" onClick={toggleTheme} aria-label={`Switch to ${theme === 'night' ? 'paper' : 'night'} sheet`}>
            <i className="swatch" /> {theme === 'night' ? 'Night' : 'Paper'}
          </button>
          <a className="tool solid" href={contact.resume} target="_blank" rel="noreferrer">
            Résumé
          </a>
        </div>
      </header>

      <aside className="dock-map" aria-label="Site map">
        <MiniMap active={active} />
        <p>
          <b>{plateRef(active)}</b> {active.label}
        </p>
      </aside>

      <footer className="statusline" role="group" aria-label="Status and route">
        <span className="st-mode">NORMAL</span>
        <span className="st-path">
          ~/atlas/<b>{active.id}</b>.tsx
        </span>
        <span className="st-ref">{plateRef(active)}</span>
        <span className="st-keys">
          <kbd>←↑↓→</kbd> move <kbd>⌘K</kbd> palette
        </span>
        <span className="st-fill" />
        <span className="st-clock">BLR {clock} IST</span>
        <button type="button" disabled={!prev} onClick={() => prev && go(prev.id)} aria-label={prev ? `Back to ${prev.label}` : 'Start of route'}>
          {prev ? `${heading(active, prev)} ${prev.label.toLowerCase()}` : '·'}
        </button>
        <span className="st-count">
          {String(i + 1).padStart(2, '0')}/{String(PLATES.length).padStart(2, '0')}
        </span>
        <button type="button" className="go" disabled={!next} onClick={() => next && go(next.id)} aria-label={next ? `On to ${next.label}` : 'End of route'}>
          {next ? `${next.label.toLowerCase()} ${heading(active, next)}` : 'end'}
        </button>
      </footer>

      {indexOpen && (
        <div className="index-sheet" role="dialog" aria-modal="true" aria-label="Index of plates">
          <button type="button" className="tool index-close" onClick={() => setIndexOpen(false)} autoFocus>
            Close
          </button>
          <MiniMap active={active} big />
          <ol>
            {PLATES.map((p) => (
              <li key={p.id}>
                <a href={p.id === 'home' ? '#/' : `#/${p.id}`} aria-current={p.id === active.id ? 'page' : undefined} onClick={() => setIndexOpen(false)}>
                  <span>{plateRef(p)}</span>
                  {p.label}
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}
