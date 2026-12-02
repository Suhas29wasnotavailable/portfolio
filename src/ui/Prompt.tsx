import type { ReactNode } from 'react';

interface Props {
  /** The command, as it would be typed. */
  cmd: ReactNode;
  /** Optional trailing comment. */
  note?: string;
  /** Working directory shown in the prompt. */
  cwd?: string;
  as?: 'p' | 'h2' | 'h3';
}

/** A shell prompt line. Section headings across the site are written as commands. */
export default function Prompt({ cmd, note, cwd = '~', as: Tag = 'p' }: Props) {
  return (
    <Tag className="prompt-line">
      <span className="ps1" aria-hidden="true">
        <b>suhas</b>@atlas<i>:</i>
        {cwd}
        <i>$</i>
      </span>{' '}
      <span className="ps-cmd">{cmd}</span>
      {note && <span className="ps-note"> # {note}</span>}
    </Tag>
  );
}
