import { useEffect, useMemo, useState } from 'react';
import { ngramCounts, predict, structural, type CpaModel } from '../../demos/cpaFeatures';

const SAMPLES: Record<string, string> = {
  'Small helpers': `def is_even(n):
    return n % 2 == 0


def squares(values):
    return [v * v for v in values]


def total(values):
    result = 0
    for v in values:
        result += v
    return result


def main():
    data = [1, 2, 3, 4, 5, 6]
    evens = [v for v in data if is_even(v)]
    print(total(squares(evens)))


if __name__ == "__main__":
    main()
`,
  'One big function': `class Solution:
    def search(self, nums, target):
        left, right = 0, len(nums) - 1
        while left <= right:
            mid = left + (right - left) // 2
            if nums[mid] == target:
                return mid
            if nums[left] <= nums[mid]:
                if nums[left] <= target < nums[mid]:
                    right = mid - 1
                else:
                    left = mid + 1
            else:
                if nums[mid] < target <= nums[right]:
                    left = mid + 1
                else:
                    right = mid - 1
        return -1
`,
  'Documented': `def bubble_sort(collection: list) -> list:
    """Pure implementation of bubble sort in Python.

    :param collection: some mutable ordered collection
    :return: the same collection ordered ascending

    >>> bubble_sort([0, 5, 2, 3, 2])
    [0, 2, 2, 3, 5]
    """
    length = len(collection)
    for i in range(length - 1):
        swapped = False
        for j in range(length - 1 - i):
            if collection[j] > collection[j + 1]:
                swapped = True
                collection[j], collection[j + 1] = collection[j + 1], collection[j]
        if not swapped:
            break
    return collection
`,
};

const show = (g: string) => g.replace(/ /g, '␣').replace(/\n/g, '↵').replace(/\t/g, '⇥');

export default function CodePattern() {
  const [model, setModel] = useState<CpaModel | null>(null);
  const [code, setCode] = useState(SAMPLES['Small helpers']);

  useEffect(() => {
    import('../../data/generated/cpa-model.json').then((m) => setModel(m.default as CpaModel));
  }, []);

  const vocab = useMemo(() => (model ? new Map(model.vocab.map((g, i) => [g, i])) : null), [model]);

  const result = useMemo(() => {
    const s = structural(code);
    if (!model || !vocab || !code.trim()) return { s, ranked: [], grams: [], ms: 0 };
    const t0 = performance.now();
    const counts = ngramCounts(code, vocab);
    const probs = predict(model, s, counts);
    const ms = performance.now() - t0;
    const ranked = model.classes.map((name, i) => ({ name, p: probs[i] })).sort((a, b) => b.p - a.p);
    const grams = model.vocab
      .map((g, i) => ({ g, n: counts[i] }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 18);
    return { s, ranked, grams, ms };
  }, [code, model, vocab]);

  const { s, ranked, grams } = result;
  const density = s.lines ? s.functions / s.lines : 0;

  return (
    <div className="demo cp">
      <div className="cp-edit">
        <div className="d-row">
          <span className="d-label">Python · paste your own</span>
          <div className="d-chips">
            {Object.keys(SAMPLES).map((k) => (
              <button type="button" key={k} className="pbtn small" aria-pressed={SAMPLES[k] === code} onClick={() => setCode(SAMPLES[k])}>
                {k}
              </button>
            ))}
          </div>
        </div>
        <textarea value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} aria-label="Python source to analyse" wrap="off" />
      </div>

      <div className="cp-out">
        <section>
          <h4 className="d-label">
            Most likely author {model ? `· inference ${result.ms < 1 ? '<1' : result.ms.toFixed(0)} ms` : '· loading model…'}
          </h4>
          <ol className="cp-authors">
            {ranked.map((r, i) => (
              <li key={r.name} data-top={i === 0 || undefined}>
                <span>{r.name}</span>
                <span className="cp-bar">
                  <i style={{ width: `${r.p * 100}%` }} />
                </span>
                <b>{(r.p * 100).toFixed(1)}%</b>
              </li>
            ))}
          </ol>
          <p className="cp-fine">
            Five public GitHub authors, ten files each. The model always picks one of them, so for your code read this as
            “whose habits is this closest to”.
          </p>
        </section>

        <section>
          <h4 className="d-label">Structure · 6 features</h4>
          <dl className="cp-struct">
            {[
              ['Lines', s.lines],
              ['Functions', s.functions],
              ['Loops', s.loops],
              ['Branches', s.conditionals],
              ['Tree depth', `≈ ${s.depth}`],
              ['Cyclomatic', s.complexity],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{v}</dt>
                <dd>{k}</dd>
              </div>
            ))}
          </dl>
          <p className="cp-fine">Function density {density.toFixed(3)} per line.</p>
        </section>

        <section>
          <h4 className="d-label">Texture · your most frequent of the 200 n-grams</h4>
          <ul className="cp-grams">
            {grams.map((g) => (
              <li key={g.g}>
                <code>{show(g.g)}</code>
                <span>{g.n}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
