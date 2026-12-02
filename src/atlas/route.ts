import { useSyncExternalStore } from 'react';

/**
 * The atlas is a 3 × 3 sheet. PLATES is listed in route order: the path snakes
 * across the sheet so that every step moves to an adjacent plate, alternately
 * sideways and downwards.
 *
 *      A            B           C
 *  1   Home    →    About   →   Experience
 *                                  ↓
 *  2   GitHub  ←    Skills  ←   Projects
 *        ↓
 *  3   Certificates → Artwork → Contact
 */
export interface PlateDef {
  id: string;
  label: string;
  col: number;
  row: number;
}

export const PLATES: PlateDef[] = [
  { id: 'home', label: 'Home', col: 0, row: 0 },
  { id: 'about', label: 'About', col: 1, row: 0 },
  { id: 'experience', label: 'Experience', col: 2, row: 0 },
  { id: 'projects', label: 'Projects', col: 2, row: 1 },
  { id: 'skills', label: 'Skills', col: 1, row: 1 },
  { id: 'github', label: 'GitHub', col: 0, row: 1 },
  { id: 'certificates', label: 'Certificates', col: 0, row: 2 },
  { id: 'artwork', label: 'Artwork', col: 1, row: 2 },
  { id: 'contact', label: 'Contact', col: 2, row: 2 },
];

export const plateRef = (p: PlateDef) => `${'ABC'[p.col]}${p.row + 1}`;
export const plateIndex = (id: string) => Math.max(0, PLATES.findIndex((p) => p.id === id));
export const plateAt = (col: number, row: number) => PLATES.find((p) => p.col === col && p.row === row);

/** Arrow glyph for the direction of travel from one plate to another. */
export function heading(from: PlateDef, to: PlateDef): string {
  const dx = to.col - from.col;
  const dy = to.row - from.row;
  if (dx && dy) return dx > 0 ? (dy > 0 ? '↘' : '↗') : dy > 0 ? '↙' : '↖';
  if (dx) return dx > 0 ? '→' : '←';
  return dy > 0 ? '↓' : '↑';
}

export interface Location {
  plate: string;
  project: string | null;
}

function parse(hash: string): Location {
  const [plate, project] = hash.replace(/^#\/?/, '').split('/');
  if (plate === 'projects' && project) return { plate, project };
  return { plate: PLATES.some((p) => p.id === plate) ? plate : 'home', project: null };
}

let cached = parse(window.location.hash);
let cachedHash = window.location.hash;

function snapshot(): Location {
  if (window.location.hash !== cachedHash) {
    cachedHash = window.location.hash;
    cached = parse(cachedHash);
  }
  return cached;
}

function subscribe(fn: () => void) {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
}

export const useLocation = () => useSyncExternalStore(subscribe, snapshot);

export function go(plate: string) {
  window.location.hash = plate === 'home' ? '#/' : `#/${plate}`;
}

export function openProject(id: string, origin?: { x: number; y: number }) {
  const root = document.documentElement;
  root.style.setProperty('--dive-x', origin ? `${origin.x}px` : '50vw');
  root.style.setProperty('--dive-y', origin ? `${origin.y}px` : '50vh');
  window.location.hash = `#/projects/${id}`;
}

export const openPalette = () => window.dispatchEvent(new Event('atlas:palette'));
