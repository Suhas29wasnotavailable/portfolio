import { useState } from 'react';
import { contact, identity } from '../data/content';
import Prompt from '../ui/Prompt';

/** C3. End of the route. */
export default function Contact() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${contact.email}`;
    }
  };

  return (
    <div className="contact">
      <header className="plate-head">
        <Prompt cmd={`mail ${contact.email}`} />
        <h2 className="display">Contact</h2>
        <p className="plate-intro">{contact.blurb}</p>
      </header>

      <div className="mail">
        <a className="display mail-addr" href={`mailto:${contact.email}`}>
          {contact.email}
        </a>
        <button type="button" className="btn" onClick={copy} aria-live="polite">
          {copied ? 'Copied ✓' : 'Copy address'}
        </button>
      </div>

      <dl className="lines">
        <div>
          <dt className="label">Phone</dt>
          <dd>
            <a className="link" href={contact.phoneHref}>
              {contact.phone}
            </a>
          </dd>
        </div>
        <div>
          <dt className="label">LinkedIn</dt>
          <dd>
            <a className="link" href={contact.linkedin} target="_blank" rel="noreferrer">
              {contact.linkedinHandle} ↗
            </a>
          </dd>
        </div>
        <div>
          <dt className="label">GitHub</dt>
          <dd>
            <a className="link" href={contact.github} target="_blank" rel="noreferrer">
              {contact.githubHandle} ↗
            </a>
          </dd>
        </div>
        <div>
          <dt className="label">Résumé</dt>
          <dd>
            <a className="link" href={contact.resume} target="_blank" rel="noreferrer">
              One page, PDF ↓
            </a>
          </dd>
        </div>
        <div>
          <dt className="label">Based in</dt>
          <dd>
            {identity.city} <span className="mono dim">{identity.coords}</span>
          </dd>
        </div>
      </dl>

      <footer className="colophon">
        <p className="label">Colophon</p>
        <p>Set in Instrument Sans and Martian Mono. Written from scratch in React, TypeScript and CSS.</p>
        <p className="mono dim">© {new Date().getFullYear()} {identity.first} {identity.rest}</p>
      </footer>
    </div>
  );
}
