import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Two families, both bundled locally so the site makes no font requests.
import '@fontsource-variable/instrument-sans/wdth.css';
import '@fontsource-variable/martian-mono/wdth.css';

import './styles/base.css';
import './styles/atlas.css';
import './styles/plates.css';
import './styles/projects.css';
import './styles/demos.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
