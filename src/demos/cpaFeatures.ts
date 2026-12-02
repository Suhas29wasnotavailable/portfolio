/**
 * Browser port of CodePatternAnalyzer's feature pipeline.
 *
 * The n-gram half mirrors scikit-learn's CountVectorizer(analyzer='char',
 * ngram_range=(2, 4)) exactly. The structural half is computed in Python from
 * the real AST; there is no Python parser in the browser, so those six numbers
 * are estimated from indentation, keywords and bracket nesting.
 */

export interface Structural {
  lines: number;
  functions: number;
  loops: number;
  conditionals: number;
  depth: number;
  complexity: number;
}

/** Blank out comments and string literals so keywords inside them don't count. */
export function stripLiterals(code: string): string {
  let out = '';
  let i = 0;
  const n = code.length;
  while (i < n) {
    const c = code[i];
    if (c === '#') {
      while (i < n && code[i] !== '\n') i++;
      continue;
    }
    if (c === '"' || c === "'") {
      const triple = code.startsWith(c.repeat(3), i);
      const q = triple ? c.repeat(3) : c;
      i += q.length;
      out += '""';
      while (i < n && !code.startsWith(q, i)) {
        if (code[i] === '\\') i++;
        else if (code[i] === '\n') {
          if (!triple) break;
          out += '\n';
        }
        i++;
      }
      i += q.length;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

export function structural(code: string): Structural {
  const lines = code.split('\n').length;
  const clean = stripLiterals(code).split('\n');
  let functions = 0;
  let loops = 0;
  let conditionals = 0;
  let depth = 0;
  const indents: number[] = [0];
  let open = 0; // bracket depth carried across continuation lines

  for (const raw of clean) {
    if (!raw.trim()) continue;
    const indent = raw.length - raw.trimStart().length;
    const body = raw.trim();

    let block = indents.length - 1;
    if (open === 0) {
      while (indents.length > 1 && indent < indents[indents.length - 1]) indents.pop();
      if (indent > indents[indents.length - 1]) indents.push(indent);
      block = indents.length - 1;
      if (/^def\s+\w+/.test(body)) functions++;
      if (/^(for|while)\b/.test(body)) loops++;
      if (/^(if|elif)\b/.test(body)) conditionals++;
      // one-liners such as `if x: return y`
      const inline = body.match(/:\s*(for|while|if)\b/);
      if (inline && /^(if|elif|else|for|while|try|with)\b/.test(body)) {
        if (inline[1] === 'if') conditionals++;
        else loops++;
      }
    }

    // expression depth: every bracket level adds a Call/Subscript + its argument
    let maxOpen = open;
    for (const ch of body) {
      if (ch === '(' || ch === '[' || ch === '{') maxOpen = Math.max(maxOpen, ++open);
      else if (ch === ')' || ch === ']' || ch === '}') open = Math.max(0, open - 1);
    }
    const hasOp = /[-+*/%<>=!&|]|\b(and|or|not|in|is)\b/.test(body) ? 1 : 0;
    const attr = /\w\.\w/.test(body) ? 1 : 0;
    const expr = 2 + maxOpen * 2 + hasOp + attr;
    depth = Math.max(depth, block + expr);
  }

  return { lines, functions, loops, conditionals, depth, complexity: loops + conditionals + 1 };
}

/** CountVectorizer(analyzer='char', ngram_range=(2,4)) restricted to `vocab`. */
export function ngramCounts(code: string, vocab: Map<string, number>): Float32Array {
  const text = code.toLowerCase().replace(/\s\s+/g, ' ');
  const out = new Float32Array(vocab.size);
  for (let n = 2; n <= 4; n++) {
    for (let i = 0; i + n <= text.length; i++) {
      const j = vocab.get(text.slice(i, i + n));
      if (j !== undefined) out[j]++;
    }
  }
  return out;
}

export interface CpaModel {
  classes: string[];
  vocab: string[];
  layers: { w: number[][]; b: number[] }[];
}

export function predict(model: CpaModel, s: Structural, grams: Float32Array): number[] {
  let x: number[] = [s.lines, s.functions, s.loops, s.conditionals, s.depth, s.complexity, ...grams];
  model.layers.forEach((layer, li) => {
    const y = layer.b.slice();
    for (let i = 0; i < x.length; i++) {
      const xi = x[i];
      if (xi === 0) continue;
      const row = layer.w[i];
      for (let j = 0; j < y.length; j++) y[j] += xi * row[j];
    }
    x = li < model.layers.length - 1 ? y.map((v) => (v > 0 ? v : 0)) : y;
  });
  const m = Math.max(...x);
  const e = x.map((v) => Math.exp(v - m));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}
