import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export interface LightboxItem {
  src: string;
  title: string;
  sub?: string;
  href?: string;
  hrefLabel?: string;
}

interface Props {
  items: LightboxItem[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}

export default function Lightbox({ items, index, onIndex, onClose }: Props) {
  const item = items[index];
  const many = items.length > 1;

  useEffect(() => {
    document.documentElement.dataset.modal = '1';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length);
      if (e.key === 'ArrowLeft') onIndex((index + items.length - 1) % items.length);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      delete document.documentElement.dataset.modal;
      window.removeEventListener('keydown', onKey);
    };
  }, [index, items.length, onClose, onIndex]);

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={item.src} alt={item.title} />
        <figcaption>
          <div>
            <b>{item.title}</b>
            {item.sub && <span>{item.sub}</span>}
          </div>
          {item.href && (
            <a className="tool" href={item.href} target="_blank" rel="noreferrer">
              {item.hrefLabel ?? 'Open'} ↗
            </a>
          )}
          {many && (
            <span className="lb-steps">
              <button type="button" className="tool" onClick={() => onIndex((index + items.length - 1) % items.length)} aria-label="Previous">
                ←
              </button>
              <span className="mono">
                {index + 1} / {items.length}
              </span>
              <button type="button" className="tool" onClick={() => onIndex((index + 1) % items.length)} aria-label="Next">
                →
              </button>
            </span>
          )}
          <button type="button" className="tool solid" onClick={onClose} autoFocus>
            Close
          </button>
        </figcaption>
      </figure>
    </div>,
    document.body,
  );
}
