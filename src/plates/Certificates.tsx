import { useState } from 'react';
import { certificates } from '../data/content';
import Lightbox from '../ui/Lightbox';
import Prompt from '../ui/Prompt';

/** A3. */
export default function Certificates() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="certs">
      <header className="plate-head">
        <Prompt cmd="ls certificates/ | wc -l" note="7" />
        <h2 className="display">Certificates</h2>
        <p className="plate-intro">Each opens full size. Six link to the issuer’s verification page.</p>
      </header>

      <ul className="cert-wall">
        {certificates.map((c, i) => (
          <li key={c.id} data-square={c.id === 'cisco' || undefined}>
            <button type="button" className="cert-img" onClick={() => setOpen(i)} aria-label={`View certificate: ${c.title}`}>
              <img src={c.image} alt="" loading="lazy" />
            </button>
            <div className="cert-meta">
              <p className="mono">
                {c.date} <span>· {c.via}</span>
              </p>
              <h3>{c.title}</h3>
              <p className="cert-issuer">{c.issuer}</p>
              {c.verify ? (
                <a className="link mono" href={c.verify} target="_blank" rel="noreferrer">
                  Verify ↗
                </a>
              ) : (
                <span className="mono dim">Badge, no public link</span>
              )}
            </div>
          </li>
        ))}
      </ul>

      {open !== null && (
        <Lightbox
          items={certificates.map((c) => ({
            src: c.image,
            title: c.title,
            sub: `${c.issuer} · ${c.date}`,
            href: c.verify,
            hrefLabel: 'Verify',
          }))}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
