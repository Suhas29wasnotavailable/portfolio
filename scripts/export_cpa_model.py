"""Train CodePatternAnalyzer exactly as its main.py does and export the model
for the in-browser demo.  Usage: python3 scripts/export_cpa_model.py <path-to-CodePatternAnalyzer>"""
import ast, json, os, sys
import numpy as np
from sklearn.neural_network import MLPClassifier
from sklearn.feature_extraction.text import CountVectorizer

repo = sys.argv[1]
out = sys.argv[2]

def struct(code):
    try: tree = ast.parse(code)
    except (SyntaxError, ValueError): return np.zeros(6)
    c = dict(f=0, l=0, i=0, d=0)
    def walk(n, d=0):
        c['d'] = max(c['d'], d)
        if isinstance(n, ast.FunctionDef): c['f'] += 1
        if isinstance(n, (ast.For, ast.While)): c['l'] += 1
        if isinstance(n, ast.If): c['i'] += 1
        for ch in ast.iter_child_nodes(n): walk(ch, d + 1)
    walk(tree)
    return np.array([len(code.split("\n")), c['f'], c['l'], c['i'], c['d'], c['l'] + c['i'] + 1])

texts, labels, names = [], [], []
base = os.path.join(repo, 'data')
for a in sorted(os.listdir(base)):
    p = os.path.join(base, a)
    if not os.path.isdir(p): continue
    for f in sorted(os.listdir(p)):
        if not f.endswith('.py'): continue
        code = open(os.path.join(p, f), encoding='utf-8').read()
        if code.strip(): texts.append(code); labels.append(a); names.append(f'{a}/{f}')

vec = CountVectorizer(analyzer='char', ngram_range=(2, 4), max_features=200)
Xn = vec.fit_transform(texts).toarray()
Xs = np.array([struct(t) for t in texts])
X = np.hstack((Xs, Xn))
model = MLPClassifier(hidden_layer_sizes=(128, 64), max_iter=500, random_state=42).fit(X, np.array(labels))

vocab = [g for g, _ in sorted(vec.vocabulary_.items(), key=lambda kv: kv[1])]
r = lambda a: [[float(f'{v:.5g}') for v in row] for row in a]
json.dump({
    'classes': list(model.classes_), 'vocab': vocab,
    'layers': [{'w': r(w), 'b': [float(f'{v:.5g}') for v in b]} for w, b in zip(model.coefs_, model.intercepts_)],
}, open(out, 'w'), separators=(',', ':'))
probs = model.predict_proba(X)
json.dump([{'name': n, 'code': t, 'struct': s.tolist(), 'probs': p.tolist()} for n, t, s, p in zip(names, texts, Xs, probs)],
          open(out.replace('.json', '.check.json'), 'w'))
print('exported', len(texts), 'files,', len(vocab), 'ngrams, classes', list(model.classes_), 'train acc', model.score(X, labels))
