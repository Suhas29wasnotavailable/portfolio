import { useEffect, useMemo, useState } from 'react';
import { asset } from '../../data/content';

interface Chunk {
  s: string;
  t: string;
}

/** BM25Okapi exactly as rank_bm25 implements it (k1 1.5, b 0.75, epsilon 0.25). */
class BM25 {
  private docs: Map<string, number>[] = [];
  private len: number[] = [];
  private avg = 0;
  private idf = new Map<string, number>();

  constructor(corpus: string[][]) {
    const df = new Map<string, number>();
    for (const doc of corpus) {
      const tf = new Map<string, number>();
      for (const w of doc) tf.set(w, (tf.get(w) ?? 0) + 1);
      this.docs.push(tf);
      this.len.push(doc.length);
      for (const w of tf.keys()) df.set(w, (df.get(w) ?? 0) + 1);
    }
    const n = corpus.length;
    this.avg = this.len.reduce((a, b) => a + b, 0) / n;
    let sum = 0;
    const negative: string[] = [];
    for (const [w, f] of df) {
      const v = Math.log(n - f + 0.5) - Math.log(f + 0.5);
      this.idf.set(w, v);
      sum += v;
      if (v < 0) negative.push(w);
    }
    const eps = 0.25 * (sum / this.idf.size);
    for (const w of negative) this.idf.set(w, eps);
  }

  scores(query: string[]): number[] {
    const k1 = 1.5;
    const b = 0.75;
    return this.docs.map((tf, i) => {
      let s = 0;
      for (const q of query) {
        const f = tf.get(q) ?? 0;
        if (f) s += ((this.idf.get(q) ?? 0) * f * (k1 + 1)) / (f + k1 * (1 - b + (b * this.len[i]) / this.avg));
      }
      return s;
    });
  }
}

/** The tokenizer LoreMind shares between indexing and querying. */
const tokenize = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

const PRESETS = ['who trained obi-wan kenobi', 'what happened during order 66', 'anakin and padmé', 'how do the sith choose an apprentice'];

const STAGES = [
  { n: 'BM25', d: 'exact words · top 12', live: true },
  { n: 'Dense', d: 'MiniLM in Qdrant · top 12' },
  { n: 'RRF', d: 'fuse both rankings · k = 60' },
  { n: 'Cross-encoder', d: 'reread, keep 5, gate' },
  { n: 'Crawl', d: 'answer, in archive voice' },
];

export default function LoreMind() {
  const [chunks, setChunks] = useState<Chunk[] | null>(null);
  const [query, setQuery] = useState(PRESETS[0]);

  useEffect(() => {
    import('../../data/generated/lore.json').then((m) => setChunks(m.default as Chunk[]));
  }, []);

  const index = useMemo(() => (chunks ? new BM25(chunks.map((c) => tokenize(`[${c.s}] ${c.t}`))) : null), [chunks]);

  const { hits, ms } = useMemo(() => {
    if (!index || !chunks) return { hits: [], ms: 0 };
    const t0 = performance.now();
    const scores = index.scores(tokenize(query));
    const hits = scores
      .map((score, i) => ({ score, i }))
      .filter((h) => h.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
    return { hits, ms: performance.now() - t0 };
  }, [index, chunks, query]);

  const terms = new Set(tokenize(query));
  const top = hits[0]?.score ?? 1;

  return (
    <div className="demo lm">
      <ol className="lm-stages">
        {STAGES.map((s, i) => (
          <li key={s.n} data-live={s.live || undefined}>
            <span className="d-label">
              {String(i + 1).padStart(2, '0')} {s.live ? '· running here' : '· on the server'}
            </span>
            <b>{s.n}</b>
            <i>{s.d}</i>
          </li>
        ))}
      </ol>

      <div className="lm-cols">
        <div className="lm-search">
          <label className="d-label" htmlFor="lm-q">
            query
          </label>
          <input id="lm-q" className="lm-input" value={query} onChange={(e) => setQuery(e.target.value)} spellCheck={false} autoComplete="off" />
          <div className="d-chips">
            {PRESETS.map((p) => (
              <button type="button" key={p} className="pbtn small" aria-pressed={p === query} onClick={() => setQuery(p)}>
                {p}
              </button>
            ))}
          </div>

          <p className="d-label lm-count">
            {chunks ? (
              <>
                {hits.length} of {chunks.length} chunks matched · scored in {ms < 1 ? '<1' : ms.toFixed(0)} ms
              </>
            ) : (
              'Loading corpus…'
            )}
          </p>

          <ol className="lm-hits">
            {hits.map((h, rank) => {
              const c = chunks![h.i];
              return (
                <li key={h.i}>
                  <span className="lm-rank">{rank + 1}</span>
                  <div>
                    <p className="d-label">
                      {c.s}
                      <b>{h.score.toFixed(2)}</b>
                    </p>
                    <span className="lm-bar">
                      <i style={{ width: `${(h.score / top) * 100}%` }} />
                    </span>
                    <p className="lm-text">
                      {c.t.split(/(\s+)/).map((w, k) => (terms.has(w.toLowerCase()) ? <mark key={k}>{w}</mark> : w))}
                    </p>
                  </div>
                </li>
              );
            })}
            {chunks && !hits.length && (
              <li className="lm-empty">
                No chunk shares a word with that. BM25 only knows exact tokens, which is the reason the dense half exists.
              </li>
            )}
          </ol>
        </div>

        <figure className="lm-film">
          <video
            src={asset('assets/projects/loremind-demo.mp4')}
            poster={asset('assets/projects/loremind-poster.jpg')}
            controls
            muted
            loop
            playsInline
            preload="none"
          />
          <figcaption>
            <span className="d-label">Screen recording, 70 s</span>
            The full pipeline answering “who is Padmé”, end to end.
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
