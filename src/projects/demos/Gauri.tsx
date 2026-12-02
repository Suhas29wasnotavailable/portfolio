import { useState } from 'react';

const URL = 'https://gauri-khetan.vercel.app';

export default function Gauri() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="demo gk">
      <div className="gk-bar">
        <span aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <a href={URL} target="_blank" rel="noreferrer">
          gauri-khetan.vercel.app ↗
        </a>
        <span className="d-label">{loaded ? 'live' : 'loading…'}</span>
      </div>
      <iframe src={URL} title="Gauri Khetan portfolio, live" loading="lazy" onLoad={() => setLoaded(true)} />
    </div>
  );
}
