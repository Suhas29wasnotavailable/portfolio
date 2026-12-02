import { useEffect, useMemo, useRef, useState } from 'react';
import { PLATES, go, openProject, plateRef } from './route';
import { PROJECTS } from '../projects/registry';
import { contact } from '../data/content';

interface Command {
  group: string;
  label: string;
  hint: string;
  run: () => void;
}

/** ⌘K. Every plate, project and link, one keystroke away. */
export default function Palette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const commands = useMemo<Command[]>(
    () => [
      ...PLATES.map((p) => ({ group: 'cd', label: p.label, hint: `plate ${plateRef(p)}`, run: () => go(p.id) })),
      ...PROJECTS.map((p) => ({ group: 'run', label: p.name, hint: p.kind.toLowerCase(), run: () => openProject(p.id) })),
      { group: 'open', label: 'Résumé', hint: 'pdf', run: () => window.open(contact.resume, '_blank', 'noopener') },
      { group: 'open', label: 'GitHub', hint: contact.githubHandle, run: () => window.open(contact.github, '_blank', 'noopener') },
      { group: 'open', label: 'LinkedIn', hint: contact.linkedinHandle, run: () => window.open(contact.linkedin, '_blank', 'noopener') },
      { group: 'mail', label: contact.email, hint: 'compose', run: () => (window.location.href = `mailto:${contact.email}`) },
    ],
    [],
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? commands.filter((c) => `${c.group} ${c.label} ${c.hint}`.toLowerCase().includes(q)) : commands;
  }, [commands, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('atlas:palette', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('atlas:palette', onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCursor(0);
    document.documentElement.dataset.modal = '1';
    return () => {
      delete document.documentElement.dataset.modal;
    };
  }, [open]);

  useEffect(() => {
    list.current?.querySelector('[data-on]')?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  if (!open) return null;

  const run = (c?: Command) => {
    if (!c) return;
    setOpen(false);
    c.run();
  };

  return (
    <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette" onClick={() => setOpen(false)}>
      <div className="palette-box" onClick={(e) => e.stopPropagation()}>
        <label className="palette-input">
          <span aria-hidden="true">&gt;</span>
          <input
            autoFocus
            value={query}
            placeholder="Jump to a plate, run a project, open a link"
            spellCheck={false}
            autoComplete="off"
            aria-label="Command"
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(shown.length - 1, c + 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              }
              if (e.key === 'Enter') run(shown[cursor]);
              if (e.key === 'Escape') setOpen(false);
            }}
          />
          <kbd>esc</kbd>
        </label>
        <ul ref={list}>
          {shown.map((c, i) => (
            <li key={c.group + c.label}>
              <button type="button" data-on={i === cursor || undefined} onMouseEnter={() => setCursor(i)} onClick={() => run(c)}>
                <span className="palette-group">{c.group}</span>
                <span className="palette-label">{c.label}</span>
                <span className="palette-hint">{c.hint}</span>
              </button>
            </li>
          ))}
          {!shown.length && <li className="palette-none">command not found: {query}</li>}
        </ul>
        <p className="palette-foot">
          <kbd>↑</kbd>
          <kbd>↓</kbd> select <kbd>↵</kbd> run <kbd>/</kbd> or <kbd>⌘K</kbd> toggle
        </p>
      </div>
    </div>
  );
}
