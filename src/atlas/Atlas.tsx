import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { PLATES, go, plateAt, plateIndex, plateRef, heading, useLocation, type PlateDef } from './route';
import { PROJECTS } from '../projects/registry';
import { openProject } from './route';

interface Props {
  render: (plate: PlateDef) => ReactNode;
  overlay: ReactNode;
  chrome: (state: { active: PlateDef; pull: number }) => ReactNode;
}

const TRAVEL_MS = 950;

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/**
 * The camera. All nine plates sit on one sheet; moving between them slides the
 * whole sheet, pulling back slightly on the way so the neighbours are visible.
 */
export default function Atlas({ render, overlay, chrome }: Props) {
  const loc = useLocation();
  const index = plateIndex(loc.plate);
  const active = PLATES[index];
  const diving = loc.project !== null;

  const [travelling, setTravelling] = useState(false);
  const [pull, setPull] = useState(0);
  const scrollers = useRef<Record<string, HTMLDivElement | null>>({});
  const first = useRef(true);
  const lockUntil = useRef(0);

  // Pull the camera back while the sheet is moving.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setTravelling(true);
    lockUntil.current = performance.now() + TRAVEL_MS + 250;
    const t = setTimeout(() => setTravelling(false), TRAVEL_MS * 0.6);
    return () => clearTimeout(t);
  }, [index]);

  useEffect(() => {
    document.title = diving
      ? `${PROJECTS.find((p) => p.id === loc.project)?.name ?? 'Project'} — Suhas Y`
      : active.id === 'home'
        ? 'Suhas Srivathsasa Y — Field Atlas'
        : `${active.label} — Suhas Y`;
  }, [active, diving, loc.project]);

  const step = useCallback(
    (dir: 1 | -1) => {
      const next = PLATES[index + dir];
      if (next) go(next.id);
    },
    [index],
  );

  // Keyboard: arrows move across the sheet, digits jump, Escape surfaces.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.documentElement.dataset.modal) return;
      if (diving) {
        const i = PROJECTS.findIndex((p) => p.id === loc.project);
        if (e.key === 'Escape') go('projects');
        if (e.key === 'ArrowRight') openProject(PROJECTS[(i + 1) % PROJECTS.length].id);
        if (e.key === 'ArrowLeft') openProject(PROJECTS[(i + PROJECTS.length - 1) % PROJECTS.length].id);
        return;
      }
      const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (move) {
        const el = scrollers.current[active.id];
        // Let up/down scroll a tall plate before they leave it.
        if (el && move[1] !== 0) {
          const atTop = el.scrollTop <= 1;
          const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
          if ((move[1] > 0 && !atEnd) || (move[1] < 0 && !atTop)) return;
        }
        const target = plateAt(active.col + move[0], active.row + move[1]);
        if (target) {
          e.preventDefault();
          go(target.id);
        }
        return;
      }
      if (/^[1-9]$/.test(e.key)) go(PLATES[Number(e.key) - 1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, diving, loc.project]);

  // Scrolling past the end of a plate follows the route to the next one.
  useEffect(() => {
    if (diving) return;
    let acc = 0;
    let idle: ReturnType<typeof setTimeout>;
    let lastInner = 0;

    const reset = () => {
      acc = 0;
      setPull(0);
    };

    const onWheel = (e: WheelEvent) => {
      const el = scrollers.current[active.id];
      if (!el || performance.now() < lockUntil.current) return;
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      // A scrollable region inside the plate (a table, a code box) keeps its wheel.
      for (let n = e.target as HTMLElement | null; n && n !== el; n = n.parentElement) {
        if (n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return;
      }
      const atTop = el.scrollTop <= 1;
      const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      const outward = (e.deltaY > 0 && atEnd && index < PLATES.length - 1) || (e.deltaY < 0 && atTop && index > 0);
      const now = performance.now();
      if (!outward) {
        lastInner = now;
        if (acc) reset();
        return;
      }
      // Ignore the tail of a fling that only just reached the edge.
      if (now - lastInner < 450) {
        lastInner = now;
        return;
      }
      if (Math.sign(acc) !== Math.sign(e.deltaY)) acc = 0;
      acc += e.deltaY;
      clearTimeout(idle);
      idle = setTimeout(reset, 260);
      const p = Math.max(-1, Math.min(1, acc / 320));
      setPull(p);
      if (Math.abs(p) >= 1) {
        clearTimeout(idle);
        reset();
        step(p > 0 ? 1 : -1);
      }
    };

    let touchY = 0;
    let touchEdge: 'top' | 'end' | 'both' | null = null;
    const onTouchStart = (e: TouchEvent) => {
      const el = scrollers.current[active.id];
      if (!el) return;
      touchY = e.touches[0].clientY;
      const atTop = el.scrollTop <= 1;
      const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      touchEdge = atTop && atEnd ? 'both' : atTop ? 'top' : atEnd ? 'end' : null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!touchEdge || performance.now() < lockUntil.current) return;
      const dy = e.changedTouches[0].clientY - touchY;
      if (dy < -110 && touchEdge !== 'top') step(1);
      else if (dy > 110 && touchEdge !== 'end') step(-1);
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      clearTimeout(idle);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [active, index, diving, step]);

  const prev = PLATES[index - 1];
  const next = PLATES[index + 1];

  return (
    <>
      <div className="viewport" data-diving={diving || undefined}>
        <div className="camera" data-travelling={travelling || undefined}>
          <div
            className="sheet"
            style={{ transform: `translate3d(${-active.col * 100}vw, calc(${-active.row} * var(--vh)), 0)` }}
          >
            <svg className="sheet-route" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
              <path d="M50 50 H250 V150 H50 V250 H250" />
            </svg>
            {PLATES.map((p, i) => {
              const on = p.id === active.id;
              return (
                <section
                  key={p.id}
                  id={`plate-${p.id}`}
                  className="plate"
                  data-plate={p.id}
                  data-active={on || undefined}
                  aria-label={p.label}
                  aria-hidden={!on || diving}
                  inert={!on || diving}
                  style={{ left: `${p.col * 100}vw`, top: `calc(${p.row} * var(--vh))` }}
                >
                  <div className="plate-frame" aria-hidden="true">
                    <span className="plate-ref">{plateRef(p)}</span>
                    <span className="plate-name">
                      {String(i + 1).padStart(2, '0')} · src/plates/{p.label}.tsx
                    </span>
                    <i className="tick tl" />
                    <i className="tick tr" />
                    <i className="tick bl" />
                    <i className="tick br" />
                  </div>
                  <div
                    className="plate-scroll"
                    ref={(el) => {
                      scrollers.current[p.id] = el;
                    }}
                  >
                    <div className="plate-body">{render(p)}</div>
                    <footer className="doors">
                      {i > 0 ? (
                        <a className="door" href={`#/${PLATES[i - 1].id === 'home' ? '' : PLATES[i - 1].id}`}>
                          <span className="door-arrow">{heading(p, PLATES[i - 1])}</span>
                          <span>
                            <small>Back</small>
                            {PLATES[i - 1].label}
                          </span>
                        </a>
                      ) : (
                        <span />
                      )}
                      {i < PLATES.length - 1 ? (
                        <a className="door next" href={`#/${PLATES[i + 1].id}`}>
                          <span>
                            <small>Next on the route</small>
                            {PLATES[i + 1].label}
                          </span>
                          <span className="door-arrow">{heading(p, PLATES[i + 1])}</span>
                        </a>
                      ) : (
                        <a className="door next" href="#/">
                          <span>
                            <small>End of the route</small>
                            Back to the start
                          </span>
                          <span className="door-arrow">↖</span>
                        </a>
                      )}
                    </footer>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
        <div
          className="pull"
          data-dir={pull > 0 ? 'next' : pull < 0 ? 'prev' : undefined}
          style={{ ['--pull' as string]: Math.abs(pull) }}
          aria-hidden="true"
        >
          <span>
            {pull > 0 && next ? `${heading(active, next)} ${next.label}` : ''}
            {pull < 0 && prev ? `${heading(active, prev)} ${prev.label}` : ''}
          </span>
        </div>
      </div>
      {!diving && chrome({ active, pull })}
      {overlay}
    </>
  );
}
