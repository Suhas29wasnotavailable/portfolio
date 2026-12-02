import { useState } from 'react';
import { skills, experience } from '../data/content';
import { PROJECTS } from '../projects/registry';
import Prompt from '../ui/Prompt';

const SHORT: Record<string, string> = { codepattern: 'CodePattern', dna: 'DNA Simulator', coldchain: 'Cold-Chain KG' };

const COLUMNS = [
  ...PROJECTS.map((p) => ({ id: p.id, label: SHORT[p.id] ?? p.name, href: `#/projects/${p.id}`, kind: 'project' as const })),
  ...experience.map((j) => ({ id: j.id, label: j.company.split(' ')[0], href: '#/experience', kind: 'job' as const })),
];

/** B2. Every skill on the résumé, against the work that used it. */
export default function Skills() {
  const [row, setRow] = useState<string | null>(null);
  const [col, setCol] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>('Python');

  const shown = row ?? pinned;
  const skill = skills.flatMap((g) => g.items).find((s) => s.name === shown);

  return (
    <div className="skills">
      <header className="plate-head">
        <Prompt cmd="./skills --with-evidence" />
        <h2 className="display">Skills</h2>
        <p className="plate-intro">Every skill on my résumé, mapped to the work that used it.</p>
      </header>

      <div className="receipt" aria-live="polite">
        {skill ? (
          <>
            <b className="display">{skill.name}</b>
            <span className="receipt-where">
              <code className="cmd">
                grep -rl <span className="tok-s">"{skill.name}"</span> work/ <span className="tok-c"># {skill.used.length} {skill.used.length === 1 ? 'match' : 'matches'}</span>
              </code>
              {skill.used.length ? (
                skill.used.map((id) => {
                  const c = COLUMNS.find((x) => x.id === id)!;
                  return (
                    <a key={id} className="chip" href={c.href} data-on={col === id || undefined}>
                      {c.kind === 'job' ? '◆' : '●'} {PROJECTS.find((p) => p.id === id)?.name ?? experience.find((j) => j.id === id)?.company}
                    </a>
                  );
                })
              ) : (
                <span className="chip ghost">not in a public repo yet</span>
              )}
              {skill.note && <em>{skill.note}</em>}
            </span>
          </>
        ) : (
          <code className="cmd">grep -rl &lt;skill&gt; work/</code>
        )}
      </div>

      <div className="matrix-wrap">
        <table className="matrix" onMouseLeave={() => (setRow(null), setCol(null))}>
          <thead>
            <tr>
              <th scope="col" className="corner">
                <span className="label">● project  ◆ job</span>
              </th>
              {COLUMNS.map((c) => (
                <th key={c.id} scope="col" data-on={col === c.id || undefined} data-kind={c.kind}>
                  <a href={c.href} onMouseEnter={() => setCol(c.id)}>
                    <span>{c.label}</span>
                  </a>
                </th>
              ))}
            </tr>
          </thead>
          {skills.map((g) => (
            <tbody key={g.group}>
              <tr className="group">
                <th scope="rowgroup" colSpan={COLUMNS.length + 1}>
                  {g.group}
                </th>
              </tr>
              {g.items.map((s) => (
                <tr key={s.name} data-on={shown === s.name || undefined} onMouseEnter={() => setRow(s.name)}>
                  <th scope="row">
                    <button type="button" onClick={() => setPinned(s.name)} onFocus={() => setRow(s.name)}>
                      {s.name}
                      <i>{s.used.length || '–'}</i>
                    </button>
                  </th>
                  {COLUMNS.map((c) => {
                    const hit = s.used.includes(c.id);
                    return (
                      <td key={c.id} title={hit ? `${s.name} · ${c.label}` : c.label} data-hit={hit || undefined} data-col={col === c.id || undefined} data-kind={c.kind} onMouseEnter={() => setCol(c.id)}>
                        {hit ? <span aria-label={`used in ${c.label}`}>{c.kind === 'job' ? '◆' : '●'}</span> : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
