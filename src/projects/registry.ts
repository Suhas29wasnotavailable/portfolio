import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export interface Project {
  id: string;
  name: string;
  /** One line: what it is. */
  kicker: string;
  /** The single most telling number, shown in the index. */
  metric: string;
  kind: string;
  year: string;
  stack: string[];
  repo: string;
  live?: { href: string; label: string };
  /** The colour world the project opens into. */
  theme: { bg: string; fg: string; accent: string };
  /** What the in-page demo is, and what it is not. */
  demoTitle: string;
  demoNote: string;
  facts: { value: string; label: string }[];
  /** Three short notes: the problem, the approach, the result. */
  story: { h: string; p: string }[];
  Demo: LazyExoticComponent<ComponentType>;
}

const gh = (repo: string) => `https://github.com/Suhas29wasnotavailable/${repo}`;

export const PROJECTS: Project[] = [
  {
    id: 'loremind',
    name: 'LoreMind',
    kicker: 'A Star Wars question-answering engine that declines when the corpus has no answer.',
    metric: 'nDCG@10 0.912',
    kind: 'Hybrid RAG + evals',
    year: '2026',
    stack: ['Python', 'FastAPI', 'Qdrant', 'BM25', 'Cross-encoder', 'LLM-as-judge', 'Ollama / Groq', 'Docker'],
    repo: gh('loremind'),
    theme: { bg: '#060608', fg: '#ece6d2', accent: '#f2c744' },
    demoTitle: 'Corpus search',
    demoNote: 'BM25 over the real 154-chunk corpus, live in your browser. Dense search and the cross-encoder run on the server.',
    facts: [
      { value: '0.912', label: 'nDCG@10 on a 178-question benchmark' },
      { value: '14.7% → 0%', label: 'unanswerable questions answered anyway' },
      { value: '37 / 40', label: 'end-to-end answers judged correct' },
      { value: '~1.5 s', label: 'query latency, 2 s cold start' },
    ],
    story: [
      { h: 'Problem', p: 'General models answer domain questions fluently whether or not they know. The goal: grounded answers, and a refusal when the corpus has none.' },
      { h: 'Approach', p: 'Dense search (Sentence Transformers + Qdrant) and BM25 run in parallel, fuse with RRF, then a cross-encoder reranks before the LLM writes.' },
      { h: 'Result', p: 'A benchmark of ten retrieval designs found the tokenizer was the real bug (Recall@5 0.944 → 0.972), that HyDE and contextual chunks did not help here, and that questions about absent characters slipped past the reranker. An entity-grounding check now refuses them all.' },
    ],
    Demo: lazy(() => import('./demos/LoreMind')),
  },
  {
    id: 'phishsentinel',
    name: 'PhishSentinel',
    kicker: 'Phishing detection that calls an LLM only when the evidence is split.',
    metric: 'F1 0.983',
    kind: 'Multi-agent system',
    year: '2026',
    stack: ['Python', 'LangGraph', 'scikit-learn', 'Conformal prediction', 'FAISS', 'MCP', 'MITRE ATT&CK / ATLAS', 'pytest'],
    repo: gh('PhishSentinel-agentic-phishing-detection'),
    theme: { bg: '#0d1626', fg: '#e7ecf4', accent: '#ff6a48' },
    demoTitle: 'Evidence ledger',
    demoNote: 'The deterministic core, ported: same rules, same log-odds weights. The ML classifier and the LLM agents are not run here.',
    facts: [
      { value: '0.983', label: 'F1 on 3,487 held-out emails' },
      { value: '96.9%', label: 'settled without an LLM call' },
      { value: '6.3 → 3.3%', label: 'mail escalated, with a certified ≤ 1% fast-path miss rate' },
      { value: '0 / 3,487', label: 'false prompt-injection alarms on real mail' },
    ],
    story: [
      { h: 'Problem', p: 'A classifier can flag phishing but cannot explain it, and running an LLM on every email is wasteful.' },
      { h: 'Approach', p: 'Forensic agents and a TF-IDF classifier run in parallel. A learned router finalises confident cases; the rest go to a RAG-grounded Judge and red-team Critic debate.' },
      { h: 'Result', p: 'F1 0.983. Distribution-free risk control replaced the hand-set routing band and halved escalations. Injection aimed at the AI agents is detected and spotlighted, and the core is served over MCP.' },
    ],
    Demo: lazy(() => import('./demos/PhishSentinel')),
  },
  {
    id: 'apex',
    name: 'APEX',
    kicker: 'A Formula 1 race simulator fitted from 50,583 real laps.',
    metric: 'Exact DP vs PPO',
    kind: 'Simulator + RL',
    year: '2026',
    stack: ['Python', 'PyTorch', 'Gymnasium', 'NumPy', 'Polars', 'FastF1', 'mypy strict', 'CI'],
    repo: gh('apex-f1'),
    theme: { bg: '#131316', fg: '#f3f2ee', accent: '#e10600' },
    demoTitle: 'Strategy solver',
    demoNote: 'One car at Silverstone on the fitted parameters. Pick a strategy; the page solves the race exactly. No traffic or safety cars.',
    facts: [
      { value: '50,583', label: 'laps fitted, 56 dry races' },
      { value: '+0.14 s', label: 'mean lap error, unseen season' },
      { value: '−2.4 s', label: 'per race, exact DP vs the rule-based field' },
      { value: '135k', label: 'states solved exactly in ~50 ms' },
    ],
    story: [
      { h: 'Claim', p: 'Deterministic race strategy is a small decision problem that dynamic programming solves exactly. RL should only win once there is uncertainty.' },
      { h: 'Approach', p: 'Every parameter is fitted from telemetry with a 95% interval, then the simulator is scored on 21 held-out races from 2025.' },
      { h: 'Result', p: 'DP, MCTS, PPO and DP-cloned PPO raced 2,000 paired races. Exact DP won; PPO from scratch learned never to stop; cloning plus PPO only matched DP. Under safety cars nothing beat the rules, so that half of the claim stays open.' },
    ],
    Demo: lazy(() => import('./demos/Apex')),
  },
  {
    id: 'codepattern',
    name: 'CodePattern Analyzer',
    kicker: 'Names the author of anonymous Python from style alone.',
    metric: '99.8% vs 20% chance',
    kind: 'Stylometry',
    year: '2026',
    stack: ['Python', 'scikit-learn', 'Code embeddings', 'FastAPI', 'AST analysis', 'Permutation tests'],
    repo: gh('CodePatternAnalyzer'),
    live: { href: 'https://code-pattern-analyzer.vercel.app', label: 'Stand-alone demo' },
    theme: { bg: '#f3f0e8', fg: '#16171c', accent: '#2a48e8' },
    demoTitle: 'Trained classifier',
    demoNote: 'The original MLP, exported and running in JavaScript. The API now serves the 24-feature style model that won the benchmark.',
    facts: [
      { value: '99.8%', label: '24 style features, 10 × 5-fold CV' },
      { value: '75.4%', label: 'the original MLP' },
      { value: '55%', label: 'a 161M-parameter code encoder' },
      { value: '0.89', label: 'AUROC for spotting an unseen author' },
    ],
    story: [
      { h: 'Idea', p: 'Programmers leave fingerprints: nesting depth, helper habits, spacing. They survive a change of variable names.' },
      { h: 'Approach', p: '206 features per file: six from the syntax tree, 200 character n-grams. A 128 → 64 MLP maps them to an author.' },
      { h: 'Result', p: 'Five representations benchmarked. Code embeddings encode what code does, and every author solves the same problems, so they barely beat chance. Layout habits won (p = 0.005) and now run in the API with per-prediction evidence.' },
    ],
    Demo: lazy(() => import('./demos/CodePattern')),
  },
  {
    id: 'blroad',
    name: 'BLRoad',
    kicker: 'Propose a fix for Bengaluru traffic. Get it scored and drawn on the map.',
    metric: '7 factors · 18 hotspots',
    kind: 'Multi-agent LLM',
    year: '2026',
    stack: ['TypeScript', 'Claude API', 'Structured outputs', 'Prompt caching', 'React', 'Leaflet', 'OSRM'],
    repo: gh('blroad'),
    theme: { bg: '#1a1b1d', fg: '#f2efe4', accent: '#ffc400' },
    demoTitle: 'Proposal scorer',
    demoNote: 'The app’s offline rule engine with its real scores and hotspot coordinates. The full app adds Claude’s review and street-snapped routes.',
    facts: [
      { value: '7', label: 'factors scored per proposal' },
      { value: '18', label: 'congestion hotspots' },
      { value: '4 + 1', label: 'specialist reviewers in parallel, then a chair' },
      { value: '10 × 7', label: 'benchmark proposals × ordered pairs' },
    ],
    story: [
      { h: 'Problem', p: 'A way to test a traffic proposal against the criteria a transport planner would use.' },
      { h: 'Approach', p: 'A review board of four specialist Claude agents scores the factors in parallel, a chair writes the verdict and map, and the design is drawn along real roads. A benchmark of ordered proposal pairs checks it ranks ideas the way planning practice does.' },
      { h: 'Result', p: 'In the scoring, a bus lane with signal priority beats a flyover on almost every factor, at a fraction of the cost.' },
    ],
    Demo: lazy(() => import('./demos/BLRoad')),
  },
  {
    id: 'dna',
    name: 'DNA Evolution Simulator',
    kicker: '200 synthetic genomes evolving under mutation and selection.',
    metric: 'Simulation-based inference',
    kind: 'Simulation + SBI',
    year: '2026',
    stack: ['Python', 'Neural ratio estimation', 'ABC', 'NumPy', 'scikit-learn', 'pytest'],
    repo: gh('dna-evolution-simulator'),
    theme: { bg: '#eef2e4', fg: '#16210f', accent: '#6a2bd9' },
    demoTitle: 'Population simulator',
    demoNote: 'A simplified port of the loop: mutation, motif fitness, environment, selection, crossover. Species interactions are left out.',
    facts: [
      { value: '200', label: 'organisms, 12 bases each' },
      { value: '≥ 55', label: 'fitness to survive; noise SD 5.6' },
      { value: '0.010', label: 'mutation-rate error, NRE ensemble (ABC 0.027)' },
      { value: '86 → 94%', label: '90% interval coverage, one NRE vs ensemble' },
    ],
    story: [
      { h: 'Brief', p: 'Department minor project at MIT Bengaluru: simulate how mutations change survival, analyse a dataset, predict survival with ML.' },
      { h: 'Approach', p: 'Each generation mutates, is scored, meets its environment, is selected and reproduces. Frameshifts emerge on their own.' },
      { h: 'Result', p: 'Inference runs the simulator backwards: from what a population did, recover its mutation rate and selection threshold. Neural ratio estimation beats ABC by 2–3×; a 5-member ensemble fixes its overconfidence, checked by simulation-based calibration.' },
    ],
    Demo: lazy(() => import('./demos/Dna')),
  },
  {
    id: 'coldchain',
    name: 'Cold-Chain Knowledge Graph',
    kicker: 'Vaccine shipments as a graph you can query.',
    metric: 'Text-to-SPARQL, 24-question benchmark',
    kind: 'Semantic web',
    year: '2026',
    stack: ['RDF', 'SPARQL', 'SHACL', 'LLM text-to-SPARQL', 'Python', 'rdflib', 'pytest', 'CI'],
    repo: gh('cold-chain-rdf-knowledge-graph'),
    theme: { bg: '#e6eff4', fg: '#0c2231', accent: '#0b63f0' },
    demoTitle: 'Query the graph',
    demoNote: 'The real readings, events and ranges from the Turtle file, with four of the ten queries and the rows they return.',
    facts: [
      { value: '334', label: 'triples: 18 classes, 28 properties' },
      { value: '10', label: 'SPARQL queries, row counts checked' },
      { value: '0 → 14', label: 'rows without and with RDFS inference' },
      { value: '0 → 33%', label: 'NL→SPARQL accuracy as each layer is added' },
    ],
    story: [
      { h: 'Brief', p: 'Semantic-web coursework: model shipments, containers, sensors and warehouses as RDF that answers real questions.' },
      { h: 'Key decision', p: 'Readings attach to the container, not the shipment. The transit window decides ownership, so a pre-cooling reading is never a false alarm.' },
      { h: 'Beyond the brief', p: 'SHACL shapes, CI proving every export is the same graph, and plain-English questions: an LLM writes SPARQL from a schema generated from the graph, retrieved examples and execution repair, scored by execution accuracy.' },
    ],
    Demo: lazy(() => import('./demos/ColdChain')),
  },
  {
    id: 'gauri',
    name: 'Gauri Khetan',
    kicker: 'A designer’s portfolio where every project opens into its own world.',
    metric: '0 dependencies',
    kind: 'Client site',
    year: '2026',
    stack: ['JavaScript', 'CSS', 'Hand-rolled router', 'Python asset pipeline'],
    repo: gh('gauri-khetan-portfolio'),
    live: { href: 'https://gauri-khetan.vercel.app', label: 'Live site' },
    theme: { bg: '#f2efe7', fg: '#141414', accent: '#b4532a' },
    demoTitle: 'The live site',
    demoNote: 'The deployed site, in a frame. The work in it is hers; I built the site to her brief.',
    facts: [
      { value: '0', label: 'dependencies or build steps' },
      { value: '212 → 31 MB', label: 'artwork, as responsive WebP' },
      { value: '7', label: 'self-hosted type families' },
      { value: '8', label: 'case studies' },
    ],
    story: [
      { h: 'Brief', p: 'A restrained ivory-and-black gallery that lets each project bring its own colour and typeface.' },
      { h: 'Approach', p: 'No framework. One data file holds every word; a small router and a door transition do the rest.' },
      { h: 'Result', p: 'Editable by a designer, not a developer: everything she will change lives in one file, with a README that says where.' },
    ],
    Demo: lazy(() => import('./demos/Gauri')),
  },
];

export const projectById = (id: string | null) => PROJECTS.find((p) => p.id === id);
