import { PROJECTS } from '../projects/registry';
import { openProject } from '../atlas/route';
import type { CSSProperties, MouseEvent } from 'react';
import Prompt from '../ui/Prompt';

/** C2. The index. Each row is a way down. */
export default function Projects() {
  const dive = (id: string) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    openProject(id, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : undefined);
  };

  return (
    <div className="projects">
      <header className="plate-head">
        <Prompt cmd="ls -l projects/" note="8 entries, each runnable" />
        <h2 className="display">Projects</h2>
        <p className="plate-intro">Each one opens into a working model, running on its real data.</p>
      </header>

      <ol className="plist">
        {PROJECTS.map((p, i) => (
          <li key={p.id}>
            <a
              href={`#/projects/${p.id}`}
              onClick={dive(p.id)}
              style={{ '--p-bg': p.theme.bg, '--p-fg': p.theme.fg, '--p-accent': p.theme.accent } as CSSProperties}
            >
              <span className="p-n mono">{String(i + 1).padStart(2, '0')}</span>
              <span className="p-name display">{p.name}</span>
              <span className="p-kicker">{p.kicker}</span>
              <span className="p-kind mono">
                <em>{p.metric}</em>
                {p.kind}
              </span>
              <span className="p-go" aria-hidden="true">
                <i>dive</i>↓
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
