import { useState } from 'react';
import { artworks, artworkIntro } from '../data/content';
import Lightbox from '../ui/Lightbox';
import Prompt from '../ui/Prompt';

/** B3. The sketchbook. */
export default function Artwork() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="art">
      <header className="plate-head">
        <Prompt cmd="open artwork/" />
        <h2 className="display">Artwork</h2>
        <p className="plate-intro">{artworkIntro}</p>
      </header>

      <ul className="art-wall">
        {artworks.map((a, i) => (
          <li key={a.src}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`View ${a.title}`}>
              <img src={a.src} alt={a.title} loading="lazy" width={a.width} height={a.height} />
              <span>
                <b>{a.title}</b>
                <i className="mono">{a.medium}</i>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {open !== null && (
        <Lightbox
          items={artworks.map((a) => ({ src: a.src, title: a.title, sub: a.medium }))}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
